"""
Isolate all 6 uploaded garment studio photos into crisp, defringed full-res RGBA textures:
- Clean studio wall + drop-shadow removal without harming ivory cotton or wire hooks
- Seamless upper-left shoulder infill on `03_ivory_olive`
- Clean wooden coat hanger extracted from `02_rust_suit` seated cleanly with curved
  shoulder drape (zero horizontal chop) onto sarees `05_blush_saree` and `06_mustard_saree`.
"""

from __future__ import annotations

from collections import deque
import math
import pathlib
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC_DIR = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\.user_uploaded"
)
OUT_DIR = ROOT / "public" / "images" / "garments"
SCRATCH_PREVIEW = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\scratch\cutouts_preview.png"
)

SPECS = [
    ("01_ikat_dress", "media_1796800257977_dd16f0dd.jpg", "hanger"),
    ("02_rust_suit", "media_1796800257916_688f2e23.jpg", "hanger"),
    ("03_ivory_olive", "media_1796800257957_ffbd858e.jpg", "hanger"),
    ("04_magenta_anarkali", "media_1796800257896_04887db3.jpg", "hanger"),
    ("05_blush_saree", "media_1796800257879_54dbc2e0.jpg", "rod_saree"),
    ("06_mustard_saree", "media_1796800257852_22aeafdd.jpg", "rod_saree"),
]


def estimate_wall_field(rgb: np.ndarray) -> np.ndarray:
    """Fit a smooth bilinear studio-wall color plane from outer margin pixels."""
    h, w, _ = rgb.shape
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    mask = np.zeros((h, w), dtype=bool)
    mask[:, :22] = True
    mask[:, w - 22 :] = True
    mask[:10, :] = True

    pts_y = ys[mask] / h
    pts_x = xs[mask] / w
    A = np.column_stack([np.ones_like(pts_x), pts_x, pts_y, pts_x * pts_y])
    wall = np.zeros_like(rgb)
    grid_A = np.column_stack([
        np.ones(h * w, dtype=np.float32),
        (xs / w).ravel(),
        (ys / h).ravel(),
        ((xs / w) * (ys / h)).ravel(),
    ])
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, rgb[mask, c], rcond=None)
        wall[:, :, c] = (grid_A @ coef).reshape(h, w)
    return wall


