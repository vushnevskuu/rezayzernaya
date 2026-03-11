"""
Локальный backend для адаптации баннеров через Stable Diffusion Inpainting.
Запуск: uvicorn main:app --reload --port 8000
"""
import io
import base64
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image

app = FastAPI(title="Banner Adapt API")


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Любая необработанная ошибка → JSON с detail. HTTPException — без изменений."""
    from fastapi.responses import JSONResponse
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
    msg = str(exc) if str(exc) else repr(exc)
    return JSONResponse(status_code=500, content={"detail": msg})


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PIPELINE = None
DEVICE = "mps"  # Apple Silicon. Fallback: "cpu" or "cuda"


def get_device():
    import torch
    if torch.backends.mps.is_available():
        return "mps"
    if torch.cuda.is_available():
        return "cuda"
    return "cpu"


def load_pipeline():
    global PIPELINE
    if PIPELINE is not None:
        return PIPELINE
    from diffusers import StableDiffusionInpaintPipeline
    import torch

    device = get_device()
    print(f"Loading pipeline on {device}...")
    dtype = torch.float32  # MPS лучше с float32
    pipe = StableDiffusionInpaintPipeline.from_pretrained(
        "runwayml/stable-diffusion-inpainting",
        torch_dtype=dtype,
        safety_checker=None,
    )
    pipe = pipe.to(device)
    PIPELINE = pipe
    return pipe


def _round_to_multiple(n: int, m: int = 8) -> int:
    """Округляет до ближайшего кратного m (SD требует кратные 8)."""
    return max(m, (n // m) * m)


# Отступ по краям: баннер занимает внутренние 80%, генерация только по 20% с каждой стороны (safe zone).
OUTPAINT_SAFE_MARGIN = 0.20  # 20% отступ

OUTPAINT_PROMPT = (
    "clean smooth advertisement background, gradient fill, professional marketing banner, "
    "seamless extension of the scene, no text, no letters, no UI elements"
)
OUTPAINT_NEGATIVE = (
    "browser, taskbar, title bar, window frame, UI, interface, desktop, screenshot, "
    "blurry, low quality, distorted text, watermark, logo in margin, ugly"
)


def outpaint(image: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Расширяет баннер до target_w x target_h: баннер в центре с 20% отступом, генерация только по краям."""
    from PIL import Image
    import torch

    target_w = _round_to_multiple(target_w)
    target_h = _round_to_multiple(target_h)
    w, h = image.size
    if w >= target_w and h >= target_h:
        return image.resize((target_w, target_h), Image.Resampling.LANCZOS)

    # Внутренняя область под баннер: 80% по каждой оси (20% отступ с каждой стороны).
    inner_w = _round_to_multiple(int(target_w * (1 - 2 * OUTPAINT_SAFE_MARGIN)))
    inner_h = _round_to_multiple(int(target_h * (1 - 2 * OUTPAINT_SAFE_MARGIN)))
    inner_w = max(64, min(inner_w, target_w - 16))
    inner_h = max(64, min(inner_h, target_h - 16))

    scale = min(inner_w / w, inner_h / h)
    new_w, new_h = int(w * scale), int(h * scale)
    new_w = _round_to_multiple(new_w)
    new_h = _round_to_multiple(new_h)
    img_scaled = image.resize((new_w, new_h), Image.Resampling.LANCZOS)

    x = (target_w - new_w) // 2
    y = (target_h - new_h) // 2
    canvas = Image.new("RGB", (target_w, target_h), (240, 240, 240))
    mask = Image.new("L", (target_w, target_h), 255)
    canvas.paste(img_scaled, (x, y))
    for py in range(y, min(y + new_h, target_h)):
        for px in range(x, min(x + new_w, target_w)):
            mask.putpixel((px, py), 0)

    pipe = load_pipeline()
    get_device()
    result = pipe(
        prompt=OUTPAINT_PROMPT,
        image=canvas,
        mask_image=mask,
        negative_prompt=OUTPAINT_NEGATIVE,
        num_inference_steps=25,
        guidance_scale=8.0,
    ).images[0]

    # Подставляем оригинальный баннер обратно в центр, чтобы не терять качество и не допускать артефактов.
    out = result.copy()
    out.paste(img_scaled, (x, y))
    return out


@app.post("/api/adapt")
async def adapt(file: UploadFile = File(...), sizes: str = Form("[]")):
    """Принимает file (bytes) и sizes JSON. Возвращает [{url, width, height}]."""
    import json

    try:
        sizes_list = json.loads(sizes)
    except json.JSONDecodeError:
        raise HTTPException(400, "Invalid sizes JSON")

    if not sizes_list:
        raise HTTPException(400, "sizes is empty")

    content = await file.read()
    try:
        img = Image.open(io.BytesIO(content)).convert("RGB")
    except Exception as e:
        raise HTTPException(400, f"Invalid image: {e}")

    results = []
    for s in sizes_list:
        tw = int(s.get("width", 1080))
        th = int(s.get("height", 1080))
        if tw < 64 or th < 64 or tw > 2048 or th > 2048:
            raise HTTPException(400, f"Invalid size {tw}x{th}")

        try:
            out = outpaint(img, tw, th)
        except Exception as e:
            err_msg = f"{e}"
            if "No module named" in err_msg:
                err_msg += " Запусти backend из папки backend с окружением, где установлены зависимости: pip install -r requirements.txt."
            elif "CUDA" in err_msg or "MPS" in err_msg or "memory" in err_msg.lower():
                err_msg += " Попробуй CPU: в main.py поставь device='cpu'."
            raise HTTPException(500, f"Ошибка outpainting: {err_msg}")

        buf = io.BytesIO()
        out.save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode()
        results.append({"url": f"data:image/png;base64,{b64}", "width": out.width, "height": out.height})

    return {"results": results}


@app.get("/health")
async def health():
    return {"status": "ok"}
