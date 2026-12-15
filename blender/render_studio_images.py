"""
Studio Product Photography Renderer for Raj K Collection
Renders 900x1200 (2x supersampled) warm champagne studio portraits from our
sculpted .glb garments + PBR silk, zari, and embroidery maps for the
storefront product cards where external image-gen quota was reached.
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
        json_len, _json_type = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(json_len).decode("utf-8"))
        bin_len, _bin_type = struct.unpack("<II", f.read(8))
        bin_data = f.read(bin_len)

    def read_acc(idx: int) -> np.ndarray:
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        count = acc["count"]
        ctype = acc["componentType"]
        dtype = np.float32 if ctype == 5126 else np.uint32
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


def render_studio_portrait(
    glb_name: str,
    out_name: str,
    body_rgb: Tuple[float, float, float],
    accent_rgb: Tuple[float, float, float],
    sheen_rgb: Tuple[float, float, float],
    mask_tex_name: str,
    yaw_deg: float = -16.0,
    cam_y: float = -0.68,
    cam_dist: float = 2.15,
) -> None:
    W, H = 900, 1200  # Direct crisp studio resolution with vectorized rasterizer
    # Warm champagne studio alcove background
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = (xx / W - 0.5) * 2.0
    ny = (yy / H - 0.45) * 2.0
    rad = np.sqrt(nx * nx + ny * ny)

    # Soft arched niche glow
    arch_glow = np.exp(-(rad ** 2) * 1.45)
    bg_top = np.array([247, 239, 226], dtype=np.float32)
    bg_edge = np.array([228, 212, 189], dtype=np.float32)
    bg = bg_edge * (1.0 - arch_glow[..., None]) + bg_top * arch_glow[..., None]
    # Subtle warm spotlight halo
    spot = np.exp(-((nx - 0.08) ** 2 * 3.5 + (ny + 0.15) ** 2 * 2.2)) * 18.0
    img = np.clip(bg + spot[..., None], 0, 255).astype(np.float32)
    zbuf = np.full((H, W), 1e9, dtype=np.float32)

    # Load zari/embroidery mask
    mask_arr = (
        np.asarray(Image.open(TEXTURES_DIR / mask_tex_name).convert("L"), dtype=np.float32) / 255.0
    )
    mh, mw = mask_arr.shape

    # Rotation matrix
    ang = math.radians(yaw_deg)
    ca, sa = math.cos(ang), math.sin(ang)
    rot_y = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]], dtype=np.float32)
    tilt = math.radians(5.0)
    ct, st = math.cos(tilt), math.sin(tilt)
    rot_x = np.array([[1, 0, 0], [0, ct, -st], [0, st, ct]], dtype=np.float32)
    rot = rot_x @ rot_y

    # Lighting directions
    L1 = np.array([0.48, 0.68, 0.56], dtype=np.float32)
    L1 /= np.linalg.norm(L1)
    L2 = np.array([-0.65, 0.35, 0.65], dtype=np.float32)
    L2 /= np.linalg.norm(L2)
    V = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    H1 = (L1 + V) / np.linalg.norm(L1 + V)

    focal = 1.65 * W
    cx_p, cy_p = W * 0.5, H * 0.46

    prims = load_glb_primitives(MODELS_DIR / glb_name)
    for prim in prims:
        pos = (prim["pos"] @ rot.T)
        nrm = (prim["nrm"] @ rot.T)
        uv = prim["uv"]
        tris = prim["idx"]
        is_accent_prim = prim["mat_idx"] > 0

        # Project to screen
        cam_z = cam_dist - pos[:, 2]
        px = cx_p + (pos[:, 0] / cam_z) * focal
        py = cy_p - ((pos[:, 1] - cam_y) / cam_z) * focal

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

            # Interpolate normal and UV
            n_vec = (
                w0[..., None] * nrm[i0]
                + w1[..., None] * nrm[i1]
                + w2[..., None] * nrm[i2]
            )
            n_len = np.linalg.norm(n_vec, axis=-1, keepdims=True) + 1e-8
            n_unit = n_vec / n_len
            # Flip normal toward camera for double-sided cloth
            flip = np.where(n_unit[..., 2:3] < 0, -1.0, 1.0)
            n_unit = n_unit * flip

            u_interp = np.clip(w0 * uv[i0, 0] + w1 * uv[i1, 0] + w2 * uv[i2, 0], 0.0, 0.999)
            v_interp = np.clip(w0 * uv[i0, 1] + w1 * uv[i1, 1] + w2 * uv[i2, 1], 0.0, 0.999)
            ti = (v_interp * (mh - 1)).astype(np.int32)
            tj = (u_interp * (mw - 1)).astype(np.int32)
            zari_w = mask_arr[ti, tj]
            if is_accent_prim:
                zari_w = np.clip(0.55 + 0.45 * zari_w, 0.0, 1.0)

            base_col = (
                np.array(body_rgb, dtype=np.float32) * (1.0 - zari_w[..., None])
                + np.array(accent_rgb, dtype=np.float32) * zari_w[..., None]
            )

            ndotl1 = np.clip(np.sum(n_unit * L1, axis=-1), 0.0, 1.0)
            ndotl2 = np.clip(np.sum(n_unit * L2, axis=-1), 0.0, 1.0)
            ndoth = np.clip(np.sum(n_unit * H1, axis=-1), 0.0, 1.0)
            fresnel = np.power(1.0 - np.clip(n_unit[..., 2], 0.0, 1.0), 2.4)

            spec = np.power(ndoth, 18.0) * (0.25 + 0.55 * zari_w)
            lit = (
                base_col * (0.44 + 0.62 * ndotl1 + 0.24 * ndotl2)[..., None]
                + np.array(sheen_rgb, dtype=np.float32) * (fresnel * 0.42)[..., None]
                + np.array([255.0, 236, 188], dtype=np.float32) * spec[..., None]
            )

            sub_img = img[min_y : max_y + 1, min_x : max_x + 1]
            sub_img[vis] = np.clip(lit[vis], 0, 255)

    # Composite subtle wooden hanger top + soft drop shadow behind garment
    sil = (zbuf < 1e8).astype(np.float32)
    sil_img = Image.fromarray((sil * 255).astype(np.uint8), mode="L").filter(
        ImageFilter.GaussianBlur(radius=22)
    )
    shadow_alpha = (np.asarray(sil_img, dtype=np.float32) / 255.0) * (1.0 - sil) * 0.16
    img = img * (1.0 - shadow_alpha[..., None]) + np.array([92, 68, 42]) * shadow_alpha[..., None]

    pil_out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), mode="RGB")
    # Draw delicate brass hook & rosewood hanger shoulder peeking at top
    draw = ImageDraw.Draw(pil_out)
    hx, hy = int(cx_p), int(cy_p - (0.0 - cam_y) / cam_dist * focal)
    draw.arc([hx - 14, hy - 54, hx + 14, hy - 22], start=150, end=30, fill=(198, 156, 72), width=5)
    draw.line([hx, hy - 26, hx, hy - 8], fill=(198, 156, 72), width=5)
    draw.arc([hx - 135, hy - 14, hx + 135, hy + 28], start=185, end=355, fill=(72, 38, 24), width=11)

    pil_out.save(IMAGES_DIR / out_name, quality=94, optimize=True)
    print(f"Rendered studio portrait: public/images/{out_name}")


def main() -> None:
    render_studio_portrait(
        glb_name="designer-saree.glb",
        out_name="saree-champagne-organza.jpg",
        body_rgb=(238, 210, 196),
        accent_rgb=(218, 180, 98),
        sheen_rgb=(255, 244, 224),
        mask_tex_name="zari-mask.png",
        yaw_deg=-14.0,
    )
    render_studio_portrait(
        glb_name="embroidered-kurti.glb",
        out_name="kurti-emerald-chanderi.jpg",
        body_rgb=(17, 74, 56),
        accent_rgb=(208, 166, 78),
        sheen_rgb=(190, 220, 175),
        mask_tex_name="embroidery-mask.png",
        yaw_deg=-18.0,
        cam_y=-0.52,
        cam_dist=1.85,
    )
    render_studio_portrait(
        glb_name="anarkali-suit.glb",
        out_name="anarkali-ivory-royal.jpg",
        body_rgb=(242, 232, 214),
        accent_rgb=(214, 174, 86),
        sheen_rgb=(255, 242, 204),
        mask_tex_name="embroidery-mask.png",
        yaw_deg=15.0,
        cam_y=-0.70,
        cam_dist=2.22,
    )
    render_studio_portrait(
        glb_name="bridal-ethnic.glb",
        out_name="saree-indigo-kanjeevaram.jpg",
        body_rgb=(25, 36, 76),
        accent_rgb=(220, 178, 82),
        sheen_rgb=(195, 205, 240),
        mask_tex_name="zari-mask.png",
        yaw_deg=-15.0,
    )
    render_studio_portrait(
        glb_name="embroidered-kurti.glb",
        out_name="kurti-rose-chikankari.jpg",
        body_rgb=(222, 168, 170),
        accent_rgb=(248, 238, 226),
        sheen_rgb=(255, 235, 235),
        mask_tex_name="embroidery-mask.png",
        yaw_deg=16.0,
        cam_y=-0.52,
        cam_dist=1.85,
    )


if __name__ == "__main__":
    main()
