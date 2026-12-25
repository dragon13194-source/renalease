import { CheckCircle2, CircleDot, Info } from 'lucide-react';
import { computeTargetPercent, getNeutralTargetStatus } from '../../store/calculations';

interface AccessibleProgressBarProps {
  label: string;
  sublabel?: string;
  loggedDisplay: string;
  targetDisplay: string | null;
  loggedValue: number;
  targetValue: number | null;
}

/**
 * Brain-Fog-friendly progress bar that NEVER uses color alone:
 * always pairs solid high-contrast fill with bold numeric values, percentage, and icon.
 */
export function AccessibleProgressBar({
  label,
  sublabel,
  loggedDisplay,
  targetDisplay,
  loggedValue,
  targetValue,
}: AccessibleProgressBarProps) {
  const pct = computeTargetPercent(loggedValue, targetValue);
  const clampedPct = pct !== null ? Math.min(pct, 100) : 0;
  const statusText = getNeutralTargetStatus(loggedValue, targetValue);

  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <span className="font-bold text-base">{label}</span>
          {sublabel && <span className="re-muted text-xs ml-1.5">({sublabel})</span>}
        </div>
        <div className="text-right font-bold text-base shrink-0">
          <span>{loggedDisplay}</span>
          {targetDisplay && <span className="re-muted font-normal"> / {targetDisplay}</span>}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(loggedValue)}
        aria-valuemin={0}
        aria-valuemax={targetValue ?? undefined}
        aria-valuetext={`${loggedDisplay}${targetDisplay ? ` of ${targetDisplay}` : ''}. ${statusText}`}
        className="w-full h-4 rounded-full overflow-hidden"
        style={{
          backgroundColor: 'var(--re-surface-alt)',
          border: '2px solid var(--re-border)',
        }}
      >
        {pct !== null && (
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${clampedPct}%`,
              backgroundColor: 'var(--re-accent)',
            }}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs font-semibold flex-wrap">
        <span className="inline-flex items-center gap-1.5">
          {pct === null ? (
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : pct >= 100 ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CircleDot className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{statusText}</span>
        </span>
        {pct !== null && (
          <span
            className="px-2 py-0.5 rounded-md font-bold"
            style={{
              backgroundColor: 'var(--re-accent-soft)',
              color: 'var(--re-accent-soft-text)',
              border: '1px solid var(--re-border)',
            }}
          >
            {pct}%
          </span>
        )}
      </div>
    </div>
  );
}
