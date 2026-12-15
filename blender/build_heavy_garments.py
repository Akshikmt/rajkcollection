"""
Builds a spotless empty dark walnut interior + brass rail (`wardrobe-interior-bg.png`)
and 3 clean, isolated, heavy-work RGBA couture garments:
- `garment-rose-saree.png`
- `garment-sage-kurti.png`
- `garment-ivory-suit.png`
"""

from __future__ import annotations

from collections import deque
import pathlib
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "public" / "images"

OPEN_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\wardrobe_open_clothes_1796132750253.jpg"
)
ROSE_SAREE_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\heavy_rose_saree_1796193834443.jpg"
)
SAGE_KURTI_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\heavy_sage_kurti_fixed_1796193879782.jpg"
)


def flood_key_dark_bg(
    img: Image.Image,
    lum_thresh: float = 50.0,
    sat_thresh: float = 30.0,
    clear_hanger_hole: bool = True,
) -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.asarray(rgba, dtype=np.float32)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3]
    lum = rgb.mean(axis=2)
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

    # Also clear the enclosed dark walnut triangle inside the wooden hanger arch (top 18%)
    if clear_hanger_hole:
        top_cut = int(h * 0.18)
        cx_min, cx_max = int(w * 0.34), int(w * 0.66)
        inner_hole = (dist[:top_cut, cx_min:cx_max] < 36.0) & (sat[:top_cut, cx_min:cx_max] < 24.0)
        visited[:top_cut, cx_min:cx_max] |= inner_hole

    alpha = np.where(visited, 0.0, 255.0).astype(np.float32)
    alpha_img = Image.fromarray(alpha.astype(np.uint8), mode="L")
    eroded = alpha_img.filter(ImageFilter.MinFilter(3))
    feathered = eroded.filter(ImageFilter.GaussianBlur(radius=0.85))
    rgba.putalpha(feathered)
    return rgba


def crop_to_alpha(img: Image.Image, pad: int = 6) -> Image.Image:
    arr = np.asarray(img)
    ys, xs = np.where(arr[:, :, 3] > 16)
    if len(xs) == 0:
        return img
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(img.width, int(xs.max()) + pad + 1)
    y1 = min(img.height, int(ys.max()) + pad + 1)
    return img.crop((x0, y0, x1, y1))


