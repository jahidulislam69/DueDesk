import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Bug, Check, Copy, ExternalLink, ShieldCheck } from 'lucide-react';
import { APP_VERSION, GITHUB_NEW_ISSUE_URL } from '../config/release';
import type { AppSettings, Task } from '../types/task';
import { BottomSheet } from './BottomSheet';

interface BugReportSheetProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  tasks: Task[];
  onShowToast: (msg: string) => void;
}

type BugCategory = 'Moodle Sync' | 'Notifications' | 'UI / Layout' | 'Other';
const CATEGORIES: BugCategory[] = ['Moodle Sync', 'Notifications', 'UI / Layout', 'Other'];

export function BugReportSheet({
  open,
  onClose,
  settings,
  tasks,
  onShowToast,
}: BugReportSheetProps) {
  const [category, setCategory] = useState<BugCategory>('Notifications');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [copied, setCopied] = useState(false);

  const buildMarkdownBody = () => {
    const lines = [
      `### Category`,
      category,
      ``,
      `### What happened`,
      details.trim() || '_No extra details provided._',
    ];

    if (includeDiagnostics) {
      lines.push(
        ``,
        `### App diagnostics (safe — no portal URL included)`,
        `- **App version:** v${APP_VERSION}`,
        `- **Platform:** ${Capacitor.getPlatform()} (${Capacitor.isNativePlatform() ? 'APK' : 'Web'})`,
        `- **Tasks stored:** ${tasks.length}`,
        `- **Portal connected:** ${settings.portalUrl ? 'Yes' : 'No'}`,
        `- **Last sync status:** ${settings.lastSyncStatus ?? 'never'}`,
        `- **Notifications enabled:** ${settings.notificationsEnabled ? 'Yes' : 'No'}`
      );
    }

    return lines.join('\n');
  };

  const handleOpenGitHub = (e: React.FormEvent) => {
    e.preventDefault();
    const title = `[${category}] ${summary.trim() || 'Bug report'}`;
    const body = buildMarkdownBody();
    const url = `${GITHUB_NEW_ISSUE_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=bug`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onShowToast('Opened pre-filled bug report on GitHub');
    setSummary('');
    setDetails('');
    onClose();
  };

  const handleCopy = async () => {
    const full = `**${summary.trim() || category}**\n\n${buildMarkdownBody()}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      onShowToast('Bug report copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onShowToast('Could not copy to clipboard');
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Report a bug"
      subtitle="Sends straight to GitHub Issues · never shares your private Moodle URL"
    >
      <form onSubmit={handleOpenGitHub} className="space-y-4">
        <div>
          <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Area
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-all"
                  style={
                    active
                      ? { backgroundColor: 'var(--accent)', color: '#FFFFFF' }
                      : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }
                  }
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Short summary
          </label>
          <input
            type="text"
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="e.g. Quiz reminder fired late on Samsung"
            className="w-full rounded-xl px-3.5 py-2.5 text-[14px] outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            What happened?
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Steps to reproduce or what you expected…"
            className="w-full rounded-xl p-3 text-[13.5px] outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />
        </div>

        <label
          className="flex items-start gap-2.5 rounded-xl p-3 text-[12px] cursor-pointer"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
        >
          <input
            type="checkbox"
            checked={includeDiagnostics}
            onChange={(e) => setIncludeDiagnostics(e.target.checked)}
            className="mt-0.5 accent-indigo-600"
          />
          <span className="flex-1">
            <span className="font-semibold inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--success-text)' }} />
              Include safe diagnostics
            </span>{' '}
            (v{APP_VERSION}, platform, sync status — never your Moodle URL).
          </span>
        </label>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            Copy
          </button>
          <button
            type="submit"
            disabled={!summary.trim()}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl text-[14px] font-semibold text-white disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Bug className="w-4 h-4" />
            Submit on GitHub
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
