import { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  BatteryWarning,
  Bug,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Moon,
  Shield,
  Sun,
  Upload,
} from 'lucide-react';
import { APP_VERSION } from '../config/release';
import {
  AnimatedBellIcon,
  AnimatedRefreshIcon,
} from '../components/AnimatedIcons';
import { formatDeadlineLabel } from '../engines/dateFormatter';
import { downloadBackupFile, parseBackupJson } from '../services/backup';
import { requestNotificationPermission, sendTestNotification } from '../services/notifications';
import {
  WORK_TYPE_META,
  type AppSettings,
  type LeadTimeConfig,
  type Task,
  type ThemeMode,
} from '../types/task';

interface SettingsScreenProps {
  settings: AppSettings;
  tasks: Task[];
  isSyncing: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSyncNow: (overrideUrl?: string) => void;
  onImportIcs: (icsText: string) => void;
  onRestoreBackup: (tasks: Task[], settingsPatch?: Partial<AppSettings>) => void;
  onShowToast: (message: string) => void;
  onOpenBugReport: () => void;
  onCheckUpdate: () => void;
  isCheckingUpdate: boolean;
}

const LEAD_KEYS: (keyof LeadTimeConfig)[] = [
  'handwritten',
  'computer_file',
  'forum_post',
  'timed_quiz',
  'campus_exam',
];

