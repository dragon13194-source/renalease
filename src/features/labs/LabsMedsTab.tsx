import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, FlaskConical, Pill, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { ModalDialog } from '../../components/layout/ModalDialog';
import { useRenalEase } from '../../store/RenalEaseContext';
import { getLocalDateKey } from '../../store/calculations';
import { LabEntry, MedCategory } from '../../types';

type LabMetricKey =
  | 'potassium'
  | 'phosphorus'
  | 'albumin'
  | 'hemoglobin'
  | 'egfr'
  | 'pth'
  | 'ktv';

const LAB_METRICS: { key: LabMetricKey; label: string; unit: string }[] = [
  { key: 'potassium', label: 'Potassium', unit: 'mEq/L' },
  { key: 'phosphorus', label: 'Phosphorus', unit: 'mg/dL' },
  { key: 'albumin', label: 'Albumin', unit: 'g/dL' },
  { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL' },
  { key: 'egfr', label: 'eGFR', unit: 'mL/min' },
  { key: 'pth', label: 'PTH', unit: 'pg/mL' },
  { key: 'ktv', label: 'Kt/V', unit: 'ratio' },
];

const MED_CATEGORIES: MedCategory[] = [
  'Phosphate Binder',
  'Blood Pressure',
  'Vitamin / Mineral',
  'Iron / Anemia',
  'Other',
];

export function LabsMedsTab() {
  const { state, addLabEntry, deleteLabEntry, addMedication, deleteMedication } = useRenalEase();
  const [selectedMetric, setSelectedMetric] = useState<LabMetricKey>('potassium');
  const [showLabForm, setShowLabForm] = useState(false);
  const [showMedForm, setShowMedForm] = useState(false);
  const [erModalOpen, setErModalOpen] = useState(false);

  // Lab form state
  const [labDate, setLabDate] = useState(getLocalDateKey());
  const [potassium, setPotassium] = useState('');
  const [phosphorus, setPhosphorus] = useState('');
  const [albumin, setAlbumin] = useState('');
  const [hemoglobin, setHemoglobin] = useState('');
  const [egfr, setEgfr] = useState('');
  const [pth, setPth] = useState('');
  const [ktv, setKtv] = useState('');
  const [labNotes, setLabNotes] = useState('');

  // Med form state
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medSchedule, setMedSchedule] = useState('');
  const [medCategory, setMedCategory] = useState<MedCategory>('Phosphate Binder');
  const [holdOnDialysisDay, setHoldOnDialysisDay] = useState(false);
  const [medNotes, setMedNotes] = useState('');

  const labsSortedDesc = useMemo(
    () => state.labEntries.slice().sort((a, b) => b.date.localeCompare(a.date)),
    [state.labEntries]
  );

  const latestLab: LabEntry | null = labsSortedDesc[0] ?? null;
  const activeMetricDef = LAB_METRICS.find((m) => m.key === selectedMetric) ?? LAB_METRICS[0];

  const labChartData = useMemo(() => {
    return labsSortedDesc
      .slice()
      .reverse()
      .filter((entry) => entry[selectedMetric] !== null && entry[selectedMetric] !== undefined)
      .map((entry) => ({
        dateLabel: entry.date.slice(2),
        value: entry[selectedMetric],
      }));
  }, [labsSortedDesc, selectedMetric]);

  const parseOptional = (v: string): number | null => {
    const trimmed = v.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const handleAddLab = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      date: labDate,
      potassium: parseOptional(potassium),
      phosphorus: parseOptional(phosphorus),
      albumin: parseOptional(albumin),
      hemoglobin: parseOptional(hemoglobin),
      egfr: parseOptional(egfr),
      pth: parseOptional(pth),
      ktv: parseOptional(ktv),
      notes: labNotes.trim(),
    };
    const hasAnyValue =
      payload.potassium !== null ||
      payload.phosphorus !== null ||
      payload.albumin !== null ||
      payload.hemoglobin !== null ||
      payload.egfr !== null ||
      payload.pth !== null ||
      payload.ktv !== null;
    if (!hasAnyValue) return;

    addLabEntry(payload);
    setPotassium('');
    setPhosphorus('');
    setAlbumin('');
    setHemoglobin('');
    setEgfr('');
    setPth('');
    setKtv('');
    setLabNotes('');
    setShowLabForm(false);
  };

  const handleAddMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    addMedication({
      name: medName.trim(),
      dosage: medDosage.trim() || 'As prescribed',
      schedule: medSchedule.trim() || 'Daily',
      category: medCategory,
      holdOnDialysisDay,
      notes: medNotes.trim(),
    });
    setMedName('');
    setMedDosage('');
    setMedSchedule('');
    setHoldOnDialysisDay(false);
    setMedNotes('');
    setShowMedForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 id="main-heading" tabIndex={-1} className="text-2xl font-extrabold">
          Labs &amp; Meds
        </h1>
        <button
          type="button"
          onClick={() => setErModalOpen(true)}
          data-testid="emergency-view-btn"
          className="re-btn-primary text-sm"
        >
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Emergency View</span>
        </button>
      </div>

      {/* Monthly Lab Locker */}
      <section className="re-card p-4 space-y-4" aria-labelledby="lab-locker-heading">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <FlaskConical className="w-6 h-6 shrink-0" aria-hidden="true" />
            <h2 id="lab-locker-heading" className="text-lg font-bold">
              Monthly Lab Locker
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowLabForm((v) => !v)}
            className="re-btn-soft text-sm px-3"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showLabForm ? 'Hide Form' : 'Add Lab Report'}</span>
          </button>
        </div>

        {showLabForm && (
          <form onSubmit={handleAddLab} className="re-surface-alt rounded-xl p-3 space-y-3">
            <h3 className="font-bold text-base">Enter Monthly Lab Values</h3>
            <p className="re-muted text-xs">
              Fill in whichever numbers are on your lab sheet. Leave any unused fields blank.
            </p>
            <div className="space-y-1">
              <label htmlFor="lab-date" className="block text-sm font-semibold">
                Lab Draw Date
              </label>
              <input
                id="lab-date"
                type="date"
                required
                value={labDate}
                onChange={(e) => setLabDate(e.target.value)}
                className="re-input"
              />
            </div>

            <div className="re-adaptive-grid-2">
              <div className="space-y-1">
                <label htmlFor="lab-k" className="block text-sm font-semibold">
                  Potassium (mEq/L)
                </label>
                <input
                  id="lab-k"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={potassium}
                  onChange={(e) => setPotassium(e.target.value)}
                  placeholder="e.g., 4.7"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lab-p" className="block text-sm font-semibold">
                  Phosphorus (mg/dL)
                </label>
                <input
                  id="lab-p"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={phosphorus}
                  onChange={(e) => setPhosphorus(e.target.value)}
                  placeholder="e.g., 4.6"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lab-alb" className="block text-sm font-semibold">
                  Albumin (g/dL)
                </label>
                <input
                  id="lab-alb"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={albumin}
                  onChange={(e) => setAlbumin(e.target.value)}
                  placeholder="e.g., 4.0"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lab-hgb" className="block text-sm font-semibold">
                  Hemoglobin (g/dL)
                </label>
                <input
                  id="lab-hgb"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={hemoglobin}
                  onChange={(e) => setHemoglobin(e.target.value)}
                  placeholder="e.g., 11.2"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lab-egfr" className="block text-sm font-semibold">
                  eGFR (mL/min/1.73m²)
                </label>
                <input
                  id="lab-egfr"
                  type="number"
                  inputMode="decimal"
                  step="1"
                  value={egfr}
                  onChange={(e) => setEgfr(e.target.value)}
                  placeholder="e.g., 9"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lab-pth" className="block text-sm font-semibold">
                  PTH (pg/mL)
                </label>
                <input
                  id="lab-pth"
                  type="number"
                  inputMode="decimal"
                  step="1"
                  value={pth}
                  onChange={(e) => setPth(e.target.value)}
                  placeholder="e.g., 260"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lab-ktv" className="block text-sm font-semibold">
                  Dialysis Dose (Kt/V)
                </label>
                <input
                  id="lab-ktv"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={ktv}
                  onChange={(e) => setKtv(e.target.value)}
                  placeholder="e.g., 1.55"
                  className="re-input"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="lab-notes" className="block text-sm font-semibold">
                Notes (Optional)
              </label>
              <input
                id="lab-notes"
                type="text"
                value={labNotes}
                onChange={(e) => setLabNotes(e.target.value)}
                placeholder="e.g., Reviewed with dietitian"
                className="re-input"
              />
            </div>

            <button type="submit" className="re-btn-primary w-full text-base">
              Save Lab Report
            </button>
          </form>
        )}

        {/* Metric selector pills */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select lab chart metric">
          {LAB_METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setSelectedMetric(m.key)}
              aria-pressed={selectedMetric === m.key}
              className={
                selectedMetric === m.key
                  ? 're-btn-primary text-xs px-3 py-1.5'
                  : 're-btn-secondary text-xs px-3 py-1.5'
              }
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Trend Chart */}
        {labChartData.length === 0 ? (
          <p className="re-muted text-sm py-3">
            No {activeMetricDef.label} values logged yet. Add a monthly lab report above (or load
            Sample Data in Profile).
          </p>
        ) : (
          <div className="space-y-1">
            <p className="text-sm font-bold">
              {activeMetricDef.label} Trend ({activeMetricDef.unit})
            </p>
            <div className="w-full min-w-0" style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={labChartData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--re-chart-grid)" opacity={0.4} />
                  <XAxis dataKey="dateLabel" tick={{ fill: 'var(--re-text)', fontSize: 12 }} />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fill: 'var(--re-text)', fontSize: 12 }}
                    width={46}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--re-surface)',
                      borderColor: 'var(--re-border)',
                      color: 'var(--re-text)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={`${activeMetricDef.label} (${activeMetricDef.unit})`}
                    stroke="var(--re-chart-primary)"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Saved Lab Entries List */}
        {labsSortedDesc.length > 0 && (
          <div className="space-y-2 pt-1">
            <h3 className="text-base font-bold">Saved Reports ({labsSortedDesc.length})</h3>
            <ul className="space-y-2">
              {labsSortedDesc.map((entry) => (
                <li key={entry.id} className="re-surface-alt rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-base">{entry.date}</span>
                    <button
                      type="button"
                      onClick={() => deleteLabEntry(entry.id)}
                      aria-label={`Delete lab report from ${entry.date}`}
                      className="re-btn-secondary px-3 text-xs shrink-0"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <p className="text-xs font-medium leading-relaxed">
                    {entry.potassium !== null ? `K+: ${entry.potassium} mEq/L • ` : ''}
                    {entry.phosphorus !== null ? `Phos: ${entry.phosphorus} mg/dL • ` : ''}
                    {entry.albumin !== null ? `Alb: ${entry.albumin} g/dL • ` : ''}
                    {entry.hemoglobin !== null ? `Hgb: ${entry.hemoglobin} g/dL • ` : ''}
                    {entry.egfr !== null ? `eGFR: ${entry.egfr} • ` : ''}
                    {entry.pth !== null ? `PTH: ${entry.pth} pg/mL • ` : ''}
                    {entry.ktv !== null ? `Kt/V: ${entry.ktv}` : ''}
                  </p>
                  {entry.notes && <p className="re-muted text-xs">Note: {entry.notes}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Medication List */}
      <section className="re-card p-4 space-y-4" aria-labelledby="meds-heading">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Pill className="w-6 h-6 shrink-0" aria-hidden="true" />
            <h2 id="meds-heading" className="text-lg font-bold">
              Medication List ({state.medications.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowMedForm((v) => !v)}
            className="re-btn-soft text-sm px-3"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showMedForm ? 'Hide Form' : 'Add Med'}</span>
          </button>
        </div>

        {showMedForm && (
          <form onSubmit={handleAddMed} className="re-surface-alt rounded-xl p-3 space-y-3">
            <h3 className="font-bold text-base">Add Medication</h3>
            <div className="re-adaptive-grid-2">
              <div className="space-y-1">
                <label htmlFor="med-name" className="block text-sm font-semibold">
                  Medication Name
                </label>
                <input
                  id="med-name"
                  type="text"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="e.g., Sevelamer (Renvela)"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="med-dose" className="block text-sm font-semibold">
                  Strength / Dose
                </label>
                <input
                  id="med-dose"
                  type="text"
                  value={medDosage}
                  onChange={(e) => setMedDosage(e.target.value)}
                  placeholder="e.g., 800 mg (2 tablets)"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="med-sched" className="block text-sm font-semibold">
                  When You Take It
                </label>
                <input
                  id="med-sched"
                  type="text"
                  value={medSchedule}
                  onChange={(e) => setMedSchedule(e.target.value)}
                  placeholder="e.g., With every meal"
                  className="re-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="med-cat" className="block text-sm font-semibold">
                  Category
                </label>
                <select
                  id="med-cat"
                  value={medCategory}
                  onChange={(e) => setMedCategory(e.target.value as MedCategory)}
                  className="re-input"
                >
                  {MED_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label htmlFor="med-hold" className="flex items-center gap-3 cursor-pointer py-1">
              <input
                id="med-hold"
                type="checkbox"
                checked={holdOnDialysisDay}
                onChange={(e) => setHoldOnDialysisDay(e.target.checked)}
              />
              <span className="text-sm font-semibold">
                Care team asked me to hold or check before dialysis days
              </span>
            </label>

            <div className="space-y-1">
              <label htmlFor="med-notes" className="block text-sm font-semibold">
                Notes (Optional)
              </label>
              <input
                id="med-notes"
                type="text"
                value={medNotes}
                onChange={(e) => setMedNotes(e.target.value)}
                placeholder="e.g., Take with food"
                className="re-input"
              />
            </div>

            <button type="submit" className="re-btn-primary w-full text-base">
              Save Medication
            </button>
          </form>
        )}

        {state.medications.length === 0 ? (
          <p className="re-muted text-sm">
            No medications saved yet. Add your current list here so it is always ready for clinic
            or ER visits.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {state.medications.map((med) => (
              <li key={med.id} className="re-surface-alt rounded-xl p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-base break-words">{med.name}</p>
                    <p className="text-sm font-semibold">
                      {med.dosage} • {med.schedule}
                    </p>
                    <p className="re-muted text-xs">{med.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMedication(med.id)}
                    aria-label={`Remove ${med.name}`}
                    className="re-btn-secondary px-3 text-xs shrink-0"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
                {med.holdOnDialysisDay && (
                  <p className="text-xs font-bold flex items-center gap-1.5 pt-0.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Dialysis-day reminder: Check care-team hold instructions</span>
                  </p>
                )}
                {med.notes && <p className="re-muted text-xs">Note: {med.notes}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ER Giant-Text Emergency View Modal */}
      <ModalDialog
        open={erModalOpen}
        onClose={() => setErModalOpen(false)}
        title="EMERGENCY / ER SUMMARY"
        fullScreen
      >
        <div className="space-y-5 text-lg leading-snug">
          <div className="re-surface-alt rounded-xl p-4 space-y-2">
            <p className="text-sm font-bold uppercase tracking-wide re-muted">Patient &amp; Dialysis</p>
            <p className="text-2xl font-extrabold break-words">
              {state.profile.displayName || 'Name not entered yet'}
            </p>
            <p className="text-xl font-bold">
              Treatment:{' '}
              {state.profile.modality === 'HD' ? 'Hemodialysis (HD)' : 'Peritoneal Dialysis (PD)'}
            </p>
            {state.profile.accessType && (
              <div className="re-card p-3 mt-2">
                <p className="text-sm font-bold uppercase">Dialysis Access</p>
                <p className="text-xl font-extrabold break-words">{state.profile.accessType}</p>
              </div>
            )}
          </div>

          <div className="re-card p-4 space-y-1.5">
            <p className="text-sm font-bold uppercase re-muted">Allergies</p>
            <p className="text-xl font-extrabold break-words">
              {state.profile.allergies || 'None entered (check with patient)'}
            </p>
          </div>

          <div className="re-card p-4 space-y-2">
            <p className="text-sm font-bold uppercase re-muted">Contacts</p>
            <p className="text-lg font-bold break-words">
              Dialysis Clinic: {state.profile.dialysisCenterName || 'Not entered'}
              {state.profile.dialysisCenterPhone ? ` — ${state.profile.dialysisCenterPhone}` : ''}
            </p>
            <p className="text-lg font-bold break-words">
              Emergency Contact: {state.profile.emergencyContactName || 'Not entered'}
              {state.profile.emergencyContactPhone
                ? ` — ${state.profile.emergencyContactPhone}`
                : ''}
            </p>
          </div>

          <div className="re-card p-4 space-y-3">
            <p className="text-sm font-bold uppercase re-muted">
              Current Medications ({state.medications.length})
            </p>
            {state.medications.length === 0 ? (
              <p className="text-base re-muted">No medications listed.</p>
            ) : (
              <ul className="space-y-3">
                {state.medications.map((med) => (
                  <li key={med.id} className="re-surface-alt rounded-xl p-3">
                    <p className="text-xl font-extrabold break-words">{med.name}</p>
                    <p className="text-lg font-bold">
                      {med.dosage} — {med.schedule}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {latestLab && (
            <div className="re-card p-4 space-y-2">
              <p className="text-sm font-bold uppercase re-muted">
                Latest Labs ({latestLab.date})
              </p>
              <div className="space-y-1 text-lg font-bold">
                {latestLab.potassium !== null && <p>Potassium: {latestLab.potassium} mEq/L</p>}
                {latestLab.phosphorus !== null && <p>Phosphorus: {latestLab.phosphorus} mg/dL</p>}
                {latestLab.hemoglobin !== null && <p>Hemoglobin: {latestLab.hemoglobin} g/dL</p>}
                {latestLab.albumin !== null && <p>Albumin: {latestLab.albumin} g/dL</p>}
                {latestLab.egfr !== null && <p>eGFR: {latestLab.egfr} mL/min</p>}
                {latestLab.pth !== null && <p>PTH: {latestLab.pth} pg/mL</p>}
                {latestLab.ktv !== null && <p>Kt/V: {latestLab.ktv}</p>}
              </div>
            </div>
          )}

          <p className="re-muted text-xs">
            Personal patient-maintained logbook summary from RenalEase. Verify critical details with
            patient or dialysis clinic.
          </p>
        </div>
      </ModalDialog>
    </div>
  );
}
