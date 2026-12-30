import type { WorkType } from '../types/task';

export interface ParsedNoticeDraft {
  title: string;
  course: string;
  workType: WorkType;
  dueAt: string;
  opensAt?: string;
  sectionDateFlag?: string;
  notes: string;
  confidence: 'high' | 'medium' | 'low';
}

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const WEEKDAY_MAP: Record<string, number> = {
  sunday: 0, sun: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
};

export function detectSectionDateFlag(text: string): string | undefined {
  // Matches patterns like "71F: 5 Dec", "Sec 71F - 5 Dec", "Section B: Dec 6", "71F the date 5 Dec"
  const sectionPattern =
    /\b(?:sec(?:tion)?\.?\s*[A-Z0-9]{1,4}|\d{2}[A-Z])\b[^.\n]{0,35}?\b(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2})\b/i;
  const match = text.match(sectionPattern);
  return match ? match[0].trim() : undefined;
}

function detectWorkType(text: string): WorkType {
  const lower = text.toLowerCase();
  if (/\b(online\s+quiz|moodle\s+quiz|timed\s+quiz|mcq\s+quiz)\b/.test(lower)) {
    return 'timed_quiz';
  }
  if (/\b(on-?campus|class\s+test|ct\b|midterm|final\s+exam|viva|lab\s+exam|in-?person\s+quiz)\b/.test(lower)) {
    return 'campus_exam';
  }
  if (/\b(quiz)\b/.test(lower)) {
    return /\b(room|class|campus|hall)\b/.test(lower) ? 'campus_exam' : 'timed_quiz';
  }
  if (/\b(handwritten|hand\s+written|hard\s*copy|submit\s+in\s+class|a4\s+paper|notebook)\b/.test(lower)) {
    return 'handwritten';
  }
  if (/\b(forum|discussion\s+post|reply\s+on\s+moodle)\b/.test(lower)) {
    return 'forum_post';
  }
  if (/\b(word|docx|pdf|soft\s*copy|upload|report|slide|ppt|code|zip)\b/.test(lower)) {
    return 'computer_file';
  }
  return 'handwritten';
}

function detectCourse(text: string, knownCourses: string[]): string {
  const lower = text.toLowerCase();
  for (const c of knownCourses) {
    if (lower.includes(c.toLowerCase())) {
      return c;
    }
  }
  // Check for course code like "CSE 201", "EEE-105", "ENG101"
  const codeMatch = text.match(/\b([A-Z]{2,4}[\s-]?\d{3})\b/);
  if (codeMatch) {
    return codeMatch[1].replace(/\s+/, ' ');
  }
  return knownCourses[0] ?? 'General';
}

function parseTimeToken(hourStr: string, minStr: string | undefined, ampm: string | undefined): { hours: number; minutes: number } {
  let hours = parseInt(hourStr, 10);
  const minutes = minStr ? parseInt(minStr, 10) : 0;
  if (ampm) {
    const p = ampm.toLowerCase();
    if (p === 'pm' && hours < 12) hours += 12;
    if (p === 'am' && hours === 12) hours = 0;
  }
  return { hours, minutes };
}

