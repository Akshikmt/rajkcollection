"""
Extracts the rani-magenta silk kurti, matching trousers, and sweeping Banarasi
gold-zari dupatta from the user's reference photo and mounts it cleanly onto a
pure wooden hanger + brass hook (no green donor collar, transparent V-neck opening,
and real textured silk fill over the arm overlap).
"""

from __future__ import annotations

from collections import deque
import pathlib
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "public" / "images"

SRC_IMG = pathlib.Path(
    r"C:\Users\Raj K Production/.gemini/antigravity/brain/e55de57c-3d9f-49f2-97dd-9bb3db5482f1/.user_uploaded/media_1796195199547_7c987a62.jpg"
)
HANGER_DONOR = IMAGES_DIR / "garment-sage-kurti.png"


def largest_connected_component(mask: np.ndarray) -> np.ndarray:
    h, w = mask.shape
    visited = np.zeros((h, w), dtype=bool)
    best_pixels: list[tuple[int, int]] = []

    for y in range(h):
        for x in range(w):
            if mask[y, x] and not visited[y, x]:
                comp: list[tuple[int, int]] = []
                q: deque[tuple[int, int]] = deque([(y, x)])
                visited[y, x] = True
                while q:
                    cy, cx = q.popleft()
                    comp.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                if len(comp) > len(best_pixels):
                    best_pixels = comp

    out = np.zeros((h, w), dtype=bool)
    for cy, cx in best_pixels:
        out[cy, cx] = True
    return out


