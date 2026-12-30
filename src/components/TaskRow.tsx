import { useState, type CSSProperties } from 'react';
import { AlertTriangle, CalendarClock, Globe, PencilLine } from 'lucide-react';
import { AnimatedCheckIcon } from './AnimatedIcons';
import { formatRelativeDue } from '../engines/dateFormatter';
import { WORK_TYPE_META, type PriorityGroup, type Task } from '../types/task';
import { getCourseColor, getWorkTypeStyle, WorkTypeIcon } from './WorkTypeIcon';

interface TaskRowProps {
  task: Task;
  group?: PriorityGroup;
  onToggleDone: (task: Task) => void;
  onOpen: (task: Task) => void;
}

const CONFETTI = [
  { tx: '-14px', ty: '-14px', color: '#6366F1' },
  { tx: '14px', ty: '-12px', color: '#F97316' },
  { tx: '-16px', ty: '8px', color: '#10B981' },
  { tx: '15px', ty: '10px', color: '#EC4899' },
  { tx: '0px', ty: '-18px', color: '#F59E0B' },
];

function getUrgencyStyle(group?: PriorityGroup) {
  switch (group) {
    case 'overdue':
      return {
        dot: 'var(--urgent-dot)',
        bg: 'var(--urgent-bg)',
        text: 'var(--urgent-text)',
        border: 'var(--urgent-border)',
        bar: 'var(--urgent-dot)',
      };
    case 'do_now':
      return {
        dot: 'var(--donow-dot)',
        bg: 'var(--donow-bg)',
        text: 'var(--donow-text)',
        border: 'var(--donow-border)',
        bar: 'var(--donow-dot)',
      };
    case 'coming_up':
      return {
        dot: 'var(--coming-dot)',
        bg: 'var(--coming-bg)',
        text: 'var(--coming-text)',
        border: 'var(--coming-border)',
        bar: 'var(--coming-dot)',
      };
    default:
      return {
        dot: 'var(--later-dot)',
        bg: 'var(--later-bg)',
        text: 'var(--later-text)',
        border: 'var(--later-border)',
        bar: 'transparent',
      };
  }
}

