import { useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
import { AnimatedPlusIcon, AnimatedSparklesIcon } from './AnimatedIcons';
import {
  formatDeadlineLabel,
  fromLocalDateTimeInput,
  toLocalDateTimeInput,
} from '../engines/dateFormatter';
import { parseNoticeToTask } from '../engines/noticeParser';
import { WORK_TYPE_META, type Task, type WorkType } from '../types/task';
import { BottomSheet } from './BottomSheet';
import { getWorkTypeStyle, WorkTypeIcon } from './WorkTypeIcon';

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  courses: string[];
  onAddCourse: (course: string) => void;
  onSaveTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const SELECTABLE_TYPES: WorkType[] = [
  'handwritten',
  'computer_file',
  'forum_post',
  'timed_quiz',
  'campus_exam',
];

function presetIso(daysAhead: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function QuickAddSheet({
  open,
  onClose,
  courses,
  onAddCourse,
  onSaveTask,
}: QuickAddSheetProps) {
  const [mode, setMode] = useState<'manual' | 'paste'>('manual');
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState(courses[0] ?? 'General');
  const [addingCourse, setAddingCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [workType, setWorkType] = useState<WorkType>('handwritten');
  const [dueLocal, setDueLocal] = useState(() => toLocalDateTimeInput(presetIso(1, 21)));
  const [opensLocal, setOpensLocal] = useState('');
  const [notes, setNotes] = useState('');
  const [sectionDateFlag, setSectionDateFlag] = useState<string | undefined>();
  const [pasteText, setPasteText] = useState('');

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setMode('manual');
      setTitle('');
      setCourse(courses[0] ?? 'General');
      setWorkType('handwritten');
      setDueLocal(toLocalDateTimeInput(presetIso(1, 21)));
      setOpensLocal('');
      setNotes('');
      setSectionDateFlag(undefined);
      setPasteText('');
      setAddingCourse(false);
      setNewCourseName('');
      setTimeout(() => titleInputRef.current?.focus(), 120);
    }
  }, [open, courses]);

  const parsedPreview = useMemo(() => {
    if (!pasteText.trim()) return null;
    return parseNoticeToTask(pasteText, courses);
  }, [pasteText, courses]);

  const applyParsedNotice = () => {
    if (!parsedPreview) return;
    setTitle(parsedPreview.title);
    setCourse(parsedPreview.course);
    if (!courses.includes(parsedPreview.course) && parsedPreview.course !== 'General') {
      onAddCourse(parsedPreview.course);
    }
    setWorkType(parsedPreview.workType);
    setDueLocal(toLocalDateTimeInput(parsedPreview.dueAt));
    setOpensLocal(parsedPreview.opensAt ? toLocalDateTimeInput(parsedPreview.opensAt) : '');
    setNotes(parsedPreview.notes);
    setSectionDateFlag(parsedPreview.sectionDateFlag);
    setMode('manual');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueLocal) return;

    onSaveTask({
      title: title.trim(),
      course: course.trim() || 'General',
      workType,
      dueAt: fromLocalDateTimeInput(dueLocal),
      opensAt:
        workType === 'timed_quiz' && opensLocal
          ? fromLocalDateTimeInput(opensLocal)
          : undefined,
      source: 'manual',
      status: 'todo',
      notes: notes.trim(),
      sectionDateFlag,
      needsTriage: false,
    });
    onClose();
  };

  const handleCreateCourse = () => {
    const trimmed = newCourseName.trim();
    if (!trimmed) return;
    onAddCourse(trimmed);
    setCourse(trimmed);
    setNewCourseName('');
    setAddingCourse(false);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="New deadline"
      subtitle="Takes under 15 seconds · saves offline"
    >
      {/* Mode segmented switcher */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-xl mb-4"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <button
          type="button"
          onClick={() => setMode('manual')}
          className="py-1.5 text-[13px] font-medium rounded-lg transition-all"
          style={
            mode === 'manual'
              ? {
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }
              : { color: 'var(--text-muted)' }
          }
        >
          Quick add
        </button>
        <button
          type="button"
          onClick={() => setMode('paste')}
          className="flex items-center justify-center gap-1.5 py-1.5 text-[13px] font-medium rounded-lg transition-all"
          style={
            mode === 'paste'
              ? {
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }
              : { color: 'var(--text-muted)' }
          }
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          Paste notice
        </button>
      </div>

      {mode === 'paste' ? (
        <div className="space-y-3">
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={4}
            placeholder="Paste a WhatsApp message or Moodle forum notice here…&#10;e.g. Electronic Devices Quiz 2 on 7 Dec from 10:00 to 10:10 PM. Section 71F date is 5 Dec."
            className="w-full rounded-xl p-3 text-[13.5px] outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />

          {parsedPreview && (
            <div
              className="rounded-xl p-3.5 space-y-2"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--coming-border)',
              }}
            >
              <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--accent)' }}>
                <AnimatedSparklesIcon className="w-3.5 h-3.5" loop />
                Detected details
              </div>
              <div className="text-[13.5px] font-medium" style={{ color: 'var(--text-primary)' }}>
                {parsedPreview.title}
              </div>
              <div className="flex flex-wrap gap-1.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                <span className="px-2 py-0.5 rounded-md" style={{ backgroundColor: 'var(--bg-surface)' }}>
                  {parsedPreview.course}
                </span>
                <span className="px-2 py-0.5 rounded-md" style={{ backgroundColor: 'var(--bg-surface)' }}>
                  {WORK_TYPE_META[parsedPreview.workType].label}
                </span>
                <span className="px-2 py-0.5 rounded-md tabular-nums" style={{ backgroundColor: 'var(--bg-surface)' }}>
                  {formatDeadlineLabel(parsedPreview.dueAt)}
                </span>
              </div>
              {parsedPreview.sectionDateFlag && (
                <p className="text-[11.5px] font-medium" style={{ color: 'var(--urgent-text)' }}>
                  Section date noted: {parsedPreview.sectionDateFlag}
                </p>
              )}
              <button
                type="button"
                onClick={applyParsedNotice}
                className="w-full mt-1 py-2.5 rounded-xl text-[13.5px] font-semibold text-white transition-opacity active:opacity-90"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Review &amp; confirm task
              </button>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <input
              ref={titleInputRef}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What's due? (e.g. Lab Report 3, Quiz 2)"
              className="w-full rounded-xl px-3.5 py-3 text-[15px] font-medium outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            />
          </div>

          {/* Course one-tap chips */}
          <div>
            <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Course
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {courses.map((c) => {
                const active = course === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCourse(c)}
                    className="shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-all"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {c}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setAddingCourse((v) => !v)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium"
                style={{
                  border: '1px dashed var(--border-strong)',
                  color: 'var(--text-muted)',
                }}
              >
                <AnimatedPlusIcon className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {addingCourse && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  placeholder="Course name (e.g. Algorithms)"
                  className="flex-1 rounded-lg px-3 py-1.5 text-[13px] outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                  }}
                />
                <button
                  type="button"
                  onClick={handleCreateCourse}
                  className="px-3 py-1.5 rounded-lg text-[12.5px] font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  Add
                </button>
              </div>
            )}
          </div>

          {/* Work type one-tap chips */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Work type
              </label>
              <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {WORK_TYPE_META[workType].leadSummary}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SELECTABLE_TYPES.map((t) => {
                const active = workType === t;
                const wtStyle = getWorkTypeStyle(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setWorkType(t)}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-semibold transition-all active:scale-[0.98]"
                    style={
                      active
                        ? {
                            backgroundColor: wtStyle.bg,
                            color: wtStyle.text,
                            border: `1.5px solid ${wtStyle.text}`,
                          }
                        : {
                            backgroundColor: 'var(--bg-canvas)',
                            color: 'var(--text-secondary)',
                            border: '1.5px solid var(--border-subtle)',
                          }
                    }
                  >
                    <span
                      className="inline-flex w-6 h-6 rounded-lg items-center justify-center shrink-0"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.55)' : wtStyle.bg,
                        color: wtStyle.text,
                      }}
                    >
                      <WorkTypeIcon type={t} className="w-3.5 h-3.5" animated={active} />
                    </span>
                    <span className="truncate">{WORK_TYPE_META[t].shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick date presets + native picker */}
          <div>
            <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              {workType === 'timed_quiz' ? 'Closes at' : 'Deadline'}
            </label>
            <div className="flex gap-1.5 mb-2 overflow-x-auto no-scrollbar">
              {[
                { label: 'Tonight 9 PM', iso: presetIso(0, 21) },
                { label: 'Tomorrow', iso: presetIso(1, 21) },
                { label: 'In 3 days', iso: presetIso(3, 21) },
                { label: 'In 1 week', iso: presetIso(7, 21) },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setDueLocal(toLocalDateTimeInput(p.iso))}
                  className="shrink-0 rounded-lg px-2.5 py-1 text-[12px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              type="datetime-local"
              required
              value={dueLocal}
              onChange={(e) => setDueLocal(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-[13.5px] tabular-nums outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            />
          </div>

          {workType === 'timed_quiz' && (
            <div>
              <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Quiz opens at (reminders anchor here)
              </label>
              <input
                type="datetime-local"
                value={opensLocal}
                onChange={(e) => setOpensLocal(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 text-[13.5px] tabular-nums outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={!title.trim()}
            className="w-full py-3 rounded-xl text-[14.5px] font-semibold text-white transition-all active:scale-[0.99] disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Save task
          </button>
        </form>
      )}
    </BottomSheet>
  );
}
