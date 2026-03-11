# Адаптация баннеров

Веб-интерфейс для загрузки баннера и адаптации под выбранные размеры.

## Режимы

- **Быстрый ресайз** — ресайз/кроп в браузере (cover / contain)
- **Локальный AI** — Stable Diffusion Inpainting на твоём Mac (M3, бесплатно)
- **Replicate** — FLUX outpainting в облаке (нужны кредиты)

## Запуск

### 1. Фронтенд

```bash
npm install
npm run dev
```

Открой http://localhost:5173

### 2. Локальный AI (опционально)

Для режима «Локальный AI» запусти Python backend:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

При первом запуске загрузится модель ~4 GB. Генерация на M3: 20–60 сек на кадр.

### 3. Replicate (опционально)

Создай `.env` в корне:

```
VITE_REPLICATE_API_TOKEN=r8_xxxx
```

## Структура

- `src/` — React интерфейс
- `backend/` — Python FastAPI + Stable Diffusion Inpainting
- `prompts/` — промпт Banner Adaptation Agent
