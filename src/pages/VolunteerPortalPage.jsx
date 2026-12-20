import { useMemo, useState } from 'react';
import {
  Truck,
  UserCheck,
  CheckCircle2,
  ShieldCheck,
  Package,
  AlertCircle,
} from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Badge,
  DeliveryStatusBadge,
  FulfilmentBadge,
  UrgencyBadge,
} from '../components/ui/Badge.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { DEMO_VOLUNTEERS, ITEM_BY_KEY } from '../data/catalog.js';
import { sumValues } from '../utils/formatters.js';

export function VolunteerPortalPage({
  snapshot,
  onNavigate,
  onAssignVolunteer,
  onUpdateDeliveryStatus,
}) {
  const [selectedVolunteer, setSelectedVolunteer] = useState(DEMO_VOLUNTEERS[0]);
  const [customName, setCustomName] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const [claimingId, setClaimingId] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('partially_delivered');
  const [partialCounts, setPartialCounts] = useState({});
  const [deliveryNote, setDeliveryNote] = useState('');
  const [modalError, setModalError] = useState('');

  const activeVolunteerName = useCustom ? customName.trim() : selectedVolunteer;

  const recipientById = useMemo(
    () => Object.fromEntries((snapshot?.recipients || []).map((r) => [r.id, r])),
    [snapshot]
  );

  // Privacy-safe view: volunteers NEVER receive private recipient intake notes or labels.
  const dispatchable = useMemo(
    () =>
      (snapshot?.carePlans || [])
        .filter((p) => sumValues(p.allocatedItems) > 0)
        .map((plan) => ({
          id: plan.id,
          recipientId: plan.recipientId,
          urgency: recipientById[plan.recipientId]?.urgency || 'medium',
          fulfilmentStatus: plan.fulfilmentStatus,
          deliveryStatus: plan.deliveryStatus,
          volunteerName: plan.volunteerName || '',
          allocatedItems: plan.allocatedItems || {},
          deliveredItems: plan.deliveredItems || {},
          deliveryNote: plan.deliveryNote || '',
          updatedAt: plan.updatedAt,
        })),
    [snapshot, recipientById]
  );

  const availablePackages = dispatchable.filter((p) => p.deliveryStatus === 'pending');
  const myDeliveries = dispatchable.filter(
    (p) =>
      p.volunteerName &&
      activeVolunteerName &&
      p.volunteerName.toLowerCase() === activeVolunteerName.toLowerCase()
  );

  const handleClaim = async (planId) => {
    if (activeVolunteerName.length < 2) {
      return;
    }
    setClaimingId(planId);
    try {
      await onAssignVolunteer(planId, activeVolunteerName);
    } finally {
      setClaimingId(null);
    }
  };

  const openUpdateModal = (pkg) => {
    setStatusTarget(pkg);
    setNextStatus(pkg.deliveryStatus === 'delivered' ? 'delivered' : 'partially_delivered');
    const seed = {};
    for (const [key] of Object.entries(pkg.allocatedItems || {})) {
      seed[key] = pkg.deliveredItems?.[key] ?? 0;
    }
    setPartialCounts(seed);
    setDeliveryNote(pkg.deliveryNote || '');
    setModalError('');
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!statusTarget) return;
    setModalError('');
    try {
      await onUpdateDeliveryStatus(statusTarget.id, nextStatus, {
        volunteerName: statusTarget.volunteerName || activeVolunteerName,
        note: deliveryNote,
        deliveredItems: nextStatus === 'partially_delivered' ? partialCounts : undefined,
      });
      setStatusTarget(null);
    } catch (err) {
      setModalError(err.message || 'Unable to update delivery status.');
    }
  };

  return (
    <PublicLayout
      activeView="volunteer"
      onNavigate={onNavigate}
      portalTitle="Volunteer Delivery Portal"
      portalSubtitle="Browse ready care packages, volunteer for delivery, and confirm partial or completed hand-offs."
      portalBadge={
        <Badge className="bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]">
          Demo Profile Switcher · Privacy-Filtered
        </Badge>
      }
    >
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Volunteer Identity Picker */}
        <Card padding="p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64706A]">
                Active Volunteer Profile (Demo Switcher)
              </p>
              <p className="text-xs text-[#5A6560]">
                Select a synthetic volunteer profile or enter a display name. Accepting a package sets it to <strong>Assigned</strong> — never Delivered.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!useCustom ? (
                <select
                  aria-label="Select volunteer profile"
                  value={selectedVolunteer}
                  onChange={(e) => setSelectedVolunteer(e.target.value)}
                  className="rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2 text-sm font-medium text-[#1D2421] focus:border-[#2B7A78] focus:outline-none"
                >
                  {DEMO_VOLUNTEERS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Enter display name"
                  className="rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:outline-none"
                />
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setUseCustom((v) => !v)}
              >
                {useCustom ? 'Use Preset Profile' : 'Use Custom Name'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Privacy & Accounting Guardrail */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[#C6D8D1] bg-[#EDF5F3] px-4 py-3 text-xs text-[#1B4942]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#237470]" />
          <p className="leading-relaxed">
            <strong>Recipient privacy protected:</strong> This portal hides private intake notes and labels. Only anonymised IDs and pack contents are displayed. A package counts as delivered only after you explicitly confirm completion.
          </p>
        </div>

        {/* Available Unassigned Packages */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#13332C]">
              Available Packages to Claim ({availablePackages.length})
            </h2>
          </div>

          {availablePackages.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No unassigned packages waiting right now"
              description="Once a coordinator generates care plans from available inventory, ready packages will appear here for volunteers."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {availablePackages.map((pkg) => {
                const total = sumValues(pkg.allocatedItems);
                return (
                  <Card key={pkg.id} className="flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#13332C]">{pkg.id}</span>
                          <span className="font-mono text-xs font-medium text-[#237470]">{pkg.recipientId}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <UrgencyBadge urgency={pkg.urgency} />
                          <FulfilmentBadge status={pkg.fulfilmentStatus} />
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#ECE8DF] bg-[#FAF8F4] p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A] mb-2">
                          Package Contents ({total} allocated)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(pkg.allocatedItems).map(([key, qty]) => (
                            <span
                              key={key}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD5] bg-white px-2 py-0.5 text-xs"
                            >
                              <strong className="text-[#13332C] tabular-nums">{qty}×</strong>
                              {ITEM_BY_KEY[key]?.label || key}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#ECE8DF] flex items-center justify-between gap-2">
                      <DeliveryStatusBadge status={pkg.deliveryStatus} />
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={claimingId === pkg.id || activeVolunteerName.length < 2}
                        onClick={() => handleClaim(pkg.id)}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        {claimingId === pkg.id ? 'Assigning…' : 'Volunteer for Package'}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* My Assigned Deliveries */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#13332C]">
            My Deliveries — {activeVolunteerName || 'Select Profile'} ({myDeliveries.length})
          </h2>

          {myDeliveries.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No deliveries assigned to this profile yet"
              description="Accept a ready package above to track it here and confirm partial or completed hand-off."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {myDeliveries.map((pkg) => {
                const allocTotal = sumValues(pkg.allocatedItems);
                const delivTotal = sumValues(pkg.deliveredItems);
                return (
                  <Card key={pkg.id} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#13332C]">{pkg.id}</span>
                        <span className="font-mono text-xs font-medium text-[#237470]">{pkg.recipientId}</span>
                      </div>
                      <DeliveryStatusBadge status={pkg.deliveryStatus} />
                    </div>

                    <p className="text-xs text-[#5A6560] tabular-nums">
                      {delivTotal} of {allocTotal} allocated item(s) confirmed delivered
                      {allocTotal - delivTotal > 0 ? ` · ${allocTotal - delivTotal} still reserved` : ''}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(pkg.allocatedItems).map(([key, qty]) => {
                        const handedOff = pkg.deliveredItems?.[key] || 0;
                        return (
                          <span
                            key={key}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E4DFD5] bg-[#FAF8F4] px-2 py-0.5 text-xs"
                          >
                            <strong className="tabular-nums text-[#13332C]">
                              {handedOff}/{qty}
                            </strong>
                            {ITEM_BY_KEY[key]?.label || key}
                          </span>
                        );
                      })}
                    </div>

                    {pkg.deliveryNote ? (
                      <p className="text-xs italic text-[#64706A]">Note: “{pkg.deliveryNote}”</p>
                    ) : null}

                    <div className="pt-2 border-t border-[#ECE8DF] flex justify-end">
                      {pkg.deliveryStatus === 'delivered' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18563F]">
                          <CheckCircle2 className="h-4 w-4" />
                          Delivery confirmed
                        </span>
                      ) : (
                        <Button
                          variant="soft"
                          size="sm"
                          onClick={() => openUpdateModal(pkg)}
                        >
                          Update Delivery Status
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Volunteer Delivery Update Modal */}
      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={statusTarget ? `Confirm Delivery — ${statusTarget.id}` : ''}
        subtitle={
          statusTarget
            ? `Anonymised Recipient ${statusTarget.recipientId} · Enter exact delivered quantities or confirm full hand-off.`
            : ''
        }
        maxWidthClass="max-w-lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="volunteer-status-form">
              Save Delivery Update
            </Button>
          </>
        }
      >
        {statusTarget ? (
          <form id="volunteer-status-form" onSubmit={handleSaveStatus} className="space-y-4">
            {modalError ? (
              <div className="flex items-start gap-2 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            ) : null}

            <div>
              <label htmlFor="vol-status" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                Delivery Status
              </label>
              <select
                id="vol-status"
                value={nextStatus}
                onChange={(e) => {
                  setNextStatus(e.target.value);
                  setModalError('');
                }}
                className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-medium text-[#1D2421] focus:border-[#2B7A78] focus:outline-none"
              >
                <option value="assigned">Assigned (not yet delivered)</option>
                <option value="partially_delivered">Partially Delivered (record handed-off items)</option>
                <option value="delivered">Delivered (all allocated items confirmed)</option>
              </select>
            </div>

            {nextStatus === 'partially_delivered' ? (
              <div className="rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#1D2421]">
                  Quantities handed off so far:
                </p>
                <div className="divide-y divide-[#E9E4DA]">
                  {Object.entries(statusTarget.allocatedItems || {}).map(([key, allocQty]) => (
                    <div key={key} className="flex items-center justify-between py-2">
                      <span className="text-sm">
                        {ITEM_BY_KEY[key]?.label || key}{' '}
                        <span className="text-xs text-[#7B8580]">(of {allocQty})</span>
                      </span>
                      <input
                        type="number"
                        min="0"
                        max={allocQty}
                        value={partialCounts[key] ?? 0}
                        onChange={(e) =>
                          setPartialCounts((prev) => ({
                            ...prev,
                            [key]: Math.max(0, Math.min(allocQty, Math.floor(Number(e.target.value) || 0))),
                          }))
                        }
                        className="w-16 rounded-lg border border-[#DCD6CB] bg-white px-2 py-1 text-center text-sm font-semibold tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor="vol-note" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                Delivery Confirmation Note (optional)
              </label>
              <textarea
                id="vol-note"
                rows={2}
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder="Hand-off point or follow-up reminder..."
                className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              />
            </div>
          </form>
        ) : null}
      </Modal>
    </PublicLayout>
  );
}
