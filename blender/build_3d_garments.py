"""
Build 6 high-resolution, smooth volumetric 3D garment `.glb` models in `public/models/garments/`:
- Preserves full 1024px+ photographic embroidery & weave clarity (no low-res downscaling)
- Smooth gentle 3D cloth silhouette (no jagged sine-wave stripes or polygon shadow bands)
- Undistorted natural bodice/hanger proportions matching `media_1796800257807_c4429b48.jpg`
- Progressive hook-pinned Z layering (`hook at z=0 on brass rod, cloth cascades cleanly left-over-right`)
"""

from __future__ import annotations

import io
import json
import math
import pathlib
import struct
from typing import Dict, List, Tuple
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "public" / "images" / "garments"
OUT_DIR = ROOT / "public" / "models" / "garments"

GARMENT_CONFIGS = [
    {
        "key": "01_ikat_dress",
        "total_h": 1.240,
        "shoulder_scale": 0.60,
        "skirt_gather": 0.44,
        "z_bias": 0.036,
        "core_thickness": 0.015,
        "dupatta_side": None,
        "roughness": 0.88,
        "nx": 80,
        "ny": 156,
    },
    {
        "key": "02_rust_suit",
        "total_h": 1.305,
        "shoulder_scale": 0.68,
        "skirt_gather": 0.56,
        "z_bias": 0.022,
        "core_thickness": 0.015,
        "dupatta_side": "right",
        "roughness": 0.72,
        "nx": 80,
        "ny": 160,
    },
    {
        "key": "03_ivory_olive",
        "total_h": 1.240,
        "shoulder_scale": 0.68,
        "skirt_gather": 0.62,
        "z_bias": 0.008,
        "core_thickness": 0.015,
        "dupatta_side": "right",
        "roughness": 0.84,
        "nx": 80,
        "ny": 156,
    },
    {
        "key": "04_magenta_anarkali",
        "total_h": 1.295,
        "shoulder_scale": 0.68,
        "skirt_gather": 0.58,
        "z_bias": -0.006,
        "core_thickness": 0.015,
        "dupatta_side": "left",
        "roughness": 0.74,
        "nx": 80,
        "ny": 160,
    },
    {
        "key": "05_blush_saree",
        "total_h": 1.285,
        "shoulder_scale": 0.68,
        "skirt_gather": 0.66,
        "z_bias": -0.020,
        "core_thickness": 0.016,
        "dupatta_side": None,
        "roughness": 0.68,
        "nx": 76,
        "ny": 160,
    },
    {
        "key": "06_mustard_saree",
        "total_h": 1.310,
        "shoulder_scale": 0.62,
        "skirt_gather": 0.48,
        "z_bias": -0.034,
        "core_thickness": 0.016,
        "dupatta_side": "right",
        "roughness": 0.66,
        "nx": 80,
        "ny": 162,
    },
]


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


