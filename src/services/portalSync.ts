import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { mergePortalEvents, parseIcsFeed, type SyncMergeResult } from '../engines/syncEngine';
import type { Task } from '../types/task';

export type SyncOutcome =
  | { ok: true; result: SyncMergeResult }
  | { ok: false; kind: 'expired' | 'error'; message: string };

export async function fetchPortalIcs(url: string): Promise<{ ok: true; text: string } | { ok: false; kind: 'expired' | 'error'; message: string }> {
  const trimmed = url.trim();
  if (!trimmed) {
    return { ok: false, kind: 'error', message: 'No Moodle calendar URL configured.' };
  }

  try {
    let status = 200;
    let text = '';

    if (Capacitor.isNativePlatform()) {
      const response = await CapacitorHttp.get({ url: trimmed });
      status = response.status;
      text = typeof response.data === 'string' ? response.data : String(response.data ?? '');
    } else if (import.meta.env.DEV) {
      const response = await fetch(`/api/moodle-ics?url=${encodeURIComponent(trimmed)}`);
      status = response.status;
      text = await response.text();
    } else {
      const response = await fetch(trimmed);
      status = response.status;
      text = await response.text();
    }

    if (status === 401 || status === 403 || status === 404) {
      return {
        ok: false,
        kind: 'expired',
        message: 'Your Moodle calendar URL looks expired or invalid. Generate a fresh export URL in Moodle.',
      };
    }

    if (status < 200 || status >= 300) {
      return {
        ok: false,
        kind: 'error',
        message: `Portal returned HTTP ${status}. Try again shortly.`,
      };
    }

    if (!text.includes('BEGIN:VCALENDAR')) {
      return {
        ok: false,
        kind: 'expired',
        message: 'Moodle returned a login page instead of a calendar feed. Your export token may have expired.',
      };
    }

    return { ok: true, text };
  } catch {
    return {
      ok: false,
      kind: 'error',
      message: Capacitor.isNativePlatform()
        ? 'Could not reach the university portal. Check your internet connection.'
        : 'Browser blocked direct cross-origin fetch (CORS). This works directly on the Android app, or you can import an .ics file in Settings.',
    };
  }
}

export async function syncFromPortalUrl(
  url: string,
  existingTasks: Task[]
): Promise<SyncOutcome> {
  const fetched = await fetchPortalIcs(url);
  if (!fetched.ok) return fetched;

  try {
    const events = parseIcsFeed(fetched.text);
    const result = mergePortalEvents(existingTasks, events, new Date());
    return { ok: true, result };
  } catch {
    return {
      ok: false,
      kind: 'error',
      message: 'Could not parse the Moodle calendar file. Make sure it is a valid .ics export.',
    };
  }
}

export function syncFromIcsText(icsText: string, existingTasks: Task[]): SyncOutcome {
  if (!icsText.includes('BEGIN:VCALENDAR')) {
    return { ok: false, kind: 'error', message: 'Not a valid .ics calendar file.' };
  }
  try {
    const events = parseIcsFeed(icsText);
    const result = mergePortalEvents(existingTasks, events, new Date());
    return { ok: true, result };
  } catch {
    return { ok: false, kind: 'error', message: 'Failed to parse .ics calendar data.' };
  }
}
