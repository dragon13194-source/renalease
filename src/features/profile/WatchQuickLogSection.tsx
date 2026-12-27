import { useEffect, useState } from 'react';
import { Bell, BellOff, CheckCircle2, Send, Watch } from 'lucide-react';
import { isNativeAndroid, QuickLogNotification } from '../../native/plugins';
import { useRenalEase } from '../../store/RenalEaseContext';
import { fluidUnitLabel } from '../../store/calculations';

export function WatchQuickLogSection() {
  const { state, updateWatchQuickLog } = useRenalEase();
  const { unitSystem } = state.profile;
  const { pinned, reminderIntervalHours, presetsOz, presetsMl } = state.watchQuickLog;
  const nativeAndroid = isNativeAndroid();

  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [p3, setP3] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const active = unitSystem === 'imperial' ? presetsOz : presetsMl;
    setP1(String(active[0]));
    setP2(String(active[1]));
    setP3(String(active[2]));
  }, [unitSystem, presetsOz, presetsMl]);

  const ensureNotificationPermission = async (): Promise<boolean> => {
    if (!nativeAndroid) return true;
    try {
      const check = await QuickLogNotification.checkPermission();
      if (check.granted) return true;
      const req = await QuickLogNotification.requestPermission();
      return req.granted;
    } catch {
      return false;
    }
  };

  const handleTogglePin = async () => {
    const nextPinned = !pinned;
    if (nextPinned && nativeAndroid) {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        setFeedback(
          'Notification permission is required so Quick-Log buttons appear on your phone and Galaxy Watch.'
        );
        return;
      }
    }
    updateWatchQuickLog({ pinned: nextPinned });
    setFeedback(
      nextPinned
        ? nativeAndroid
          ? 'Quick-Log notification pinned to your phone shade and paired Galaxy Watch.'
          : 'Pinned setting saved (activates on Android phone & Galaxy Watch).'
        : 'Pinned Quick-Log notification turned off.'
    );
  };

  const handleIntervalChange = async (hours: 0 | 2 | 3) => {
    if (hours > 0 && nativeAndroid) {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        setFeedback('Please allow notifications to enable daytime fluid reminders.');
        return;
      }
    }
    updateWatchQuickLog({ reminderIntervalHours: hours });
    setFeedback(
      hours === 0
        ? 'Scheduled daytime reminders turned off.'
        : `Gentle daytime reminder set for every ${hours} hours (8 AM – 8 PM).`
    );
  };

  const handleSavePresets = (e: React.FormEvent) => {
    e.preventDefault();
    const n1 = Number(p1);
    const n2 = Number(p2);
    const n3 = Number(p3);
    if (
      !Number.isFinite(n1) ||
      n1 <= 0 ||
      !Number.isFinite(n2) ||
      n2 <= 0 ||
      !Number.isFinite(n3) ||
      n3 <= 0
    ) {
      setFeedback('Please enter 3 positive numbers for your quick-add buttons.');
      return;
    }
    if (unitSystem === 'imperial') {
      updateWatchQuickLog({ presetsOz: [n1, n2, n3] });
    } else {
      updateWatchQuickLog({ presetsMl: [Math.round(n1), Math.round(n2), Math.round(n3)] });
    }
    setFeedback(
      `Quick-Log buttons updated to +${n1}, +${n2}, and +${n3} ${fluidUnitLabel(unitSystem)}.`
    );
  };

  const handleSendTest = async () => {
    if (!nativeAndroid) {
      setFeedback(
        'Test Watch Notification runs inside the RenalEase Android app and forwards to your paired Galaxy Watch.'
      );
      return;
    }
    const granted = await ensureNotificationPermission();
    if (!granted) {
      setFeedback('Please allow notifications first so the test alert can reach your watch.');
      return;
    }
    try {
      const res = await QuickLogNotification.sendTestNotification();
      setFeedback(
        res.sent
          ? 'Test notification sent! Check your phone shade or Galaxy Watch and tap any + button.'
          : 'Could not post test notification. Check Android notification settings for RenalEase.'
      );
    } catch {
      setFeedback('Could not send test notification right now.');
    }
  };

  const unit = fluidUnitLabel(unitSystem);

  return (
    <section
      className="re-card p-4 space-y-4"
      aria-labelledby="watch-quicklog-heading"
      data-testid="watch-quicklog-card"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Watch
          className="w-5 h-5 shrink-0"
          style={{ color: 'var(--re-accent)' }}
          aria-hidden="true"
        />
        <h2 id="watch-quicklog-heading" className="text-lg font-extrabold break-words">
          Watch &amp; Phone Quick-Log
        </h2>
      </div>

      <p className="re-muted text-sm leading-relaxed">
        Log drinks right from your Android notification shade or paired Galaxy Watch without
        opening the app. Every tap updates your daily running total immediately.
      </p>

      {/* Pin Notification Toggle */}
      <button
        type="button"
        onClick={handleTogglePin}
        aria-pressed={pinned}
        data-testid="pin-quicklog-toggle"
        className={pinned ? 're-btn-primary w-full text-base' : 're-btn-secondary w-full text-base'}
      >
        {pinned ? (
          <Bell className="w-5 h-5 shrink-0" aria-hidden="true" />
        ) : (
          <BellOff className="w-5 h-5 shrink-0" aria-hidden="true" />
        )}
        <span>Pin Quick-Log Notification: {pinned ? 'ON' : 'OFF'}</span>
      </button>

      {/* Scheduled Daytime Reminder Intervals */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">
          Daytime Reminder Interval <span className="re-muted font-normal">(8 AM – 8 PM)</span>
        </legend>
        <div className="re-adaptive-grid-2">
          {(
            [
              { hours: 0, label: 'Off' },
              { hours: 2, label: 'Every 2 Hours' },
              { hours: 3, label: 'Every 3 Hours' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.hours}
              type="button"
              onClick={() => handleIntervalChange(opt.hours)}
              aria-pressed={reminderIntervalHours === opt.hours}
              className={
                reminderIntervalHours === opt.hours
                  ? 're-btn-primary w-full text-sm'
                  : 're-btn-secondary w-full text-sm'
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* 3 Customizable Quick-Add Button Amounts */}
      <form onSubmit={handleSavePresets} className="re-surface-alt rounded-xl p-3 space-y-3">
        <h3 className="text-sm font-bold">3 Quick-Add Notification Buttons ({unit})</h3>
        <div className="re-adaptive-grid-2">
          <div className="space-y-1">
            <label htmlFor="ql-preset-1" className="block text-xs font-semibold">
              Button 1 ({unit})
            </label>
            <input
              id="ql-preset-1"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.5"
              value={p1}
              onChange={(e) => setP1(e.target.value)}
              className="re-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ql-preset-2" className="block text-xs font-semibold">
              Button 2 ({unit})
            </label>
            <input
              id="ql-preset-2"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.5"
              value={p2}
              onChange={(e) => setP2(e.target.value)}
              className="re-input"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ql-preset-3" className="block text-xs font-semibold">
              Button 3 ({unit})
            </label>
            <input
              id="ql-preset-3"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.5"
              value={p3}
              onChange={(e) => setP3(e.target.value)}
              className="re-input"
            />
          </div>
        </div>
        <button type="submit" className="re-btn-soft w-full text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Save Quick-Add Buttons</span>
        </button>
      </form>

      {/* Send Test Notification to Watch */}
      <button
        type="button"
        onClick={handleSendTest}
        data-testid="send-test-watch-btn"
        className="re-btn-primary w-full text-base"
      >
        <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>Send Test Notification to Watch</span>
      </button>

      {feedback && (
        <p role="status" className="text-sm font-semibold break-words">
          {feedback}
        </p>
      )}
    </section>
  );
}
