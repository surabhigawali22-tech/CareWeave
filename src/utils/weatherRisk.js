/**
 * CareWeave 2.0 — Simulated Weather Scenarios & Deterministic Risk Scoring
 * ------------------------------------------------------------------------
 * Pure, explainable operational heuristics (NOT clinically validated risk assessments
 * and NOT live weather forecasts). All scores are deterministic and capped at 80 points.
 *
 * Scoring breakdown (max 80 pts):
 *   1. Base urgency:             Critical 40 | High 30 | Medium 20 | Low 10
 *   2. Simulated weather:        Normal (12°C) 0 | Cold Wave (5°C) 10 | Severe Cold (0°C) 20
 *   3. Unmet warmth items:       0 missing = 0 | 1 missing = 5 | 2+ missing = 10
 *   4. Waiting time:             +1 pt per full waiting day, capped at 10
 *
 * Risk bands:
 *   60–80: Very High
 *   45–59: High
 *   30–44: Moderate
 *    < 30: Lower
 */

import { NEED_CATEGORIES, URGENCY_LEVELS } from '../data/catalog.js';

export const WEATHER_SCENARIOS = {
  normal: {
    id: 'normal',
    label: 'Normal Winter',
    temperatureC: 12,
    temperatureLabel: '12°C',
    severityPoints: 0,
    shortDescription: 'Routine seasonal winter demand; base urgency governs priority.',
    guidance: 'Focus on clearing long-waiting requests and rebuilding scarce warmth reserves.',
    badgeClass: 'bg-[#E8F0ED] text-[#1A3C34] border-[#C6D8D1]',
    accentClass: 'text-[#1A3C34]',
    panelClass: 'border-[#C6D8D1] bg-[#F2F7F5]',
  },
  cold_wave: {
    id: 'cold_wave',
    label: 'Cold Wave',
    temperatureC: 5,
    temperatureLabel: '5°C',
    severityPoints: 10,
    shortDescription: 'Simulated cold snap elevating overnight exposure across all open needs.',
    guidance: 'Prioritise recipients with unmet coats, sweaters, socks, or blankets.',
    badgeClass: 'bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]',
    accentClass: 'text-[#925808]',
    panelClass: 'border-[#F0D7A6] bg-[#FFF9ED]',
  },
  severe_cold: {
    id: 'severe_cold',
    label: 'Severe Cold',
    temperatureC: 0,
    temperatureLabel: '0°C',
    severityPoints: 20,
    shortDescription: 'Simulated freezing conditions requiring immediate warmth-first triage.',
    guidance: 'Expedite very-high-risk kits and trigger targeted warmth donation drives.',
    badgeClass: 'bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]',
    accentClass: 'text-[#A23525]',
    panelClass: 'border-[#F0C4BC] bg-[#FDF3F1]',
  },
};

export const WEATHER_SCENARIO_ORDER = ['normal', 'cold_wave', 'severe_cold'];

export const RISK_BANDS = {
  very_high: {
    id: 'very_high',
    label: 'Very High',
    rangeLabel: '60–80',
    badgeClass: 'bg-[#FCECE9] text-[#9A2D1E] border-[#F0C4BC]',
    barClass: 'bg-[#B43E2D]',
    dotClass: 'bg-[#B43E2D]',
  },
  high: {
    id: 'high',
    label: 'High',
    rangeLabel: '45–59',
    badgeClass: 'bg-[#FEF5E4] text-[#8E5507] border-[#F0D7A6]',
    barClass: 'bg-[#C27803]',
    dotClass: 'bg-[#C27803]',
  },
  moderate: {
    id: 'moderate',
    label: 'Moderate',
    rangeLabel: '30–44',
    badgeClass: 'bg-[#E6F2F2] text-[#1F5F5D] border-[#BFDCDB]',
    barClass: 'bg-[#2B7A78]',
    dotClass: 'bg-[#2B7A78]',
  },
  lower: {
    id: 'lower',
    label: 'Lower',
    rangeLabel: '< 30',
    badgeClass: 'bg-[#EFEEEA] text-[#4A5550] border-[#D8D4C9]',
    barClass: 'bg-[#6F7B75]',
    dotClass: 'bg-[#6F7B75]',
  },
};

