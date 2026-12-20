import {
  CheckCircle2,
  Package,
  AlertCircle,
  HeartHandshake,
  TrendingUp,
  ArrowRight,
  FlaskConical,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { CategoryBadge } from '../components/ui/Badge.jsx';
import { ProgressBar, StockSplitBar } from '../components/ui/ProgressBar.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';

export function ImpactPage({ snapshot, onNavigate }) {
  const { metrics, categoryBreakdown, missingByItem, ledger } = snapshot;

  return (
    <div className="space-y-6 animate-cw-in">
      {/* Headline Impact Metrics — strictly derived from live state */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Fulfilled Requests"
          value={metrics.completedDeliveriesCount}
          sublabel={`${metrics.completePlansCount} complete plan${metrics.completePlansCount === 1 ? '' : 's'} prepared`}
          icon={CheckCircle2}
          tone="forest"
        />
        <StatCard
          label="Items Allocated"
          value={metrics.totalAllocatedUnits}
          sublabel={`${metrics.totalDeliveredUnits} delivered · ${metrics.totalReservedUnits} reserved`}
          icon={Package}
          tone="teal"
        />
        <StatCard
          label="Pending Needs"
          value={metrics.totalPendingNeedUnits}
          sublabel="Unallocated item units still needed"
          icon={AlertCircle}
          tone="amber"
        />
        <StatCard
          label="Allocation Coverage"
          value={`${metrics.allocationRatePct}%`}
          sublabel={`${metrics.deliveryRatePct}% confirmed delivered of ${metrics.totalRequestedUnits} needed`}
          icon={TrendingUp}
          tone="slate"
        />
      </div>

      {/* Category Fulfilment & Supply Flow */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Fulfilment by Care Category"
            subtitle="Allocated units compared against total requested winter-care needs."
          />
          <div className="mt-5 space-y-5">
            {categoryBreakdown.map((cat) => (
              <div key={cat.id} className="rounded-xl border border-[#ECE8DF] bg-[#FAF8F4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <CategoryBadge categoryId={cat.id} />
                    <span className="text-xs text-[#5A6560] tabular-nums">
                      {cat.requested} requested · {cat.allocated} allocated · {cat.delivered} delivered
                    </span>
                  </div>
                  <span className="font-display text-sm font-bold text-[#1D2421] tabular-nums">
                    {cat.coveragePct}%
                  </span>
                </div>
                <ProgressBar
                  value={cat.allocated}
                  max={cat.requested || 1}
                  colorClass={
                    cat.id === 'warmth'
                      ? 'bg-[#1A3C34]'
                      : cat.id === 'hygiene'
                        ? 'bg-[#2B7A78]'
                        : 'bg-[#8B5E3C]'
                  }
                  heightClass="h-2.5"
                />
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#64706A]">
                  <span>Unallocated shortfall: {cat.pending}</span>
                  <span>Warehouse available: {cat.available}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <CardHeader
              title="Supply Lifecycle Breakdown"
              subtitle="Every donated unit tracked without double-counting."
            />

            <div className="mt-5 space-y-4">
              <StockSplitBar
                available={ledger.totals.available}
                reserved={ledger.totals.reserved}
                delivered={ledger.totals.delivered}
                heightClass="h-4"
              />

              <div className="grid grid-cols-1 gap-3 pt-2">
                <div className="flex items-center justify-between rounded-xl border border-[#E4DFD5] px-4 py-3">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-[#1D2421]">
                    <span className="h-3 w-3 rounded-sm bg-[#1A3C34]" />
                    Delivered to Recipients
                  </span>
                  <span className="font-display text-lg font-bold text-[#1A3C34] tabular-nums">
                    {ledger.totals.delivered}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E4DFD5] px-4 py-3">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-[#1D2421]">
                    <span className="h-3 w-3 rounded-sm bg-[#2B7A78]" />
                    Reserved in Active Plans
                  </span>
                  <span className="font-display text-lg font-bold text-[#2B7A78] tabular-nums">
                    {ledger.totals.reserved}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E4DFD5] px-4 py-3">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-[#1D2421]">
                    <span className="h-3 w-3 rounded-sm bg-[#A8CFC9]" />
                    Available in Inventory
                  </span>
                  <span className="font-display text-lg font-bold text-[#456D67] tabular-nums">
                    {ledger.totals.available}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-[#F3F0EA] px-4 py-3 text-xs text-[#4F5A55]">
            Total donated stock tracked: <strong className="text-[#1D2421] tabular-nums">{ledger.totals.totalReceived} units</strong>.{' '}
            Assigned packages remain in Reserved until hand-off is confirmed.
          </div>
        </Card>
      </div>

      {/* Donation Drive Priority List — Missing Needs */}
      <Card>
        <CardHeader
          title="Priority Donation Gaps (Unmet Needs)"
          subtitle="Items still unallocated across registered recipients — useful for targeting upcoming donation drives."
          action={
            <Button variant="soft" size="sm" onClick={() => onNavigate('inventory')}>
              Add Stock
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          }
        />

        <div className="mt-5">
          {missingByItem.length === 0 ? (
            <EmptyState
              icon={HeartHandshake}
              title="All requested items are currently covered"
              description="Every item needed by registered recipients has either been reserved in a care plan or delivered."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E4DFD5]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4DFD5] bg-[#FAF8F4] text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Total Needed</th>
                    <th className="px-4 py-3 text-right">Allocated</th>
                    <th className="px-4 py-3 text-right">Shortfall</th>
                    <th className="px-4 py-3 text-right">Available Now</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF]">
                  {missingByItem.map((entry) => (
                    <tr key={entry.key} className="hover:bg-[#FAF8F4]/70">
                      <td className="px-4 py-3 font-medium text-sm text-[#1D2421]">
                        {entry.label}
                        <span className="ml-2 text-xs text-[#7B8580]">
                          ({entry.affectedRecipients} recipient{entry.affectedRecipients === 1 ? '' : 's'})
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <CategoryBadge categoryId={entry.category} />
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-[#4F5A55] tabular-nums">
                        {entry.totalNeeded}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-[#1A3C34] tabular-nums">
                        {entry.totalAllocated}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-[#A23525] tabular-nums">
                        {entry.shortfall}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-medium text-[#2B7A78] tabular-nums">
                        {entry.availableStock}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* Synthetic Demo Transparency Note */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#E4DFD5] bg-white px-5 py-4 text-xs text-[#5A6560]">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[#2B7A78]" />
        <p className="leading-relaxed">
          <strong className="text-[#1D2421]">Prototype transparency:</strong> Every figure above is computed dynamically from your browser’s local state (service layer in{' '}
          <code className="rounded bg-[#EFECE5] px-1.5 py-0.5 font-mono text-[11px] text-[#1A3C34]">
            src/services/careweave.js
          </code>
          ). Seeded recipients and volunteers are entirely synthetic demo data with no live backend connected yet.
        </p>
      </div>
    </div>
  );
}
