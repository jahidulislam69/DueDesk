import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatedAddDeadlineIcon,
  AnimatedBellIcon,
  AnimatedCalendarNavIcon,
  AnimatedInboxNavIcon,
  AnimatedSettingsNavIcon,
  AnimatedTodayNavIcon,
} from './components/AnimatedIcons';
import { BugReportSheet } from './components/BugReportSheet';
import { OnboardingFlow } from './components/OnboardingFlow';
import { QuickAddSheet } from './components/QuickAddSheet';
import { TaskDetailSheet } from './components/TaskDetailSheet';
import { UpdatePromptSheet } from './components/UpdatePromptSheet';
import { CalendarScreen } from './screens/CalendarScreen';
import { InboxScreen } from './screens/InboxScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TodayScreen } from './screens/TodayScreen';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  checkNotificationPermission,
  requestNotificationPermission,
  rescheduleAllNotifications,
  scheduleSnoozeNotification,
} from './services/notifications';
import { syncFromIcsText, syncFromPortalUrl } from './services/portalSync';
import { loadSettings, loadTasks, saveSettings, saveTasks } from './services/storage';
import {
  checkForAppUpdate,
  notifyUpdateAvailable,
  shouldAutoCheckUpdate,
  type AppUpdateInfo,
} from './services/updater';
import type { AppSettings, Task, WorkType } from './types/task';

type Tab = 'today' | 'inbox' | 'calendar' | 'settings';

