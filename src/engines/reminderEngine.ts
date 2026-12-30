import {
  DEFAULT_SETTINGS,
  WORK_TYPE_META,
  type AppSettings,
  type NotificationChannel,
  type ScheduledReminder,
  type Task,
} from '../types/task';
import {
  formatDeadlineLabel,
  getAnchorDate,
  getEffectiveDueAt,
  isMidnightDeadline,
} from './dateFormatter';
import { getLeadTimeDays } from './priorityEngine';

const MS_PER_MIN = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MIN;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function isInQuietHours(date: Date, quietStart: number, quietEnd: number): boolean {
  const hour = date.getHours();
  if (quietStart === quietEnd) return false;
  if (quietStart < quietEnd) {
    return hour >= quietStart && hour < quietEnd;
  }
  // Wraps past midnight (e.g. 23 -> 7)
  return hour >= quietStart || hour < quietEnd;
}

/**
 * Ordinary reminders landing in quiet hours (default 12 AM – 7 AM)
 * are shifted earlier to 30 minutes before quiet hours start (e.g. 11:30 PM prior night).
 */
export function shiftForQuietHours(
  date: Date,
  quietStart: number,
  quietEnd: number
): { date: Date; shifted: boolean } {
  if (!isInQuietHours(date, quietStart, quietEnd)) {
    return { date, shifted: false };
  }

  const shifted = new Date(date.getTime());
  if (quietStart === 0) {
    // Move to previous day 23:30 (or 22:00 for comfortable evening notice)
    shifted.setDate(shifted.getDate() - 1);
    shifted.setHours(22, 0, 0, 0);
  } else {
    if (shifted.getHours() < quietEnd && quietStart > quietEnd) {
      shifted.setDate(shifted.getDate() - 1);
    }
    shifted.setHours(quietStart, 0, 0, 0);
    shifted.setTime(shifted.getTime() - 30 * MS_PER_MIN);
  }

  return { date: shifted, shifted: true };
}

function getActionVerb(workType: Task['workType'], kind: 'start' | 'followup' | 'immediate'): string {
  if (kind === 'immediate') return 'Added close to deadline. Get started now.';
  switch (workType) {
    case 'handwritten':
    case 'untyped':
      return kind === 'start' ? 'Start writing today.' : 'Finish and prepare to submit.';
    case 'computer_file':
      return kind === 'start' ? 'Start working on your file.' : 'Wrap up and upload before it closes.';
    case 'forum_post':
      return kind === 'start' ? 'Draft your forum post.' : 'Post your reply before the cutoff.';
    case 'timed_quiz':
      return kind === 'start' ? 'Review notes before the quiz opens.' : 'Get ready — quiz opens soon.';
    case 'campus_exam':
      return kind === 'start' ? 'Start revising for the exam.' : 'Do a final review tonight.';
  }
}

interface RawMilestone {
  fireAt: Date;
  kind: 'start' | 'followup';
  channel: NotificationChannel;
  respectQuietHours: boolean;
}

