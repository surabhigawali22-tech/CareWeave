import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Clock,
  PackageCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  UserPlus,
  Activity,
  Boxes,
  ClipboardList,
  Truck,
  ThermometerSnowflake,
  HandHeart,
  Lock,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Badge,
  CategoryBadge,
  RiskBadge,
  UrgencyBadge,
  RecipientStatusBadge,
  WeatherBadge,
} from '../components/ui/Badge.jsx';
import { StockSplitBar } from '../components/ui/ProgressBar.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { previewScenarioPriority } from '../utils/allocation.js';
import { WEATHER_SCENARIOS, WEATHER_SCENARIO_ORDER } from '../utils/weatherRisk.js';
import { formatRelativeTime, formatWaitingTime } from '../utils/formatters.js';

const ACTIVITY_ICON_MAP = {
  recipient: { icon: Users, bg: 'bg-[#E8F0ED] text-[#1A3C34]' },
  inventory: { icon: Boxes, bg: 'bg-[#F4ECE6] text-[#784E30]' },
  allocation: { icon: ClipboardList, bg: 'bg-[#E6F2F2] text-[#2B7A78]' },
  delivery: { icon: Truck, bg: 'bg-[#E6F2EC] text-[#18563F]' },
  weather: { icon: ThermometerSnowflake, bg: 'bg-[#FEF5E4] text-[#925808]' },
  pledge: { icon: HandHeart, bg: 'bg-[#E6F2F2] text-[#237470]' },
};

