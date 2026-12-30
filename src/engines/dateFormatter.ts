import type { Task } from '../types/task';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getEffectiveDueAt(task: Pick<Task, 'dueAt' | 'overrideDueAt'>): string {
  return task.overrideDueAt ?? task.dueAt;
}

/**
 * Timed online quizzes anchor reminders and start calculations to opening time
 * (e.g. a 10-minute quiz window 10:00–10:10 PM).
 */
export function getAnchorDate(task: Pick<Task, 'workType' | 'opensAt' | 'dueAt' | 'overrideDueAt'>): Date {
  if (task.workType === 'timed_quiz' && task.opensAt && !task.overrideDueAt) {
    return new Date(task.opensAt);
  }
  return new Date(getEffectiveDueAt(task));
}

export function isMidnightDeadline(date: Date): boolean {
  return date.getHours() === 0 && date.getMinutes() === 0;
}

export function formatTimeShort(date: Date): string {
  const hours24 = date.getHours();
  const minutes = date.getMinutes();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  if (minutes === 0) {
    return `${hours12} ${period}`;
  }
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

/**
 * Formats a deadline following the PRD midnight rule:
 * 00:00 on 8 Dec -> "Mon 7 Dec, midnight"
 */
export function formatDeadlineLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid date';

  if (isMidnightDeadline(d)) {
    const prev = new Date(d.getTime());
    prev.setDate(prev.getDate() - 1);
    return `${WEEKDAYS[prev.getDay()]} ${prev.getDate()} ${MONTHS[prev.getMonth()]}, midnight`;
  }

  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${formatTimeShort(d)}`;
}

export function formatShortDate(date: Date): string {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Produces the concise row subtitle shown in TaskRow:
 * e.g. "Due in 2 days · Thu 9 PM", "Mon 7 Dec, midnight", "Opens in 45m · 10 PM (10m window)"
 */
export function formatRelativeDue(
  task: Pick<Task, 'workType' | 'opensAt' | 'dueAt' | 'overrideDueAt'>,
  now: Date = new Date()
): string {
  const effectiveDue = new Date(getEffectiveDueAt(task));
  const anchor = getAnchorDate(task);

  const isQuizWithWindow = task.workType === 'timed_quiz' && Boolean(task.opensAt);
  const diffMs = anchor.getTime() - now.getTime();
  const dueDiffMs = effectiveDue.getTime() - now.getTime();

  // Overdue check uses effective deadline
  if (dueDiffMs < 0) {
    const agoMin = Math.round(Math.abs(dueDiffMs) / 60000);
    if (agoMin < 60) return `Overdue ${agoMin}m · ${formatDeadlineLabel(effectiveDue.toISOString())}`;
    const agoHours = Math.round(agoMin / 60);
    if (agoHours < 24) return `Overdue ${agoHours}h · ${formatDeadlineLabel(effectiveDue.toISOString())}`;
    const agoDays = Math.max(1, Math.round(agoHours / 24));
    return `Overdue ${agoDays}d · ${formatDeadlineLabel(effectiveDue.toISOString())}`;
  }

  // Currently open quiz
  if (isQuizWithWindow && diffMs <= 0 && dueDiffMs > 0) {
    const remMin = Math.max(1, Math.round(dueDiffMs / 60000));
    return `Open now · closes in ${remMin}m`;
  }

  const mins = Math.round(diffMs / 60000);
  const hours = Math.round(mins / 60);
  const days = Math.round(hours / 24);
  const verb = isQuizWithWindow ? 'Opens' : 'Due';

  let windowSuffix = '';
  if (isQuizWithWindow && task.opensAt) {
    const winMins = Math.round((effectiveDue.getTime() - anchor.getTime()) / 60000);
    if (winMins > 0 && winMins <= 120) {
      windowSuffix = ` (${winMins}m)`;
    }
  }

  const formattedAnchor = formatDeadlineLabel(anchor.toISOString());

  if (mins < 60) {
    return `${verb} in ${Math.max(1, mins)}m · ${formatTimeShort(anchor)}${windowSuffix}`;
  }
  if (hours < 24) {
    return `${verb} in ${hours}h · ${formattedAnchor}${windowSuffix}`;
  }
  if (days === 1) {
    return `${verb} tomorrow · ${formattedAnchor}${windowSuffix}`;
  }
  return `${verb} in ${days} days · ${formattedAnchor}${windowSuffix}`;
}

export function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalDateTimeInput(value: string): string {
  const d = new Date(value);
  return d.toISOString();
}
