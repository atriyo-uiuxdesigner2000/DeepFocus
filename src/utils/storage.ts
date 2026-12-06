const SESSIONS_STORAGE_KEY = 'still_focus_daily_sessions';
const TASK_STORAGE_KEY = 'still_focus_current_task';
const DURATIONS_STORAGE_KEY = 'still_focus_durations';
const THEME_STORAGE_KEY = 'still_focus_theme';
const MUTED_STORAGE_KEY = 'still_focus_muted';
const AMBIENT_STORAGE_KEY = 'still_focus_ambient_enabled';

interface DailySessionsRecord {
  date: string;
  count: number;
}

export interface SavedTask {
  text: string;
  completed: boolean;
}

export interface TimerDurations {
  focusMinutes: number;
  breakMinutes: number;
}

export type ThemeMode = 'light' | 'dark';

export const DEFAULT_DURATIONS: TimerDurations = {
  focusMinutes: 25,
  breakMinutes: 5,
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayFocusSessions(): number {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) {
      return 0;
    }
    const parsed = JSON.parse(raw) as Partial<DailySessionsRecord>;
    const today = getLocalDateKey();
    if (parsed.date === today && typeof parsed.count === 'number' && parsed.count >= 0) {
      return Math.floor(parsed.count);
    }
    return 0;
  } catch {
    return 0;
  }
}

export function incrementTodayFocusSessions(): number {
  const today = getLocalDateKey();
  const current = getTodayFocusSessions();
  const next = current + 1;

  try {
    const record: DailySessionsRecord = {
      date: today,
      count: next,
    };
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return next;
}

export function getSavedTask(): SavedTask {
  try {
    const raw = window.localStorage.getItem(TASK_STORAGE_KEY);
    if (!raw) {
      return {text: '', completed: false};
    }
    const parsed = JSON.parse(raw) as Partial<SavedTask>;
    return {
      text: typeof parsed.text === 'string' ? parsed.text : '',
      completed: Boolean(parsed.completed),
    };
  } catch {
    return {text: '', completed: false};
  }
}

export function saveTask(task: SavedTask): void {
  try {
    window.localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(task));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clampDuration(minutes: number, min: number, max: number): number {
  if (!Number.isFinite(minutes)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.round(minutes)));
}

export function getSavedDurations(): TimerDurations {
  try {
    const raw = window.localStorage.getItem(DURATIONS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_DURATIONS;
    }
    const parsed = JSON.parse(raw) as Partial<TimerDurations>;
    return {
      focusMinutes:
        typeof parsed.focusMinutes === 'number'
          ? clampDuration(parsed.focusMinutes, 1, 120)
          : DEFAULT_DURATIONS.focusMinutes,
      breakMinutes:
        typeof parsed.breakMinutes === 'number'
          ? clampDuration(parsed.breakMinutes, 1, 60)
          : DEFAULT_DURATIONS.breakMinutes,
    };
  } catch {
    return DEFAULT_DURATIONS;
  }
}

export function saveDurations(durations: TimerDurations): void {
  try {
    window.localStorage.setItem(DURATIONS_STORAGE_KEY, JSON.stringify(durations));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getSavedTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getSavedMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTED_STORAGE_KEY, String(muted));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getSavedAmbientEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(AMBIENT_STORAGE_KEY);
    return raw === 'false' ? false : true;
  } catch {
    return true;
  }
}

export function saveAmbientEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AMBIENT_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
