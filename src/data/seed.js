import { ALL_ITEMS } from './catalog.js';

function daysAgoIso(days) {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

export function createSeedState() {
  // Synthetic sample inventory intentionally calibrated so the initial allocation run
  // clearly demonstrates priority ordering, complete fulfilment, and partial fulfilment.
  const initialTotals = {
    jacket: 1,            // CW-1001 (Critical) receives 1; CW-1003 (Medium) is missing 1
    sweater: 3,
    socks: 8,
    blanket: 2,           // CW-1001 & CW-1002 receive 1 each; CW-1003 is missing 1
    soap: 6,
    toothbrush: 4,
    toothpaste: 3,
    sanitary_products: 3,
    bandages: 5,
    gauze: 4,
    antiseptic: 1,        // CW-1001 receives 1; CW-1003 is missing 1
  };

  const inventory = ALL_ITEMS.map((item) => ({
    key: item.key,
    totalReceived: initialTotals[item.key] ?? 0,
    updatedAt: daysAgoIso(6),
  }));

  // 3 synthetic recipients with distinct needs, urgency levels, and waiting times.
  const recipients = [
    {
      id: 'CW-1001',
      label: 'Synthetic Profile A',
      urgency: 'critical',
      registeredAt: daysAgoIso(5),
      needs: {
        jacket: 1,
        blanket: 1,
        socks: 2,
        soap: 2,
        toothbrush: 1,
        toothpaste: 1,
        bandages: 2,
        antiseptic: 1,
      },
      notes:
        'Synthetic demo record: Older adult staying in an unheated temporary shelter near North Station. Prioritise heavy thermal layers and basic wound-care items.',
      synthetic: true,
    },
    {
      id: 'CW-1002',
      label: 'Synthetic Profile B',
      urgency: 'high',
      registeredAt: daysAgoIso(3),
      needs: {
        sweater: 1,
        socks: 2,
        blanket: 1,
        sanitary_products: 2,
        soap: 1,
        gauze: 2,
        bandages: 1,
      },
      notes:
        'Synthetic demo record: Two-person household transitioning into winter housing. Requesting warmth basics, hygiene essentials, and minor first-aid kit.',
      synthetic: true,
    },
    {
      id: 'CW-1003',
      label: 'Synthetic Profile C',
      urgency: 'medium',
      registeredAt: daysAgoIso(1),
      needs: {
        jacket: 1,
        sweater: 1,
        blanket: 1,
        toothbrush: 2,
        toothpaste: 2,
        soap: 1,
        antiseptic: 1,
      },
      notes:
        'Synthetic demo record: Day-shelter visitor seeking replacement winter outerwear and dental hygiene replenishment ahead of forecast drop in temperature.',
      synthetic: true,
    },
  ];

  const activityLog = [
    {
      id: 'act-seed-4',
      type: 'recipient',
      timestamp: daysAgoIso(1),
      message: 'Registered synthetic recipient CW-1003 (Medium urgency) with 9 requested items.',
    },
    {
      id: 'act-seed-3',
      type: 'recipient',
      timestamp: daysAgoIso(3),
      message: 'Registered synthetic recipient CW-1002 (High urgency) with 10 requested items.',
    },
    {
      id: 'act-seed-2',
      type: 'recipient',
      timestamp: daysAgoIso(5),
      message: 'Registered synthetic recipient CW-1001 (Critical urgency) with 11 requested items.',
    },
    {
      id: 'act-seed-1',
      type: 'inventory',
      timestamp: daysAgoIso(6),
      message: 'Seeded synthetic demo inventory (40 total donated winter-care units across 11 items).',
    },
  ];

  return {
    version: 1,
    isSyntheticDemo: true,
    weatherScenario: 'normal',
    nextRecipientNumber: 1004,
    nextPlanNumber: 1,
    nextPledgeNumber: 1,
    inventory,
    recipients,
    carePlans: [],
    donationPledges: [],
    activityLog,
  };
}
