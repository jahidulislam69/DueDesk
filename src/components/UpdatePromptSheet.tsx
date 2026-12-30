import { ArrowDownToLine, Sparkles } from 'lucide-react';
import type { AppUpdateInfo } from '../services/updater';
import { BottomSheet } from './BottomSheet';

interface UpdatePromptSheetProps {
  update: AppUpdateInfo | null;
  onClose: () => void;
}

export function UpdatePromptSheet({ update, onClose }: UpdatePromptSheetProps) {
  if (!update) return null;

  const handleDownload = () => {
    const target = update.downloadUrl || update.releaseUrl;
    if (target) {
      window.open(target, '_blank', 'noopener,noreferrer');
    }
    onClose();
  };

  return (
    <BottomSheet
      open={Boolean(update)}
      onClose={onClose}
      title="New update available"
      subtitle={`v${update.currentVersion} → v${update.latestVersion}`}
    >
      <div className="space-y-4">
        <div
          className="rounded-2xl p-4 space-y-2"
          style={{
            backgroundColor: 'var(--accent-soft)',
            border: '1px solid var(--coming-border)',
          }}
        >
          <div
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold"
            style={{ color: 'var(--accent)' }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            What’s new in DueDesk v{update.latestVersion}
          </div>
          <p
            className="text-[13px] whitespace-pre-line leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          >
            {update.releaseNotes || 'Improvements and bug fixes.'}
          </p>
        </div>

        <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
          Do you want to download and install the new APK? Your existing tasks and Moodle URL stay safely on your phone.
        </p>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 rounded-xl text-[13.5px] font-semibold"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
          >
            Later
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl text-[14px] font-semibold text-white"
            style={{
              backgroundImage: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
            }}
          >
            <ArrowDownToLine className="w-4 h-4" />
            Update now
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
