"""
Builds photorealistic empty hanging boutique garments for:
1. `public/images/garment-sage-kurti.png`:
   - Simple matte sage-green cotton kurti with a soft straight cut and 3/4 sleeves
     hanging naturally downward beside the torso (real folded armhole shadow seam,
     plain straight hem & 3/4 cuffs with delicate stitched edges).
   - Plain sage cotton body using organic non-repeating woven cotton grain +
     normalized-convolution macro drape lighting with distance-extrapolation fallback
     (ZERO black bands, ZERO tiled diamond artifacts, removes all dense embroidery
     and wide gold hem while retaining real photograph creases and seams).
   - Delicate narrow tone-on-tone sage embroidery line tracing only the collar rim
     and tiny center keyhole slit.
   - Clean walnut wooden hanger + crisp 3D antique-brass wire hook (wall peg removed).
2. `public/images/garment-magenta-suit.png`:
   - Preserves rani-pink/magenta shade, gold-zari V/U neck & cuffs, delicate scattered
     buttis, matching trousers, and heavy Banarasi gold-bordered dupatta.
   - Cleanly removes mirror-selfie skin (neck inside collar, wrist/watch below left
     cuff, arm/phone, ankles), zero chest/elbow/trouser white holes, zero flat maroon
     blocks, and zero hanger-shoulder overhang.
   - Relaxes the left sleeve straight down beside the waist, relaxes the cinched waist
     & bust into soft vertical drape folds, and pulls the lower dupatta straight down.
   - Mounted onto the IDENTICAL walnut wooden hanger + crisp curved brass hook aligned
     to the exact hanger-to-shoulder & shoulder-to-kurta-hem vertical proportions.
"""

from __future__ import annotations

from collections import deque
import math
import pathlib
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "public" / "images"

SAGE_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\heavy_sage_kurti_fixed_1796193879782.jpg"
)
PINK_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\.user_uploaded\media_1796195199547_7c987a62.jpg"
)


def flood_key_dark_bg(
    img: Image.Image, lum_thresh: float = 42.0, sat_thresh: float = 28.0
) -> Image.Image:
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

    top_cut = int(h * 0.22)
    cx_min, cx_max = int(w * 0.30), int(w * 0.70)
    visited[:top_cut, cx_min:cx_max] |= (dist[:top_cut, cx_min:cx_max] < 38.0) & (
        sat[:top_cut, cx_min:cx_max] < 24.0
    )

    alpha = np.where(visited, 0.0, 255.0).astype(np.float32)
    eroded = Image.fromarray(alpha.astype(np.uint8), mode="L").filter(
        ImageFilter.MinFilter(3)
    )
    feathered = eroded.filter(ImageFilter.GaussianBlur(radius=0.75))
    rgba.putalpha(feathered)
    return rgba


def crop_to_alpha(img: Image.Image, pad: int = 4) -> Image.Image:
    arr = np.asarray(img)
    ys, xs = np.where(arr[:, :, 3] > 20)
    return img.crop(
        (
            max(0, int(xs.min()) - pad),
            max(0, int(ys.min()) - pad),
            min(img.width, int(xs.max()) + pad + 1),
            min(img.height, int(ys.max()) + pad + 1),
        )
    )


