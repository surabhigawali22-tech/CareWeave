import { useMemo, useState } from 'react';
import {
  ArrowRight,
  HeartHandshake,
  HandHeart,
  Truck,
  ShieldCheck,
  ThermometerSnowflake,
  ClipboardCheck,
  Layers,
  AlertTriangle,
  PackageCheck,
  Sparkles,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { RiskBadge, WeatherBadge } from '../components/ui/Badge.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import {
  WEATHER_SCENARIOS,
  WEATHER_SCENARIO_ORDER,
  computeRecipientRisk,
} from '../utils/weatherRisk.js';
import heroWinterLandscape from '../assets/hero-winter-landscape.jpg';

const DEMO_FORMULA_SAMPLE = {
  id: 'SAMPLE',
  urgency: 'high',
  registeredAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  needs: { jacket: 1, blanket: 1, socks: 2 },
};

function WinterHeroBackdrop() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Editorial fine-art winter landscape photograph */}
      <img
        src={heroWinterLandscape}
        alt=""
        decoding="async"
        fetchPriority="high"
        className="h-full w-full object-cover object-[72%_60%] sm:object-[64%_58%] lg:object-[58%_56%] opacity-95 scale-[1.01]"
      />

      {/* Directional warm-cream fog veil preserving crisp readability on the left */}
      <div className="cw-hero-fog-left absolute inset-0" />

      {/* Soft mist dissolving into header and gently opening the winter hills */}
      <div className="cw-hero-fog-top absolute inset-0" />

      {/* Subtle warm dawn / icy-aqua depth blooms */}
      <div className="cw-frost-grain absolute inset-0" />

      {/* Whisper-subtle atmospheric snowfall specks (disabled under prefers-reduced-motion) */}
      <div className="cw-frost-texture cw-frost-drift absolute inset-0 opacity-45" />

      {/* Seamless snow-mist dissolve into The Challenge section below */}
      <div className="cw-hero-fog-bottom absolute inset-x-0 bottom-0 h-32 sm:h-40 lg:h-44" />
    </div>
  );
}

