import type { Task } from '../types/task';
import { detectSectionDateFlag } from './noticeParser';

export interface ParsedPortalEvent {
  portalEventId: string;
  title: string;
  course: string;
  opensAt?: string;
  dueAt: string;
  description: string;
  sectionDateFlag?: string;
}

export interface SyncMergeResult {
  tasks: Task[];
  addedCount: number;
  updatedCount: number;
  dateChangedCount: number;
  newCourses: string[];
}

function unescapeIcsText(raw: string): string {
  return raw
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

/**
 * Parses RFC 5545 date/time values:
 * - UTC: 20261207T160000Z
 * - Floating / TZID local: 20261207T220000
 * - Date-only (VALUE=DATE): 20261208 -> local 00:00
 */
function parseIcsDate(value: string): Date | null {
  const clean = value.trim();
  const dtMatch = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/i);
  if (dtMatch) {
    const [, y, m, d, hh, mm, ss, isUtc] = dtMatch;
    if (isUtc) {
      return new Date(Date.UTC(+y, +m - 1, +d, +hh, +mm, +ss));
    }
    return new Date(+y, +m - 1, +d, +hh, +mm, +ss);
  }
  const dateOnly = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return new Date(+y, +m - 1, +d, 0, 0, 0);
  }
  return null;
}

function cleanMoodleTitle(summary: string): string {
  return summary
    .replace(/\s+is\s+due$/i, '')
    .replace(/\s+closes$/i, '')
    .trim();
}

function extractCourse(categories: string | undefined, summary: string): string {
  if (categories && categories.trim().length > 0) {
    // Moodle puts course shortname/fullname in CATEGORIES (sometimes comma-separated)
    const first = categories.split(',')[0]?.trim();
    if (first) return first;
  }
  const colonIdx = summary.indexOf(':');
  if (colonIdx > 2 && colonIdx < 28) {
    return summary.slice(0, colonIdx).trim();
  }
  return 'Moodle Course';
}

/**
 * Zero-dependency RFC 5545 .ics parser tuned for Moodle calendar exports.
 * PRD rule: NEVER work out dates or semester from titles (e.g. "Spring 2026" inside Fall 2026).
 */
export function parseIcsFeed(icsText: string): ParsedPortalEvent[] {
  // RFC 5545 line unfolding: CRLF or LF followed by single space or tab
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: ParsedPortalEvent[] = [];
  let inEvent = false;
  let props: Record<string, string> = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      props = {};
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      inEvent = false;
      const startJs = props.DTSTART ? parseIcsDate(props.DTSTART) : null;
      if (!startJs) continue;

      const endJs = props.DTEND ? parseIcsDate(props.DTEND) ?? startJs : startJs;
      const durationMin = Math.round((endJs.getTime() - startJs.getTime()) / 60000);
      const hasOpeningWindow = durationMin >= 5 && durationMin <= 180;
      const dueJs = endJs.getTime() > startJs.getTime() ? endJs : startJs;

      const summary = unescapeIcsText(props.SUMMARY || 'Portal Task');
      const description = unescapeIcsText(props.DESCRIPTION || '');
      const categories = props.CATEGORIES ? unescapeIcsText(props.CATEGORIES) : undefined;
      const uid = props.UID?.trim() || `${summary}-${props.DTSTART}`;

      events.push({
        portalEventId: uid,
        title: cleanMoodleTitle(summary),
        course: extractCourse(categories, summary),
        opensAt: hasOpeningWindow ? startJs.toISOString() : undefined,
        dueAt: dueJs.toISOString(),
        description,
        sectionDateFlag: detectSectionDateFlag(description),
      });
      continue;
    }

    if (!inEvent) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;

    // Strip property parameters (e.g. DTSTART;TZID=Asia/Dhaka -> DTSTART)
    const rawKey = line.slice(0, colonIdx);
    const key = rawKey.split(';')[0].trim().toUpperCase();
    const val = line.slice(colonIdx + 1);
    if (!props[key]) {
      props[key] = val;
    }
  }

  return events;
}

/**
 * Merges parsed Moodle events into existing local tasks.
 * Guarantees:
 * 1. No duplicates (matched by portalEventId).
 * 2. User overrideDueAt, notes, workType, and status survive future syncs.
 * 3. Teacher deadline changes are flagged (portalDateChanged = true) with portalPreviousDueAt saved.
 * 4. New portal items land in Inbox (needsTriage = true, workType = 'untyped' unless clearly a short timed quiz).
 */
export function mergePortalEvents(
  existingTasks: Task[],
  portalEvents: ParsedPortalEvent[],
  now: Date = new Date()
): SyncMergeResult {
  const nowIso = now.toISOString();

  let addedCount = 0;
  let updatedCount = 0;
  let dateChangedCount = 0;
  const discoveredCourses = new Set<string>();
  const nextTasks = existingTasks.map((t) => ({ ...t }));
  const indexByPortalId = new Map<string, number>();
  nextTasks.forEach((t, idx) => {
    if (t.portalEventId) indexByPortalId.set(t.portalEventId, idx);
  });

  for (const ev of portalEvents) {
    if (ev.course) discoveredCourses.add(ev.course);
    const existingIdx = indexByPortalId.get(ev.portalEventId);

    if (existingIdx === undefined) {
      const looksLikeTimedQuiz =
        Boolean(ev.opensAt) && /\bquiz\b/i.test(ev.title);

      const newTask: Task = {
        id: `portal-${crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`,
        portalEventId: ev.portalEventId,
        title: ev.title,
        course: ev.course,
        workType: looksLikeTimedQuiz ? 'timed_quiz' : 'untyped',
        opensAt: ev.opensAt,
        dueAt: ev.dueAt,
        source: 'portal',
        status: 'todo',
        notes: ev.description,
        sectionDateFlag: ev.sectionDateFlag,
        portalDateChanged: false,
        needsTriage: !looksLikeTimedQuiz,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      nextTasks.push(newTask);
      addedCount++;
    } else {
      const current = nextTasks[existingIdx];
      const oldDueMs = new Date(current.dueAt).getTime();
      const newDueMs = new Date(ev.dueAt).getTime();
      const dueChanged = Math.abs(oldDueMs - newDueMs) >= 60000;

      const updated: Task = {
        ...current,
        title: ev.title,
        course: ev.course,
        opensAt: ev.opensAt ?? current.opensAt,
        dueAt: ev.dueAt,
        overrideDueAt: current.overrideDueAt,
        status: current.status,
        workType: current.workType,
        notes: current.notes || ev.description,
        sectionDateFlag: ev.sectionDateFlag ?? current.sectionDateFlag,
        updatedAt: dueChanged ? nowIso : current.updatedAt,
      };

      if (dueChanged) {
        updated.portalPreviousDueAt = current.dueAt;
        updated.portalDateChanged = true;
        dateChangedCount++;
      }

      if (dueChanged || current.title !== ev.title || current.course !== ev.course) {
        updatedCount++;
      }

      nextTasks[existingIdx] = updated;
    }
  }

  return {
    tasks: nextTasks,
    addedCount,
    updatedCount,
    dateChangedCount,
    newCourses: Array.from(discoveredCourses),
  };
}
