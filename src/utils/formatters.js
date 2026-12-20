export function formatWaitingTime(isoDate, referenceNow = Date.now()) {
  if (!isoDate) return '—';
  const ms = Math.max(0, referenceNow - new Date(isoDate).getTime());
  const hours = Math.floor(ms / (1000 * 60 * 60));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h waiting`;
  const days = Math.floor(hours / 24);
  return `${days}d waiting`;
}

export function formatRelativeTime(isoDate, referenceNow = Date.now()) {
  if (!isoDate) return '—';
  const ms = Math.max(0, referenceNow - new Date(isoDate).getTime());
  const minutes = Math.floor(ms / (1000 * 60));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function sumValues(record = {}) {
  return Object.values(record).reduce((acc, v) => acc + (Number(v) || 0), 0);
}

export function pluralize(count, singular, plural) {
  return count === 1 ? singular : plural || `${singular}s`;
}
