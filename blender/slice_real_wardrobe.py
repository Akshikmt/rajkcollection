"""
Slices the two photorealistic studio wardrobe images into seamlessly aligned
transparent-background layers for the 3D GSAP door-opening hero animation.
"""

from __future__ import annotations

import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMAGES_DIR = ROOT / "public" / "images"

CLOSED_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\wardrobe_closed_front_1796132723203.jpg"
)
OPEN_SRC = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\wardrobe_open_clothes_1796132750253.jpg"
)


def main() -> None:
    c_img = Image.open(CLOSED_SRC).convert("RGBA")
    o_img = Image.open(OPEN_SRC).convert("RGBA")

    # Door opening coordinates in 896x1200 closed image
    DOOR_X0, DOOR_Y0, DOOR_X1, DOOR_Y1 = 144, 199, 758, 1028
    SEAM_X = 451

    # 1. Slice Left and Right Photographic Walnut Doors
    left_door = c_img.crop((DOOR_X0, DOOR_Y0, SEAM_X, DOOR_Y1))
    right_door = c_img.crop((SEAM_X, DOOR_Y0, DOOR_X1, DOOR_Y1))
    left_door.save(IMAGES_DIR / "wardrobe-door-left.png", optimize=True)
    right_door.save(IMAGES_DIR / "wardrobe-door-right.png", optimize=True)

    # 2. Slice & size Real Open Interior + Garments to match exact 614x829 opening
    open_crop = o_img.crop((164, 205, 738, 1026)).resize(
        (DOOR_X1 - DOOR_X0, DOOR_Y1 - DOOR_Y0), Image.Resampling.LANCZOS
    )
    int_arr = np.asarray(open_crop, dtype=np.float32)
    ih, iw, _ = int_arr.shape
    yy, xx = np.mgrid[0:ih, 0:iw].astype(np.float32)
    edge_left = np.clip(xx / 18.0, 0.45, 1.0)
    edge_right = np.clip((iw - 1 - xx) / 18.0, 0.45, 1.0)
    edge_top = np.clip(yy / 22.0, 0.55, 1.0)
    int_arr[:, :, :3] *= (edge_left * edge_right * edge_top)[..., None]
    interior_clean = Image.fromarray(np.clip(int_arr, 0, 255).astype(np.uint8), mode="RGBA")
    interior_clean.save(IMAGES_DIR / "wardrobe-interior.png", optimize=True)

    # 3. Extract Real Feathered Ivory Dupatta Loose Tail & Tassel for 2.8-3.6s Sway
    # In 614x829 interior space, ivory dupatta tail & gold border sits in x=422..538, y=420..748
    tip_x0, tip_y0, tip_x1, tip_y1 = 422, 420, 538, 748
    tip_crop = interior_clean.crop((tip_x0, tip_y0, tip_x1, tip_y1)).copy()
    th, tw = tip_crop.height, tip_crop.width
    mask = Image.new("L", (tw, th), 0)
    draw_m = ImageDraw.Draw(mask)
    draw_m.polygon([(12, 8), (tw - 10, 8), (tw - 6, th - 8), (6, th - 8)], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=6))
    m_arr = np.asarray(mask, dtype=np.float32)
    top_fade = np.clip(np.arange(th, dtype=np.float32)[:, None] / 46.0, 0.0, 1.0)
    tip_crop.putalpha(Image.fromarray((m_arr * top_fade).astype(np.uint8), mode="L"))
    tip_crop.save(IMAGES_DIR / "wardrobe-dupatta-tip.png", optimize=True)

    # 4. Build Freestanding Walnut Cabinet Frame (tightly keyed per structural zone)
    CROP_X0, CROP_Y0, CROP_X1, CROP_Y1 = 92, 144, 804, 1122
    fa = np.asarray(c_img, dtype=np.float32).copy()
    rgb = fa[:, :, :3]
    lum = rgb.mean(axis=2)

    yy_f, xx_f = np.mgrid[0:1200, 0:896]
    # Exact structural silhouette zones of the cabinet in closed image
    in_cornice = (yy_f >= 147) & (yy_f <= 198) & (xx_f >= 97) & (xx_f <= 799)
    in_body = (yy_f > 198) & (yy_f <= 1030) & (xx_f >= 130) & (xx_f <= 772)
    in_plinth = (yy_f > 1030) & (yy_f <= 1064) & (xx_f >= 117) & (xx_f <= 785)
    in_left_foot = (yy_f > 1064) & (yy_f <= 1117) & (xx_f >= 132) & (xx_f <= 185)
    in_right_foot = (yy_f > 1064) & (yy_f <= 1117) & (xx_f >= 714) & (xx_f <= 768)

    in_wood_zone = in_cornice | in_body | in_plinth | in_left_foot | in_right_foot
    # Tapered feet sit cleanly darker than cast floor shadow (lum < 118)
    is_foot_pixel = (in_left_foot | in_right_foot) & (lum < 118)
    is_cabinet_wood = (in_cornice | in_body | in_plinth) & (lum < 172)
    is_wood = is_cabinet_wood | is_foot_pixel

    alpha = np.where(is_wood, 255.0, 0.0).astype(np.float32)
    # Keep inner door opening 100% transparent
    alpha[DOOR_Y0:DOOR_Y1, DOOR_X0:DOOR_X1] = 0.0

    alpha_img = Image.fromarray(alpha.astype(np.uint8), mode="L").filter(
        ImageFilter.GaussianBlur(radius=0.6)
    )
    a_arr = np.asarray(alpha_img, dtype=np.uint8).copy()
    a_arr[DOOR_Y0:DOOR_Y1, DOOR_X0:DOOR_X1] = 0
    fa[:, :, 3] = a_arr

    frame_cropped = Image.fromarray(fa.astype(np.uint8), mode="RGBA").crop(
        (CROP_X0, CROP_Y0, CROP_X1, CROP_Y1)
    )
    frame_cropped.save(IMAGES_DIR / "wardrobe-frame.png", optimize=True)
    print(
        "Sliced clean real wardrobe PNGs:",
        f"frame={frame_cropped.size}",
        f"opening_in_frame=({DOOR_X0-CROP_X0},{DOOR_Y0-CROP_Y0})-({DOOR_X1-CROP_X0},{DOOR_Y1-CROP_Y0})",
    )


if __name__ == "__main__":
    main()
