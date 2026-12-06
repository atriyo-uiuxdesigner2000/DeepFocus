import {X} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {clampDuration, type TimerDurations} from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  isFocus: boolean;
  durations: TimerDurations;
  onClose: () => void;
  onSave: (nextDurations: TimerDurations) => void;
}

const PRESETS: Array<{label: string; focusMinutes: number; breakMinutes: number}> = [
  {label: '25 / 5', focusMinutes: 25, breakMinutes: 5},
  {label: '50 / 10', focusMinutes: 50, breakMinutes: 10},
  {label: '15 / 3', focusMinutes: 15, breakMinutes: 3},
];

export function SettingsModal({
  isOpen,
  isFocus,
  durations,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [focusInput, setFocusInput] = useState<string>(String(durations.focusMinutes));
  const [breakInput, setBreakInput] = useState<string>(String(durations.breakMinutes));

  useEffect(() => {
    if (isOpen) {
      setFocusInput(String(durations.focusMinutes));
      setBreakInput(String(durations.breakMinutes));
    }
  }, [durations.breakMinutes, durations.focusMinutes, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const parsedFocus = Number(focusInput);
  const parsedBreak = Number(breakInput);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextDurations: TimerDurations = {
      focusMinutes: clampDuration(
        Number.isNaN(parsedFocus) || focusInput.trim() === ''
          ? durations.focusMinutes
          : parsedFocus,
        1,
        120
      ),
      breakMinutes: clampDuration(
        Number.isNaN(parsedBreak) || breakInput.trim() === ''
          ? durations.breakMinutes
          : parsedBreak,
        1,
        60
      ),
    };
    onSave(nextDurations);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/20 dark:bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="timer-settings-title"
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#20242B] text-[#1E293B] dark:text-[#F1F5F9] border border-[#1E293B]/10 dark:border-white/10 shadow-lg shadow-black/5 dark:shadow-black/30 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id="timer-settings-title" className="text-base font-semibold tracking-tight">
            Timer Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#1E293B]/55 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-[#1E293B]/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <p className="text-xs font-medium text-[#1E293B]/60 dark:text-slate-400 mb-2.5">
              Quick Presets
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((preset) => {
                const isSelected =
                  parsedFocus === preset.focusMinutes && parsedBreak === preset.breakMinutes;

                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setFocusInput(String(preset.focusMinutes));
                      setBreakInput(String(preset.breakMinutes));
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium tabular-nums border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? isFocus
                          ? 'border-[#0F766E] bg-[#0F766E]/[0.08] text-[#0F766E] dark:border-[#5EEAD4]/60 dark:bg-[#0F766E]/25 dark:text-[#99F6E4]'
                          : 'border-[#2E6F40] bg-[#2E6F40]/[0.08] text-[#2E6F40] dark:border-[#6EE7B7]/60 dark:bg-[#2E6F40]/25 dark:text-[#A7F3D0]'
                        : 'border-[#1E293B]/12 dark:border-white/12 text-[#1E293B]/75 dark:text-slate-300 hover:bg-[#1E293B]/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#1E293B]/60 dark:text-slate-400 mb-1.5">
                Focus (minutes)
              </span>
              <input
                type="number"
                min={1}
                max={120}
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value)}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium tabular-nums bg-[#F8F7F4]/80 dark:bg-[#181B20] border border-[#1E293B]/14 dark:border-white/15 text-[#1E293B] dark:text-[#F1F5F9] focus:outline-2 focus:outline-offset-0 ${
                  isFocus
                    ? 'focus:outline-[#0F766E] dark:focus:outline-[#5EEAD4]'
                    : 'focus:outline-[#2E6F40] dark:focus:outline-[#6EE7B7]'
                }`}
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#1E293B]/60 dark:text-slate-400 mb-1.5">
                Break (minutes)
              </span>
              <input
                type="number"
                min={1}
                max={60}
                value={breakInput}
                onChange={(e) => setBreakInput(e.target.value)}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium tabular-nums bg-[#F8F7F4]/80 dark:bg-[#181B20] border border-[#1E293B]/14 dark:border-white/15 text-[#1E293B] dark:text-[#F1F5F9] focus:outline-2 focus:outline-offset-0 ${
                  isFocus
                    ? 'focus:outline-[#0F766E] dark:focus:outline-[#5EEAD4]'
                    : 'focus:outline-[#2E6F40] dark:focus:outline-[#6EE7B7]'
                }`}
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-full text-sm font-medium text-[#1E293B]/75 dark:text-slate-300 border border-[#1E293B]/12 dark:border-white/12 hover:bg-[#1E293B]/[0.05] dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`min-h-[44px] px-6 py-2 rounded-full text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap ${
                isFocus
                  ? 'bg-[#0F766E] hover:bg-[#0D655E]'
                  : 'bg-[#2E6F40] hover:bg-[#265C35]'
              }`}
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
