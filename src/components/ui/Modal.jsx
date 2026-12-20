import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, onClose, title, subtitle, children, footer, maxWidthClass = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-[#122621]/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-[#E4DFD5] bg-white shadow-2xl animate-cw-in ${maxWidthClass}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#ECE8DF] px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[#1D2421]">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-sm text-[#5A6560]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#5A6560] transition hover:bg-[#EFECE5] hover:text-[#1D2421]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ECE8DF] bg-[#FAF8F4] px-6 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