def build_empty_interior() -> None:
    """
    Create a warm, realistic 614x829 walnut wooden almirah interior with visible
    vertical wood-grain panels, soft upper-left afternoon sunlight, warm bottom shelf,
    and a crisp antique-brass hanging rail.
    """
    o_img = Image.open(OPEN_SRC).convert("RGBA")
    interior = o_img.crop((164, 205, 738, 1026)).resize((614, 829), Image.Resampling.LANCZOS)
    arr = np.asarray(interior, dtype=np.float32).copy()
    h, w, _ = arr.shape  # 829 x 614

    # Use authentic warm walnut wood grain directly from the closed wardrobe door panel
    door_wood = np.asarray(Image.open(IMAGES_DIR / "wardrobe-door-left.png").convert("RGB"), dtype=np.float32)
    # Center plank of left door (x=68..236, y=240..780) has rich, vertical natural walnut grain
    plank_patch = door_wood[240:780, 68:236, :]  # 540 x 168
    # Tile seamlessly into 3 almirah back panels (width=600, height=740)
    panel_w = 200
    single_panel = np.asarray(
        Image.fromarray(plank_patch.astype(np.uint8)).resize((panel_w, 720), Image.Resampling.LANCZOS),
        dtype=np.float32,
    )
    # Add subtle bevelled vertical tongue-and-groove shadow along panel seams
    single_panel[:, :3, :] *= 0.62
    single_panel[:, -2:, :] *= 1.12
    back_wall = np.concatenate([single_panel, single_panel[:, ::-1, :], single_panel], axis=1)  # 600px wide

    # Resize to full interior cavity (width=596, height=725) and apply upper-left afternoon sunlight
    back_wall_fit = np.asarray(
        Image.fromarray(np.clip(back_wall, 0, 255).astype(np.uint8)).resize((596, 725), Image.Resampling.LANCZOS),
        dtype=np.float32,
    )
    yy_w, xx_w = np.mgrid[0:725, 0:596].astype(np.float32)
    nx = xx_w / 596.0
    ny = yy_w / 725.0
    # Warm upper-left sunbeam wash + soft recessed interior depth shadow at top/sides
    sunlight = 0.88 + 0.34 * np.exp(-((nx - 0.16) ** 2 * 1.9 + (ny - 0.18) ** 2 * 2.2))
    depth_lr = np.clip(np.minimum(xx_w / 26.0, (595.0 - xx_w) / 26.0), 0.58, 1.0)
    depth_top = np.clip(yy_w / 44.0, 0.52, 1.0)
    depth_bot = np.clip((724.0 - yy_w) / 48.0, 0.70, 1.0)
    lit_wall = back_wall_fit * (sunlight * depth_lr * depth_top * depth_bot)[..., None]

    arr[18:743, 9:605, :3] = lit_wall

    # Warm walnut bottom shelf (y=735..829) smoothly lit & blended with back wall
    shelf_src = door_wood[760:815, 45:265, :]  # horizontal grain strip from lower rail
    shelf_fit = np.asarray(
        Image.fromarray(shelf_src.astype(np.uint8)).resize((600, 94), Image.Resampling.LANCZOS),
        dtype=np.float32,
    )
    yy_s, xx_s = np.mgrid[0:94, 0:600].astype(np.float32)
    # Bright horizontal lip catchlight near front edge, softly shaded toward back corner
    shelf_light = 0.68 + 0.36 * (yy_s / 94.0) - 0.14 * (xx_s / 600.0)
    arr[735:829, 7:607, :3] = shelf_fit * shelf_light[..., None]

    # Crisp antique-brass hanging rail (y=42..56) spanning across the top with specular highlight
    rail_y0, rail_y1 = 42, 56
    rail_h = rail_y1 - rail_y0
    ry = np.linspace(-1.0, 1.0, rail_h, dtype=np.float32)[:, None]
    rx = np.linspace(0.0, 1.0, 588, dtype=np.float32)[None, :]
    # Cylindrical metallic shading (bright gold highlight near top, warm antique bronze below)
    cyl = np.exp(-((ry + 0.25) ** 2) * 3.8)
    brass_r = (135.0 + 108.0 * cyl) * (1.04 - 0.18 * rx)
    brass_g = (98.0 + 94.0 * cyl) * (1.04 - 0.18 * rx)
    brass_b = (42.0 + 54.0 * cyl) * (1.04 - 0.18 * rx)
    arr[rail_y0:rail_y1, 13:601, :3] = np.stack([brass_r, brass_g, brass_b], axis=-1)
    # Soft drop shadow right underneath the brass rail
    for dy in range(1, 7):
        arr[rail_y1 + dy - 1, 13:601, :3] *= 0.65 + 0.05 * dy

    # Subtle outer frame inner-edge vignette
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge_l = np.clip(xx / 14.0, 0.55, 1.0)
    edge_r = np.clip((w - 1 - xx) / 14.0, 0.55, 1.0)
    edge_t = np.clip(yy / 18.0, 0.58, 1.0)
    arr[:, :, :3] *= (edge_l * edge_r * edge_t)[..., None]

    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA").save(
        IMAGES_DIR / "wardrobe-interior-bg.png", optimize=True
    )
    print("Saved warm walnut almirah interior wardrobe-interior-bg.png")


def build_rose_saree() -> None:
    img = Image.open(ROSE_SAREE_SRC).convert("RGBA")
    # Crop cleanly below the circular brass wall button (starts at y=58)
    img_clean = img.crop((120, 58, img.width - 120, img.height - 15))
    keyed = flood_key_dark_bg(img_clean, lum_thresh=44.0, sat_thresh=30.0)
    cropped = crop_to_alpha(keyed, pad=4)
    cropped.save(IMAGES_DIR / "garment-rose-saree.png", optimize=True)
    print("Saved garment-rose-saree.png:", cropped.size)


def build_sage_kurti() -> None:
    img = Image.open(SAGE_KURTI_SRC).convert("RGBA")
    img_clean = img.crop((90, 50, img.width - 90, img.height - 15))
    keyed = flood_key_dark_bg(img_clean, lum_thresh=44.0, sat_thresh=30.0)
    cropped = crop_to_alpha(keyed, pad=4)
    cropped.save(IMAGES_DIR / "garment-sage-kurti.png", optimize=True)
    print("Saved garment-sage-kurti.png:", cropped.size)


