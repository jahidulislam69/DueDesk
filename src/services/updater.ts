import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  APP_VERSION,
  DIRECT_APK_DOWNLOAD_URL,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_REPO_URL,
  LATEST_VERSION_MANIFEST_URL,
} from '../config/release';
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

async function fetchJson(url: string): Promise<{ status: number; data: unknown }> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url,
      headers: { Accept: 'application/json' },
    });
    const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    return { status: res.status, data };
  }
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  const data = res.ok ? await res.json() : null;
  return { status: res.status, data };
}

export async function checkForAppUpdate(): Promise<
  { ok: true; info: AppUpdateInfo } | { ok: false; message: string }
> {
  try {
    try {
      localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
    } catch {
      // ignore
    }

    // 1. Primary: Rate-limit-free version.json attached directly to the latest GitHub Release
    try {
      const manifestRes = await fetchJson(LATEST_VERSION_MANIFEST_URL);
      if (manifestRes.status >= 200 && manifestRes.status < 300 && manifestRes.data) {
        const m = manifestRes.data as {
          version?: string;
          notes?: string;
          downloadUrl?: string;
          releaseUrl?: string;
        };
        if (m.version) {
          const latestVersion = String(m.version).replace(/^v/i, '');
          return {
            ok: true,
            info: {
              updateAvailable: isNewerVersion(latestVersion, APP_VERSION),
              currentVersion: APP_VERSION,
              latestVersion,
              releaseNotes: String(m.notes || 'Bug fixes and improvements.').trim(),
              downloadUrl: m.downloadUrl || DIRECT_APK_DOWNLOAD_URL,
              releaseUrl: m.releaseUrl || `${GITHUB_REPO_URL}/releases/latest`,
            },
          };
        }
      }
    } catch {
      // Fall through to GitHub Releases API
    }

    // 2. Fallback: GitHub Releases API
    const apiRes = await fetchJson(GITHUB_LATEST_RELEASE_API);
    if (apiRes.status === 404) {
      return {
        ok: true,
        info: {
          updateAvailable: false,
          currentVersion: APP_VERSION,
          latestVersion: APP_VERSION,
          releaseNotes: '',
          downloadUrl: DIRECT_APK_DOWNLOAD_URL,
          releaseUrl: `${GITHUB_REPO_URL}/releases`,
        },
      };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = apiRes.data as any;
    if (apiRes.status < 200 || apiRes.status >= 300 || !data?.tag_name) {
      return { ok: false, message: 'Could not check for updates right now.' };
    }

    const latestVersion = String(data.tag_name).replace(/^v/i, '');
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apkAsset = assets.find((a: { name?: string }) =>
      String(a.name ?? '').toLowerCase().endsWith('.apk')
    );

    const releaseUrl = String(data.html_url || `${GITHUB_REPO_URL}/releases/latest`);
    const downloadUrl = String(apkAsset?.browser_download_url || DIRECT_APK_DOWNLOAD_URL);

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
