import { describe, expect, it } from 'vitest';
import { formatDeadlineLabel, getAnchorDate } from './dateFormatter';
import { classifyTaskPriority, groupTasksByPriority } from './priorityEngine';
import { buildDailyDigest, computeSnoozeTime, computeTaskReminders, shiftForQuietHours } from './reminderEngine';
import { parseNoticeToTask } from './noticeParser';
import { mergePortalEvents, parseIcsFeed } from './syncEngine';
import { isNewerVersion } from '../services/updater';
import { DEFAULT_LEAD_TIMES, DEFAULT_SETTINGS, type Task } from '../types/task';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Assignment 2',
    course: 'Electronic Devices',
    workType: 'handwritten',
    dueAt: '2026-12-10T21:00:00',
    source: 'manual',
    status: 'todo',
    notes: '',
    createdAt: '2026-12-01T10:00:00',
    updatedAt: '2026-12-01T10:00:00',
    ...overrides,
  };
}

describe('dateFormatter (PRD rules)', () => {
  it('formats 00:00 on 8 Dec as "Mon 7 Dec, midnight"', () => {
    // 2026-12-08 is a Tuesday, so 7 Dec 2026 is a Monday!
    const d = new Date(2026, 11, 8, 0, 0, 0);
    expect(formatDeadlineLabel(d.toISOString())).toBe('Mon 7 Dec, midnight');
  });

  it('anchors timed online quizzes to opensAt rather than dueAt', () => {
    const opens = new Date(2026, 11, 7, 22, 0, 0).toISOString();
    const closes = new Date(2026, 11, 7, 22, 10, 0).toISOString();
    const task = makeTask({ workType: 'timed_quiz', opensAt: opens, dueAt: closes });
    expect(getAnchorDate(task).toISOString()).toBe(opens);
  });
});

describe('priorityEngine', () => {
  const now = new Date(2026, 11, 5, 10, 0, 0); // Sat 5 Dec, 10 AM

  it('orders by start date (deadline minus lead time), not just due date', () => {
    // Handwritten due in 3 days (8 Dec) -> start date is today (5 Dec) -> Do now
    const hw = makeTask({ id: 'hw', workType: 'handwritten', dueAt: new Date(2026, 11, 8, 21, 0).toISOString() });
    // Word file due in 3 days (8 Dec) -> start date is 7 Dec -> Coming up
    const doc = makeTask({ id: 'doc', workType: 'computer_file', dueAt: new Date(2026, 11, 8, 21, 0).toISOString() });

    expect(classifyTaskPriority(hw, now, DEFAULT_LEAD_TIMES)).toBe('do_now');
    expect(classifyTaskPriority(doc, now, DEFAULT_LEAD_TIMES)).toBe('coming_up');
  });

  it('puts exams and quizzes above assignments on a deadline tie', () => {
    const sameDue = new Date(2026, 11, 6, 21, 0).toISOString();
    const assignment = makeTask({ id: 'a1', title: 'Alpha Assignment', workType: 'computer_file', dueAt: sameDue });
    const quiz = makeTask({ id: 'q1', title: 'Zeta Quiz', workType: 'timed_quiz', dueAt: sameDue });

    const groups = groupTasksByPriority([assignment, quiz], now, DEFAULT_LEAD_TIMES);
    expect(groups[0].group).toBe('do_now');
    expect(groups[0].tasks.map((t) => t.id)).toEqual(['q1', 'a1']);
  });

  it('gives untyped tasks the handwritten (safest) 3-day lead time', () => {
    const untyped = makeTask({ workType: 'untyped', dueAt: new Date(2026, 11, 8, 12, 0).toISOString() });
    expect(classifyTaskPriority(untyped, now, DEFAULT_LEAD_TIMES)).toBe('do_now');
  });
});

