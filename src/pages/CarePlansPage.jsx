import { useMemo, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  ClipboardList,
  Info,
  ChevronDown,
  ChevronUp,
  Undo2,
  Truck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  DeliveryStatusBadge,
  FulfilmentBadge,
  RiskBadge,
  UrgencyBadge,
  WeatherBadge,
} from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { isPlanLocked } from '../utils/allocation.js';
import { formatWaitingTime, sumValues } from '../utils/formatters.js';

export function CarePlansPage({
  snapshot,
  onRunAllocation,
  onReleasePlan,
  onNavigate,
}) {
  const { carePlans, recipients, metrics, weatherScenario = 'normal' } = snapshot;
  const [filter, setFilter] = useState('all');
  const [expandedExplanation, setExpandedExplanation] = useState({});

  const recipientById = useMemo(
    () => Object.fromEntries(recipients.map((r) => [r.id, r])),
    [recipients]
  );

  const filteredPlans = useMemo(() => {
    if (filter === 'all') return carePlans;
    return carePlans.filter((p) => p.fulfilmentStatus === filter);
  }, [carePlans, filter]);

  const toggleExplain = (id) => {
    setExpandedExplanation((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6 animate-cw-in">
      {/* Deterministic Rules Banner */}
      <Card padding="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 max-w-3xl">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F0ED] text-[#1A3C34]">
              <Info className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[#1D2421]">
                  Weather-Aware Deterministic Allocation Rules
                </h2>
                <WeatherBadge scenarioId={weatherScenario} />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5A6560]">
                CareWeave sorts requests strictly by{' '}
                <strong className="text-[#1D2421]">1. Combined Risk Score</strong> (urgency + simulated weather + unmet warmth + waiting days),{' '}
                <strong className="text-[#1D2421]">2. Original Urgency</strong>,{' '}
                <strong className="text-[#1D2421]">3. Waiting time</strong>, and{' '}
                <strong className="text-[#1D2421]">4. Anonymised ID</strong>. Each unit is drawn strictly from{' '}
                <span className="font-medium text-[#2B7A78]">available</span> stock and marked{' '}
                <span className="font-medium text-[#1D2421]">reserved</span> so stock is never allocated twice.
                Assigned, partially delivered, and delivered plans remain locked during re-runs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {carePlans.some((p) => !isPlanLocked(p)) ? (
              <Button
                variant="secondary"
                onClick={() => onRunAllocation('reallocate_unassigned')}
              >
                <RefreshCw className="h-4 w-4" />
                Re-run Unassigned Queue
              </Button>
            ) : null}
            <Button
              variant="primary"
              onClick={() => onRunAllocation('incremental')}
              disabled={metrics.totalRecipients === 0}
            >
              <Sparkles className="h-4 w-4" />
              {carePlans.length === 0 ? 'Generate Care Plans' : 'Allocate Pending / Top Up'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Filters & Counts */}
      {carePlans.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Plans', count: carePlans.length },
              {
                id: 'complete',
                label: 'Complete',
                count: carePlans.filter((p) => p.fulfilmentStatus === 'complete').length,
              },
              {
                id: 'partial',
                label: 'Partial',
                count: carePlans.filter((p) => p.fulfilmentStatus === 'partial').length,
              },
              {
                id: 'unfulfilled',
                label: 'Unfulfilled',
                count: carePlans.filter((p) => p.fulfilmentStatus === 'unfulfilled').length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-[#1A3C34] text-white'
                    : 'bg-white border border-[#E4DFD5] text-[#4F5A55] hover:bg-[#EFECE5]'
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    filter === tab.id ? 'bg-white/20 text-white' : 'bg-[#EFECE5] text-[#5A6560]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {metrics.pendingAllocationCount > 0 ? (
            <span className="text-xs font-medium text-[#925808]">
              {metrics.pendingAllocationCount} registered recipient(s) do not have a care plan yet.
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Care Plan Cards */}
      {carePlans.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No care plans generated yet"
          description={
            metrics.totalRecipients === 0
              ? 'Register recipients first, then run the deterministic allocation engine to build personalised winter-care kits.'
              : `Run the allocation engine to generate personalised kits for ${metrics.totalRecipients} registered recipient(s) using currently available inventory.`
          }
          action={
            metrics.totalRecipients === 0 ? (
              <Button onClick={() => onNavigate('recipients')}>Go to Recipients</Button>
            ) : (
              <Button onClick={() => onRunAllocation('incremental')}>
                <Sparkles className="h-4 w-4" />
                Generate Care Plans Now
              </Button>
            )
          }
        />
      ) : filteredPlans.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={`No ${filter} care plans`}
          description="Try switching to another filter tab to inspect all generated care plans."
          action={
            <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
              Show all plans
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {filteredPlans.map((plan) => {
            const recipient = recipientById[plan.recipientId];
            const reqTotal = sumValues(plan.requestedItems);
            const allocTotal = sumValues(plan.allocatedItems);
            const delivTotal = sumValues(plan.deliveredItems);
            const missingTotal = sumValues(plan.missingItems);
            const locked = isPlanLocked(plan);
            const showDetails = expandedExplanation[plan.id] !== false; // visible by default for transparency

            const progressColor =
              plan.fulfilmentStatus === 'complete'
                ? 'bg-[#1A5C45]'
                : plan.fulfilmentStatus === 'partial'
                  ? 'bg-[#C27803]'
                  : 'bg-[#B43E2D]';

            return (
              <Card key={plan.id} padding="p-0" className="overflow-hidden">
                {/* Plan Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECE8DF] bg-[#FAF8F4] px-5 py-4 sm:px-6">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 items-center justify-center rounded-md bg-[#1A3C34] px-2 font-mono text-[11px] font-semibold text-white tabular-nums">
                        #{plan.priorityRank}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#1D2421]">
                        {plan.id}
                      </span>
                      <span className="text-[#9BA49F]">·</span>
                      <span className="font-mono text-sm font-semibold text-[#2B7A78]">
                        {plan.recipientId}
                      </span>
                      {recipient ? <UrgencyBadge urgency={recipient.urgency} /> : null}
                      {plan.riskScore !== undefined ? (
                        <RiskBadge band={plan.riskBand} score={plan.riskScore} />
                      ) : recipient?.risk ? (
                        <RiskBadge band={recipient.risk.band} score={recipient.risk.score} />
                      ) : null}
                      <FulfilmentBadge status={plan.fulfilmentStatus} />
                      <DeliveryStatusBadge status={plan.deliveryStatus} />
                    </div>
                    <p className="text-xs text-[#5A6560]">
                      {recipient ? formatWaitingTime(recipient.registeredAt) : '—'}
                      {plan.weatherScenarioLabel ? ` · Scenario: ${plan.weatherScenarioLabel}` : ''}
                      {plan.volunteerName ? ` · Assigned to ${plan.volunteerName}` : ' · Unassigned'}
                      {locked ? ' · Locked during re-allocation' : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!locked ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onReleasePlan(plan.id)}
                        className="text-[#922F20] hover:bg-[#FCECE9] hover:text-[#A23525]"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        Release Stock
                      </Button>
                    ) : null}
                    {allocTotal > 0 ? (
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => onNavigate('deliveries')}
                      >
                        <Truck className="h-3.5 w-3.5" />
                        {plan.deliveryStatus === 'pending' ? 'Assign Volunteer' : 'Track Delivery'}
                      </Button>
                    ) : null}
                  </div>
                </div>

                {/* Progress & Explanation */}
                <div className="px-5 py-4 sm:px-6 space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-semibold text-[#1D2421]">
                        Kit Coverage: {allocTotal} of {reqTotal} requested items allocated
                        {delivTotal > 0 ? ` (${delivTotal} delivered)` : ''}
                      </span>
                      <span className="font-medium tabular-nums text-[#5A6560]">
                        {missingTotal > 0 ? `${missingTotal} missing` : '0 missing'}
                      </span>
                    </div>
                    <ProgressBar value={allocTotal} max={reqTotal} colorClass={progressColor} />
                  </div>

                  {/* Transparent Allocation Explanation */}
                  <div className="rounded-xl border border-[#DCE5E1] bg-[#F4F8F6] px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleExplain(plan.id)}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#1A3C34]">
                        Allocation Explanation
                      </span>
                      {showDetails ? (
                        <ChevronUp className="h-4 w-4 text-[#1A3C34]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#1A3C34]" />
                      )}
                    </button>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#263832]">
                      {plan.explanation}
                    </p>

                    {showDetails && plan.itemBreakdown?.length > 0 ? (
                      <div className="mt-3 overflow-x-auto rounded-lg border border-[#D4E1DC] bg-white">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[#E6ECE9] bg-[#FAFBF9] text-[10px] font-semibold uppercase tracking-wider text-[#5A6560]">
                              <th className="px-3 py-2">Item</th>
                              <th className="px-3 py-2 text-right">Needed</th>
                              <th className="px-3 py-2 text-right">Allocated</th>
                              <th className="px-3 py-2 text-right">Missing</th>
                              <th className="px-3 py-2">Decision Trace</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEF2F0]">
                            {plan.itemBreakdown.map((row) => (
                              <tr key={row.key}>
                                <td className="px-3 py-2 font-medium text-[#1D2421] whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1.5">
                                    {row.status === 'fulfilled' ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1A5C45]" />
                                    ) : row.status === 'partial' ? (
                                      <AlertTriangle className="h-3.5 w-3.5 text-[#C27803]" />
                                    ) : (
                                      <XCircle className="h-3.5 w-3.5 text-[#B43E2D]" />
                                    )}
                                    {row.label}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums text-[#4F5A55]">
                                  {row.requested}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-semibold text-[#1A3C34]">
                                  {row.totalAllocated}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-semibold text-[#A23525]">
                                  {row.missing > 0 ? row.missing : '—'}
                                </td>
                                <td className="px-3 py-2 text-[#5A6560]">{row.reason}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
