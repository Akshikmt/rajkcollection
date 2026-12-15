"""
Extract the seamless 6-garment ensemble (all 6 outfits + wooden hangers + silver hooks)
from `media_1796821842416_689678a3.jpg`, preserving every inter-garment drape & shadow
as one cohesive studio-lit unit, and build `public/models/wardrobe-ensemble.glb` (`~3.3 MB`).
"""

from __future__ import annotations

from collections import deque
import io
import json
import math
import pathlib
import struct
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parent.parent
REF_IMG = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\.user_uploaded\media_1796821842416_689678a3.jpg"
)
OUT_PNG = ROOT / "public" / "images" / "ref-garments-ensemble.png"
OUT_GLB = ROOT / "public" / "models" / "wardrobe-ensemble.glb"
PREVIEW_PATH = pathlib.Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\scratch\ensemble_preview.png"
)


def compute_smooth_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(positions, dtype=np.float32)
    p0 = positions[indices[:, 0]]
    p1 = positions[indices[:, 1]]
    p2 = positions[indices[:, 2]]
    face_n = np.cross(p1 - p0, p2 - p0)
    np.add.at(normals, indices[:, 0], face_n)
    np.add.at(normals, indices[:, 1], face_n)
    np.add.at(normals, indices[:, 2], face_n)
    lens = np.linalg.norm(normals, axis=1, keepdims=True)
    lens = np.where(lens < 1e-8, 1.0, lens)
    return (normals / lens).astype(np.float32)


