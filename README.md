# CareWeave — Intelligent Winter-Care Coordination Platform

CareWeave is a responsive React + Vite + Tailwind CSS frontend prototype that helps community volunteers and relief coordinators register vulnerable people's winter-care needs, allocate scarce donated supplies deterministically, generate transparent care plans, and track verified volunteer deliveries.

> **Prototype Status:** This application runs entirely in the browser using `localStorage` via a decoupled service layer (`src/services/careweave.js`). All seeded recipients, inventory, and volunteer names are **synthetic demo data**. No backend or AWS services are connected yet.

---

## Features

1. **Dashboard** — Live metrics derived directly from app state (registered recipients, pending requests, care packages ready, completed deliveries), inventory overview, priority queue, and audit activity log.
2. **Recipients** — Searchable, filterable register of anonymised IDs (`CW-1001`, etc.), urgency levels, waiting time, derived status, detail modal, and validated add-recipient form across:
   - **Warmth:** Jacket, Sweater, Socks, Blanket
   - **Hygiene:** Soap, Toothbrush, Toothpaste, Sanitary Products
   - **Basic First Aid:** Bandages, Gauze, Antiseptic
3. **Inventory** — Tracks every donated item across **Total**, **Available**, **Reserved**, and **Delivered** stock (`Available + Reserved + Delivered = Total`). Supports adding donated batches and adjusting totals with validation preventing reduction below committed stock.
4. **Care Plans** — Runs the deterministic allocation engine (`src/utils/allocation.js`) to build personalised kits, show complete/partial/unfulfilled fulfilment, list missing items, and display an item-by-item explanation trace. Supports both incremental allocation and re-running the unassigned queue.
5. **Deliveries** — Assign synthetic or custom volunteers to reserved packages and update statuses (`Pending`, `Assigned`, `Partially Delivered`, `Delivered`). Partial deliveries track exact handed-off quantities while keeping undelivered items reserved. Packages marked `Assigned` are never counted as completed deliveries.
6. **Impact** — Real-time fulfilment counts, allocated vs. delivered items, pending needs, category coverage bars, supply lifecycle summary, and a prioritized donation-gap table.

---

## Allocation Engine Rules (`src/utils/allocation.js`)

The allocation engine is pure and deterministic:

1. **Urgency Tier:** `Critical` → `High` → `Medium` → `Low`
2. **Waiting Time:** Earlier registration timestamp (`registeredAt`) is served first
3. **Tie-Breaker:** Lexicographical order of anonymised recipient ID

Stock invariants enforced on every run:
- Allocations never exceed available stock.
- Double allocation is prevented by deducting from a working pool as each recipient is processed.
- Assigned, partially delivered, and delivered care plans are locked during re-allocation runs.
- Every care plan records a human-readable explanation and per-item decision trace.

---

## Architecture & Future Backend Swap

```text
src/
├── data/
│   ├── catalog.js         # Categories, items, urgency & status metadata
│   └── seed.js            # 3 synthetic demo recipients + sample inventory
├── utils/
│   ├── allocation.js      # Pure deterministic allocation engine & ledger math
│   └── formatters.js      # Date, waiting-time, and numeric formatting helpers
├── services/
│   └── careweave.js       # ALL data operations & localStorage persistence
├── components/
│   ├── layout/AppShell.jsx
│   └── ui/                # Reusable Badge, Button, Card, Modal, ProgressBar, etc.
├── pages/
│   ├── DashboardPage.jsx
│   ├── RecipientsPage.jsx
│   ├── InventoryPage.jsx
│   ├── CarePlansPage.jsx
│   ├── DeliveriesPage.jsx
│   └── ImpactPage.jsx
├── App.jsx
├── main.jsx
└── index.css
```

All reads and writes pass through async methods in `src/services/careweave.js`, allowing future replacement with API requests (e.g., AWS Lambda / API Gateway) without rewriting UI components.

---

## Running Locally

Prerequisites: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

To build for production:

```bash
npm run build
npm run preview
```

Use **Reset Synthetic Demo Data** in the sidebar at any time to restore the initial 3 synthetic recipients and sample inventory.
