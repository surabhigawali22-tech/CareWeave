import { ALL_ITEMS, ITEM_BY_KEY, NEED_CATEGORIES, URGENCY_LEVELS } from '../data/catalog.js';
import { sumValues } from './formatters.js';
import {
  compareRecipientsWithRisk,
  computeDonationRecommendations,
  computeRecipientRisk,
  getWeatherScenarioMeta,
  normalizeWeatherScenario,
} from './weatherRisk.js';

/**
 * Deterministic comparator for recipient prioritization.
 * When riskById is provided (Combined Winter Response Intelligence Engine):
 *   Tier 1: Higher combined risk score (urgency + simulated weather + unmet warmth + waiting time)
 *   Tier 2: Higher original urgency level (Critical > High > Medium > Low)
 *   Tier 3: Earlier registration timestamp (longer waiting time first)
 *   Tier 4: Anonymised ID lexicographical order (guaranteed deterministic tie-breaker)
 */
export function compareRecipientsByPriority(a, b, riskById = null) {
  if (riskById) {
    return compareRecipientsWithRisk(a, b, riskById);
  }

  const rankA = URGENCY_LEVELS[a.urgency]?.rank ?? 0;
  const rankB = URGENCY_LEVELS[b.urgency]?.rank ?? 0;
  if (rankB !== rankA) return rankB - rankA;

  const timeA = new Date(a.registeredAt).getTime();
  const timeB = new Date(b.registeredAt).getTime();
  if (timeA !== timeB) return timeA - timeB;

  return String(a.id).localeCompare(String(b.id));
}

export function sortRecipientsByPriority(recipients = [], riskById = null) {
  return [...recipients].sort((a, b) => compareRecipientsByPriority(a, b, riskById));
}

/**
 * Compute authoritative waiting duration in whole hours and days relative to referenceNow.
 */
export function computeWaitingStats(registeredAt, referenceNow = Date.now()) {
  const ms = Math.max(0, referenceNow - new Date(registeredAt).getTime());
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  return { hours, days };
}

/**
 * Compute a transparent numeric priority score for display alongside the exact tier tuple.
 */
export function computePriorityScore(recipient, referenceNow = Date.now()) {
  const urgencyMeta = URGENCY_LEVELS[recipient.urgency] || URGENCY_LEVELS.low;
  const { days } = computeWaitingStats(recipient.registeredAt, referenceNow);
  // Waiting time adds up to 99 tie-breaking points so urgency tiers never silently invert.
  const waitingPoints = Math.min(99, days * 4);
  return {
    urgencyRank: urgencyMeta.rank,
    urgencyBase: urgencyMeta.baseScore,
    waitingDays: days,
    waitingPoints,
    totalScore: urgencyMeta.baseScore + waitingPoints,
  };
}

/**
 * Compute the exact stock ledger across all inventory items from current state.
 * Invariant guaranteed for every item:
 *   available + reserved + delivered === totalReceived
 */
export function computeInventoryLedger(inventory = [], carePlans = []) {
  const totalMap = {};
  const reservedMap = {};
  const deliveredMap = {};
  const updatedMap = {};

  for (const item of ALL_ITEMS) {
    totalMap[item.key] = 0;
    reservedMap[item.key] = 0;
    deliveredMap[item.key] = 0;
  }

  for (const entry of inventory) {
    totalMap[entry.key] = Math.max(0, Math.floor(Number(entry.totalReceived) || 0));
    updatedMap[entry.key] = entry.updatedAt || null;
  }

  for (const plan of carePlans) {
    const allocated = plan.allocatedItems || {};
    const delivered = plan.deliveredItems || {};

    for (const key of Object.keys(allocated)) {
      const allocQty = Math.max(0, Math.floor(Number(allocated[key]) || 0));
      const delivQty = Math.min(allocQty, Math.max(0, Math.floor(Number(delivered[key]) || 0)));
      const resQty = Math.max(0, allocQty - delivQty);

      deliveredMap[key] = (deliveredMap[key] || 0) + delivQty;
      reservedMap[key] = (reservedMap[key] || 0) + resQty;
    }
  }

  const items = ALL_ITEMS.map((meta) => {
    const totalReceived = totalMap[meta.key] ?? 0;
    const delivered = deliveredMap[meta.key] ?? 0;
    const reserved = reservedMap[meta.key] ?? 0;
    const available = Math.max(0, totalReceived - delivered - reserved);
    const committed = delivered + reserved;
    const isLow = available <= meta.lowThreshold && available > 0;
    const isOut = available === 0;

    return {
      ...meta,
      totalReceived,
      delivered,
      reserved,
      available,
      committed,
      isLow,
      isOut,
      updatedAt: updatedMap[meta.key] || null,
    };
  });

  const byKey = Object.fromEntries(items.map((item) => [item.key, item]));

  const totals = items.reduce(
    (acc, item) => ({
      totalReceived: acc.totalReceived + item.totalReceived,
      available: acc.available + item.available,
      reserved: acc.reserved + item.reserved,
      delivered: acc.delivered + item.delivered,
    }),
    { totalReceived: 0, available: 0, reserved: 0, delivered: 0 }
  );

  return { items, byKey, totals };
}

