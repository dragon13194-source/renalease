import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, HeartPulse } from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';
import {
  computeHdWeightChangeKg,
  computePdNetUfMl,
  fluidUnitLabel,
  formatFluid,
  formatWeight,
  getLocalDateKey,
  lbsToKg,
  ozToMl,
  weightUnitLabel,
} from '../../store/calculations';
import { AccessSiteStatus, PdEffluentClarity, PdSolutionStrength } from '../../types';

interface SessionWizardProps {
  onComplete: () => void;
  onCancel: () => void;
}

const SYMPTOM_TAGS = [
  'Felt Fine',
  'Fatigue',
  'Cramping',
  'Dizziness',
  'Headache',
  'Nausea',
  'Shortness of Breath',
  'Itching',
];

const ACCESS_OPTIONS: { value: AccessSiteStatus; label: string }[] = [
  { value: 'normal', label: 'Looks Normal' },
  { value: 'bruising', label: 'Bruising' },
  { value: 'redness', label: 'Redness' },
  { value: 'swelling', label: 'Swelling' },
  { value: 'slow-clotting', label: 'Slow Clotting' },
  { value: 'other', label: 'Other' },
];

const CLARITY_OPTIONS: { value: PdEffluentClarity; label: string }[] = [
  { value: 'clear', label: 'Clear' },
  { value: 'slightly-cloudy', label: 'Slightly Cloudy' },
  { value: 'cloudy', label: 'Cloudy' },
  { value: 'fibrin', label: 'Fibrin Strands' },
  { value: 'pink-tinged', label: 'Pink-Tinged' },
];