export function TaskRow({ task, group, onToggleDone, onOpen }: TaskRowProps) {
  const [bursting, setBursting] = useState(false);
  const isDone = task.status === 'done';
  const isDoing = task.status === 'doing';
  const urgency = getUrgencyStyle(group);
  const wtStyle = getWorkTypeStyle(task.workType);
  const courseColor = getCourseColor(task.course);
  const dueText = formatRelativeDue(task);
  const meta = WORK_TYPE_META[task.workType];

  const handleCheck = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isDone) {
      setBursting(true);
      setTimeout(() => setBursting(false), 550);
    }
    onToggleDone(task);
  };

  return (
    <div
      className="group relative flex items-start gap-3 rounded-2xl pl-4 pr-3.5 py-3 overflow-hidden transition-all duration-200 hover:-translate-y-[1px] active:scale-[0.985]"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-card)',
        opacity: isDone ? 0.68 : 1,
      }}
    >
      {/* Left color urgency accent strip */}
      {!isDone && urgency.bar !== 'transparent' && (
        <span
          className="absolute left-0 top-2.5 bottom-2.5 w-[3.5px] rounded-r-full"
          style={{ backgroundColor: urgency.bar }}
        />
      )}

      {/* Tactile completion button with playful confetti burst */}
      <div className="relative mt-0.5 shrink-0">
        <button
          type="button"
          onClick={handleCheck}
          aria-label={isDone ? `Mark "${task.title}" as to do` : `Mark "${task.title}" as done`}
          className={`flex h-[23px] w-[23px] items-center justify-center rounded-full transition-all ${
            isDone ? 'animate-check-pop' : 'hover:scale-110'
          }`}
          style={
            isDone
              ? { backgroundColor: 'var(--success-text)', color: '#FFFFFF' }
              : isDoing
                ? {
                    border: `2px dashed ${urgency.dot}`,
                    backgroundColor: urgency.bg,
                  }
                : {
                    border: '2px solid var(--border-strong)',
                    backgroundColor: 'transparent',
                  }
          }
        >
          {isDone && <AnimatedCheckIcon className="w-3.5 h-3.5" />}
          {!isDone && isDoing && (
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: urgency.dot }}
            />
          )}
        </button>

        {bursting &&
          CONFETTI.map((c, idx) => (
            <span
              key={idx}
              className="confetti-particle pointer-events-none absolute left-1/2 top-1/2 w-1.5 h-1.5 rounded-full"
              style={
                {
                  backgroundColor: c.color,
                  '--tx': c.tx,
                  '--ty': c.ty,
                } as CSSProperties
              }
            />
          ))}
      </div>

      {/* Main clickable body */}
      <button
        type="button"
        onClick={() => onOpen(task)}
        className="flex-1 min-w-0 text-left"
      >
        <div className="flex items-start justify-between gap-2">
          <h3
            className={`text-[14.5px] font-semibold leading-snug tracking-[-0.01em] ${
              isDone ? 'line-through' : ''
            }`}
            style={{ color: 'var(--text-primary)' }}
          >
            {task.title}
          </h3>

          {/* Signature colorful work-type icon badge */}
          <span
            className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3"
            style={{
              backgroundColor: wtStyle.bg,
              color: wtStyle.text,
            }}
            title={meta.label}
          >
            <WorkTypeIcon
              type={task.workType}
              className="w-3.5 h-3.5"
              animated={!isDone && (group === 'overdue' || group === 'do_now')}
            />
          </span>
        </div>

        {/* Course with signature color dot + relative deadline */}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
          <span className="inline-flex items-center gap-1.5 font-medium truncate max-w-[175px]" style={{ color: 'var(--text-secondary)' }}>
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: courseColor }}
            />
            <span className="truncate">{task.course}</span>
          </span>
          <span style={{ color: 'var(--border-strong)' }}>·</span>
          <span
            className="tabular-nums font-semibold"
            style={{
              color:
                !isDone && group === 'overdue'
                  ? 'var(--urgent-text)'
                  : !isDone && group === 'do_now'
                    ? 'var(--donow-text)'
                    : !isDone && group === 'coming_up'
                      ? 'var(--coming-text)'
                      : 'var(--text-muted)',
            }}
          >
            {dueText}
          </span>
        </div>

        {/* Colorful metadata tags row */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
            style={{
              backgroundColor: wtStyle.bg,
              color: wtStyle.text,
            }}
          >
            <WorkTypeIcon type={task.workType} className="w-2.5 h-2.5" />
            {meta.shortLabel}
          </span>

          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            {task.source === 'portal' ? (
              <>
                <Globe className="w-2.5 h-2.5" /> Portal
              </>
            ) : (
              <>
                <PencilLine className="w-2.5 h-2.5" /> Manual
              </>
            )}
          </span>

          {isDoing && !isDone && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
              style={{
                backgroundColor: 'var(--coming-bg)',
                color: 'var(--coming-text)',
              }}
            >
              In progress
            </span>
          )}

          {task.overrideDueAt && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <CalendarClock className="w-2.5 h-2.5" /> Custom date
            </span>
          )}

          {task.portalDateChanged && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
              style={{
                backgroundColor: 'var(--donow-bg)',
                color: 'var(--donow-text)',
                border: '1px solid var(--donow-border)',
              }}
            >
              <AlertTriangle className="w-2.5 h-2.5 animate-icon-wiggle" /> Date changed
            </span>
          )}

          {task.sectionDateFlag && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
              style={{
                backgroundColor: 'var(--urgent-bg)',
                color: 'var(--urgent-text)',
              }}
            >
              <AlertTriangle className="w-2.5 h-2.5" /> {task.sectionDateFlag}
            </span>
          )}
        </div>
      </button>
    </div>
  );
}