const URGENCY_RISK_POINTS = {
  critical: 40,
  high: 30,
  medium: 20,
  low: 10,
};

const WARMTH_KEYS = (NEED_CATEGORIES.find((c) => c.id === 'warmth')?.items || []).map((i) => i.key);

export function normalizeWeatherScenario(scenarioId) {
  return WEATHER_SCENARIOS[scenarioId] ? scenarioId : 'normal';
}

export function getWeatherScenarioMeta(scenarioId) {
  return WEATHER_SCENARIOS[normalizeWeatherScenario(scenarioId)];
}

export function getRiskBand(score) {
  if (score >= 60) return RISK_BANDS.very_high;
  if (score >= 45) return RISK_BANDS.high;
  if (score >= 30) return RISK_BANDS.moderate;
  return RISK_BANDS.lower;
}

/**
 * Count unmet warmth item units for a recipient.
 * - mode 'unallocated': compares requested vs allocated (shows missing warmth after allocation)
 * - mode 'undelivered': compares requested vs delivered (used for fair priority ordering & locked kits)
 */
export function countUnmetWarmthItems(recipient, carePlan = null, mode = 'undelivered') {
  const needs = recipient?.needs || {};
  let unmet = 0;

  for (const key of WARMTH_KEYS) {
    const req = Math.max(0, Math.floor(Number(needs[key]) || 0));
    if (req === 0) continue;
    const covered =
      mode === 'unallocated'
        ? Math.max(
            Math.floor(Number(carePlan?.allocatedItems?.[key]) || 0),
            Math.floor(Number(carePlan?.deliveredItems?.[key]) || 0)
          )
        : Math.floor(Number(carePlan?.deliveredItems?.[key]) || 0);
    unmet += Math.max(0, req - covered);
  }

  return unmet;
}

