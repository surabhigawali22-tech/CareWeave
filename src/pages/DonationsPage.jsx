import { useMemo, useState } from 'react';
import {
  HandHeart,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, StatCard } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge, CategoryBadge, PledgeStatusBadge } from '../components/ui/Badge.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { ITEM_BY_KEY } from '../data/catalog.js';
import { formatRelativeTime } from '../utils/formatters.js';

export function DonationsPage({ snapshot, onReviewPledge, onNavigate }) {
  const { donationPledges = [], pledgeSummary, donationRecommendations } = snapshot;
  const [statusFilter, setStatusFilter] = useState('all');
  const [reviewTarget, setReviewTarget] = useState(null); // { pledge, decision }
  const [noteInput, setNoteInput] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return donationPledges;
    return donationPledges.filter((p) => p.status === statusFilter);
  }, [donationPledges, statusFilter]);

  const openReview = (pledge, decision) => {
    setReviewTarget({ pledge, decision });
    setNoteInput('');
    setReviewError('');
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewError('');
    setSubmitting(true);
    try {
      await onReviewPledge(reviewTarget.pledge.id, reviewTarget.decision, noteInput);
      setReviewTarget(null);
    } catch (err) {
      setReviewError(err.message || 'Unable to process pledge review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-cw-in">
      {/* Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending Verification"
          value={pledgeSummary.pending}
          sublabel={`${pledgeSummary.pendingUnits} unit(s) NOT yet in inventory`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Approved Pledges"
          value={pledgeSummary.approved}
          sublabel={`${pledgeSummary.approvedUnits} unit(s) verified & stocked`}
          icon={CheckCircle2}
          tone="forest"
        />
        <StatCard
          label="Rejected Pledges"
          value={pledgeSummary.rejected}
          sublabel="Excluded from available inventory"
          icon={XCircle}
          tone="crimson"
        />
        <StatCard
          label="Unmet Item Demand"
          value={donationRecommendations.totalUnmetUnits}
          sublabel={`${donationRecommendations.depletedNeededCount} needed item(s) at 0 stock`}
          icon={Sparkles}
          tone="teal"
        />
      </div>

      {/* Donation Gap Intelligence */}
      {donationRecommendations.items.length > 0 ? (
        <Card>
          <CardHeader
            title="Donation Recommendations (Live Gaps)"
            subtitle="Priority items that would unlock the greatest number of currently unmet winter-care requests."
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('inventory')}>
                Inventory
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
                  <span className="text-sm font-semibold text-[#1D2421]">{rec.label}</span>
                  <CategoryBadge categoryId={rec.category} />
                  {rec.availableStock === 0 ? (
                    <Badge className="bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]">
                      0 Available
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs leading-relaxed text-[#5A6560]">{rec.message}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Filter Tabs */}
      {donationPledges.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Pledges', count: pledgeSummary.total },
            { id: 'pending', label: 'Pending', count: pledgeSummary.pending },
            { id: 'approved', label: 'Approved', count: pledgeSummary.approved },
            { id: 'rejected', label: 'Rejected', count: pledgeSummary.rejected },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-[#1A3C34] text-white'
                  : 'bg-white border border-[#E4DFD5] text-[#4F5A55] hover:bg-[#EFECE5]'
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                  statusFilter === tab.id ? 'bg-white/20 text-white' : 'bg-[#EFECE5] text-[#5A6560]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {/* Pledge Queue */}
      {donationPledges.length === 0 ? (
        <EmptyState
          icon={HandHeart}
          title="No donor pledges submitted yet"
          description="Donors can submit winter-care supply pledges via the Donor Portal. Pending pledges appear here for verification before entering inventory."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={HandHeart}
          title={`No ${statusFilter} pledges`}
          description="Switch filter tabs to review other donation pledges."
          action={
            <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>
              Show all pledges
            </Button>
          }
        />
      ) : (
        <Card padding="p-0" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DFD5] bg-[#FAF8F4] text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                  <th className="px-5 py-3.5">Pledge / Donor</th>
                  <th className="px-4 py-3.5">Pledged Items</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DF]">
                {filtered.map((pledge) => (
                  <tr key={pledge.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                    <td className="px-5 py-4 align-top">
                      <div className="font-mono text-sm font-bold text-[#13332C]">{pledge.id}</div>
                      <div className="text-xs font-medium text-[#4F5A55] mt-0.5">{pledge.donorName}</div>
                      {pledge.note ? (
                        <p className="mt-1 text-xs italic text-[#7B8580] max-w-xs">“{pledge.note}”</p>
                      ) : null}
                    </td>

                    <td className="px-4 py-4 align-top max-w-sm">
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(pledge.items || {}).map(([key, qty]) => (
                          <span
                            key={key}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD5] bg-white px-2 py-0.5 text-xs"
                          >
                            <strong className="text-[#13332C] tabular-nums">{qty}×</strong>
                            {ITEM_BY_KEY[key]?.label || key}
                          </span>
                        ))}
                      </div>
                      <p className="mt-1 text-[11px] text-[#64706A] tabular-nums">
                        {pledge.totalUnits} total unit(s)
                      </p>
                    </td>

                    <td className="px-4 py-4 align-top">
                      <PledgeStatusBadge status={pledge.status} />
                      {pledge.coordinatorNote ? (
                        <p className="mt-1 text-[11px] text-[#64706A] max-w-[180px]">
                          {pledge.coordinatorNote}
                        </p>
                      ) : null}
                    </td>

                    <td className="px-4 py-4 align-top whitespace-nowrap text-xs text-[#64706A]">
                      {formatRelativeTime(pledge.createdAt)}
                    </td>

                    <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                      {pledge.status === 'pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={() => openReview(pledge, 'approved')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve &amp; Stock
                          </Button>
                          <Button
                            variant="danger"
                            size="xs"
                            onClick={() => openReview(pledge, 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#7B8580]">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Review Confirmation Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={
          reviewTarget
            ? reviewTarget.decision === 'approved'
              ? `Approve Pledge ${reviewTarget.pledge.id}`
              : `Reject Pledge ${reviewTarget.pledge.id}`
            : ''
        }
        subtitle={
          reviewTarget
            ? reviewTarget.decision === 'approved'
              ? `Confirm physical receipt to atomically add +${reviewTarget.pledge.totalUnits} unit(s) to available inventory.`
              : 'This pledge will be marked rejected and inventory will not change.'
            : ''
        }
        maxWidthClass="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewTarget(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="review-pledge-form"
              variant={reviewTarget?.decision === 'approved' ? 'primary' : 'danger'}
              disabled={submitting}
            >
              {submitting
                ? 'Saving…'
                : reviewTarget?.decision === 'approved'
                  ? 'Confirm & Add to Stock'
                  : 'Confirm Rejection'}
            </Button>
          </>
        }
      >
        <form id="review-pledge-form" onSubmit={handleConfirmReview} className="space-y-4">
          {reviewError ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
          ) : null}

          {reviewTarget ? (
            <div className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-3.5 text-xs space-y-1">
              <p className="font-semibold text-[#1D2421]">
                Donor: {reviewTarget.pledge.donorName}
              </p>
              <ul className="pt-1 space-y-0.5 text-[#4F5A55]">
                {Object.entries(reviewTarget.pledge.items || {}).map(([key, qty]) => (
                  <li key={key}>
                    +{qty}× {ITEM_BY_KEY[key]?.label || key}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <label htmlFor="pledge-review-note" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Coordinator Note (optional)
            </label>
            <input
              id="pledge-review-note"
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={
                reviewTarget?.decision === 'approved'
                  ? 'e.g., Received at community hub desk'
                  : 'e.g., Duplicate or unverified submission'
              }
              className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