export function DashboardPage({
  snapshot,
  onNavigate,
  onRunAllocation,
  onOpenAddRecipient,
  onSetWeatherScenario,
}) {
  const {
    metrics,
    recipients,
    carePlans,
    categoryBreakdown,
    ledger,
    activityLog,
    weatherScenario = 'normal',
    riskSummary,
    donationRecommendations,
  } = snapshot;

  const [previewScenario, setPreviewScenario] = useState(weatherScenario);
  const [savingScenario, setSavingScenario] = useState(false);

  useEffect(() => {
    setPreviewScenario(weatherScenario);
  }, [weatherScenario]);

  const effectivePreview = WEATHER_SCENARIOS[previewScenario] ? previewScenario : weatherScenario;
  const isScenarioChanged = effectivePreview !== weatherScenario;

  const previewRanking = useMemo(
    () =>
      previewScenarioPriority({
        recipients,
        existingPlans: carePlans,
        scenarioId: effectivePreview,
        baselineScenarioId: weatherScenario,
      }),
    [recipients, carePlans, effectivePreview, weatherScenario]
  );

  const handleApplyScenario = async () => {
    if (!onSetWeatherScenario) return;
    setSavingScenario(true);
    try {
      await onSetWeatherScenario(effectivePreview);
    } finally {
      setSavingScenario(false);
    }
  };

  const priorityRequests = recipients
    .filter((r) => r.derivedStatus !== 'delivered')
    .slice(0, 5);

  const activeScenarioMeta = WEATHER_SCENARIOS[weatherScenario] || WEATHER_SCENARIOS.normal;

  return (
    <div className="space-y-6 animate-cw-in">
      {/* Header Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5E1] bg-white px-5 py-4 sm:px-6 shadow-[0_1px_2px_rgba(26,60,52,0.03)]">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-[#1D2421]">
              Winter-Care Operations Hub
            </h2>
            <WeatherBadge scenarioId={weatherScenario} />
          </div>
          <p className="text-sm text-[#5A6560]">
            {metrics.totalRecipients === 0
              ? 'Register your first recipient to begin winter-care coordination.'
              : metrics.pendingAllocationCount > 0
                ? `${metrics.pendingAllocationCount} request${metrics.pendingAllocationCount === 1 ? ' is' : 's are'} awaiting weather-aware care plan allocation.`
                : metrics.packagesReadyCount > 0
                  ? `${metrics.packagesReadyCount} care package${metrics.packagesReadyCount === 1 ? ' is' : 's are'} reserved and ready for volunteer assignment.`
                  : metrics.assignedDeliveriesCount > 0
                    ? `${metrics.assignedDeliveriesCount} package${metrics.assignedDeliveriesCount === 1 ? ' is' : 's are'} currently assigned to volunteers (not yet counted as delivered).`
                    : 'All registered winter-care requests are currently fulfilled and delivered.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={onOpenAddRecipient}>
            <UserPlus className="h-4 w-4" />
            Register Recipient
          </Button>
          <Button
            variant="primary"
            onClick={() => onRunAllocation('incremental', weatherScenario)}
            disabled={metrics.totalRecipients === 0}
          >
            <Sparkles className="h-4 w-4" />
            {metrics.pendingAllocationCount > 0 ? 'Generate Care Plans' : 'Run Allocation'}
          </Button>
        </div>
      </div>

      {/* Pending Donor Pledges Notice */}
      {metrics.pendingPledgesCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F0D7A6] bg-[#FFF9ED] px-4 py-3 text-sm text-[#7B4B07]">
          <span className="flex items-center gap-2">
            <HandHeart className="h-4 w-4 shrink-0 text-[#C27803]" />
            <span>
              <strong>{metrics.pendingPledgesCount} donation pledge{metrics.pendingPledgesCount === 1 ? '' : 's'}</strong>{' '}
              awaiting coordinator verification before entering available inventory.
            </span>
          </span>
          <Button variant="soft" size="xs" onClick={() => onNavigate('donations')}>
            Review Pledges
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}

      {/* KPI Metrics Row — 100% derived from live state */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered Recipients"
          value={metrics.totalRecipients}
          sublabel="Anonymised active winter-care profiles"
          icon={Users}
          tone="forest"
          onClick={() => onNavigate('recipients')}
        />
        <StatCard
          label="Pending Requests"
          value={metrics.pendingRequestsCount}
          sublabel={`${metrics.pendingAllocationCount} awaiting plan · ${metrics.assignedDeliveriesCount + metrics.partiallyDeliveredCount} in progress`}
          icon={Clock}
          tone="amber"
          onClick={() => onNavigate('recipients')}
        />
        <StatCard
          label="Care Packages Ready"
          value={metrics.packagesReadyCount}
          sublabel={`Reserved & awaiting volunteer (${metrics.assignedDeliveriesCount} assigned)`}
          icon={PackageCheck}
          tone="teal"
          onClick={() => onNavigate('care-plans')}
        />
        <StatCard
          label="Completed Deliveries"
          value={metrics.completedDeliveriesCount}
          sublabel={`Confirmed delivered only · ${metrics.partiallyDeliveredCount} partial`}
          icon={CheckCircle2}
          tone="forest"
          onClick={() => onNavigate('deliveries')}
        />
      </div>

      {/* Combined Winter Response Intelligence Engine */}
      <Card>
        <CardHeader
          title="Combined Winter Response Intelligence Engine"
          subtitle="Select a simulated weather scenario to preview risk score & priority shifts before running allocation. Locked plans are never modified."
          action={
            <span className="rounded-full border border-[#D8D4C9] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-[#5A6560]">
              Simulated Weather · Max 80 pts
            </span>
          }
        />

        {/* Scenario Selector */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {WEATHER_SCENARIO_ORDER.map((id) => {
            const meta = WEATHER_SCENARIOS[id];
            const selected = effectivePreview === id;
            const isSaved = weatherScenario === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPreviewScenario(id)}
                className={`rounded-xl border p-4 text-left transition ${
                  selected
                    ? 'border-[#13332C] bg-[#13332C] text-white shadow-sm'
                    : 'border-[#E4DFD5] bg-[#FAF8F4] text-[#1D2421] hover:border-[#B9C8C3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm flex items-center gap-1.5">
                    <ThermometerSnowflake className={`h-4 w-4 ${selected ? 'text-[#8CCBC3]' : 'text-[#237470]'}`} />
                    {meta.label}
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      selected ? 'text-[#A9DCD5]' : 'text-[#237470]'
                    }`}
                  >
                    {meta.temperatureLabel} · +{meta.severityPoints}
                  </span>
                </div>
                <p className={`mt-1.5 text-xs ${selected ? 'text-[#CFE3DD]' : 'text-[#5A6560]'}`}>
                  {meta.shortDescription}
                </p>
                {isSaved ? (
                  <span
                    className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      selected ? 'bg-white/20 text-white' : 'bg-[#E5F0EC] text-[#13332C]'
                    }`}
                  >
                    Active in AWS state
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Apply Scenario Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5E1] bg-[#F4F8F6] px-4 py-3">
          <div className="text-xs text-[#263832]">
            {isScenarioChanged ? (
              <span>
                <strong>Previewing {WEATHER_SCENARIOS[effectivePreview].label} ({WEATHER_SCENARIOS[effectivePreview].temperatureLabel}).</strong>{' '}
                Save to apply this scenario to the platform, or re-run unassigned care plans using this priority order.
              </span>
            ) : (
              <span>
                Active scenario: <strong>{activeScenarioMeta.label} ({activeScenarioMeta.temperatureLabel})</strong> — {activeScenarioMeta.guidance}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isScenarioChanged ? (
              <Button
                variant="primary"
                size="sm"
                disabled={savingScenario}
                onClick={handleApplyScenario}
              >
                {savingScenario ? 'Saving…' : 'Set Active Scenario'}
              </Button>
            ) : null}
            <Button
              variant="soft"
              size="sm"
              disabled={metrics.totalRecipients === 0}
              onClick={() => onRunAllocation('reallocate_unassigned', effectivePreview)}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Previewed Order → Re-run Unassigned
            </Button>
          </div>
        </div>

        {/* Risk Band Summary + Preview Queue */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64706A]">
              Open Risk Distribution (Active Scenario)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[#F0C4BC] bg-[#FDF3F1] p-3">
                <p className="text-[11px] font-medium text-[#9A2D1E]">Very High (60–80)</p>
                <p className="mt-1 font-display text-xl font-bold text-[#9A2D1E] tabular-nums">
                  {riskSummary.veryHighCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#F0D7A6] bg-[#FFF9ED] p-3">
                <p className="text-[11px] font-medium text-[#8E5507]">High (45–59)</p>
                <p className="mt-1 font-display text-xl font-bold text-[#8E5507] tabular-nums">
                  {riskSummary.highCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#BFDCDB] bg-[#E6F2F2] p-3">
                <p className="text-[11px] font-medium text-[#1F5F5D]">Moderate (30–44)</p>
                <p className="mt-1 font-display text-xl font-bold text-[#1F5F5D] tabular-nums">
                  {riskSummary.moderateCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#D8D4C9] bg-[#EFEEEA] p-3">
                <p className="text-[11px] font-medium text-[#4A5550]">Lower (&lt;30)</p>
                <p className="mt-1 font-display text-xl font-bold text-[#4A5550] tabular-nums">
                  {riskSummary.lowerCount}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-[#7B8580] leading-relaxed">
              Average open risk score: <strong className="text-[#1D2421] tabular-nums">{riskSummary.averageScore}/80</strong>. Prototype operational heuristics, not clinical risk assessments.
            </p>
          </div>

          <div className="lg:col-span-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64706A] mb-2.5">
              Recommended Priority Preview ({WEATHER_SCENARIOS[effectivePreview].label})
            </p>
            <div className="overflow-x-auto rounded-xl border border-[#E4DFD5]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E4DFD5] bg-[#FAF8F4] text-[10px] font-semibold uppercase tracking-wider text-[#64706A]">
                    <th className="px-3 py-2.5">Rank</th>
                    <th className="px-3 py-2.5">Recipient</th>
                    <th className="px-3 py-2.5">Risk Score</th>
                    <th className="px-3 py-2.5">Contributing Factors</th>
                    <th className="px-3 py-2.5 text-right">Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF] bg-white">
                  {previewRanking.map((row) => (
                    <tr key={row.recipientId}>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#13332C]">
                          #{row.recommendedRank}
                          {row.rankDelta > 0 ? (
                            <span className="inline-flex items-center text-[10px] text-[#18563F]">
                              <ArrowUp className="h-3 w-3" />
                              {row.rankDelta}
                            </span>
                          ) : row.rankDelta < 0 ? (
                            <span className="inline-flex items-center text-[10px] text-[#A23525]">
                              <ArrowDown className="h-3 w-3" />
                              {Math.abs(row.rankDelta)}
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="font-mono font-semibold text-[#1D2421]">{row.recipientId}</div>
                        <div className="mt-0.5"><UrgencyBadge urgency={row.urgency} /></div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <RiskBadge band={row.risk.band} score={row.risk.score} />
                      </td>
                      <td className="px-3 py-2.5 text-[#5A6560] max-w-xs">
                        Urg +{row.risk.urgencyPoints} · Wx +{row.risk.weatherPoints} · Warmth +{row.risk.warmthPoints} ({row.risk.unmetWarmthCount} unmet) · Wait +{row.risk.waitingPoints} ({row.risk.waitingDays}d)
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        {row.locked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6560]">
                            <Lock className="h-3 w-3" />
                            Locked
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#237470] font-medium">Eligible</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Priority Requests Queue */}
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader
            title="Highest-Risk Open Queue"
            subtitle="Sorted by combined risk score, original urgency, waiting time, then anonymised ID."
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('recipients')}>
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />

          <div className="mt-5 flex-1">
            {priorityRequests.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="No open priority requests"
                description={
                  metrics.totalRecipients === 0
                    ? 'Register a recipient to populate the winter-care priority queue.'
                    : 'Every registered recipient has received a completed delivery.'
                }
                action={
                  <Button variant="secondary" size="sm" onClick={onOpenAddRecipient}>
                    <UserPlus className="h-4 w-4" />
                    Add Recipient
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-[#ECE8DF]">
                {priorityRequests.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFECE5] font-mono text-xs font-semibold text-[#1A3C34] tabular-nums">
                        #{r.priorityRank}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-[#1D2421]">
                            {r.id}
                          </span>
                          <UrgencyBadge urgency={r.urgency} />
                          <RiskBadge band={r.risk.band} score={r.risk.score} />
                        </div>
                        <p className="mt-1 text-xs text-[#5A6560]">
                          {r.requestedTotal} items needed · {formatWaitingTime(r.registeredAt)}
                          {r.carePlan ? ` · ${r.allocatedTotal}/${r.requestedTotal} allocated` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <RecipientStatusBadge status={r.derivedStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Inventory Overview */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader
            title="Inventory Overview"
            subtitle="Live balance across available, reserved, and delivered units."
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('inventory')}>
                Manage
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />

          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl bg-[#FAF8F4] border border-[#ECE8DF] p-3">
            <div>
              <p className="text-[11px] font-medium text-[#5A6560]">Available</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#2B7A78] tabular-nums">
                {ledger.totals.available}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#5A6560]">Reserved</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#1D2421] tabular-nums">
                {ledger.totals.reserved}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#5A6560]">Delivered</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#1A3C34] tabular-nums">
                {ledger.totals.delivered}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {categoryBreakdown.map((cat) => (
              <div key={cat.id}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#1D2421]">{cat.label}</span>
                  <span className="text-[#5A6560] tabular-nums">
                    {cat.available} avail · {cat.reserved} res · {cat.delivered} deliv
                  </span>
                </div>
                <StockSplitBar
                  available={cat.available}
                  reserved={cat.reserved}
                  delivered={cat.delivered}
                />
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#ECE8DF] pt-3.5 text-[11px] text-[#5A6560]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#1A3C34]" /> Delivered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#2B7A78]" /> Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#A8CFC9]" /> Available
            </span>
            <span className="ml-auto font-medium text-[#1D2421] tabular-nums">
              Total: {ledger.totals.totalReceived}
            </span>
          </div>
        </Card>
      </div>

      {/* Donation Shortage Recommendations */}
      {donationRecommendations.items.length > 0 ? (
        <Card>
          <CardHeader
            title="Donation Shortage Recommendations"
            subtitle="Actionable items generated from actual unmet demand and current stock."
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('donations')}>
                Pledge Queue
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {donationRecommendations.items.slice(0, 4).map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] px-4 py-3 space-y-1"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#1D2421]">{rec.label}</span>
                  <CategoryBadge categoryId={rec.category} />
                  {rec.availableStock === 0 ? (
                    <Badge className="bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]">
                      0 Available
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs text-[#5A6560] leading-relaxed">{rec.message}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Recent Activity */}
      <Card>
        <CardHeader
          title="Recent Activity"
          subtitle="Audit log of registrations, stock updates, weather scenarios, pledges, allocations, and deliveries."
          action={
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64706A]">
              <Activity className="h-3.5 w-3.5" />
              {activityLog.length} logged events
            </span>
          }
        />

        <div className="mt-4">
          {activityLog.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#5A6560]">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#ECE8DF]">
              {activityLog.slice(0, 7).map((entry) => {
                const iconMeta = ACTIVITY_ICON_MAP[entry.type] || ACTIVITY_ICON_MAP.allocation;
                const Icon = iconMeta.icon;
                return (
                  <li key={entry.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconMeta.bg}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-sm text-[#2A332F] leading-snug">{entry.message}</p>
                    </div>
                    <span className="shrink-0 text-xs text-[#7B8580] whitespace-nowrap">
                      {formatRelativeTime(entry.timestamp)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
