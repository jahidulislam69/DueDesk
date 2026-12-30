import { useState } from 'react';
import { ArrowRight, Bell, CheckCircle2, Link2 } from 'lucide-react';
import { DueDeskLogo } from './AnimatedIcons';
import { requestNotificationPermission, sendTestNotification } from '../services/notifications';

interface OnboardingFlowProps {
  onComplete: (opts: {
    portalUrl: string;
    notificationsEnabled: boolean;
  }) => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [portalUrl, setPortalUrl] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [testPreview, setTestPreview] = useState<{ title: string; body: string } | null>(null);

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationsEnabled(granted);
    setStep(3);
  };

  const handleSendTest = async () => {
    const res = await sendTestNotification();
    setTestPreview(res.preview);
  };

  return (
    <div
      className="min-h-dvh flex flex-col justify-between px-6 py-10 max-w-[480px] mx-auto"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Top progress dots */}
      <div>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <DueDeskLogo className="w-9 h-9" />
            <span className="text-[17px] font-bold tracking-[-0.02em]">DueDesk</span>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: step === n ? '22px' : '6px',
                  backgroundColor: step >= n ? 'var(--accent)' : 'var(--border-strong)',
                }}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Link2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-[24px] font-bold tracking-[-0.025em] leading-tight">
                Never miss a quiz or submission again.
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Paste your WUB Moodle calendar export URL so deadlines sync directly to your phone — no portal password needed.
              </p>
            </div>

            <div
              className="rounded-2xl p-4 space-y-2 text-[13px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <div className="font-semibold text-[12px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                How to get your Moodle URL
              </div>
              <ol className="list-decimal list-inside space-y-1">
                <li>Log in to elearning.org.bd and open Calendar</li>
                <li>Tap Export calendar → Events related to courses</li>
                <li>Tap Get URL address and paste it below</li>
              </ol>
            </div>

            <input
              type="url"
              value={portalUrl}
              onChange={(e) => setPortalUrl(e.target.value)}
              placeholder="https://elearning.org.bd/calendar/export_execute.php?..."
              className="w-full rounded-xl px-3.5 py-3 text-[13.5px] outline-none"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--donow-bg)', color: 'var(--donow-text)' }}
            >
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-[24px] font-bold tracking-[-0.025em] leading-tight">
                Reminders timed by how long work takes.
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Handwritten assignments nudge you 3 days early. 10-minute Moodle quizzes alert you 1 hour and 10 minutes before opening. Quiet hours stay silent from 12 AM to 7 AM.
              </p>
            </div>

            <div
              className="rounded-2xl p-4 space-y-2.5 text-[13px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Handwritten</span>
                <span className="font-medium">3d, 1d &amp; morning of</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Timed online quiz</span>
                <span className="font-medium">1d, 1h &amp; 10m before open</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Daily digest</span>
                <span className="font-medium">Silent summary at 8 PM</span>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 animate-fade-in">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' }}
            >
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-[24px] font-bold tracking-[-0.025em] leading-tight">
                Let’s send a quick test alert.
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Every notification tells you what is due, when, and what to do now — with one-tap Done and Snooze actions.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSendTest}
              className="w-full py-3 rounded-xl text-[14px] font-semibold transition-all"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent)',
                border: '1px solid var(--accent)',
              }}
            >
              Send test notification
            </button>

            {testPreview && (
              <div
                className="rounded-2xl p-4 space-y-1.5 animate-fade-in"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  <span className="font-semibold" style={{ color: 'var(--accent)' }}>DueDesk · now</span>
                  <span>Reminders</span>
                </div>
                <div className="text-[14px] font-semibold">{testPreview.title}</div>
                <div className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>{testPreview.body}</div>
                <div className="pt-2 flex gap-3 text-[12px] font-semibold" style={{ color: 'var(--accent)' }}>
                  <span>Done</span>
                  <span>Snooze 1h</span>
                  <span>Snooze to 8 PM</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom CTAs */}
      <div className="space-y-2.5 pt-8">
        {step === 1 && (
          <>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-[15px] font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {portalUrl.trim() ? 'Connect & Continue' : 'Skip for now'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="w-full py-3.5 rounded-2xl text-[15px] font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Enable notifications
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="w-full py-2.5 text-[13.5px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Not now
            </button>
          </>
        )}

        {step === 3 && (
          <button
            type="button"
            onClick={() =>
              onComplete({
                portalUrl: portalUrl.trim(),
                notificationsEnabled,
              })
            }
            className="w-full py-3.5 rounded-2xl text-[15px] font-semibold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Open DueDesk
          </button>
        )}
      </div>
    </div>
  );
}
