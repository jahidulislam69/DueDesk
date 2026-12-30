import type { AppSettings, BackupPayload, Task } from '../types/task';

export function createBackupJson(
  tasks: Task[],
  settings: AppSettings,
  includePortalUrl = false
): string {
  const safeSettings = { ...settings };
  if (!includePortalUrl) {
    safeSettings.portalUrl = '';
  }

  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    settings: safeSettings,
  };

  return JSON.stringify(payload, null, 2);
}

export function downloadBackupFile(tasks: Task[], settings: AppSettings): void {
  const json = createBackupJson(tasks, settings, false);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `duedesk-backup-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseBackupJson(raw: string): { ok: true; payload: BackupPayload } | { ok: false; message: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<BackupPayload>;
    if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.tasks)) {
      return { ok: false, message: 'This file is not a valid DueDesk v1 backup.' };
    }
    return { ok: true, payload: parsed as BackupPayload };
  } catch {
    return { ok: false, message: 'Could not read JSON from the selected file.' };
  }
}
