export function ProgressBar({ value = 0, max = 100, colorClass = 'bg-[#1A3C34]', heightClass = 'h-2' }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={`w-full overflow-hidden rounded-full bg-[#ECE8DF] ${heightClass}`}>
      <div
        className={`${heightClass} rounded-full transition-all duration-300 ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/**
 * Proportional stacked stock bar showing Delivered (forest green),
 * Reserved (teal), and Available (soft sage) relative to total stock.
 */
export function StockSplitBar({ available = 0, reserved = 0, delivered = 0, heightClass = 'h-2.5' }) {
  const total = available + reserved + delivered;
  const delivPct = total > 0 ? (delivered / total) * 100 : 0;
  const resPct = total > 0 ? (reserved / total) * 100 : 0;
  const availPct = total > 0 ? (available / total) * 100 : 0;

  return (
    <div
      className={`flex w-full overflow-hidden rounded-full bg-[#ECE8DF] ${heightClass}`}
      role="img"
      aria-label={`Delivered ${delivered}, Reserved ${reserved}, Available ${available}`}
    >
      {delivPct > 0 ? (
        <div
          className="h-full bg-[#1A3C34] transition-all duration-300"
          style={{ width: `${delivPct}%` }}
          title={`Delivered: ${delivered}`}
        />
      ) : null}
      {resPct > 0 ? (
        <div
          className="h-full bg-[#2B7A78] transition-all duration-300"
          style={{ width: `${resPct}%` }}
          title={`Reserved: ${reserved}`}
        />
      ) : null}
      {availPct > 0 ? (
        <div
          className="h-full bg-[#A8CFC9] transition-all duration-300"
          style={{ width: `${availPct}%` }}
          title={`Available: ${available}`}
        />
      ) : null}
    </div>
  );
}