def build_ivory_suit() -> None:
    """
    Build a high-resolution, fully symmetrical heavy-work ivory-cream embroidered suit
    with matching ivory trousers and a flowing sheer gold-bordered dupatta:
    - Uses our crisp heavy-work embroidered kurti silhouette + hanger from `heavy_sage_kurti`
      transformed into luminous warm ivory-cream silk with champagne-gold chikan/zari embroidery
    - Composites the real photographed sheer gold-bordered dupatta + tasseled tail draped
      gracefully down the right shoulder from `wardrobe_open_clothes`!
    """
    # 1. Base embroidered kurti in warm ivory-cream & antique-gold chikan palette
    sage = Image.open(IMAGES_DIR / "garment-sage-kurti.png").convert("RGBA")
    sa = np.asarray(sage, dtype=np.float32).copy()
    rgb = sa[:, :, :3]
    alpha = sa[:, :, 3]

    # Identify wooden hanger + brass hook (top 17% & dark brown/gold) vs sage-green silk body
    h, w, _ = sa.shape
    yy, xx = np.mgrid[0:h, 0:w]
    # Keep only the actual wooden hanger & brass hook pixels untouched (center top arch)
    in_hanger = (yy < int(h * 0.145)) & (xx > int(w * 0.30)) & (xx < int(w * 0.70)) & (
        (rgb[:, :, 0] > rgb[:, :, 1] + 5) | (rgb.mean(axis=2) < 95)
    )

    # Transform sage silk + coral floral embroidery into warm ivory chikankari + antique gold zari
    lum = (0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2])
    # Gold zari areas have warm R > G > B; coral flowers have strong R - G
    is_gold = (rgb[:, :, 0] > rgb[:, :, 2] + 22) & (rgb[:, :, 1] > rgb[:, :, 2] + 10)
    ivory_r = np.clip(lum * 1.18 + 42, 0, 250)
    ivory_g = np.clip(lum * 1.13 + 36, 0, 244)
    ivory_b = np.clip(lum * 1.00 + 22, 0, 226)

    new_rgb = np.stack([ivory_r, ivory_g, ivory_b], axis=-1)
    # Preserve golden zari warmth on borders/placket/embroidery
    gold_blend = np.clip((rgb[:, :, 0] - rgb[:, :, 2]) / 65.0, 0.0, 0.72) * (~in_hanger)
    gold_rgb = np.stack(
        [
            np.clip(lum * 1.25 + 32, 0, 245),
            np.clip(lum * 1.08 + 18, 0, 215),
            np.clip(lum * 0.72 + 4, 0, 155),
        ],
        axis=-1,
    )
    blended = new_rgb * (1.0 - gold_blend[..., None]) + gold_rgb * gold_blend[..., None]
    # Keep wooden hanger and brass hook untouched
    final_rgb = np.where(in_hanger[..., None], rgb, blended)
    sa[:, :, :3] = np.clip(final_rgb, 0, 255)
    ivory_kurti = Image.fromarray(sa.astype(np.uint8), mode="RGBA")

    # 2. Extract ONLY the pure ivory-gold dupatta strip (x=626..692, y=322..944)
    o_img = Image.open(OPEN_SRC).convert("RGBA")
    dup_crop = o_img.crop((626, 322, 692, 944)).copy()
    da = np.asarray(dup_crop, dtype=np.float32).copy()
    dh, dw, _ = da.shape
    dlum = da[:, :, :3].mean(axis=2)
    alpha_d = np.where(dlum < 105.0, 0.0, 228.0).astype(np.float32)
    edge_x = np.minimum(
        np.clip(np.arange(dw, dtype=np.float32) / 14.0, 0.0, 1.0),
        np.clip((dw - 1 - np.arange(dw, dtype=np.float32)) / 12.0, 0.0, 1.0),
    )
    top_y = np.clip(np.arange(dh, dtype=np.float32) / 36.0, 0.0, 1.0)
    bot_y = np.clip((dh - 1 - np.arange(dh, dtype=np.float32)) / 10.0, 0.0, 1.0)
    alpha_d = alpha_d * edge_x[None, :] * top_y[:, None] * bot_y[:, None]
    da[:, :, 3] = np.clip(alpha_d, 0, 255)
    dup_clean = Image.fromarray(da.astype(np.uint8), mode="RGBA")

    # 3. Compose full-length heavy ivory suit + matching trousers + flowing dupatta
    canvas_h = int(h * 1.16)
    canvas = Image.new("RGBA", (w, canvas_h), (0, 0, 0, 0))
    trouser_patch = ivory_kurti.crop((int(w * 0.25), int(h * 0.74), int(w * 0.75), int(h * 0.96)))
    trouser_patch = trouser_patch.resize((int(w * 0.44), int(h * 0.24)), Image.Resampling.LANCZOS)
    canvas.paste(trouser_patch, (int(w * 0.28), int(h * 0.88)), trouser_patch)

    canvas.paste(ivory_kurti, (0, 0), ivory_kurti)

    dup_target_h = int(canvas_h * 0.85)
    dup_target_w = int(dup_clean.width * (dup_target_h / dup_clean.height))
    dup_resized = dup_clean.resize((dup_target_w, dup_target_h), Image.Resampling.LANCZOS)
    canvas.paste(dup_resized, (int(w * 0.53), int(h * 0.14)), dup_resized)

    cropped = crop_to_alpha(canvas, pad=4)
    cropped.save(IMAGES_DIR / "garment-ivory-suit.png", optimize=True)
    print("Saved garment-ivory-suit.png:", cropped.size)


def main() -> None:
    build_empty_interior()
    build_rose_saree()
    build_sage_kurti()
    build_ivory_suit()


if __name__ == "__main__":
    main()
