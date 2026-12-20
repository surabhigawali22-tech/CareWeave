import { useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  Search,
  AlertCircle,
  HeartHandshake,
  ShieldAlert,
} from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Badge,
  CategoryBadge,
  DeliveryStatusBadge,
  FulfilmentBadge,
  RecipientStatusBadge,
  UrgencyBadge,
} from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import {
  ITEM_BY_KEY,
  NEED_CATEGORIES,
  URGENCY_LEVELS,
  URGENCY_ORDER,
} from '../data/catalog.js';
import { formatShortDate, formatWaitingTime, sumValues } from '../utils/formatters.js';

function emptyQuantities() {
  const map = {};
  for (const cat of NEED_CATEGORIES) {
    for (const item of cat.items) map[item.key] = 0;
  }
  return map;
}

export function RecipientPortalPage({
  onNavigate,
  onSubmitRequest,
  onLookupRequest,
}) {
  const [label, setLabel] = useState('');
  const [urgency, setUrgency] = useState('high');
  const [needs, setNeeds] = useState(() => emptyQuantities());
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  // Own-request lookup state (privacy-safe: only returns one matching record)
  const [lookupId, setLookupId] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [trackedRequest, setTrackedRequest] = useState(null);

  const totalSelected = sumValues(needs);

  const setQty = (key, value) => {
    const clean = Math.max(0, Math.min(99, Math.floor(Number(value) || 0)));
    setNeeds((prev) => ({ ...prev, [key]: clean }));
    if (formError) setFormError('');
  };

  const handleLookup = async (idToFetch) => {
    const targetId = String(idToFetch ?? lookupId).trim().toUpperCase();
    setLookupError('');
    if (!targetId) {
      setLookupError('Enter your anonymised Request ID (for example, CW-1001).');
      return;
    }
    setLookupLoading(true);
    try {
      const found = await onLookupRequest(targetId);
      if (!found) {
        setTrackedRequest(null);
        setLookupError(`No request found for ID ${targetId}. Please check your code and retry.`);
      } else {
        setTrackedRequest(found);
      }
    } catch (err) {
      setLookupError(err.message || 'Unable to check request status right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (totalSelected === 0) {
      setFormError('Please select at least one winter-care item with quantity 1 or more.');
      return;
    }

    setSubmitting(true);
    try {
      const receipt = await onSubmitRequest({
        label: label.trim() || undefined,
        urgency,
        needs,
        notes: notes.trim(),
      });
      setSubmittedReceipt(receipt);
      setLookupId(receipt.id);
      setNeeds(emptyQuantities());
      setNotes('');
      setLabel('');
      await handleLookup(receipt.id);
    } catch (err) {
      setFormError(err.message || 'Unable to submit your assistance request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout
      activeView="recipient"
      onNavigate={onNavigate}
      portalTitle="Recipient Assistance Portal"
      portalSubtitle="Request essential warmth, hygiene, or basic first-aid items, and track the status of your own request privately."
      portalBadge={
        <Badge className="bg-[#E5F0EC] text-[#13332C] border-[#C6D8D1]">
          Demo Role · Privacy-Scoped
        </Badge>
      }
    >
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Privacy Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C6D8D1] bg-[#EDF5F3] px-4 py-3 text-xs text-[#1B4942]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#237470]" />
          <p className="leading-relaxed">
            <strong>Use synthetic demo details only.</strong> Do not enter real legal names, street addresses, or phone numbers in this prototype. This portal shows only your own submitted or looked-up request — never other recipients’ records or coordinator inventory controls.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Request Assistance Form */}
          <Card className="lg:col-span-7">
            <CardHeader
              title="Request Winter Assistance"
              subtitle="Choose the essential items you need. A coordinator will review and allocate from available community stock."
            />

            {submittedReceipt ? (
              <div className="mt-5 rounded-xl border border-[#B9DAC6] bg-[#F2F9F4] p-4 space-y-2">
                <div className="flex items-center gap-2 text-[#174D38] font-semibold text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Request submitted successfully
                </div>
                <p className="text-xs text-[#285A45] leading-relaxed">
                  Your anonymised tracking ID is{' '}
                  <strong className="font-mono text-sm text-[#13332C]">{submittedReceipt.id}</strong>. Save this code to check your care plan and delivery progress anytime.
                </p>
                <Button
                  variant="soft"
                  size="xs"
                  onClick={() => setSubmittedReceipt(null)}
                >
                  Submit another request
                </Button>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {formError ? (
                <div className="flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rec-label" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                    Display Name / Synthetic ID (optional)
                  </label>
                  <input
                    id="rec-label"
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g., North Shelter Guest"
                    className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2B7A78]/20"
                  />
                </div>

                <div>
                  <label htmlFor="rec-urgency" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                    Urgency Level *
                  </label>
                  <select
                    id="rec-urgency"
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-medium text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                  >
                    {URGENCY_ORDER.map((u) => (
                      <option key={u} value={u}>
                        {URGENCY_LEVELS[u].label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-[#64706A]">
                    {URGENCY_LEVELS[urgency].description}
                  </p>
                </div>
              </div>

              <div className="space-y-3.5">
                {NEED_CATEGORIES.map((category) => (
                  <div key={category.id} className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <CategoryBadge categoryId={category.id} />
                      <span className="text-[11px] text-[#64706A]">{category.description}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {category.items.map((item) => {
                        const qty = needs[item.key] || 0;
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
                              <p className="text-[11px] text-[#7B8580]">Unit: {item.unit}</p>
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
                                max="99"
                                value={qty}
                                onChange={(e) => setQty(item.key, e.target.value)}
                                aria-label={`${item.label} quantity`}
                                className="w-10 rounded-lg border border-[#DCD6CB] bg-white py-1 text-center text-sm font-semibold tabular-nums"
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
                <label htmlFor="rec-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                  Additional Needs Description (optional)
                </label>
                <textarea
                  id="rec-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional sizing or non-identifying context for the coordinator..."
                  className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#7B8580]">
                  Optional notes are visible only to coordinators, never to volunteers.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#5A6560] tabular-nums">
                  {totalSelected} item{totalSelected === 1 ? '' : 's'} requested
                </span>
                <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                  <HeartHandshake className="h-4 w-4" />
                  {submitting ? 'Submitting…' : 'Submit Assistance Request'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Status Tracker (Own Request Only) */}
          <Card className="lg:col-span-5 h-fit">
            <CardHeader
              title="Track Your Request"
              subtitle="Enter your anonymised Request ID to view status. Other recipients are never shown."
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
                  placeholder="e.g., CW-1001"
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

            {trackedRequest ? (
              <div className="mt-5 space-y-4 rounded-xl border border-[#DCE5E1] bg-[#FAF8F4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold text-[#13332C]">
                    {trackedRequest.id}
                  </span>
                  <RecipientStatusBadge status={trackedRequest.derivedStatus} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <UrgencyBadge urgency={trackedRequest.urgency} />
                  <span className="text-xs text-[#5A6560]">
                    {formatWaitingTime(trackedRequest.registeredAt)} · Registered {formatShortDate(trackedRequest.registeredAt)}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#1D2421]">
                      Kit Allocation Progress
                    </span>
                    <span className="tabular-nums text-[#5A6560]">
                      {trackedRequest.allocatedTotal}/{trackedRequest.requestedTotal} allocated
                    </span>
                  </div>
                  <ProgressBar
                    value={trackedRequest.allocatedTotal}
                    max={trackedRequest.requestedTotal}
                    colorClass={
                      trackedRequest.derivedStatus === 'delivered'
                        ? 'bg-[#18563F]'
                        : 'bg-[#237470]'
                    }
                  />
                </div>

                {trackedRequest.carePlan ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <FulfilmentBadge status={trackedRequest.carePlan.fulfilmentStatus} />
                    <DeliveryStatusBadge status={trackedRequest.carePlan.deliveryStatus} />
                    {trackedRequest.carePlan.volunteerAssigned ? (
                      <span className="text-[#5A6560]">Volunteer assigned</span>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-[#5A6560]">
                    Your request is queued for coordinator review and care-plan allocation.
                  </p>
                )}

                <div className="border-t border-[#E4DFD5] pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A] mb-2">
                    Your Requested Items
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    {Object.entries(trackedRequest.needs || {}).map(([key, qty]) => {
                      const alloc = trackedRequest.carePlan?.allocatedItems?.[key] || 0;
                      const deliv = trackedRequest.carePlan?.deliveredItems?.[key] || 0;
                      return (
                        <li key={key} className="flex items-center justify-between">
                          <span className="text-[#1D2421]">
                            {qty}× {ITEM_BY_KEY[key]?.label || key}
                          </span>
                          <span className="tabular-nums text-[#5A6560]">
                            {deliv > 0
                              ? `${deliv} delivered`
                              : alloc > 0
                                ? `${alloc} reserved`
                                : 'Pending'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-xl border border-dashed border-[#D6D0C4] bg-[#FAF8F4] px-4 py-6 text-center text-xs text-[#64706A]">
                Submit a request on the left or enter a Request ID (for example, your confirmation code) to view its current status.
              </p>
            )}
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}
