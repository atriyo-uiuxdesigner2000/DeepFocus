import {Check, X} from 'lucide-react';

interface TaskInputProps {
  text: string;
  completed: boolean;
  isFocus: boolean;
  onTextChange: (value: string) => void;
  onToggleComplete: () => void;
  onClear: () => void;
}

export function TaskInput({
  text,
  completed,
  isFocus,
  onTextChange,
  onToggleComplete,
  onClear,
}: TaskInputProps) {
  const hasContent = text.length > 0 || completed;

  return (
    <div className="w-full max-w-md mb-8 sm:mb-10">
      <div
        className={`group flex items-center gap-1 border-b transition-colors duration-200 pb-1 ${
          isFocus
            ? 'border-[#1E293B]/12 dark:border-white/15 focus-within:border-[#0F766E]/55 dark:focus-within:border-[#5EEAD4]/60'
            : 'border-[#1E293B]/12 dark:border-white/15 focus-within:border-[#2E6F40]/55 dark:focus-within:border-[#6EE7B7]/60'
        }`}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={completed}
          aria-label={completed ? 'Mark task as incomplete' : 'Mark task as done'}
          onClick={onToggleComplete}
          className={`min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-0 ${
            isFocus
              ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
              : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all duration-150 ${
              completed
                ? isFocus
                  ? 'bg-[#0F766E] border-[#0F766E] text-white'
                  : 'bg-[#2E6F40] border-[#2E6F40] text-white'
                : 'border-[#1E293B]/30 dark:border-white/30 group-hover:border-[#1E293B]/50 dark:group-hover:border-white/50 bg-transparent'
            }`}
          >
            {completed && <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />}
          </span>
        </button>

        <input
          type="text"
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="What are you working on?"
          aria-label="Current focus task"
          maxLength={120}
          className={`flex-1 min-w-0 bg-transparent py-2 text-base sm:text-[17px] font-normal text-center placeholder:text-[#1E293B]/40 dark:placeholder:text-slate-400/75 focus:outline-none transition-opacity duration-200 ${
            completed
              ? 'line-through text-[#1E293B]/45 dark:text-slate-400/60'
              : 'text-[#1E293B] dark:text-[#F1F5F9]'
          }`}
        />

        <div className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center shrink-0">
          {hasContent && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear task"
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1E293B]/40 dark:text-slate-400 hover:text-[#1E293B]/80 dark:hover:text-slate-100 hover:bg-[#1E293B]/[0.05] dark:hover:bg-white/[0.08] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-0 ${
                isFocus
                  ? 'focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#5EEAD4]'
                  : 'focus-visible:outline-[#2E6F40] dark:focus-visible:outline-[#6EE7B7]'
              }`}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
