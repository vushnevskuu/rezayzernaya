export interface ResultItem {
  url: string;
  width: number;
  height: number;
  blob?: Blob;
}

interface ResultGridProps {
  results: ResultItem[];
  isLoading?: boolean;
  error?: string | null;
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function ResultGrid({ results, isLoading, error }: ResultGridProps) {
  const handleDownload = (item: ResultItem) => {
    if (item.blob) {
      downloadBlob(item.blob, `banner-${item.width}x${item.height}.png`);
    } else {
      const a = document.createElement('a');
      a.href = item.url;
      a.download = `banner-${item.width}x${item.height}.png`;
      a.target = '_blank';
      a.click();
    }
  };

  if (error) {
    return (
      <div className="rounded-[var(--radius-card)] border border-red-200 bg-red-50 p-4 text-[13px] text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200">
        {error}
      </div>
    );
  }

  if (isLoading) {
    return (
      <section className="space-y-2">
        <label className="block text-[13px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
          Результаты
        </label>
        <div
          className="flex items-center justify-center rounded-[var(--radius-card)] border py-14"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-subtle)' }}
        >
          <span className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
            Генерирую адаптации…
          </span>
        </div>
      </section>
    );
  }

  if (results.length === 0) return null;

  return (
    <section className="space-y-3">
      <label className="block text-[13px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
        Результаты
      </label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {results.map((item) => (
          <article
            key={`${item.width}x${item.height}`}
            className="overflow-hidden rounded-[var(--radius-card)] border"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
          >
            <div className="aspect-video" style={{ backgroundColor: 'var(--surface-subtle)' }}>
              <img
                src={item.url}
                alt={`${item.width}×${item.height}`}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-3 py-2.5">
              <span className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                {item.width} × {item.height}
              </span>
              <button
                type="button"
                onClick={() => handleDownload(item)}
                className="rounded-[var(--radius-control)] border px-3 py-1 text-[13px] font-medium outline-none transition-colors duration-150 hover:bg-[var(--surface-subtle)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                Скачать
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
