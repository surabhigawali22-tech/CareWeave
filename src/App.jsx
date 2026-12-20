import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell.jsx';
import { Toast } from './components/ui/Toast.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { RecipientPortalPage } from './pages/RecipientPortalPage.jsx';
import { DonorPortalPage } from './pages/DonorPortalPage.jsx';
import { VolunteerPortalPage } from './pages/VolunteerPortalPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { RecipientsPage, AddRecipientModal } from './pages/RecipientsPage.jsx';
import { InventoryPage } from './pages/InventoryPage.jsx';
import { DonationsPage } from './pages/DonationsPage.jsx';
import { CarePlansPage } from './pages/CarePlansPage.jsx';
import { DeliveriesPage } from './pages/DeliveriesPage.jsx';
import { ImpactPage } from './pages/ImpactPage.jsx';
import * as careweaveService from './services/careweave.js';
import { buildHashPath, parseHashRoute } from './utils/router.js';

export default function App() {
  const [route, setRoute] = useState(() => parseHashRoute(window.location.hash));
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [addRecipientOpen, setAddRecipientOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Keep state synchronized with browser hash navigation, refresh, and back/forward buttons.
  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((view, section = 'dashboard') => {
    const nextHash = buildHashPath(view, section);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(parseHashRoute(nextHash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const refreshSnapshot = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await careweaveService.getSnapshot();
      setSnapshot(data);
    } catch (err) {
      const msg = err?.message || 'Failed to load CareWeave state from AWS backend.';
      setLoadError(msg);
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshSnapshot();
  }, [refreshSnapshot]);

  // Coordinator + shared handlers (all backed by remote Lambda + DynamoDB service layer)
  const handleAddRecipient = async (payload) => {
    const { snapshot: next, recipient } = await careweaveService.addRecipient(payload);
    setSnapshot(next);
    showToast('success', `Registered recipient ${recipient.id}.`);
    return recipient;
  };

  const handleDeleteRecipient = async (recipientId) => {
    try {
      const next = await careweaveService.deleteRecipient(recipientId);
      setSnapshot(next);
      showToast('info', `Removed ${recipientId} and released any unassigned reservations.`);
    } catch (err) {
      showToast('error', err.message || 'Unable to remove recipient.');
    }
  };

  const handleAddStock = async (itemKey, amount, note) => {
    const next = await careweaveService.addStock(itemKey, amount, note);
    setSnapshot(next);
    showToast('success', `Added +${amount} units to inventory.`);
  };

  const handleSetStockTotal = async (itemKey, newTotal, note) => {
    const next = await careweaveService.setStockTotal(itemKey, newTotal, note);
    setSnapshot(next);
    showToast('success', `Inventory total updated to ${newTotal}.`);
  };

  const handleSetWeatherScenario = async (scenarioId) => {
    try {
      const next = await careweaveService.setWeatherScenario(scenarioId);
      setSnapshot(next);
      showToast(
        'success',
        `Updated active simulated weather scenario to ${next.weatherScenarioMeta.label} (${next.weatherScenarioMeta.temperatureLabel}).`
      );
    } catch (err) {
      showToast('error', err.message || 'Unable to update weather scenario.');
    }
  };

  const handleRunAllocation = async (mode = 'incremental', weatherScenario) => {
    try {
      const { snapshot: next, summary } = await careweaveService.generateCarePlans({
        mode,
        weatherScenario,
      });
      setSnapshot(next);
      navigate('coordinator', 'care-plans');
      showToast(
        'success',
        `Allocation complete (${summary.weatherScenarioLabel}): ${summary.newlyAllocatedUnits} unit(s) reserved (${summary.completeCount} complete, ${summary.partialCount} partial, ${summary.unfulfilledCount} unfulfilled).`
      );
    } catch (err) {
      showToast('error', err.message || 'Unable to run allocation engine.');
    }
  };

  const handleReleasePlan = async (planId) => {
    try {
      const next = await careweaveService.releaseCarePlan(planId);
      setSnapshot(next);
      showToast('info', `Released ${planId} and returned reserved units to available stock.`);
    } catch (err) {
      showToast('error', err.message || 'Unable to release care plan.');
    }
  };

  const handleAssignVolunteer = async (planId, volunteerName) => {
    try {
      const next = await careweaveService.assignVolunteer(planId, volunteerName);
      setSnapshot(next);
      showToast('success', `Assigned ${volunteerName} to ${planId}.`);
    } catch (err) {
      showToast('error', err.message || 'Unable to assign volunteer.');
      throw err;
    }
  };

  const handleUpdateDeliveryStatus = async (planId, status, details) => {
    const next = await careweaveService.updateDeliveryStatus(planId, status, details);
    setSnapshot(next);
    const labels = {
      pending: 'Pending',
      assigned: 'Assigned',
      partially_delivered: 'Partially Delivered',
      delivered: 'Delivered',
    };
    showToast('success', `Updated ${planId} status to ${labels[status] || status}.`);
  };

  const handleSubmitPledge = async (payload) => {
    const { snapshot: next, pledge } = await careweaveService.submitDonationPledge(payload);
    setSnapshot(next);
    showToast(
      'success',
      `Pledge ${pledge.id} submitted (${pledge.totalUnits} unit(s)) — pending coordinator verification.`
    );
    return pledge;
  };

  const handleReviewPledge = async (pledgeId, decision, note) => {
    const next = await careweaveService.reviewDonationPledge(pledgeId, decision, note);
    setSnapshot(next);
    showToast(
      decision === 'approved' ? 'success' : 'info',
      decision === 'approved'
        ? `Approved ${pledgeId} and added verified items to available inventory.`
        : `Marked pledge ${pledgeId} as rejected.`
    );
  };

  const handleResetDemo = async () => {
    const confirmed = window.confirm(
      'Reset all CareWeave data in AWS DynamoDB back to the 3 synthetic demo recipients and initial inventory?'
    );
    if (!confirmed) return;
    try {
      const next = await careweaveService.resetDemoData();
      setSnapshot(next);
      navigate('coordinator', 'dashboard');
      showToast('info', 'Reset AWS state to synthetic demo dataset.');
    } catch (err) {
      showToast('error', err.message || 'Unable to reset demo data.');
    }
  };

  // Show loading screen when entering portals that require live snapshot
  if (loading && !snapshot && route.view !== 'landing') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4EE] text-[#13332C]">
        <div className="text-center space-y-2.5">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#13332C] border-t-transparent" />
          <p className="text-sm font-medium">Connecting to CareWeave AWS backend…</p>
        </div>
      </div>
    );
  }

  // Surface clear retry state if remote fetch failed before snapshot loaded
  if (!snapshot && loadError && route.view !== 'landing') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4EE] p-6">
        <div className="max-w-md rounded-2xl border border-[#F0C4BC] bg-white p-6 text-center shadow-sm space-y-3">
          <h1 className="font-display text-lg font-bold text-[#922F20]">Unable to reach backend</h1>
          <p className="text-sm text-[#5A6560]">{loadError}</p>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={refreshSnapshot}
              className="rounded-xl bg-[#13332C] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A3C34]"
            >
              Retry Connection
            </button>
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="rounded-xl border border-[#DBD6CB] px-4 py-2 text-sm font-medium text-[#1D2421] hover:bg-[#F3F0EA]"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  let viewContent = null;

  if (route.view === 'landing') {
    viewContent = <LandingPage snapshot={snapshot} onNavigate={navigate} />;
  } else if (route.view === 'recipient') {
    viewContent = (
      <RecipientPortalPage
        onNavigate={navigate}
        onSubmitRequest={handleAddRecipient}
        onLookupRequest={careweaveService.getRecipientStatusById}
      />
    );
  } else if (route.view === 'donor') {
    viewContent = (
      <DonorPortalPage
        snapshot={snapshot}
        onNavigate={navigate}
        onSubmitPledge={handleSubmitPledge}
        onLookupPledge={careweaveService.getPledgeStatusById}
      />
    );
  } else if (route.view === 'volunteer') {
    viewContent = (
      <VolunteerPortalPage
        snapshot={snapshot}
        onNavigate={navigate}
        onAssignVolunteer={handleAssignVolunteer}
        onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
      />
    );
  } else {
    const activeSection = route.section || 'dashboard';
    viewContent = (
      <AppShell
        activePage={activeSection}
        onNavigate={(section) => navigate('coordinator', section)}
        onGoHome={() => navigate('landing')}
        metrics={snapshot.metrics}
        onResetDemo={handleResetDemo}
      >
        {activeSection === 'dashboard' ? (
          <DashboardPage
            snapshot={snapshot}
            onNavigate={(section) => navigate('coordinator', section)}
            onRunAllocation={handleRunAllocation}
            onOpenAddRecipient={() => setAddRecipientOpen(true)}
            onSetWeatherScenario={handleSetWeatherScenario}
          />
        ) : null}

        {activeSection === 'recipients' ? (
          <RecipientsPage
            snapshot={snapshot}
            onOpenAddRecipient={() => setAddRecipientOpen(true)}
            onDeleteRecipient={handleDeleteRecipient}
            onRunAllocation={handleRunAllocation}
            onNavigate={(section) => navigate('coordinator', section)}
          />
        ) : null}

        {activeSection === 'inventory' ? (
          <InventoryPage
            snapshot={snapshot}
            onAddStock={handleAddStock}
            onSetStockTotal={handleSetStockTotal}
          />
        ) : null}

        {activeSection === 'donations' ? (
          <DonationsPage
            snapshot={snapshot}
            onReviewPledge={handleReviewPledge}
            onNavigate={(section) => navigate('coordinator', section)}
          />
        ) : null}

        {activeSection === 'care-plans' ? (
          <CarePlansPage
            snapshot={snapshot}
            onRunAllocation={handleRunAllocation}
            onReleasePlan={handleReleasePlan}
            onNavigate={(section) => navigate('coordinator', section)}
          />
        ) : null}

        {activeSection === 'deliveries' ? (
          <DeliveriesPage
            snapshot={snapshot}
            onAssignVolunteer={handleAssignVolunteer}
            onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
            onNavigate={(section) => navigate('coordinator', section)}
          />
        ) : null}

        {activeSection === 'impact' ? (
          <ImpactPage
            snapshot={snapshot}
            onNavigate={(section) => navigate('coordinator', section)}
          />
        ) : null}

        <AddRecipientModal
          open={addRecipientOpen}
          onClose={() => setAddRecipientOpen(false)}
          onSubmit={handleAddRecipient}
        />
      </AppShell>
    );
  }

  return (
    <>
      {viewContent}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
