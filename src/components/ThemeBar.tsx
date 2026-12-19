import {Palette} from 'lucide-react';
import {THEME_OPTIONS, type ThemeId} from '../types/study';

interface ThemeBarProps {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  compact?: boolean;
}

export function ThemeBar({theme, onChangeTheme, compact = false}: ThemeBarProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'py-1'}`}
      role="group"
      aria-label="Çalışma fonu rengi"
    >
      <span
        className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 mr-1"
        style={{color: 'var(--ink-muted)'}}
      >
        <Palette className="w-3.5 h-3.5" aria-hidden="true" />
        Fon
      </span>
      <div className="flex items-center gap-1.5 flex-wrap">
        {THEME_OPTIONS.map((opt) => {
          const active = theme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTheme(opt.id)}
              title={`${opt.name} — ${opt.shortDesc}`}
              aria-pressed={active}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                active ? 'font-semibold shadow-sm' : 'opacity-85 hover:opacity-100'
              }`}
              style={{
                backgroundColor: active ? 'var(--surface)' : 'var(--surface-subtle)',
                color: active ? 'var(--ink)' : 'var(--ink-secondary)',
                border: active
                  ? '1.5px solid var(--accent)'
                  : '1px solid var(--border-hairline)',
              }}
            >
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                style={{background: opt.swatchStyle}}
                aria-hidden="true"
              />
              <span>{opt.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
