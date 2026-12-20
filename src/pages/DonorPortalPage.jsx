import { useState } from 'react';
import {
  HandHeart,
  Minus,
  Plus,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
  Award,
  Heart,
  ShieldCheck,
  ClipboardCheck,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Badge,
  CategoryBadge,
  PledgeStatusBadge,
} from '../components/ui/Badge.jsx';
import { ITEM_BY_KEY, NEED_CATEGORIES } from '../data/catalog.js';
import { formatShortDate, sumValues } from '../utils/formatters.js';

function emptyQuantities() {
  const map = {};
  for (const cat of NEED_CATEGORIES) {
    for (const item of cat.items) map[item.key] = 0;
  }
  return map;
}

const CARECREDIT_MILESTONES = [
  {
    id: 'first-act',
    title: 'First Act of Kindness',
    label: 'Milestone 01',
    description:
      'Recognises a donor’s first verified winter-care contribution that helps stock essential warmth, hygiene, or first-aid supplies.',
    icon: Heart,
    iconWrap: 'bg-[#E8F2F0] text-[#237470] border-[#CFE3E0]',
  },
  {
    id: 'community-supporter',
    title: 'Community Supporter',
    label: 'Milestone 02',
    description:
      'Celebrates consistent generosity across multiple verified contributions that help close recurring seasonal supply gaps.',
    icon: Users,
    iconWrap: 'bg-[#E6F0EC] text-[#1A3C34] border-[#C8DBD3]',
  },
  {
    id: 'winter-guardian',
    title: 'Winter Guardian',
    label: 'Milestone 03',
    description:
      'Honours sustained community stewardship supporting vulnerable neighbours through cold waves and peak winter demand.',
    icon: ShieldCheck,
    iconWrap: 'bg-[#13332C] text-[#D7ECE8] border-[#13332C]',
  },
];

const CARECREDIT_STEPS = [
  {
    step: '01',
    title: 'Make a donation pledge',
    description: 'Select needed warmth, hygiene, or first-aid items and submit your pledge above.',
    icon: HandHeart,
  },
  {
    step: '02',
    title: 'Coordinator verifies the contribution',
    description: 'A relief coordinator confirms physical receipt before adding items to stock.',
    icon: ClipboardCheck,
  },
  {
    step: '03',
    title: 'Receive community recognition',
    description: 'Verified contributions qualify for non-monetary CareCredits milestone appreciation.',
    icon: Award,
  },
];

