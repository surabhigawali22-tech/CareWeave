import { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Trash2,
  Eye,
  Minus,
  Plus,
  Users,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { UrgencyBadge, RecipientStatusBadge, CategoryBadge } from '../components/ui/Badge.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import {
  ITEM_BY_KEY,
  NEED_CATEGORIES,
  URGENCY_LEVELS,
  URGENCY_ORDER,
} from '../data/catalog.js';
import { isPlanLocked } from '../utils/allocation.js';
import { formatShortDate, formatWaitingTime, sumValues } from '../utils/formatters.js';

function emptyNeeds() {
  const needs = {};
  for (const cat of NEED_CATEGORIES) {
    for (const item of cat.items) needs[item.key] = 0;
  }
  return needs;
}

export function AddRecipientModal({ open, onClose, onSubmit }) {
  const [customId, setCustomId] = useState('');
  const [urgency, setUrgency] = useState('high');
  const [needs, setNeeds] = useState(() => emptyNeeds());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalSelected = sumValues(needs);

  const handleReset = () => {
    setCustomId('');
    setUrgency('high');
    setNeeds(emptyNeeds());
    setNotes('');
    setError('');
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const setItemQty = (key, value) => {
    const clean = Math.max(0, Math.min(99, Math.floor(Number(value) || 0)));
    setNeeds((prev) => ({ ...prev, [key]: clean }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (totalSelected === 0) {
      setError('Select at least one winter-care item with quantity 1 or more.');
      return;
    }

    const trimmedId = customId.trim().toUpperCase();
    if (trimmedId && !/^[A-Z0-9-]{3,16}$/.test(trimmedId)) {
      setError('Anonymised ID must be 3–16 characters (letters, numbers, or hyphens).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        id: trimmedId || undefined,
        urgency,
        needs,
        notes,
      });
      handleReset();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not register recipient.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Register Vulnerable Recipient"
      subtitle="Use anonymised IDs only — never store legal names, addresses, or phone numbers in this prototype."
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <span className="mr-auto text-xs text-[#5A6560] tabular-nums">
            {totalSelected} total item{totalSelected === 1 ? '' : 's'} selected
          </span>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="add-recipient-form" disabled={submitting}>
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Registering…' : 'Register Recipient'}
          </Button>
        </>
      }
    >
      <form id="add-recipient-form" onSubmit={handleSubmit} className="space-y-6">
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-4 py-3 text-sm text-[#922F20]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="recipient-id" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Anonymised ID (optional)
            </label>
            <input
              id="recipient-id"
              type="text"
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
              placeholder="Auto-assigned (e.g., CW-1004)"
              className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 font-mono text-sm text-[#1D2421] placeholder:font-sans placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2B7A78]/20"
            />
          </div>

          <div>
            <label htmlFor="recipient-urgency" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Urgency Level *
            </label>
            <select
              id="recipient-urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-medium text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2B7A78]/20"
            >
              {URGENCY_ORDER.map((u) => (
                <option key={u} value={u}>
                  {URGENCY_LEVELS[u].label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#64706A]">{URGENCY_LEVELS[urgency].description}</p>
          </div>
        </div>

        {/* Itemized Need Categories */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Winter-Care Needs *
            </h3>
            <span className="text-xs text-[#7B8580]">Set quantity for needed items</span>
          </div>

          {NEED_CATEGORIES.map((category) => (
            <div key={category.id} className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CategoryBadge categoryId={category.id} />
                  <p className="mt-1 text-xs text-[#64706A]">{category.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {category.items.map((item) => {
                  const qty = needs[item.key] || 0;
                  const active = qty > 0;
                  return (
                    <div
                      key={item.key}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition ${
                        active
                          ? 'border-[#2B7A78]/50 bg-[#F2F8F7]'
                          : 'border-[#E4DFD5] bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1D2421]">{item.label}</p>
                        <p className="text-[11px] text-[#7B8580]">Unit: {item.unit}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setItemQty(item.key, qty - 1)}
                          aria-label={`Decrease ${item.label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#DCD6CB] bg-white text-[#4F5A55] hover:bg-[#EFECE5] disabled:opacity-40"
                          disabled={qty === 0}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          max="99"
                          aria-label={`${item.label} quantity`}
                          value={qty}
                          onChange={(e) => setItemQty(item.key, e.target.value)}
                          className="w-11 rounded-lg border border-[#DCD6CB] bg-white py-1 text-center text-sm font-semibold text-[#1D2421] tabular-nums focus:border-[#2B7A78] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setItemQty(item.key, qty + 1)}
                          aria-label={`Increase ${item.label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#DCD6CB] bg-white text-[#1A3C34] hover:bg-[#E8F0ED]"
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
          <label htmlFor="recipient-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
            Coordination Notes (optional)
          </label>
          <textarea
            id="recipient-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sizing preferences, shelter access hours, or non-identifying context..."
            className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2B7A78]/20"
          />
        </div>
      </form>
    </Modal>
  );
}

export function RecipientsPage({
  snapshot,
  onOpenAddRecipient,
  onDeleteRecipient,
  onRunAllocation,
  onNavigate,
}) {
  const { recipients, metrics } = snapshot;
  const [search, setSearch] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedRecipient, setSelectedRecipient] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipients.filter((r) => {
      if (urgencyFilter !== 'all' && r.urgency !== urgencyFilter) return false;
      if (statusFilter !== 'all' && r.derivedStatus !== statusFilter) return false;
      if (q) {
        const needsText = Object.keys(r.needs || {})
          .map((k) => ITEM_BY_KEY[k]?.label || k)
          .join(' ')
          .toLowerCase();
        return (
          r.id.toLowerCase().includes(q) ||
          (r.notes || '').toLowerCase().includes(q) ||
          needsText.includes(q)
        );
      }
      return true;
    });
  }, [recipients, search, urgencyFilter, statusFilter]);

  const summarizeNeeds = (needs = {}) => {
    const entries = Object.entries(needs).filter(([, qty]) => qty > 0);
    return entries.map(([key, qty]) => ({
      key,
      qty,
      label: ITEM_BY_KEY[key]?.label || key,
      category: ITEM_BY_KEY[key]?.category || 'warmth',
    }));
  };

  return (
    <div className="space-y-5 animate-cw-in">
      {/* Toolbar */}
      <Card padding="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-[240px]">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8580]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, item, or note..."
                className="w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by urgency"
              value={urgencyFilter}
              onChange={(e) => setUrgencyFilter(e.target.value)}
              className="rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:outline-none"
            >
              <option value="all">All Urgencies</option>
              {URGENCY_ORDER.map((u) => (
                <option key={u} value={u}>
                  {URGENCY_LEVELS[u].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Allocation</option>
              <option value="care_plan_ready">Care Plan Ready</option>
              <option value="assigned">Volunteer Assigned</option>
              <option value="partially_delivered">Partially Delivered</option>
              <option value="delivered">Delivered</option>
              <option value="unfulfilled">Awaiting Stock</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.pendingAllocationCount > 0 ? (
              <Button variant="soft" onClick={() => onRunAllocation('incremental')}>
                <Sparkles className="h-4 w-4" />
                Allocate ({metrics.pendingAllocationCount})
              </Button>
            ) : null}
            <Button variant="primary" onClick={onOpenAddRecipient}>
              <UserPlus className="h-4 w-4" />
              Add Recipient
            </Button>
          </div>
        </div>
      </Card>

      {/* Recipients List */}
      {recipients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No recipients registered yet"
          description="Add an anonymised winter-care recipient profile with warmth, hygiene, or first-aid needs."
          action={
            <Button onClick={onOpenAddRecipient}>
              <UserPlus className="h-4 w-4" />
              Add First Recipient
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching recipients"
          description="Adjust your search query or filters to view registered recipients."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setUrgencyFilter('all');
                setStatusFilter('all');
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <Card padding="p-0" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DFD5] bg-[#FAF8F4] text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                  <th className="px-5 py-3.5">Priority / ID</th>
                  <th className="px-4 py-3.5">Urgency</th>
                  <th className="px-4 py-3.5">Requested Needs</th>
                  <th className="px-4 py-3.5">Waiting</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DF]">
                {filtered.map((r) => {
                  const needList = summarizeNeeds(r.needs);
                  const locked = isPlanLocked(r.carePlan);
                  return (
                    <tr key={r.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EFECE5] font-mono text-[11px] font-semibold text-[#1A3C34] tabular-nums">
                            #{r.priorityRank}
                          </span>
                          <div>
                            <div className="font-mono text-sm font-semibold text-[#1D2421]">{r.id}</div>
                            {r.synthetic ? (
                              <span className="text-[11px] text-[#7B8580]">Synthetic record</span>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <UrgencyBadge urgency={r.urgency} />
                      </td>

                      <td className="px-4 py-4 align-top max-w-sm">
                        <div className="flex flex-wrap gap-1.5">
                          {needList.slice(0, 4).map((n) => (
                            <span
                              key={n.key}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD5] bg-white px-2 py-0.5 text-xs text-[#2E3834]"
                            >
                              <span className="font-semibold text-[#1A3C34] tabular-nums">{n.qty}×</span>
                              {n.label}
                            </span>
                          ))}
                          {needList.length > 4 ? (
                            <span className="inline-flex items-center rounded-lg bg-[#EFECE5] px-2 py-0.5 text-xs font-medium text-[#5A6560]">
                              +{needList.length - 4} more
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#64706A] tabular-nums">
                          {r.requestedTotal} total items requested
                          {r.carePlan ? ` · ${r.allocatedTotal} allocated` : ''}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        <div className="text-sm font-medium text-[#1D2421]">
                          {formatWaitingTime(r.registeredAt)}
                        </div>
                        <div className="text-[11px] text-[#7B8580]">
                          {formatShortDate(r.registeredAt)}
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <RecipientStatusBadge status={r.derivedStatus} />
                      </td>

                      <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => setSelectedRecipient(r)}
                            title="View recipient details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            disabled={locked}
                            onClick={() => onDeleteRecipient(r.id)}
                            title={
                              locked
                                ? 'Cannot remove while care package is assigned or delivered'
                                : 'Remove recipient'
                            }
                            className="text-[#922F20] hover:bg-[#FCECE9] hover:text-[#A23525] disabled:text-[#A4ADA8]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedRecipient)}
        onClose={() => setSelectedRecipient(null)}
        title={selectedRecipient ? `Recipient ${selectedRecipient.id}` : ''}
        subtitle={
          selectedRecipient
            ? `Priority Rank #${selectedRecipient.priorityRank} · Registered ${formatShortDate(selectedRecipient.registeredAt)}`
            : ''
        }
        maxWidthClass="max-w-xl"
        footer={
          <>
            {selectedRecipient?.carePlan ? (
              <Button
                variant="soft"
                onClick={() => {
                  setSelectedRecipient(null);
                  onNavigate('care-plans');
                }}
              >
                View Care Plan
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => setSelectedRecipient(null)}>
              Close
            </Button>
          </>
        }
      >
        {selectedRecipient ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <UrgencyBadge urgency={selectedRecipient.urgency} />
              <RecipientStatusBadge status={selectedRecipient.derivedStatus} />
              <span className="rounded-full bg-[#EFECE5] px-2.5 py-0.5 text-xs font-medium text-[#4F5A55]">
                {formatWaitingTime(selectedRecipient.registeredAt)}
              </span>
            </div>

            {selectedRecipient.notes ? (
              <div className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                  Notes
                </p>
                <p className="mt-1 text-sm text-[#2A332F] leading-relaxed">
                  {selectedRecipient.notes}
                </p>
              </div>
            ) : null}

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A] mb-2.5">
                Requested Items ({selectedRecipient.requestedTotal} total)
              </p>
              <div className="space-y-3">
                {NEED_CATEGORIES.map((cat) => {
                  const items = cat.items.filter((i) => (selectedRecipient.needs?.[i.key] || 0) > 0);
                  if (items.length === 0) return null;
                  return (
                    <div key={cat.id} className="rounded-xl border border-[#E4DFD5] p-3.5">
                      <CategoryBadge categoryId={cat.id} />
                      <ul className="mt-2.5 divide-y divide-[#EFECE5]">
                        {items.map((item) => {
                          const req = selectedRecipient.needs[item.key] || 0;
                          const alloc = selectedRecipient.carePlan?.allocatedItems?.[item.key] || 0;
                          const deliv = selectedRecipient.carePlan?.deliveredItems?.[item.key] || 0;
                          return (
                            <li key={item.key} className="flex items-center justify-between py-1.5 text-sm">
                              <span className="text-[#1D2421]">{item.label}</span>
                              <span className="text-xs text-[#5A6560] tabular-nums">
                                Needed <strong className="text-[#1D2421]">{req}</strong>
                                {selectedRecipient.carePlan ? ` · Allocated ${alloc}` : ''}
                                {deliv > 0 ? ` · Delivered ${deliv}` : ''}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
