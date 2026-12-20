import { ALL_ITEMS, ITEM_BY_KEY, URGENCY_LEVELS } from '../data/catalog.js';
import { createSeedState } from '../data/seed.js';
import {
  computeDashboardSnapshot,
  computeInventoryLedger,
  isPlanLocked,
  runAllocationEngine,
} from '../utils/allocation.js';
import { sumValues } from '../utils/formatters.js';
import {
  WEATHER_SCENARIOS,
  getWeatherScenarioMeta,
  normalizeWeatherScenario,
} from '../utils/weatherRisk.js';

/**
 * CareWeave Data Service Layer
 * ----------------------------
 * All persistence and state mutations live inside this module using the deployed
 * AWS Lambda + DynamoDB HTTP API with optimistic concurrency control.
 * No localStorage fallback or AWS credentials are used here.
 */

const API_BASE_URL = 'https://oaxgzxjssfpbblsdzksp2fmsom0shnzi.lambda-url.ap-south-1.on.aws';
const STATE_ENDPOINT = `${API_BASE_URL}/state`;
const MAX_ACTIVITY_ENTRIES = 60;

async function readErrorMessage(response) {
  try {
    const text = await response.text();
    if (!text) return '';
    try {
      const parsed = JSON.parse(text);
      return parsed?.error || parsed?.message || text;
    } catch {
      return text;
    }
  } catch {
    return '';
  }
}

async function fetchRemoteState() {
  let response;
  try {
    response = await fetch(STATE_ENDPOINT, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Unable to reach the CareWeave backend service. Check your network connection and try again.'
    );
  }

  if (!response.ok) {
    const detail = await readErrorMessage(response);
    throw new Error(
      `Failed to load CareWeave data (HTTP ${response.status})${detail ? `: ${detail}` : '.'}`
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Received an invalid response from the CareWeave backend service.');
  }

  if (!data || typeof data !== 'object' || typeof data.version !== 'number' || !Number.isFinite(data.version)) {
    throw new Error('Backend returned an unexpected state payload.');
  }

  if (data.state !== null) {
    if (
      !data.state ||
      typeof data.state !== 'object' ||
      !Array.isArray(data.state.recipients) ||
      !Array.isArray(data.state.inventory) ||
      !Array.isArray(data.state.carePlans)
    ) {
      throw new Error('Backend state is malformed or missing required collections.');
    }
  }

  return { state: data.state, version: data.version };
}

async function saveRemoteState(state, expectedVersion) {
  let response;
  try {
    response = await fetch(STATE_ENDPOINT, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ state, expectedVersion }),
    });
  } catch {
    throw new Error(
      'Unable to save changes to the CareWeave backend service. Check your network connection and try again.'
    );
  }

  if (response.status === 409) {
    const err = new Error(
      'Conflict detected: newer CareWeave data was saved by another session. Please refresh the page and retry your action.'
    );
    err.status = 409;
    err.code = 'VERSION_CONFLICT';
    throw err;
  }

  if (!response.ok) {
    const detail = await readErrorMessage(response);
    throw new Error(
      `Failed to save CareWeave changes (HTTP ${response.status})${detail ? `: ${detail}` : '.'}`
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Received an invalid save confirmation from the CareWeave backend service.');
  }

  if (!data || data.success !== true) {
    throw new Error('Backend did not confirm that the CareWeave state was saved.');
  }

  return { success: true, version: data.version };
}

async function loadOrSeedRemote() {
  const { state, version } = await fetchRemoteState();
  if (state !== null) {
    return { state, version };
  }
  const seeded = createSeedState();
  const saved = await saveRemoteState(seeded, 0);
  return { state: seeded, version: saved.version };
}

function appendActivity(state, type, message) {
  const entry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    timestamp: new Date().toISOString(),
    message,
  };
  return [entry, ...(state.activityLog || [])].slice(0, MAX_ACTIVITY_ENTRIES);
}

