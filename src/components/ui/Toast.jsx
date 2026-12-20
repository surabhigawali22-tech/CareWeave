import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const variants = {
    success: {
      icon: CheckCircle2,
      wrap: 'border-[#B9DAC6] bg-[#F2F9F4] text-[#174D38]',
      iconColor: 'text-[#1E6B4D]',
    },
    error: {
      icon: AlertCircle,
      wrap: 'border-[#F0C4BC] bg-[#FDF2F0] text-[#922F20]',
      iconColor: 'text-[#B43E2D]',
    },
    info: {
      icon: Info,
      wrap: 'border-[#C1DCDB] bg-[#F0F7F7] text-[#1C5553]',
      iconColor: 'text-[#2B7A78]',
    },
  };

  const meta = variants[toast.type] || variants.info;
  const Icon = meta.icon;

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm animate-cw-in">
      <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg ${meta.wrap}`}>
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconColor}`} />
        <p className="text-sm font-medium leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
