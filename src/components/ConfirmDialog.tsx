import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/55 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={onCancel}
    >
      <div
        className="br-surface-card br-animate-in w-full max-w-md overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E7E1D4] bg-[#FAF8F3] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FCECEB] text-[#8F2D2D]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 id="confirm-dialog-title" className="text-sm font-bold text-[#19343A]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="cursor-pointer rounded p-1 text-[#63686E] hover:bg-[#EBE5D9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p id="confirm-dialog-desc" className="px-5 py-4 text-xs leading-relaxed text-[#3F4449]">
          {description}
        </p>

        <div className="flex items-center justify-end gap-2 border-t border-[#E7E1D4] bg-[#FAF8F3] px-5 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-[#D8D0C0] bg-white px-3.5 py-2 text-xs font-semibold text-[#25282B] hover:bg-[#EBE5D9]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded-lg bg-[#8F2D2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#732323]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