export function SessionWizard({ onComplete, onCancel }: SessionWizardProps) {
  const { state, addDialysisSession } = useRenalEase();
  const { modality, unitSystem } = state.profile;
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [date, setDate] = useState(getLocalDateKey());

  // Step 1: Weights & BP
  const [preWeight, setPreWeight] = useState('');
  const [postWeight, setPostWeight] = useState('');
  const [preSys, setPreSys] = useState('');
  const [preDia, setPreDia] = useState('');
  const [postSys, setPostSys] = useState('');
  const [postDia, setPostDia] = useState('');
  const [exchangeTime, setExchangeTime] = useState('08:00');

  // Step 2: Treatment Details
  const [durationMinutes, setDurationMinutes] = useState('240');
  const [ufRemoved, setUfRemoved] = useState('');
  const [accessSiteCheck, setAccessSiteCheck] = useState<AccessSiteStatus>('normal');
  const [accessSiteNote, setAccessSiteNote] = useState('');

  const [solutionStrength, setSolutionStrength] = useState<PdSolutionStrength>('1.5%');
  const [fillVolume, setFillVolume] = useState(unitSystem === 'imperial' ? '67.6' : '2000');
  const [drainVolume, setDrainVolume] = useState('');
  const [effluentClarity, setEffluentClarity] = useState<PdEffluentClarity>('clear');

  // Step 3: How You Feel
  const [symptoms, setSymptoms] = useState<string[]>(['Felt Fine']);
  const [notes, setNotes] = useState('');

  const parseNum = (v: string): number | undefined => {
    const trimmed = v.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };

  const preWeightKg = (() => {
    const n = parseNum(preWeight);
    if (n === undefined) return undefined;
    return unitSystem === 'imperial' ? lbsToKg(n) : n;
  })();

  const postWeightKg = (() => {
    const n = parseNum(postWeight);
    if (n === undefined) return undefined;
    return unitSystem === 'imperial' ? lbsToKg(n) : n;
  })();

  const hdWeightChangeKg = computeHdWeightChangeKg(preWeightKg, postWeightKg);

  const fillMl = (() => {
    const n = parseNum(fillVolume);
    if (n === undefined) return undefined;
    return unitSystem === 'imperial' ? ozToMl(n) : n;
  })();

  const drainMl = (() => {
    const n = parseNum(drainVolume);
    if (n === undefined) return undefined;
    return unitSystem === 'imperial' ? ozToMl(n) : n;
  })();

  const pdNetUfMl = computePdNetUfMl(fillMl, drainMl);

  const toggleSymptom = (tag: string) => {
    setSymptoms((prev) => {
      if (tag === 'Felt Fine') {
        return prev.includes('Felt Fine') ? [] : ['Felt Fine'];
      }
      const withoutFine = prev.filter((s) => s !== 'Felt Fine');
      return withoutFine.includes(tag)
        ? withoutFine.filter((s) => s !== tag)
        : [...withoutFine, tag];
    });
  };

  const handleSave = () => {
    if (modality === 'HD') {
      const ufVal = parseNum(ufRemoved);
      const ufMl =
        ufVal !== undefined
          ? unitSystem === 'imperial'
            ? ozToMl(ufVal)
            : ufVal
          : hdWeightChangeKg !== null && hdWeightChangeKg > 0
            ? Math.round(hdWeightChangeKg * 1000)
            : undefined;

      addDialysisSession({
        modality: 'HD',
        date,
        durationMinutes: parseNum(durationMinutes),
        preWeightKg,
        postWeightKg,
        preSystolic: parseNum(preSys),
        preDiastolic: parseNum(preDia),
        postSystolic: parseNum(postSys),
        postDiastolic: parseNum(postDia),
        ufRemovedMl: ufMl,
        accessSiteCheck,
        accessSiteNote: accessSiteNote.trim(),
        symptoms: symptoms.length > 0 ? symptoms : ['Felt Fine'],
        notes: notes.trim(),
      });
    } else {
      addDialysisSession({
        modality: 'PD',
        date,
        exchangeTime: exchangeTime || '08:00',
        solutionStrength,
        fillVolumeMl: fillMl !== undefined ? Math.round(fillMl) : undefined,
        drainVolumeMl: drainMl !== undefined ? Math.round(drainMl) : undefined,
        netUfMl: pdNetUfMl !== null ? pdNetUfMl : undefined,
        effluentClarity,
        preWeightKg,
        preSystolic: parseNum(preSys),
        preDiastolic: parseNum(preDia),
        symptoms: symptoms.length > 0 ? symptoms : ['Felt Fine'],
        notes: notes.trim(),
      });
    }
    onComplete();
  };

  const stepLabels = [
    { num: 1, title: '1. Weights & BP' },
    { num: 2, title: '2. Treatment Details' },
    { num: 3, title: '3. How You Feel' },
  ] as const;

  return (
    <section className="re-card p-4 space-y-4" aria-labelledby="wizard-title">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <HeartPulse className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="wizard-title" className="text-lg font-bold">
            Log {modality === 'HD' ? 'Hemodialysis Session' : 'Peritoneal Exchange'}
          </h2>
        </div>
        <button type="button" onClick={onCancel} className="re-btn-secondary text-sm px-3">
          Cancel
        </button>
      </div>

      {/* Step indicator */}
      <div className="space-y-2">
        <p className="font-bold text-sm" aria-live="polite">
          Step {step} of 3: {stepLabels[step - 1].title.slice(3)}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {stepLabels.map((s) => (
            <div
              key={s.num}
              className="h-2.5 rounded-full"
              style={{
                backgroundColor: step >= s.num ? 'var(--re-accent)' : 'var(--re-surface-alt)',
                border: '1px solid var(--re-border)',
              }}
            />
          ))}
        </div>
      </div>

      {/* STEP 1: Weights & BP */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="re-adaptive-grid-2">
            <div className="space-y-1">
              <label htmlFor="wiz-date" className="block text-sm font-semibold">
                Session Date
              </label>
              <input
                id="wiz-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="re-input"
              />
            </div>

            {modality === 'PD' && (
              <div className="space-y-1">
                <label htmlFor="wiz-time" className="block text-sm font-semibold">
                  Exchange Time
                </label>
                <input
                  id="wiz-time"
                  type="time"
                  value={exchangeTime}
                  onChange={(e) => setExchangeTime(e.target.value)}
                  className="re-input"
                />
              </div>
            )}
          </div>

          {modality === 'HD' ? (
            <>
              <div className="re-adaptive-grid-2">
                <div className="space-y-1">
                  <label htmlFor="wiz-pre-w" className="block text-sm font-semibold">
                    Weight Before Dialysis{' '}
                    <span className="re-muted font-normal">(Pre-Weight, {weightUnitLabel(unitSystem)})</span>
                  </label>
                  <input
                    id="wiz-pre-w"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    value={preWeight}
                    onChange={(e) => setPreWeight(e.target.value)}
                    placeholder={unitSystem === 'imperial' ? 'e.g., 164.0' : 'e.g., 74.5'}
                    className="re-input"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wiz-post-w" className="block text-sm font-semibold">
                    Weight After Dialysis{' '}
                    <span className="re-muted font-normal">(Post-Weight, {weightUnitLabel(unitSystem)})</span>
                  </label>
                  <input
                    id="wiz-post-w"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0"
                    value={postWeight}
                    onChange={(e) => setPostWeight(e.target.value)}
                    placeholder={unitSystem === 'imperial' ? 'e.g., 160.0' : 'e.g., 72.5'}
                    className="re-input"
                  />
                </div>
              </div>

              {hdWeightChangeKg !== null && (
                <div className="re-surface-alt rounded-xl p-3 font-bold text-sm">
                  Weight Change (Pre minus Post): {formatWeight(hdWeightChangeKg, unitSystem)}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-bold">
                  Blood Pressure Before <span className="re-muted font-normal">(Pre-BP)</span>
                </p>
                <div className="re-adaptive-grid-2">
                  <div className="space-y-1">
                    <label htmlFor="wiz-pre-sys" className="block text-xs font-semibold">
                      Top Number (Systolic)
                    </label>
                    <input
                      id="wiz-pre-sys"
                      type="number"
                      inputMode="numeric"
                      value={preSys}
                      onChange={(e) => setPreSys(e.target.value)}
                      placeholder="e.g., 140"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="wiz-pre-dia" className="block text-xs font-semibold">
                      Bottom Number (Diastolic)
                    </label>
                    <input
                      id="wiz-pre-dia"
                      type="number"
                      inputMode="numeric"
                      value={preDia}
                      onChange={(e) => setPreDia(e.target.value)}
                      placeholder="e.g., 82"
                      className="re-input"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-bold">
                  Blood Pressure After <span className="re-muted font-normal">(Post-BP)</span>
                </p>
                <div className="re-adaptive-grid-2">
                  <div className="space-y-1">
                    <label htmlFor="wiz-post-sys" className="block text-xs font-semibold">
                      Top Number (Systolic)
                    </label>
                    <input
                      id="wiz-post-sys"
                      type="number"
                      inputMode="numeric"
                      value={postSys}
                      onChange={(e) => setPostSys(e.target.value)}
                      placeholder="e.g., 124"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="wiz-post-dia" className="block text-xs font-semibold">
                      Bottom Number (Diastolic)
                    </label>
                    <input
                      id="wiz-post-dia"
                      type="number"
                      inputMode="numeric"
                      value={postDia}
                      onChange={(e) => setPostDia(e.target.value)}
                      placeholder="e.g., 74"
                      className="re-input"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <label htmlFor="wiz-pd-weight" className="block text-sm font-semibold">
                  Body Weight <span className="re-muted font-normal">(Optional, {weightUnitLabel(unitSystem)})</span>
                </label>
                <input
                  id="wiz-pd-weight"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={preWeight}
                  onChange={(e) => setPreWeight(e.target.value)}
                  placeholder={unitSystem === 'imperial' ? 'e.g., 160.2' : 'e.g., 72.7'}
                  className="re-input"
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-bold">
                  Blood Pressure <span className="re-muted font-normal">(Optional)</span>
                </p>
                <div className="re-adaptive-grid-2">
                  <div className="space-y-1">
                    <label htmlFor="wiz-pd-sys" className="block text-xs font-semibold">
                      Top Number (Systolic)
                    </label>
                    <input
                      id="wiz-pd-sys"
                      type="number"
                      inputMode="numeric"
                      value={preSys}
                      onChange={(e) => setPreSys(e.target.value)}
                      placeholder="e.g., 130"
                      className="re-input"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="wiz-pd-dia" className="block text-xs font-semibold">
                      Bottom Number (Diastolic)
                    </label>
                    <input
                      id="wiz-pd-dia"
                      type="number"
                      inputMode="numeric"
                      value={preDia}
                      onChange={(e) => setPreDia(e.target.value)}
                      placeholder="e.g., 78"
                      className="re-input"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* STEP 2: Treatment Details */}
      {step === 2 && (
        <div className="space-y-4">
          {modality === 'HD' ? (
            <>
              <div className="re-adaptive-grid-2">
                <div className="space-y-1">
                  <label htmlFor="wiz-duration" className="block text-sm font-semibold">
                    Treatment Time <span className="re-muted font-normal">(Minutes)</span>
                  </label>
                  <input
                    id="wiz-duration"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="e.g., 240"
                    className="re-input"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wiz-uf" className="block text-sm font-semibold">
                    Fluid Removed <span className="re-muted font-normal">(UF, {fluidUnitLabel(unitSystem)})</span>
                  </label>
                  <input
                    id="wiz-uf"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={ufRemoved}
                    onChange={(e) => setUfRemoved(e.target.value)}
                    placeholder={unitSystem === 'imperial' ? 'e.g., 68' : 'e.g., 2000'}
                    className="re-input"
                  />
                </div>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-bold">
                  Access Site Check <span className="re-muted font-normal">(Fistula / Graft / Catheter)</span>
                </legend>
                <div className="re-adaptive-grid-2">
                  {ACCESS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAccessSiteCheck(opt.value)}
                      aria-pressed={accessSiteCheck === opt.value}
                      className={
                        accessSiteCheck === opt.value
                          ? 're-btn-primary w-full text-sm'
                          : 're-btn-secondary w-full text-sm'
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-1">
                <label htmlFor="wiz-access-note" className="block text-sm font-semibold">
                  Access Site Note <span className="re-muted font-normal">(Optional)</span>
                </label>
                <input
                  id="wiz-access-note"
                  type="text"
                  value={accessSiteNote}
                  onChange={(e) => setAccessSiteNote(e.target.value)}
                  placeholder="e.g., Normal buzz/thrill, bandage clean"
                  className="re-input"
                />
              </div>
            </>
          ) : (
            <>
              <fieldset className="space-y-2">
                <legend className="text-sm font-bold">
                  Bag Strength <span className="re-muted font-normal">(Dextrose Solution)</span>
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {(['1.5%', '2.5%', '4.25%'] as PdSolutionStrength[]).map((str) => (
                    <button
                      key={str}
                      type="button"
                      onClick={() => setSolutionStrength(str)}
                      aria-pressed={solutionStrength === str}
                      className={
                        solutionStrength === str
                          ? 're-btn-primary w-full text-sm'
                          : 're-btn-secondary w-full text-sm'
                      }
                    >
                      {str}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="re-adaptive-grid-2">
                <div className="space-y-1">
                  <label htmlFor="wiz-fill" className="block text-sm font-semibold">
                    Fill Amount <span className="re-muted font-normal">(Fill Volume, {fluidUnitLabel(unitSystem)})</span>
                  </label>
                  <input
                    id="wiz-fill"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={fillVolume}
                    onChange={(e) => setFillVolume(e.target.value)}
                    placeholder={unitSystem === 'imperial' ? 'e.g., 67.6' : 'e.g., 2000'}
                    className="re-input"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wiz-drain" className="block text-sm font-semibold">
                    Drain Amount <span className="re-muted font-normal">(Drain Volume, {fluidUnitLabel(unitSystem)})</span>
                  </label>
                  <input
                    id="wiz-drain"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={drainVolume}
                    onChange={(e) => setDrainVolume(e.target.value)}
                    placeholder={unitSystem === 'imperial' ? 'e.g., 78.0' : 'e.g., 2300'}
                    className="re-input"
                  />
                </div>
              </div>

              {pdNetUfMl !== null && (
                <div className="re-surface-alt rounded-xl p-3 font-bold text-sm">
                  Net Fluid Removed (Net UF): {pdNetUfMl >= 0 ? '+' : ''}
                  {formatFluid(pdNetUfMl, unitSystem)}
                </div>
              )}

              <fieldset className="space-y-2">
                <legend className="text-sm font-bold">
                  Drain Liquid Look <span className="re-muted font-normal">(Effluent Clarity)</span>
                </legend>
                <div className="re-adaptive-grid-2">
                  {CLARITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEffluentClarity(opt.value)}
                      aria-pressed={effluentClarity === opt.value}
                      className={
                        effluentClarity === opt.value
                          ? 're-btn-primary w-full text-sm'
                          : 're-btn-secondary w-full text-sm'
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </div>
      )}

      {/* STEP 3: How You Feel */}
      {step === 3 && (
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold">Tap any symptoms you noticed:</legend>
            <div className="re-adaptive-grid-2">
              {SYMPTOM_TAGS.map((tag) => {
                const selected = symptoms.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleSymptom(tag)}
                    aria-pressed={selected}
                    className={
                      selected ? 're-btn-primary w-full text-sm' : 're-btn-secondary w-full text-sm'
                    }
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1">
            <label htmlFor="wiz-notes" className="block text-sm font-semibold">
              Extra Notes for Yourself or Care Team <span className="re-muted font-normal">(Optional)</span>
            </label>
            <textarea
              id="wiz-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Slept well during last hour, mild cramp in calf..."
              className="re-input"
            />
          </div>
        </div>
      )}

      {/* Giant Back / Next / Save Navigation */}
      <div className="re-adaptive-grid-2 pt-2">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="re-btn-secondary w-full text-base"
          >
            <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Back</span>
          </button>
        ) : (
          <button type="button" onClick={onCancel} className="re-btn-secondary w-full text-base">
            Cancel
          </button>
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
            className="re-btn-primary w-full text-base"
          >
            <span>Next</span>
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <button type="button" onClick={handleSave} className="re-btn-primary w-full text-base">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Save Session</span>
          </button>
        )}
      </div>
    </section>
  );
}
