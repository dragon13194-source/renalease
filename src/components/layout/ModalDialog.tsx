import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  fullScreen?: boolean;
}

/**
 * Accessible native <dialog> wrapper with showModal(), Esc handling, and backdrop click dismiss.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  children,
  fullScreen = false,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="re-dialog"
      aria-labelledby="modal-dialog-title"
      style={
        fullScreen
          ? {
              maxWidth: 'min(44rem, calc(100vw - 1rem))',
              minHeight: 'calc(100dvh - 2rem)',
            }
          : undefined
      }
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="sticky top-0 z-10 re-surface-alt border-b px-4 py-3 flex items-center justify-between gap-2">
        <h2 id="modal-dialog-title" className="text-lg font-bold leading-tight min-w-0 break-words">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="re-btn-secondary px-3 shrink-0"
        >
          <X className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-sm">Close</span>
        </button>
      </div>
      <div className="p-4">{children}</div>
    </dialog>
  );
}
