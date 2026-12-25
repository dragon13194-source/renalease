import { RotateCcw, X } from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';

export function UndoToast() {
  const { activeUndo, undoLastAction, dismissUndo } = useRenalEase();

  if (!activeUndo) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="undo-toast"
      className="fixed inset-x-0 z-40 px-3 pointer-events-none"
      style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="max-w-xl mx-auto pointer-events-auto re-card p-3 flex items-center justify-between gap-2 flex-wrap">
        <p className="font-bold text-sm flex-1 min-w-0 break-words">
          {activeUndo.message}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={undoLastAction}
            data-testid="undo-button"
            className="re-btn-primary text-sm px-3"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>UNDO</span>
          </button>
          <button
            type="button"
            onClick={dismissUndo}
            aria-label="Dismiss notification"
            className="re-btn-secondary px-2"
          >
            <X className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
