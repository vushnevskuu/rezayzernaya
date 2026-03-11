import { resizeImage, type TargetSize } from './resize';

/**
 * Replicate: alexgenovese/flux-outpainting — outpainting для адаптации.
 * Запросы идут через Vite proxy (/api/replicate) чтобы обойти CORS.
 */

export interface AdaptResult {
  url: string;
  width: number;
  height: number;
}

const FLUX_OUTPAINT_VERSION = '1b791383741bd359860615fef95911ac7c3ecfa0579b7764634c449f963fa845';

const REPLICATE_BASE = 'https://api.replicate.com';
const PROXY_BASE = '/api/replicate';

function toProxyUrl(url: string): string {
  return url.startsWith(REPLICATE_BASE) ? url.replace(REPLICATE_BASE, PROXY_BASE) : url;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error('Не удалось прочитать файл'));
    r.readAsDataURL(file);
  });
}

async function runReplicatePrediction(
  input: Record<string, unknown>
): Promise<string> {
  const res = await fetch(`${PROXY_BASE}/v1/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      version: FLUX_OUTPAINT_VERSION,
      input,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    if (res.status === 402) {
      throw new Error('Недостаточно кредитов на Replicate. Пополни баланс: replicate.com/account/billing');
    }
    throw new Error(`Replicate: ${res.status} ${err}`);
  }

  const pred = (await res.json()) as { id: string; urls: { get: string } };
  const pollUrl = toProxyUrl(pred.urls.get);

  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const statusRes = await fetch(pollUrl);
    const status = (await statusRes.json()) as {
      status: string;
      output?: string | string[];
      error?: string;
    };

    if (status.status === 'succeeded') {
      const out = status.output;
      if (typeof out === 'string') return out;
      if (Array.isArray(out) && out[0]) return out[0];
      throw new Error('Нет результата от Replicate');
    }
    if (status.status === 'failed') {
      throw new Error(status.error || 'Replicate: предсказание не удалось');
    }
  }

  throw new Error('Replicate: таймаут');
}

const LOCAL_BASE = '/api/local';

async function adaptBannerViaLocal(
  file: File,
  sizes: TargetSize[]
): Promise<AdaptResult[]> {
  const form = new FormData();
  form.append('file', file);
  form.append('sizes', JSON.stringify(sizes.map((s) => ({ width: s.width, height: s.height }))));

  const res = await fetch(`${LOCAL_BASE}/api/adapt`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const raw = await res.text();
    let msg: string;
    try {
      const j = JSON.parse(raw) as { detail?: string };
      msg = j.detail ?? raw;
    } catch {
      msg = raw || res.statusText;
    }
    if (res.status === 500 && (res.headers.get('content-type')?.includes('text/plain') || msg === 'Internal Server Error')) {
      msg = 'Сервер не ответил. Запусти backend: cd backend && uvicorn main:app --port 8000';
    }
    throw new Error(`Локальный AI: ${msg}`);
  }

  const data = (await res.json()) as { results: AdaptResult[] };
  return data.results;
}

/**
 * Адаптация баннера через Replicate (FLUX outpainting).
 * При отсутствии токена — fallback на contain-ресайз.
 */
export async function adaptBannerViaAI(
  file: File,
  sizes: TargetSize[]
): Promise<AdaptResult[]> {
  let dataUrl: string;
  try {
    dataUrl = await fileToDataUrl(file);
  } catch (e) {
    throw new Error('Не удалось загрузить файл');
  }

  const token = import.meta.env.VITE_REPLICATE_API_TOKEN;
  if (!token || typeof token !== 'string') {
    const img = new Image();
    img.src = dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Не удалось загрузить изображение'));
    });
    const results: AdaptResult[] = [];
    for (const s of sizes) {
      const r = await resizeImage(img, s.width, s.height, 'contain');
      results.push({ url: r.url, width: r.width, height: r.height });
    }
    URL.revokeObjectURL(img.src);
    return results;
  }

  const results: AdaptResult[] = [];

  for (const s of sizes) {
    const url = await runReplicatePrediction({
      image: dataUrl,
      width: s.width,
      height: s.height,
      alignment: 'Middle',
      resize_option: 'Full',
      num_inference_steps: 12,
      prompt_input: 'Seamless extension of the scene, preserve all text and branding, professional advertisement style',
    });
    results.push({ url, width: s.width, height: s.height });
  }

  return results;
}

export type AIProvider = 'replicate' | 'local';

/**
 * Адаптация через выбранный провайдер.
 */
export async function adaptBanner(
  provider: AIProvider,
  file: File,
  sizes: TargetSize[]
): Promise<AdaptResult[]> {
  if (provider === 'local') {
    return adaptBannerViaLocal(file, sizes);
  }
  return adaptBannerViaAI(file, sizes);
}
