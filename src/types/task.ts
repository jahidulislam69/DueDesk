export type WorkType =
  | 'handwritten'
  | 'computer_file'
  | 'forum_post'
  | 'timed_quiz'
  | 'campus_exam'
  | 'untyped';

export type TaskSource = 'portal' | 'manual';

export type TaskStatus = 'todo' | 'doing' | 'done';

export type PriorityGroup = 'overdue' | 'do_now' | 'coming_up' | 'later';

export type NotificationChannel = 'urgent' | 'reminders' | 'daily_digest' | 'app_status';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Task {
  id: string;
  portalEventId?: string;
  title: string;
  course: string;
  workType: WorkType;
  /** ISO string — used for timed online quizzes where reminders anchor to opening time */
  opensAt?: string;
  /** ISO string — deadline from Moodle or manual entry */
  dueAt: string;
  /** ISO string — user-overridden deadline that survives future portal syncs */
  overrideDueAt?: string;
  /** ISO string — previous portal deadline when a teacher changes the date */
  portalPreviousDueAt?: string;
  source: TaskSource;
  status: TaskStatus;
  notes: string;
  /** Detected section-wise date hint in Moodle description (e.g. "71F: 5 Dec") */
  sectionDateFlag?: string;
  /** True when Moodle sync detected a deadline change from the previous sync */
  portalDateChanged?: boolean;
  /** True for newly synced portal tasks that still need a work type in Inbox */
  needsTriage?: boolean;
  /** ISO string — when the task was completed */
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadTimeConfig {
  handwritten: number; // days
  computer_file: number;
  forum_post: number;
  timed_quiz: number;
  campus_exam: number;
}

export interface AppSettings {
  portalUrl: string;
  onboardingComplete: boolean;
  theme: ThemeMode;
  leadTimes: LeadTimeConfig;
  quietHoursStart: number; // 0 = 12:00 AM
  quietHoursEnd: number; // 7 = 7:00 AM
  digestEnabled: boolean;
  digestHour: number; // 20 = 8:00 PM
  lastSyncAt?: string;
  lastSyncStatus?: 'ok' | 'error' | 'expired';
  lastSyncError?: string;
  notificationsEnabled: boolean;
  exactAlarmsPrompted: boolean;
  courses: string[];
}

export interface ScheduledReminder {
  id: string;
  taskId: string;
  channel: NotificationChannel;
  fireAt: string; // ISO
  title: string;
  body: string;
  kind: 'start' | 'followup' | 'immediate' | 'digest' | 'status';
  shiftedForQuietHours?: boolean;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  tasks: Task[];
  settings: Omit<AppSettings, 'portalUrl'> & { portalUrl?: string };
}

export const DEFAULT_LEAD_TIMES: LeadTimeConfig = {
  handwritten: 3,
  computer_file: 1,
  forum_post: 1,
  timed_quiz: 1,
  campus_exam: 3,
};

export const DEFAULT_SETTINGS: AppSettings = {
  portalUrl: '',
  onboardingComplete: false,
  theme: 'system',
  leadTimes: { ...DEFAULT_LEAD_TIMES },
  quietHoursStart: 0,
  quietHoursEnd: 7,
  digestEnabled: true,
  digestHour: 20,
  notificationsEnabled: false,
  exactAlarmsPrompted: false,
  courses: [],
};

export const WORK_TYPE_META: Record<
  WorkType,
  { label: string; shortLabel: string; leadSummary: string; isExamOrQuiz: boolean }
> = {
  handwritten: {
    label: 'Handwritten',
    shortLabel: 'Handwritten',
    leadSummary: 'Starts 3d before',
    isExamOrQuiz: false,
  },
  computer_file: {
    label: 'Computer / Word',
    shortLabel: 'Word / File',
    leadSummary: 'Starts 1d before',
    isExamOrQuiz: false,
  },
  forum_post: {
    label: 'Forum post',
    shortLabel: 'Forum',
    leadSummary: 'Starts 1d before',
    isExamOrQuiz: false,
  },
  timed_quiz: {
    label: 'Timed online quiz',
    shortLabel: 'Online Quiz',
    leadSummary: '1d, 1h & 10m before open',
    isExamOrQuiz: true,
  },
  campus_exam: {
    label: 'On-campus quiz / exam',
    shortLabel: 'Campus Exam',
    leadSummary: 'Starts 3d before',
    isExamOrQuiz: true,
  },
  untyped: {
    label: 'Needs type',
    shortLabel: 'Untyped',
    leadSummary: 'Safe default (3d before)',
    isExamOrQuiz: false,
  },
};
