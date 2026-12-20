import { useMemo, useState } from 'react';
import {
  Truck,
  UserCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { Card, StatCard } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  DeliveryStatusBadge,
  FulfilmentBadge,
  UrgencyBadge,
} from '../components/ui/Badge.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { DEMO_VOLUNTEERS, ITEM_BY_KEY } from '../data/catalog.js';
import { formatRelativeTime, sumValues } from '../utils/formatters.js';

export function DeliveriesPage({
  snapshot,
  onAssignVolunteer,
  onUpdateDeliveryStatus,
  onNavigate,
}) {
  const { carePlans, recipients, metrics } = snapshot;
  const [statusFilter, setStatusFilter] = useState('all');

  // Assign volunteer modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [volunteerChoice, setVolunteerChoice] = useState(DEMO_VOLUNTEERS[0]);
  const [customVolunteer, setCustomVolunteer] = useState('');
  const [assignError, setAssignError] = useState('');

  // Status update modal
  const [statusTarget, setStatusTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('assigned');
  const [statusVolunteer, setStatusVolunteer] = useState('');
  const [partialCounts, setPartialCounts] = useState({});
  const [deliveryNote, setDeliveryNote] = useState('');
  const [statusError, setStatusError] = useState('');

  const recipientById = useMemo(
    () => Object.fromEntries(recipients.map((r) => [r.id, r])),
    [recipients]
  );

  // Only packages with >= 1 allocated item can be dispatched/delivered
  const dispatchablePackages = useMemo(
    () => carePlans.filter((p) => sumValues(p.allocatedItems) > 0),
    [carePlans]
  );

  const filteredPackages = useMemo(() => {
    if (statusFilter === 'all') return dispatchablePackages;
    return dispatchablePackages.filter((p) => p.deliveryStatus === statusFilter);
  }, [dispatchablePackages, statusFilter]);

  const openAssignModal = (plan) => {
    setAssignTarget(plan);
    const existing = plan.volunteerName || '';
    if (DEMO_VOLUNTEERS.includes(existing)) {
      setVolunteerChoice(existing);
      setCustomVolunteer('');
    } else if (existing) {
      setVolunteerChoice('__custom__');
      setCustomVolunteer(existing);
    } else {
      setVolunteerChoice(DEMO_VOLUNTEERS[0]);
      setCustomVolunteer('');
    }
    setAssignError('');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    setAssignError('');
    const name =
      volunteerChoice === '__custom__' ? customVolunteer.trim() : volunteerChoice;

    try {
      await onAssignVolunteer(assignTarget.id, name);
      setAssignTarget(null);
    } catch (err) {
      setAssignError(err.message || 'Could not assign volunteer.');
    }
  };

  const openStatusModal = (plan) => {
    setStatusTarget(plan);
    setNextStatus(plan.deliveryStatus === 'pending' ? 'assigned' : plan.deliveryStatus);
    setStatusVolunteer(plan.volunteerName || DEMO_VOLUNTEERS[0]);
    const seedCounts = {};
    for (const [key] of Object.entries(plan.allocatedItems || {})) {
      seedCounts[key] = plan.deliveredItems?.[key] ?? 0;
    }
    setPartialCounts(seedCounts);
    setDeliveryNote(plan.deliveryNote || '');
    setStatusError('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusTarget) return;
    setStatusError('');

    try {
      const details = {
        note: deliveryNote,
        volunteerName:
          nextStatus === 'pending'
            ? ''
            : statusTarget.volunteerName || statusVolunteer.trim(),
        deliveredItems: nextStatus === 'partially_delivered' ? partialCounts : undefined,
      };
      await onUpdateDeliveryStatus(statusTarget.id, nextStatus, details);
      setStatusTarget(null);
    } catch (err) {
      setStatusError(err.message || 'Could not update delivery status.');
    }
  };

  return (
    <div className="space-y-6 animate-cw-in">
      {/* Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending Assignment"
          value={metrics.packagesReadyCount}
          sublabel="Reserved kits awaiting a volunteer"
          icon={Clock}
          tone="slate"
        />
        <StatCard
          label="Assigned (In Progress)"
          value={metrics.assignedDeliveriesCount}
          sublabel="NOT counted as completed deliveries"
          icon={UserCheck}
          tone="teal"
        />
        <StatCard
          label="Partially Delivered"
          value={metrics.partiallyDeliveredCount}
          sublabel="Remaining items stay reserved"
          icon={Package}
          tone="amber"
        />
        <StatCard
          label="Delivered (Completed)"
          value={metrics.completedDeliveriesCount}
          sublabel="Verified hand-off finalized"
          icon={CheckCircle2}
          tone="forest"
        />
      </div>

      {/* Safeguard Callout */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#C6D8D1] bg-[#E8F0ED]/70 px-4 py-3 text-xs text-[#1A3C34]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2B7A78]" />
        <p className="leading-relaxed">
          <strong>Truthful delivery accounting:</strong> Assigning a volunteer moves a package to{' '}
          <span className="font-semibold">Assigned</span> while keeping its stock{' '}
          <span className="font-semibold">reserved</span>. A package only counts toward{' '}
          <span className="font-semibold">Completed Deliveries</span> after its status is explicitly updated to{' '}
          <span className="font-semibold">Delivered</span>.
        </p>
      </div>

      {/* Filter Tabs */}
      {dispatchablePackages.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Packages', count: dispatchablePackages.length },
            { id: 'pending', label: 'Pending', count: metrics.packagesReadyCount },
            { id: 'assigned', label: 'Assigned', count: metrics.assignedDeliveriesCount },
            { id: 'partially_delivered', label: 'Partially Delivered', count: metrics.partiallyDeliveredCount },
            { id: 'delivered', label: 'Delivered', count: metrics.completedDeliveriesCount },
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

      {/* Deliveries Table */}
      {dispatchablePackages.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No care packages ready for delivery"
          description="Generate care plans from available inventory first so volunteers can be assigned to reserved kits."
          action={
            <Button onClick={() => onNavigate('care-plans')}>
              Go to Care Plans
            </Button>
          }
        />
      ) : filteredPackages.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No packages in this delivery stage"
          description="Select another status filter to view active or completed deliveries."
          action={
            <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>
              View all packages
            </Button>
          }
        />
      ) : (
        <Card padding="p-0" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DFD5] bg-[#FAF8F4] text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                  <th className="px-5 py-3.5">Package / Recipient</th>
                  <th className="px-4 py-3.5">Kit Contents</th>
                  <th className="px-4 py-3.5">Volunteer</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DF]">
                {filteredPackages.map((plan) => {
                  const recipient = recipientById[plan.recipientId];
                  const allocTotal = sumValues(plan.allocatedItems);
                  const delivTotal = sumValues(plan.deliveredItems);

                  return (
                    <tr key={plan.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                      <td className="px-5 py-4 align-top">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#1D2421]">
                            {plan.id}
                          </span>
                          <span className="font-mono text-xs font-medium text-[#2B7A78]">
                            {plan.recipientId}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {recipient ? <UrgencyBadge urgency={recipient.urgency} /> : null}
                          <FulfilmentBadge status={plan.fulfilmentStatus} />
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top max-w-xs">
                        <p className="text-sm font-semibold text-[#1D2421] tabular-nums">
                          {allocTotal} allocated item{allocTotal === 1 ? '' : 's'}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5A6560] tabular-nums">
                          {delivTotal} delivered · {allocTotal - delivTotal} reserved
                        </p>
                        {plan.deliveryNote ? (
                          <p className="mt-1 text-xs italic text-[#64706A]">
                            “{plan.deliveryNote}”
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-4 align-top">
                        {plan.volunteerName ? (
                          <div className="text-sm font-medium text-[#1D2421]">
                            {plan.volunteerName}
                          </div>
                        ) : (
                          <span className="text-xs italic text-[#7B8580]">Unassigned</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <DeliveryStatusBadge status={plan.deliveryStatus} />
                      </td>

                      <td className="px-4 py-4 align-top whitespace-nowrap text-xs text-[#64706A]">
                        {formatRelativeTime(plan.updatedAt)}
                      </td>

                      <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {plan.deliveryStatus !== 'delivered' ? (
                            <Button
                              variant="soft"
                              size="xs"
                              onClick={() => openAssignModal(plan)}
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              {plan.volunteerName ? 'Reassign' : 'Assign'}
                            </Button>
                          ) : null}
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => openStatusModal(plan)}
                          >
                            Update Status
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

      {/* Assign Volunteer Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={assignTarget ? `Assign Volunteer — ${assignTarget.id}` : ''}
        subtitle={
          assignTarget
            ? `Recipient ${assignTarget.recipientId} · ${sumValues(assignTarget.allocatedItems)} allocated items (remains reserved until delivered).`
            : ''
        }
        maxWidthClass="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssignTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="assign-volunteer-form">
              <UserCheck className="h-4 w-4" />
              Confirm Assignment
            </Button>
          </>
        }
      >
        <form id="assign-volunteer-form" onSubmit={handleAssignSubmit} className="space-y-4">
          {assignError ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{assignError}</span>
            </div>
          ) : null}

          <div>
            <label htmlFor="vol-select" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Select Volunteer
            </label>
            <select
              id="vol-select"
              value={volunteerChoice}
              onChange={(e) => {
                setVolunteerChoice(e.target.value);
                setAssignError('');
              }}
              className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
            >
              {DEMO_VOLUNTEERS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              <option value="__custom__">Enter custom volunteer name...</option>
            </select>
          </div>

          {volunteerChoice === '__custom__' ? (
            <div>
              <label htmlFor="vol-custom" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                Volunteer Name
              </label>
              <input
                id="vol-custom"
                type="text"
                value={customVolunteer}
                onChange={(e) => setCustomVolunteer(e.target.value)}
                placeholder="e.g., Samira Patel"
                className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                required
              />
            </div>
          ) : null}
        </form>
      </Modal>

      {/* Update Status Modal */}
      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={statusTarget ? `Update Delivery Status — ${statusTarget.id}` : ''}
        subtitle={
          statusTarget
            ? `Recipient ${statusTarget.recipientId}${statusTarget.volunteerName ? ` · Volunteer: ${statusTarget.volunteerName}` : ''}`
            : ''
        }
        maxWidthClass="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="status-update-form">
              Save Status
            </Button>
          </>
        }
      >
        {statusTarget ? (
          <form id="status-update-form" onSubmit={handleStatusSubmit} className="space-y-4">
            {statusError ? (
              <div className="flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusError}</span>
              </div>
            ) : null}

            <div>
              <label htmlFor="delivery-status-select" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                Delivery Stage
              </label>
              <select
                id="delivery-status-select"
                value={nextStatus}
                onChange={(e) => {
                  setNextStatus(e.target.value);
                  setStatusError('');
                }}
                className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-medium text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              >
                <option value="pending">Pending (unassigned, stock reserved)</option>
                <option value="assigned">Assigned (volunteer assigned, not delivered)</option>
                <option value="partially_delivered">Partially Delivered (select delivered quantities)</option>
                <option value="delivered">Delivered (all allocated items finalized)</option>
              </select>
            </div>

            {nextStatus !== 'pending' && !statusTarget.volunteerName ? (
              <div>
                <label htmlFor="status-volunteer-select" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                  Volunteer *
                </label>
                <select
                  id="status-volunteer-select"
                  value={statusVolunteer}
                  onChange={(e) => setStatusVolunteer(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
                >
                  {DEMO_VOLUNTEERS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {nextStatus === 'partially_delivered' ? (
              <div className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#1D2421]">
                  Enter exact quantities handed off so far:
                </p>
                <p className="text-[11px] text-[#5A6560]">
                  Delivered items move to Delivered stock. Remaining undelivered items stay Reserved for follow-up.
                </p>
                <div className="divide-y divide-[#E9E4DA]">
                  {Object.entries(statusTarget.allocatedItems || {}).map(([key, allocQty]) => (
                    <div key={key} className="flex items-center justify-between py-2">
                      <span className="text-sm text-[#1D2421]">
                        {ITEM_BY_KEY[key]?.label || key}{' '}
                        <span className="text-xs text-[#7B8580]">(max {allocQty})</span>
                      </span>
                      <input
                        type="number"
                        min="0"
                        max={allocQty}
                        step="1"
                        value={partialCounts[key] ?? 0}
                        onChange={(e) =>
                          setPartialCounts((prev) => ({
                            ...prev,
                            [key]: Math.max(0, Math.min(allocQty, Math.floor(Number(e.target.value) || 0))),
                          }))
                        }
                        className="w-16 rounded-lg border border-[#DCD6CB] bg-white px-2.5 py-1 text-center text-sm font-semibold text-[#1D2421] tabular-nums focus:border-[#2B7A78] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor="delivery-note" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                Delivery Note (optional)
              </label>
              <textarea
                id="delivery-note"
                rows={2}
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder="Hand-off timing, shelter desk confirmation, or follow-up reminder..."
                className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              />
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
