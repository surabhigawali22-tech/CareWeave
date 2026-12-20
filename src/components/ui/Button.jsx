export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2B7A78] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F5F0] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap';

  const variants = {
    primary: 'bg-[#1A3C34] text-white hover:bg-[#142F29] shadow-xs active:translate-y-px',
    teal: 'bg-[#2B7A78] text-white hover:bg-[#226361] shadow-xs active:translate-y-px',
    secondary:
      'bg-white text-[#1D2421] border border-[#DBD6CB] hover:bg-[#F3F0EA] hover:border-[#CBC5B8]',
    soft: 'bg-[#E8F0ED] text-[#1A3C34] hover:bg-[#DCE7E2]',
    ghost: 'bg-transparent text-[#4F5A55] hover:bg-[#EFECE5] hover:text-[#1D2421]',
    danger: 'bg-[#FCECE9] text-[#A23525] border border-[#F3CCC5] hover:bg-[#F8DDD7]',
  };

  const sizes = {
    xs: 'px-2.5 py-1 text-xs',
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