def make_hook_tube(z_bias: float, segs_rad: int = 10, radius: float = 0.0020):
    """
    Create a crisp 3D curved steel hook anchored at (0, 0, 0) over the brass rod
    and transitioning smoothly down to meet the wooden hanger crown at (0, -0.052, z_bias * 0.35).
    """
    pts: List[Tuple[float, float, float]] = []
    for i in range(9):
        ang = math.pi * (i / 8.0) - 0.15
        y = -0.012 + 0.0145 * math.sin(ang + math.pi * 0.15)
        z = -0.0145 * math.cos(ang + math.pi * 0.15)
        pts.append((0.0, y, z))
    pts.append((0.0, -0.024, 0.005 + z_bias * 0.12))
    pts.append((0.0, -0.040, z_bias * 0.25))
    pts.append((0.0, -0.056, z_bias * 0.38))

    curve = np.array(pts, dtype=np.float32)
    n_c = len(curve)
    verts, nrms, uvs, idxs = [], [], [], []

    for i in range(n_c):
        if i == 0:
            tangent = curve[1] - curve[0]
        elif i == n_c - 1:
            tangent = curve[-1] - curve[-2]
        else:
            tangent = curve[i + 1] - curve[i - 1]
        t_norm = tangent / (np.linalg.norm(tangent) + 1e-8)
        ref = np.array([1.0, 0.0, 0.0], dtype=np.float32)
        b_vec = np.cross(t_norm, ref)
        b_norm = b_vec / (np.linalg.norm(b_vec) + 1e-8)
        for j in range(segs_rad):
            a = 2.0 * math.pi * (j / segs_rad)
            offset_dir = math.cos(a) * ref + math.sin(a) * b_norm
            verts.append((curve[i] + radius * offset_dir).tolist())
            nrms.append(offset_dir.tolist())
            uvs.append([j / segs_rad, i / max(1, n_c - 1)])

    for i in range(n_c - 1):
        for j in range(segs_rad):
            jn = (j + 1) % segs_rad
            a = i * segs_rad + j
            b = i * segs_rad + jn
            c = (i + 1) * segs_rad + j
            d = (i + 1) * segs_rad + jn
            idxs.extend([[a, c, b], [b, c, d]])

    return (
        np.array(verts, dtype=np.float32),
        np.array(nrms, dtype=np.float32),
        np.array(uvs, dtype=np.float32),
        np.array(idxs, dtype=np.uint32).ravel(),
    )


