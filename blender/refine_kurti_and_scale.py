"""
Builds a tastefully lighter-work sage-green silk kurti (`garment-sage-kurti.png`) directly
from the original source photograph using non-repeating authentic raw-silk slub grain
(ZERO mirror/tile patterns) + natural fold shading, keeping the ornate embroidered
neckline placket, cuff borders, and bottom zari hem while turning the dense torso into
breathable sage raw silk.
"""

from __future__ import annotations

from collections import deque
import pathlib
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "public" / "images"

SAGE_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\heavy_sage_kurti_fixed_1796193879782.jpg"
)


def flood_key_dark_bg(img: Image.Image, lum_thresh: float = 44.0, sat_thresh: float = 30.0) -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.asarray(rgba, dtype=np.float32)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3]
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    border_pixels = np.vstack([rgb[0, :], rgb[-1, :], rgb[:, 0], rgb[:, -1]])
    bg_med = np.median(border_pixels, axis=0)
    dist = np.linalg.norm(rgb - bg_med, axis=2)

    is_bg = (dist < lum_thresh) & (sat < sat_thresh)
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    top_cut = int(h * 0.18)
    cx_min, cx_max = int(w * 0.34), int(w * 0.66)
    visited[:top_cut, cx_min:cx_max] |= (dist[:top_cut, cx_min:cx_max] < 36.0) & (
        sat[:top_cut, cx_min:cx_max] < 24.0
    )

    alpha = np.where(visited, 0.0, 255.0).astype(np.float32)
    eroded = Image.fromarray(alpha.astype(np.uint8), mode="L").filter(ImageFilter.MinFilter(3))
    feathered = eroded.filter(ImageFilter.GaussianBlur(radius=0.85))
    rgba.putalpha(feathered)
    return rgba


def crop_to_alpha(img: Image.Image, pad: int = 4) -> Image.Image:
    arr = np.asarray(img)
    ys, xs = np.where(arr[:, :, 3] > 16)
    return img.crop(
        (
            max(0, int(xs.min()) - pad),
            max(0, int(ys.min()) - pad),
            min(img.width, int(xs.max()) + pad + 1),
            min(img.height, int(ys.max()) + pad + 1),
        )
    )


def build_lighter_sage_kurti() -> None:
    raw = Image.open(SAGE_SRC).convert("RGBA")
    keyed = flood_key_dark_bg(raw.crop((90, 50, raw.width - 90, raw.height - 15)))
    base = crop_to_alpha(keyed, pad=4)

    arr = np.asarray(base, dtype=np.float32).copy()
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Sample true sage-green silk RGB from upper un-embroidered sleeve
    slub_patch = arr[int(h * 0.20) : int(h * 0.28), int(w * 0.18) : int(w * 0.24), :3]
    sage_base_rgb = np.median(slub_patch.reshape(-1, 3), axis=0)

    # Generate non-repeating authentic raw-silk horizontal slub weave (zero diamond/tile patterns)
    rng = np.random.default_rng(42)
    slub_rows = rng.normal(0.0, 2.8, (h, (w + 5) // 6, 1)).astype(np.float32)
    slub_stretched = np.repeat(slub_rows, 6, axis=1)[:, :w, :]
    micro_grain = rng.normal(0.0, 1.8, (h, w, 1)).astype(np.float32)
    grain = np.concatenate(
        [
            slub_stretched + micro_grain,
            slub_stretched * 0.95 + micro_grain,
            slub_stretched * 0.85 + micro_grain,
        ],
        axis=-1,
    )

    # Smooth natural vertical fold shading from original kurti
    smooth_fold = np.asarray(
        Image.fromarray(np.clip(g, 0, 255).astype(np.uint8), mode="L").filter(
            ImageFilter.GaussianBlur(radius=28)
        ),
        dtype=np.float32,
    )
    fold_factor = np.clip(smooth_fold / (float(sage_base_rgb[1]) + 1e-5), 0.72, 1.15)
    pure_sage_silk = np.clip(sage_base_rgb[None, None, :] * fold_factor[..., None] + grain, 0, 255)

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ny = yy / h
    nx = xx / w

    keep_collar = ny <= 0.275
    keep_hem = ny >= 0.912
    keep_cuffs = ((nx < 0.215) | (nx > 0.785)) & (ny >= 0.44) & (ny <= 0.575)

    skirt_y = np.clip((ny - 0.285) / 0.055, 0.0, 1.0) * np.clip((0.912 - ny) / 0.025, 0.0, 1.0)
    skirt_x = np.where(
        ny > 0.575,
        1.0,
        np.clip((nx - 0.215) / 0.045, 0.0, 1.0) * np.clip((0.785 - nx) / 0.045, 0.0, 1.0),
    )
    torso_mask = skirt_x * skirt_y

    placket_dx = np.maximum(0.35 - nx, nx - 0.65)
    placket_dy = ny - 0.435
    outside_placket = np.clip(np.maximum(placket_dx / 0.045, placket_dy / 0.045), 0.0, 1.0)

    upper_sleeve_x = np.maximum(np.clip((0.25 - nx) / 0.04, 0.0, 1.0), np.clip((nx - 0.75) / 0.04, 0.0, 1.0))
    upper_sleeve_y = np.clip((ny - 0.30) / 0.04, 0.0, 1.0) * np.clip((0.44 - ny) / 0.04, 0.0, 1.0)
    sleeve_mask = upper_sleeve_x * upper_sleeve_y

    is_emb = (r > g + 3.5) | ((r + g + b) / 3.0 > sage_base_rgb.mean() + 14.0)
    emb_blur = (
        np.asarray(
            Image.fromarray(np.where(is_emb, 255, 0).astype(np.uint8), mode="L")
            .filter(ImageFilter.MaxFilter(5))
            .filter(ImageFilter.GaussianBlur(radius=3.8)),
            dtype=np.float32,
        )
        / 255.0
    )

    replace_alpha = np.clip((torso_mask * outside_placket + sleeve_mask) * emb_blur, 0.0, 1.0)
    replace_alpha = np.where(keep_collar | keep_hem | keep_cuffs | (arr[:, :, 3] < 20), 0.0, replace_alpha)

    arr[:, :, :3] = arr[:, :, :3] * (1.0 - replace_alpha[..., None]) + pure_sage_silk * replace_alpha[..., None]

    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA").save(
        IMAGES_DIR / "garment-sage-kurti.png", optimize=True
    )
    print("Saved seamless light-work garment-sage-kurti.png")


if __name__ == "__main__":
    build_lighter_sage_kurti()
