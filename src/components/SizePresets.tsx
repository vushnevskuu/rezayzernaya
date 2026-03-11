import { useCallback } from 'react';

export interface TargetSize {
  width: number;
  height: number;
  id?: string;
}

const PRESETS: TargetSize[] = [
  { width: 1080, height: 1080, id: 'square_1080' },
  { width: 1080, height: 607, id: 'landscape_1080x607' },
];

interface SizePresetsProps {
  selected: TargetSize[];
  customWidth: string;
  customHeight: string;
  onSelectedChange: (sizes: TargetSize[]) => void;
  onCustomWidthChange: (v: string) => void;
  onCustomHeightChange: (v: string) => void;
}

function sameSize(a: TargetSize, b: TargetSize) {
  return a.width === b.width && a.height === b.height;
}

export function SizePresets({
  selected,
  customWidth,
  customHeight,
  onSelectedChange,
  onCustomWidthChange,
  onCustomHeightChange,
}: SizePresetsProps) {
  const togglePreset = useCallback(
    (preset: TargetSize) => {
      const exists = selected.some((s) => sameSize(s, preset));
      if (exists) {
        onSelectedChange(selected.filter((s) => !sameSize(s, preset)));
      } else {
        onSelectedChange([...selected, preset]);
      }
    },
    [selected, onSelectedChange]
  );

  const addCustom = useCallback(() => {
    const w = parseInt(customWidth, 10);
    const h = parseInt(customHeight, 10);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      const size: TargetSize = { width: w, height: h };
      if (!selected.some((s) => sameSize(s, size))) {
        onSelectedChange([...selected, size]);
      }
    }
  }, [customWidth, customHeight, selected, onSelectedChange]);

  const removeSize = useCallback(
    (size: TargetSize) => {
      onSelectedChange(selected.filter((s) => !sameSize(s, size)));
    },
    [selected, onSelectedChange]
  );

  const presetBtn =
    'rounded-[var(--radius-control)] px-3 py-1.5 text-[13px] font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30';

  return (
    <section className="space-y-3">
      <label className="block text-[13px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
        Целевые размеры
      </label>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => {
          const isSelected = selected.some((s) => sameSize(s, p));
          return (
            <button
              key={p.id ?? `${p.width}x${p.height}`}
              type="button"
              onClick={() => togglePreset(p)}
              className={presetBtn}
              style={isSelected
                ? { backgroundColor: 'var(--surface-active)', color: 'var(--text)' }
                : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }}
            >
              {p.width}×{p.height}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          min={1}
          placeholder="Ширина"
          value={customWidth}
          onChange={(e) => onCustomWidthChange(e.target.value)}
          className="min-h-[36px] w-24 rounded-[var(--radius-control)] border px-3 py-2 text-[13px] leading-normal outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)', color: 'var(--text)' }}
        />
        <span className="text-[13px] leading-[36px]" style={{ color: 'var(--text-tertiary)' }}>×</span>
        <input
          type="number"
          min={1}
          placeholder="Высота"
          value={customHeight}
          onChange={(e) => onCustomHeightChange(e.target.value)}
          className="min-h-[36px] w-24 rounded-[var(--radius-control)] border px-3 py-2 text-[13px] leading-normal outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)', color: 'var(--text)' }}
        />
        <button
          type="button"
          onClick={addCustom}
          className="min-h-[36px] rounded-[var(--radius-control)] px-3 py-2 text-[13px] font-medium outline-none transition-opacity duration-150 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30"
          style={{ color: 'var(--text-secondary)' }}
        >
          Добавить
        </button>
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((s) => (
            <span
              key={`${s.width}x${s.height}`}
              className="inline-flex min-h-[28px] items-center gap-2 rounded-full pl-3 pr-1 py-1.5 text-[13px]"
              style={{ backgroundColor: 'var(--surface-subtle)', color: 'var(--text-tertiary)' }}
            >
              {s.width}×{s.height}
              <button
                type="button"
                onClick={() => removeSize(s)}
                className="flex size-5 shrink-0 items-center justify-center rounded transition-opacity hover:opacity-70"
                aria-label={`Удалить ${s.width}×${s.height}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