export function computeTaskReminders(
  task: Task,
  now: Date = new Date(),
  settings: Pick<AppSettings, 'leadTimes' | 'quietHoursStart' | 'quietHoursEnd'> = DEFAULT_SETTINGS
): ScheduledReminder[] {
  // Done cancels all remaining reminders
  if (task.status === 'done') return [];

  const effectiveDue = new Date(getEffectiveDueAt(task));
  if (effectiveDue.getTime() <= now.getTime()) return [];

  const anchor = getAnchorDate(task);
  const leadDays = getLeadTimeDays(task.workType, settings.leadTimes);
  const effectiveType = task.workType === 'untyped' ? 'handwritten' : task.workType;

  const milestones: RawMilestone[] = [];

  // 1. Start reminder
  const startAt = new Date(anchor.getTime() - leadDays * MS_PER_DAY);
  milestones.push({
    fireAt: startAt,
    kind: 'start',
    channel: 'reminders',
    respectQuietHours: true,
  });

  // 2. Follow-ups by work type
  if (effectiveType === 'handwritten') {
    milestones.push({
      fireAt: new Date(anchor.getTime() - 1 * MS_PER_DAY),
      kind: 'followup',
      channel: 'reminders',
      respectQuietHours: true,
    });
    // Morning of the deadline (8:00 AM on the due day, or previous day if 00:00 midnight)
    const morning = new Date(anchor.getTime());
    if (isMidnightDeadline(anchor)) {
      morning.setDate(morning.getDate() - 1);
    }
    morning.setHours(8, 0, 0, 0);
    if (morning.getTime() < anchor.getTime()) {
      milestones.push({
        fireAt: morning,
        kind: 'followup',
        channel: anchor.getTime() - morning.getTime() <= 3 * MS_PER_HOUR ? 'urgent' : 'reminders',
        respectQuietHours: true,
      });
    }
  } else if (effectiveType === 'computer_file' || effectiveType === 'forum_post') {
    milestones.push({
      fireAt: new Date(anchor.getTime() - 3 * MS_PER_HOUR),
      kind: 'followup',
      channel: 'urgent',
      respectQuietHours: true,
    });
  } else if (effectiveType === 'timed_quiz') {
    milestones.push({
      fireAt: new Date(anchor.getTime() - 1 * MS_PER_HOUR),
      kind: 'followup',
      channel: 'urgent',
      respectQuietHours: false,
    });
    milestones.push({
      fireAt: new Date(anchor.getTime() - 10 * MS_PER_MIN),
      kind: 'followup',
      channel: 'urgent',
      respectQuietHours: false,
    });
  } else if (effectiveType === 'campus_exam') {
    const eve = new Date(anchor.getTime());
    eve.setDate(eve.getDate() - 1);
    eve.setHours(20, 0, 0, 0);
    if (eve.getTime() < anchor.getTime()) {
      milestones.push({
        fireAt: eve,
        kind: 'followup',
        channel: 'reminders',
        respectQuietHours: true,
      });
    }
  }

  const typeLabel = WORK_TYPE_META[task.workType].shortLabel;
  const title = `${task.course} · ${typeLabel}`;
  const dueFormatted = formatDeadlineLabel(anchor.toISOString());
  const dueVerb = task.workType === 'timed_quiz' && task.opensAt ? 'opens' : 'is due';

  let missedCount = 0;
  const upcoming: ScheduledReminder[] = [];

  for (let i = 0; i < milestones.length; i++) {
    const m = milestones[i];
    const adjusted = m.respectQuietHours
      ? shiftForQuietHours(m.fireAt, settings.quietHoursStart, settings.quietHoursEnd)
      : { date: m.fireAt, shifted: false };

    if (adjusted.date.getTime() <= now.getTime()) {
      missedCount++;
      continue;
    }

    // Channel escalates to urgent if within 3 hours of deadline or quiz
    const hoursToAnchor = (anchor.getTime() - adjusted.date.getTime()) / MS_PER_HOUR;
    const channel: NotificationChannel =
      m.channel === 'urgent' || hoursToAnchor <= 3 ? 'urgent' : 'reminders';

    upcoming.push({
      id: `${task.id}-${m.kind}-${i}`,
      taskId: task.id,
      channel,
      fireAt: adjusted.date.toISOString(),
      title,
      body: `${task.title} ${dueVerb} ${dueFormatted}. ${getActionVerb(task.workType, m.kind)}`,
      kind: m.kind,
      shiftedForQuietHours: adjusted.shifted,
    });
  }

  // Late-added task rule: send ONE immediate reminder rather than a burst of missed ones
  if (missedCount > 0) {
    const nextSoon = upcoming.some(
      (r) => new Date(r.fireAt).getTime() - now.getTime() <= 2 * MS_PER_HOUR
    );
    if (!nextSoon) {
      const immediateAt = new Date(now.getTime() + MS_PER_MIN);
      upcoming.unshift({
        id: `${task.id}-immediate`,
        taskId: task.id,
        channel: effectiveDue.getTime() - now.getTime() <= 3 * MS_PER_HOUR ? 'urgent' : 'reminders',
        fireAt: immediateAt.toISOString(),
        title,
        body: `${task.title} ${dueVerb} ${dueFormatted}. ${getActionVerb(task.workType, 'immediate')}`,
        kind: 'immediate',
      });
    }
  }

  return upcoming.sort((a, b) => new Date(a.fireAt).getTime() - new Date(b.fireAt).getTime());
}

/**
 * Snooze 1 hour or Snooze to 8 PM — never goes past the deadline.
 */
export function computeSnoozeTime(
  mode: '1h' | '8pm',
  task: Pick<Task, 'dueAt' | 'overrideDueAt'>,
  now: Date = new Date()
): Date | null {
  const deadline = new Date(getEffectiveDueAt(task));
  if (deadline.getTime() <= now.getTime()) return null;

  let target: Date;
  if (mode === '1h') {
    target = new Date(now.getTime() + MS_PER_HOUR);
  } else {
    target = new Date(now.getTime());
    target.setHours(20, 0, 0, 0);
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
  }

  // Clamp strictly before deadline (5 min buffer if possible)
  const latestAllowed = new Date(deadline.getTime() - 5 * MS_PER_MIN);
  if (target.getTime() >= deadline.getTime()) {
    if (latestAllowed.getTime() > now.getTime()) {
      return latestAllowed;
    }
    return new Date(Math.min(deadline.getTime() - MS_PER_MIN, now.getTime() + MS_PER_MIN));
  }

  return target;
}

/**
 * Builds the 8:00 PM silent daily digest listing everything due in the next 3 days.
 */
export function buildDailyDigest(
  tasks: Task[],
  now: Date = new Date(),
  digestHour = 20
): ScheduledReminder | null {
  const digestAt = new Date(now.getTime());
  digestAt.setHours(digestHour, 0, 0, 0);
  if (digestAt.getTime() <= now.getTime()) {
    digestAt.setDate(digestAt.getDate() + 1);
  }

  const windowEnd = new Date(digestAt.getTime() + 3 * MS_PER_DAY);
  const dueSoon = tasks
    .filter((t) => t.status !== 'done')
    .filter((t) => {
      const due = new Date(getEffectiveDueAt(t)).getTime();
      return due >= digestAt.getTime() && due <= windowEnd.getTime();
    })
    .sort((a, b) => new Date(getEffectiveDueAt(a)).getTime() - new Date(getEffectiveDueAt(b)).getTime());

  if (dueSoon.length === 0) return null;

  const preview = dueSoon
    .slice(0, 3)
    .map((t) => `${t.title} (${t.course})`)
    .join(' · ');
  const extra = dueSoon.length > 3 ? ` +${dueSoon.length - 3} more` : '';

  return {
    id: `daily-digest-${digestAt.toISOString().slice(0, 10)}`,
    taskId: 'digest',
    channel: 'daily_digest',
    fireAt: digestAt.toISOString(),
    title: `${dueSoon.length} deadline${dueSoon.length === 1 ? '' : 's'} in the next 3 days`,
    body: `${preview}${extra}`,
    kind: 'digest',
  };
}