/**
 * Derive a recipient's live workflow status from their care plan.
 */
export function getRecipientDerivedStatus(recipient, carePlan) {
  if (!carePlan) return 'pending';
  if (carePlan.deliveryStatus === 'delivered') return 'delivered';
  if (carePlan.deliveryStatus === 'partially_delivered') return 'partially_delivered';
  if (carePlan.deliveryStatus === 'assigned') return 'assigned';
  const totalAllocated = sumValues(carePlan.allocatedItems);
  if (totalAllocated === 0) return 'unfulfilled';
  return 'care_plan_ready';
}

/**
 * Determine fulfilment status ('complete' | 'partial' | 'unfulfilled') from requested vs allocated.
 */
export function getFulfilmentStatus(requestedTotal, allocatedTotal) {
  if (requestedTotal > 0 && allocatedTotal >= requestedTotal) return 'complete';
  if (allocatedTotal > 0) return 'partial';
  return 'unfulfilled';
}

/**
 * Check if a care plan can be safely released or reallocated without disturbing active delivery work.
 */
export function isPlanLocked(plan) {
  if (!plan) return false;
  if (plan.deliveryStatus !== 'pending') return true;
  return sumValues(plan.deliveredItems) > 0;
}

/**
 * Pure deterministic allocation engine.
 *
 * Inspects recipient needs and currently available stock, allocates strictly without
 * exceeding stock, supports partial fulfilment, and prevents double allocation by
 * decrementing a working stock pool as each priority-ordered recipient is processed.
 *
 * Modes:
 * - 'incremental' (default): Preserves all existing plans' committed stock; allocates
 *   for recipients with no plan yet or tops up unassigned pending plans that had missing items.
 * - 'reallocate_unassigned': Releases all unassigned pending plans back into the pool
 *   (preserving assigned, partially_delivered, and delivered plans) and re-runs allocation
 *   strictly by priority order.
 */
