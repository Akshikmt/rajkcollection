"""
Renders the sunlit Ajmer plaster-wall Clothing Rail hero image
(`public/images/clothing-rail-hero.jpg`) and 3 close-up editorial wardrobe
detail crops (`wardrobe-sarees.jpg`, `wardrobe-kurtis.jpg`, `wardrobe-festive.jpg`)
using our sculpted .glb garment meshes + warm window light shadows.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "public" / "models"
TEXTURES_DIR = ROOT / "public" / "textures"
IMAGES_DIR = ROOT / "public" / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)


def load_glb_primitives(glb_path: Path) -> List[Dict]:
    with open(glb_path, "rb") as f:
        magic, _ver, _length = struct.unpack("<III", f.read(12))
        assert magic == 0x46546C67
        json_len, _ = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(json_len).decode("utf-8"))
        bin_len, _ = struct.unpack("<II", f.read(8))
        bin_data = f.read(bin_len)

    def read_acc(idx: int) -> np.ndarray:
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        dtype = np.float32 if acc["componentType"] == 5126 else np.uint32
        comps = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        arr = np.frombuffer(bin_data, dtype=dtype, count=count * comps, offset=offset)
        return arr.reshape(count, comps) if comps > 1 else arr

    out = []
    for mesh in gltf["meshes"]:
        for prim in mesh["primitives"]:
            attrs = prim["attributes"]
            out.append(
                {
                    "pos": read_acc(attrs["POSITION"]).copy(),
                    "nrm": read_acc(attrs["NORMAL"]).copy(),
                    "uv": read_acc(attrs["TEXCOORD_0"]).copy(),
                    "idx": read_acc(prim["indices"]).reshape(-1, 3),
                    "mat_idx": prim.get("material", 0),
                }
            )
    return out


def render_clothing_rail_hero() -> None:
    W, H = 1200, 1020
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = xx / W
    ny = yy / H

    # Sunlit warm sand-plaster backdrop with soft diagonal window shadow bars
    plaster_noise = (
        np.sin(nx * 46.0 + np.sin(ny * 24.0)) * 3.5
        + np.cos(ny * 62.0 - nx * 18.0) * 2.5
    )
    base_wall = np.array([216, 198, 174], dtype=np.float32)
    wall = np.broadcast_to(base_wall, (H, W, 3)).copy() + plaster_noise[..., None]

    # Diagonal golden sunlight shafts across upper plaster wall
    sun_diag = (nx * 0.72 + ny * 0.55)
    window_bars = np.clip(np.sin(sun_diag * 26.0) * 0.5 + 0.5, 0.0, 1.0)
    sun_mask = np.exp(-((nx - 0.55) ** 2 * 2.2 + (ny - 0.35) ** 2 * 2.8))
    wall += (window_bars * sun_mask)[..., None] * np.array([34.0, 29.0, 22.0], dtype=np.float32)
    wall = np.clip(wall, 0, 255)

    zbuf = np.full((H, W), 1e9, dtype=np.float32)

    zari_mask = np.asarray(Image.open(TEXTURES_DIR / "zari-mask.png").convert("L"), dtype=np.float32) / 255.0
    emb_mask = np.asarray(Image.open(TEXTURES_DIR / "embroidery-mask.png").convert("L"), dtype=np.float32) / 255.0
    mh, mw = zari_mask.shape

    L1 = np.array([0.55, 0.65, 0.52], dtype=np.float32)
    L1 /= np.linalg.norm(L1)
    L2 = np.array([-0.55, 0.35, 0.75], dtype=np.float32)
    L2 /= np.linalg.norm(L2)
    V = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    H1 = (L1 + V) / np.linalg.norm(L1 + V)

    focal = 1.45 * W
    cx_p, cy_p = W * 0.5, H * 0.16
    cam_dist = 1.62

    # 3 signature garments matching user's shared screenshot:
    # 1. Sage-Olive Embroidered Kurti (left)
    # 2. Ivory & Gold Banarasi Saree (center)
    # 3. Dusty-Rose Silk Saree (right)
    garments = [
        {
            "glb": "embroidered-kurti.glb",
            "offset": np.array([-0.33, -0.02, 0.06], dtype=np.float32),
            "yaw": 10.0,
            "body": (106, 114, 78),
            "accent": (214, 172, 132),
            "sheen": (235, 226, 196),
            "mask": emb_mask,
        },
        {
            "glb": "silk-saree.glb",
            "offset": np.array([0.03, -0.03, -0.02], dtype=np.float32),
            "yaw": -12.0,
            "body": (236, 224, 198),
            "accent": (198, 162, 92),
            "sheen": (255, 246, 220),
            "mask": zari_mask,
        },
        {
            "glb": "designer-saree.glb",
            "offset": np.array([0.36, -0.03, -0.05], dtype=np.float32),
            "yaw": -16.0,
            "body": (158, 102, 98),
            "accent": (206, 166, 110),
            "sheen": (238, 198, 188),
            "mask": zari_mask,
        },
    ]

    # Draw warm brass hanging rail near top
    pil_wall = Image.fromarray(wall.astype(np.uint8), mode="RGB")
    rail_y = int(cy_p - 0.11 / cam_dist * focal)
    draw_bg = ImageDraw.Draw(pil_wall)
    draw_bg.rectangle([0, max(0, rail_y - 9), W, rail_y + 9], fill=(142, 112, 68))
    draw_bg.line([0, rail_y - 4, W, rail_y - 4], fill=(198, 168, 114), width=3)

    # Draw wooden hangers behind collars
    for g in garments:
        hx = int(cx_p + g["offset"][0] / (cam_dist - g["offset"][2]) * focal)
        hy = int(cy_p - g["offset"][1] / (cam_dist - g["offset"][2]) * focal)
        draw_bg.arc([hx - 14, rail_y - 6, hx + 14, hy - 14], start=155, end=25, fill=(166, 128, 72), width=6)
        draw_bg.line([hx, rail_y + 8, hx, hy - 10], fill=(154, 118, 66), width=5)
        draw_bg.arc([hx - 165, hy - 16, hx + 165, hy + 44], start=192, end=348, fill=(108, 62, 34), width=16)
        draw_bg.arc([hx - 165, hy - 16, hx + 165, hy + 44], start=200, end=335, fill=(138, 84, 48), width=5)

    img = np.asarray(pil_wall, dtype=np.float32).copy()

    for g in garments:
        ang = math.radians(g["yaw"])
        ca, sa = math.cos(ang), math.sin(ang)
        rot = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]], dtype=np.float32)
        prims = load_glb_primitives(MODELS_DIR / g["glb"])
        mask_arr = g["mask"]

        for prim in prims:
            pos = prim["pos"] @ rot.T + g["offset"]
            nrm = prim["nrm"] @ rot.T
            uv = prim["uv"]
            tris = prim["idx"]
            is_accent = prim["mat_idx"] > 0

            cam_z = cam_dist - pos[:, 2]
            px = cx_p + (pos[:, 0] / cam_z) * focal
            py = cy_p - (pos[:, 1] / cam_z) * focal

            for tri in tris:
                i0, i1, i2 = tri
                x0, y0, z0 = px[i0], py[i0], cam_z[i0]
                x1, y1, z1 = px[i1], py[i1], cam_z[i1]
                x2, y2, z2 = px[i2], py[i2], cam_z[i2]

                area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
                if abs(area) < 0.05:
                    continue

                min_x = max(0, int(math.floor(min(x0, x1, x2))))
                max_x = min(W - 1, int(math.ceil(max(x0, x1, x2))))
                min_y = max(0, int(math.floor(min(y0, y1, y2))))
                max_y = min(H - 1, int(math.ceil(max(y0, y1, y2))))
                if min_x > max_x or min_y > max_y:
                    continue

                gx = np.arange(min_x, max_x + 1, dtype=np.float32)[None, :] + 0.5
                gy = np.arange(min_y, max_y + 1, dtype=np.float32)[:, None] + 0.5
                w0 = ((x1 - gx) * (y2 - gy) - (x2 - gx) * (y1 - gy)) / area
                w1 = ((x2 - gx) * (y0 - gy) - (x0 - gx) * (y2 - gy)) / area
                w2 = 1.0 - w0 - w1

                inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
                if not np.any(inside):
                    continue

                z_interp = w0 * z0 + w1 * z1 + w2 * z2
                sub_z = zbuf[min_y : max_y + 1, min_x : max_x + 1]
                vis = inside & (z_interp < sub_z)
                if not np.any(vis):
                    continue
                sub_z[vis] = z_interp[vis]

                n_vec = w0[..., None] * nrm[i0] + w1[..., None] * nrm[i1] + w2[..., None] * nrm[i2]
                n_unit = n_vec / (np.linalg.norm(n_vec, axis=-1, keepdims=True) + 1e-8)
                n_unit = n_unit * np.where(n_unit[..., 2:3] < 0, -1.0, 1.0)

                u_i = np.clip(w0 * uv[i0, 0] + w1 * uv[i1, 0] + w2 * uv[i2, 0], 0.0, 0.999)
                v_i = np.clip(w0 * uv[i0, 1] + w1 * uv[i1, 1] + w2 * uv[i2, 1], 0.0, 0.999)
                zari_w = mask_arr[(v_i * (mh - 1)).astype(np.int32), (u_i * (mw - 1)).astype(np.int32)]
                if is_accent:
                    zari_w = np.clip(0.55 + 0.45 * zari_w, 0.0, 1.0)

                base_col = (
                    np.array(g["body"], dtype=np.float32) * (1.0 - zari_w[..., None])
                    + np.array(g["accent"], dtype=np.float32) * zari_w[..., None]
                )

                ndotl1 = np.clip(np.sum(n_unit * L1, axis=-1), 0.0, 1.0)
                ndotl2 = np.clip(np.sum(n_unit * L2, axis=-1), 0.0, 1.0)
                ndoth = np.clip(np.sum(n_unit * H1, axis=-1), 0.0, 1.0)
                fresnel = np.power(1.0 - np.clip(n_unit[..., 2], 0.0, 1.0), 2.3)
                spec = np.power(ndoth, 16.0) * (0.2 + 0.55 * zari_w)

                lit = (
                    base_col * (0.46 + 0.60 * ndotl1 + 0.22 * ndotl2)[..., None]
                    + np.array(g["sheen"], dtype=np.float32) * (fresnel * 0.36)[..., None]
                    + np.array([255.0, 238, 198], dtype=np.float32) * spec[..., None]
                )
                sub_img = img[min_y : max_y + 1, min_x : max_x + 1]
                sub_img[vis] = np.clip(lit[vis], 0, 255)

    out_img = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), mode="RGB")
    out_img.save(IMAGES_DIR / "clothing-rail-hero.jpg", quality=94, optimize=True)

    # Save 3 editorial close-up crops for "Explore the collection" cards
    out_img.crop((390, 250, 810, 620)).resize((800, 600), Image.Resampling.LANCZOS).save(
        IMAGES_DIR / "wardrobe-sarees.jpg", quality=92
    )
    out_img.crop((140, 220, 560, 590)).resize((800, 600), Image.Resampling.LANCZOS).save(
        IMAGES_DIR / "wardrobe-kurtis.jpg", quality=92
    )
    out_img.crop((710, 250, 1130, 620)).resize((800, 600), Image.Resampling.LANCZOS).save(
        IMAGES_DIR / "wardrobe-festive.jpg", quality=92
    )
    print("Generated clothing-rail-hero.jpg and 3 wardrobe showcase images.")


if __name__ == "__main__":
    render_clothing_rail_hero()