function extractDateAndTime(
  text: string,
  now: Date
): { dueAt: Date; opensAt?: Date; foundDate: boolean } {
  const lower = text.toLowerCase();
  let target = new Date(now.getTime());
  target.setDate(target.getDate() + 1);
  target.setHours(21, 0, 0, 0); // sensible default 9 PM tomorrow
  let foundDate = false;

  // 1. Explicit "7 Dec" / "7th December"
  const dmMatch = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  // 2. Explicit "Dec 7" / "December 7th"
  const mdMatch = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
  );

  if (dmMatch) {
    const day = parseInt(dmMatch[1], 10);
    const month = MONTH_MAP[dmMatch[2].toLowerCase()];
    target = new Date(now.getFullYear(), month, day, 21, 0, 0, 0);
    if (target.getTime() < now.getTime() - 180 * 86400000) {
      target.setFullYear(target.getFullYear() + 1);
    }
    foundDate = true;
  } else if (mdMatch) {
    const month = MONTH_MAP[mdMatch[1].toLowerCase()];
    const day = parseInt(mdMatch[2], 10);
    target = new Date(now.getFullYear(), month, day, 21, 0, 0, 0);
    if (target.getTime() < now.getTime() - 180 * 86400000) {
      target.setFullYear(target.getFullYear() + 1);
    }
    foundDate = true;
  } else if (/\b(tonight|today)\b/i.test(lower)) {
    target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 0, 0, 0);
    foundDate = true;
  } else if (/\btomorrow\b/i.test(lower)) {
    target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 21, 0, 0, 0);
    foundDate = true;
  } else {
    const wdMatch = lower.match(/\b(sunday|sun|monday|mon|tuesday|tue|tues|wednesday|wed|thursday|thu|thurs|friday|fri|saturday|sat)\b/);
    if (wdMatch) {
      const desired = WEEKDAY_MAP[wdMatch[1]];
      let delta = (desired - now.getDay() + 7) % 7;
      if (delta === 0) delta = 7;
      target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta, 21, 0, 0, 0);
      foundDate = true;
    }
  }

  // Time window check (e.g. "10:00 to 10:10 PM" or "10:00 PM - 10:15 PM")
  let opensAt: Date | undefined;
  const rangeMatch = text.match(
    /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i
  );

  if (rangeMatch) {
    const endAmpm = rangeMatch[6];
    const startAmpm = rangeMatch[3] ?? endAmpm;
    const startT = parseTimeToken(rangeMatch[1], rangeMatch[2], startAmpm);
    const endT = parseTimeToken(rangeMatch[4], rangeMatch[5], endAmpm);

    opensAt = new Date(target.getTime());
    opensAt.setHours(startT.hours, startT.minutes, 0, 0);
    target.setHours(endT.hours, endT.minutes, 0, 0);
  } else if (/\bmidnight\b/i.test(lower)) {
    // "7 Dec midnight" -> 00:00 on 8 Dec (consistent with PRD midnight rule)
    target.setDate(target.getDate() + 1);
    target.setHours(0, 0, 0, 0);
  } else {
    const singleTime = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    if (singleTime) {
      const t = parseTimeToken(singleTime[1], singleTime[2], singleTime[3]);
      target.setHours(t.hours, t.minutes, 0, 0);
    }
  }

  return { dueAt: target, opensAt, foundDate };
}

function extractTitle(text: string): string {
  const firstLine = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (!firstLine) return 'Untitled task';

  // Strip leading "Notice:", "Reminder:", "Dear students," prefixes
  const cleaned = firstLine
    .replace(/^(?:notice|reminder|urgent|dear\s+students?|assalamu\s+alaikum|hello\s+everyone)[:,!\s-]*/i, '')
    .trim();

  const candidate = cleaned.length >= 4 ? cleaned : firstLine;
  return candidate.length > 68 ? `${candidate.slice(0, 65).trim()}…` : candidate;
}

export function parseNoticeToTask(
  rawText: string,
  knownCourses: string[] = [],
  now: Date = new Date()
): ParsedNoticeDraft {
  const text = rawText.trim();
  const workType = detectWorkType(text);
  const course = detectCourse(text, knownCourses);
  const { dueAt, opensAt, foundDate } = extractDateAndTime(text, now);
  const sectionDateFlag = detectSectionDateFlag(text);
  const title = extractTitle(text);

  const confidence: ParsedNoticeDraft['confidence'] =
    foundDate && course !== 'General' ? 'high' : foundDate ? 'medium' : 'low';

  return {
    title,
    course,
    workType,
    dueAt: dueAt.toISOString(),
    opensAt: opensAt?.toISOString(),
    sectionDateFlag,
    notes: text,
    confidence,
  };
}