def build_organic_cotton_grain(
    src_rgb: np.ndarray, out_h: int, out_w: int
) -> tuple[np.ndarray, np.ndarray]:
    """
    Generate fine non-repeating isotropic woven cotton micro-texture (zero tiled seams
    or diamond patterns!) calibrated to real un-embroidered sage patches in SAGE_SRC.
    """
    patch1 = src_rgb[255:355, 222:262].astype(np.float32)
    patch2 = src_rgb[255:355, 636:676].astype(np.float32)
    base_rgb = np.median(
        np.vstack([patch1.reshape(-1, 3), patch2.reshape(-1, 3)]), axis=0
    )
    # Matte cotton sage tone
    matte_rgb = np.array(
        [base_rgb[0] * 0.96, base_rgb[1] * 0.99, base_rgb[2] * 0.95], dtype=np.float32
    )

    # Fine cotton yarn weave (strictly pixel-scale slub + gentle horizontal/vertical thread grain)
    rng = np.random.default_rng(108)
    fine_noise = rng.normal(0.0, 2.2, (out_h, out_w, 1)).astype(np.float32)
    slub_h = np.repeat(
        rng.normal(0.0, 1.5, (out_h, (out_w + 4) // 5, 1)).astype(np.float32),
        5,
        axis=1,
    )[:, :out_w, :]
    slub_v = np.repeat(
        rng.normal(0.0, 1.0, ((out_h + 4) // 5, out_w, 1)).astype(np.float32),
        5,
        axis=0,
    )[:out_h, :, :]
    weave = fine_noise + slub_h * 0.7 + slub_v * 0.5
    grain = np.concatenate([weave * 0.98, weave, weave * 0.92], axis=-1)
    return grain, matte_rgb


def paint_clean_brass_hook_and_hanger(
    sage_raw_rgb: np.ndarray, full_alpha: np.ndarray
) -> tuple[np.ndarray, np.ndarray]:
    """
    Isolates ONLY the clean walnut wooden hanger (y=115..246) and replaces EVERYTHING
    above the stem top (y < 104) with a clean 3D cylindrical antique-brass J-hook
    (eliminating the wall peg disc & duplicate hook shadow completely).
    """
    h, w, _ = sage_raw_rgb.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r, g, b = (
        sage_raw_rgb[:, :, 0],
        sage_raw_rgb[:, :, 1],
        sage_raw_rgb[:, :, 2],
    )
    lum = (r + g + b) / 3.0
    # Wooden hanger upper inverted-V arms (`122..210`) + horizontal bar inside collar (`xx in 368..528`)
    hanger_top_arch = 148.0 + 0.62 * np.abs(xx - 448.0)
    in_wood_region = (yy <= hanger_top_arch + 38.0) | ((yy >= 224.0) & (yy <= 238.0) & (xx >= 368.0) & (xx <= 528.0))
    # Never include shoulder tops outside collar opening (`xx < 368` or `xx > 528`) below upper arch!
    shoulder_cut = ((xx < 370.0) | (xx > 526.0)) & (yy > 142.0 + 0.56 * np.abs(xx - 448.0))
    is_wood = (
        (yy >= 115)
        & (yy <= 238.0)
        & in_wood_region
        & (~shoulder_cut)
        & (xx >= 292)
        & (xx <= 604)
        & (full_alpha > 40)
        & (r > g + 7.5)
        & (lum < 98.0)
    )
    # Keep only straight brass shank entering hanger wood (y=108..122, x=446..451 -> zero horizontal tick!)
    is_stem = (yy >= 108) & (yy <= 122) & (xx >= 446) & (xx <= 451) & (lum > 55.0)

    out_rgb = np.zeros_like(sage_raw_rgb, dtype=np.float32)
    out_a = np.zeros((h, w), dtype=np.float32)
    mask_keep = is_wood | is_stem
    out_rgb[mask_keep] = sage_raw_rgb[mask_keep]
    out_a[mask_keep] = full_alpha[mask_keep]

    # Smooth antique-brass J-hook polyline from stem (448.5, 104) up to top arc & open tip
    pts: list[tuple[float, float]] = []
    for t in np.linspace(0.0, 1.0, 20):
        pts.append((448.5, 104.0 - t * 28.0))
    for t in np.linspace(0.0, 1.0, 18):
        pts.append((448.5 + t * 14.5 * math.sin(t * math.pi * 0.5), 76.0 - t * 14.0))
    for th_deg in np.linspace(-18.0, 198.0, 80):
        th = math.radians(th_deg)
        pts.append((448.5 + 17.5 * math.cos(th), 51.0 - 17.5 * math.sin(th)))

    pts_arr = np.array(pts, dtype=np.float32)
    hook_y0, hook_y1 = 24, 108
    hook_x0, hook_x1 = 420, 478
    hy, hx = np.mgrid[hook_y0:hook_y1, hook_x0:hook_x1].astype(np.float32)
    min_d2 = np.full_like(hy, 1e9)
    norm_u = np.zeros_like(hy)
    for k in range(len(pts_arr) - 1):
        ax, ay = pts_arr[k]
        bx, by = pts_arr[k + 1]
        vx, vy = bx - ax, by - ay
        v2 = vx * vx + vy * vy + 1e-6
        proj = np.clip(((hx - ax) * vx + (hy - ay) * vy) / v2, 0.0, 1.0)
        px = ax + proj * vx
        py = ay + proj * vy
        d2 = (hx - px) ** 2 + (hy - py) ** 2
        closer = d2 < min_d2
        min_d2 = np.where(closer, d2, min_d2)
        nu = ((hx - px) * (-0.707) + (hy - py) * (-0.707)) / 2.2
        norm_u = np.where(closer, nu, norm_u)

    dist = np.sqrt(min_d2)
    hook_alpha = np.clip((2.7 - dist) / 1.1, 0.0, 1.0) * 255.0
    spec = np.clip(0.55 + 0.55 * norm_u, 0.0, 1.0)
    brass_dark = np.array([78.0, 58.0, 26.0], dtype=np.float32)
    brass_bright = np.array([228.0, 198.0, 132.0], dtype=np.float32)
    hook_rgb = (
        brass_dark[None, None, :]
        + (brass_bright - brass_dark)[None, None, :] * spec[..., None]
    )

    end_tip = pts_arr[-1]
    tip_d = np.sqrt((hx - end_tip[0]) ** 2 + (hy - end_tip[1]) ** 2)
    tip_a = np.clip((2.8 - tip_d) / 1.0, 0.0, 1.0) * 255.0
    comb_a = np.maximum(hook_alpha, tip_a)

    mask_h = comb_a > 1.0
    a_prev = out_a[hook_y0:hook_y1, hook_x0:hook_x1]
    new_a = np.maximum(a_prev, comb_a)
    blend_t = comb_a / np.maximum(comb_a + a_prev * (1.0 - comb_a / 255.0), 1e-4)
    out_rgb[hook_y0:hook_y1, hook_x0:hook_x1] = np.where(
        mask_h[..., None],
        out_rgb[hook_y0:hook_y1, hook_x0:hook_x1] * (1.0 - blend_t[..., None])
        + hook_rgb * blend_t[..., None],
        out_rgb[hook_y0:hook_y1, hook_x0:hook_x1],
    )
    out_a[hook_y0:hook_y1, hook_x0:hook_x1] = new_a
    return out_rgb, out_a


def warp_and_paste_relaxed_sleeves(
    torso_rgba: np.ndarray,
    full_cotton_rgba: np.ndarray,
    body_left_x_fn,
    body_right_x_fn,
) -> np.ndarray:
    """
    Renders clean straight-cut kurti torso clipped along natural side seams, rotates left
    and right 3/4 sleeves smoothly downward inward (~12.2 deg) with contact shadow seam.
    """
    h, w, _ = full_cotton_rgba.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    t_left = body_left_x_fn(yy)
    t_right = body_right_x_fn(yy)
    seam_l = np.clip((xx - t_left) / 2.2, 0.0, 1.0)
    seam_r = np.clip((t_right - xx) / 2.2, 0.0, 1.0)
    seam_mask = np.where(yy >= 210, seam_l * seam_r, 1.0)

    out = torso_rgba.copy()
    below_shoulder = yy >= 245
    out[:, :, 3] = np.where(
        below_shoulder,
        np.minimum(out[:, :, 3], full_cotton_rgba[:, :, 3] * seam_mask),
        out[:, :, 3],
    )

    armhole_l = 274.0 - 0.04 * np.clip(yy - 225.0, 0.0, 220.0)
    armhole_r = 622.0 + 0.04 * np.clip(yy - 225.0, 0.0, 220.0)

    src_l_mask = (
        (full_cotton_rgba[:, :, 3] > 20)
        & (xx <= armhole_l + 6.0)
        & (yy >= 225)
        & (yy <= 695)
    )
    src_r_mask = (
        (full_cotton_rgba[:, :, 3] > 20)
        & (xx >= armhole_r - 6.0)
        & (yy >= 225)
        & (yy <= 695)
    )

    def render_sleeve(is_left: bool) -> np.ndarray:
        src = full_cotton_rgba.copy()
        m = src_l_mask if is_left else src_r_mask
        if is_left:
            inner_fade = np.clip((armhole_l + 6.0 - xx) / 6.0, 0.0, 1.0)
        else:
            inner_fade = np.clip((xx - (armhole_r - 6.0)) / 6.0, 0.0, 1.0)
        top_fade = np.clip((yy - 225.0) / 14.0, 0.0, 1.0)
        src[:, :, 3] = np.where(m, src[:, :, 3] * inner_fade * top_fade, 0.0)

        if is_left:
            px, py = 278.0, 228.0
            phi = math.radians(12.5)
        else:
            px, py = 618.0, 228.0
            phi = math.radians(-12.5)

        dx = xx - px
        dy = yy - py
        shoulder_t = np.clip((yy - 218.0) / 62.0, 0.0, 1.0)
        phi_map = phi * shoulder_t
        sx = px + dx * np.cos(phi_map) - dy * np.sin(phi_map)
        sy = py + dx * np.sin(phi_map) + dy * np.cos(phi_map)

        inward_shift = (5.0 * np.clip((yy - 260.0) / 350.0, 0.0, 1.0)) * (
            -1.0 if is_left else 1.0
        )
        sx = sx + inward_shift

        warped = np.zeros_like(src)
        coords = np.stack([sy, sx], axis=0)
        for ch in range(4):
            warped[:, :, ch] = ndimage.map_coordinates(
                src[:, :, ch], coords, order=1, mode="constant", cval=0.0
            )
        return warped

    sl_left = render_sleeve(True)
    sl_right = render_sleeve(False)

    for sl in (sl_left, sl_right):
        sa = sl[:, :, 3] / 255.0
        shadow_alpha = (
            ndimage.gaussian_filter(
                np.roll(sa, shift=(5, 0), axis=(0, 1)), sigma=5.0
            )
            * 0.34
        )
        torso_has = out[:, :, 3] > 20
        out[:, :, :3] = np.where(
            torso_has[..., None],
            out[:, :, :3] * (1.0 - shadow_alpha[..., None]),
            out[:, :, :3],
        )
        out_a = out[:, :, 3] / 255.0
        fin_a = sa + out_a * (1.0 - sa)
        safe_a = np.maximum(fin_a, 1e-5)
        out[:, :, :3] = (
            sl[:, :, :3] * sa[..., None]
            + out[:, :, :3] * (out_a * (1.0 - sa))[..., None]
        ) / safe_a[..., None]
        out[:, :, 3] = fin_a * 255.0

    return out


def build_simple_sage_cotton_kurti() -> Image.Image:
    raw_full = Image.open(SAGE_SRC).convert("RGBA")
    keyed_full = flood_key_dark_bg(raw_full, lum_thresh=43.0, sat_thresh=28.0)
    arr = np.asarray(keyed_full, dtype=np.float32).copy()
    h, w, _ = arr.shape  # 1200 x 896
    r, g, b, al = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # Identify all embroidery / heavy gold hem / bright floral threads cleanly (down from yy >= 155 shoulders!)
    is_emb = (
        (r > g + 1.0)
        | (lum > 144.0)
        | (yy >= 1005)
        | ((xx < 238) & (yy >= 545) & (yy <= 695))
        | ((xx > 658) & (yy >= 545) & (yy <= 695))
    )
    # Restrict `in_hanger` strictly to wooden hanger (never outer garment shoulder tops!)
    shoulder_cut = ((xx < 370.0) | (xx > 526.0)) & (yy > 142.0 + 0.56 * np.abs(xx - 448.0))
    in_hanger = (
        (yy >= 115)
        & (yy <= 238.0)
        & (~shoulder_cut)
        & (xx >= 292)
        & (xx <= 604)
        & (r > g + 7.5)
        & (lum < 98.0)
    )
    in_back_collar = (yy >= 182) & (yy <= 265) & (xx >= 352) & (xx <= 544) & (~is_emb)
    plain_sage = (al > 140) & (yy >= 165) & (~is_emb) & (~in_hanger)

    # Nearest-neighbor extrapolation of plain_sage BEFORE normalized blur so solid
    # embroidered regions (bottom hem, shoulders & cuffs) inherit true sage shade (ZERO black!)
    _, nearest_idx = ndimage.distance_transform_edt(~plain_sage, return_indices=True)
    extrap_rgb = arr[:, :, :3].copy()
    extrap_rgb[~plain_sage] = arr[nearest_idx[0][~plain_sage], nearest_idx[1][~plain_sage], :3]

    # Smooth macro lighting & natural drapery over extrapolated garment fabric
    inside_garment = (al > 40) & (yy >= 162) & (~in_hanger)
    g_num = np.zeros((h, w, 3), dtype=np.float32)
    g_den = ndimage.gaussian_filter(inside_garment.astype(np.float32), sigma=20.0)
    for c in range(3):
        g_num[:, :, c] = ndimage.gaussian_filter(
            np.where(inside_garment, extrap_rgb[:, :, c], 0.0), sigma=20.0
        )
    macro_rgb = g_num / np.maximum(g_den[..., None], 1e-4)

    # Soft natural vertical cotton creases + upper-left ambient shading
    nx = xx / w
    ny = yy / h
    soft_folds = 1.0 + 0.045 * np.sin((nx - 0.36) * math.pi * 8.0) * np.clip(
        (ny - 0.19) / 0.16, 0.0, 1.0
    ) + 0.022 * np.cos((nx - 0.50) * math.pi * 13.0 + ny * 1.2) * np.clip(
        (ny - 0.22) / 0.20, 0.0, 1.0
    )
    grain, matte_base = build_organic_cotton_grain(arr[:, :, :3].astype(np.uint8), h, w)
    macro_matte = (
        macro_rgb * 0.55
        + (matte_base[None, None, :] * (macro_rgb[:, :, 1:2] / (matte_base[1] + 1e-4)))
        * 0.45
    )
    cotton_plain = np.clip(macro_matte * soft_folds[..., None] + grain, 0, 255)

    # Replace ALL embroidery & wide hem smoothly across torso/shoulders/sleeves
    emb_blend = ndimage.gaussian_filter(
        ndimage.maximum_filter(is_emb.astype(np.float32), size=7), sigma=3.5
    )
    # Full cotton cover over torso/cuffs/hem/shoulders while keeping armhole seam shadows
    emb_blend = np.where((yy >= 245) & (yy <= 1168), np.maximum(emb_blend, 0.78), emb_blend)
    # Completely convert top shoulder embroidery (`yy in 155..265`) into clean matte sage cotton!
    emb_blend = np.where((yy >= 155) & (yy <= 265) & (is_emb | (xx < 372) | (xx > 524)), 1.0, emb_blend)
    emb_blend = np.where(in_hanger | in_back_collar | (al < 20), 0.0, emb_blend)

    garment_cotton = arr.copy()
    garment_cotton[:, :, :3] = (
        arr[:, :, :3] * (1.0 - emb_blend[..., None]) + cotton_plain * emb_blend[..., None]
    )

    # Fill ONLY internal right back-collar pinhole (`xx=500..548, yy=200..255`) by mirroring clean left back collar!
    for y_h in range(202, 254):
        for x_h in range(500, 548):
            if garment_cotton[y_h, x_h, 3] < 240:
                mx_h = 896 - x_h
                if arr[y_h, mx_h, 3] > 200 or y_h >= 216:
                    garment_cotton[y_h, x_h, :3] = cotton_plain[y_h, x_h] * 0.86
                    garment_cotton[y_h, x_h, 3] = 255.0

    # Subtle 4px folded cotton double-stitch hem along bottom edge & 3/4 sleeve cuffs
    hem_y_per_col = np.zeros(w, dtype=np.float32)
    for col in range(w):
        ys_c = np.where(garment_cotton[:, col, 3] > 60)[0]
        hem_y_per_col[col] = float(ys_c.max()) if len(ys_c) else 0.0
    hem_dist = hem_y_per_col[None, :] - yy
    is_hem_stitch = (hem_y_per_col[None, :] > 650) & (hem_dist >= 3.0) & (hem_dist <= 7.0)
    garment_cotton[:, :, :3] = np.where(
        is_hem_stitch[..., None], garment_cotton[:, :, :3] * 0.90, garment_cotton[:, :, :3]
    )

    # Delicate NARROW tone-on-tone sage embroidery line ONLY along the real U-neck rim!
    collar_rim = np.full(w, 999.0, dtype=np.float32)
    for x in range(344, 553):
        u = (x - 448.0) / 96.0
        rim = 216.0 + 78.0 * (1.0 - np.clip(u * u, 0.0, 1.0)) ** 1.35
        collar_rim[x] = rim

    dy_rim = yy - collar_rim[None, :]
    in_narrow_u = (
        (xx >= 344)
        & (xx <= 552)
        & (dy_rim >= 0.0)
        & (dy_rim <= 11.0)
        & (garment_cotton[:, :, 3] > 40)
        & (~in_hanger)
    )
    in_narrow_slit = (
        (np.abs(xx - 448.0) <= 4.0)
        & (yy >= 292)
        & (yy <= 338)
        & (garment_cotton[:, :, 3] > 40)
    )
    neck_trim_mask = in_narrow_u | in_narrow_slit
    trim_soft = ndimage.gaussian_filter(neck_trim_mask.astype(np.float32), sigma=1.1)

    # Extract authentic micro-stitch texture relief from original neckline embroidery, rendered strictly TONE-ON-TONE sage!
    orig_fine_relief = lum - ndimage.gaussian_filter(lum, sigma=2.8)
    sage_stitch_rgb = np.clip(
        garment_cotton[:, :, :3] * 1.10
        + np.array([28.0, 34.0, 22.0], dtype=np.float32)[None, None, :]
        + orig_fine_relief[..., None] * 0.75,
        0,
        255,
    )
    garment_cotton[:, :, :3] = (
        garment_cotton[:, :, :3] * (1.0 - trim_soft[..., None])
        + sage_stitch_rgb * trim_soft[..., None]
    )

    # Trim any protruding single-pixel hem noise at very bottom center
    center_trim = (xx >= 435) & (xx <= 465) & (yy >= 1146)
    garment_cotton[:, :, 3] = np.where(center_trim, 0.0, garment_cotton[:, :, 3])

    # Straight-cut torso + relaxed downward-hanging 3/4 sleeves
    def body_left_x(y_grid: np.ndarray) -> np.ndarray:
        return (
            268.0
            - 24.0 * np.clip((y_grid - 235.0) / 190.0, 0.0, 1.0)
            - 12.0 * np.clip((y_grid - 425.0) / 735.0, 0.0, 1.0)
        )

    def body_right_x(y_grid: np.ndarray) -> np.ndarray:
        return (
            628.0
            + 24.0 * np.clip((y_grid - 235.0) / 190.0, 0.0, 1.0)
            + 12.0 * np.clip((y_grid - 425.0) / 735.0, 0.0, 1.0)
        )

    garment_tailored = warp_and_paste_relaxed_sleeves(
        garment_cotton, garment_cotton, body_left_x, body_right_x
    )

    # CRITICAL: Wipe old hook+wall-peg above hanger wood (yy < 118) before pasting pure wooden hanger + clean hook!
    garment_tailored[0:118, :, 3] = 0.0
    hook_rgb, hook_a = paint_clean_brass_hook_and_hanger(arr[:, :, :3], al)
    ha = hook_a / 255.0
    ga = garment_tailored[:, :, 3] / 255.0
    fin_a = np.maximum(ha, ga)
    safe_a = np.maximum(fin_a, 1e-5)
    garment_tailored[:, :, :3] = (
        hook_rgb * ha[..., None]
        + garment_tailored[:, :, :3] * (ga * (1.0 - ha))[..., None]
    ) / safe_a[..., None]
    garment_tailored[:, :, 3] = np.clip(fin_a * 255.0, 0, 255)

    out_img = crop_to_alpha(
        Image.fromarray(np.clip(garment_tailored, 0, 255).astype(np.uint8), mode="RGBA"),
        pad=4,
    )
    out_img.save(IMAGES_DIR / "garment-sage-kurti.png", optimize=True)
    print("Saved refined simple sage cotton kurti:", out_img.size)
    return out_img


def extract_clean_matching_hanger(sage_img: Image.Image) -> tuple[Image.Image, int]:
    """
    Extract pure wooden hanger + clean curved brass hook from `garment-sage-kurti.png`.
    """
    arr = np.asarray(sage_img, dtype=np.float32).copy()
    h, w, _ = arr.shape
    r, g, b, al = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
    lum = (r + g + b) / 3.0
    yy, xx = np.mgrid[0:h, 0:w]
    is_hook = (yy < int(h * 0.095)) & (al > 10)
    is_wood = (
        (yy >= int(h * 0.075))
        & (yy < int(h * 0.20))
        & (al > 40)
        & (r > g + 6.5)
        & (lum < 98.0)
        & (xx > int(w * 0.14))
        & (xx < int(w * 0.86))
    )
    arr[:, :, 3] = np.where(is_hook | is_wood, al, 0.0)
    cropped = crop_to_alpha(Image.fromarray(arr.astype(np.uint8), mode="RGBA"), pad=2)
    return cropped, cropped.height


def build_relaxed_hanging_pink_suit(sage_kurti: Image.Image) -> None:
    """
    Build clean, relaxed boutique-hanging rani-pink suit with identical wooden hanger.
    """
    src = Image.open(PINK_SRC).convert("RGBA")
    sub = src.crop((148, 268, 472, 980))
    arr = np.asarray(sub, dtype=np.float32).copy()
    h, w, _ = arr.shape  # 712 x 324
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    rg = r - g
    rb = r - b
    lum = (r + g + b) / 3.0
    yy, xx = np.mgrid[0:h, 0:w]

    # Segment magenta silk + attached gold embroidery carefully (excluding warm tan skin & door!)
    core_magenta = (r > 65) & (rg >= 50.0)
    near_magenta = ndimage.maximum_filter(core_magenta, size=9)
    not_skin_hue = ((g - b) <= 23.0) | (rg >= 66.0)
    is_gold = (r > 118) & (rg >= 28.0) & (rb >= 30.0) & near_magenta & not_skin_hue

    # Strict removal of skin / watch / phone / neck / ankles / door pixels
    in_watch_hand = (xx < 64) & (yy >= 186) & (yy <= 265) & (rg < 82.0)
    # Entire shaded forearm + phone zone `(xx in 146..184, yy in 44..152)` plus lighter arm edges
    in_arm_phone = (
        ((xx >= 146) & (xx <= 183) & (yy >= 44) & (yy <= 152))
        | ((xx >= 132) & (xx <= 200) & (yy <= 185) & (~core_magenta) & (~is_gold | (g >= 85.0)))
    )
    in_neck = (xx >= 84) & (xx <= 172) & (yy <= 90) & (~is_gold) & ((rg < 96.0) | (b > 72.0) | (g >= 105.0))
    in_ankles = (yy >= 624) & (xx < 186) & (rg < 82.0)
    is_door_beige = (~is_gold) & (lum > 120.0) & (rg < 34.0)

    raw_cloth = (
        (core_magenta | is_gold)
        & (~in_watch_hand)
        & (~in_arm_phone)
        & (~in_neck)
        & (~in_ankles)
        & (~is_door_beige)
    )

    # Keep ONLY largest connected component (drops floating fringe noise)
    closed = ndimage.binary_closing(raw_cloth, structure=np.ones((3, 3)))
    labeled, _ = ndimage.label(closed)
    sizes = np.bincount(labeled.ravel())
    sizes[0] = 0
    main_mask = labeled == sizes.argmax()

    # Fill ALL internal enclosed gaps cleanly above trouser hem (`yy <= 622`)
    main_mask_filled_upper = ndimage.binary_fill_holes(main_mask & (yy <= 622))
    main_mask = np.where(yy <= 622, main_mask_filled_upper, main_mask)

    # Smoothly reconstruct the missing right collarbone/chest/shoulder underneath phone/arm up to dupatta edge (`cx_kurta = 128.5`)
    cx_kurta = 128.5
    donor_mask = np.zeros((h, w), dtype=bool)
    inpaint_rgb = arr[:, :, :3].copy()

    # Right shoulder + chest ceiling: from collar curve (`x=130..162`) up to shoulder top (`y=22` at `x>=162`)!
    right_sh_floor = np.full(w, 999, dtype=np.int32)
    for x in range(130, 202):
        if x < 162:
            # Smooth collar curve rising from V-bottom (128, 72) up to shoulder (162, 22)
            t_col = (x - 128.5) / 33.5
            right_sh_floor[x] = int(round(72.0 - 50.0 * (t_col ** 0.85)))
        else:
            right_sh_floor[x] = 22

    # Inpaint EVERY missing pixel inside right bodice silhouette `(x=130..202, y>=right_sh_floor[x])` before closing!
    # Reconstruct right chest seamlessly using real smoothed bodice silk mirror (`no scanline box!`)
    smooth_src = ndimage.gaussian_filter(arr[:, :, :3], sigma=(3.0, 3.0, 0.0))
    chest_base = np.zeros_like(arr[:, :, :3])
    # High-frequency silk texture (`arr - smooth_src`) so inpainted chest has crisp woven texture, never flat blur!
    hi_silk = arr[:, :, :3] - smooth_src
    for y in range(20, 275):
        for x in range(130, 202):
            mx = int(round(2 * cx_kurta - x))
            if y >= right_sh_floor[x] and not raw_cloth[y, x]:
                if x < 194 or np.any(raw_cloth[y, x : min(w, 235)]):
                    main_mask[y, x] = True
                    sx_m = int(np.clip(256 - x, 92, 128))
                    sy_m = int(np.clip(y, 70, 210))
                    # Mirror real gold V-neck collarbone embroidery symmetrically if mx has gold at upper collar!
                    if y < 65 and 0 <= mx < w and raw_cloth[y, mx] and is_gold[y, mx]:
                        inpaint_rgb[y, x] = arr[y, mx, :3] * 0.94
                    else:
                        t_r = np.clip((x - 144.0) / 42.0, 0.0, 1.0)
                        shade = 1.0 - 0.12 * t_r
                        tex_x = int(np.clip(256 - x, 88, 134))
                        tex_y = int(np.clip(y, 78, 225))
                        inpaint_rgb[y, x] = np.clip(smooth_src[sy_m, sx_m] * shade + hi_silk[tex_y, tex_x] * 0.75, 0, 255)
                    donor_mask[y, x] = True

    # Ensure ZERO pinholes survive in chest/dupatta/trousers after reconstruction
    main_mask_filled_upper = ndimage.binary_fill_holes(main_mask & (yy <= 624))
    main_mask = np.where(yy <= 624, main_mask_filled_upper, main_mask)

    # Also fill any small enclosed elbow gap `(xx=38..80, yy=70..235)` that wasn't originally cloth with deep magenta shadow silk!
    for y in range(60, 235):
        for x in range(38, 82):
            if main_mask[y, x] and not raw_cloth[y, x]:
                inpaint_rgb[y, x] = arr[120 + (y % 40), 75 + (x % 22), :3] * 0.72
                donor_mask[y, x] = True

    # Feather smoothly outside donor_mask (`protected from touching V-neck & dupatta border`)
    outer_feather = ndimage.gaussian_filter(donor_mask.astype(np.float32), sigma=4.5)
    feather_w = np.where(donor_mask, 1.0, np.where((~is_gold) & (xx < 188), outer_feather, 0.0))
    arr[:, :, :3] = (
        arr[:, :, :3] * (1.0 - feather_w[..., None]) + inpaint_rgb * feather_w[..., None]
    )

    # Smooth symmetric real-silk inner back-collar lining inside U-neck behind wooden hanger bar (zero seam line!)
    base_neck_silk = np.median(arr[112:155, 84:120, :3].reshape(-1, 3), axis=0)
    rng_silk = np.random.default_rng(19)
    for x in range(84, 172):
        col_ys = np.where((raw_cloth | donor_mask)[:92, x])[0]
        if len(col_ys) > 0:
            front_y = int(col_ys[0])
            back_top = max(21, int(22 + 0.0082 * ((x - cx_kurta) ** 2)))
            for y in range(back_top, front_y):
                if not (raw_cloth[y, x] or donor_mask[y, x]):
                    grad = 0.44 + 0.24 * ((y - back_top) / max(1, front_y - back_top))
                    noise = float(rng_silk.normal(0.0, 2.0))
                    arr[y, x, :3] = np.clip(base_neck_silk * grad + noise, 0, 255)
                    main_mask[y, x] = True

    # Soften body bust highlight + add subtle continuous vertical gravity pleats
    ny_f = yy.astype(np.float32) / h
    nx_f = xx.astype(np.float32) / w
    bust_zone = np.exp(-(((ny_f - 0.16) / 0.055) ** 2 + ((nx_f - 0.37) / 0.12) ** 2))
    arr[:, :, :3] *= (1.0 - 0.16 * bust_zone)[..., None]

    folds = 1.0 + 0.050 * np.sin((nx_f - 0.36) * math.pi * 9.0) * np.clip(
        (ny_f - 0.09) / 0.16, 0.0, 1.0
    )
    arr[:, :, :3] = np.clip(arr[:, :, :3] * folds[..., None], 0, 255)

    alpha_clean = np.where(main_mask, 255.0, 0.0).astype(np.float32)
    alpha_eroded = ndimage.grey_erosion(alpha_clean, size=(3, 3))
    arr[:, :, 3] = ndimage.gaussian_filter(alpha_eroded, sigma=0.7)

    # Smooth Empty-Garment Geometric Drape Warp:
    yy_f, xx_f = yy.astype(np.float32), xx.astype(np.float32)
    src_x = xx_f.copy()
    src_y = yy_f.copy()

    # Pull crooked left elbow sleeve gently inward so cuff hangs cleanly vertical beside waist
    elbow_w = np.exp(-(((yy_f - 142.0) / 56.0) ** 2)) * np.clip((76.0 - xx_f) / 36.0, 0.0, 1.0)
    src_x -= 13.5 * elbow_w
    src_y -= 4.5 * elbow_w

    # Relax pinched left waist outward + flatten pocket hip flare smoothly into straight empty boutique hang!
    waist_w = np.exp(-(((yy_f - 220.0) / 36.0) ** 2)) * np.clip((90.0 - xx_f) / 45.0, 0.0, 1.0)
    src_x += 11.0 * waist_w

    pocket_bulge_w = np.exp(-(((yy_f - 305.0) / 72.0) ** 2)) * np.clip((68.0 - xx_f) / 45.0, 0.0, 1.0)
    src_x -= 15.0 * pocket_bulge_w

    # Pull Banarasi dupatta straight downward under gravity
    dup_w = np.clip((yy_f - 240.0) / 360.0, 0.0, 1.0) * np.clip((xx_f - 178.0) / 90.0, 0.0, 1.0)
    src_x += 18.0 * dup_w

    warped = np.zeros_like(arr)
    coords = np.stack([src_y, src_x], axis=0)
    for ch in range(4):
        warped[:, :, ch] = ndimage.map_coordinates(
            arr[:, :, ch], coords, order=1, mode="constant", cval=0.0
        )

    suit_cutout = Image.fromarray(np.clip(warped, 0, 255).astype(np.uint8), mode="RGBA")

    # Align shoulder-to-kurta-hem vertical height EXACTLY to sage_kurti
    sage_a = np.asarray(sage_kurti)[:, :, 3]
    sw, sh = sage_kurti.size
    col_l_ys = np.where(sage_a[:, int(sw * 0.34)] > 60)[0]
    sage_shoulder_y = int(col_l_ys.min())
    sage_hem_y = int(np.where(sage_a > 60)[0].max())
    sage_garment_h = sage_hem_y - sage_shoulder_y

    suit_a = np.asarray(suit_cutout)[:, :, 3]
    suit_sh_ys = np.where(suit_a[:, 90] > 60)[0]
    suit_shoulder_y = int(suit_sh_ys.min())
    kurta_ys = np.where(suit_a[:, 65] > 80)[0]
    suit_kurta_hem_y = int(kurta_ys.max())
    suit_garment_h = suit_kurta_hem_y - suit_shoulder_y

    scale = sage_garment_h / max(1.0, float(suit_garment_h))
    scaled_w = int(round(suit_cutout.width * scale))
    scaled_h = int(round(suit_cutout.height * scale))
    suit_hd = suit_cutout.resize((scaled_w, scaled_h), Image.Resampling.LANCZOS)

    # Extract identical hanger & size slightly narrower (84%) so hanger wood tucks cleanly under silk shoulders!
    hanger_pure, _ = extract_clean_matching_hanger(sage_kurti)
    hanger_scaled = hanger_pure.resize(
        (int(round(hanger_pure.width * 0.84)), int(round(hanger_pure.height * 0.92))),
        Image.Resampling.LANCZOS,
    )

    neck_cx_scaled = int(round((cx_kurta / w) * scaled_w))
    suit_sh_scaled = int(round(suit_shoulder_y * scale))
    # Align top shoulder seams closely to sage kurti (`sage_shoulder_y ~ 161`) while tucking hanger behind collar
    paste_suit_y = max(44, sage_shoulder_y - suit_sh_scaled - 4)
    out_h = max(sage_kurti.height, paste_suit_y + scaled_h + 6)
    pad_left = 12
    out_w = scaled_w + pad_left * 2
    out = Image.new("RGBA", (out_w, out_h), (0, 0, 0, 0))

    hanger_x = (pad_left + neck_cx_scaled) - hanger_scaled.width // 2
    out.paste(hanger_scaled, (hanger_x, 0), hanger_scaled)
    out.paste(suit_hd, (pad_left, paste_suit_y), suit_hd)
    hanger_top = hanger_scaled.crop(
        (0, 0, hanger_scaled.width, int(hanger_scaled.height * 0.56))
    )
    out.paste(hanger_top, (hanger_x, 0), hanger_top)

    final_img = crop_to_alpha(out, pad=4)
    final_img.save(IMAGES_DIR / "garment-magenta-suit.png", optimize=True)
    print(
        f"Saved refined hanging pink suit: {final_img.size} (scale={scale:.3f}, "
        f"sage_sh={sage_shoulder_y}, sage_hem={sage_hem_y})"
    )


def main() -> None:
    sage = build_simple_sage_cotton_kurti()
    build_relaxed_hanging_pink_suit(sage)


if __name__ == "__main__":
    main()