export function SettingsScreen({
  settings,
  tasks,
  isSyncing,
  onUpdateSettings,
  onSyncNow,
  onImportIcs,
  onRestoreBackup,
  onShowToast,
  onOpenBugReport,
  onCheckUpdate,
  isCheckingUpdate,
}: SettingsScreenProps) {
  const [urlDraft, setUrlDraft] = useState(settings.portalUrl);
  const [showUrl, setShowUrl] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const icsInputRef = useRef<HTMLInputElement>(null);

  const handleSaveAndSync = () => {
    const trimmed = urlDraft.trim();
    onUpdateSettings({ portalUrl: trimmed });
    if (trimmed) {
      onSyncNow(trimmed);
    } else {
      onShowToast('Portal URL cleared');
    }
  };

  const adjustLead = (key: keyof LeadTimeConfig, delta: number) => {
    const next = Math.max(0, Math.min(14, settings.leadTimes[key] + delta));
    onUpdateSettings({
      leadTimes: { ...settings.leadTimes, [key]: next },
    });
  };

  const handleBackupImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = parseBackupJson(text);
    if (!res.ok) {
      onShowToast(res.message);
    } else {
      onRestoreBackup(res.payload.tasks, res.payload.settings);
      onShowToast(`Restored ${res.payload.tasks.length} tasks from backup`);
    }
    e.target.value = '';
  };

  const handleIcsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportIcs(text);
    e.target.value = '';
  };

  const handleTestAlert = async () => {
    const granted = await requestNotificationPermission();
    if (granted !== settings.notificationsEnabled) {
      onUpdateSettings({ notificationsEnabled: granted });
    }
    const res = await sendTestNotification();
    if (res.denied) {
      onShowToast('Notifications are blocked — enable DueDesk in Android Settings');
    } else {
      onShowToast(
        res.sentNative
          ? 'Test notification sent!'
          : `Preview: ${res.preview.title} — ${res.preview.body}`
      );
    }
  };

  return (
    <div className="space-y-5 pb-4">
      <header className="pt-1">
        <h1 className="text-[24px] font-bold tracking-[-0.025em]">Settings</h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          All tasks live offline on your phone. No account required.
        </p>
      </header>

      {/* Portal Sync */}
      <section
        className="rounded-2xl p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[14.5px] font-semibold">Moodle Portal Sync</h2>
          {settings.lastSyncAt && (
            <span className="text-[11.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Last: {formatDeadlineLabel(settings.lastSyncAt)}
            </span>
          )}
        </div>

        <div className="relative">
          <input
            type={showUrl ? 'url' : 'password'}
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="Paste Moodle Export Calendar URL"
            className="w-full rounded-xl pl-3.5 pr-10 py-2.5 text-[13px] outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />
          <button
            type="button"
            onClick={() => setShowUrl((v) => !v)}
            aria-label={showUrl ? 'Hide URL' : 'Show URL'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1"
            style={{ color: 'var(--text-muted)' }}
          >
            {showUrl ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <p className="text-[11.5px] flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <Shield className="w-3.5 h-3.5 shrink-0" />
          Treat your calendar URL like a password. Stored locally on-device only.
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSaveAndSync}
            disabled={isSyncing}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13.5px] font-semibold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <AnimatedRefreshIcon className="w-4 h-4" active={isSyncing} />
            {isSyncing ? 'Syncing…' : 'Sync now'}
          </button>
          <button
            type="button"
            onClick={() => icsInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <FileUp className="w-4 h-4" />
            .ics
          </button>
          <input
            ref={icsInputRef}
            type="file"
            accept=".ics,text/calendar"
            onChange={handleIcsFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Lead Times */}
      <section
        className="rounded-2xl p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div>
          <h2 className="text-[14.5px] font-semibold">Lead times by work type</h2>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Controls when a task moves into “Do now” and sends its start reminder.
          </p>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {LEAD_KEYS.map((key) => (
            <div key={key} className="flex items-center justify-between py-2.5">
              <span className="text-[13.5px] font-medium">{WORK_TYPE_META[key].label}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustLead(key, -1)}
                  className="w-7 h-7 rounded-lg font-semibold text-[15px]"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
                >
                  −
                </button>
                <span className="w-12 text-center text-[13px] font-semibold tabular-nums">
                  {settings.leadTimes[key]}d
                </span>
                <button
                  type="button"
                  onClick={() => adjustLead(key, 1)}
                  className="w-7 h-7 rounded-lg font-semibold text-[15px]"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reminders & Quiet Hours */}
      <section
        className="rounded-2xl p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h2 className="text-[14.5px] font-semibold">Reminders &amp; Quiet hours</h2>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13.5px] font-medium">8:00 PM Daily Digest</div>
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Silent summary of what’s due in the next 3 days
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.digestEnabled}
            onClick={() => onUpdateSettings({ digestEnabled: !settings.digestEnabled })}
            className="w-11 h-6 rounded-full p-0.5 transition-colors"
            style={{
              backgroundColor: settings.digestEnabled ? 'var(--accent)' : 'var(--border-strong)',
            }}
          >
            <span
              className="block w-5 h-5 rounded-full bg-white transition-transform"
              style={{
                transform: settings.digestEnabled ? 'translateX(20px)' : 'translateX(0)',
              }}
            />
          </button>
        </div>

        <div
          className="rounded-xl px-3 py-2.5 text-[12.5px] flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>Quiet hours (shifted earlier)</span>
          <span className="font-semibold tabular-nums">12:00 AM – 7:00 AM</span>
        </div>

        <button
          type="button"
          onClick={handleTestAlert}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13.5px] font-semibold"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent)',
          }}
        >
          <AnimatedBellIcon className="w-4 h-4" loop />
          Send test notification
        </button>

        <div
          className="rounded-xl p-3 flex items-start gap-2.5 text-[12px]"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
        >
          <BatteryWarning className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--donow-dot)' }} />
          <div>
            <span className="font-semibold">Android battery tip:</span> Set DueDesk to{' '}
            <span className="font-medium">Unrestricted</span> in Android Battery settings so quiz alarms and background sync aren’t delayed.
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section
        className="rounded-2xl p-4 space-y-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h2 className="text-[14.5px] font-semibold">Appearance</h2>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--bg-subtle)' }}>
          {(
            [
              { mode: 'system', label: 'System', icon: null },
              { mode: 'light', label: 'Light', icon: Sun },
              { mode: 'dark', label: 'Dark', icon: Moon },
            ] as { mode: ThemeMode; label: string; icon: typeof Sun | null }[]
          ).map(({ mode, label, icon: Icon }) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdateSettings({ theme: mode })}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[13px] font-medium transition-all"
              style={
                settings.theme === mode
                  ? {
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      boxShadow: 'var(--shadow-card)',
                    }
                  : { color: 'var(--text-muted)' }
              }
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Backup & Restore */}
      <section
        className="rounded-2xl p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div>
          <h2 className="text-[14.5px] font-semibold">Backup &amp; Restore</h2>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Export a JSON file before reinstalling so manual tasks and overrides are never lost.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              downloadBackupFile(tasks, settings);
              onShowToast('Backup JSON downloaded');
            }}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleBackupImport}
            className="hidden"
          />
        </div>
      </section>

      {/* Updates & Bug Reporter */}
      <section
        className="rounded-2xl p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[14.5px] font-semibold">Updates &amp; Feedback</h2>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              DueDesk v{APP_VERSION} · Checks GitHub Releases automatically
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCheckUpdate}
            disabled={isCheckingUpdate}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <ArrowDownToLine className={`w-4 h-4 ${isCheckingUpdate ? 'animate-bounce' : ''}`} />
            {isCheckingUpdate ? 'Checking…' : 'Check updates'}
          </button>

          <button
            type="button"
            onClick={onOpenBugReport}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--urgent-bg)', color: 'var(--urgent-text)' }}
          >
            <Bug className="w-4 h-4" />
            Report a bug
          </button>
        </div>
      </section>
    </div>
  );
}