export function computeWaitingDays(registeredAt, referenceNow = Date.now()) {
  if (!registeredAt) return 0;
  const ms = Math.max(0, referenceNow - new Date(registeredAt).getTime());
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

/**
 * Compute deterministic, explainable operational risk assessment for one recipient.
 */
export function computeRecipientRisk(
  recipient,
  scenarioId = 'normal',
  { carePlan = null, referenceNow = Date.now(), warmthMode = 'undelivered' } = {}
) {
  const scenario = getWeatherScenarioMeta(scenarioId);
  const urgencyMeta = URGENCY_LEVELS[recipient?.urgency] || URGENCY_LEVELS.low;

  const urgencyPoints = URGENCY_RISK_POINTS[recipient?.urgency] ?? 10;
  const weatherPoints = scenario.severityPoints;

  const unmetWarmthCount = countUnmetWarmthItems(recipient, carePlan, warmthMode);
  const warmthPoints = unmetWarmthCount >= 2 ? 10 : unmetWarmthCount === 1 ? 5 : 0;

  const waitingDays = computeWaitingDays(recipient?.registeredAt, referenceNow);
  const waitingPoints = Math.min(10, Math.max(0, waitingDays));

  const score = Math.min(80, urgencyPoints + weatherPoints + warmthPoints + waitingPoints);
  const band = getRiskBand(score);

  const factors = [
    {
      key: 'urgency',
      label: 'Base Urgency',
      points: urgencyPoints,
      maxPoints: 40,
      detail: `${urgencyMeta.label} urgency tier`,
    },
    {
      key: 'weather',
      label: 'Simulated Weather',
      points: weatherPoints,
      maxPoints: 20,
      detail: `${scenario.label} (${scenario.temperatureLabel})`,
    },
    {
      key: 'warmth',
      label: 'Unmet Warmth',
      points: warmthPoints,
      maxPoints: 10,
      detail:
        unmetWarmthCount === 0
          ? 'No unmet warmth items'
          : `${unmetWarmthCount} unmet warmth unit${unmetWarmthCount === 1 ? '' : 's'}`,
    },
    {
      key: 'waiting',
      label: 'Waiting Time',
      points: waitingPoints,
      maxPoints: 10,
      detail: `${waitingDays} waiting day${waitingDays === 1 ? '' : 's'} (cap 10)`,
    },
  ];

  const warmthPhrase =
    unmetWarmthCount === 0
      ? 'no unmet warmth items'
      : `${unmetWarmthCount} unmet warmth unit${unmetWarmthCount === 1 ? '' : 's'}`;

  const explanation = `Score ${score}/80 (${band.label} risk) under simulated ${scenario.label} (${scenario.temperatureLabel}): ${urgencyMeta.label} urgency (+${urgencyPoints}), weather severity (+${weatherPoints}), ${warmthPhrase} (+${warmthPoints}), and ${waitingDays}d wait (+${waitingPoints}).`;

  return {
    score,
    maxScore: 80,
    band: band.id,
    bandLabel: band.label,
    bandMeta: band,
    scenarioId: scenario.id,
    scenarioLabel: `${scenario.label} (${scenario.temperatureLabel})`,
    urgencyPoints,
    weatherPoints,
    warmthPoints,
    waitingPoints,
    unmetWarmthCount,
    waitingDays,
    factors,
    explanation,
  };
}

/**
 * Deterministic comparator using the Combined Winter Response Intelligence Engine:
 *   1. Higher combined risk score
 *   2. Higher original urgency rank
 *   3. Earlier registration timestamp (longer waiting time)
 *   4. Stable lexicographical anonymised ID
 */
export function compareRecipientsWithRisk(a, b, riskById = {}) {
  const scoreA = riskById[a.id]?.score ?? 0;
  const scoreB = riskById[b.id]?.score ?? 0;
  if (scoreB !== scoreA) return scoreB - scoreA;

  const rankA = URGENCY_LEVELS[a.urgency]?.rank ?? 0;
  const rankB = URGENCY_LEVELS[b.urgency]?.rank ?? 0;
  if (rankB !== rankA) return rankB - rankA;

  const timeA = new Date(a.registeredAt).getTime();
  const timeB = new Date(b.registeredAt).getTime();
  if (timeA !== timeB) return timeA - timeB;

  return String(a.id).localeCompare(String(b.id));
}

/**
 * Derive actionable donation recommendations directly from real unmet needs & inventory.
 */
export function computeDonationRecommendations({
  missingByItem = [],
  ledger = { items: [] },
  categoryBreakdown = [],
}) {
  const recommendations = [];

  const depletedNeeded = missingByItem.filter((item) => item.availableStock === 0);
  const topMissing = [...missingByItem].sort(
    (a, b) =>
      (a.availableStock === 0 ? 0 : 1) - (b.availableStock === 0 ? 0 : 1) ||
      b.shortfall - a.shortfall ||
      b.affectedRecipients - a.affectedRecipients ||
      a.label.localeCompare(b.label)
  );

  for (const item of topMissing) {
    const unitWord = item.shortfall === 1 ? 'unit' : 'units';
    const recWord = item.affectedRecipients === 1 ? 'request' : 'requests';
    const availabilityNote =
      item.availableStock === 0
        ? 'currently unavailable (0 in stock)'
        : `low (${item.availableStock} available)`;

    const isWarmth = item.category === 'warmth';
    const severity =
      item.availableStock === 0 && isWarmth
        ? 'critical'
        : item.availableStock === 0
          ? 'high'
          : 'moderate';

    recommendations.push({
      id: `rec-${item.key}`,
      key: item.key,
      label: item.label,
      category: item.category,
      categoryLabel: item.categoryLabel,
      shortfall: item.shortfall,
      availableStock: item.availableStock,
      affectedRecipients: item.affectedRecipients,
      severity,
      message: `${item.label} is ${availabilityNote}, with ${item.shortfall} ${unitWord} of unmet demand across ${item.affectedRecipients} registered ${recWord}.`,
    });
  }

  const zeroStockUnused = (ledger.items || []).filter(
    (item) => item.available === 0 && !missingByItem.some((m) => m.key === item.key)
  );

  const shortageCategories = [...categoryBreakdown]
    .filter((cat) => cat.pending > 0)
    .sort((a, b) => b.pending - a.pending);

  return {
    items: recommendations,
    depletedNeededCount: depletedNeeded.length,
    zeroStockBufferItems: zeroStockUnused.map((i) => ({ key: i.key, label: i.label, categoryLabel: i.categoryLabel })),
    topCategory: shortageCategories[0] || null,
    totalUnmetUnits: missingByItem.reduce((sum, item) => sum + item.shortfall, 0),
  };
}