interface ToastState {
  message: string;
  undoTask?: Task;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [showNotifNudge, setShowNotifNudge] = useState(false);
  const [bugReportOpen, setBugReportOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const didInitialSync = useRef(false);

  // Persist tasks & reschedule notifications
  useEffect(() => {
    saveTasks(tasks);
    void rescheduleAllNotifications(tasks, settings);
  }, [tasks, settings]);

  // Persist settings
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Keep notification permission state synced with OS & handle Done/Snooze notification actions
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void checkNotificationPermission().then((granted) => {
      setSettings((prev) =>
        prev.notificationsEnabled === granted ? prev : { ...prev, notificationsEnabled: granted }
      );
    });

    const listenerPromise = LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (event) => {
        if (event.notification.extra?.kind === 'app_update') {
          const url = event.notification.extra?.downloadUrl as string | undefined;
          if (url) window.open(url, '_blank', 'noopener,noreferrer');
          return;
        }

        const taskId = event.notification.extra?.taskId as string | undefined;
        if (!taskId) return;

        if (event.actionId === 'done') {
          const nowIso = new Date().toISOString();
          setTasks((prev) =>
            prev.map((t) =>
              t.id === taskId
                ? { ...t, status: 'done', completedAt: nowIso, updatedAt: nowIso }
                : t
            )
          );
        } else if (event.actionId === 'snooze_1h' || event.actionId === 'snooze_8pm') {
          const mode = event.actionId === 'snooze_1h' ? '1h' : '8pm';
          setTasks((prev) => {
            const target = prev.find((t) => t.id === taskId);
            if (target) void scheduleSnoozeNotification(target, mode);
            return prev;
          });
        }
      }
    );

    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, []);

  // Theme management
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const dark =
        settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      root.classList.toggle('dark', dark);
    };

    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);

  const showToast = useCallback((message: string, undoTask?: Task) => {
    setToast({ message, undoTask });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSyncNow = useCallback(
    async (overrideUrl?: string, silent = false) => {
      const url = overrideUrl ?? settings.portalUrl;
      if (!url) return;
      setIsSyncing(true);
      const outcome = await syncFromPortalUrl(url, tasks);
      setIsSyncing(false);

      if (outcome.ok) {
        setTasks(outcome.result.tasks);
        const mergedCourses = Array.from(
          new Set([...settings.courses, ...outcome.result.newCourses])
        );
        updateSettings({
          lastSyncAt: new Date().toISOString(),
          lastSyncStatus: 'ok',
          lastSyncError: undefined,
          courses: mergedCourses,
        });
        if (!silent || outcome.result.addedCount > 0 || outcome.result.dateChangedCount > 0) {
          showToast(
            outcome.result.addedCount > 0 || outcome.result.dateChangedCount > 0
              ? `Synced · ${outcome.result.addedCount} new, ${outcome.result.dateChangedCount} date changes`
              : 'Synced · everything is up to date'
          );
        }
      } else {
        updateSettings({
          lastSyncStatus: outcome.kind,
          lastSyncError: outcome.message,
        });
        if (!silent) showToast(outcome.message);
      }
    },
    [settings.portalUrl, settings.courses, tasks, updateSettings, showToast]
  );

  // Automatic Moodle sync on app open (and when returning after 15+ minutes)
  useEffect(() => {
    if (!settings.onboardingComplete || !settings.portalUrl) return;
    if (!didInitialSync.current) {
      didInitialSync.current = true;
      void handleSyncNow(settings.portalUrl, true);
    }
    const onVisibility = () => {
      if (document.visibilityState !== 'visible' || !settings.portalUrl) return;
      const last = settings.lastSyncAt ? new Date(settings.lastSyncAt).getTime() : 0;
      if (Date.now() - last > 15 * 60 * 1000) {
        void handleSyncNow(settings.portalUrl, true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [settings.onboardingComplete, settings.portalUrl, settings.lastSyncAt, handleSyncNow]);

  // Automatic GitHub Releases update check (throttled every 6 hours)
  useEffect(() => {
    if (!settings.onboardingComplete || !shouldAutoCheckUpdate(6)) return;
    void checkForAppUpdate().then((res) => {
      if (res.ok && res.info.updateAvailable) {
        setUpdateInfo(res.info);
        void notifyUpdateAvailable(res.info);
      }
    });
  }, [settings.onboardingComplete]);

  const handleManualUpdateCheck = async () => {
    setCheckingUpdate(true);
    const res = await checkForAppUpdate();
    setCheckingUpdate(false);
    if (!res.ok) {
      showToast(res.message);
    } else if (res.info.updateAvailable) {
      setUpdateInfo(res.info);
      void notifyUpdateAvailable(res.info);
    } else {
      showToast(`You're up to date (v${res.info.currentVersion})`);
    }
  };

  const handleImportIcs = useCallback(
    (icsText: string) => {
      const outcome = syncFromIcsText(icsText, tasks);
      if (outcome.ok) {
        setTasks(outcome.result.tasks);
        const mergedCourses = Array.from(
          new Set([...settings.courses, ...outcome.result.newCourses])
        );
        updateSettings({
          lastSyncAt: new Date().toISOString(),
          lastSyncStatus: 'ok',
          lastSyncError: undefined,
          courses: mergedCourses,
        });
        showToast(
          `Imported .ics · ${outcome.result.addedCount} new, ${outcome.result.dateChangedCount} changed`
        );
      } else {
        showToast(outcome.message);
      }
    },
    [tasks, settings.courses, updateSettings, showToast]
  );

  const handleSaveNewTask = (draft: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
    const nowIso = new Date().toISOString();
    const newTask: Task = {
      ...draft,
      id: `manual-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setTasks((prev) => [newTask, ...prev]);

    // Contextual permission prompts per PRD
    if (!settings.notificationsEnabled) {
      setShowNotifNudge(true);
    } else if (draft.workType === 'timed_quiz' && !settings.exactAlarmsPrompted) {
      updateSettings({ exactAlarmsPrompted: true });
      showToast('Quiz added · Exact alarms keep 10-min alerts on time');
    } else {
      showToast(`Added "${newTask.title}"`);
    }
  };

  const handleToggleDone = (task: Task) => {
    const nowIso = new Date().toISOString();
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'done' ? nowIso : undefined,
              updatedAt: nowIso,
            }
          : t
      )
    );

    if (nextStatus === 'done') {
      showToast(`Done: ${task.title}`, task);
    }
  };

  const handleUndo = () => {
    if (!toast?.undoTask) return;
    const restored = toast.undoTask;
    setTasks((prev) => prev.map((t) => (t.id === restored.id ? restored : t)));
    setToast(null);
  };

  const handleUpdateTask = (updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    showToast('Task updated');
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task deleted');
  };

  const handleAssignWorkType = (task: Task, workType: WorkType) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, workType, needsTriage: false, updatedAt: new Date().toISOString() }
          : t
      )
    );
    showToast('Schedule updated');
  };

  const handleAcknowledgeDateChange = (task: Task, keepOverride: boolean) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              portalDateChanged: false,
              portalPreviousDueAt: undefined,
              overrideDueAt: keepOverride ? t.overrideDueAt : undefined,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
    showToast(keepOverride ? 'Kept your custom date' : 'Updated to new portal date');
  };

  const handleAddCourse = (course: string) => {
    if (settings.courses.includes(course)) return;
    updateSettings({ courses: [...settings.courses, course] });
  };

  const inboxCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status !== 'done' &&
          (t.needsTriage || t.workType === 'untyped' || t.portalDateChanged)
      ).length,
    [tasks]
  );

  if (!settings.onboardingComplete) {
    return (
      <OnboardingFlow
        onComplete={({ portalUrl, notificationsEnabled }) => {
          updateSettings({
            portalUrl,
            notificationsEnabled,
            onboardingComplete: true,
          });
          if (portalUrl) {
            void handleSyncNow(portalUrl);
          }
        }}
      />
    );
  }

  return (
    <div
      className="min-h-dvh max-w-[480px] mx-auto flex flex-col relative"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        backgroundImage: 'var(--header-glow)',
        backgroundRepeat: 'no-repeat',
        backgroundSize: '100% 240px',
      }}
    >
      {/* Contextual notification permission prompt (after first task) */}
      {showNotifNudge && !settings.notificationsEnabled && (
        <div
          className="mx-4 mt-3 rounded-2xl p-3.5 flex items-center justify-between gap-3 animate-fade-in"
          style={{
            backgroundColor: 'var(--accent-soft)',
            border: '1px solid var(--coming-border)',
          }}
        >
          <div className="flex items-start gap-2.5 text-[12.5px]">
            <AnimatedBellIcon className="w-4 h-4 shrink-0 mt-0.5" loop />
            <div>
              <span className="font-semibold">Turn on reminders?</span> DueDesk nudges you early enough to finish before deadlines.
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const granted = await requestNotificationPermission();
                updateSettings({ notificationsEnabled: granted });
                setShowNotifNudge(false);
                showToast(granted ? 'Reminders enabled' : 'Notifications blocked by system');
              }}
              className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Allow
            </button>
            <button
              type="button"
              onClick={() => setShowNotifNudge(false)}
              className="px-2 py-1.5 text-[12px]"
              style={{ color: 'var(--text-muted)' }}
            >
              Later
            </button>
          </div>
        </div>
      )}

      {/* Active screen */}
      <main className="flex-1 px-4 pt-4 pb-28">
        {activeTab === 'today' && (
          <TodayScreen
            tasks={tasks}
            settings={settings}
            isSyncing={isSyncing}
            onSyncNow={() => void handleSyncNow()}
            onOpenSettings={() => setActiveTab('settings')}
            onToggleDone={handleToggleDone}
            onOpenTask={setSelectedTask}
          />
        )}

        {activeTab === 'inbox' && (
          <InboxScreen
            tasks={tasks}
            onAssignWorkType={handleAssignWorkType}
            onAcknowledgeDateChange={handleAcknowledgeDateChange}
            onOpenTask={setSelectedTask}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarScreen
            tasks={tasks}
            settings={settings}
            onToggleDone={handleToggleDone}
            onOpenTask={setSelectedTask}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            settings={settings}
            tasks={tasks}
            isSyncing={isSyncing}
            onUpdateSettings={updateSettings}
            onSyncNow={(url) => void handleSyncNow(url)}
            onImportIcs={handleImportIcs}
            onRestoreBackup={(restoredTasks, settingsPatch) => {
              setTasks(restoredTasks);
              if (settingsPatch) {
                updateSettings({ ...settingsPatch, onboardingComplete: true });
              }
            }}
            onShowToast={showToast}
            onOpenBugReport={() => setBugReportOpen(true)}
            onCheckUpdate={() => void handleManualUpdateCheck()}
            isCheckingUpdate={checkingUpdate}
          />
        )}
      </main>

      {/* Undo / Status Toast */}
      {toast && (
        <div
          className="fixed bottom-24 left-1/2 z-40 flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[13px] font-medium animate-toast-in max-w-[90vw]"
          style={{
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-canvas)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          }}
        >
          <span className="truncate">{toast.message}</span>
          {toast.undoTask && (
            <button
              type="button"
              onClick={handleUndo}
              className="font-bold underline underline-offset-2 shrink-0"
              style={{ color: '#A5B4FC' }}
            >
              Undo
            </button>
          )}
        </div>
      )}

      {/* Floating Quick Add Button (visible on every screen) */}
      <button
        type="button"
        onClick={() => setQuickAddOpen(true)}
        aria-label="Quick add task"
        className="group fixed bottom-[82px] right-4 sm:right-[calc(50%-224px)] z-30 flex items-center gap-1.5 rounded-2xl px-4 h-13 text-white font-semibold text-[14px] transition-all hover:scale-[1.03] active:scale-95"
        style={{
          backgroundImage: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
          boxShadow: 'var(--shadow-fab)',
        }}
      >
        <AnimatedAddDeadlineIcon className="w-5 h-5" />
        <span>Add</span>
      </button>

      {/* 4-Tab Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 safe-bottom backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div className="grid grid-cols-4 px-2 pt-2 pb-1">
          {(
            [
              { id: 'today', label: 'Today', icon: AnimatedTodayNavIcon },
              { id: 'inbox', label: 'Inbox', icon: AnimatedInboxNavIcon, badge: inboxCount },
              { id: 'calendar', label: 'Calendar', icon: AnimatedCalendarNavIcon },
              { id: 'settings', label: 'Settings', icon: AnimatedSettingsNavIcon },
            ] as { id: Tab; label: string; icon: typeof AnimatedTodayNavIcon; badge?: number }[]
          ).map(({ id, label, icon: Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="relative flex flex-col items-center justify-center py-1 rounded-xl transition-colors"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" active={active} />
                  {badge !== undefined && badge > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center tabular-nums animate-badge-bounce"
                      style={{ backgroundColor: 'var(--urgent-dot)' }}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium mt-0.5">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Sheets */}
      <QuickAddSheet
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        courses={settings.courses}
        onAddCourse={handleAddCourse}
        onSaveTask={handleSaveNewTask}
      />

      <TaskDetailSheet
        task={selectedTask}
        settings={settings}
        onClose={() => setSelectedTask(null)}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />

      <BugReportSheet
        open={bugReportOpen}
        onClose={() => setBugReportOpen(false)}
        settings={settings}
        tasks={tasks}
        onShowToast={showToast}
      />

      <UpdatePromptSheet
        update={updateInfo}
        onClose={() => setUpdateInfo(null)}
      />
    </div>
  );
}
