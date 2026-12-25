import { Droplets, Eye } from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';
import { DisplayMode } from '../../types';

const MODE_META: Record<DisplayMode, { buttonText: string; ariaDesc: string }> = {
  standard: {
    buttonText: 'Big Text',
    ariaDesc: 'Standard view. Activate to switch to High-Contrast Dark Big Text mode.',
  },
  'hc-dark': {
    buttonText: 'HC Dark',
    ariaDesc: 'High-Contrast Dark Big Text active. Activate to switch to High-Contrast Light Big Text.',
  },
  'hc-light': {
    buttonText: 'HC Light',
    ariaDesc: 'High-Contrast Light Big Text active. Activate to return to Standard view.',
  },
};

export function AppHeader() {
  const { state, cycleDisplayMode } = useRenalEase();
  const mode = state.profile.displayMode;
  const meta = MODE_META[mode];

  return (
    <header className="sticky top-0 z-30 re-surface-alt border-b">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 re-btn-primary text-sm"
      >
        Skip to main content
      </a>
      <div className="max-w-2xl mx-auto px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Droplets className="w-6 h-6 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="font-bold text-lg leading-tight block truncate">RenalEase</span>
            <span className="re-muted text-xs block leading-tight">
              {state.profile.modality === 'HD' ? 'Hemodialysis (HD)' : 'Peritoneal (PD)'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleDisplayMode}
          data-testid="big-text-toggle"
          aria-pressed={mode !== 'standard'}
          aria-label={`Big Text display toggle. ${meta.ariaDesc}`}
          className={
            mode === 'standard'
              ? 're-btn-soft text-sm shrink-0 px-3'
              : 're-btn-primary text-sm shrink-0 px-3'
          }
        >
          <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{meta.buttonText}</span>
        </button>
      </div>
    </header>
  );
}
