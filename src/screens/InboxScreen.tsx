import { AlertTriangle, ArrowRight, CheckCircle2, Inbox as InboxIcon } from 'lucide-react';
import { getWorkTypeStyle, WorkTypeIcon } from '../components/WorkTypeIcon';
import { formatDeadlineLabel } from '../engines/dateFormatter';
import { WORK_TYPE_META, type Task, type WorkType } from '../types/task';

interface InboxScreenProps {
  tasks: Task[];
  onAssignWorkType: (task: Task, workType: WorkType) => void;
  onAcknowledgeDateChange: (task: Task, keepOverride: boolean) => void;
  onOpenTask: (task: Task) => void;
}

const PICKABLE_TYPES: WorkType[] = [
  'handwritten',
  'computer_file',
  'forum_post',
  'timed_quiz',
  'campus_exam',
];

export function InboxScreen({
  tasks,
  onAssignWorkType,
  onAcknowledgeDateChange,
  onOpenTask,
}: InboxScreenProps) {
  const needsType = tasks.filter(
    (t) => t.status !== 'done' && (t.needsTriage || t.workType === 'untyped')
  );
  const dateChanged = tasks.filter(
    (t) => t.status !== 'done' && t.portalDateChanged
  );

  const isEmpty = needsType.length === 0 && dateChanged.length === 0;

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-[24px] font-bold tracking-[-0.025em]">Inbox</h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Pick a work type once for new portal tasks, or review teacher date changes.
        </p>
      </header>

      {isEmpty ? (
        <div
          className="rounded-3xl p-8 text-center space-y-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center animate-float-slow"
            style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' }}
          >
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-[16px] font-semibold">Inbox zero</h2>
            <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
              Every portal task has a work type and an active reminder schedule.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Date changed by teacher */}
          {dateChanged.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 px-0.5">
                <AlertTriangle className="w-4 h-4" style={{ color: 'var(--donow-dot)' }} />
                <h2 className="text-[13.5px] font-semibold">
                  Date changed on portal ({dateChanged.length})
                </h2>
              </div>

              {dateChanged.map((task) => (
                <div
                  key={task.id}
                  className="rounded-2xl p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--donow-border)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="w-full text-left"
                  >
                    <div className="text-[12px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      {task.course}
                    </div>
                    <div className="text-[15px] font-semibold mt-0.5">{task.title}</div>
                  </button>

                  <div
                    className="flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] tabular-nums"
                    style={{ backgroundColor: 'var(--donow-bg)', color: 'var(--donow-text)' }}
                  >
                    {task.portalPreviousDueAt && (
                      <>
                        <span className="line-through opacity-75">
                          {formatDeadlineLabel(task.portalPreviousDueAt)}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                    <span className="font-semibold">{formatDeadlineLabel(task.dueAt)}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onAcknowledgeDateChange(task, false)}
                      className="flex-1 py-2 rounded-xl text-[13px] font-semibold text-white"
                      style={{ backgroundColor: 'var(--accent)' }}
                    >
                      Use new portal date
                    </button>
                    {task.overrideDueAt && (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeDateChange(task, true)}
                        className="px-3 py-2 rounded-xl text-[13px] font-medium"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Keep mine
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* New portal items needing a work type */}
          {needsType.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 px-0.5">
                <InboxIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h2 className="text-[13.5px] font-semibold">
                  Pick work type ({needsType.length})
                </h2>
              </div>

              {needsType.map((task) => (
                <div
                  key={task.id}
                  className="rounded-2xl p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-medium">{task.course}</span>
                      <span className="tabular-nums">{formatDeadlineLabel(task.dueAt)}</span>
                    </div>
                    <div className="text-[15px] font-semibold mt-0.5">{task.title}</div>
                    {task.notes && (
                      <p className="text-[12.5px] mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {task.notes}
                      </p>
                    )}
                  </button>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Tap to set schedule
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PICKABLE_TYPES.map((wt) => {
                        const style = getWorkTypeStyle(wt);
                        return (
                          <button
                            key={wt}
                            type="button"
                            onClick={() => onAssignWorkType(task, wt)}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all hover:scale-[1.03] active:scale-95"
                            style={{
                              backgroundColor: style.bg,
                              color: style.text,
                            }}
                          >
                            <WorkTypeIcon type={wt} className="w-3.5 h-3.5" />
                            {WORK_TYPE_META[wt].shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
