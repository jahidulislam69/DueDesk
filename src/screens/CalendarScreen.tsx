import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TaskRow } from '../components/TaskRow';
import {
  formatShortDate,
  getEffectiveDueAt,
  isMidnightDeadline,
  isSameDay,
} from '../engines/dateFormatter';
import { classifyTaskPriority, compareTasksInGroup } from '../engines/priorityEngine';
import type { AppSettings, Task } from '../types/task';

interface CalendarScreenProps {
  tasks: Task[];
  settings: AppSettings;
  onToggleDone: (task: Task) => void;
  onOpenTask: (task: Task) => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Maps a task to its display calendar day (applying the midnight rule so
 * 00:00 on 8 Dec appears on 7 Dec!).
 */
function getDisplayDay(task: Task): Date {
  const d = new Date(getEffectiveDueAt(task));
  if (isMidnightDeadline(d)) {
    d.setDate(d.getDate() - 1);
  }
  return d;
}

export function CalendarScreen({
  tasks,
  settings,
  onToggleDone,
  onOpenTask,
}: CalendarScreenProps) {
  const today = new Date();
  const [viewMonth, setViewMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);

  const daysGrid = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [viewMonth]);

  const tasksByDayKey = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      const d = getDisplayDay(t);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const list = map.get(key) ?? [];
      list.push(t);
      map.set(key, list);
    }
    return map;
  }, [tasks]);

  const selectedKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const selectedTasks = useMemo(() => {
    const list = tasksByDayKey.get(selectedKey) ?? [];
    return [...list].sort(compareTasksInGroup);
  }, [tasksByDayKey, selectedKey]);

  const prevMonth = () =>
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  const nextMonth = () =>
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.025em]">Calendar</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            {MONTH_NAMES[viewMonth.getMonth()]} {viewMonth.getFullYear()}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(now);
            }}
            className="px-2.5 py-1.5 rounded-xl text-[12px] font-semibold mr-1"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Today
          </button>
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous month"
            className="p-2 rounded-xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next month"
            className="p-2 rounded-xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Month grid card */}
      <div
        className="rounded-2xl p-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="grid grid-cols-7 mb-1.5">
          {WEEKDAY_HEADERS.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] font-semibold py-1"
              style={{ color: 'var(--text-muted)' }}
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {daysGrid.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;
            const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
            const dayTasks = tasksByDayKey.get(key) ?? [];
            const activeDayTasks = dayTasks.filter((t) => t.status !== 'done');
            const isSelected = isSameDay(day, selectedDate);
            const isToday = isSameDay(day, today);
            const hasOverdue = activeDayTasks.some(
              (t) => classifyTaskPriority(t, today, settings.leadTimes) === 'overdue'
            );

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(day)}
                className="relative flex flex-col items-center justify-center h-10 rounded-xl transition-all"
                style={
                  isSelected
                    ? { backgroundColor: 'var(--accent)', color: '#FFFFFF' }
                    : isToday
                      ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                      : { color: 'var(--text-primary)' }
                }
              >
                <span className="text-[13px] font-medium tabular-nums">
                  {day.getDate()}
                </span>
                <div className="flex items-center gap-0.5 h-1.5 mt-0.5">
                  {activeDayTasks.slice(0, 3).map((t) => (
                    <span
                      key={t.id}
                      className="w-1 h-1 rounded-full"
                      style={{
                        backgroundColor: isSelected
                          ? '#FFFFFF'
                          : hasOverdue
                            ? 'var(--urgent-dot)'
                            : 'var(--accent)',
                      }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Agenda for selected day */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[14px] font-semibold">
            {formatShortDate(selectedDate)}
          </h2>
          <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        {selectedTasks.length === 0 ? (
          <div
            className="rounded-2xl p-6 text-center text-[13.5px]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            Nothing due on {formatShortDate(selectedDate)}.
          </div>
        ) : (
          <div className="space-y-2">
            {selectedTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                group={classifyTaskPriority(task, today, settings.leadTimes)}
                onToggleDone={onToggleDone}
                onOpen={onOpenTask}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
