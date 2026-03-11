import { useCallback } from 'react';

const ACCEPT = 'image/png,image/jpeg,image/webp';

interface UploadZoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
  imagePreview: string | null;
  dimensions: { width: number; height: number } | null;
}

export function UploadZone({
  file,
  onFileChange,
  imagePreview,
  dimensions,
}: UploadZoneProps) {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f && ACCEPT.split(',').some((m) => f.type === m.trim())) {
        onFileChange(f);
      }
    },
    [onFileChange]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      onFileChange(f ?? null);
    },
    [onFileChange]
  );

  return (
    <section className="space-y-2">
      <label className="block text-[13px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
        Загрузить баннер
      </label>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className="relative flex min-h-[160px] flex-col items-center justify-center rounded-[var(--radius-card)] border-2 border-dashed"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-subtle)' }}
      >
        {!imagePreview ? (
          <>
            <input
              type="file"
              accept={ACCEPT}
              onChange={handleInputChange}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Выбрать файл"
            />
            <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
              Перетащите сюда или выберите файл
            </p>
            <p className="mt-1 text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
              PNG, JPG, WebP
            </p>
          </>
        ) : (
          <div className="flex w-full flex-col items-center gap-2 p-4">
            <img
              src={imagePreview}
              alt="Превью"
              className="max-h-28 max-w-full rounded object-contain"
            />
            <div className="flex flex-wrap items-center justify-center gap-2 text-[13px]">
              <span style={{ color: 'var(--text)' }}>{file?.name}</span>
              {dimensions && (
                <span style={{ color: 'var(--text-tertiary)' }}>
                  {dimensions.width} × {dimensions.height}
                </span>
              )}
              <button
                type="button"
                onClick={() => onFileChange(null)}
                className="text-[13px] text-red-600 transition-opacity hover:opacity-80 dark:text-red-400"
              >
                Удалить
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
