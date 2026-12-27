import { Droplets, Eye, Moon, Sun } from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';
import { DisplayMode } from '../../types';

const MODE_META: Record<
  DisplayMode,
  { buttonText: string; ariaDesc: string; icon: typeof Eye }
> = {
  standard: {
    buttonText: 'Big Text',
    ariaDesc: 'Standard view. Tap to switch to Big Dark high-contrast mode.',
    icon: Eye,
  },
  'hc-dark': {
    buttonText: 'Big Dark',
    ariaDesc: 'Big Dark high-contrast mode active. Tap to switch to Big Light mode.',
    icon: Moon,
  },
  'hc-light': {
    buttonText: 'Big Light',
    ariaDesc: 'Big Light high-contrast mode active. Tap to return to Standard view.',
    icon: Sun,
  },
};

export function AppHeader() {
  const { state, cycleDisplayMode } = useRenalEase();
  const mode = state.profile.displayMode;
  const meta = MODE_META[mode];
  const ModeIcon = meta.icon;

  return (
    <header className="sticky top-0 z-30 re-header">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 re-btn-primary text-sm"
      >
        Skip to main content
      </a>
      <div className="max-w-2xl mx-auto px-3 py-2 flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--re-accent)',
              color: 'var(--re-accent-text)',
            }}
            aria-hidden="true"
          >
            <Droplets className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-base leading-none block truncate">
              RenalEase
            </span>
            <span className="re-muted text-xs font-semibold block leading-tight mt-0.5 truncate">
              {state.profile.modality === 'HD' ? 'HD Logbook' : 'PD Logbook'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleDisplayMode}
          data-testid="big-text-toggle"
          aria-pressed={mode !== 'standard'}
          aria-label={`Display mode toggle. ${meta.ariaDesc}`}
          className={
            mode === 'standard'
              ? 're-btn-soft text-xs shrink-0 px-2.5 rounded-full whitespace-nowrap'
              : 're-btn-primary text-xs shrink-0 px-3 rounded-full whitespace-nowrap'
          }
        >
          <ModeIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{meta.buttonText}</span>
        </button>
      </div>
    </header>
  );
}