export function runAllocationEngine({
  recipients = [],
  inventory = [],
  existingPlans = [],
  mode = 'incremental',
  nextPlanNumber = 1,
  referenceNow = Date.now(),
  weatherScenario = 'normal',
}) {
  const scenarioId = normalizeWeatherScenario(weatherScenario);
  const scenarioMeta = getWeatherScenarioMeta(scenarioId);

  const lockedPlans = [];
  const mutablePlansByRecipient = {};

  for (const plan of existingPlans) {
    if (isPlanLocked(plan)) {
      lockedPlans.push(plan);
    } else if (mode === 'incremental') {
      mutablePlansByRecipient[plan.recipientId] = plan;
    }
    // In 'reallocate_unassigned' mode, unlocked pending plans are released and recalculated.
  }

  // Build baseline plans whose stock is preserved in this run.
  const preservedPlans =
    mode === 'incremental'
      ? [...lockedPlans, ...Object.values(mutablePlansByRecipient)]
      : [...lockedPlans];

  // Compute remaining available pool after deducting all preserved delivered + reserved quantities.
  const baselineLedger = computeInventoryLedger(inventory, preservedPlans);
  const workingAvailable = {};
  for (const item of ALL_ITEMS) {
    workingAvailable[item.key] = baselineLedger.byKey[item.key]?.available ?? 0;
  }

  // Compute deterministic weather-aware operational risk scores for prioritization.
  // For priority fairness, unmet warmth compares requested vs delivered units so locked
  // delivered kits drop to 0 unmet warmth while pending/unallocated kits reflect real need.
  const existingPlanByRecipient = Object.fromEntries(existingPlans.map((p) => [p.recipientId, p]));
  const riskById = {};
  for (const recipient of recipients) {
    const plan = existingPlanByRecipient[recipient.id] || null;
    riskById[recipient.id] = computeRecipientRisk(recipient, scenarioId, {
      carePlan: plan,
      referenceNow,
      warmthMode: 'undelivered',
    });
  }

  // Track which recipients received each scarce item during this pass for clear explanations.
  const prioritizedRecipientList = sortRecipientsByPriority(recipients, riskById);
  const lockedRecipientIds = new Set(lockedPlans.map((p) => p.recipientId));

  // Track earlier allocations per item during this pass so shortfalls can name exact priority reasons.
  const allocatedDuringPassTo = {};

  const updatedMutablePlans = [];
  const newPlans = [];
  let planCounter = nextPlanNumber;
  let generatedCount = 0;
  let updatedCount = 0;
  let newlyAllocatedUnits = 0;

  const nowIso = new Date(referenceNow).toISOString();

  prioritizedRecipientList.forEach((recipient, index) => {
    const priorityRank = index + 1;
    const score = computePriorityScore(recipient, referenceNow);
    const risk = riskById[recipient.id];
    const urgencyLabel = URGENCY_LEVELS[recipient.urgency]?.label ?? recipient.urgency;

    // Skip recipients whose plan is locked (assigned / partially_delivered / delivered).
    if (lockedRecipientIds.has(recipient.id)) {
      return;
    }

    const existingMutable = mutablePlansByRecipient[recipient.id] || null;
    const needs = recipient.needs || {};
    const requestedKeys = ALL_ITEMS.map((i) => i.key).filter((k) => (Number(needs[k]) || 0) > 0);

    // If incremental mode and this unassigned plan is already completely fulfilled, keep as-is.
    if (mode === 'incremental' && existingMutable) {
      const existingMissing = sumValues(existingMutable.missingItems);
      if (existingMissing === 0) {
        updatedMutablePlans.push(existingMutable);
        return;
      }
    }

    const allocatedItems = {};
    const deliveredItems = existingMutable ? { ...(existingMutable.deliveredItems || {}) } : {};
    const missingItems = {};
    const itemBreakdown = [];
    let recipientNewlyAllocated = 0;

    for (const key of requestedKeys) {
      const itemMeta = ITEM_BY_KEY[key];
      const requested = Math.max(0, Math.floor(Number(needs[key]) || 0));
      const previouslyReserved = existingMutable
        ? Math.max(0, Math.floor(Number(existingMutable.allocatedItems?.[key]) || 0))
        : 0;
      const previouslyDelivered = existingMutable
        ? Math.max(0, Math.floor(Number(deliveredItems[key]) || 0))
        : 0;
      const alreadyCovered = Math.max(previouslyReserved, previouslyDelivered);
      const stillNeeded = Math.max(0, requested - alreadyCovered);

      const availableBefore = workingAvailable[key] ?? 0;
      const grantNow = Math.min(stillNeeded, availableBefore);
      const availableAfter = availableBefore - grantNow;
      workingAvailable[key] = availableAfter;

      const totalAllocated = alreadyCovered + grantNow;
      const missing = Math.max(0, requested - totalAllocated);

      if (totalAllocated > 0) allocatedItems[key] = totalAllocated;
      if (missing > 0) missingItems[key] = missing;
      if (grantNow > 0) {
        recipientNewlyAllocated += grantNow;
        newlyAllocatedUnits += grantNow;
        if (!allocatedDuringPassTo[key]) allocatedDuringPassTo[key] = [];
        allocatedDuringPassTo[key].push({ id: recipient.id, qty: grantNow, urgency: urgencyLabel });
      }

      let status = 'fulfilled';
      let reason = '';

      if (stillNeeded === 0) {
        status = 'fulfilled';
        reason = 'Already reserved from an earlier allocation run.';
      } else if (grantNow === stillNeeded) {
        status = 'fulfilled';
        reason = `Allocated ${grantNow} of ${stillNeeded} needed from available stock (${availableBefore} available before allocation).`;
      } else if (grantNow > 0) {
        status = 'partial';
        const earlier = (allocatedDuringPassTo[key] || [])
          .filter((e) => e.id !== recipient.id)
          .map((e) => `${e.id} (${e.qty})`)
          .join(', ');
        reason = `Partial allocation: ${grantNow} of ${stillNeeded} covered; ${missing} short because available stock reached 0.${
          earlier ? ` Earlier priority allocation(s): ${earlier}.` : ''
        }`;
      } else {
        status = 'missing';
        const earlier = (allocatedDuringPassTo[key] || [])
          .map((e) => `${e.id} (${e.qty})`)
          .join(', ');
        reason = `Unfulfilled (0 of ${stillNeeded} available).${
          earlier
            ? ` Available stock was reserved for higher-priority recipient(s): ${earlier}.`
            : ' Inventory currently has 0 unreserved units remaining.'
        }`;
      }

      itemBreakdown.push({
        key,
        label: itemMeta?.label || key,
        category: itemMeta?.category || 'warmth',
        categoryLabel: itemMeta?.categoryLabel || 'Warmth',
        unit: itemMeta?.unit || 'unit',
        requested,
        previouslyAllocated: alreadyCovered,
        newlyAllocated: grantNow,
        totalAllocated,
        missing,
        availableBefore,
        availableAfter,
        status,
        reason,
      });
    }

    const requestedTotal = sumValues(needs);
    const allocatedTotal = sumValues(allocatedItems);
    const missingTotal = sumValues(missingItems);
    const fulfilmentStatus = getFulfilmentStatus(requestedTotal, allocatedTotal);

    const priorityReason = `Priority #${priorityRank} — Risk ${risk.score}/80 (${risk.bandLabel}) under simulated ${scenarioMeta.label} (${scenarioMeta.temperatureLabel}) [Urgency ${urgencyLabel} +${risk.urgencyPoints}, Weather +${risk.weatherPoints}, Unmet warmth ${risk.unmetWarmthCount} +${risk.warmthPoints}, Wait ${risk.waitingDays}d +${risk.waitingPoints}] for ${recipient.id}`;
    let explanation = '';

    if (fulfilmentStatus === 'complete') {
      explanation = `${priorityReason}. All ${requestedTotal} requested item(s) were fully covered from unreserved stock without exceeding inventory limits.`;
    } else if (fulfilmentStatus === 'partial') {
      const missingNames = itemBreakdown
        .filter((i) => i.missing > 0)
        .map((i) => `${i.missing}× ${i.label}`)
        .join(', ');
      explanation = `${priorityReason}. Covered ${allocatedTotal} of ${requestedTotal} requested item(s) (partial fulfilment). Missing: ${missingNames} due to insufficient remaining available stock after locked and higher-priority allocations.`;
    } else {
      explanation = `${priorityReason}. No available stock remained for the requested items at this priority position. Add donated inventory or release unassigned reservations, then re-run allocation.`;
    }

    if (existingMutable) {
      if (recipientNewlyAllocated > 0) updatedCount += 1;
      updatedMutablePlans.push({
        ...existingMutable,
        updatedAt: nowIso,
        priorityRank,
        priorityScore: score.totalScore,
        waitingDaysAtAllocation: score.waitingDays,
        weatherScenario: scenarioId,
        weatherScenarioLabel: `${scenarioMeta.label} (${scenarioMeta.temperatureLabel})`,
        riskScore: risk.score,
        riskBand: risk.band,
        riskBandLabel: risk.bandLabel,
        riskFactors: risk.factors,
        riskExplanation: risk.explanation,
        allocationMode: mode,
        requestedItems: { ...needs },
        allocatedItems,
        deliveredItems,
        missingItems,
        fulfilmentStatus,
        itemBreakdown,
        explanation,
      });
    } else {
      const planId = `CP-${String(planCounter).padStart(4, '0')}`;
      planCounter += 1;
      generatedCount += 1;
      newPlans.push({
        id: planId,
        recipientId: recipient.id,
        createdAt: nowIso,
        updatedAt: nowIso,
        priorityRank,
        priorityScore: score.totalScore,
        waitingDaysAtAllocation: score.waitingDays,
        weatherScenario: scenarioId,
        weatherScenarioLabel: `${scenarioMeta.label} (${scenarioMeta.temperatureLabel})`,
        riskScore: risk.score,
        riskBand: risk.band,
        riskBandLabel: risk.bandLabel,
        riskFactors: risk.factors,
        riskExplanation: risk.explanation,
        allocationMode: mode,
        requestedItems: { ...needs },
        allocatedItems,
        deliveredItems: {},
        missingItems,
        fulfilmentStatus,
        deliveryStatus: 'pending',
        volunteerName: '',
        assignedAt: null,
        deliveredAt: null,
        deliveryNote: '',
        itemBreakdown,
        explanation,
      });
    }
  });

  // Preserve original locked plans + updated mutable plans + newly generated plans.
  const nextCarePlans = [...lockedPlans, ...updatedMutablePlans, ...newPlans].sort((a, b) => {
    const recA = recipients.find((r) => r.id === a.recipientId);
    const recB = recipients.find((r) => r.id === b.recipientId);
    if (recA && recB) return compareRecipientsByPriority(recA, recB, riskById);
    return a.id.localeCompare(b.id);
  });

  return {
    carePlans: nextCarePlans,
    nextPlanNumber: planCounter,
    summary: {
      mode,
      weatherScenario: scenarioId,
      weatherScenarioLabel: `${scenarioMeta.label} (${scenarioMeta.temperatureLabel})`,
      generatedCount,
      updatedCount,
      lockedCount: lockedPlans.length,
      newlyAllocatedUnits,
      completeCount: nextCarePlans.filter((p) => p.fulfilmentStatus === 'complete').length,
      partialCount: nextCarePlans.filter((p) => p.fulfilmentStatus === 'partial').length,
      unfulfilledCount: nextCarePlans.filter((p) => p.fulfilmentStatus === 'unfulfilled').length,
    },
  };
}