def fill_small_internal_holes(mask: np.ndarray, max_area: int = 240) -> np.ndarray:
    """Fill tiny internal pinholes (e.g. between trouser cuff or zari weave) without filling the V-neck."""
    h, w = mask.shape
    inv = ~mask
    visited = np.zeros((h, w), dtype=bool)
    out = mask.copy()

    for y in range(h):
        for x in range(w):
            if inv[y, x] and not visited[y, x]:
                comp: list[tuple[int, int]] = []
                touches_edge = False
                q: deque[tuple[int, int]] = deque([(y, x)])
                visited[y, x] = True
                while q:
                    cy, cx = q.popleft()
                    if cy == 0 or cy == h - 1 or cx == 0 or cx == w - 1:
                        touches_edge = True
                    comp.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and inv[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                if not touches_edge and len(comp) <= max_area:
                    for cy, cx in comp:
                        out[cy, cx] = True
    return out


def extract_clean_wooden_hanger() -> Image.Image:
    """Extract ONLY the walnut wooden hanger & brass hook from donor (zero collar embroidery)."""
    donor = Image.open(HANGER_DONOR).convert("RGBA")
    dw, dh = donor.size
    crop = donor.crop((0, 0, dw, int(dh * 0.168)))
    ha = np.asarray(crop, dtype=np.float32).copy()
    hr, hg, hb, hal = ha[:, :, 0], ha[:, :, 1], ha[:, :, 2], ha[:, :, 3]
    lum = (hr + hg + hb) / 3.0
    hh, hw, _ = ha.shape
    yy, xx = np.mgrid[0:hh, 0:hw]
    is_hook = (yy < int(hh * 0.45)) & (hal > 80)
    # Walnut hanger bar is strictly dark warm brown (lum < 86, r > g + 11)
    is_wood = (hal > 150) & (hr > hg + 11.0) & (lum < 86.0) & (xx > int(hw * 0.14)) & (xx < int(hw * 0.86))
    keep = is_hook | is_wood
    ha[:, :, 3] = np.where(keep, hal, 0.0)
    return Image.fromarray(ha.astype(np.uint8), mode="RGBA")


def main() -> None:
    src = Image.open(SRC_IMG).convert("RGBA")
    crop_x0, crop_y0, crop_x1, crop_y1 = 152, 276, 468, 976
    sub = src.crop((crop_x0, crop_y0, crop_x1, crop_y1))
    arr = np.asarray(sub, dtype=np.float32).copy()
    h, w, _ = arr.shape  # 700 x 316
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    rg = r - g

    yy, xx = np.mgrid[0:h, 0:w]

    # 1. Segment magenta silk & gold zari details
    core_cloth = (r > 65) & (rg >= 52.0)
    core_img = Image.fromarray(np.where(core_cloth, 255, 0).astype(np.uint8), mode="L")
    near_cloth = np.asarray(core_img.filter(ImageFilter.MaxFilter(9))) > 128
    is_gold_detail = (r > 125) & (rg >= 33.0) & ((r - b) > 32.0) & near_cloth

    # Exclude wrist/watch, arm/phone, neck/face (preserving gold V-neck collar!), and lower ankles
    in_watch_hand = (xx < 48) & (yy >= 186) & (yy <= 248) & ((rg < 85.0) | (r > 165.0))
    in_arm_phone = (xx >= 142) & (xx <= 204) & (yy <= 168) & (rg < 68.0)
    in_neck_face = (xx >= 88) & (xx <= 165) & (yy <= 66) & (rg < 62.0) & (~is_gold_detail)
    in_ankles = (yy >= 624) & (xx < 180) & (rg < 68.0)

    cloth_raw = (
        (core_cloth | is_gold_detail)
        & (~in_watch_hand)
        & (~in_arm_phone)
        & (~in_neck_face)
        & (~in_ankles)
    )

    cloth_u8 = Image.fromarray(np.where(cloth_raw, 255, 0).astype(np.uint8), mode="L")
    closed = np.asarray(cloth_u8.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))) > 128
    main_mask = largest_connected_component(closed)
    main_mask = fill_small_internal_holes(main_mask, max_area=260)

    # 2. Mirror the clean left shoulder & gold V-neck collar (x=54..125, y=0..86) smoothly
    # onto the right shoulder/collar (x=125..184) where the phone/arm overlapped
    for y in range(2, 90):
        for x in range(125, 184):
            mx = 248 - x
            if 0 <= mx < w and main_mask[y, mx] and not main_mask[y, x]:
                arr[y, x, :3] = arr[y, mx, :3] * 0.94
                main_mask[y, x] = True

    # 3. Reconstruct remaining arm overlap (x=144..198, y=44..166) using real silk bodice texture
    donor_silk = arr[78:204, 64:116, :3].copy()
    for y in range(44, 166):
        for x in range(144, 198):
            if not main_mask[y, x]:
                right_cloth = np.where(main_mask[y, x + 1 : 225])[0]
                left_cloth = np.where(main_mask[y, 60:x])[0]
                if len(right_cloth) > 0 and len(left_cloth) > 0:
                    sy = (y - 44) % donor_silk.shape[0]
                    sx = (x - 144) % donor_silk.shape[1]
                    arr[y, x, :3] = donor_silk[sy, sx] * 0.88
                    main_mask[y, x] = True

    # 4. Fill shaded inner back-collar silk neatly BELOW the wooden hanger arch
    for x in range(84, 166):
        col_ys = np.where(main_mask[:85, x])[0]
        if len(col_ys) > 0:
            front_neck_y = int(col_ys[0])
            back_top_y = max(24, int(25 + 0.008 * ((x - 125) ** 2)))
            for y in range(back_top_y, front_neck_y):
                if not main_mask[y, x]:
                    grad = 0.68 + 0.14 * ((y - back_top_y) / max(1, front_neck_y - back_top_y))
                    arr[y, x, :3] = np.array([124.0, 14.0, 42.0]) * grad
                    main_mask[y, x] = True

    # Smooth anti-aliased edge alpha
    alpha_u8 = np.where(main_mask, 255, 0).astype(np.uint8)
    alpha_eroded = Image.fromarray(alpha_u8, mode="L").filter(ImageFilter.MinFilter(3))
    alpha_soft = alpha_eroded.filter(ImageFilter.GaussianBlur(radius=0.7))
    arr[:, :, 3] = np.asarray(alpha_soft, dtype=np.float32)

    garment_cutout = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")
    garment_hd = garment_cutout.resize((w * 2, h * 2), Image.Resampling.LANCZOS)

    # 5. Mount cleanly onto pure walnut wooden hanger + brass hook
    hanger_pure = extract_clean_wooden_hanger()
    target_hanger_w = int(garment_hd.width * 0.72)
    target_hanger_h = int(hanger_pure.height * (target_hanger_w / hanger_pure.width))
    hanger_resized = hanger_pure.resize((target_hanger_w, target_hanger_h), Image.Resampling.LANCZOS)

    out_w = garment_hd.width + 24
    out_h = garment_hd.height + int(target_hanger_h * 0.45)
    out = Image.new("RGBA", (out_w, out_h), (0, 0, 0, 0))

    neck_cx = int((125 / w) * garment_hd.width) + 12
    hanger_x = neck_cx - target_hanger_w // 2
    suit_y = int(target_hanger_h * 0.36)

    # Paste wooden hanger behind shoulders, then garment, then front brass hook + hanger arch
    out.paste(hanger_resized, (hanger_x, 0), hanger_resized)
    out.paste(garment_hd, (12, suit_y), garment_hd)
    hanger_top = hanger_resized.crop((0, 0, target_hanger_w, int(target_hanger_h * 0.66)))
    out.paste(hanger_top, (hanger_x, 0), hanger_top)

    oa = np.asarray(out)
    ys, xs = np.where(oa[:, :, 3] > 14)
    final_img = out.crop(
        (
            max(0, int(xs.min()) - 4),
            max(0, int(ys.min()) - 2),
            min(out.width, int(xs.max()) + 5),
            min(out.height, int(ys.max()) + 4),
        )
    )
    final_img.save(IMAGES_DIR / "garment-magenta-suit.png", optimize=True)
    print("Saved spotless garment-magenta-suit.png:", final_img.size)


if __name__ == "__main__":
    main()
