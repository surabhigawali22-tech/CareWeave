export function Card({ children, className = '', padding = 'p-5 sm:p-6' }) {
  return (
    <div
      className={`rounded-2xl border border-[#E4DFD5] bg-white shadow-[0_1px_2px_rgba(26,60,52,0.03)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-[#1D2421]">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-sm text-[#5A6560]">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'forest',
  onClick,
}) {
  const tones = {
    forest: 'bg-[#E8F0ED] text-[#1A3C34]',
    teal: 'bg-[#E6F2F2] text-[#2B7A78]',
    amber: 'bg-[#FEF5E4] text-[#9A6008]',
    crimson: 'bg-[#FCECE9] text-[#A23525]',
    slate: 'bg-[#EFEEEA] text-[#4F5A55]',
  };

  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left rounded-2xl border border-[#E4DFD5] bg-white p-5 shadow-[0_1px_2px_rgba(26,60,52,0.03)] transition-all duration-150 ${
        onClick ? 'hover:border-[#C7CFCB] hover:shadow-[0_4px_14px_rgba(26,60,52,0.06)]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64706A]">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1D2421] tabular-nums">
            {value}
          </p>
          {sublabel ? <p className="mt-1.5 text-xs text-[#5A6560]">{sublabel}</p> : null}
        </div>
        {Icon ? (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone] || tones.forest}`}>
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </Wrapper>
  );
}