/**
 * Pure dry-run preview showing how a simulated weather scenario changes recipient
 * risk scores and recommended priority order without mutating state or locked plans.
 */
export function previewScenarioPriority({
  recipients = [],
  existingPlans = [],
  scenarioId = 'normal',
  baselineScenarioId = 'normal',
  referenceNow = Date.now(),
}) {
  const targetScenario = normalizeWeatherScenario(scenarioId);
  const baseScenario = normalizeWeatherScenario(baselineScenarioId);
  const planByRecipient = Object.fromEntries(existingPlans.map((p) => [p.recipientId, p]));

  const baseRiskById = {};
  const targetRiskById = {};
  for (const r of recipients) {
    const plan = planByRecipient[r.id] || null;
    baseRiskById[r.id] = computeRecipientRisk(r, baseScenario, {
      carePlan: plan,
      referenceNow,
      warmthMode: 'undelivered',
    });
    targetRiskById[r.id] = computeRecipientRisk(r, targetScenario, {
      carePlan: plan,
      referenceNow,
      warmthMode: 'undelivered',
    });
  }

  const baseOrder = sortRecipientsByPriority(recipients, baseRiskById);
  const baseRankById = Object.fromEntries(baseOrder.map((r, i) => [r.id, i + 1]));

  const targetOrder = sortRecipientsByPriority(recipients, targetRiskById);

  return targetOrder.map((recipient, idx) => {
    const plan = planByRecipient[recipient.id] || null;
    const risk = targetRiskById[recipient.id];
    const previousRank = baseRankById[recipient.id];
    const nextRank = idx + 1;
    return {
      recipientId: recipient.id,
      urgency: recipient.urgency,
      risk,
      previousRank,
      recommendedRank: nextRank,
      rankDelta: previousRank - nextRank,
      locked: isPlanLocked(plan),
      deliveryStatus: plan?.deliveryStatus || 'none',
    };
  });
}

