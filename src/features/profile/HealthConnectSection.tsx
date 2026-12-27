import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, HeartHandshake, Info, RefreshCw, Smartphone } from 'lucide-react';
import {
  HealthConnect,
  HealthConnectAvailability,
  isNativeAndroid,
} from '../../native/plugins';
import { useRenalEase } from '../../store/RenalEaseContext';
import { formatWeight } from '../../store/calculations';

export function HealthConnectSection() {
  const { state, mergeHealthConnectSync } = useRenalEase();
  const { unitSystem } = state.profile;
  const nativeAndroid = isNativeAndroid();

  const [availability, setAvailability] = useState<HealthConnectAvailability>({
    available: false,
    status: nativeAndroid ? 'unavailable' : 'web',
    hasPermissions: false,
    grantedCount: 0,
    requiredCount: 5,
  });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    if (!nativeAndroid) {
      setAvailability({
        available: false,
        status: 'web',
        hasPermissions: false,
        grantedCount: 0,
        requiredCount: 5,
      });
      return;
    }
    try {
      const res = await HealthConnect.checkAvailability();
      setAvailability(res);
    } catch {
      setAvailability({
        available: false,
        status: 'unavailable',
        hasPermissions: false,
        grantedCount: 0,
        requiredCount: 5,
      });
    }
  }, [nativeAndroid]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const handleConnect = async () => {
    if (!nativeAndroid) {
      setFeedback('Health Connect works directly inside the RenalEase Android app on your phone.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const avail = await HealthConnect.checkAvailability();
      setAvailability(avail);
      if (!avail.available) {
        setFeedback(
          avail.status === 'update_required'
            ? 'Please install or update Google Health Connect from the Play Store, then try again.'
            : 'Health Connect is not available on this device.'
        );
        return;
      }
      const permRes = await HealthConnect.requestPermissions();
      await refreshStatus();
      if (permRes.granted) {
        setFeedback('Health Connect is connected. Tap "Sync Now" to pull the last 7 days.');
      } else {
        setFeedback(
          'Permissions were not fully enabled. You can allow Hydration, Weight, Blood Pressure, and Heart Rate in Health Connect.'
        );
      }
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Could not open Health Connect permissions.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (!nativeAndroid) {
      setFeedback('Sync Now runs locally on Android using Google Health Connect.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const syncData = await HealthConnect.syncFromHealthConnect();
      const counts = mergeHealthConnectSync(syncData);
      const totalNew =
        counts.newHydrations +
        counts.newWeights +
        counts.newBloodPressures +
        counts.newHeartRates;
      setFeedback(
        totalNew > 0
          ? `Synced ${counts.newHydrations} water, ${counts.newWeights} weight, ${counts.newBloodPressures} BP, and ${counts.newHeartRates} heart rate entries.`
          : 'Sync complete — everything from the last 7 days is already up to date.'
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Health Connect sync could not complete.'
      );
    } finally {
      setBusy(false);
    }
  };

  const latestWeight = state.syncedVitals.find((v) => v.type === 'weight');
  const latestBp = state.syncedVitals.find((v) => v.type === 'bp');
  const latestHr = state.syncedVitals.find((v) => v.type === 'heartRate');

  const statusBadgeText = !nativeAndroid
    ? 'Android App Only'
    : availability.hasPermissions
      ? 'Connected'
      : availability.status === 'update_required'
        ? 'Update Required'
        : availability.available
          ? 'Not Connected'
          : 'Unavailable';

  return (
    <section
      className="re-card p-4 space-y-4"
      aria-labelledby="health-connect-heading"
      data-testid="health-connect-card"
    >
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <HeartHandshake className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h2 id="health-connect-heading" className="text-lg font-bold break-words">
            Samsung Health &amp; Watch Sync
          </h2>
        </div>
        <span
          data-testid="health-connect-status"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold shrink-0"
          style={{
            backgroundColor: availability.hasPermissions
              ? 'var(--re-accent)'
              : 'var(--re-accent-soft)',
            color: availability.hasPermissions
              ? 'var(--re-accent-text)'
              : 'var(--re-accent-soft-text)',
            border: '2px solid var(--re-border)',
          }}
        >
          {availability.hasPermissions ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{statusBadgeText}</span>
        </span>
      </div>

      <p className="re-muted text-sm leading-relaxed">
        Locally bridges Samsung Health &amp; Galaxy Watch data through Google Health Connect on
        your phone—no cloud accounts or servers. Logging fluids in RenalEase also writes back to
        Samsung Health.
      </p>

      <div className="re-adaptive-grid-2">
        <button
          type="button"
          onClick={handleConnect}
          disabled={busy}
          data-testid="connect-health-connect-btn"
          className="re-btn-primary w-full text-sm"
        >
          <Smartphone className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{availability.hasPermissions ? 'Manage Permissions' : 'Connect Health Connect'}</span>
        </button>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={busy}
          data-testid="sync-health-connect-btn"
          className="re-btn-soft w-full text-sm"
        >
          <RefreshCw className={`w-5 h-5 shrink-0 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Sync Now</span>
        </button>
      </div>

      {feedback && (
        <p role="status" className="text-sm font-semibold break-words">
          {feedback}
        </p>
      )}

      {state.healthConnect.lastSyncedAt && (
        <div className="re-surface-alt rounded-xl p-3 space-y-1 text-xs">
          <p className="font-bold">
            Last Synced:{' '}
            {new Date(state.healthConnect.lastSyncedAt).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </p>
          {state.healthConnect.lastSyncSummary && (
            <p className="re-muted">{state.healthConnect.lastSyncSummary}</p>
          )}
          {(latestWeight || latestBp || latestHr) && (
            <p className="font-semibold pt-1">
              {latestWeight?.weightKg !== undefined
                ? `Weight: ${formatWeight(latestWeight.weightKg, unitSystem)}`
                : ''}
              {latestBp?.systolic !== undefined
                ? `${latestWeight ? ' • ' : ''}BP: ${latestBp.systolic}/${latestBp.diastolic}`
                : ''}
              {latestHr?.bpm !== undefined
                ? `${latestWeight || latestBp ? ' • ' : ''}Heart Rate: ${latestHr.bpm} bpm`
                : ''}
            </p>
          )}
        </div>
      )}

      {/* Plain-language 3-step Samsung Health setup guide */}
      <div className="re-surface-alt rounded-xl p-3.5 space-y-2">
        <h3 className="text-base font-bold">How to Link Samsung Health (3 Simple Steps)</h3>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm leading-relaxed">
          <li>
            Open <strong>Samsung Health</strong> on your phone.
          </li>
          <li>
            Tap the <strong>three dots (⋮) &gt; Settings &gt; Health Connect</strong>.
          </li>
          <li>
            Turn on <strong>Sync with Health Connect</strong> and allow{' '}
            <strong>Weight, Blood Pressure, Heart Rate, and Water</strong>.
          </li>
        </ol>
      </div>
    </section>
  );
}