def build_garment_glb(cfg: Dict) -> Tuple[pathlib.Path, int]:
    key = cfg["key"]
    img_path = IMG_DIR / f"{key}.png"
    src_img = Image.open(img_path).convert("RGBA")

    # Preserve full native high resolution (up to 1080px tall) for sharp zari & weave detail
    max_h = 1080
    if src_img.height > max_h:
        nw = int(round(src_img.width * (max_h / src_img.height)))
        tex_img = src_img.resize((nw, max_h), Image.Resampling.LANCZOS)
    else:
        tex_img = src_img

    tw, th = tex_img.size
    arr = np.asarray(tex_img, dtype=np.float32)
    alpha = arr[:, :, 3] / 255.0

    alpha_bin = alpha > 0.25
    top_band = alpha_bin[: int(th * 0.14), :]
    ys_h, xs_h = np.where(top_band)
    hook_u = float(np.median(xs_h) / tw) if len(xs_h) else 0.5

    # Erase faint 2D flat wire hook above wooden hanger crest where 3D steel hook connects cleanly
    wood_rows = np.where(
        (
            alpha_bin[: int(th * 0.16), :]
            & ((arr[: int(th * 0.16), :, 0] - arr[: int(th * 0.16), :, 2]) > 24.0)
        ).sum(axis=1)
        >= 18
    )[0]
    wood_start_y = int(wood_rows[0]) if len(wood_rows) else int(th * 0.06)

    tex_clean = np.asarray(tex_img).copy()
    tex_clean[: max(0, wood_start_y - 2), :, 3] = 0
    tex_clean_img = Image.fromarray(tex_clean, mode="RGBA")
    png_buf = io.BytesIO()
    tex_clean_img.save(png_buf, format="PNG", optimize=True)
    png_bytes = png_buf.getvalue()

    cloth_alpha = tex_clean[:, :, 3] / 255.0
    cloth_mask = ndimage.binary_dilation(cloth_alpha > 0.20, iterations=3)

    # Smooth Distance-Field thickness tapering cleanly to 0 at garment seam
    dist_px = ndimage.distance_transform_edt(cloth_alpha > 0.25).astype(np.float32)
    max_d = max(14.0, float(np.percentile(dist_px[dist_px > 0], 96))) if (dist_px > 0).any() else 20.0
    dist_norm = np.clip(dist_px / max_d, 0.0, 1.0)
    sd_thickness = np.sqrt(dist_norm)

    H_total = cfg["total_h"]
    raw_aspect = tw / th
    hook_v_top = wood_start_y / th
    H_cloth = H_total - 0.045
    W_base = H_cloth * raw_aspect

    NX, NY = cfg["nx"], cfg["ny"]
    u_lin = np.linspace(0.0, 1.0, NX, dtype=np.float32)
    v_lin = np.linspace(hook_v_top * 0.96, 1.0, NY, dtype=np.float32)
    uu, vv = np.meshgrid(u_lin, v_lin)

    py_idx = np.clip((vv * (th - 1)).round().astype(int), 0, th - 1)
    px_idx = np.clip((uu * (tw - 1)).round().astype(int), 0, tw - 1)

    v_mask = cloth_mask[py_idx, px_idx]
    v_sd = sd_thickness[py_idx, px_idx]
    v_rel = np.clip((vv - hook_v_top) / max(1e-4, 1.0 - hook_v_top), 0.0, 1.0)

    # Keep natural proportional bodice width (`shoulder_scale`), gently drape lower skirt inward (`skirt_gather`)
    ux = uu - hook_u
    shoulder_s = cfg["shoulder_scale"]
    gather_s = cfg["skirt_gather"]
    skirt_blend = np.clip((v_rel - 0.28) / 0.42, 0.0, 1.0)
    skirt_blend = skirt_blend * skirt_blend * (3.0 - 2.0 * skirt_blend)
    horiz_scale = shoulder_s * (1.0 - skirt_blend) + gather_s * skirt_blend

    X = ux * W_base * horiz_scale
    Y = -0.046 - v_rel * H_cloth

    # Smooth organic volumetric curvature ONLY (NO zigzag sine waves or polygon stripes!)
    # Smooth central fullness + subtle single-arch cloth bell drape + crisp hook-to-body Z cascade
    half_thick = cfg["core_thickness"] * v_sd * (0.65 + 0.35 * v_rel)
    broad_arch = 0.010 * np.cos(ux * math.pi * 1.45) * np.clip(v_rel / 0.30, 0.0, 1.0) * v_sd

    dup_offset = np.zeros_like(X)
    if cfg["dupatta_side"] == "right":
        dup_w = np.clip((ux + 0.02) / 0.28, 0.0, 1.0) * np.clip((v_rel - 0.08) / 0.25, 0.0, 1.0)
        dup_offset = 0.006 * dup_w * v_sd
    elif cfg["dupatta_side"] == "left":
        dup_w = np.clip((-ux + 0.02) / 0.28, 0.0, 1.0) * np.clip((v_rel - 0.08) / 0.25, 0.0, 1.0)
        dup_offset = 0.006 * dup_w * v_sd

    # Smoothly transition Z from hanger crown (z_bias*0.38) into full Z-cascade plane (`z_bias`) by chest level
    z_ramp = 0.38 + 0.62 * np.clip(v_rel / 0.14, 0.0, 1.0)
    z_center = cfg["z_bias"] * z_ramp

    Z_front = z_center + half_thick + broad_arch + dup_offset
    Z_back = z_center - half_thick * 0.82 + broad_arch * 0.55

    q_valid = v_mask[:-1, :-1] | v_mask[:-1, 1:] | v_mask[1:, :-1] | v_mask[1:, 1:]
    rows_q, cols_q = np.where(q_valid)

    front_used = np.zeros((NY, NX), dtype=bool)
    front_used[rows_q, cols_q] = True
    front_used[rows_q, cols_q + 1] = True
    front_used[rows_q + 1, cols_q] = True
    front_used[rows_q + 1, cols_q + 1] = True

    f_ys, f_xs = np.where(front_used)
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

    cloth_pos = np.concatenate([pos_front, pos_back], axis=0)
    cloth_nrm = np.concatenate([nrm_front, nrm_back], axis=0)
    cloth_uv = np.concatenate([uv_grid, uv_grid], axis=0)
    cloth_idx = np.concatenate([tris_front, tris_back], axis=0).ravel().astype(np.uint32)

    hook_pos, hook_nrm, hook_uv, hook_idx = make_hook_tube(cfg["z_bias"])

    bin_chunks: List[bytes] = []
    buffer_views: List[Dict] = []
    accessors: List[Dict] = []
    byte_offset = 0

    def append_buf(raw_b: bytes, target: int | None = None) -> int:
        nonlocal byte_offset
        pad = (4 - (len(raw_b) % 4)) % 4
        padded = raw_b + (b"\x00" * pad)
        bv: Dict = {"buffer": 0, "byteOffset": byte_offset, "byteLength": len(raw_b)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        bin_chunks.append(padded)
        byte_offset += len(padded)
        return idx

    img_bv = append_buf(png_bytes)

    def add_prim(pos: np.ndarray, nrm: np.ndarray, uv: np.ndarray, idx: np.ndarray, mat: int) -> Dict:
        p_bv = append_buf(pos.tobytes(), 34962)
        p_acc = len(accessors)
        accessors.append({
            "bufferView": p_bv,
            "componentType": 5126,
            "count": len(pos),
            "type": "VEC3",
            "min": pos.min(axis=0).tolist(),
            "max": pos.max(axis=0).tolist(),
        })
        n_bv = append_buf(nrm.tobytes(), 34962)
        n_acc = len(accessors)
        accessors.append({"bufferView": n_bv, "componentType": 5126, "count": len(nrm), "type": "VEC3"})
        u_bv = append_buf(uv.tobytes(), 34962)
        u_acc = len(accessors)
        accessors.append({"bufferView": u_bv, "componentType": 5126, "count": len(uv), "type": "VEC2"})
        i_bv = append_buf(idx.tobytes(), 34963)
        i_acc = len(accessors)
        accessors.append({"bufferView": i_bv, "componentType": 5125, "count": len(idx), "type": "SCALAR"})
        return {
            "attributes": {"POSITION": p_acc, "NORMAL": n_acc, "TEXCOORD_0": u_acc},
            "indices": i_acc,
            "material": mat,
        }

    prim_cloth = add_prim(cloth_pos, cloth_nrm, cloth_uv, cloth_idx, mat=0)
    prim_hook = add_prim(hook_pos, hook_nrm, hook_uv, hook_idx, mat=1)

    gltf = {
        "asset": {"version": "2.0", "generator": "RajKCollection-SculptedGarment3D-HD"},
        "scene": 0,
        "scenes": [{"name": f"{key}_Scene", "nodes": [0]}],
        "nodes": [{"name": key, "mesh": 0}],
        "meshes": [{"name": f"{key}_Mesh", "primitives": [prim_cloth, prim_hook]}],
        "materials": [
            {
                "name": f"{key}_FabricMat",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": 0},
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.01,
                    "roughnessFactor": cfg["roughness"],
                },
                "alphaMode": "MASK",
                "alphaCutoff": 0.42,
                "doubleSided": True,
            },
            {
                "name": "HangerSteelHookMat",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.78, 0.77, 0.74, 1.0],
                    "metallicFactor": 0.90,
                    "roughnessFactor": 0.24,
                },
            },
        ],
        "textures": [{"sampler": 0, "source": 0}],
        "images": [{"bufferView": img_bv, "mimeType": "image/png", "name": f"{key}_tex"}],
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

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_glb = OUT_DIR / f"{key}.glb"
    with open(out_glb, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)

    tri_count = (len(cloth_idx) + len(hook_idx)) // 3
    return out_glb, tri_count


def main() -> None:
    for cfg in GARMENT_CONFIGS:
        out_path, tris = build_garment_glb(cfg)
        size_kb = out_path.stat().st_size / 1024.0
        print(f"Built {out_path.name}: {tris:,} tris, {size_kb:.1f} KB")


if __name__ == "__main__":
    main()