export function DonorPortalPage({
  snapshot,
  onNavigate,
  onSubmitPledge,
  onLookupPledge,
}) {
  const [donorName, setDonorName] = useState('');
  const [items, setItems] = useState(() => emptyQuantities());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedPledge, setConfirmedPledge] = useState(null);

  // Pledge status tracker
  const [lookupId, setLookupId] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [trackedPledge, setTrackedPledge] = useState(null);

  const recommendations = snapshot?.donationRecommendations?.items || [];
  const gapByKey = Object.fromEntries(
    (snapshot?.missingByItem || []).map((entry) => [entry.key, entry])
  );
  const totalSelected = sumValues(items);

  const setQty = (key, value) => {
    const clean = Math.max(0, Math.min(500, Math.floor(Number(value) || 0)));
    setItems((prev) => ({ ...prev, [key]: clean }));
    if (error) setError('');
  };

  const handleLookup = async (idToFetch) => {
    const target = String(idToFetch ?? lookupId).trim().toUpperCase();
    setLookupError('');
    if (!target) {
      setLookupError('Enter your Pledge ID (for example, PLG-0001).');
      return;
    }
    setLookupLoading(true);
    try {
      const found = await onLookupPledge(target);
      if (!found) {
        setTrackedPledge(null);
        setLookupError(`No pledge found for ${target}.`);
      } else {
        setTrackedPledge(found);
      }
    } catch (err) {
      setLookupError(err.message || 'Unable to look up pledge status.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (donorName.trim().length < 2) {
      setError('Enter your name or synthetic donor label (at least 2 characters).');
      return;
    }
    if (totalSelected === 0) {
      setError('Select at least one supply item with quantity 1 or more.');
      return;
    }

    setSubmitting(true);
    try {
      const pledge = await onSubmitPledge({
        donorName: donorName.trim(),
        items,
        note: note.trim(),
      });
      setConfirmedPledge(pledge);
      setTrackedPledge(pledge);
      setLookupId(pledge.id);
      setItems(emptyQuantities());
      setNote('');
    } catch (err) {
      setError(err.message || 'Unable to submit donation pledge.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout
      activeView="donor"
      onNavigate={onNavigate}
      portalTitle="Donor Supply Portal"
      portalSubtitle="See real community supply shortages and submit a verified donation pledge. Inventory updates only after coordinator approval."
      portalBadge={
        <Badge className="bg-[#E6F2F2] text-[#1F5F5D] border-[#BFDCDB]">
          Synthetic Demo Data · Pledge Verification
        </Badge>
      }
    >
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Aggregate Impact Strip (Derived strictly from live state) */}
        {snapshot ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card padding="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                Aggregate Unmet Demand
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#9A5B09] tabular-nums">
                {snapshot.donationRecommendations.totalUnmetUnits} units
              </p>
              <p className="mt-0.5 text-xs text-[#5A6560]">
                {snapshot.donationRecommendations.depletedNeededCount} needed item(s) at 0 stock
              </p>
            </Card>
            <Card padding="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                Verified Stock Received
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#13332C] tabular-nums">
                {snapshot.ledger.totals.totalReceived} units
              </p>
              <p className="mt-0.5 text-xs text-[#5A6560]">
                {snapshot.ledger.totals.delivered} delivered · {snapshot.ledger.totals.available} available
              </p>
            </Card>
            <Card padding="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                Pending Verification Pledges
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#237470] tabular-nums">
                {snapshot.pledgeSummary.pending}
              </p>
              <p className="mt-0.5 text-xs text-[#5A6560]">
                {snapshot.pledgeSummary.pendingUnits} pledged unit(s) awaiting coordinator approval
              </p>
            </Card>
          </div>
        ) : null}

        {/* Priority Donation Gaps */}
        {recommendations.length > 0 ? (
          <Card>
            <CardHeader
              title="Most Urgent Community Shortages"
              subtitle="Computed directly from unmet winter-care requests and current available inventory."
            />
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {recommendations.slice(0, 6).map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E6E0D6] bg-[#FAF8F4] p-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#1D2421]">{rec.label}</span>
                      <CategoryBadge categoryId={rec.category} />
                      {rec.availableStock === 0 ? (
                        <Badge className="bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]">
                          0 Available
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs leading-relaxed text-[#5A6560]">{rec.message}</p>
                  </div>
                  <Button
                    variant="soft"
                    size="xs"
                    onClick={() => setQty(rec.key, (items[rec.key] || 0) + rec.shortfall)}
                  >
                    +{rec.shortfall}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#C6D8D1] bg-[#EDF5F3] px-4 py-3 text-sm text-[#1B4942]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#237470]" />
            All currently registered requests are covered by allocated or delivered stock. You can still pledge extra buffer supplies below.
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Pledge Submission Form */}
          <Card className="lg:col-span-7">
            <CardHeader
              title="Submit a Donation Pledge"
              subtitle="Pledges start as Pending Verification and are added to inventory only after a coordinator approves them."
            />

            {confirmedPledge ? (
              <div className="mt-5 rounded-xl border border-[#B9DAC6] bg-[#F2F9F4] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#174D38]">
                  <CheckCircle2 className="h-4 w-4" />
                  Pledge received — awaiting coordinator verification
                </div>
                <p className="text-xs text-[#285A45] leading-relaxed">
                  Your pledge ID is{' '}
                  <strong className="font-mono text-sm text-[#13332C]">{confirmedPledge.id}</strong>{' '}
                  ({confirmedPledge.totalUnits} unit(s)). Inventory has <strong>not</strong> increased yet — it will update once a coordinator approves receipt.
                </p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {error ? (
                <div className="flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div>
                <label htmlFor="donor-name" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                  Donor Name / Synthetic Label *
                </label>
                <input
                  id="donor-name"
                  type="text"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="e.g., Community Coat Drive (Synthetic)"
                  className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-3.5">
                {NEED_CATEGORIES.map((category) => (
                  <div key={category.id} className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-4">
                    <div className="mb-3">
                      <CategoryBadge categoryId={category.id} />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {category.items.map((item) => {
                        const qty = items[item.key] || 0;
                        const gap = gapByKey[item.key]?.shortfall || 0;
                        return (
                          <div
                            key={item.key}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 transition ${
                              qty > 0
                                ? 'border-[#2B7A78]/50 bg-[#F0F7F6]'
                                : 'border-[#E4DFD5] bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#1D2421]">{item.label}</p>
                              <p className="text-[11px] text-[#7B8580]">
                                {gap > 0 ? (
                                  <span className="font-medium text-[#9A5B09]">Gap: {gap} needed</span>
                                ) : (
                                  `Unit: ${item.unit}`
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setQty(item.key, qty - 1)}
                                disabled={qty === 0}
                                aria-label={`Decrease ${item.label}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#DCD6CB] bg-white text-[#4F5A55] disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <input
                                type="number"
                                min="0"
                                max="500"
                                value={qty}
                                onChange={(e) => setQty(item.key, e.target.value)}
                                aria-label={`${item.label} pledge quantity`}
                                className="w-11 rounded-lg border border-[#DCD6CB] bg-white py-1 text-center text-sm font-semibold tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => setQty(item.key, qty + 1)}
                                aria-label={`Increase ${item.label}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#DCD6CB] bg-white text-[#13332C]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="donor-note" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                  Drop-off Note (optional)
                </label>
                <input
                  id="donor-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., New thermal blankets ready for pickup"
                  className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#5A6560] tabular-nums">
                  {totalSelected} unit{totalSelected === 1 ? '' : 's'} pledged
                </span>
                <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                  <HandHeart className="h-4 w-4" />
                  {submitting ? 'Submitting Pledge…' : 'Submit Donation Pledge'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Track Pledge Status */}
          <Card className="lg:col-span-5 h-fit">
            <CardHeader
              title="Track Pledge Status"
              subtitle="Look up your pledge ID to see whether it is pending verification, approved, or rejected."
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLookup();
              }}
              className="mt-4 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8580]" />
                <input
                  type="text"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="e.g., PLG-0001"
                  className="w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] py-2.5 pl-9 pr-3 font-mono text-sm uppercase text-[#1D2421] placeholder:font-sans placeholder:normal-case placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                />
              </div>
              <Button type="submit" variant="soft" disabled={lookupLoading}>
                {lookupLoading ? 'Checking…' : 'Check'}
              </Button>
            </form>

            {lookupError ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-xs text-[#922F20]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{lookupError}</span>
              </div>
            ) : null}

            {trackedPledge ? (
              <div className="mt-5 space-y-3.5 rounded-xl border border-[#DCE5E1] bg-[#FAF8F4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold text-[#13332C]">
                    {trackedPledge.id}
                  </span>
                  <PledgeStatusBadge status={trackedPledge.status} />
                </div>
                <p className="text-xs text-[#5A6560]">
                  Submitted by <strong className="text-[#1D2421]">{trackedPledge.donorName}</strong> on {formatShortDate(trackedPledge.createdAt)}
                </p>
                <div className="border-t border-[#E4DFD5] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A] mb-2">
                    Pledged Items ({trackedPledge.totalUnits} total)
                  </p>
                  <ul className="space-y-1 text-xs">
                    {Object.entries(trackedPledge.items || {}).map(([key, qty]) => (
                      <li key={key} className="flex justify-between">
                        <span>{ITEM_BY_KEY[key]?.label || key}</span>
                        <span className="font-semibold tabular-nums">{qty}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {trackedPledge.coordinatorNote ? (
                  <p className="rounded-lg bg-white border border-[#E4DFD5] px-3 py-2 text-xs text-[#4F5A55]">
                    Coordinator note: {trackedPledge.coordinatorNote}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-[#D6D0C4] bg-[#FAF8F4] px-4 py-6 text-center text-xs text-[#64706A]">
                After submitting a pledge, enter its ID above anytime to check coordinator approval.
              </p>
            )}
          </Card>
        </div>

        {/* CareCredits — Frontend-only Donor Recognition Preview */}
        <section
          aria-labelledby="carecredits-heading"
          className="overflow-hidden rounded-2xl border border-[#DCE5E1] bg-white shadow-[0_2px_16px_rgba(19,51,44,0.04)]"
        >
          {/* Introduction Banner */}
          <div className="border-b border-[#E4EAE7] bg-gradient-to-br from-[#EDF5F3] via-[#F5F8F7] to-[#FAF8F4] p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#13332C] text-[#CFE8E5] shadow-xs">
                  <Award className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <Badge className="bg-white/85 text-[#237470] border-[#C6DFDC]">
                    Donor Appreciation Preview
                  </Badge>
                  <h2
                    id="carecredits-heading"
                    className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#13332C]"
                  >
                    CareCredits — Every Contribution Counts
                  </h2>
                  <p className="text-sm leading-relaxed text-[#4F5D57]">
                    CareCredits are non-monetary recognition points designed to appreciate donors for their verified contributions to the community. Every verified pledge strengthens our shared winter safety net — without turning kindness into a transaction.
                  </p>
                </div>
              </div>
              <div className="shrink-0 rounded-xl border border-[#D4E2DF] bg-white/80 px-4 py-3 text-left sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64706A]">
                  Program Type
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#13332C]">
                  Non-monetary recognition
                </p>
                <p className="mt-0.5 text-[11px] text-[#5A6560]">
                  Preview concept only
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Recognition Milestones */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#237470] mb-4">
                Recognition Milestones
              </p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {CARECREDIT_MILESTONES.map((milestone) => {
                  const Icon = milestone.icon;
                  return (
                    <div
                      key={milestone.id}
                      className="flex flex-col rounded-2xl border border-[#E4DFD5] bg-[#FAF8F4] p-5 transition-colors hover:border-[#C7D7D3]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${milestone.iconWrap}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-[11px] font-medium text-[#64706A]">
                          {milestone.label}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-[#13332C]">
                        {milestone.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#5A6560]">
                        {milestone.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Three-Step Explanation */}
            <div className="border-t border-[#ECE8DF] pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#237470] mb-4">
                How Recognition Will Work
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CARECREDIT_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-3 rounded-xl border border-[#E6ECE9] bg-[#F5F9F8] p-4"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-[#D4E3E0] text-[#237470]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block font-mono text-[10px] font-semibold text-[#64706A]">
                          STEP {item.step}
                        </span>
                        <p className="mt-0.5 text-sm font-semibold text-[#13332C]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#5A6560]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Required Preview Notice */}
            <p className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] px-4 py-3 text-xs text-[#5A6560]">
              Illustrative recognition preview. Actual CareCredits tracking and rewards will be introduced in a future release.
            </p>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
