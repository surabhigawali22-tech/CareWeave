import { useState } from 'react';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Button } from '../ui/Button.jsx';

export function CareWeaveMark({ dark = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          dark
            ? 'bg-[#2B7A78]/30 ring-1 ring-white/15 text-[#CFE8E5]'
            : 'bg-[#1A3C34] text-[#CFE8E5]'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 9c3.5-3.5 8.5-3.5 12 0" />
          <path d="M8 15c3.5 3.5 8.5 3.5 12 0" />
          <path d="M9 4c-3.5 3.5-3.5 8.5 0 12" />
          <path d="M15 8c3.5 3.5 3.5 8.5 0 12" />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <span
          className={`block font-display text-base font-bold tracking-tight ${
            dark ? 'text-white' : 'text-[#13332C]'
          }`}
        >
          CareWeave
        </span>
        <span
          className={`block text-[11px] font-medium ${
            dark ? 'text-[#A9C4BD]' : 'text-[#5A6560]'
          }`}
        >
          Winter-Care Platform
        </span>
      </div>
    </div>
  );
}

const PUBLIC_LINKS = [
  { id: 'landing', label: 'Home', view: 'landing' },
  { id: 'how', label: 'How It Works', view: 'landing', scrollTo: 'how-it-works' },
  { id: 'recipient', label: 'Request Assistance', view: 'recipient' },
  { id: 'donor', label: 'Donate', view: 'donor' },
  { id: 'volunteer', label: 'Volunteer', view: 'volunteer' },
];

export function PublicLayout({
  activeView,
  onNavigate,
  portalTitle = null,
  portalSubtitle = null,
  portalBadge = null,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (link) => {
    setMobileMenuOpen(false);
    if (link.scrollTo) {
      if (activeView !== 'landing') {
        onNavigate('landing');
        window.setTimeout(() => {
          document.getElementById(link.scrollTo)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(link.scrollTo)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    onNavigate(link.view);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE] text-[#1D2421]">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E3DDD2] bg-[#F6F4EE]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2B7A78] rounded-xl"
          >
            <CareWeaveMark />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {PUBLIC_LINKS.map((link) => {
              const isActive = !link.scrollTo && activeView === link.view;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNav(link)}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#E5F0EC] text-[#13332C]'
                      : 'text-[#4A5550] hover:bg-[#ECE8DF] hover:text-[#1D2421]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate('coordinator', 'dashboard')}
            >
              Coordinator
            </Button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden rounded-xl border border-[#DAD4C8] bg-white p-2 text-[#1D2421]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div className="border-t border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3 md:hidden space-y-1">
            {PUBLIC_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link)}
                className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                  !link.scrollTo && activeView === link.view
                    ? 'bg-[#E5F0EC] text-[#13332C]'
                    : 'text-[#4A5550] hover:bg-[#ECE8DF]'
                }`}
              >
                {link.label}
              </button>
            ))}
            <div className="pt-2">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('coordinator', 'dashboard');
                }}
              >
                Enter Coordinator Demo
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      {/* Optional Portal Subheader */}
      {portalTitle ? (
        <div className="border-b border-[#E3DDD2] bg-white/80">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#2B7A78] hover:text-[#1A3C34]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to CareWeave home
            </button>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#13332C]">
                  {portalTitle}
                </h1>
                {portalSubtitle ? (
                  <p className="mt-1.5 max-w-2xl text-sm text-[#5A6560]">{portalSubtitle}</p>
                ) : null}
              </div>
              {portalBadge ? <div className="shrink-0">{portalBadge}</div> : null}
            </div>
          </div>
        </div>
      ) : null}

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E3DDD2] bg-[#FAF8F4]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-[#64706A] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-semibold text-[#13332C]">
              CareWeave · Weather-Aware Winter Response Platform
            </p>
            <p>
              Prototype demonstration using synthetic data persisted in AWS DynamoDB. Role switching is for demo navigation only — not production authentication.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('recipient')} className="hover:text-[#13332C]">
              Request Assistance
            </button>
            <button type="button" onClick={() => onNavigate('donor')} className="hover:text-[#13332C]">
              Donate
            </button>
            <button type="button" onClick={() => onNavigate('volunteer')} className="hover:text-[#13332C]">
              Volunteer
            </button>
            <button type="button" onClick={() => onNavigate('coordinator', 'dashboard')} className="hover:text-[#13332C]">
              Coordinator
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
