import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  History,
  Link2,
  X,
} from 'lucide-react';
import {
  AnimatedRefreshIcon,
  AnimatedSearchIcon,
} from '../components/AnimatedIcons';
import { TaskRow } from '../components/TaskRow';
import { getCourseColor } from '../components/WorkTypeIcon';
import { formatShortDate } from '../engines/dateFormatter';
import { groupTasksByPriority } from '../engines/priorityEngine';
import type { AppSettings, PriorityGroup, Task } from '../types/task';

interface TodayScreenProps {
  tasks: Task[];
  settings: AppSettings;
  isSyncing: boolean;
  onSyncNow: () => void;
  onOpenSettings: () => void;
  onToggleDone: (task: Task) => void;
  onOpenTask: (task: Task) => void;
}

function getGroupDotColor(group: PriorityGroup): string {
  switch (group) {
    case 'overdue':
      return 'var(--urgent-dot)';
    case 'do_now':
      return 'var(--donow-dot)';
    case 'coming_up':
      return 'var(--coming-dot)';
    default:
      return 'var(--later-dot)';
  }
}

function getGroupBadgeStyle(group: PriorityGroup) {
  switch (group) {
    case 'overdue':
      return { backgroundColor: 'var(--urgent-bg)', color: 'var(--urgent-text)' };
    case 'do_now':
      return { backgroundColor: 'var(--donow-bg)', color: 'var(--donow-text)' };
    case 'coming_up':
      return { backgroundColor: 'var(--coming-bg)', color: 'var(--coming-text)' };
    default:
      return { backgroundColor: 'var(--later-bg)', color: 'var(--later-text)' };
  }
}

