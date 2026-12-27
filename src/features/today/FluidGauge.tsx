import { CheckCircle2, Droplets, Info } from 'lucide-react';
import {
  computeTargetPercent,
  formatFluid,
  getNeutralTargetStatus,
} from '../../store/calculations';
import { UnitSystem } from '../../types';

interface FluidGaugeProps {
  totalFluidMl: number;
  drinksMl: number;
  foodFluidMl: number;
  targetMl: number | null;
  unitSystem: UnitSystem;
}

export function FluidGauge({
  totalFluidMl,
  drinksMl,
  foodFluidMl,
  targetMl,
  unitSystem,
}: FluidGaugeProps) {
  const pct = computeTargetPercent(totalFluidMl, targetMl);
  const clamped = pct !== null ? Math.min(pct, 100) : 0;
  const statusText = getNeutralTargetStatus(totalFluidMl, targetMl);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <section className="re-hero-card p-4 space-y-4" aria-labelledby="fluid-gauge-heading">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Droplets className="w-5 h-5 shrink-0" style={{ color: 'var(--re-accent)' }} aria-hidden="true" />
          <h2 id="fluid-gauge-heading" className="text-lg font-extrabold">
            Today&apos;s Fluid
          </h2>
        </div>
        {pct !== null && (
          <span className="re-badge re-tabular">{pct}% logged</span>
        )}
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center mx-auto sm:mx-0">
          <svg
            viewBox="0 0 140 140"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={`Fluid progress ring: ${formatFluid(totalFluidMl, unitSystem)}${
              targetMl ? ` of ${formatFluid(targetMl, unitSystem)} (${pct}%)` : ''
            }`}
          >
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="var(--re-ring-track)"
              strokeWidth="12"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="var(--re-accent)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={pct !== null ? dashOffset : circumference}
              style={{ transition: 'stroke-dashoffset 320ms ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span
              className="font-extrabold text-xl leading-tight re-tabular"
              data-testid="fluid-total-value"
            >
              {formatFluid(totalFluidMl, unitSystem)}
            </span>
            {pct !== null && (
              <span className="re-muted text-xs font-bold re-tabular mt-0.5">{pct}%</span>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="space-y-1">
            <p className="font-extrabold text-base re-tabular">
              {targetMl !== null
                ? `Daily Target: ${formatFluid(targetMl, unitSystem)}`
                : 'No daily fluid target set yet'}
            </p>
            <p className="text-sm font-semibold re-muted flex items-center gap-1.5">
              {pct !== null ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{statusText}</span>
            </p>
          </div>

          <div className="re-adaptive-grid-2">
            <div className="re-surface-alt px-3 py-2">
              <p className="re-section-kicker">Drinks &amp; Ice</p>
              <p className="font-bold text-sm re-tabular mt-0.5">
                {formatFluid(drinksMl, unitSystem)}
              </p>
            </div>
            <div className="re-surface-alt px-3 py-2">
              <p className="re-section-kicker">From Foods</p>
              <p className="font-bold text-sm re-tabular mt-0.5">
                {formatFluid(foodFluidMl, unitSystem)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