describe('reminderEngine', () => {
  it('shifts ordinary reminders out of 12 AM - 7 AM quiet hours to earlier', () => {
    const threeAm = new Date(2026, 11, 8, 3, 0, 0);
    const { date, shifted } = shiftForQuietHours(threeAm, 0, 7);
    expect(shifted).toBe(true);
    expect(date.getDate()).toBe(7);
    expect(date.getHours()).toBe(22);
  });

  it('cancels all reminders when task is Done', () => {
    const task = makeTask({ status: 'done', dueAt: new Date(2026, 11, 10, 21, 0).toISOString() });
    const reminders = computeTaskReminders(task, new Date(2026, 11, 5, 10, 0), DEFAULT_SETTINGS);
    expect(reminders).toHaveLength(0);
  });

  it('sends one immediate reminder for a late-added task instead of a burst', () => {
    const now = new Date(2026, 11, 8, 14, 0); // 7 hours before deadline
    const task = makeTask({ workType: 'handwritten', dueAt: new Date(2026, 11, 8, 21, 0).toISOString() });
    const reminders = computeTaskReminders(task, now, DEFAULT_SETTINGS);
    expect(reminders).toHaveLength(1);
    expect(reminders[0].kind).toBe('immediate');
  });

  it('never snoozes past the deadline', () => {
    const now = new Date(2026, 11, 8, 20, 30);
    const task = makeTask({ dueAt: new Date(2026, 11, 8, 21, 0).toISOString() });
    const snoozed = computeSnoozeTime('1h', task, now);
    expect(snoozed).not.toBeNull();
    expect(snoozed!.getTime()).toBeLessThan(new Date(task.dueAt).getTime());
  });

  it('builds an 8 PM daily digest for tasks due in the next 3 days', () => {
    const now = new Date(2026, 11, 5, 15, 0);
    const t1 = makeTask({ id: '1', title: 'Lab Report', dueAt: new Date(2026, 11, 7, 21, 0).toISOString() });
    const t2 = makeTask({ id: '2', title: 'Far Task', dueAt: new Date(2026, 11, 20, 21, 0).toISOString() });
    const digest = buildDailyDigest([t1, t2], now, 20);
    expect(digest).not.toBeNull();
    expect(digest!.channel).toBe('daily_digest');
    expect(digest!.body).toContain('Lab Report');
    expect(digest!.body).not.toContain('Far Task');
  });
});

describe('noticeParser (Paste-to-Task)', () => {
  it('extracts quiz window, course, and section date flag from a WhatsApp notice', () => {
    const now = new Date(2026, 11, 1, 10, 0);
    const msg =
      'Notice: Electronic Devices Online Quiz 2 on 7 Dec from 10:00 to 10:10 PM. Note: Section 71F date is 5 Dec.';
    const draft = parseNoticeToTask(msg, ['Electronic Devices', 'Data Structures'], now);
    expect(draft.course).toBe('Electronic Devices');
    expect(draft.workType).toBe('timed_quiz');
    expect(draft.opensAt).toBeDefined();
    expect(draft.sectionDateFlag).toContain('71F');
  });
});

describe('syncEngine (Moodle .ics)', () => {
  const sampleIcs = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Moodle//WUB//EN
BEGIN:VEVENT
UID:quiz-2@elearning.org.bd
SUMMARY:Spring 2026 Quiz 2 closes
DESCRIPTION:Quiz 2 for Fall 2026. Section 71F date is 5 Dec.
CATEGORIES:Electronic Devices
DTSTART:20261207T160000Z
DTEND:20261207T161000Z
END:VEVENT
END:VCALENDAR`;

  it('parses Moodle .ics without deducing dates from misleading titles and flags section dates', () => {
    const events = parseIcsFeed(sampleIcs);
    expect(events).toHaveLength(1);
    expect(events[0].course).toBe('Electronic Devices');
    expect(events[0].opensAt).toBe('2026-12-07T16:00:00.000Z');
    expect(events[0].dueAt).toBe('2026-12-07T16:10:00.000Z');
    expect(events[0].sectionDateFlag).toContain('71F');
  });

  it('deduplicates, preserves user overrideDueAt and status, and flags teacher date changes', () => {
    const first = mergePortalEvents([], parseIcsFeed(sampleIcs));
    expect(first.addedCount).toBe(1);

    // User sets an override date and marks Doing
    const withOverride: Task[] = first.tasks.map((t) => ({
      ...t,
      overrideDueAt: '2026-12-05T16:00:00.000Z',
      status: 'doing',
    }));

    // Teacher moves the portal deadline to 9 Dec
    const updatedIcs = sampleIcs
      .replace('20261207T160000Z', '20261209T160000Z')
      .replace('20261207T161000Z', '20261209T161000Z');

    const second = mergePortalEvents(withOverride, parseIcsFeed(updatedIcs));
    expect(second.tasks).toHaveLength(1); // no duplicates
    expect(second.dateChangedCount).toBe(1);
    expect(second.tasks[0].portalDateChanged).toBe(true);
    expect(second.tasks[0].overrideDueAt).toBe('2026-12-05T16:00:00.000Z'); // survived sync!
    expect(second.tasks[0].status).toBe('doing'); // survived sync!
  });
});

describe('updater semver comparison', () => {
  it('detects newer patch, minor, and major releases cleanly', () => {
    expect(isNewerVersion('v1.0.1', '1.0.0')).toBe(true);
    expect(isNewerVersion('1.1.0', '1.0.9')).toBe(true);
    expect(isNewerVersion('2.0.0', '1.9.9')).toBe(true);
    expect(isNewerVersion('v1.0.0', '1.0.0')).toBe(false);
    expect(isNewerVersion('0.9.9', '1.0.0')).toBe(false);
  });
});