def flood_fill_from_borders(passable: np.ndarray) -> np.ndarray:
    h, w = passable.shape
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if passable[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if passable[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        if cy > 0 and passable[cy - 1, cx] and not visited[cy - 1, cx]:
            visited[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < h and passable[cy + 1, cx] and not visited[cy + 1, cx]:
            visited[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and passable[cy, cx - 1] and not visited[cy, cx - 1]:
            visited[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < w and passable[cy, cx + 1] and not visited[cy, cx + 1]:
            visited[cy, cx + 1] = True
            q.append((cy, cx + 1))
    return visited


def cut_garment_rgba(key: str, img: Image.Image) -> Image.Image:
    rgb = np.asarray(img.convert("RGB"), dtype=np.float32)

    # Blank horizontal studio dowel rod + cast rod shadow BEFORE flooding sarees 5 & 6
    if key == "05_blush_saree":
        rgb[:68, :, :] = rgb[5, 5]
    elif key == "06_mustard_saree":
        rgb[:64, :, :] = rgb[5, 5]

    h, w, _ = rgb.shape
    wall = estimate_wall_field(rgb)

    diff = np.linalg.norm(rgb - wall, axis=2)
    wall_rb = wall[:, :, 0] - wall[:, :, 2]
    px_rb = rgb[:, :, 0] - rgb[:, :, 2]
    chroma_excess = np.abs(px_rb - wall_rb)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    wall_sat = wall.max(axis=2) - wall.min(axis=2)
    sat_diff = np.abs(sat - wall_sat)

    lum = rgb.mean(axis=2)
    gx = ndimage.sobel(lum, axis=1) / 4.0
    gy = ndimage.sobel(lum, axis=0) / 4.0
    edge_mag = np.hypot(gx, gy)
    yy_frac = (np.arange(h, dtype=np.float32) / h)[:, None]
    is_hook_zone = yy_frac < 0.08

    if key == "03_ivory_olive":
        is_bottom = yy_frac > 0.91
        is_shoulder = (yy_frac >= 0.08) & (yy_frac <= 0.25)
        passable_top = (diff < 32.0) & (chroma_excess < 6.2) & (sat_diff < 8.5) & (edge_mag < 6.5)
        # Very conservative upper-left shoulder tolerance so ivory cotton stays 100% solid
        passable_sh = (diff < 12.0) & (chroma_excess < 3.5) & (sat_diff < 5.0) & (edge_mag < 4.5)
        passable_bot = (diff < 72.0) & (chroma_excess < 15.0) & (sat < 26.0) & (lum < 224.0) & (edge_mag < 32.0)
        passable_bot |= (diff < 46.0) & (chroma_excess < 9.5) & (sat < 18.0) & (edge_mag < 12.0)
        passable = np.where(is_bottom, passable_bot, np.where(is_shoulder, passable_sh, passable_top))
        passable = np.where(is_hook_zone, (diff < 22.0) & (sat_diff < 7.0), passable)
    elif key == "01_ikat_dress":
        passable = (diff < 68.0) & (chroma_excess < 11.0) & (sat < 24.0) & (edge_mag < 26.0)
        passable = np.where(is_hook_zone, (diff < 20.0) & (sat_diff < 7.0), passable)
    elif key == "02_rust_suit":
        passable = (diff < 86.0) & (px_rb < 34.0) & (sat < 36.0) & (edge_mag < 34.0)
        passable = np.where(is_hook_zone, (diff < 20.0) & (sat_diff < 7.0), passable)
    elif key == "05_blush_saree":
        rg = rgb[:, :, 0] - rgb[:, :, 1]
        passable = (diff < 92.0) & (px_rb < 40.0) & (rg < 25.0) & (sat < 40.0) & (edge_mag < 36.0)
    else:
        passable = (diff < 86.0) & (chroma_excess < 18.0) & (sat < 32.0) & (edge_mag < 34.0)
        passable = np.where(is_hook_zone, (diff < 20.0) & (sat_diff < 7.0), passable)

    passable[0, :] = True
    passable[-1, :] = True
    passable[:, 0] = True
    passable[:, -1] = True

    bg_mask = flood_fill_from_borders(passable)

    # Clear enclosed hanger U-opening
    y0_h, y1_h = int(h * 0.068), int(h * 0.165)
    cx0, cx1 = int(w * 0.36), int(w * 0.64)
    hanger_hole = (
        (diff[y0_h:y1_h, cx0:cx1] < 54.0)
        & (chroma_excess[y0_h:y1_h, cx0:cx1] < 13.0)
        & (sat[y0_h:y1_h, cx0:cx1] < 28.0)
    )
    bg_mask[y0_h:y1_h, cx0:cx1] |= hanger_hole

    if key != "03_ivory_olive":
        neutral_blob = (diff < 45.0) & (chroma_excess < 11.0) & (sat < 24.0)
        labeled, ncomp = ndimage.label(neutral_blob & (~bg_mask))
        if ncomp > 0:
            counts = np.bincount(labeled.ravel())
            for cid in range(1, ncomp + 1):
                if counts[cid] >= 160:
                    bg_mask |= (labeled == cid)

    fg_mask = ~bg_mask

    hook_rows = int(h * 0.09)
    body_mask = fg_mask[hook_rows:, :].copy()
    if key == "03_ivory_olive":
        collar_cut = int(h * 0.145) - hook_rows
        closed_shoulder = ndimage.binary_closing(body_mask, structure=np.ones((5, 5)))
        filled = ndimage.binary_fill_holes(closed_shoulder)
        hx0, hx1 = int(w * 0.36), int(w * 0.64)
        hy1 = int(h * 0.165) - hook_rows
        arm_zone = np.ones_like(body_mask, dtype=bool)
        arm_zone[:hy1, hx0:hx1] = False
        body_mask[collar_cut:, :] = np.where(arm_zone[collar_cut:, :], filled[collar_cut:, :], body_mask[collar_cut:, :])
        body_mask = ndimage.binary_opening(body_mask, structure=np.ones((2, 2)))
    else:
        body_mask = ndimage.binary_opening(body_mask, structure=np.ones((2, 2)))
        body_mask = ndimage.binary_erosion(body_mask, iterations=1)
    fg_mask[hook_rows:, :] = body_mask

    fg_lbl, fg_n = ndimage.label(fg_mask)
    if fg_n > 0:
        fg_counts = np.bincount(fg_lbl.ravel())
        fg_counts[0] = 0
        top_ids = np.unique(fg_lbl[:hook_rows, :])
        keep = fg_counts >= 450
        for tid in top_ids:
            if tid > 0 and fg_counts[tid] >= 20:
                keep[tid] = True
        fg_mask = keep[fg_lbl]

    fg_u8 = (fg_mask.astype(np.uint8) * 255)
    alpha_img = Image.fromarray(fg_u8, mode="L").filter(ImageFilter.GaussianBlur(radius=0.55))
    alpha_f = np.asarray(alpha_img, dtype=np.float32)

    eroded = ndimage.binary_erosion(fg_mask, iterations=2)
    border_ring = fg_mask & (~eroded)
    out_rgb = rgb.copy()
    if border_ring.any():
        blurred_rgb = np.stack(
            [ndimage.gaussian_filter(rgb[:, :, c], sigma=1.1) for c in range(3)],
            axis=-1,
        )
        out_rgb[border_ring] = np.clip(
            rgb[border_ring] * 0.55 + blurred_rgb[border_ring] * 0.45 - 5.0, 0, 255
        )

    rgba = np.dstack([out_rgb.astype(np.uint8), np.clip(alpha_f, 0, 255).astype(np.uint8)])
    return Image.fromarray(rgba, mode="RGBA")


def crop_to_alpha(img: Image.Image, pad: int = 8) -> Image.Image:
    arr = np.asarray(img)
    ys, xs = np.where(arr[:, :, 3] > 28)
    if len(xs) == 0:
        return img
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(img.width, int(xs.max()) + pad + 1)
    y1 = min(img.height, int(ys.max()) + pad + 1)
    return img.crop((x0, y0, x1, y1))


def extract_wooden_hanger_template(rust_suit_rgba: Image.Image) -> Image.Image:
    """
    Extract spotless full triangular wooden coat hanger + hook from `02_rust_suit`.
    """
    arr = np.asarray(rust_suit_rgba).copy()
    h, w, _ = arr.shape
    sub = arr[:140, :, :].copy()
    rgb = sub[:, :, :3].astype(np.float32)
    lum = rgb.mean(axis=2)
    rb = rgb[:, :, 0] - rgb[:, :, 2]
    rg = rgb[:, :, 0] - rgb[:, :, 1]
    ys = np.arange(sub.shape[0])[:, None]
    cx = w // 2
    xs = np.arange(w)[None, :]
    is_hook = ys < 58
    is_wood = (ys >= 46) & (rb > 26.0) & (rg > 10.0) & (rg < 47.0) & (lum > 90.0) & (lum < 218.0)
    keep = (is_hook | is_wood) & (np.abs(xs - cx) <= 135)
    sub[~keep, 3] = 0
    return crop_to_alpha(Image.fromarray(sub, mode="RGBA"), pad=1)


def replace_rod_with_hanger(
    saree_rgba: Image.Image,
    hanger_tpl: Image.Image,
    hanger_offset_x: int = 0,
) -> Image.Image:
    """
    Place a matching full-size wooden hanger cleanly behind the saree top edge,
    draping the saree fabric into a natural arched shoulder contour over the hanger bar
    so there is NO flat straight horizontal chop and NO skinny protruding wooden twigs.
    """
    sa = np.asarray(saree_rgba).copy()
    h, w, _ = sa.shape

    ys_u, xs_u = np.where(sa[68:260, :, 3] > 64)
    if len(xs_u):
        fab_cx = int(np.median(xs_u)) + hanger_offset_x
        fab_w = int(np.percentile(xs_u, 96) - np.percentile(xs_u, 4))
    else:
        fab_cx, fab_w = w // 2, int(w * 0.45)

    # Full proportional hanger size matching garments 1-4 (~54% of upper saree width)
    target_hw = min(max(int(fab_w * 0.86), int(w * 0.36)), int(w * 0.48))
    target_hh = int(hanger_tpl.height * (target_hw / hanger_tpl.width))
    ht_res = hanger_tpl.resize((target_hw, target_hh), Image.Resampling.LANCZOS)

    # Find top solid fabric edge & carve a smooth realistic coat-hanger shoulder contour
    ys_top, _ = np.where(sa[:, :, 3] > 64)
    top_y = int(ys_top.min()) if len(ys_top) else 66
    for x in range(w):
        dx = abs(x - fab_cx) / max(1.0, target_hw * 0.48)
        # Center dips subtly as collar opening (`top_y + 22`), shoulders curve down gently along hanger wings
        collar_dip = 16.0 * math.exp(-((dx * 2.6) ** 2))
        wing_slope = 22.0 * min(1.0, dx) ** 1.35
        slope_cut = int(top_y + max(collar_dip, wing_slope))
        sa[:slope_cut, x, 3] = 0
        for k in range(5):
            yy = slope_cut + k
            if yy < h:
                sa[yy, x, 3] = int(int(sa[yy, x, 3]) * (k + 1) / 6.0)

    saree_clean = Image.fromarray(sa, mode="RGBA")
    # Seat wooden hanger arch clearly visible above the collar & draped shoulders (`matches slots 1-4`)
    head = int(target_hh * 0.88)
    canvas = Image.new("RGBA", (w, h + head), (0, 0, 0, 0))
    hx = fab_cx - target_hw // 2
    canvas.paste(ht_res, (hx, 4), ht_res)
    # Paste saree slightly lower than top of wooden hanger wings so the wooden shoulders cradle the saree
    paste_y = max(0, head - top_y - int(target_hh * 0.14))
    canvas.paste(saree_clean, (0, paste_y), saree_clean)
    return crop_to_alpha(canvas, pad=6)


def main() -> None:
    import math as _m  # noqa
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    processed: dict[str, Image.Image] = {}

    for key, fname, kind in SPECS:
        src = Image.open(SRC_DIR / fname)
        processed[key] = cut_garment_rgba(key, src)

    hanger_tpl = extract_wooden_hanger_template(processed["02_rust_suit"])

    final_imgs: list[tuple[str, Image.Image]] = []
    for key, fname, kind in SPECS:
        img = processed[key]
        if kind == "hanger":
            out = crop_to_alpha(img, pad=6)
        else:
            ox = 0 if key == "05_blush_saree" else -24
            out = replace_rod_with_hanger(img, hanger_tpl, hanger_offset_x=ox)
        out_path = OUT_DIR / f"{key}.png"
        out.save(out_path, optimize=True)
        final_imgs.append((key, out))
        print(f"Saved {out_path.name}: {out.size}")

    cell_w, cell_h = 260, 440
    sheet = Image.new("RGBA", (cell_w * 6, cell_h), (78, 46, 24, 255))
    for i, (key, im) in enumerate(final_imgs):
        scale = min((cell_w - 20) / im.width, (cell_h - 30) / im.height)
        nw, nh = int(im.width * scale), int(im.height * scale)
        thumb = im.resize((nw, nh), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (i * cell_w + (cell_w - nw) // 2, 14), thumb)
    SCRATCH_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(SCRATCH_PREVIEW)
    print(f"Saved preview sheet: {SCRATCH_PREVIEW}")


if __name__ == "__main__":
    import math
    main()
