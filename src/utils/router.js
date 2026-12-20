/**
 * Lightweight hash-based router for CareWeave 2.0.
 * Zero extra dependencies, works reliably with browser refresh, back/forward, and static hosting.
 *
 * Routes:
 *   #/                          -> landing
 *   #/request                   -> recipient portal
 *   #/donate                    -> donor portal
 *   #/volunteer                 -> volunteer portal
 *   #/coordinator               -> coordinator dashboard
 *   #/coordinator/<section>     -> dashboard | recipients | inventory | care-plans | deliveries | impact | donations
 */

export const COORDINATOR_SECTIONS = [
  'dashboard',
  'recipients',
  'inventory',
  'care-plans',
  'deliveries',
  'donations',
  'impact',
];

export function parseHashRoute(hashString = '') {
  const clean = String(hashString || '')
    .replace(/^#/, '')
    .split('?')[0]
    .replace(/\/+$/, '');

  if (!clean || clean === '/') {
    return { view: 'landing', section: null };
  }
  if (clean === '/request') {
    return { view: 'recipient', section: null };
  }
  if (clean === '/donate') {
    return { view: 'donor', section: null };
  }
  if (clean === '/volunteer') {
    return { view: 'volunteer', section: null };
  }
  if (clean === '/coordinator') {
    return { view: 'coordinator', section: 'dashboard' };
  }
  if (clean.startsWith('/coordinator/')) {
    const sub = clean.replace('/coordinator/', '');
    const section = COORDINATOR_SECTIONS.includes(sub) ? sub : 'dashboard';
    return { view: 'coordinator', section };
  }
  return { view: 'landing', section: null };
}

export function buildHashPath(view, section = 'dashboard') {
  if (view === 'recipient') return '#/request';
  if (view === 'donor') return '#/donate';
  if (view === 'volunteer') return '#/volunteer';
  if (view === 'coordinator') {
    const valid = COORDINATOR_SECTIONS.includes(section) ? section : 'dashboard';
    return valid === 'dashboard' ? '#/coordinator' : `#/coordinator/${valid}`;
  }
  return '#/';
}
