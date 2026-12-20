import {
  CATEGORY_BY_ID,
  DELIVERY_STATUS_META,
  FULFILMENT_STATUS_META,
  PLEDGE_STATUS_META,
  RECIPIENT_STATUS_META,
  URGENCY_LEVELS,
} from '../../data/catalog.js';
import { RISK_BANDS, getWeatherScenarioMeta } from '../../utils/weatherRisk.js';

export function Badge({ children, className = '', dotClass = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
    >
      {dotClass ? <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} /> : null}
      {children}
    </span>
  );
}

export function UrgencyBadge({ urgency }) {
  const meta = URGENCY_LEVELS[urgency] || URGENCY_LEVELS.low;
  return (
    <Badge className={meta.badgeClass} dotClass={meta.dotClass}>
      {meta.label}
    </Badge>
  );
}

export function FulfilmentBadge({ status }) {
  const meta = FULFILMENT_STATUS_META[status] || FULFILMENT_STATUS_META.unfulfilled;
  return <Badge className={meta.badgeClass}>{meta.label}</Badge>;
}

export function DeliveryStatusBadge({ status }) {
  const meta = DELIVERY_STATUS_META[status] || DELIVERY_STATUS_META.pending;
  return <Badge className={meta.badgeClass}>{meta.label}</Badge>;
}

export function RecipientStatusBadge({ status }) {
  const meta = RECIPIENT_STATUS_META[status] || RECIPIENT_STATUS_META.pending;
  return <Badge className={meta.badgeClass}>{meta.label}</Badge>;
}

export function CategoryBadge({ categoryId }) {
  const cat = CATEGORY_BY_ID[categoryId];
  if (!cat) return null;
  const styles = {
    warmth: 'bg-[#E8F0ED] text-[#1A3C34] border-[#C6D8D1]',
    hygiene: 'bg-[#E6F2F2] text-[#21615F] border-[#C4DFDF]',
    first_aid: 'bg-[#F4ECE6] text-[#784E30] border-[#E2CEBE]',
  };
  return <Badge className={styles[categoryId] || styles.warmth}>{cat.label}</Badge>;
}

export function RiskBadge({ band, score }) {
  const meta = RISK_BANDS[band] || RISK_BANDS.moderate;
  return (
    <Badge className={meta.badgeClass} dotClass={meta.dotClass}>
      {score !== undefined ? `${score}/80 · ` : ''}
      {meta.label}
    </Badge>
  );
}

export function WeatherBadge({ scenarioId }) {
  const meta = getWeatherScenarioMeta(scenarioId);
  return (
    <Badge className={meta.badgeClass}>
      Simulated · {meta.label} ({meta.temperatureLabel})
    </Badge>
  );
}

export function PledgeStatusBadge({ status }) {
  const meta = PLEDGE_STATUS_META[status] || PLEDGE_STATUS_META.pending;
  return <Badge className={meta.badgeClass}>{meta.label}</Badge>;
}
