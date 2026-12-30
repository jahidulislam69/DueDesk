import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { APP_VERSION, GITHUB_LATEST_RELEASE_API } from '../config/release';
import { ensureNotificationChannels } from './notifications';

export interface AppUpdateInfo {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  downloadUrl: string;
  releaseUrl: string;
  publishedAt?: string;
}

const LAST_NOTIFIED_VERSION_KEY = 'duedesk.lastNotifiedVersion.v1';
const LAST_CHECK_KEY = 'duedesk.lastUpdateCheck.v1';

/**
 * Compares semver strings like "v1.0.1" vs "1.0.0".
 */
export function isNewerVersion(latest: string, current: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => parseInt(n, 10) || 0);

  const a = parse(latest);
  const b = parse(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  return false;
}

export function shouldAutoCheckUpdate(intervalHours = 6): boolean {
  try {
    const last = Number(localStorage.getItem(LAST_CHECK_KEY) || '0');
    return Date.now() - last > intervalHours * 3600 * 1000;
  } catch {
    return true;
  }
}

export async function checkForAppUpdate(): Promise<
  { ok: true; info: AppUpdateInfo } | { ok: false; message: string }
> {
  try {
    let status = 200;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any = null;

    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({
        url: GITHUB_LATEST_RELEASE_API,
        headers: { Accept: 'application/vnd.github+json' },
      });
      status = res.status;
      data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    } else {
      const res = await fetch(GITHUB_LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      status = res.status;
      if (res.ok) data = await res.json();
    }

    try {
      localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
    } catch {
      // ignore storage quota errors
    }

    if (status === 404) {
      return {
        ok: true,
        info: {
          updateAvailable: false,
          currentVersion: APP_VERSION,
          latestVersion: APP_VERSION,
          releaseNotes: '',
          downloadUrl: '',
          releaseUrl: '',
        },
      };
    }

    if (status < 200 || status >= 300 || !data?.tag_name) {
      return { ok: false, message: 'Could not check GitHub Releases right now.' };
    }

    const latestVersion = String(data.tag_name).replace(/^v/i, '');
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apkAsset = assets.find((a: { name?: string }) =>
      String(a.name ?? '').toLowerCase().endsWith('.apk')
    );

    const releaseUrl = String(data.html_url || '');
    const downloadUrl = String(apkAsset?.browser_download_url || releaseUrl);

    return {
      ok: true,
      info: {
        updateAvailable: isNewerVersion(latestVersion, APP_VERSION),
        currentVersion: APP_VERSION,
        latestVersion,
        releaseNotes: String(data.body || 'Bug fixes and improvements.').trim(),
        downloadUrl,
        releaseUrl,
        publishedAt: data.published_at,
      },
    };
  } catch {
    return { ok: false, message: 'Offline — unable to check for updates.' };
  }
}

/**
 * Fires an Android notification once per new release version.
 */
export async function notifyUpdateAvailable(info: AppUpdateInfo): Promise<void> {
  if (!info.updateAvailable) return;
  try {
    const lastNotified = localStorage.getItem(LAST_NOTIFIED_VERSION_KEY);
    if (lastNotified === info.latestVersion) return;
    localStorage.setItem(LAST_NOTIFIED_VERSION_KEY, info.latestVersion);
  } catch {
    // ignore
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureNotificationChannels();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 988001,
            title: `DueDesk v${info.latestVersion} is available`,
            body: 'A new update is ready. Tap to see what’s new and update.',
            channelId: 'app_status',
            extra: { kind: 'app_update', downloadUrl: info.downloadUrl },
            schedule: { at: new Date(Date.now() + 800) },
          },
        ],
      });
    } catch {
      // ignore if notifications denied
    }
  }
}
