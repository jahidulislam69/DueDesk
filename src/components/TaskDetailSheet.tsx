import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, RotateCcw } from 'lucide-react';
import { AnimatedBellIcon, AnimatedTrashIcon } from './AnimatedIcons';
import {
  formatDeadlineLabel,
  fromLocalDateTimeInput,
  getEffectiveDueAt,
  toLocalDateTimeInput,
} from '../engines/dateFormatter';
import { computeTaskReminders } from '../engines/reminderEngine';
import {
  WORK_TYPE_META,
  type AppSettings,
  type Task,
  type TaskStatus,
  type WorkType,
} from '../types/task';
import { BottomSheet } from './BottomSheet';
import { getWorkTypeStyle, WorkTypeIcon } from './WorkTypeIcon';

interface TaskDetailSheetProps {
  task: Task | null;
  settings: AppSettings;
  onClose: () => void;
  onUpdate: (updated: Task) => void;
  onDelete: (id: string) => void;
}

const TYPES: WorkType[] = [
  'handwritten',
  'computer_file',
  'forum_post',
  'timed_quiz',
  'campus_exam',
];

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
];

export function TaskDetailSheet({
  task,
  settings,
  onClose,
  onUpdate,
  onDelete,
}: TaskDetailSheetProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [workType, setWorkType] = useState<WorkType>('handwritten');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dateLocal, setDateLocal] = useState('');

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setNotes(task.notes);
    setWorkType(task.workType);
    setStatus(task.status);
    setDateLocal(toLocalDateTimeInput(getEffectiveDueAt(task)));
  }, [task]);

  const draftTask = useMemo<Task | null>(() => {
    if (!task) return null;
    const pickedIso = dateLocal ? fromLocalDateTimeInput(dateLocal) : getEffectiveDueAt(task);
    const isOverridingPortal =
      task.source === 'portal' &&
      Math.abs(new Date(pickedIso).getTime() - new Date(task.dueAt).getTime()) >= 60000;

    return {
      ...task,
      title: title.trim() || task.title,
      notes,
      workType,
      status,
      dueAt: task.source === 'manual' ? pickedIso : task.dueAt,
      overrideDueAt:
        task.source === 'portal'
          ? isOverridingPortal
            ? pickedIso
            : undefined
          : undefined,
      needsTriage: workType === 'untyped' ? task.needsTriage : false,
      completedAt: status === 'done' ? task.completedAt ?? new Date().toISOString() : undefined,
      updatedAt: new Date().toISOString(),
    };
  }, [task, title, notes, workType, status, dateLocal]);

  const reminders = useMemo(() => {
    if (!draftTask) return [];
    return computeTaskReminders(draftTask, new Date(), settings);
  }, [draftTask, settings]);

  if (!task || !draftTask) return null;

  const handleSave = () => {
    onUpdate(draftTask);
    onClose();
  };

  const resetPortalOverride = () => {
    setDateLocal(toLocalDateTimeInput(task.dueAt));
  };

  return (
    <BottomSheet
      open={Boolean(task)}
      onClose={onClose}
      title={task.course}
      subtitle={task.source === 'portal' ? 'Synced from Moodle portal' : 'Added manually'}
    >
      <div className="space-y-4">
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl px-3.5 py-2.5 text-[15px] font-semibold outline-none"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
          }}
        />

        {/* Status segmented control */}
        <div>
          <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Status
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatus(s.value)}
                className="py-1.5 text-[13px] font-medium rounded-lg transition-all"
                style={
                  status === s.value
                    ? {
                        backgroundColor: 'var(--bg-surface)',
                        color: s.value === 'done' ? 'var(--success-text)' : 'var(--text-primary)',
                        boxShadow: 'var(--shadow-card)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Section-wise date warning */}
        {task.sectionDateFlag && (
          <div
            className="flex items-start gap-2.5 rounded-xl p-3 text-[12.5px]"
            style={{
              backgroundColor: 'var(--urgent-bg)',
              color: 'var(--urgent-text)',
              border: '1px solid var(--urgent-border)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Section date in description:</span> {task.sectionDateFlag}.
              You can override the deadline below — your custom date will survive future syncs.
            </div>
          </div>
        )}

        {/* Deadline / Override */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11.5px] font-semibold uppercase tracking-wider flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <CalendarClock className="w-3.5 h-3.5" />
              {draftTask.overrideDueAt ? 'Your custom date (overrides portal)' : 'Deadline'}
            </label>
            {draftTask.overrideDueAt && (
              <button
                type="button"
                onClick={resetPortalOverride}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium"
                style={{ color: 'var(--accent)' }}
              >
                <RotateCcw className="w-3 h-3" /> Reset to portal
              </button>
            )}
          </div>
          <input
            type="datetime-local"
            value={dateLocal}
            onChange={(e) => setDateLocal(e.target.value)}
            className="w-full rounded-xl px-3 py-2.5 text-[13.5px] tabular-nums outline-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />
          {task.source === 'portal' && (
            <p className="mt-1 text-[11.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Portal says: {formatDeadlineLabel(task.dueAt)}
              {task.opensAt ? ` · Opens ${formatDeadlineLabel(task.opensAt)}` : ''}
            </p>
          )}
        </div>

        {/* Work type */}
        <div>
          <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Work type
          </label>
          <div className="flex flex-wrap gap-1.5">
            {TYPES.map((t) => {
              const active = workType === t;
              const wtStyle = getWorkTypeStyle(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setWorkType(t)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all active:scale-95"
                  style={
                    active
                      ? {
                          backgroundColor: wtStyle.bg,
                          color: wtStyle.text,
                          border: `1.5px solid ${wtStyle.text}`,
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1.5px solid transparent',
                        }
                  }
                >
                  <WorkTypeIcon type={t} className="w-3.5 h-3.5" animated={active} />
                  {WORK_TYPE_META[t].shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Room number, syllabus, section rules, or links…"
            className="w-full rounded-xl p-3 text-[13px] outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />
        </div>

        {/* Scheduled reminders preview */}
        <div
          className="rounded-xl p-3 space-y-2"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <AnimatedBellIcon className="w-3.5 h-3.5" />
            Planned reminders ({reminders.length})
          </div>
          {status === 'done' ? (
            <p className="text-[12px]" style={{ color: 'var(--success-text)' }}>
              All remaining reminders cancelled because this task is Done.
            </p>
          ) : reminders.length === 0 ? (
            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              No upcoming reminders scheduled.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {reminders.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 text-[12px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span className="tabular-nums font-medium">
                    {formatDeadlineLabel(r.fireAt)}
                    {r.shiftedForQuietHours ? ' (shifted)' : ''}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10.5px] font-medium"
                    style={
                      r.channel === 'urgent'
                        ? { backgroundColor: 'var(--urgent-bg)', color: 'var(--urgent-text)' }
                        : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
                    }
                  >
                    {r.channel === 'urgent' ? 'Urgent' : 'Reminder'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
            className="group inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-3 text-[13.5px] font-medium"
            style={{
              backgroundColor: 'var(--urgent-bg)',
              color: 'var(--urgent-text)',
            }}
          >
            <AnimatedTrashIcon className="w-4 h-4" />
            <span>Remove</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 rounded-xl text-[14.5px] font-semibold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Save changes
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
