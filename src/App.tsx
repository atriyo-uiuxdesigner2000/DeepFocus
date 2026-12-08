/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {Minus, Moon, Plus, Settings, Sun, Volume2, VolumeX, Waves} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AMBIENT_SCENE_COUNT, AmbientBackground} from './components/AmbientBackground';
import {SettingsModal} from './components/SettingsModal';
import {TaskInput} from './components/TaskInput';
import {playSoftChime, unlockAudio} from './utils/chime';
import {notifySessionComplete, requestNotificationPermissionPolitely} from './utils/notifications';
import {
  clampDuration,
  getSavedAmbientEnabled,
  getSavedDurations,
  getSavedMuted,
  getSavedTask,
  getSavedTheme,
  getTodayFocusSessions,
  incrementTodayFocusSessions,
  saveAmbientEnabled,
  saveDurations,
  saveMuted,
  saveTask,
  saveTheme,
  type ThemeMode,
  type TimerDurations,
} from './utils/storage';

type TimerMode = 'focus' | 'break';

interface ModeTimerState {
  secondsLeft: number;
  isUntouched: boolean;
}

const MODE_LABELS: Record<TimerMode, string> = {
  focus: 'Focus',
  break: 'Break',
};

const DEFAULT_TITLE = 'Still — Focus Timer';

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function App() {
  const [durations, setDurations] = useState<TimerDurations>(() => getSavedDurations());
  const [mode, setMode] = useState<TimerMode>('focus');
  const [timers, setTimers] = useState<Record<TimerMode, ModeTimerState>>(() => {
    const initial = getSavedDurations();
    return {
      focus: {
        secondsLeft: initial.focusMinutes * 60,
        isUntouched: true,
      },
      break: {
        secondsLeft: initial.breakMinutes * 60,
        isUntouched: true,
      },
    };
  });
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [todaySessions, setTodaySessions] = useState<number>(() => getTodayFocusSessions());
  const [task, setTask] = useState(() => getSavedTask());
  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme());
  const [isMuted, setIsMuted] = useState<boolean>(() => getSavedMuted());
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(() => getSavedAmbientEnabled());
  const [ambientScene, setAmbientScene] = useState<number>(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isEditingMinutes, setIsEditingMinutes] = useState<boolean>(false);
  const [minuteDraft, setMinuteDraft] = useState<string>('');

  const endTimeRef = useRef<number | null>(null);
  const isMutedRef = useRef<boolean>(isMuted);
  const minuteInputRef = useRef<HTMLInputElement | null>(null);
  const hasRequestedNotificationRef = useRef<boolean>(false);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (isEditingMinutes && minuteInputRef.current) {
      minuteInputRef.current.focus();
      minuteInputRef.current.select();
    }
  }, [isEditingMinutes]);

  const getModeDurationSeconds = useCallback(
    (targetMode: TimerMode, targetDurations: TimerDurations = durations): number =>
      targetMode === 'focus'
        ? targetDurations.focusMinutes * 60
        : targetDurations.breakMinutes * 60,
    [durations]
  );

  const activeTimer = timers[mode];
  const secondsLeft = activeTimer.secondsLeft;
  const isUntouched = activeTimer.isUntouched;
  const fullDuration = getModeDurationSeconds(mode);
  const showReset = !isUntouched || isRunning || secondsLeft !== fullDuration;
  const formattedTime = formatTime(secondsLeft);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (!next) {
        unlockAudio();
      }
      saveMuted(next);
      return next;
    });
  }, []);

  const handleToggleAmbient = useCallback(() => {
    setAmbientEnabled((prev) => {
      const next = !prev;
      saveAmbientEnabled(next);
      return next;
    });
  }, []);

  const handleSaveDurations = useCallback(
    (nextDurations: TimerDurations) => {
      saveDurations(nextDurations);
      setDurations(nextDurations);
      setIsSettingsOpen(false);

      const focusChanged = nextDurations.focusMinutes !== durations.focusMinutes;
      const breakChanged = nextDurations.breakMinutes !== durations.breakMinutes;

      if (focusChanged || breakChanged) {
        setTimers((prev) => ({
          focus: focusChanged
            ? {secondsLeft: nextDurations.focusMinutes * 60, isUntouched: true}
            : prev.focus,
          break: breakChanged
            ? {secondsLeft: nextDurations.breakMinutes * 60, isUntouched: true}
            : prev.break,
        }));
      }

      const activeDurationChanged =
        (mode === 'focus' && focusChanged) || (mode === 'break' && breakChanged);

      if (activeDurationChanged) {
        endTimeRef.current = null;
        setIsRunning(false);
      }
    },
    [durations.breakMinutes, durations.focusMinutes, mode]
  );

  const handleTaskTextChange = useCallback((text: string) => {
    setTask((prev) => {
      const next = {...prev, text};
      saveTask(next);
      return next;
    });
  }, []);

  const handleToggleTaskComplete = useCallback(() => {
    setTask((prev) => {
      const next = {...prev, completed: !prev.completed};
      saveTask(next);
      return next;
    });
  }, []);

  const handleClearTask = useCallback(() => {
    const next = {text: '', completed: false};
    setTask(next);
    saveTask(next);
  }, []);

  const handleModeChange = useCallback(
    (nextMode: TimerMode) => {
      if (nextMode === mode) {
        return;
      }

      if (isRunning) {
        const remaining =
          endTimeRef.current !== null
            ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000))
            : secondsLeft;

        endTimeRef.current = null;
        setIsRunning(false);
        setTimers((prev) => ({
          ...prev,
          [mode]: {
            secondsLeft: remaining,
            isUntouched: false,
          },
        }));
      }

      setIsEditingMinutes(false);
      setMode(nextMode);
    },
    [isRunning, mode, secondsLeft]
  );

  const handleAdjustFocusMinutes = useCallback(
    (deltaMinutes: number) => {
      if (mode !== 'focus' || isRunning) {
        return;
      }
      setIsEditingMinutes(false);

      const nextSeconds = Math.min(120 * 60, Math.max(60, secondsLeft + deltaMinutes * 60));
      setTimers((prev) => ({
        ...prev,
        focus: {
          ...prev.focus,
          secondsLeft: nextSeconds,
        },
      }));

      if (secondsLeft === fullDuration && isUntouched) {
        setDurations((prev) => ({
          ...prev,
          focusMinutes: clampDuration(Math.round(nextSeconds / 60), 1, 120),
        }));
      }
    },
    [fullDuration, isRunning, isUntouched, mode, secondsLeft]
  );

  const handleStartEditingMinutes = useCallback(() => {
    if (mode !== 'focus' || isRunning) {
      return;
    }
    setMinuteDraft(String(Math.floor(secondsLeft / 60)));
    setIsEditingMinutes(true);
  }, [isRunning, mode, secondsLeft]);

  const handleCommitMinuteDraft = useCallback(() => {
    setIsEditingMinutes(false);
    const trimmed = minuteDraft.trim();
    if (trimmed === '') {
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const clamped = clampDuration(parsed, 1, 120);
    setDurations((prev) => ({...prev, focusMinutes: clamped}));
    setTimers((prev) => ({
      ...prev,
      focus: {secondsLeft: clamped * 60, isUntouched: true},
    }));
  }, [minuteDraft]);

  const handleCancelMinuteDraft = useCallback(() => {
    setIsEditingMinutes(false);
  }, []);

  const handleStartPause = useCallback(() => {
    unlockAudio();

    if (isRunning) {
      const remaining =
        endTimeRef.current !== null
          ? Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000))
          : secondsLeft;

      endTimeRef.current = null;
      setIsRunning(false);
      setTimers((prev) => ({
        ...prev,
        [mode]: {
          secondsLeft: remaining,
          isUntouched: false,
        },
      }));
      return;
    }

    let startingSeconds = secondsLeft > 0 ? secondsLeft : fullDuration;
    let isFreshSession = isUntouched || secondsLeft === 0 || secondsLeft === fullDuration;

    if (isEditingMinutes) {
      const trimmed = minuteDraft.trim();
      const parsed = Number(trimmed);
      if (trimmed !== '' && Number.isFinite(parsed)) {
        const clamped = clampDuration(parsed, 1, 120);
        startingSeconds = clamped * 60;
        setDurations((prev) => ({...prev, focusMinutes: clamped}));
        isFreshSession = true;
      }
      setIsEditingMinutes(false);
    }

    if (!hasRequestedNotificationRef.current) {
      hasRequestedNotificationRef.current = true;
      requestNotificationPermissionPolitely();
    }

    if (isFreshSession) {
      setAmbientScene((prev) => (prev + 1) % AMBIENT_SCENE_COUNT);
    }

    endTimeRef.current = Date.now() + startingSeconds * 1000;
    setTimers((prev) => ({
      ...prev,
      [mode]: {
        secondsLeft: startingSeconds,
        isUntouched: false,
      },
    }));
    setIsRunning(true);
  }, [fullDuration, isEditingMinutes, isRunning, isUntouched, minuteDraft, mode, secondsLeft]);

  const handleReset = useCallback(() => {
    endTimeRef.current = null;
    setIsRunning(false);
    setIsEditingMinutes(false);
    setTimers((prev) => ({
      ...prev,
      [mode]: {
        secondsLeft: fullDuration,
        isUntouched: true,
      },
    }));
  }, [fullDuration, mode]);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const tick = () => {
      if (endTimeRef.current === null) {
        return;
      }

      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));

      if (remaining <= 0) {
        endTimeRef.current = null;
        setIsRunning(false);
        if (!isMutedRef.current) {
          playSoftChime();
        }
        notifySessionComplete(mode);
        if (mode === 'focus') {
          setTodaySessions(incrementTodayFocusSessions());
        }
        const resetDuration = getModeDurationSeconds(mode);
        setTimers((prev) => ({
          ...prev,
          [mode]: {
            secondsLeft: resetDuration,
            isUntouched: true,
          },
        }));
      } else {
        setTimers((prev) =>
          prev[mode].secondsLeft === remaining
            ? prev
            : {
                ...prev,
                [mode]: {
                  ...prev[mode],
                  secondsLeft: remaining,
                },
              }
        );
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 200);
    return () => window.clearInterval(intervalId);
  }, [getModeDurationSeconds, isRunning, mode]);

  useEffect(() => {
    const syncDayCounter = () => {
      setTodaySessions(getTodayFocusSessions());
    };

    window.addEventListener('focus', syncDayCounter);
    document.addEventListener('visibilitychange', syncDayCounter);
    return () => {
      window.removeEventListener('focus', syncDayCounter);
      document.removeEventListener('visibilitychange', syncDayCounter);
    };
  }, []);

  useEffect(() => {
    if (isRunning) {
      document.title = `${formattedTime} - ${MODE_LABELS[mode]}`;
    } else {
      document.title = DEFAULT_TITLE;
    }

    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [formattedTime, isRunning, mode]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        isSettingsOpen ||
        isEditingMinutes ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTypingTarget =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTypingTarget) {
        return;
      }

      if (event.code === 'Space') {
        if (target && target.tagName === 'BUTTON') {
          return;
        }
        event.preventDefault();
        handleStartPause();
        return;
      }

      if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        handleReset();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset, handleStartPause, isEditingMinutes, isSettingsOpen]);

  const isFocus = mode === 'focus';
  const canEditFocus = isFocus && !isRunning;
  const [minutesPart, secondsPart] = formattedTime.split(':');
  const sessionLabel = todaySessions === 1 ? 'focus session' : 'focus sessions';

  return (
    <div
      className={`relative isolate min-h-dvh w-full flex flex-col items-center justify-between px-4 py-6 sm:px-10 sm:py-10 transition-colors duration-500 ease-out text-[#1E293B] dark:text-[#F1F5F9] overflow-x-hidden ${
        isFocus ? 'bg-[#F8F7F4] dark:bg-[#181B20]' : 'bg-[#EDF4F0] dark:bg-[#161B19]'
      }`}
    >
      <AmbientBackground
        scene={ambientScene}
        enabled={ambientEnabled}
        isFocus={isFocus}
        isDark={theme === 'dark'}
      />

      {/* Top bar: centered mode toggle and subtle top-right ambient/mute/theme/settings controls */}
      <header className="relative z-10 w-full max-w-5xl flex items-center justify-between sm:grid sm:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-3 pt-1 sm:pt-2">
        <div className="hidden sm:block" aria-hidden="true" />

        <div
          role="tablist"
          aria-label="Timer mode"
          className="inline-flex items-center p-1 rounded-full bg-[#1E293B]/[0.055] dark:bg-white/[0.06] border border-[#1E293B]/[0.06] dark:border-white/[0.08]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isFocus}
            aria-label={`Focus, ${durations.focusMinutes} minutes`}
            onClick={() => handleModeChange('focus')}
            className={`min-h-[44px] px-4 sm:px-7 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isFocus
                ? 'bg-white dark:bg-[#252A32] text-[#0F766E] dark:text-[#5EEAD4] shadow-xs focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                : 'text-[#1E293B]/65 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100 focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
            }`}
          >
            Focus
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isFocus}
            aria-label={`Break, ${durations.breakMinutes} minutes`}
            onClick={() => handleModeChange('break')}
            className={`min-h-[44px] px-4 sm:px-7 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              !isFocus
                ? 'bg-white dark:bg-[#252A32] text-[#2E6F40] dark:text-[#6EE7B7] shadow-xs focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
                : 'text-[#1E293B]/65 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-slate-100 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
            }`}
          >
            Break
          </button>
        </div>

        <div className="flex items-center justify-end gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleAmbient}
            aria-label={ambientEnabled ? 'Turn off ambient background' : 'Turn on ambient background'}
            aria-pressed={ambientEnabled}
            title={ambientEnabled ? 'Ambient background: On' : 'Ambient background: Off'}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#1E293B]/65 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.06] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isFocus
                ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
            }`}
          >
            {ambientEnabled ? (
              <Waves className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <span className="relative inline-flex items-center justify-center" aria-hidden="true">
                <Waves className="w-[18px] h-[18px] opacity-40" />
                <span className="absolute w-5 h-[1.5px] bg-current rotate-45 rounded-full" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute chime' : 'Mute chime'}
            aria-pressed={isMuted}
            title={isMuted ? 'Unmute chime' : 'Mute chime'}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#1E293B]/65 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.06] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isFocus
                ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#1E293B]/65 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.06] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isFocus
                ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Open timer settings"
            aria-haspopup="dialog"
            aria-expanded={isSettingsOpen}
            title="Timer settings"
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#1E293B]/65 dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.06] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isFocus
                ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Center task input, countdown timer, and controls */}
      <main className="relative z-10 w-full max-w-2xl flex flex-col items-center justify-center my-auto py-8 sm:py-14">
        <TaskInput
          text={task.text}
          completed={task.completed}
          isFocus={isFocus}
          onTextChange={handleTaskTextChange}
          onToggleComplete={handleToggleTaskComplete}
          onClear={handleClearTask}
        />

        <div className="flex items-center justify-center gap-3 sm:gap-7 w-full">
          <button
            type="button"
            onClick={() => handleAdjustFocusMinutes(-5)}
            disabled={!canEditFocus || secondsLeft <= 60}
            tabIndex={canEditFocus ? 0 : -1}
            aria-hidden={!canEditFocus}
            aria-label="Decrease focus time by 5 minutes"
            title="Decrease by 5 minutes"
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center border border-[#1E293B]/12 dark:border-white/15 text-[#1E293B]/60 dark:text-slate-300 transition-all duration-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4] ${
              !canEditFocus
                ? 'opacity-0 pointer-events-none scale-95'
                : secondsLeft <= 60
                  ? 'opacity-30 cursor-default'
                  : 'hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.05] dark:hover:bg-white/[0.08] hover:border-[#1E293B]/20 dark:hover:border-white/25 active:scale-95 cursor-pointer'
            }`}
          >
            <Minus className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
          </button>

          <div
            role="timer"
            aria-live="off"
            aria-label={`${MODE_LABELS[mode]} timer: ${formattedTime}`}
            className="tabular-timer tabular-nums text-[4rem] sm:text-[7.25rem] md:text-[8.5rem] font-semibold tracking-[-0.03em] leading-none text-[#1E293B] dark:text-[#F1F5F9] select-none flex items-baseline justify-center"
          >
            {isEditingMinutes ? (
              <input
                ref={minuteInputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Focus minutes (1 to 120)"
                maxLength={3}
                value={minuteDraft}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                  setMinuteDraft(digitsOnly);
                }}
                onBlur={handleCommitMinuteDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCommitMinuteDraft();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    handleCancelMinuteDraft();
                  }
                }}
                className={`${
                  minuteDraft.length >= 3 ? 'w-[3ch]' : 'w-[2ch]'
                } bg-transparent text-center font-semibold tracking-[-0.03em] leading-none text-[#0F766E] dark:text-[#5EEAD4] border-b-2 border-[#0F766E] dark:border-[#5EEAD4] focus:outline-none tabular-timer tabular-nums p-0`}
              />
            ) : canEditFocus ? (
              <button
                type="button"
                onClick={handleStartEditingMinutes}
                aria-label={`Edit focus minutes, currently ${minutesPart} minutes`}
                title="Click to edit minutes"
                className="font-inherit tracking-inherit leading-inherit bg-transparent rounded-xl px-1 -mx-1 hover:text-[#0F766E] dark:hover:text-[#5EEAD4] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]"
              >
                {minutesPart}
              </button>
            ) : (
              <span>{minutesPart}</span>
            )}
            <span aria-hidden="true">:</span>
            <span>{secondsPart}</span>
          </div>

          <button
            type="button"
            onClick={() => handleAdjustFocusMinutes(5)}
            disabled={!canEditFocus || secondsLeft >= 120 * 60}
            tabIndex={canEditFocus ? 0 : -1}
            aria-hidden={!canEditFocus}
            aria-label="Increase focus time by 5 minutes"
            title="Increase by 5 minutes"
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center border border-[#1E293B]/12 dark:border-white/15 text-[#1E293B]/60 dark:text-slate-300 transition-all duration-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4] ${
              !canEditFocus
                ? 'opacity-0 pointer-events-none scale-95'
                : secondsLeft >= 120 * 60
                  ? 'opacity-30 cursor-default'
                  : 'hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.05] dark:hover:bg-white/[0.08] hover:border-[#1E293B]/20 dark:hover:border-white/25 active:scale-95 cursor-pointer'
            }`}
          >
            <Plus className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 sm:mt-12 flex items-center justify-center w-full">
          <motion.div
            layout
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            className="flex items-center justify-center gap-3 sm:gap-4"
          >
            <motion.button
              layout
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
              type="button"
              onClick={handleStartPause}
              className={`min-h-[48px] min-w-[144px] sm:min-w-[160px] px-7 py-3 rounded-full text-[15px] font-medium text-white transition-colors duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-3 ${
                isFocus
                  ? 'bg-[#0F766E] hover:bg-[#0D655E] focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                  : 'bg-[#2E6F40] hover:bg-[#265C35] focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
              }`}
            >
              {isRunning ? 'Pause' : !isUntouched && secondsLeft > 0 ? 'Resume' : 'Start'}
            </motion.button>

            <AnimatePresence mode="popLayout" initial={false}>
              {showReset && (
                <motion.button
                  key="reset-button"
                  layout
                  initial={{opacity: 0, scale: 0.92}}
                  animate={{opacity: 1, scale: 1}}
                  exit={{opacity: 0, scale: 0.92}}
                  transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                  type="button"
                  onClick={handleReset}
                  className={`min-h-[48px] min-w-[104px] sm:min-w-[116px] px-6 py-3 rounded-full text-[15px] font-medium text-[#1E293B]/80 dark:text-slate-300 border border-[#1E293B]/12 dark:border-white/15 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.05] dark:hover:bg-white/[0.07] hover:border-[#1E293B]/20 dark:hover:border-white/25 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 ${
                    isFocus
                      ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                      : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
                  }`}
                >
                  Reset
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

      {/* Bottom daily focus session counter */}
      <footer className="relative z-10 h-[52px] flex items-center justify-center shrink-0">
        <p className="text-[13px] font-normal text-[#1E293B]/55 dark:text-slate-400 tabular-nums">
          Today: <span className="font-medium text-[#1E293B]/75 dark:text-slate-200">{todaySessions}</span> {sessionLabel}
        </p>
      </footer>

      <SettingsModal
        isOpen={isSettingsOpen}
        isFocus={isFocus}
        durations={durations}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveDurations}
      />
    </div>
  );
}
