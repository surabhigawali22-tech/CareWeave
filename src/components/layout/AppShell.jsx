import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Boxes,
  ClipboardList,
  Truck,
  HandHeart,
  BarChart3,
  Menu,
  X,
  RotateCcw,
  Cloud,
  ArrowLeft,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, subtitle: 'Weather-aware operations hub and combined risk intelligence' },
  { id: 'recipients', label: 'Recipients', icon: Users, subtitle: 'Anonymised vulnerability records and itemised winter-care requests' },
  { id: 'inventory', label: 'Inventory', icon: Boxes, subtitle: 'Track donated stock across available, reserved, and delivered units' },
  { id: 'donations', label: 'Pledges', icon: HandHeart, subtitle: 'Verify donor pledges before adding items to available inventory' },
  { id: 'care-plans', label: 'Care Plans', icon: ClipboardList, subtitle: 'Weather-aware priority allocation with full stock explanations' },
  { id: 'deliveries', label: 'Deliveries', icon: Truck, subtitle: 'Assign volunteers and track genuine delivery completion' },
  { id: 'impact', label: 'Impact', icon: BarChart3, subtitle: 'Real-time fulfilment metrics, allocated items, and remaining gaps' },
];

function CareWeaveLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2B7A78]/30 ring-1 ring-white/15">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#CFE8E5]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9c3.5-3.5 8.5-3.5 12 0" />
          <path d="M8 15c3.5 3.5 8.5 3.5 12 0" />
          <path d="M9 4c-3.5 3.5-3.5 8.5 0 12" />
          <path d="M15 8c3.5 3.5 3.5 8.5 0 12" />
        </svg>
      </div>
      <div className="min-w-0">
        <span className="block font-display text-base font-bold tracking-tight text-white">
          CareWeave
        </span>
        <span className="block text-[11px] font-medium text-[#A9C4BD]">
          Winter-Care Platform
        </span>
      </div>
    </div>
  );
}

export function AppShell({
  activePage,
  onNavigate,
  onGoHome,
  metrics,
  onResetDemo,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  const badgeFor = (id) => {
    if (!metrics) return null;
    if (id === 'recipients' && metrics.pendingAllocationCount > 0) {
      return { text: `${metrics.pendingAllocationCount}`, tone: 'bg-[#C27803]/90 text-white' };
    }
    if (id === 'donations' && metrics.pendingPledgesCount > 0) {
      return { text: `${metrics.pendingPledgesCount}`, tone: 'bg-[#C27803]/90 text-white' };
    }
    if (id === 'care-plans' && metrics.packagesReadyCount > 0) {
      return { text: `${metrics.packagesReadyCount}`, tone: 'bg-[#2B7A78] text-white' };
    }
    if (id === 'deliveries' && metrics.assignedDeliveriesCount > 0) {
      return { text: `${metrics.assignedDeliveriesCount}`, tone: 'bg-white/15 text-[#E5F2EF]' };
    }
    return null;
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#1A3C34] text-white">
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <CareWeaveLogo />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-[#A9C4BD] hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary navigation">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8FB0A8]">
          Coordination
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activePage;
          const badge = badgeFor(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-white text-[#1A3C34] shadow-xs'
                  : 'text-[#DCE9E5] hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] ${
                    active ? 'text-[#1A3C34]' : 'text-[#9AB9B1] group-hover:text-white'
                  }`}
                />
                {item.label}
              </span>
              {badge ? (
                <span
                  className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    active ? 'bg-[#1A3C34] text-white' : badge.tone
                  }`}
                >
                  {badge.text}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2.5">
        {onGoHome ? (
          <button
            type="button"
            onClick={onGoHome}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Portals / Landing Page
          </button>
        ) : null}

        <div className="rounded-xl bg-white/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#C7DBD5]">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <Cloud className="h-3.5 w-3.5 text-[#7FD1C8]" />
            AWS Demo Persistence
          </div>
          <p className="mt-1 text-[11px] text-[#A9C4BD]">
            Synced via Lambda &amp; DynamoDB with optimistic concurrency. Synthetic data only.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-[#DCE9E5] transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Synthetic Demo Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1D2421] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col shadow-sm">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#122621]/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64 min-w-0">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[#E4DFD5] bg-[#F7F5F0]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-[#DDD8CD] bg-white p-2 text-[#1D2421] hover:bg-[#EFECE5] lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-xl font-bold text-[#1D2421]">
                  {currentNav.label}
                </h1>
                <p className="hidden truncate text-xs text-[#5A6560] sm:block">
                  {currentNav.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6D8D1] bg-[#E8F0ED] px-2.5 py-1 text-[11px] font-medium text-[#1A3C34]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2B7A78]" />
                <span className="hidden sm:inline">Synthetic Demo Data</span>
                <span className="sm:hidden">Demo Data</span>
              </span>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-[#E4DFD5]/80 py-4 text-center text-xs text-[#7B8580]">
          CareWeave 2.0 Prototype · Synthetic demo records only · Coordinator Demo Role (No authentication)
        </footer>
      </div>
    </div>
  );
}
