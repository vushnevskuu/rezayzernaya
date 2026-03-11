export type AdaptationMode = 'resize' | 'local';

interface AdaptationModeProps {
  mode: AdaptationMode;
  onModeChange: (mode: AdaptationMode) => void;
  disabled?: boolean;
}

export function AdaptationMode({
  mode,
  onModeChange,
  disabled,
}: AdaptationModeProps) {
  const btnBase =
    'rounded-[var(--radius-control)] px-4 py-2 text-sm font-medium outline-none transition-colors duration-150 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30';

  return (
    <section className="space-y-2">
      <label className="block text-[13px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
        Режим адаптации
      </label>
      <div
        className="flex flex-wrap gap-1"
        style={{ backgroundColor: 'var(--surface-subtle)', padding: 4, borderRadius: 'var(--radius-control)' }}
      >
        <button
          type="button"
          onClick={() => onModeChange('resize')}
          disabled={disabled}
          className={btnBase}
          style={mode === 'resize'
            ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--text)', boxShadow: 'var(--shadow-card)' }
            : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }}
        >
          Быстрый ресайз
        </button>
        <button
          type="button"
          onClick={() => onModeChange('local')}
          disabled={disabled}
          className={btnBase}
          style={mode === 'local'
            ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--text)', boxShadow: 'var(--shadow-card)' }
            : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }}
        >
          Локальный AI
        </button>
      </div>
    </section>
  );
}