/**
 * Compute all dashboard, delivery, and impact metrics strictly from actual app state.
 * Never counts an 'assigned' package as delivered.
 */
export function computeDashboardSnapshot(state, referenceNow = Date.now()) {
  const recipients = state?.recipients || [];
  const carePlans = state?.carePlans || [];
  const inventory = state?.inventory || [];
  const donationPledges = Array.isArray(state?.donationPledges) ? state.donationPledges : [];
  const weatherScenario = normalizeWeatherScenario(state?.weatherScenario || 'normal');
  const weatherScenarioMeta = getWeatherScenarioMeta(weatherScenario);

  const ledger = computeInventoryLedger(inventory, carePlans);
  const plansByRecipient = Object.fromEntries(carePlans.map((p) => [p.recipientId, p]));

  const riskById = {};
  for (const r of recipients) {
    riskById[r.id] = computeRecipientRisk(r, weatherScenario, {
      carePlan: plansByRecipient[r.id] || null,
      referenceNow,
      warmthMode: 'undelivered',
    });
  }

  const enrichedRecipients = sortRecipientsByPriority(recipients, riskById).map((recipient, idx) => {
    const plan = plansByRecipient[recipient.id] || null;
    const derivedStatus = getRecipientDerivedStatus(recipient, plan);
    const score = computePriorityScore(recipient, referenceNow);
    const risk = riskById[recipient.id];
    const requestedTotal = sumValues(recipient.needs);
    const allocatedTotal = plan ? sumValues(plan.allocatedItems) : 0;
    const deliveredTotal = plan ? sumValues(plan.deliveredItems) : 0;
    const missingTotal = plan ? sumValues(plan.missingItems) : requestedTotal;

    return {
      ...recipient,
      priorityRank: idx + 1,
      priorityScore: score.totalScore,
      waitingDays: score.waitingDays,
      risk,
      carePlan: plan,
      derivedStatus,
      requestedTotal,
      allocatedTotal,
      deliveredTotal,
      missingTotal,
    };
  });

  const pendingAllocationCount = enrichedRecipients.filter((r) => !r.carePlan).length;
  const unfulfilledPlanCount = carePlans.filter((p) => p.fulfilmentStatus === 'unfulfilled').length;
  const packagesReadyCount = carePlans.filter(
    (p) => p.deliveryStatus === 'pending' && sumValues(p.allocatedItems) > 0
  ).length;
  const assignedDeliveriesCount = carePlans.filter((p) => p.deliveryStatus === 'assigned').length;
  const partiallyDeliveredCount = carePlans.filter(
    (p) => p.deliveryStatus === 'partially_delivered'
  ).length;
  // STRICT RULE: Only packages with status === 'delivered' count as completed deliveries.
  const completedDeliveriesCount = carePlans.filter((p) => p.deliveryStatus === 'delivered').length;

  // Pending requests: recipients who do not yet have a completed delivery.
  const pendingRequestsCount = enrichedRecipients.filter((r) => r.derivedStatus !== 'delivered').length;

  // Fulfilment & Impact metrics
  const totalRequestedUnits = enrichedRecipients.reduce((acc, r) => acc + r.requestedTotal, 0);
  const totalAllocatedUnits = carePlans.reduce((acc, p) => acc + sumValues(p.allocatedItems), 0);
  const totalDeliveredUnits = ledger.totals.delivered;
  const totalReservedUnits = ledger.totals.reserved;
  const totalPendingNeedUnits = Math.max(0, totalRequestedUnits - totalAllocatedUnits);
  const totalUndeliveredNeedUnits = Math.max(0, totalRequestedUnits - totalDeliveredUnits);
  const allocationRatePct =
    totalRequestedUnits > 0 ? Math.round((totalAllocatedUnits / totalRequestedUnits) * 100) : 0;
  const deliveryRatePct =
    totalRequestedUnits > 0 ? Math.round((totalDeliveredUnits / totalRequestedUnits) * 100) : 0;

  const completePlansCount = carePlans.filter((p) => p.fulfilmentStatus === 'complete').length;
  const partialPlansCount = carePlans.filter((p) => p.fulfilmentStatus === 'partial').length;

  // Category-level impact breakdown
  const categoryBreakdown = NEED_CATEGORIES.map((cat) => {
    let requested = 0;
    let allocated = 0;
    let delivered = 0;
    let available = 0;
    let reserved = 0;
    let totalStock = 0;

    for (const item of cat.items) {
      const stockRow = ledger.byKey[item.key];
      totalStock += stockRow?.totalReceived ?? 0;
      available += stockRow?.available ?? 0;
      reserved += stockRow?.reserved ?? 0;
      delivered += stockRow?.delivered ?? 0;

      for (const r of recipients) {
        requested += Number(r.needs?.[item.key]) || 0;
      }
      for (const p of carePlans) {
        allocated += Number(p.allocatedItems?.[item.key]) || 0;
      }
    }

    const pending = Math.max(0, requested - allocated);
    return {
      id: cat.id,
      label: cat.label,
      accent: cat.accent,
      softBg: cat.softBg,
      requested,
      allocated,
      delivered,
      reserved,
      available,
      totalStock,
      pending,
      coveragePct: requested > 0 ? Math.round((allocated / requested) * 100) : 100,
    };
  });

  // Aggregated unmet item needs across all recipients (for donation drive prioritization)
  const missingByItem = ALL_ITEMS.map((item) => {
    let totalNeeded = 0;
    let totalAllocated = 0;
    let affectedRecipients = 0;

    for (const r of enrichedRecipients) {
      const req = Number(r.needs?.[item.key]) || 0;
      const alloc = Number(r.carePlan?.allocatedItems?.[item.key]) || 0;
      const shortfall = Math.max(0, req - alloc);
      totalNeeded += req;
      totalAllocated += alloc;
      if (shortfall > 0) affectedRecipients += 1;
    }

    const shortfall = Math.max(0, totalNeeded - totalAllocated);
    return {
      ...item,
      totalNeeded,
      totalAllocated,
      shortfall,
      affectedRecipients,
      availableStock: ledger.byKey[item.key]?.available ?? 0,
    };
  })
    .filter((entry) => entry.shortfall > 0)
    .sort((a, b) => b.shortfall - a.shortfall || a.label.localeCompare(b.label));

  // Count how many plans can benefit from an incremental allocation run
  const actionableAllocationCount = enrichedRecipients.filter((r) => {
    if (!r.carePlan) return true;
    if (!isPlanLocked(r.carePlan) && sumValues(r.carePlan.missingItems) > 0) {
      return Object.entries(r.carePlan.missingItems || {}).some(
        ([key, qty]) => qty > 0 && (ledger.byKey[key]?.available ?? 0) > 0
      );
    }
    return false;
  }).length;

  const openRecipientsForRisk = enrichedRecipients.filter((r) => r.derivedStatus !== 'delivered');
  const riskSummary = {
    veryHighCount: openRecipientsForRisk.filter((r) => r.risk.band === 'very_high').length,
    highCount: openRecipientsForRisk.filter((r) => r.risk.band === 'high').length,
    moderateCount: openRecipientsForRisk.filter((r) => r.risk.band === 'moderate').length,
    lowerCount: openRecipientsForRisk.filter((r) => r.risk.band === 'lower').length,
    averageScore:
      openRecipientsForRisk.length > 0
        ? Math.round(
            openRecipientsForRisk.reduce((sum, r) => sum + r.risk.score, 0) /
              openRecipientsForRisk.length
          )
        : 0,
    highestRiskRecipient: openRecipientsForRisk[0] || null,
  };

  const donationRecommendations = computeDonationRecommendations({
    missingByItem,
    ledger,
    categoryBreakdown,
  });

  const sortedPledges = [...donationPledges].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  const pledgeSummary = {
    total: sortedPledges.length,
    pending: sortedPledges.filter((p) => p.status === 'pending').length,
    approved: sortedPledges.filter((p) => p.status === 'approved').length,
    rejected: sortedPledges.filter((p) => p.status === 'rejected').length,
    pendingUnits: sortedPledges
      .filter((p) => p.status === 'pending')
      .reduce((acc, p) => acc + sumValues(p.items), 0),
    approvedUnits: sortedPledges
      .filter((p) => p.status === 'approved')
      .reduce((acc, p) => acc + sumValues(p.items), 0),
  };

  return {
    weatherScenario,
    weatherScenarioMeta,
    riskSummary,
    ledger,
    recipients: enrichedRecipients,
    carePlans: [...carePlans].sort((a, b) => {
      const recA = recipients.find((r) => r.id === a.recipientId);
      const recB = recipients.find((r) => r.id === b.recipientId);
      if (recA && recB) return compareRecipientsByPriority(recA, recB, riskById);
      return a.id.localeCompare(b.id);
    }),
    metrics: {
      totalRecipients: recipients.length,
      pendingRequestsCount,
      pendingAllocationCount,
      unfulfilledPlanCount,
      packagesReadyCount,
      assignedDeliveriesCount,
      partiallyDeliveredCount,
      completedDeliveriesCount,
      completePlansCount,
      partialPlansCount,
      totalRequestedUnits,
      totalAllocatedUnits,
      totalDeliveredUnits,
      totalReservedUnits,
      totalPendingNeedUnits,
      totalUndeliveredNeedUnits,
      allocationRatePct,
      deliveryRatePct,
      actionableAllocationCount,
      pendingPledgesCount: pledgeSummary.pending,
    },
    categoryBreakdown,
    missingByItem,
    donationRecommendations,
    donationPledges: sortedPledges,
    pledgeSummary,
    activityLog: state?.activityLog || [],
    isSyntheticDemo: Boolean(state?.isSyntheticDemo),
  };
}
