import { DEFAULT_SETTINGS, type AppSettings, type Task } from '../types/task';

const TASKS_KEY = 'duedesk.tasks.v1';
const SETTINGS_KEY = 'duedesk.settings.v1';

export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Purge any legacy sample tasks so only real portal/manual tasks remain
    return parsed.filter((t: Task) => !String(t.id ?? '').startsWith('sample-'));
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.error('Failed to persist tasks:', err);
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      leadTimes: {
        ...DEFAULT_SETTINGS.leadTimes,
        ...(parsed.leadTimes ?? {}),
      },
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to persist settings:', err);
  }
}
