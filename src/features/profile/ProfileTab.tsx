import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Scale,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';
import {
  fluidUnitLabel,
  formatFluidValue,
  formatWeightValue,
  lbsToKg,
  ozToMl,
  weightUnitLabel,
} from '../../store/calculations';
import { DisplayMode, Modality, UnitSystem } from '../../types';
import { exportDoctorVisitPdf, exportJsonBackup, exportLogsCsv } from './exporters';
import { HealthConnectSection } from './HealthConnectSection';
import { WatchQuickLogSection } from './WatchQuickLogSection';

export function ProfileTab() {
  const {
    state,
    updateProfile,
    updateTargets,
    setDisplayMode,
    setUnitSystem,
    setModality,
    loadSampleData,
    clearAllData,
    importJsonState,
  } = useRenalEase();

  const { profile, targets } = state;
  const { unitSystem } = profile;

  const [fluidInput, setFluidInput] = useState('');
  const [dryWeightInput, setDryWeightInput] = useState('');
  const [sodiumInput, setSodiumInput] = useState('');
  const [potassiumInput, setPotassiumInput] = useState('');
  const [phosphorusInput, setPhosphorusInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [targetsSavedNotice, setTargetsSavedNotice] = useState(false);

  const [nameInput, setNameInput] = useState(profile.displayName);
  const [accessInput, setAccessInput] = useState(profile.accessType);
  const [allergiesInput, setAllergiesInput] = useState(profile.allergies);
  const [centerName, setCenterName] = useState(profile.dialysisCenterName);
  const [centerPhone, setCenterPhone] = useState(profile.dialysisCenterPhone);
  const [ecName, setEcName] = useState(profile.emergencyContactName);
  const [ecPhone, setEcPhone] = useState(profile.emergencyContactPhone);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Keep form fields synced when unit system changes or sample data loads/clears
  useEffect(() => {
    setFluidInput(
      targets.dailyFluidMl !== null ? String(formatFluidValue(targets.dailyFluidMl, unitSystem)) : ''
    );
    setDryWeightInput(
      targets.dryWeightKg !== null ? String(formatWeightValue(targets.dryWeightKg, unitSystem)) : ''
    );
    setSodiumInput(targets.sodiumMg !== null ? String(targets.sodiumMg) : '');
    setPotassiumInput(targets.potassiumMg !== null ? String(targets.potassiumMg) : '');
    setPhosphorusInput(targets.phosphorusMg !== null ? String(targets.phosphorusMg) : '');
    setProteinInput(targets.proteinG !== null ? String(targets.proteinG) : '');
  }, [targets, unitSystem]);

  useEffect(() => {
    setNameInput(profile.displayName);
    setAccessInput(profile.accessType);
    setAllergiesInput(profile.allergies);
    setCenterName(profile.dialysisCenterName);
    setCenterPhone(profile.dialysisCenterPhone);
    setEcName(profile.emergencyContactName);
    setEcPhone(profile.emergencyContactPhone);
  }, [profile]);

  const parseOptional = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const flVal = parseOptional(fluidInput);
    const wtVal = parseOptional(dryWeightInput);

    updateTargets({
      dailyFluidMl:
        flVal !== null ? (unitSystem === 'imperial' ? ozToMl(flVal) : flVal) : null,
      dryWeightKg:
        wtVal !== null ? (unitSystem === 'imperial' ? lbsToKg(wtVal) : wtVal) : null,
      sodiumMg: parseOptional(sodiumInput),
      potassiumMg: parseOptional(potassiumInput),
      phosphorusMg: parseOptional(phosphorusInput),
      proteinG: parseOptional(proteinInput),
    });
    setTargetsSavedNotice(true);
    window.setTimeout(() => setTargetsSavedNotice(false), 3000);
  };

  const handleSavePersonalInfo = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: nameInput.trim(),
      accessType: accessInput.trim(),
      allergies: allergiesInput.trim(),
      dialysisCenterName: centerName.trim(),
      dialysisCenterPhone: centerPhone.trim(),
      emergencyContactName: ecName.trim(),
      emergencyContactPhone: ecPhone.trim(),
    });
    setProfileSavedNotice(true);
    window.setTimeout(() => setProfileSavedNotice(false), 3000);
  };

  const handlePdfExport = () => {
    exportDoctorVisitPdf(state);
    setPdfNotice('1-Page Doctor Visit PDF generated.');
    window.setTimeout(() => setPdfNotice(null), 4000);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = importJsonState(text);
      setImportStatus(result.ok ? 'Backup restored cleanly.' : result.error ?? 'Import failed.');
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <h1 id="main-heading" tabIndex={-1} className="text-2xl font-extrabold">
        Profile &amp; Export
      </h1>

      {/* Samsung Health & Galaxy Watch Health Connect Sync */}
      <HealthConnectSection />

      {/* Interactive Phone & Galaxy Watch Fluid Quick-Log Notification */}
      <WatchQuickLogSection />

      {/* Doctor Visit PDF, CSV, & JSON Backup */}
      <section className="re-card p-4 space-y-3" aria-labelledby="export-heading">
        <div className="flex items-center gap-2">
          <FileText className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="export-heading" className="text-lg font-bold">
            Doctor Visit Summary &amp; Backup
          </h2>
        </div>
        <p className="re-muted text-sm">
          Create a clean 1-page PDF for your nephrologist or renal dietitian, export a CSV
          spreadsheet, or back up all data locally.
        </p>

        <button
          type="button"
          onClick={handlePdfExport}
          data-testid="pdf-export-btn"
          className="re-btn-primary w-full text-base"
        >
          <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Export 1-Page &ldquo;Doctor Visit&rdquo; PDF</span>
        </button>

        {pdfNotice && (
          <p role="status" className="text-sm font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{pdfNotice}</span>
          </p>
        )}

        <div className="re-adaptive-grid-2">
          <button
            type="button"
            onClick={() => exportLogsCsv(state)}
            className="re-btn-secondary w-full text-sm"
          >
            <FileSpreadsheet className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportJsonBackup(state)}
            className="re-btn-secondary w-full text-sm"
          >
            <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>JSON Backup</span>
          </button>
        </div>

        <div className="space-y-1.5 pt-1">
          <input
            ref={fileInputRef}
            id="restore-json-input"
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            className="visually-hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="re-btn-soft w-full text-sm"
          >
            <Upload className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Restore from JSON Backup</span>
          </button>
          {importStatus && (
            <p role="status" className="text-sm font-semibold">
              {importStatus}
            </p>
          )}
        </div>
      </section>

      {/* Display Mode & Units */}
      <section className="re-card p-4 space-y-5" aria-labelledby="prefs-heading">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 shrink-0" style={{ color: 'var(--re-accent)' }} aria-hidden="true" />
          <h2 id="prefs-heading" className="text-lg font-extrabold">
            Units, Dialysis Type &amp; Appearance
          </h2>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold">Measurement Units</legend>
          <div className="re-segmented">
            {(
              [
                { value: 'imperial', label: 'US (oz & lbs)' },
                { value: 'metric', label: 'Metric (mL & kg)' },
              ] as { value: UnitSystem; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setUnitSystem(opt.value)}
                aria-pressed={unitSystem === opt.value}
                className="re-seg-btn text-sm"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold">Dialysis Type</legend>
          <div className="re-segmented">
            {(
              [
                { value: 'HD', label: 'Hemodialysis (HD)' },
                { value: 'PD', label: 'Peritoneal (PD)' },
              ] as { value: Modality; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setModality(opt.value)}
                aria-pressed={profile.modality === opt.value}
                className="re-seg-btn text-sm"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-bold flex items-center gap-1.5">
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Text Size &amp; High-Contrast Theme</span>
          </legend>
          <div className="space-y-2">
            {(
              [
                {
                  value: 'standard',
                  title: 'Standard Calm',
                  desc: 'Clean everyday layout with soft slate and teal accents',
                  bg: '#eff4f7',
                  card: '#ffffff',
                  accent: '#0b5d6b',
                },
                {
                  value: 'hc-dark',
                  title: 'Big Dark (Low Vision OLED)',
                  desc: 'Larger text, deep black background, crisp white copy & gold actions',
                  bg: '#000000',
                  card: '#12161e',
                  accent: '#ffd21e',
                },
                {
                  value: 'hc-light',
                  title: 'Big Light (Low Vision Paper)',
                  desc: 'Larger text, crisp white cards, deep ink text & royal blue actions',
                  bg: '#e7edf5',
                  card: '#ffffff',
                  accent: '#0038b8',
                },
              ] as {
                value: DisplayMode;
                title: string;
                desc: string;
                bg: string;
                card: string;
                accent: string;
              }[]
            ).map((opt) => {
              const selected = profile.displayMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDisplayMode(opt.value)}
                  aria-pressed={selected}
                  className={`w-full text-left p-3 rounded-xl flex items-center justify-between gap-3 ${
                    selected ? 're-btn-soft' : 're-btn-secondary'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      aria-hidden="true"
                      className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center p-1.5"
                      style={{
                        backgroundColor: opt.bg,
                        border: '2px solid var(--re-border-strong)',
                      }}
                    >
                      <span
                        className="w-full h-full rounded-md flex items-end justify-end p-0.5"
                        style={{ backgroundColor: opt.card }}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: opt.accent }}
                        />
                      </span>
                    </span>
                    <div className="min-w-0">
                      <span className="font-bold text-sm block leading-snug">{opt.title}</span>
                      <span className="re-muted text-xs block font-normal leading-snug mt-0.5">
                        {opt.desc}
                      </span>
                    </div>
                  </div>
                  {selected && (
                    <span className="re-badge re-badge-solid shrink-0">Active</span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      {/* Care-Team Targets Editor */}
      <section className="re-card p-4 space-y-3" aria-labelledby="targets-editor-heading">
        <h2 id="targets-editor-heading" className="text-lg font-bold">
          Care-Team Daily Targets
        </h2>
        <p className="re-muted text-sm">
          Enter only the exact targets given by your nephrologist or renal dietitian. Leave any
          field blank if you don&apos;t track a limit for it.
        </p>

        <form onSubmit={handleSaveTargets} className="space-y-3">
          <div className="re-adaptive-grid-2">
            <div className="space-y-1">
              <label htmlFor="prof-fluid" className="block text-sm font-semibold">
                Daily Fluid ({fluidUnitLabel(unitSystem)})
              </label>
              <input
                id="prof-fluid"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={fluidInput}
                onChange={(e) => setFluidInput(e.target.value)}
                placeholder="Blank = not set"
                className="re-input"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-dryweight" className="block text-sm font-semibold">
                Target Dry Weight ({weightUnitLabel(unitSystem)})
              </label>
              <input
                id="prof-dryweight"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={dryWeightInput}
                onChange={(e) => setDryWeightInput(e.target.value)}
                placeholder="Blank = not set"
                className="re-input"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-sodium" className="block text-sm font-semibold">
                Sodium / Salt (mg)
              </label>
              <input
                id="prof-sodium"
                type="number"
                inputMode="numeric"
                min="0"
                value={sodiumInput}
                onChange={(e) => setSodiumInput(e.target.value)}
                placeholder="Blank = not set"
                className="re-input"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-potassium" className="block text-sm font-semibold">
                Potassium (mg)
              </label>
              <input
                id="prof-potassium"
                type="number"
                inputMode="numeric"
                min="0"
                value={potassiumInput}
                onChange={(e) => setPotassiumInput(e.target.value)}
                placeholder="Blank = not set"
                className="re-input"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-phosphorus" className="block text-sm font-semibold">
                Phosphorus (mg)
              </label>
              <input
                id="prof-phosphorus"
                type="number"
                inputMode="numeric"
                min="0"
                value={phosphorusInput}
                onChange={(e) => setPhosphorusInput(e.target.value)}
                placeholder="Blank = not set"
                className="re-input"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-protein" className="block text-sm font-semibold">
                Daily Protein Goal (g)
              </label>
              <input
                id="prof-protein"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={proteinInput}
                onChange={(e) => setProteinInput(e.target.value)}
                placeholder="Blank = not set"
                className="re-input"
              />
            </div>
          </div>

          <button type="submit" className="re-btn-primary w-full text-base">
            Save Care-Team Targets
          </button>

          {targetsSavedNotice && (
            <p role="status" className="text-sm font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Targets updated.</span>
            </p>
          )}
        </form>
      </section>

      {/* Personal & ER Info */}
      <section className="re-card p-4 space-y-3" aria-labelledby="er-info-heading">
        <h2 id="er-info-heading" className="text-lg font-bold">
          Personal &amp; Emergency View Info
        </h2>
        <p className="re-muted text-sm">
          Shown in your giant-text ER Emergency View and on your Doctor Visit PDF. Stored only on
          this device.
        </p>

        <form onSubmit={handleSavePersonalInfo} className="space-y-3">
          <div className="re-adaptive-grid-2">
            <div className="space-y-1">
              <label htmlFor="prof-name" className="block text-sm font-semibold">
                Your Name
              </label>
              <input
                id="prof-name"
                type="text"
                autoComplete="name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Optional"
                className="re-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="prof-access" className="block text-sm font-semibold">
                Dialysis Access Site
              </label>
              <input
                id="prof-access"
                type="text"
                value={accessInput}
                onChange={(e) => setAccessInput(e.target.value)}
                placeholder="e.g., Left Arm Fistula (No BP)"
                className="re-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="prof-allergies" className="block text-sm font-semibold">
                Allergies
              </label>
              <input
                id="prof-allergies"
                type="text"
                value={allergiesInput}
                onChange={(e) => setAllergiesInput(e.target.value)}
                placeholder="e.g., Penicillin, Latex"
                className="re-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="prof-center" className="block text-sm font-semibold">
                Dialysis Clinic Name
              </label>
              <input
                id="prof-center"
                type="text"
                value={centerName}
                onChange={(e) => setCenterName(e.target.value)}
                placeholder="Clinic name"
                className="re-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="prof-center-phone" className="block text-sm font-semibold">
                Dialysis Clinic Phone
              </label>
              <input
                id="prof-center-phone"
                type="tel"
                value={centerPhone}
                onChange={(e) => setCenterPhone(e.target.value)}
                placeholder="(555) 000-0000"
                className="re-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="prof-ec-name" className="block text-sm font-semibold">
                Emergency Contact Name
              </label>
              <input
                id="prof-ec-name"
                type="text"
                value={ecName}
                onChange={(e) => setEcName(e.target.value)}
                placeholder="Contact name & relation"
                className="re-input"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="prof-ec-phone" className="block text-sm font-semibold">
                Emergency Contact Phone
              </label>
              <input
                id="prof-ec-phone"
                type="tel"
                value={ecPhone}
                onChange={(e) => setEcPhone(e.target.value)}
                placeholder="(555) 000-0000"
                className="re-input"
              />
            </div>
          </div>

          <button type="submit" className="re-btn-primary w-full text-base">
            Save Personal &amp; ER Details
          </button>

          {profileSavedNotice && (
            <p role="status" className="text-sm font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Personal details saved.</span>
            </p>
          )}
        </form>
      </section>

      {/* Sample Data & Clear All Data */}
      <section className="re-card p-4 space-y-3" aria-labelledby="demo-data-heading">
        <div className="flex items-center gap-2">
          <Database className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="demo-data-heading" className="text-lg font-bold">
            Sample Data &amp; Reset
          </h2>
        </div>
        <p className="re-muted text-sm">
          Want to preview charts, ER View, and the Doctor Visit PDF right away? Load realistic
          30-day sample data, or clear everything back to blank.
        </p>

        <div className="re-adaptive-grid-2">
          <button
            type="button"
            onClick={loadSampleData}
            data-testid="load-sample-data-btn"
            className="re-btn-soft w-full text-sm"
          >
            <Database className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Load Sample Data</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              data-testid="clear-all-data-btn"
              className="re-btn-secondary w-full text-sm"
            >
              <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Clear All Data</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                clearAllData();
                setConfirmClear(false);
              }}
              className="re-btn-primary w-full text-sm"
            >
              <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Confirm Clear All</span>
            </button>
          )}
        </div>
      </section>

      {/* Privacy & Legal Reminder */}
      <section className="re-surface-alt rounded-2xl p-4 space-y-1.5" aria-label="Privacy and legal notice">
        <p className="font-bold text-sm flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>100% Local-First Privacy</span>
        </p>
        <p className="re-muted text-xs leading-relaxed">
          All logs stay inside your browser&apos;s local storage on this device. RenalEase sends
          zero data to external servers and is a personal logbook only—never medical advice.
        </p>
      </section>
    </div>
  );
}
