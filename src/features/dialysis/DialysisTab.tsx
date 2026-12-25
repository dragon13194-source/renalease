import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Plus, Trash2 } from 'lucide-react';
import { useRenalEase } from '../../store/RenalEaseContext';
import {
  computeHdWeightChangeKg,
  computePdNetUfMl,
  formatFluid,
  formatWeight,
  formatWeightValue,
  getOffsetDateKey,
  weightUnitLabel,
} from '../../store/calculations';
import { SessionWizard } from './SessionWizard';

export function DialysisTab() {
  const { state, setModality, deleteDialysisSession } = useRenalEase();
  const { modality, unitSystem } = state.profile;
  const [wizardOpen, setWizardOpen] = useState(false);

  const cutoff30 = getOffsetDateKey(-30);

  const modalitySessions = useMemo(
    () =>
      state.dialysisSessions
        .filter((s) => s.modality === modality)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.dialysisSessions, modality]
  );

  const recent30Asc = useMemo(
    () =>
      modalitySessions
        .filter((s) => s.date >= cutoff30)
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date)),
    [modalitySessions, cutoff30]
  );

  const weightChartData = useMemo(() => {
    return recent30Asc
      .filter((s) => s.preWeightKg !== undefined || s.postWeightKg !== undefined)
      .map((s) => ({
        dateLabel: s.date.slice(5),
        preWeight:
          s.preWeightKg !== undefined ? formatWeightValue(s.preWeightKg, unitSystem) : undefined,
        postWeight:
          s.postWeightKg !== undefined ? formatWeightValue(s.postWeightKg, unitSystem) : undefined,
      }));
  }, [recent30Asc, unitSystem]);

  const bpChartData = useMemo(() => {
    return recent30Asc
      .filter((s) => s.preSystolic !== undefined || s.postSystolic !== undefined)
      .map((s) => ({
        dateLabel: s.date.slice(5),
        preSys: s.preSystolic,
        preDia: s.preDiastolic,
        postSys: s.postSystolic,
        postDia: s.postDiastolic,
      }));
  }, [recent30Asc]);

  const dryWeightDisplay =
    state.targets.dryWeightKg !== null
      ? formatWeightValue(state.targets.dryWeightKg, unitSystem)
      : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 id="main-heading" tabIndex={-1} className="text-2xl font-extrabold">
          Dialysis Log
        </h1>
        {!wizardOpen && (
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="re-btn-primary text-sm"
          >
            <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{modality === 'HD' ? 'Log HD Session' : 'Log PD Exchange'}</span>
          </button>
        )}
      </div>

      {/* Modality Toggle */}
      <section className="re-card p-3 space-y-2" aria-label="Dialysis type switcher">
        <p className="text-xs font-bold re-muted uppercase tracking-wide">Dialysis Type</p>
        <div className="re-adaptive-grid-2">
          <button
            type="button"
            onClick={() => setModality('HD')}
            aria-pressed={modality === 'HD'}
            className={modality === 'HD' ? 're-btn-primary w-full text-sm' : 're-btn-secondary w-full text-sm'}
          >
            Hemodialysis (HD)
          </button>
          <button
            type="button"
            onClick={() => setModality('PD')}
            aria-pressed={modality === 'PD'}
            className={modality === 'PD' ? 're-btn-primary w-full text-sm' : 're-btn-secondary w-full text-sm'}
          >
            Peritoneal (PD)
          </button>
        </div>
      </section>

      {/* 3-Step Session Wizard */}
      {wizardOpen && (
        <SessionWizard
          onComplete={() => setWizardOpen(false)}
          onCancel={() => setWizardOpen(false)}
        />
      )}

      {/* 30-Day Weight vs Dry Weight Chart */}
      <section className="re-card p-4 space-y-3" aria-labelledby="weight-chart-heading">
        <div>
          <h2 id="weight-chart-heading" className="text-lg font-bold">
            30-Day Weight vs. Dry Weight ({weightUnitLabel(unitSystem)})
          </h2>
          <p className="re-muted text-xs">
            {dryWeightDisplay !== null
              ? `Target Dry Weight: ${dryWeightDisplay} ${weightUnitLabel(unitSystem)} (dashed line)`
              : 'Set your care team target dry weight in Profile to show a reference line.'}
          </p>
        </div>

        {weightChartData.length === 0 ? (
          <p className="re-muted text-sm py-4">
            Log a {modality} session with weights (or load Sample Data in Profile) to see your
            30-day weight graph.
          </p>
        ) : (
          <div className="w-full min-w-0" style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightChartData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--re-chart-grid)" opacity={0.4} />
                <XAxis dataKey="dateLabel" tick={{ fill: 'var(--re-text)', fontSize: 12 }} />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: 'var(--re-text)', fontSize: 12 }}
                  width={48}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--re-surface)',
                    borderColor: 'var(--re-border)',
                    color: 'var(--re-text)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {dryWeightDisplay !== null && (
                  <ReferenceLine
                    y={dryWeightDisplay}
                    stroke="var(--re-chart-tertiary)"
                    strokeDasharray="6 4"
                    strokeWidth={2}
                    label={{
                      value: `Dry ${dryWeightDisplay}`,
                      fill: 'var(--re-text)',
                      fontSize: 11,
                      position: 'insideTopRight',
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="preWeight"
                  name={modality === 'HD' ? 'Before (Pre)' : 'Weight'}
                  stroke="var(--re-chart-primary)"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  connectNulls
                />
                {modality === 'HD' && (
                  <Line
                    type="monotone"
                    dataKey="postWeight"
                    name="After (Post)"
                    stroke="var(--re-chart-secondary)"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    connectNulls
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 30-Day Blood Pressure Chart */}
      <section className="re-card p-4 space-y-3" aria-labelledby="bp-chart-heading">
        <div>
          <h2 id="bp-chart-heading" className="text-lg font-bold">
            30-Day Blood Pressure Trend (mmHg)
          </h2>
          <p className="re-muted text-xs">
            Tracks logged top (systolic) and bottom (diastolic) numbers over time.
          </p>
        </div>

        {bpChartData.length === 0 ? (
          <p className="re-muted text-sm py-4">
            No blood pressure readings logged in the last 30 days for {modality}.
          </p>
        ) : (
          <div className="w-full min-w-0" style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bpChartData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--re-chart-grid)" opacity={0.4} />
                <XAxis dataKey="dateLabel" tick={{ fill: 'var(--re-text)', fontSize: 12 }} />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: 'var(--re-text)', fontSize: 12 }}
                  width={44}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--re-surface)',
                    borderColor: 'var(--re-border)',
                    color: 'var(--re-text)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="preSys"
                  name={modality === 'HD' ? 'Pre Systolic' : 'Systolic'}
                  stroke="var(--re-chart-primary)"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="preDia"
                  name={modality === 'HD' ? 'Pre Diastolic' : 'Diastolic'}
                  stroke="var(--re-chart-secondary)"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  dot={{ r: 3 }}
                  connectNulls
                />
                {modality === 'HD' && (
                  <Line
                    type="monotone"
                    dataKey="postSys"
                    name="Post Systolic"
                    stroke="var(--re-chart-tertiary)"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                    connectNulls
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Session History */}
      <section className="re-card p-4 space-y-3" aria-labelledby="history-heading">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="history-heading" className="text-lg font-bold">
            Recent {modality} Entries ({modalitySessions.length})
          </h2>
        </div>

        {modalitySessions.length === 0 ? (
          <p className="re-muted text-sm">
            No {modality} sessions logged yet. Tap &ldquo;Log {modality === 'HD' ? 'HD Session' : 'PD Exchange'}&rdquo; above to add one.
          </p>
        ) : (
          <ul className="space-y-3">
            {modalitySessions.slice(0, 15).map((ses) => {
              const hdDelta = computeHdWeightChangeKg(ses.preWeightKg, ses.postWeightKg);
              const pdNet =
                ses.netUfMl !== undefined
                  ? ses.netUfMl
                  : computePdNetUfMl(ses.fillVolumeMl, ses.drainVolumeMl);

              return (
                <li key={ses.id} className="re-surface-alt rounded-xl p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <p className="font-bold text-base">
                        {ses.date}
                        {ses.modality === 'PD' && ses.exchangeTime ? ` • ${ses.exchangeTime}` : ''}
                      </p>
                      {ses.modality === 'HD' ? (
                        <p className="text-sm">
                          {ses.durationMinutes ? `${ses.durationMinutes} min` : 'HD Session'}
                          {ses.ufRemovedMl !== undefined
                            ? ` • Fluid Removed (UF): ${formatFluid(ses.ufRemovedMl, unitSystem)}`
                            : ''}
                        </p>
                      ) : (
                        <p className="text-sm">
                          {ses.solutionStrength ? `${ses.solutionStrength} Solution` : 'PD Exchange'}
                          {pdNet !== null
                            ? ` • Net Fluid Removed (UF): ${pdNet >= 0 ? '+' : ''}${formatFluid(pdNet, unitSystem)}`
                            : ''}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteDialysisSession(ses.id)}
                      aria-label={`Delete ${ses.modality} session on ${ses.date}`}
                      className="re-btn-secondary px-3 text-xs shrink-0"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="text-xs space-y-1">
                    {ses.modality === 'HD' && (
                      <>
                        {(ses.preWeightKg !== undefined || ses.postWeightKg !== undefined) && (
                          <p>
                            Weights: Before{' '}
                            {ses.preWeightKg !== undefined
                              ? formatWeight(ses.preWeightKg, unitSystem)
                              : '—'}{' '}
                            → After{' '}
                            {ses.postWeightKg !== undefined
                              ? formatWeight(ses.postWeightKg, unitSystem)
                              : '—'}
                            {hdDelta !== null ? ` (Change: ${formatWeight(hdDelta, unitSystem)})` : ''}
                          </p>
                        )}
                        {(ses.preSystolic !== undefined || ses.postSystolic !== undefined) && (
                          <p>
                            BP: Before {ses.preSystolic ?? '—'}/{ses.preDiastolic ?? '—'} → After{' '}
                            {ses.postSystolic ?? '—'}/{ses.postDiastolic ?? '—'} mmHg
                          </p>
                        )}
                        {ses.accessSiteCheck && (
                          <p>
                            Access Site: <span className="capitalize">{ses.accessSiteCheck.replace('-', ' ')}</span>
                            {ses.accessSiteNote ? ` — ${ses.accessSiteNote}` : ''}
                          </p>
                        )}
                      </>
                    )}

                    {ses.modality === 'PD' && (
                      <>
                        {(ses.fillVolumeMl !== undefined || ses.drainVolumeMl !== undefined) && (
                          <p>
                            Fill:{' '}
                            {ses.fillVolumeMl !== undefined
                              ? formatFluid(ses.fillVolumeMl, unitSystem)
                              : '—'}{' '}
                            • Drain:{' '}
                            {ses.drainVolumeMl !== undefined
                              ? formatFluid(ses.drainVolumeMl, unitSystem)
                              : '—'}
                          </p>
                        )}
                        {ses.effluentClarity && (
                          <p>
                            Drain Liquid (Effluent):{' '}
                            <span className="capitalize">{ses.effluentClarity.replace('-', ' ')}</span>
                          </p>
                        )}
                        {ses.preSystolic !== undefined && (
                          <p>
                            BP: {ses.preSystolic}/{ses.preDiastolic ?? '—'} mmHg
                          </p>
                        )}
                      </>
                    )}

                    {ses.symptoms.length > 0 && (
                      <p className="font-semibold">How you felt: {ses.symptoms.join(', ')}</p>
                    )}
                    {ses.notes && <p className="re-muted">Note: {ses.notes}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
