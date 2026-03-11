import { useCallback, useEffect, useState } from 'react';
import { UploadZone } from './components/UploadZone';
import { SizePresets, type TargetSize } from './components/SizePresets';
import { AdaptationMode, type AdaptationMode as AdaptationModeType } from './components/AdaptationMode';
import { ResultGrid } from './components/ResultGrid';
import { loadImage, resizeImage, type ResizeMode } from './lib/resize';
import { adaptBanner } from './lib/api';

interface ResultItem {
  url: string;
  width: number;
  height: number;
  blob?: Blob;
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<TargetSize[]>([]);
  const [customWidth, setCustomWidth] = useState('');
  const [customHeight, setCustomHeight] = useState('');
  const [mode, setMode] = useState<AdaptationModeType>('resize');
  const [resizeMode, setResizeMode] = useState<ResizeMode>('contain');
  const [results, setResults] = useState<ResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
      setDimensions(null);
      setResults([]);
      return;
    }
    const url = URL.createObjectURL(file);
    setImagePreview(url);

    const img = new Image();
    img.onload = () => {
      setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(img.src);
    };
    img.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const runResize = useCallback(async () => {
    if (!file || selectedSizes.length === 0) return;
    setError(null);
    setResults([]);
    setIsLoading(true);
    try {
      const img = await loadImage(file);
      const items: ResultItem[] = [];
      for (const s of selectedSizes) {
        const r = await resizeImage(img, s.width, s.height, resizeMode);
        items.push({
          url: r.url,
          width: r.width,
          height: r.height,
          blob: r.blob,
        });
      }
      setResults(items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка ресайза');
    } finally {
      setIsLoading(false);
    }
  }, [file, selectedSizes, resizeMode]);

  const runAI = useCallback(async () => {
    if (!file || selectedSizes.length === 0) return;
    setError(null);
    setResults([]);
    setIsLoading(true);
    try {
      const adapted = await adaptBanner('local', file, selectedSizes);
      setResults(
        adapted.map((a) => ({
          url: a.url,
          width: a.width,
          height: a.height,
        }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка адаптации');
    } finally {
      setIsLoading(false);
    }
  }, [file, selectedSizes, mode]);

  useEffect(() => {
    if (mode === 'resize' && file && selectedSizes.length > 0) {
      runResize();
    }
  }, [mode, file, selectedSizes, resizeMode, runResize]);

  useEffect(() => {
    return () => {
      for (const r of results) {
        if (r.url.startsWith('blob:')) URL.revokeObjectURL(r.url);
      }
    };
  }, [results]);

  const canApply = Boolean(file && selectedSizes.length > 0);

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="mx-auto max-w-xl px-5 py-8 sm:px-6">
        <h1 className="mb-8 text-xl font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
          Адаптация баннеров
        </h1>

        <div className="space-y-6">
          <UploadZone
            file={file}
            onFileChange={setFile}
            imagePreview={imagePreview}
            dimensions={dimensions}
          />

          <SizePresets
            selected={selectedSizes}
            customWidth={customWidth}
            customHeight={customHeight}
            onSelectedChange={setSelectedSizes}
            onCustomWidthChange={setCustomWidth}
            onCustomHeightChange={setCustomHeight}
          />

          <AdaptationMode
            mode={mode}
            onModeChange={setMode}
            disabled={!file || selectedSizes.length === 0}
          />

          {mode === 'resize' && (
            <section className="space-y-2">
              <label className="block text-[13px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
                Режим ресайза
              </label>
              <div
                className="inline-flex rounded-[var(--radius-control)] p-0.5"
                style={{ backgroundColor: 'var(--surface-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setResizeMode('contain')}
                  className="rounded-[var(--radius-control)] px-3.5 py-2 text-[13px] font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30"
                  style={resizeMode === 'contain'
                    ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--text)', boxShadow: 'var(--shadow-card)' }
                    : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }}
                >
                  Вписать
                </button>
                <button
                  type="button"
                  onClick={() => setResizeMode('cover')}
                  className="rounded-[var(--radius-control)] px-3.5 py-2 text-[13px] font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30"
                  style={resizeMode === 'cover'
                    ? { backgroundColor: 'var(--surface-elevated)', color: 'var(--text)', boxShadow: 'var(--shadow-card)' }
                    : { backgroundColor: 'transparent', color: 'var(--text-secondary)' }}
                >
                  Заполнить
                </button>
              </div>
              <p className="text-[12px] leading-relaxed" style={{ color: 'var(--text-tertiary)' }}>
                Вписать сохраняет весь баннер. Заполнить может обрезать текст.
              </p>
            </section>
          )}

          {mode === 'local' && canApply && (
            <button
              type="button"
              onClick={runAI}
              disabled={isLoading}
              className="w-full rounded-[var(--radius-control)] py-3 text-sm font-medium text-white outline-none transition-opacity duration-150 hover:opacity-95 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 focus-visible:ring-offset-2"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {isLoading ? 'Генерирую…' : 'Адаптировать (локально)'}
            </button>
          )}

          {results.length > 0 && (
            <hr className="border-0" style={{ borderTop: '1px solid var(--border)' }} />
          )}

          <ResultGrid results={results} isLoading={isLoading} error={error} />
        </div>
      </div>
    </div>
  );
}

export default App;