function sanitizeNeeds(needsInput = {}) {
  const clean = {};
  for (const item of ALL_ITEMS) {
    const val = Math.floor(Number(needsInput[item.key]) || 0);
    if (val > 0) {
      clean[item.key] = Math.min(val, 99);
    }
  }
  return clean;
}

export async function getSnapshot() {
  const { state } = await loadOrSeedRemote();
  return computeDashboardSnapshot(state);
}

export async function resetDemoData() {
  const { version } = await fetchRemoteState();
  const fresh = createSeedState();
  await saveRemoteState(fresh, version);
  return computeDashboardSnapshot(fresh);
}

export async function addRecipient(payload) {
  const { state, version } = await loadOrSeedRemote();

  const urgency = URGENCY_LEVELS[payload.urgency] ? payload.urgency : null;
  if (!urgency) {
    throw new Error('Please select a valid urgency level.');
  }

  const needs = sanitizeNeeds(payload.needs);
  const totalNeeds = sumValues(needs);
  if (totalNeeds === 0) {
    throw new Error('Select at least one needed item with a quantity of 1 or more.');
  }

  const customId = String(payload.id || '').trim().toUpperCase();
  const id = customId || `CW-${state.nextRecipientNumber}`;

  if (!/^[A-Z0-9-]{3,16}$/.test(id)) {
    throw new Error('Anonymised ID must be 3–16 characters using letters, numbers, or hyphens.');
  }

  if (state.recipients.some((r) => r.id.toUpperCase() === id)) {
    throw new Error(`A recipient with anonymised ID ${id} already exists.`);
  }

  const notes = String(payload.notes || '').trim();
  const label = String(payload.label || '').trim() || `Profile ${id}`;

  const newRecipient = {
    id,
    label,
    urgency,
    registeredAt: new Date().toISOString(),
    needs,
    notes,
    synthetic: true,
  };

  const nextState = {
    ...state,
    nextRecipientNumber: customId ? state.nextRecipientNumber : state.nextRecipientNumber + 1,
    recipients: [...state.recipients, newRecipient],
    activityLog: appendActivity(
      state,
      'recipient',
      `Registered recipient ${id} (${URGENCY_LEVELS[urgency].label} urgency) with ${totalNeeds} requested item(s).`
    ),
  };

  await saveRemoteState(nextState, version);
  return {
    snapshot: computeDashboardSnapshot(nextState),
    recipient: newRecipient,
  };
}