export function LandingPage({ snapshot, onNavigate }) {
  const [previewScenario, setPreviewScenario] = useState('cold_wave');

  const sampleRisk = useMemo(
    () =>
      computeRecipientRisk(DEMO_FORMULA_SAMPLE, previewScenario, {
        warmthMode: 'undelivered',
      }),
    [previewScenario]
  );

  const metrics = snapshot?.metrics;
  const ledger = snapshot?.ledger;
  const activeScenario = snapshot?.weatherScenario || 'normal';
  const gapCount = snapshot?.donationRecommendations?.totalUnmetUnits ?? 0;

  return (
    <PublicLayout activeView="landing" onNavigate={onNavigate}>
      {/* Hero Section */}
      <section className="cw-winter-hero relative overflow-hidden">
        <WinterHeroBackdrop />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#B8D6D3]/90 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[#134E4A] shadow-[0_1px_8px_rgba(19,51,44,0.04)] backdrop-blur-sm">
                <ThermometerSnowflake className="h-3.5 w-3.5 text-[#237470]" />
                Weather-Aware Winter Relief Coordination
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-[#12332C] sm:text-5xl lg:text-[54px]">
                When temperatures fall, no one should be left without warmth.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[#465550] sm:text-lg">
                Connecting people who need winter assistance with donors, volunteers and community coordinators through intelligent, weather-aware care coordination.
              </p>

              {/* Primary Portal Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => onNavigate('recipient')}
                >
                  Request Assistance
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => onNavigate('donor')}
                  className="bg-white/88 backdrop-blur-sm"
                >
                  Donate Supplies
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => onNavigate('volunteer')}
                  className="bg-white/88 backdrop-blur-sm"
                >
                  Volunteer
                </Button>
                <Button
                  variant="soft"
                  size="lg"
                  onClick={() => onNavigate('coordinator', 'dashboard')}
                  className="bg-[#E1EEEB]/90 backdrop-blur-sm"
                >
                  Enter Coordinator Demo
                </Button>
              </div>

              <p className="flex items-center gap-2 text-xs text-[#5B6862]">
                <FlaskConical className="h-3.5 w-3.5 text-[#2B7A78]" />
                Synthetic demonstration prototype connected to AWS Lambda &amp; DynamoDB. Role switcher is for demo access only.
              </p>
            </div>

            {/* Live Community Status Card */}
            <div className="lg:col-span-5">
              <Card
                padding="p-6"
                className="border-white/85 bg-white/90 backdrop-blur-lg shadow-[0_24px_60px_rgba(18,51,44,0.12)] ring-1 ring-[#13332C]/8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#ECE8DF]">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                      Community Snapshot
                    </p>
                    <p className="text-sm font-semibold text-[#13332C]">
                      Live Synthetic Demo State
                    </p>
                  </div>
                  <WeatherBadge scenarioId={activeScenario} />
                </div>

                {snapshot ? (
                  <div className="mt-5 grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl border border-[#EAE6DC] bg-[#FAF8F4] p-3.5">
                      <p className="text-[11px] font-medium text-[#64706A]">Active Requests</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#13332C] tabular-nums">
                        {metrics.totalRecipients}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5A6560]">
                        {metrics.pendingRequestsCount} open
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#EAE6DC] bg-[#FAF8F4] p-3.5">
                      <p className="text-[11px] font-medium text-[#64706A]">Completed Deliveries</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#18563F] tabular-nums">
                        {metrics.completedDeliveriesCount}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5A6560]">
                        {metrics.assignedDeliveriesCount} assigned
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#EAE6DC] bg-[#FAF8F4] p-3.5">
                      <p className="text-[11px] font-medium text-[#64706A]">Items Allocated</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#237470] tabular-nums">
                        {metrics.totalAllocatedUnits}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5A6560]">
                        {ledger.totals.delivered} delivered
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#EAE6DC] bg-[#FAF8F4] p-3.5">
                      <p className="text-[11px] font-medium text-[#64706A]">Unmet Item Demand</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#9A5B09] tabular-nums">
                        {gapCount}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5A6560]">
                        {metrics.pendingPledgesCount} pledge(s) pending
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center text-sm text-[#64706A]">
                    Loading live demonstration snapshot…
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between gap-2 rounded-xl bg-[#EDF5F3] px-4 py-3 text-xs text-[#1B4942]">
                  <span className="font-medium">
                    Want to explore the full relief operation?
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('coordinator', 'dashboard')}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#13332C] underline underline-offset-4 hover:text-[#237470]"
                  >
                    Open Dashboard
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* The Problem */}
      <section className="cw-winter-section-cream relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#237470]">
              The Challenge
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#12332C]">
              Winter relief fails when spreadsheets can’t keep up with falling temperatures.
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#5A6560]">
              Community mutual-aid teams often juggle urgent requests, limited donations, and volunteer hand-offs across disconnected messages. That causes delays precisely when cold snaps turn routine shortages into emergencies.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <Card className="border-[#DCE4E1] bg-white/90 backdrop-blur-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FCECE9] text-[#A23525]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#1D2421]">Static priority lists</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">
                First-come, first-served queues treat a missing coat during a 0°C freeze the same as routine replenishment at 12°C.
              </p>
            </Card>

            <Card className="border-[#DCE4E1] bg-white/90 backdrop-blur-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF5E4] text-[#925808]">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#1D2421]">Phantom inventory &amp; double counting</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">
                Without strict separation between available, reserved, and delivered stock, teams accidentally promise the same blanket twice.
              </p>
            </Card>

            <Card className="border-[#DCE4E1] bg-white/90 backdrop-blur-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5F2F0] text-[#237470]">
                <PackageCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#1D2421]">Unverified deliveries</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">
                Marking a package “assigned” is not the same as warming someone in need. Partial and pending hand-offs need clear tracking.
              </p>
            </Card>
          </div>
        </div>
        <div className="cw-icy-divider mx-auto max-w-6xl" />
      </section>

      {/* How CareWeave Works */}
      <section id="how-it-works" className="cw-winter-section-frost relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#237470]">
              How CareWeave Works
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#12332C]">
              One connected loop from winter need to verified hand-off.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Request Assistance',
                body: 'People or outreach workers submit anonymised warmth, hygiene, and first-aid requests with clear urgency levels.',
                icon: HeartHandshake,
              },
              {
                step: '02',
                title: 'Assess Weather Risk',
                body: 'Our deterministic engine combines simulated weather severity, urgency, unmet warmth needs, and wait time.',
                icon: ThermometerSnowflake,
              },
              {
                step: '03',
                title: 'Pledge & Allocate',
                body: 'Donors pledge exact gap items; coordinators verify them into stock and run explainable, conflict-free allocations.',
                icon: ClipboardCheck,
              },
              {
                step: '04',
                title: 'Confirm Delivery',
                body: 'Volunteers claim ready kits and log partial or full deliveries while keeping recipient intake notes private.',
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#DCE6E3] bg-white/90 p-5 flex flex-col shadow-[0_2px_12px_rgba(19,51,44,0.03)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#237470]">
                      STEP {item.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF6F5] border border-[#D4E6E3] text-[#13332C]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#1D2421]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
        <div className="cw-icy-divider mx-auto max-w-6xl" />
      </section>

      {/* Winter Response Intelligence Engine Interactive Preview */}
      <section className="cw-winter-section-mist relative overflow-hidden">
        <div className="cw-frost-texture pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#237470]">
              <Sparkles className="h-3.5 w-3.5" />
              Core Intelligence
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#12332C]">
              Combined Winter Response Intelligence Engine
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#5A6560]">
              Unlike black-box rankings, every CareWeave priority score is transparent, deterministic, and capped at 80 points. Coordinators preview how simulated cold snaps reshape risk before running a single allocation.
            </p>

            <div className="space-y-2.5 pt-2">
              {WEATHER_SCENARIO_ORDER.map((id) => {
                const s = WEATHER_SCENARIOS[id];
                const active = previewScenario === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPreviewScenario(id)}
                    className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                      active
                        ? 'border-[#1A3C34] bg-[#1A3C34] text-white shadow-sm'
                        : 'border-[#E0DAD0] bg-white text-[#1D2421] hover:border-[#B9C8C3]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{s.label}</span>
                      <span
                        className={`font-mono text-xs font-semibold ${
                          active ? 'text-[#A9DCD5]' : 'text-[#237470]'
                        }`}
                      >
                        {s.temperatureLabel} · +{s.severityPoints} pts
                      </span>
                    </div>
                    <p className={`mt-1 text-xs ${active ? 'text-[#CFE3DD]' : 'text-[#5A6560]'}`}>
                      {s.shortDescription}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card padding="p-6" className="border-[#CFE0DD] bg-white/95 backdrop-blur-sm shadow-[0_10px_32px_rgba(19,51,44,0.05)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8DF] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                    Illustrative Formula Walkthrough
                  </p>
                  <p className="text-sm font-semibold text-[#13332C]">
                    High-urgency request · 4 days waiting · unmet coat, blanket &amp; socks
                  </p>
                </div>
                <RiskBadge band={sampleRisk.band} score={sampleRisk.score} />
              </div>

              <div className="mt-5 space-y-4">
                {sampleRisk.factors.map((factor) => (
                  <div key={factor.key}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#1D2421]">
                        {factor.label}{' '}
                        <span className="font-normal text-[#64706A]">({factor.detail})</span>
                      </span>
                      <span className="font-mono font-semibold text-[#13332C] tabular-nums">
                        +{factor.points} / {factor.maxPoints}
                      </span>
                    </div>
                    <ProgressBar
                      value={factor.points}
                      max={factor.maxPoints}
                      colorClass={sampleRisk.bandMeta.barClass}
                    />
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-[#DCE5E1] bg-[#F4F8F6] px-4 py-3 text-xs leading-relaxed text-[#263832]">
                {sampleRisk.explanation}
              </div>

              <p className="mt-3 text-[11px] text-[#7B8580]">
                Prototype operational heuristics (60–80 Very High · 45–59 High · 30–44 Moderate · &lt;30 Lower). Not a live weather forecast or clinically validated risk assessment.
              </p>
            </Card>
          </div>
        </div>
        </div>
        <div className="cw-icy-divider mx-auto max-w-6xl" />
      </section>

      {/* Four Community Portals */}
      <section className="cw-winter-section-portals relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#237470]">
                Community Participation
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#12332C]">
                Choose how you’d like to step in.
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5E1] bg-[#FAF8F4] px-3 py-1 text-[11px] font-medium text-[#5A6560]">
              Demo Role Selector (No Authentication)
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Recipient Portal',
                cta: 'Request Assistance',
                desc: 'Submit an anonymised winter-care request and track your own status — without exposing other recipients.',
                icon: HeartHandshake,
                action: () => onNavigate('recipient'),
                accent: 'bg-[#E5F0EC] text-[#13332C]',
              },
              {
                title: 'Donor Portal',
                cta: 'Donate Supplies',
                desc: 'View real-time gap items, submit a donation pledge, and track coordinator verification before stocking.',
                icon: HandHeart,
                action: () => onNavigate('donor'),
                accent: 'bg-[#E6F2F2] text-[#237470]',
              },
              {
                title: 'Volunteer Portal',
                cta: 'Volunteer',
                desc: 'Accept ready care packages, view item lists (never private intake notes), and confirm partial or full delivery.',
                icon: Truck,
                action: () => onNavigate('volunteer'),
                accent: 'bg-[#FEF5E4] text-[#925808]',
              },
              {
                title: 'Coordinator Portal',
                cta: 'Enter Coordinator Demo',
                desc: 'Manage weather scenarios, risk scoring, donation approvals, care-plan allocation, and impact reporting.',
                icon: ShieldCheck,
                action: () => onNavigate('coordinator', 'dashboard'),
                accent: 'bg-[#13332C] text-white',
              },
            ].map((portal) => {
              const Icon = portal.icon;
              return (
                <Card key={portal.title} className="flex flex-col justify-between border-[#DCE5E2] bg-white/95 hover:border-[#A8C4BE] hover:shadow-[0_8px_24px_rgba(19,51,44,0.06)] transition-all">
                  <div>
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${portal.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#1D2421]">{portal.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">{portal.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={portal.action}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#13332C] hover:text-[#237470]"
                  >
                    {portal.cta}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Aggregate Impact Banner */}
      {snapshot ? (
        <section className="cw-winter-impact relative overflow-hidden text-white">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <img
              src={heroWinterLandscape}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[70%_76%] opacity-[0.14] mix-blend-luminosity"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(18,49,42,0.92) 0%, rgba(19,51,44,0.78) 55%, rgba(17,45,39,0.9) 100%)',
              }}
            />
          </div>
          <div className="cw-frost-texture pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-white/10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8CCBC3]">
                  Aggregate Platform Impact
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold">
                  Derived directly from live demonstration state.
                </h2>
              </div>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-[#D5E9E5]">
                Synthetic Demonstration Data
              </span>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
              <div>
                <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums">
                  {metrics.totalRecipients}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#B8D2CB]">
                  Registered Winter Requests
                </p>
              </div>
              <div>
                <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums">
                  {metrics.totalAllocatedUnits}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#B8D2CB]">
                  Essential Items Allocated
                </p>
              </div>
              <div>
                <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums">
                  {metrics.completedDeliveriesCount}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#B8D2CB]">
                  Confirmed Completed Deliveries
                </p>
              </div>
              <div>
                <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums">
                  {ledger.totals.totalReceived}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#B8D2CB]">
                  Total Verified Donated Units
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </PublicLayout>
  );
}