export function TodayScreen({
  tasks,
  settings,
  isSyncing,
  onSyncNow,
  onOpenSettings,
  onToggleDone,
  onOpenTask,
}: TodayScreenProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('ALL');
  const [showHistory, setShowHistory] = useState(false);

  const coursesInTasks = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      if (t.course) set.add(t.course);
    }
    return Array.from(set).sort();
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (selectedCourse !== 'ALL' && t.course !== selectedCourse) return false;
      if (q) {
        const hay = `${t.title} ${t.course} ${t.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, selectedCourse, query]);

  const activeGroups = useMemo(
    () => groupTasksByPriority(filteredTasks, new Date(), settings.leadTimes),
    [filteredTasks, settings.leadTimes]
  );

  const completedTasks = useMemo(
    () =>
      filteredTasks
        .filter((t) => t.status === 'done')
        .sort(
          (a, b) =>
            new Date(b.completedAt ?? b.updatedAt).getTime() -
            new Date(a.completedAt ?? a.updatedAt).getTime()
        ),
    [filteredTasks]
  );

  const urgentCount = useMemo(() => {
    return activeGroups
      .filter((g) => g.group === 'overdue' || g.group === 'do_now')
      .reduce((acc, g) => acc + g.tasks.length, 0);
  }, [activeGroups]);

  const totalActive = useMemo(
    () => activeGroups.reduce((acc, g) => acc + g.tasks.length, 0),
    [activeGroups]
  );

  const staleSync = useMemo(() => {
    if (!settings.portalUrl || !settings.lastSyncAt) return false;
    return Date.now() - new Date(settings.lastSyncAt).getTime() > 24 * 3600 * 1000;
  }, [settings.portalUrl, settings.lastSyncAt]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 pt-1">
        <div>
          <p className="text-[12.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {formatShortDate(new Date())}
          </p>
          <h1 className="text-[24px] font-bold tracking-[-0.025em] leading-tight mt-0.5">
            Today
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {totalActive === 0
              ? 'All clear for now'
              : urgentCount > 0
                ? `${urgentCount} to focus on now · ${totalActive} open`
                : `${totalActive} upcoming · nothing urgent today`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setQuery('');
            }}
            aria-label="Search tasks"
            className="p-2 rounded-xl transition-colors"
            style={{
              backgroundColor: searchOpen ? 'var(--accent-soft)' : 'var(--bg-surface)',
              color: searchOpen ? 'var(--accent)' : 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {searchOpen ? <X className="w-4 h-4" /> : <AnimatedSearchIcon className="w-4 h-4" />}
          </button>

          {settings.portalUrl && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              aria-label="Sync portal"
              className="p-2 rounded-xl transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <AnimatedRefreshIcon className="w-4 h-4" active={isSyncing} />
            </button>
          )}
        </div>
      </header>

      {/* Sync error / expired URL / 24h stale banner */}
      {(settings.lastSyncStatus === 'expired' ||
        settings.lastSyncStatus === 'error' ||
        staleSync) && (
        <div
          className="flex items-start justify-between gap-3 rounded-2xl px-3.5 py-3 text-[12.5px]"
          style={{
            backgroundColor:
              settings.lastSyncStatus === 'expired' ? 'var(--urgent-bg)' : 'var(--donow-bg)',
            color:
              settings.lastSyncStatus === 'expired' ? 'var(--urgent-text)' : 'var(--donow-text)',
            border: `1px solid ${
              settings.lastSyncStatus === 'expired'
                ? 'var(--urgent-border)'
                : 'var(--donow-border)'
            }`,
          }}
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                {settings.lastSyncStatus === 'expired'
                  ? 'Portal URL expired'
                  : staleSync
                    ? 'No sync in over 24 hours'
                    : 'Portal sync failed'}
              </div>
              <div className="opacity-90 mt-0.5">
                {settings.lastSyncError || 'Tap Sync to fetch the latest deadlines.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={settings.lastSyncStatus === 'expired' ? onOpenSettings : onSyncNow}
            className="shrink-0 rounded-lg px-2.5 py-1 text-[12px] font-semibold"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
          >
            {settings.lastSyncStatus === 'expired' ? 'Fix URL' : 'Retry'}
          </button>
        </div>
      )}

      {/* Search bar */}
      {searchOpen && (
        <div className="animate-fade-in">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, course, or notes…"
            className="w-full rounded-xl px-3.5 py-2.5 text-[13.5px] outline-none"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
            }}
          />
        </div>
      )}

      {/* Course filter rail + Completed history toggle */}
      {(coursesInTasks.length > 0 || completedTasks.length > 0) && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCourse('ALL');
              setShowHistory(false);
            }}
            className="shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-all"
            style={
              !showHistory && selectedCourse === 'ALL'
                ? { backgroundColor: 'var(--text-primary)', color: 'var(--bg-canvas)' }
                : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }
            }
          >
            All
          </button>

          {coursesInTasks.map((c) => {
            const active = !showHistory && selectedCourse === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setSelectedCourse(c);
                  setShowHistory(false);
                }}
                className="shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-all"
                style={
                  active
                    ? { backgroundColor: 'var(--text-primary)', color: 'var(--bg-canvas)' }
                    : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }
                }
              >
                <span
                  className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                  style={{ backgroundColor: active ? '#FFFFFF' : getCourseColor(c) }}
                />
                {c}
              </button>
            );
          })}

          {completedTasks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-all"
              style={
                showHistory
                  ? { backgroundColor: 'var(--success-text)', color: '#FFFFFF' }
                  : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
              }
            >
              <History className="w-3.5 h-3.5" />
              Done ({completedTasks.length})
            </button>
          )}
        </div>
      )}

      {/* Main list: Completed history OR Priority groups */}
      {showHistory ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[13px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Completed history
            </h2>
            <span className="text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {completedTasks.length} submitted
            </span>
          </div>
          {completedTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onToggleDone={onToggleDone}
              onOpen={onOpenTask}
            />
          ))}
        </section>
      ) : activeGroups.length === 0 ? (
        <div
          className="rounded-3xl p-8 text-center space-y-3 mt-4"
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
            <h2 className="text-[16px] font-semibold">
              {tasks.length === 0 ? 'No deadlines yet' : 'Nothing due right now'}
            </h2>
            <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-muted)' }}>
              {tasks.length === 0
                ? settings.portalUrl
                  ? 'Tap Sync above to pull deadlines from Moodle, or tap + Add for a manual task.'
                  : 'Connect your WUB Moodle calendar URL in Settings, or tap + Add to create a task.'
                : 'You are completely caught up for this filter. Enjoy the calm.'}
            </p>
          </div>
          {tasks.length === 0 && !settings.portalUrl && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <Link2 className="w-3.5 h-3.5" />
              Connect Moodle calendar
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {activeGroups.map((bucket) => (
            <section key={bucket.group} className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      bucket.group === 'overdue' || bucket.group === 'do_now'
                        ? 'animate-pulse-ring'
                        : ''
                    }`}
                    style={{
                      backgroundColor: getGroupDotColor(bucket.group),
                      color: getGroupDotColor(bucket.group),
                    }}
                  />
                  <h2 className="text-[13.5px] font-bold tracking-[-0.01em]">
                    {bucket.title}
                  </h2>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                    style={getGroupBadgeStyle(bucket.group)}
                  >
                    {bucket.tasks.length}
                  </span>
                </div>
                <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  {bucket.badge}
                </span>
              </div>

              <div className="space-y-2">
                {bucket.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    group={bucket.group}
                    onToggleDone={onToggleDone}
                    onOpen={onOpenTask}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
