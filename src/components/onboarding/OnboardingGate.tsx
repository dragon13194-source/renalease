import { useState } from 'react';
import { CheckCircle2, Eye, ShieldAlert, ArrowRight, Droplets } from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';
import { lbsToKg, ozToMl } from '../../store/calculations';
import { Modality, UnitSystem } from '../../types';

const MODE_LABELS = {
  standard: 'Big Text',
  'hc-dark': 'Big Dark',
  'hc-light': 'Big Light',
};

export function OnboardingGate() {
  const { state, acceptDisclaimer, completeOnboarding, cycleDisplayMode } = useRenalEase();
  const [acknowledged, setAcknowledged] = useState(state.profile.disclaimerAccepted);
  const [step, setStep] = useState<'disclaimer' | 'targets'>(
    state.profile.disclaimerAccepted ? 'targets' : 'disclaimer'
  );

  const [modality, setModality] = useState<Modality>(state.profile.modality);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(state.profile.unitSystem);

  // Zero hard-coded medical limits — every input starts completely empty
  const [dailyFluid, setDailyFluid] = useState('');
  const [dryWeight, setDryWeight] = useState('');
  const [sodium, setSodium] = useState('');
  const [potassium, setPotassium] = useState('');
  const [phosphorus, setPhosphorus] = useState('');
  const [protein, setProtein] = useState('');

  const parseOptional = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? num : null;
  };

  const handleDisclaimerContinue = () => {
    if (!acknowledged) return;
    acceptDisclaimer();
    setStep('targets');
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const fluidVal = parseOptional(dailyFluid);
    const weightVal = parseOptional(dryWeight);

    completeOnboarding({
      modality,
      unitSystem,
      targets: {
        dailyFluidMl:
          fluidVal !== null ? (unitSystem === 'imperial' ? ozToMl(fluidVal) : fluidVal) : null,
        dryWeightKg:
          weightVal !== null ? (unitSystem === 'imperial' ? lbsToKg(weightVal) : weightVal) : null,
        sodiumMg: parseOptional(sodium),
        potassiumMg: parseOptional(potassium),
        phosphorusMg: parseOptional(phosphorus),
        proteinG: parseOptional(protein),
      },
    });
  };

  const handleSkipTargets = () => {
    completeOnboarding({
      modality,
      unitSystem,
      targets: {},
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="re-header sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--re-accent)',
              color: 'var(--re-accent-text)',
            }}
            aria-hidden="true"
          >
            <Droplets className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-lg truncate">RenalEase</span>
        </div>
        <button
          type="button"
          onClick={cycleDisplayMode}
          className={
            state.profile.displayMode === 'standard'
              ? 're-btn-soft text-xs shrink-0 px-3 rounded-full'
              : 're-btn-primary text-xs shrink-0 px-3.5 rounded-full'
          }
          aria-label={`Switch text size and contrast mode. Current mode: ${MODE_LABELS[state.profile.displayMode]}`}
        >
          <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{MODE_LABELS[state.profile.displayMode]}</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-6">
        {step === 'disclaimer' ? (
          <section className="re-card p-5 space-y-5" aria-labelledby="onboarding-title">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-8 h-8 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 min-w-0">
                <h1 id="onboarding-title" className="text-2xl font-bold leading-tight">
                  Welcome to RenalEase
                </h1>
                <p className="re-muted text-sm">
                  100% private &amp; stored only on this device. No cloud accounts or tracking.
                </p>
              </div>
            </div>

            <div className="re-surface-alt rounded-xl p-4 space-y-3">
              <h2 className="text-base font-bold">Important Notice (Please Read First)</h2>
              <p className="text-base leading-relaxed">
                RenalEase is a personal tracking logbook only. It does not provide medical advice,
                diagnosis, or treatment recommendations. Always follow the exact targets from your
                nephrologist or renal dietitian.
              </p>
            </div>

            <div className="re-card p-4">
              <label
                htmlFor="disclaimer-ack"
                className="flex items-start gap-3 cursor-pointer select-none"
              >
                <input
                  id="disclaimer-ack"
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-1 shrink-0"
                />
                <span className="text-base font-semibold leading-snug">
                  I understand that RenalEase is a personal logbook only and I will follow my care
                  team&apos;s instructions.
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleDisclaimerContinue}
              disabled={!acknowledged}
              className="re-btn-primary w-full text-base"
            >
              <span>I Understand &amp; Continue</span>
              <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>
          </section>
        ) : (
          <section className="re-card p-5 space-y-5" aria-labelledby="targets-setup-title">
            <div className="space-y-1">
              <h1 id="targets-setup-title" className="text-2xl font-bold leading-tight">
                Your Care-Team Setup
              </h1>
              <p className="re-muted text-sm">
                Enter the numbers given by your nephrologist or renal dietitian. Every field is
                optional—nothing is pre-filled for you.
              </p>
            </div>

            <form onSubmit={handleSaveTargets} className="space-y-5">
              <fieldset className="space-y-2">
                <legend className="text-base font-bold">Dialysis Type</legend>
                <div className="re-adaptive-grid-2">
                  <button
                    type="button"
                    onClick={() => setModality('HD')}
                    aria-pressed={modality === 'HD'}
                    className={modality === 'HD' ? 're-btn-primary w-full' : 're-btn-secondary w-full'}
                  >
                    Hemodialysis (HD)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModality('PD')}
                    aria-pressed={modality === 'PD'}
                    className={modality === 'PD' ? 're-btn-primary w-full' : 're-btn-secondary w-full'}
                  >
                    Peritoneal (PD)
                  </button>
                </div>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="text-base font-bold">Measurement Units</legend>
                <div className="re-adaptive-grid-2">
                  <button
                    type="button"
                    onClick={() => setUnitSystem('imperial')}
                    aria-pressed={unitSystem === 'imperial'}
                    className={
                      unitSystem === 'imperial' ? 're-btn-primary w-full' : 're-btn-secondary w-full'
                    }
                  >
                    US (oz &amp; lbs)
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitSystem('metric')}
                    aria-pressed={unitSystem === 'metric'}
                    className={
                      unitSystem === 'metric' ? 're-btn-primary w-full' : 're-btn-secondary w-full'
                    }
                  >
                    Metric (mL &amp; kg)
                  </button>
                </div>
              </fieldset>

              <div className="space-y-3">
                <h2 className="text-base font-bold">Daily Limits from Your Care Team (Optional)</h2>
                <div className="re-adaptive-grid-2">
                  <div className="space-y-1">
                    <label htmlFor="ob-fluid" className="block text-sm font-semibold">
                      Daily Fluid Limit ({unitSystem === 'imperial' ? 'oz' : 'mL'})
                    </label>
                    <input
                      id="ob-fluid"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={dailyFluid}
                      onChange={(e) => setDailyFluid(e.target.value)}
                      placeholder="Leave blank if unsure"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ob-dryweight" className="block text-sm font-semibold">
                      Target Dry Weight ({unitSystem === 'imperial' ? 'lbs' : 'kg'})
                    </label>
                    <input
                      id="ob-dryweight"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={dryWeight}
                      onChange={(e) => setDryWeight(e.target.value)}
                      placeholder="Leave blank if unsure"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ob-sodium" className="block text-sm font-semibold">
                      Sodium Limit (mg)
                    </label>
                    <input
                      id="ob-sodium"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="any"
                      value={sodium}
                      onChange={(e) => setSodium(e.target.value)}
                      placeholder="Optional"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ob-potassium" className="block text-sm font-semibold">
                      Potassium Limit (mg)
                    </label>
                    <input
                      id="ob-potassium"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="any"
                      value={potassium}
                      onChange={(e) => setPotassium(e.target.value)}
                      placeholder="Optional"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ob-phosphorus" className="block text-sm font-semibold">
                      Phosphorus Limit (mg)
                    </label>
                    <input
                      id="ob-phosphorus"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="any"
                      value={phosphorus}
                      onChange={(e) => setPhosphorus(e.target.value)}
                      placeholder="Optional"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ob-protein" className="block text-sm font-semibold">
                      Daily Protein Goal (g)
                    </label>
                    <input
                      id="ob-protein"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={protein}
                      onChange={(e) => setProtein(e.target.value)}
                      placeholder="Optional"
                      className="re-input"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <button type="submit" className="re-btn-primary w-full text-base">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Save &amp; Open RenalEase</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipTargets}
                  className="re-btn-secondary w-full text-base"
                >
                  Skip for Now (Set Later in Profile)
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
