import {
  DEFAULT_LEAD_TIMES,
  WORK_TYPE_META,
  type LeadTimeConfig,
  type PriorityGroup,
  type Task,
  type WorkType,
} from '../types/task';
import { getAnchorDate, getEffectiveDueAt } from './dateFormatter';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const PRIORITY_GROUP_META: Record<
  PriorityGroup,
  { title: string; badge: string; emptyHint: string }
> = {
  overdue: {
    title: 'Overdue',
    badge: 'Past deadline',
    emptyHint: 'Nothing overdue',
  },
  do_now: {
    title: 'Do now',
    badge: 'Start today',
    emptyHint: 'No tasks to start right now',
  },
  coming_up: {
    title: 'Coming up',
    badge: 'Next 7 days',
    emptyHint: 'Nothing coming up this week',
  },
  later: {
    title: 'Later',
    badge: 'Beyond 7 days',
    emptyHint: 'No future tasks scheduled',
  },
};

export const PRIORITY_GROUP_ORDER: PriorityGroup[] = ['overdue', 'do_now', 'coming_up', 'later'];

/**
 * Untyped portal tasks get the handwritten lead time (the safest schedule).
 */
export function getLeadTimeDays(
  workType: WorkType,
  leadTimes: LeadTimeConfig = DEFAULT_LEAD_TIMES
): number {
  if (workType === 'untyped') {
    return leadTimes.handwritten;
  }
  return leadTimes[workType];
}

export function getStartDate(
  task: Pick<Task, 'workType' | 'opensAt' | 'dueAt' | 'overrideDueAt'>,
  leadTimes: LeadTimeConfig = DEFAULT_LEAD_TIMES
): Date {
  const anchor = getAnchorDate(task);
  const leadDays = getLeadTimeDays(task.workType, leadTimes);
  return new Date(anchor.getTime() - leadDays * MS_PER_DAY);
}

function endOfDay(d: Date): Date {
  const copy = new Date(d.getTime());
  copy.setHours(23, 59, 59, 999);
  return copy;
}

export function classifyTaskPriority(
  task: Pick<Task, 'workType' | 'opensAt' | 'dueAt' | 'overrideDueAt'>,
  now: Date = new Date(),
  leadTimes: LeadTimeConfig = DEFAULT_LEAD_TIMES
): PriorityGroup {
  const effectiveDue = new Date(getEffectiveDueAt(task));
  if (effectiveDue.getTime() < now.getTime()) {
    return 'overdue';
  }

  const startDate = getStartDate(task, leadTimes);
  const todayEnd = endOfDay(now);

  if (startDate.getTime() <= todayEnd.getTime()) {
    return 'do_now';
  }

  const sevenDaysEnd = new Date(todayEnd.getTime() + 7 * MS_PER_DAY);
  if (startDate.getTime() <= sevenDaysEnd.getTime()) {
    return 'coming_up';
  }

  return 'later';
}

/**
 * Inside a group: earlier deadline comes first.
 * On a tie: exams and quizzes go above assignments/forum posts.
 */
export function compareTasksInGroup(a: Task, b: Task): number {
  const dueA = new Date(getEffectiveDueAt(a)).getTime();
  const dueB = new Date(getEffectiveDueAt(b)).getTime();

  // Treat deadlines within the same minute as a tie
  const minuteDiff = Math.floor(dueA / 60000) - Math.floor(dueB / 60000);
  if (minuteDiff !== 0) {
    return minuteDiff;
  }

  const aExam = WORK_TYPE_META[a.workType].isExamOrQuiz ? 0 : 1;
  const bExam = WORK_TYPE_META[b.workType].isExamOrQuiz ? 0 : 1;
  if (aExam !== bExam) {
    return aExam - bExam;
  }

  return a.title.localeCompare(b.title);
}

export interface TaskGroupBucket {
  group: PriorityGroup;
  title: string;
  badge: string;
  tasks: Task[];
}

export function groupTasksByPriority(
  tasks: Task[],
  now: Date = new Date(),
  leadTimes: LeadTimeConfig = DEFAULT_LEAD_TIMES
): TaskGroupBucket[] {
  const active = tasks.filter((t) => t.status !== 'done');
  const map: Record<PriorityGroup, Task[]> = {
    overdue: [],
    do_now: [],
    coming_up: [],
    later: [],
  };

  for (const task of active) {
    const group = classifyTaskPriority(task, now, leadTimes);
    map[group].push(task);
  }

  return PRIORITY_GROUP_ORDER.map((group) => ({
    group,
    title: PRIORITY_GROUP_META[group].title,
    badge: PRIORITY_GROUP_META[group].badge,
    tasks: map[group].sort(compareTasksInGroup),
  })).filter((bucket) => bucket.tasks.length > 0);
}