def extract_ensemble() -> Image.Image:
    im = Image.open(REF_IMG).convert("RGB")
    crop = im.crop((238, 98, 786, 684))
    crop = crop.filter(ImageFilter.UnsharpMask(radius=0.9, percent=35, threshold=2))
    rgb = np.asarray(crop, dtype=np.float32)
    h, w, _ = rgb.shape  # 586 x 548

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = (0.299 * r + 0.587 * g + 0.114 * b)
    yy = np.arange(h, dtype=np.float32)[:, None]

    is_upper_wall = (yy < 84) & (r < 148.0) & (g < 84.0) & (b < 30.0)
    is_dark_cabinet = (r < 118.0) & (g < 56.0) & (b < 20.0) & (lum < 76.0)

    in_upper = yy < 88
    in_lower = yy > 532
    xx = np.arange(w, dtype=np.float32)[None, :]
    in_side = (xx < 16) | (xx > w - 16)

    passable = (is_dark_cabinet & (in_upper | in_lower | in_side)) | is_upper_wall
    passable[h - 6 :, :] = is_dark_cabinet[h - 6 :, :] | (r[h - 6 :, :] < 138.0)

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
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and passable[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    mid_pass = (is_dark_cabinet | is_upper_wall) & (yy >= 16) & (yy <= 86)
    for x in range(w):
        for y in range(16, 24):
            if mid_pass[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 16 <= ny < 90 and 0 <= nx < w and not visited[ny, nx] and mid_pass[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    is_hook_metal = ((r - b) < 42.0) & (lum > 92.0) & (r < 228.0)
    visited[7:18, :] |= (~is_hook_metal[7:18, :])

    fg_mask = ~visited
    top_lbl, top_n = ndimage.label(fg_mask[:62, :])
    if top_n > 0:
        counts = np.bincount(top_lbl.ravel())
        counts[0] = 0
        hook_ids = set(np.unique(top_lbl[:20, :]).tolist())
        keep_top = np.zeros(top_n + 1, dtype=bool)
        for cid in range(1, top_n + 1):
            if counts[cid] >= 80 or (cid in hook_ids and counts[cid] >= 6):
                keep_top[cid] = True
        fg_mask[:62, :] = keep_top[top_lbl]

    alpha = fg_mask.astype(np.uint8) * 255
    alpha_soft = Image.fromarray(alpha, mode="L").filter(ImageFilter.GaussianBlur(radius=0.6))
    rgba = np.dstack([rgb.astype(np.uint8), np.asarray(alpha_soft)])
    return Image.fromarray(rgba, mode="RGBA")


def build_ensemble_glb(tex_img: Image.Image) -> None:
    scale = 2
    upscaled = tex_img.resize((tex_img.width * scale, tex_img.height * scale), Image.Resampling.LANCZOS)
    png_buf = io.BytesIO()
    upscaled.save(png_buf, format="PNG", optimize=True)
    png_bytes = png_buf.getvalue()

    arr = np.asarray(upscaled, dtype=np.float32)
    alpha = arr[:, :, 3] / 255.0
    th, tw = alpha.shape

    cloth_mask = ndimage.binary_dilation(alpha > 0.15, iterations=3)
    dist_px = ndimage.distance_transform_edt(alpha > 0.25).astype(np.float32)
    dist_norm = np.clip(dist_px / 48.0, 0.0, 1.0)
    sd_thickness = np.sqrt(dist_norm)

    W = 1.046
    H = 1.240
    NX, NY = 110, 130
    u_lin = np.linspace(0.0, 1.0, NX, dtype=np.float32)
    v_lin = np.linspace(0.0, 1.0, NY, dtype=np.float32)
    uu, vv = np.meshgrid(u_lin, v_lin)

    py_idx = np.clip((vv * (th - 1)).round().astype(int), 0, th - 1)
    px_idx = np.clip((uu * (tw - 1)).round().astype(int), 0, tw - 1)

    v_mask = cloth_mask[py_idx, px_idx]
    v_sd = sd_thickness[py_idx, px_idx]

    X = (uu - 0.5) * W
    Y = -vv * H

    half_thick = 0.013 * v_sd * (0.55 + 0.45 * vv)
    garment_cols = 0.009 * np.sin(uu * 6.0 * math.pi) ** 2 * np.clip((vv - 0.12) / 0.25, 0.0, 1.0) * v_sd
    Z_front = half_thick + garment_cols
    Z_back = -half_thick * 0.78

    q_valid = v_mask[:-1, :-1] | v_mask[:-1, 1:] | v_mask[1:, :-1] | v_mask[1:, 1:]
    rows_q, cols_q = np.where(q_valid)

    used = np.zeros((NY, NX), dtype=bool)
    used[rows_q, cols_q] = True
    used[rows_q, cols_q + 1] = True
    used[rows_q + 1, cols_q] = True
    used[rows_q + 1, cols_q + 1] = True

    f_ys, f_xs = np.where(used)
    n_f = len(f_ys)
    vid_map = np.full((NY, NX), -1, dtype=np.int32)
    vid_map[f_ys, f_xs] = np.arange(n_f, dtype=np.int32)

    uv_grid = np.stack([uu[f_ys, f_xs], vv[f_ys, f_xs]], axis=-1).astype(np.float32)
    pos_front = np.stack([X[f_ys, f_xs], Y[f_ys, f_xs], Z_front[f_ys, f_xs]], axis=-1).astype(np.float32)
    pos_back = np.stack([X[f_ys, f_xs], Y[f_ys, f_xs], Z_back[f_ys, f_xs]], axis=-1).astype(np.float32)

    a = vid_map[rows_q, cols_q]
    b = vid_map[rows_q, cols_q + 1]
    c = vid_map[rows_q + 1, cols_q]
    d = vid_map[rows_q + 1, cols_q + 1]

    tris_front = np.concatenate([
        np.stack([a, c, b], axis=-1),
        np.stack([b, c, d], axis=-1),
    ], axis=0).astype(np.uint32)

    ab, bb, cb, db = a + n_f, b + n_f, c + n_f, d + n_f
    tris_back = np.concatenate([
        np.stack([ab, bb, cb], axis=-1),
        np.stack([bb, db, cb], axis=-1),
    ], axis=0).astype(np.uint32)

    nrm_front = compute_smooth_normals(pos_front, tris_front)
    nrm_back = compute_smooth_normals(pos_back, tris_back - n_f)

    pos = np.concatenate([pos_front, pos_back], axis=0)
    nrm = np.concatenate([nrm_front, nrm_back], axis=0)
    uv = np.concatenate([uv_grid, uv_grid], axis=0)
    idx = np.concatenate([tris_front, tris_back], axis=0).ravel().astype(np.uint32)

    bin_chunks = []
    buffer_views = []
    accessors = []
    byte_offset = 0

    def append_buf(raw_b: bytes, target: int | None = None) -> int:
        nonlocal byte_offset
        pad = (4 - (len(raw_b) % 4)) % 4
        padded = raw_b + (b"\x00" * pad)
        bv = {"buffer": 0, "byteOffset": byte_offset, "byteLength": len(raw_b)}
        if target is not None:
            bv["target"] = target
        i = len(buffer_views)
        buffer_views.append(bv)
        bin_chunks.append(padded)
        byte_offset += len(padded)
        return i

    img_bv = append_buf(png_bytes)
    p_bv = append_buf(pos.tobytes(), 34962)
    accessors.append({
        "bufferView": p_bv,
        "componentType": 5126,
        "count": len(pos),
        "type": "VEC3",
        "min": pos.min(axis=0).tolist(),
        "max": pos.max(axis=0).tolist(),
    })
    n_bv = append_buf(nrm.tobytes(), 34962)
    accessors.append({"bufferView": n_bv, "componentType": 5126, "count": len(nrm), "type": "VEC3"})
    u_bv = append_buf(uv.tobytes(), 34962)
    accessors.append({"bufferView": u_bv, "componentType": 5126, "count": len(uv), "type": "VEC2"})
    i_bv = append_buf(idx.tobytes(), 34963)
    accessors.append({"bufferView": i_bv, "componentType": 5125, "count": len(idx), "type": "SCALAR"})

    gltf = {
        "asset": {"version": "2.0", "generator": "RajKCollection-WardrobeEnsemble3D"},
        "scene": 0,
        "scenes": [{"name": "EnsembleScene", "nodes": [0]}],
        "nodes": [{"name": "WardrobeEnsemble", "mesh": 0}],
        "meshes": [{
            "name": "EnsembleMesh",
            "primitives": [{
                "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                "indices": 3,
                "material": 0,
            }],
        }],
        "materials": [{
            "name": "EnsembleFabricMat",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                "metallicFactor": 0.01,
                "roughnessFactor": 0.80,
            },
            "alphaMode": "MASK",
            "alphaCutoff": 0.42,
            "doubleSided": True,
        }],
        "textures": [{"sampler": 0, "source": 0}],
        "images": [{"bufferView": img_bv, "mimeType": "image/png", "name": "ensemble_tex"}],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "bufferViews": buffer_views,
        "accessors": accessors,
        "buffers": [{"byteLength": byte_offset}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad
    bin_bytes = b"".join(bin_chunks)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_GLB, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)

    print(f"Built {OUT_GLB.name}: {len(idx)//3:,} tris, {OUT_GLB.stat().st_size/1024:.1f} KB")


def main() -> None:
    ensemble = extract_ensemble()
    OUT_PNG.parent.mkdir(parents=True, exist_ok=True)
    ensemble.save(OUT_PNG, optimize=True)
    print(f"Saved {OUT_PNG.name}: {ensemble.size}")

    bg = Image.new("RGBA", (ensemble.width + 60, ensemble.height + 60), (96, 48, 16, 255))
    bg.paste(ensemble, (30, 30), ensemble)
    PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
    bg.save(PREVIEW_PATH)
    print(f"Saved preview: {PREVIEW_PATH}")

    build_ensemble_glb(ensemble)


if __name__ == "__main__":
    main()