export async function deleteRecipient(recipientId) {
  const { state, version } = await loadOrSeedRemote();
  const target = state.recipients.find((r) => r.id === recipientId);
  if (!target) {
    throw new Error('Recipient not found.');
  }

  const activePlan = state.carePlans.find((p) => p.recipientId === recipientId);
  if (activePlan && isPlanLocked(activePlan)) {
    throw new Error(
      'Cannot remove a recipient whose care package is already assigned or delivered. Update the delivery status to Pending first if needed.'
    );
  }

  const nextState = {
    ...state,
    recipients: state.recipients.filter((r) => r.id !== recipientId),
    carePlans: state.carePlans.filter((p) => p.recipientId !== recipientId),
    activityLog: appendActivity(
      state,
      'recipient',
      `Removed recipient ${recipientId} and released any unassigned reserved items back to inventory.`
    ),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

function applyStockAddition(inventory, itemKey, qty, nowIso) {
  let updated = false;
  const nextInventory = inventory.map((row) => {
    if (row.key !== itemKey) return row;
    updated = true;
    return {
      ...row,
      totalReceived: (Number(row.totalReceived) || 0) + qty,
      updatedAt: nowIso,
    };
  });
  if (!updated) {
    nextInventory.push({ key: itemKey, totalReceived: qty, updatedAt: nowIso });
  }
  return nextInventory;
}

export async function addStock(itemKey, amount, note = '') {
  const { state, version } = await loadOrSeedRemote();
  const meta = ITEM_BY_KEY[itemKey];
  if (!meta) {
    throw new Error('Invalid inventory item selected.');
  }

  const qty = Math.floor(Number(amount));
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Enter a whole number greater than 0 to add stock.');
  }
  if (qty > 10000) {
    throw new Error('Single donation batch cannot exceed 10,000 units.');
  }

  const nowIso = new Date().toISOString();
  const inventory = applyStockAddition(state.inventory, itemKey, qty, nowIso);

  const cleanNote = String(note || '').trim();
  const nextState = {
    ...state,
    inventory,
    activityLog: appendActivity(
      state,
      'inventory',
      `Added +${qty} ${meta.label} to donated inventory${cleanNote ? ` — ${cleanNote}` : ''}.`
    ),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

export async function setStockTotal(itemKey, newTotal, note = '') {
  const { state, version } = await loadOrSeedRemote();
  const meta = ITEM_BY_KEY[itemKey];
  if (!meta) {
    throw new Error('Invalid inventory item selected.');
  }

  const qty = Math.floor(Number(newTotal));
  if (!Number.isFinite(qty) || qty < 0) {
    throw new Error('Total stock quantity must be 0 or greater.');
  }
  if (qty > 100000) {
    throw new Error('Total stock quantity cannot exceed 100,000 units.');
  }

  const ledger = computeInventoryLedger(state.inventory, state.carePlans);
  const currentRow = ledger.byKey[itemKey];
  const minAllowed = currentRow?.committed ?? 0;

  if (qty < minAllowed) {
    throw new Error(
      `Cannot reduce ${meta.label} below ${minAllowed} (${currentRow.reserved} reserved + ${currentRow.delivered} delivered). Release unassigned plans first to lower stock.`
    );
  }

  const prevTotal = currentRow?.totalReceived ?? 0;
  const nowIso = new Date().toISOString();
  const inventory = state.inventory.map((row) =>
    row.key === itemKey ? { ...row, totalReceived: qty, updatedAt: nowIso } : row
  );

  const cleanNote = String(note || '').trim();
  const nextState = {
    ...state,
    inventory,
    activityLog: appendActivity(
      state,
      'inventory',
      `Adjusted ${meta.label} total stock from ${prevTotal} to ${qty}${cleanNote ? ` — ${cleanNote}` : ''}.`
    ),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

export async function generateCarePlans(options = {}) {
  const mode = options.mode === 'reallocate_unassigned' ? 'reallocate_unassigned' : 'incremental';
  const { state, version } = await loadOrSeedRemote();

  if (state.recipients.length === 0) {
    throw new Error('Register at least one recipient before generating care plans.');
  }

  const scenarioId = normalizeWeatherScenario(options.weatherScenario || state.weatherScenario || 'normal');
  const scenarioMeta = getWeatherScenarioMeta(scenarioId);

  const result = runAllocationEngine({
    recipients: state.recipients,
    inventory: state.inventory,
    existingPlans: state.carePlans,
    mode,
    nextPlanNumber: state.nextPlanNumber,
    referenceNow: Date.now(),
    weatherScenario: scenarioId,
  });

  const { summary } = result;
  const modeLabel =
    mode === 'reallocate_unassigned'
      ? `Re-ran weather-aware allocation (${scenarioMeta.label}, ${scenarioMeta.temperatureLabel})`
      : `Ran incremental weather-aware allocation (${scenarioMeta.label}, ${scenarioMeta.temperatureLabel})`;

  const message = `${modeLabel}: ${summary.generatedCount} created, ${summary.updatedCount} topped up, ${summary.newlyAllocatedUnits} unit(s) reserved (${summary.completeCount} complete, ${summary.partialCount} partial, ${summary.unfulfilledCount} unfulfilled).`;

  const nextState = {
    ...state,
    weatherScenario: scenarioId,
    carePlans: result.carePlans,
    nextPlanNumber: result.nextPlanNumber,
    activityLog: appendActivity(state, 'allocation', message),
  };

  await saveRemoteState(nextState, version);
  return {
    snapshot: computeDashboardSnapshot(nextState),
    summary,
  };
}

export async function releaseCarePlan(planId) {
  const { state, version } = await loadOrSeedRemote();
  const target = state.carePlans.find((p) => p.id === planId);
  if (!target) {
    throw new Error('Care plan not found.');
  }
  if (isPlanLocked(target)) {
    throw new Error('Only unassigned care plans with no delivered items can be released.');
  }

  const releasedUnits = sumValues(target.allocatedItems);
  const nextState = {
    ...state,
    carePlans: state.carePlans.filter((p) => p.id !== planId),
    activityLog: appendActivity(
      state,
      'allocation',
      `Released care plan ${planId} (${target.recipientId}) — returned ${releasedUnits} reserved unit(s) to available stock.`
    ),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

export async function assignVolunteer(planId, volunteerName) {
  const { state, version } = await loadOrSeedRemote();
  const target = state.carePlans.find((p) => p.id === planId);
  if (!target) {
    throw new Error('Care plan not found.');
  }
  if (sumValues(target.allocatedItems) === 0) {
    throw new Error('Cannot assign a volunteer to an unfulfilled package with 0 allocated items.');
  }
  if (target.deliveryStatus === 'delivered') {
    throw new Error('This package has already been delivered.');
  }

  const cleanName = String(volunteerName || '').trim();
  if (cleanName.length < 2) {
    throw new Error('Please choose or enter a volunteer name (at least 2 characters).');
  }

  const nowIso = new Date().toISOString();
  const nextStatus =
    target.deliveryStatus === 'partially_delivered' ? 'partially_delivered' : 'assigned';

  const carePlans = state.carePlans.map((p) =>
    p.id === planId
      ? {
          ...p,
          volunteerName: cleanName,
          deliveryStatus: nextStatus,
          assignedAt: p.assignedAt || nowIso,
          updatedAt: nowIso,
        }
      : p
  );

  const nextState = {
    ...state,
    carePlans,
    activityLog: appendActivity(
      state,
      'delivery',
      `Assigned volunteer ${cleanName} to package ${planId} (${target.recipientId}). Status is ${nextStatus === 'assigned' ? 'Assigned (not yet delivered)' : 'Partially Delivered'}.`
    ),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

export async function updateDeliveryStatus(planId, nextStatus, details = {}) {
  const { state, version } = await loadOrSeedRemote();
  const target = state.carePlans.find((p) => p.id === planId);
  if (!target) {
    throw new Error('Care plan not found.');
  }

  const validStatuses = ['pending', 'assigned', 'partially_delivered', 'delivered'];
  if (!validStatuses.includes(nextStatus)) {
    throw new Error('Invalid delivery status.');
  }

  const totalAllocated = sumValues(target.allocatedItems);
  if (totalAllocated === 0 && nextStatus !== 'pending') {
    throw new Error('Cannot mark an empty care package as assigned or delivered.');
  }

  const volunteerName =
    details.volunteerName !== undefined
      ? String(details.volunteerName).trim()
      : target.volunteerName || '';

  if (
    (nextStatus === 'assigned' || nextStatus === 'partially_delivered' || nextStatus === 'delivered') &&
    volunteerName.length < 2
  ) {
    throw new Error('Assign a volunteer before updating status to Assigned, Partially Delivered, or Delivered.');
  }

  let nextDeliveredItems = {};
  if (nextStatus === 'delivered') {
    // Move all allocated items into delivered stock.
    nextDeliveredItems = { ...target.allocatedItems };
  } else if (nextStatus === 'partially_delivered') {
    const incoming = details.deliveredItems || {};
    let sumDeliv = 0;
    for (const [key, allocQty] of Object.entries(target.allocatedItems || {})) {
      const val = Math.floor(Number(incoming[key]) || 0);
      if (val < 0 || val > allocQty) {
        const label = ITEM_BY_KEY[key]?.label || key;
        throw new Error(`Delivered quantity for ${label} must be between 0 and ${allocQty}.`);
      }
      if (val > 0) {
        nextDeliveredItems[key] = val;
        sumDeliv += val;
      }
    }
    if (sumDeliv === 0) {
      throw new Error('Enter at least 1 delivered item for a partial delivery.');
    }
    if (sumDeliv === totalAllocated) {
      // Every allocated item was handed off, so escalate cleanly to delivered.
      nextStatus = 'delivered';
    }
  } else {
    // pending or assigned: stock remains reserved, NOT delivered.
    nextDeliveredItems = {};
  }

  const nowIso = new Date().toISOString();
  const deliveryNote =
    details.note !== undefined ? String(details.note).trim() : target.deliveryNote || '';

  const carePlans = state.carePlans.map((p) => {
    if (p.id !== planId) return p;
    return {
      ...p,
      deliveryStatus: nextStatus,
      volunteerName: nextStatus === 'pending' ? '' : volunteerName,
      assignedAt: nextStatus === 'pending' ? null : p.assignedAt || nowIso,
      deliveredAt: nextStatus === 'delivered' ? nowIso : null,
      deliveredItems: nextDeliveredItems,
      deliveryNote,
      updatedAt: nowIso,
    };
  });

  const deliveredCount = sumValues(nextDeliveredItems);
  const statusMessages = {
    pending: `Reset package ${planId} (${target.recipientId}) to Pending assignment. Stock remains reserved.`,
    assigned: `Package ${planId} (${target.recipientId}) marked Assigned to ${volunteerName}. Not yet counted as delivered.`,
    partially_delivered: `Package ${planId} (${target.recipientId}) marked Partially Delivered (${deliveredCount} of ${totalAllocated} allocated items handed off; ${totalAllocated - deliveredCount} still reserved).`,
    delivered: `Completed delivery of package ${planId} (${target.recipientId}) by ${volunteerName}. ${deliveredCount} item(s) finalized as delivered stock.`,
  };

  const nextState = {
    ...state,
    carePlans,
    activityLog: appendActivity(state, 'delivery', statusMessages[nextStatus]),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

/**
 * CareWeave 2.0 Extensions — Backward-compatible remote operations.
 * All mutations use the exact same GET -> validate -> PUT (expectedVersion) pattern.
 */

export async function setWeatherScenario(scenarioId) {
  if (!WEATHER_SCENARIOS[scenarioId]) {
    throw new Error('Please choose a valid simulated weather scenario.');
  }

  const { state, version } = await loadOrSeedRemote();
  const meta = getWeatherScenarioMeta(scenarioId);

  const nextState = {
    ...state,
    weatherScenario: scenarioId,
    activityLog: appendActivity(
      state,
      'weather',
      `Updated simulated weather scenario to ${meta.label} (${meta.temperatureLabel}, +${meta.severityPoints} risk pts). Locked care plans were not modified.`
    ),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

export async function submitDonationPledge(payload = {}) {
  const { state, version } = await loadOrSeedRemote();

  const donorName = String(payload.donorName || '').trim();
  if (donorName.length < 2) {
    throw new Error('Enter your name or synthetic donor label (at least 2 characters).');
  }

  const items = sanitizeNeeds(payload.items || {});
  const totalUnits = sumValues(items);
  if (totalUnits === 0) {
    throw new Error('Select at least one supply item with a quantity of 1 or more to pledge.');
  }

  const existingPledges = Array.isArray(state.donationPledges) ? state.donationPledges : [];
  const nextNumber = Number(state.nextPledgeNumber) || existingPledges.length + 1;
  const pledgeId = `PLG-${String(nextNumber).padStart(4, '0')}`;
  const nowIso = new Date().toISOString();

  const pledge = {
    id: pledgeId,
    donorName,
    items,
    totalUnits,
    note: String(payload.note || '').trim(),
    status: 'pending',
    createdAt: nowIso,
    reviewedAt: null,
    coordinatorNote: '',
  };

  const nextState = {
    ...state,
    nextPledgeNumber: nextNumber + 1,
    donationPledges: [pledge, ...existingPledges],
    activityLog: appendActivity(
      state,
      'pledge',
      `New donation pledge ${pledgeId} from ${donorName} (${totalUnits} item unit(s)) — pending coordinator verification. Inventory unchanged until approved.`
    ),
  };

  await saveRemoteState(nextState, version);
  return {
    snapshot: computeDashboardSnapshot(nextState),
    pledge,
  };
}

export async function reviewDonationPledge(pledgeId, decision, coordinatorNote = '') {
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new Error('Decision must be either approved or rejected.');
  }

  const { state, version } = await loadOrSeedRemote();
  const existingPledges = Array.isArray(state.donationPledges) ? state.donationPledges : [];
  const target = existingPledges.find((p) => p.id === pledgeId);
  if (!target) {
    throw new Error('Donation pledge not found.');
  }
  if (target.status !== 'pending') {
    throw new Error(`Pledge ${pledgeId} has already been ${target.status}.`);
  }

  const nowIso = new Date().toISOString();
  const cleanNote = String(coordinatorNote || '').trim();
  let nextInventory = state.inventory;

  if (decision === 'approved') {
    // Reuse the shared applyStockAddition helper used by addStock, applied atomically
    // in the same optimistic-concurrency PUT so pledge status and stock never diverge.
    for (const [key, rawQty] of Object.entries(target.items || {})) {
      const qty = Math.floor(Number(rawQty) || 0);
      if (qty > 0 && ITEM_BY_KEY[key]) {
        nextInventory = applyStockAddition(nextInventory, key, qty, nowIso);
      }
    }
  }

  const donationPledges = existingPledges.map((p) =>
    p.id === pledgeId
      ? {
          ...p,
          status: decision,
          reviewedAt: nowIso,
          coordinatorNote: cleanNote,
        }
      : p
  );

  const summaryMsg =
    decision === 'approved'
      ? `Approved donation pledge ${pledgeId} (${target.donorName}) — added +${target.totalUnits} unit(s) to available inventory.`
      : `Rejected donation pledge ${pledgeId} (${target.donorName})${cleanNote ? ` — ${cleanNote}` : '.'}`;

  const nextState = {
    ...state,
    inventory: nextInventory,
    donationPledges,
    activityLog: appendActivity(state, decision === 'approved' ? 'inventory' : 'pledge', summaryMsg),
  };

  await saveRemoteState(nextState, version);
  return computeDashboardSnapshot(nextState);
}

/**
 * Privacy-safe lookup returning only a single recipient's own request status.
 * Does not expose other recipients or private coordinator notes.
 */
export async function getRecipientStatusById(recipientId) {
  const cleanId = String(recipientId || '').trim().toUpperCase();
  if (!cleanId) {
    throw new Error('Enter your anonymised Request ID (for example, CW-1001).');
  }

  const snapshot = await getSnapshot();
  const match = snapshot.recipients.find((r) => r.id.toUpperCase() === cleanId);
  if (!match) {
    return null;
  }

  return {
    id: match.id,
    label: match.label,
    urgency: match.urgency,
    registeredAt: match.registeredAt,
    needs: match.needs,
    requestedTotal: match.requestedTotal,
    allocatedTotal: match.allocatedTotal,
    deliveredTotal: match.deliveredTotal,
    missingTotal: match.missingTotal,
    derivedStatus: match.derivedStatus,
    riskBandLabel: match.risk?.bandLabel || 'Moderate',
    carePlan: match.carePlan
      ? {
          id: match.carePlan.id,
          fulfilmentStatus: match.carePlan.fulfilmentStatus,
          deliveryStatus: match.carePlan.deliveryStatus,
          allocatedItems: match.carePlan.allocatedItems,
          deliveredItems: match.carePlan.deliveredItems,
          missingItems: match.carePlan.missingItems,
          volunteerAssigned: Boolean(match.carePlan.volunteerName),
          updatedAt: match.carePlan.updatedAt,
        }
      : null,
  };
}

/**
 * Lookup returning a single donation pledge's current verification status.
 */
export async function getPledgeStatusById(pledgeId) {
  const cleanId = String(pledgeId || '').trim().toUpperCase();
  if (!cleanId) {
    throw new Error('Enter your Pledge ID (for example, PLG-0001).');
  }

  const snapshot = await getSnapshot();
  return snapshot.donationPledges.find((p) => p.id.toUpperCase() === cleanId) || null;
}
