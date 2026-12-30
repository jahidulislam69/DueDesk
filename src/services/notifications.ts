import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  buildDailyDigest,
  computeSnoozeTime,
  computeTaskReminders,
} from '../engines/reminderEngine';
import { WORK_TYPE_META, type AppSettings, type ScheduledReminder, type Task } from '../types/task';

let channelsInitialized = false;
const EPHEMERAL_ID_MIN = 900000;

export async function ensureNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform() || channelsInitialized) return;
  channelsInitialized = true;

  try {
    await LocalNotifications.createChannel({
      id: 'urgent',
      name: 'Urgent deadlines & quizzes',
      description: 'Quizzes and deadlines within 3 hours',
      importance: 5,
      sound: 'default',
      vibration: true,
    });
    await LocalNotifications.createChannel({
      id: 'reminders',
      name: 'Task reminders',
      description: 'Start and follow-up reminders by work type',
      importance: 4,
      sound: 'default',
    });
    await LocalNotifications.createChannel({
      id: 'daily_digest',
      name: 'Daily 8 PM digest',
      description: 'Silent evening summary of deadlines in the next 3 days',
      importance: 2,
      vibration: false,
    });
    await LocalNotifications.createChannel({
      id: 'app_status',
      name: 'Sync & date changes',
      description: 'Silent alerts when sync stalls or a teacher changes a date',
      importance: 2,
      vibration: false,
    });

    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: 'TASK_REMINDER_ACTIONS',
          actions: [
            { id: 'done', title: 'Done' },
            { id: 'snooze_1h', title: 'Snooze 1h' },
            { id: 'snooze_8pm', title: 'Snooze to 8 PM' },
          ],
        },
      ],
    });
  } catch (err) {
    console.warn('Could not initialize Android notification channels:', err);
  }
}

export async function checkNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    const res = await LocalNotifications.checkPermissions();
    return res.display === 'granted';
  }
  if (typeof Notification !== 'undefined') {
    return Notification.permission === 'granted';
  }
  return false;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    await ensureNotificationChannels();
    const current = await LocalNotifications.checkPermissions();
    if (current.display === 'granted') return true;
    const res = await LocalNotifications.requestPermissions();
    return res.display === 'granted';
  }

  if (typeof Notification !== 'undefined') {
    if (Notification.permission === 'granted') return true;
    const res = await Notification.requestPermission();
    return res === 'granted';
  }

  return true;
}

/** Task reminder IDs stay strictly below EPHEMERAL_ID_MIN so test/snooze alerts are never cancelled. */
function hashToTaskNotifId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return (Math.abs(h) % (EPHEMERAL_ID_MIN - 1)) + 1;
}

let rescheduleQueue: Promise<void> = Promise.resolve();

export async function rescheduleAllNotifications(
  tasks: Task[],
  settings: AppSettings
): Promise<ScheduledReminder[]> {
  const now = new Date();
  const allReminders: ScheduledReminder[] = [];

  for (const task of tasks) {
    allReminders.push(...computeTaskReminders(task, now, settings));
  }

  if (settings.digestEnabled) {
    const digest = buildDailyDigest(tasks, now, settings.digestHour);
    if (digest) allReminders.push(digest);
  }

  if (Capacitor.isNativePlatform() && settings.notificationsEnabled) {
    rescheduleQueue = rescheduleQueue.then(async () => {
      try {
        await ensureNotificationChannels();
        const pending = await LocalNotifications.getPending();
        // Never cancel ephemeral test or snooze notifications (id >= 900000)
        const managed = pending.notifications.filter((n) => n.id < EPHEMERAL_ID_MIN);
        if (managed.length > 0) {
          await LocalNotifications.cancel({ notifications: managed });
        }

        if (allReminders.length > 0) {
          await LocalNotifications.schedule({
            notifications: allReminders.slice(0, 60).map((r) => ({
              id: hashToTaskNotifId(r.id),
              title: r.title,
              body: r.body,
              channelId: r.channel,
              actionTypeId:
                r.kind === 'digest' || r.kind === 'status'
                  ? undefined
                  : 'TASK_REMINDER_ACTIONS',
              extra: { taskId: r.taskId, reminderId: r.id },
              schedule: { at: new Date(r.fireAt), allowWhileIdle: r.channel === 'urgent' },
            })),
          });
        }
      } catch (err) {
        console.warn('Native notification scheduling skipped:', err);
      }
    });
    await rescheduleQueue;
  }

  return allReminders;
}

export async function scheduleSnoozeNotification(
  task: Task,
  mode: '1h' | '8pm'
): Promise<Date | null> {
  const fireAt = computeSnoozeTime(mode, task, new Date());
  if (!fireAt) return null;

  if (Capacitor.isNativePlatform()) {
    await ensureNotificationChannels();
    const id = EPHEMERAL_ID_MIN + (Date.now() % 90000);
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: `${task.course} · ${WORK_TYPE_META[task.workType].shortLabel}`,
          body: `Snoozed reminder: ${task.title}`,
          channelId: 'reminders',
          actionTypeId: 'TASK_REMINDER_ACTIONS',
          extra: { taskId: task.id },
          schedule: { at: fireAt, allowWhileIdle: true },
        },
      ],
    });
  }

  return fireAt;
}

export async function sendTestNotification(): Promise<{
  sentNative: boolean;
  denied?: boolean;
  preview: { title: string; body: string };
}> {
  const preview = {
    title: 'DueDesk · Test reminder',
    body: 'Notifications are working! Deadlines will alert you right on time.',
  };

  if (Capacitor.isNativePlatform()) {
    const granted = await requestNotificationPermission();
    if (!granted) {
      return { sentNative: false, denied: true, preview };
    }
    await ensureNotificationChannels();
    // Fresh ID every tap so Android pops up & sounds each time instead of silently replacing
    const uniqueId = EPHEMERAL_ID_MIN + (Date.now() % 90000);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: uniqueId,
          title: preview.title,
          body: preview.body,
          channelId: 'urgent',
          actionTypeId: 'TASK_REMINDER_ACTIONS',
          schedule: { at: new Date(Date.now() + 500), allowWhileIdle: true },
        },
      ],
    });
    return { sentNative: true, preview };
  }

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(preview.title, { body: preview.body });
    return { sentNative: true, preview };
  }

  return { sentNative: false, preview };
}
