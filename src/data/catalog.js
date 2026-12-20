export const NEED_CATEGORIES = [
  {
    id: 'warmth',
    label: 'Warmth',
    description: 'Thermal outerwear, layering, and cold-weather bedding.',
    accent: '#1A3C34',
    softBg: '#E8F0ED',
    items: [
      { key: 'jacket', label: 'Jacket', unit: 'unit', plural: 'jackets', category: 'warmth', lowThreshold: 2 },
      { key: 'sweater', label: 'Sweater', unit: 'unit', plural: 'sweaters', category: 'warmth', lowThreshold: 2 },
      { key: 'socks', label: 'Socks', unit: 'pair', plural: 'pairs', category: 'warmth', lowThreshold: 4 },
      { key: 'blanket', label: 'Blanket', unit: 'unit', plural: 'blankets', category: 'warmth', lowThreshold: 2 },
    ],
  },
  {
    id: 'hygiene',
    label: 'Hygiene',
    description: 'Everyday sanitation, dental care, and personal dignity essentials.',
    accent: '#2B7A78',
    softBg: '#E6F2F2',
    items: [
      { key: 'soap', label: 'Soap', unit: 'bar', plural: 'bars', category: 'hygiene', lowThreshold: 3 },
      { key: 'toothbrush', label: 'Toothbrush', unit: 'unit', plural: 'toothbrushes', category: 'hygiene', lowThreshold: 2 },
      { key: 'toothpaste', label: 'Toothpaste', unit: 'tube', plural: 'tubes', category: 'hygiene', lowThreshold: 2 },
      { key: 'sanitary_products', label: 'Sanitary Products', unit: 'pack', plural: 'packs', category: 'hygiene', lowThreshold: 2 },
    ],
  },
  {
    id: 'first_aid',
    label: 'Basic First Aid',
    description: 'Sterile wound-care and minor winter injury supplies.',
    accent: '#8B5E3C',
    softBg: '#F4ECE6',
    items: [
      { key: 'bandages', label: 'Bandages', unit: 'pack', plural: 'packs', category: 'first_aid', lowThreshold: 2 },
      { key: 'gauze', label: 'Gauze', unit: 'roll', plural: 'rolls', category: 'first_aid', lowThreshold: 2 },
      { key: 'antiseptic', label: 'Antiseptic', unit: 'bottle', plural: 'bottles', category: 'first_aid', lowThreshold: 2 },
    ],
  },
];

export const ALL_ITEMS = NEED_CATEGORIES.flatMap((cat) =>
  cat.items.map((item) => ({ ...item, categoryLabel: cat.label }))
);

export const ITEM_BY_KEY = Object.fromEntries(ALL_ITEMS.map((item) => [item.key, item]));

export const CATEGORY_BY_ID = Object.fromEntries(NEED_CATEGORIES.map((cat) => [cat.id, cat]));

export const URGENCY_LEVELS = {
  critical: {
    id: 'critical',
    label: 'Critical',
    rank: 4,
    baseScore: 400,
    description: 'Immediate exposure or health risk (e.g., unsheltered in freezing conditions).',
    badgeClass: 'bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]',
    dotClass: 'bg-[#B43E2D]',
  },
  high: {
    id: 'high',
    label: 'High',
    rank: 3,
    baseScore: 300,
    description: 'Severe shortage of warmth or hygiene essentials within 24–48 hours.',
    badgeClass: 'bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]',
    dotClass: 'bg-[#C27803]',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    rank: 2,
    baseScore: 200,
    description: 'Important winter-care gaps; temporary shelter or partial supplies available.',
    badgeClass: 'bg-[#E6F2F2] text-[#21615F] border-[#C4DFDF]',
    dotClass: 'bg-[#2B7A78]',
  },
  low: {
    id: 'low',
    label: 'Low',
    rank: 1,
    baseScore: 100,
    description: 'Preventive replenishment or upcoming cold-snap preparation.',
    badgeClass: 'bg-[#EFEEEA] text-[#4F5A55] border-[#DCD9D0]',
    dotClass: 'bg-[#6F7B75]',
  },
};

export const URGENCY_ORDER = ['critical', 'high', 'medium', 'low'];

export const DELIVERY_STATUS_META = {
  pending: {
    id: 'pending',
    label: 'Pending',
    shortLabel: 'Pending',
    description: 'Care package is prepared with reserved stock; awaiting volunteer assignment.',
    badgeClass: 'bg-[#EFEEEA] text-[#4A5550] border-[#D8D4C9]',
  },
  assigned: {
    id: 'assigned',
    label: 'Assigned',
    shortLabel: 'Assigned',
    description: 'Volunteer assigned and stock remains reserved. Not yet counted as delivered.',
    badgeClass: 'bg-[#E6F2F2] text-[#1F5F5D] border-[#BFDCDB]',
  },
  partially_delivered: {
    id: 'partially_delivered',
    label: 'Partially Delivered',
    shortLabel: 'Partial Delivery',
    description: 'Some items handed off; undelivered items remain reserved for follow-up.',
    badgeClass: 'bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]',
  },
  delivered: {
    id: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    description: 'Hand-off confirmed. Allocated stock is finalized as delivered.',
    badgeClass: 'bg-[#E6F2EC] text-[#18563F] border-[#C1DEC9]',
  },
};

export const FULFILMENT_STATUS_META = {
  complete: {
    id: 'complete',
    label: 'Complete',
    badgeClass: 'bg-[#E6F2EC] text-[#18563F] border-[#C1DEC9]',
  },
  partial: {
    id: 'partial',
    label: 'Partial',
    badgeClass: 'bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]',
  },
  unfulfilled: {
    id: 'unfulfilled',
    label: 'Unfulfilled',
    badgeClass: 'bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]',
  },
};

export const RECIPIENT_STATUS_META = {
  pending: {
    id: 'pending',
    label: 'Pending Allocation',
    badgeClass: 'bg-[#EFEEEA] text-[#4A5550] border-[#D8D4C9]',
  },
  unfulfilled: {
    id: 'unfulfilled',
    label: 'Awaiting Stock',
    badgeClass: 'bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]',
  },
  care_plan_ready: {
    id: 'care_plan_ready',
    label: 'Care Plan Ready',
    badgeClass: 'bg-[#E8F0ED] text-[#1A3C34] border-[#C6D8D1]',
  },
  assigned: {
    id: 'assigned',
    label: 'Volunteer Assigned',
    badgeClass: 'bg-[#E6F2F2] text-[#1F5F5D] border-[#BFDCDB]',
  },
  partially_delivered: {
    id: 'partially_delivered',
    label: 'Partially Delivered',
    badgeClass: 'bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]',
  },
  delivered: {
    id: 'delivered',
    label: 'Delivered',
    badgeClass: 'bg-[#E6F2EC] text-[#18563F] border-[#C1DEC9]',
  },
};

export const PLEDGE_STATUS_META = {
  pending: {
    id: 'pending',
    label: 'Pending Verification',
    badgeClass: 'bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]',
  },
  approved: {
    id: 'approved',
    label: 'Approved & Stocked',
    badgeClass: 'bg-[#E6F2EC] text-[#18563F] border-[#C1DEC9]',
  },
  rejected: {
    id: 'rejected',
    label: 'Rejected',
    badgeClass: 'bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]',
  },
};

export const DEMO_VOLUNTEERS = [
  'Elena Vance (Synthetic)',
  'Marcus Chen (Synthetic)',
  'Priya Nair (Synthetic)',
  'David Okafor (Synthetic)',
];
