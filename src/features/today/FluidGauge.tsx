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
    <section className="re-card p-4 space-y-3" aria-labelledby="fluid-gauge-heading">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Droplets className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="fluid-gauge-heading" className="text-lg font-bold">
            Today&apos;s Fluid
          </h2>
        </div>
        {pct !== null && (
          <span
            className="px-2.5 py-1 rounded-lg font-bold text-sm"
            style={{
              backgroundColor: 'var(--re-accent-soft)',
              color: 'var(--re-accent-soft-text)',
              border: '2px solid var(--re-border)',
            }}
          >
            {pct}% logged
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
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
              stroke="var(--re-surface-alt)"
              strokeWidth="14"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="var(--re-accent)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={pct !== null ? dashOffset : circumference}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span className="font-extrabold text-lg leading-tight" data-testid="fluid-total-value">
              {formatFluid(totalFluidMl, unitSystem)}
            </span>
            {pct !== null && <span className="re-muted text-xs font-bold">{pct}%</span>}
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <p className="font-bold text-base">
            {targetMl !== null
              ? `Daily Target: ${formatFluid(targetMl, unitSystem)}`
              : 'No fluid target entered yet'}
          </p>
          <p className="text-sm font-semibold flex items-center gap-1.5">
            {pct !== null ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{statusText}</span>
          </p>
          <div className="re-muted text-xs space-y-0.5 pt-1">
            <p>Drinks &amp; ice: {formatFluid(drinksMl, unitSystem)}</p>
            <p>Fluid in foods (soups, fruit, gelatin): {formatFluid(foodFluidMl, unitSystem)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
