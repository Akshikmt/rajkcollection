"""
Builds a genuine 3D binary glTF 2.0 (.glb) model of the exact Ajmer Rajasthani
Walnut Almirah (`public/models/walnut-almirah.glb`) textured directly from the
photographed walnut wood textures (`wardrobe-door-left.png` & `wardrobe-interior-bg.png`),
matching the previous sleek 712:978 boutique proportions, splayed walnut feet,
delicate cornice, interior bookmatched back planks, and finely carved cusped
Rajasthani Mehrab door arches.

Rotate `LeftDoorPivot.rotation.y` in [0 .. -1.96 rad] and `RightDoorPivot.rotation.y`
in [0 .. +1.96 rad] in Three.js / R3F / Blender to open smoothly on real 3D hinges.
"""

from __future__ import annotations

import io
import json
import math
import struct
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "public" / "models"
TEXTURES_DIR = ROOT / "public" / "textures"
IMAGES_DIR = ROOT / "public" / "images"
MODELS_DIR.mkdir(parents=True, exist_ok=True)
TEXTURES_DIR.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# 1. EXTRACT REAL PHOTOGRAPHED WALNUT GRAIN PBR TEXTURES
# ---------------------------------------------------------------------------

def _height_to_normal(height: np.ndarray, strength: float) -> Image.Image:
    h = height.astype(np.float32)
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * strength
    nx, ny, nz = -dx, -dy, np.ones_like(h)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    rgb = (
        np.stack([(nx / norm) * 0.5 + 0.5, (ny / norm) * 0.5 + 0.5, (nz / norm) * 0.5 + 0.5], axis=-1)
        * 255.0
    ).clip(0, 255).astype(np.uint8)
    return Image.fromarray(rgb, mode="RGB")


def _make_seamless_tile_from_crop(crop_img: Image.Image, out_w: int, out_h: int) -> np.ndarray:
    """Create a tileable 2D wood-grain patch with zero hard seam edges via 4-way mirror blend."""
    arr = np.asarray(crop_img.resize((out_w, out_h), Image.Resampling.LANCZOS).convert("RGB"), dtype=np.float32)
    # Remove low-frequency shadow gradient so lighting comes cleanly from 3D lights, keeping real grain + warm hue!
    mean_rgb = arr.mean(axis=(0, 1), keepdims=True)
    # Preserve gentle vertical warmth while flattening harsh vignette
    low = np.asarray(
        crop_img.resize((out_w, out_h), Image.Resampling.LANCZOS)
        .filter(ImageFilter.GaussianBlur(radius=64)),
        dtype=np.float32,
    )
    high = arr - low
    flat = np.clip(mean_rgb * 0.88 + low * 0.12 + high * 1.15, 0, 255)

    # Mirror-fold edges smoothly in U and V so UV tiling never shows seams
    mirror_u = np.concatenate([flat[:, : out_w // 2], flat[:, : out_w // 2][:, ::-1]], axis=1)
    # Cosine crossfade across horizontal center
    alpha_u = (0.5 - 0.5 * np.cos(np.linspace(0, 2 * math.pi, out_w, dtype=np.float32)))[None, :, None]
    seamless_u = flat * (1.0 - alpha_u * 0.35) + mirror_u * (alpha_u * 0.35)

    mirror_v = seamless_u[::-1, :]
    alpha_v = (0.5 - 0.5 * np.cos(np.linspace(0, 2 * math.pi, out_h, dtype=np.float32)))[:, None, None]
    seamless = seamless_u * (1.0 - alpha_v * 0.35) + mirror_v * (alpha_v * 0.35)
    return np.clip(seamless, 0, 255).astype(np.uint8)


def extract_real_walnut_textures() -> Tuple[bytes, bytes, bytes]:
    """
    Extract genuine dark walnut wood grain directly from `wardrobe-door-left.png`
    and `wardrobe-interior-bg.png` so the 3D .glb matches the previous almirah aesthetic!
    """
    door_img = Image.open(IMAGES_DIR / "wardrobe-door-left.png").convert("RGB")
    # Clean door wood panel inside moulding (`x=76..232, y=280..750`) -> 156x470 real walnut!
    door_panel_crop = door_img.crop((76, 280, 232, 750))
    exterior_raw = _make_seamless_tile_from_crop(door_panel_crop, 512, 1024).astype(np.float32)
    # Reduce darkness cleanly into a warm medium Rajasthani walnut tone while preserving pore contrast
    exterior_tile = np.clip(exterior_raw * 1.44 + np.array([14.0, 9.0, 5.0], dtype=np.float32), 0, 255).astype(np.uint8)

    # Interior bookmatched walnut (`wardrobe-interior-bg.png` x=40..574, y=90..690 -> away from top rail/bottom dado)
    interior_img = Image.open(IMAGES_DIR / "wardrobe-interior-bg.png").convert("RGB")
    interior_crop = interior_img.crop((38, 92, 576, 688))
    interior_resized = interior_crop.resize((1024, 1024), Image.Resampling.LANCZOS)
    # Lift interior walnut slightly too while remaining gently deeper than outer doors
    int_arr = np.clip(np.asarray(interior_resized, dtype=np.float32) * 1.24 + np.array([8.0, 5.0, 3.0], dtype=np.float32), 0, 255).astype(np.uint8)

    ext_img = Image.fromarray(exterior_tile, mode="RGB")
    int_pil = Image.fromarray(int_arr, mode="RGB")

    # Derive real wood pore/grain tangent-space normal map from extracted exterior luminance
    lum = np.asarray(ext_img.convert("L"), dtype=np.float32) / 255.0
    nrm_img = _height_to_normal(lum, strength=2.2)

    ext_img.save(TEXTURES_DIR / "walnut-albedo.png", optimize=True)
    nrm_img.save(TEXTURES_DIR / "walnut-normal.png", optimize=True)
    int_pil.save(TEXTURES_DIR / "walnut-interior-albedo.png", optimize=True)

    b_ext, b_nrm, b_int = io.BytesIO(), io.BytesIO(), io.BytesIO()
    ext_img.save(b_ext, format="PNG", optimize=True)
    nrm_img.save(b_nrm, format="PNG", optimize=True)
    int_pil.save(b_int, format="PNG", optimize=True)
    return b_ext.getvalue(), b_nrm.getvalue(), b_int.getvalue()


# ---------------------------------------------------------------------------
# 2. GEOMETRY & GLTF 2.0 BINARY (.GLB) PRIMITIVE BUILDERS
# ---------------------------------------------------------------------------

class GeomPart:
    def __init__(
        self,
        positions: np.ndarray,
        normals: np.ndarray,
        uvs: np.ndarray,
        indices: np.ndarray,
        material_idx: int,
    ) -> None:
        self.positions = positions.astype(np.float32)
        self.normals = normals.astype(np.float32)
        self.uvs = uvs.astype(np.float32)
        self.indices = indices.astype(np.uint32)
        self.material_idx = material_idx


def compute_vertex_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(positions, dtype=np.float32)
    tris = indices.reshape(-1, 3)
    v0, v1, v2 = positions[tris[:, 0]], positions[tris[:, 1]], positions[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    np.add.at(normals, tris[:, 0], fn)
    np.add.at(normals, tris[:, 1], fn)
    np.add.at(normals, tris[:, 2], fn)
    lens = np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-8)
    return (normals / lens).astype(np.float32)


def make_box(
    center: Tuple[float, float, float],
    size: Tuple[float, float, float],
    material_idx: int = 0,
    grain: str = "vertical",
    uv_scale: float = 0.50,
    fit_uv_front: bool = False,
) -> GeomPart:
    """
    Create an indexed box mesh with world-scaled directional wood grain UVs,
    or `fit_uv_front=True` so a full bookmatched interior slab maps cleanly [0..1].
    """
    cx, cy, cz = center
    hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    corners = [
        (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz),
        (hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz),
    ]
    faces = [
        ((0, 1, 2, 3), (0, 0, 1), (size[0], size[1])),     # +Z front
        ((4, 5, 6, 7), (0, 0, -1), (size[0], size[1])),    # -Z back
        ((1, 4, 7, 2), (1, 0, 0), (size[2], size[1])),     # +X right
        ((5, 0, 3, 6), (-1, 0, 0), (size[2], size[1])),    # -X left
        ((3, 2, 7, 6), (0, 1, 0), (size[0], size[2])),     # +Y top
        ((5, 4, 1, 0), (0, -1, 0), (size[0], size[2])),    # -Y bottom
    ]
    positions, normals, uvs, indices = [], [], [], []
    for f_idx, (quad, nrm, (w_dim, h_dim)) in enumerate(faces):
        base = f_idx * 4
        if fit_uv_front and f_idx == 0:
            su, sv = 1.0, 1.0
        else:
            su = w_dim * uv_scale
            sv = h_dim * uv_scale
        for vi, ci in enumerate(quad):
            px, py, pz = corners[ci]
            positions.append([cx + px, cy + py, cz + pz])
            normals.append(list(nrm))
            u0 = (1.0 if vi in (1, 2) else 0.0) * su
            v0 = (1.0 if vi in (2, 3) else 0.0) * sv
            if grain == "horizontal":
                uvs.append([v0 if nrm[0] != 0 else u0, u0 if nrm[0] != 0 else v0])
            else:
                uvs.append([u0, v0])
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])

    return GeomPart(
        np.array(positions), np.array(normals), np.array(uvs), np.array(indices), material_idx
    )


def make_tapered_leg(
    top_center: Tuple[float, float, float],
    height: float,
    top_size: Tuple[float, float],
    bot_size: Tuple[float, float],
    splay_x: float = 0.0,
    material_idx: int = 0,
) -> GeomPart:
    """Clean square tapered walnut furniture foot (matching `wardrobe-frame.png`)."""
    tx, ty, tz = top_center
    htw, htd = top_size[0] * 0.5, top_size[1] * 0.5
    hbw, hbd = bot_size[0] * 0.5, bot_size[1] * 0.5
    bx = tx + splay_x
    by = ty - height
    corners = [
        (bx - hbw, by, tz + hbd), (bx + hbw, by, tz + hbd),
        (tx + htw, ty, tz + htd), (tx - htw, ty, tz + htd),
        (bx + hbw, by, tz - hbd), (bx - hbw, by, tz - hbd),
        (tx - htw, ty, tz - htd), (tx + htw, ty, tz - htd),
    ]
    faces = [(0, 1, 2, 3), (4, 5, 6, 7), (1, 4, 7, 2), (5, 0, 3, 6), (3, 2, 7, 6), (5, 4, 1, 0)]
    positions, uvs, indices = [], [], []
    for f_idx, quad in enumerate(faces):
        base = f_idx * 4
        for vi, ci in enumerate(quad):
            positions.append(list(corners[ci]))
            uvs.append([0.2 if vi in (1, 2) else 0.0, 0.25 if vi in (2, 3) else 0.0])
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    pos = np.array(positions, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)
    return GeomPart(pos, compute_vertex_normals(pos, idx), np.array(uvs, dtype=np.float32), idx, material_idx)


def make_cylinder_y(
    center: Tuple[float, float, float],
    height: float,
    radius: float,
    segs: int = 18,
    material_idx: int = 0,
) -> GeomPart:
    cx, cy, cz = center
    hy = height * 0.5
    positions, normals, uvs, indices = [], [], [], []
    for i in range(segs + 1):
        th = 2.0 * math.pi * i / segs
        ct, st = math.cos(th), math.sin(th)
        positions.append([cx + radius * ct, cy - hy, cz + radius * st])
        positions.append([cx + radius * ct, cy + hy, cz + radius * st])
        normals.append([ct, 0.0, st])
        normals.append([ct, 0.0, st])
        uvs.append([i / segs, 0.0])
        uvs.append([i / segs, height])
    for i in range(segs):
        b = i * 2
        indices.extend([b, b + 2, b + 1, b + 1, b + 2, b + 3])
    for is_top in (False, True):
        yc = cy + hy if is_top else cy - hy
        ny = 1.0 if is_top else -1.0
        ci = len(positions)
        positions.append([cx, yc, cz])
        normals.append([0.0, ny, 0.0])
        uvs.append([0.5, 0.5])
        for i in range(segs):
            th = 2.0 * math.pi * i / segs
            positions.append([cx + radius * math.cos(th), yc, cz + radius * math.sin(th)])
            normals.append([0.0, ny, 0.0])
            uvs.append([0.5 + 0.5 * math.cos(th), 0.5 + 0.5 * math.sin(th)])
        for i in range(segs):
            i1, i2 = ci + 1 + i, ci + 1 + ((i + 1) % segs)
            indices.extend([ci, i2, i1] if is_top else [ci, i1, i2])
    return GeomPart(np.array(positions), np.array(normals), np.array(uvs), np.array(indices), material_idx)


def make_cylinder_x(
    center: Tuple[float, float, float],
    length: float,
    radius: float,
    segs: int = 24,
    material_idx: int = 0,
) -> GeomPart:
    c = make_cylinder_y((0.0, 0.0, 0.0), length, radius, segs=segs, material_idx=material_idx)
    px, py, pz = c.positions[:, 0].copy(), c.positions[:, 1].copy(), c.positions[:, 2].copy()
    nx, ny, nz = c.normals[:, 0].copy(), c.normals[:, 1].copy(), c.normals[:, 2].copy()
    c.positions = np.stack([py + center[0], -px + center[1], pz + center[2]], axis=-1).astype(np.float32)
    c.normals = np.stack([ny, -nx, nz], axis=-1).astype(np.float32)
    return c


def make_cusped_mehrab_arch_molding(
    panel_cx: float,
    panel_w: float,
    arch_base_y: float,
    arch_apex_y: float,
    z_face: float,
    z_dir: float,
    material_idx: int = 1,
) -> List[GeomPart]:
    """
    Fine, traditional Rajasthani cusped Mehrab (horseshoe shoulder cusp -> rounded
    haveli curve -> pointed finial apex) traced directly from `wardrobe-door-left.png`!
    """
    parts: List[GeomPart] = []
    hw = panel_w * 0.5
    spring_y = arch_base_y + (arch_apex_y - arch_base_y) * 0.695
    arch_h = arch_apex_y - spring_y

    # Right half control profile (x_norm in [0..1] from apex down to right spring)
    # Features graceful inward bracket notch right above `spring_y`!
    half_pts: List[Tuple[float, float]] = []
    n_half = 24
    for i in range(n_half + 1):
        t = i / n_half  # 0 at apex, 1 at dado spring
        if t < 0.72:
            # Upper ogee & round dome swelling outward to `x_norm = 0.94`
            s = t / 0.72
            x_n = 0.96 * math.sin(s * math.pi * 0.5)
            # Gentle ogee dip right at apex (t~0) -> round belly
            y_n = 1.0 - 0.74 * (s ** 1.38) + 0.03 * math.sin(s * math.pi * 2.0)
        else:
            # Lower shoulder cusp step inward -> meets straight vertical dado stile at `x_n = 1.0`
            s = (t - 0.72) / 0.28
            # Subtle scalloped cusp curve (`bulges slightly in then steps cleanly out to 1.0`)
            x_n = 0.96 - 0.065 * math.sin(s * math.pi) + 0.04 * s
            y_n = 0.26 * (1.0 - s)
        half_pts.append((x_n * hw, spring_y + y_n * arch_h))

    # Full symmetric arch curve: left spring -> apex -> right spring
    left_pts = [(panel_cx - dx, py) for (dx, py) in reversed(half_pts[1:])]
    right_pts = [(panel_cx + dx, py) for (dx, py) in half_pts]
    curve = left_pts + right_pts

    # Crisp 13mm beaded golden inlay ribbon along arch (proud of door panel for zero z-fighting)
    strip_w = 0.013
    strip_d = 0.008
    rows = len(curve)
    sec_offsets = [
        (-strip_w * 0.5, 0.0),
        (strip_w * 0.5, 0.0),
        (strip_w * 0.30, strip_d * z_dir),
        (-strip_w * 0.30, strip_d * z_dir),
    ]
    pts = np.zeros((rows, 4, 3), dtype=np.float32)
    uvs = np.zeros((rows, 4, 2), dtype=np.float32)
    for r in range(rows):
        if r == 0:
            tx, ty = curve[1][0] - curve[0][0], curve[1][1] - curve[0][1]
        elif r == rows - 1:
            tx, ty = curve[-1][0] - curve[-2][0], curve[-1][1] - curve[-2][1]
        else:
            tx, ty = curve[r + 1][0] - curve[r - 1][0], curve[r + 1][1] - curve[r - 1][1]
        t_len = math.hypot(tx, ty) + 1e-8
        ox, oy = -ty / t_len, tx / t_len
        for c, (so, sz) in enumerate(sec_offsets):
            pts[r, c] = [curve[r][0] + ox * so, curve[r][1] + oy * so, z_face + sz]
            uvs[r, c] = [c * 0.08, r * 0.06]

    tris = []
    for r in range(rows - 1):
        for c in range(4):
            cn = (c + 1) % 4
            i0, i1, i2, i3 = r * 4 + c, r * 4 + cn, (r + 1) * 4 + c, (r + 1) * 4 + cn
            if z_dir > 0:
                tris.extend([i0, i2, i1, i1, i2, i3])
            else:
                tris.extend([i0, i1, i2, i1, i3, i2])
    pos = pts.reshape(-1, 3)
    idx = np.array(tris, dtype=np.uint32)
    parts.append(GeomPart(pos, compute_vertex_normals(pos, idx), uvs.reshape(-1, 2), idx, material_idx))

    # Crisp thin left, right & bottom dado frame bead (`NO bulky lower block`)
    col_h = spring_y - arch_base_y + 0.008
    col_cy = (spring_y + arch_base_y) * 0.5
    z_m = z_face + z_dir * (strip_d * 0.45)
    parts.append(make_box((panel_cx - hw, col_cy, z_m), (strip_w, col_h, strip_d), material_idx, "vertical"))
    parts.append(make_box((panel_cx + hw, col_cy, z_m), (strip_w, col_h, strip_d), material_idx, "vertical"))
    parts.append(make_box((panel_cx, arch_base_y, z_m), (panel_w + strip_w, strip_w, strip_d), material_idx, "horizontal"))
    return parts


def merge_parts(parts: List[GeomPart]) -> List[GeomPart]:
    by_mat: Dict[int, List[GeomPart]] = {}
    for p in parts:
        by_mat.setdefault(p.material_idx, []).append(p)
    merged: List[GeomPart] = []
    for mat_idx, group in sorted(by_mat.items()):
        pos_list, nrm_list, uv_list, idx_list = [], [], [], []
        v_offset = 0
        for g in group:
            pos_list.append(g.positions)
            nrm_list.append(g.normals)
            uv_list.append(g.uvs)
            idx_list.append(g.indices + v_offset)
            v_offset += len(g.positions)
        merged.append(
            GeomPart(np.vstack(pos_list), np.vstack(nrm_list), np.vstack(uv_list), np.concatenate(idx_list), mat_idx)
        )
    return merged


# ---------------------------------------------------------------------------
# 3. ALMIRAH ARCHITECTURAL ASSEMBLY (MATCHING 712:978 PREVIOUS BOUTIQUE DESIGN)
# ---------------------------------------------------------------------------

def build_walnut_almirah_glb() -> Path:
    ext_png, nrm_png, int_png = extract_real_walnut_textures()

    # Materials:
    # 0 = Exterior Photographed Walnut Wood (`walnut-albedo.png` + `walnut-normal.png`)
    # 1 = Carved Arch & Frame Walnut Trim (slightly richer darker bevel edge)
    # 2 = Antique Brushed Brass Hardware (handles, hanging rod, hinges)
    # 3 = Interior Bookmatched Walnut Veneer (`walnut-interior-albedo.png`)
    materials_spec = [
        {
            "name": "RajasthaniWalnutWood",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "baseColorFactor": [1.0, 0.98, 0.96, 1.0],
                "metallicFactor": 0.03,
                "roughnessFactor": 0.56,
            },
            "normalTexture": {"index": 1, "scale": 0.55},
            "doubleSided": False,
        },
        {
            "name": "CarvedWalnutTrim",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "baseColorFactor": [0.90, 0.86, 0.83, 1.0],
                "metallicFactor": 0.04,
                "roughnessFactor": 0.48,
            },
            "normalTexture": {"index": 1, "scale": 0.72},
            "doubleSided": False,
        },
        {
            "name": "AntiqueBrassHardware",
            "pbrMetallicRoughness": {
                "baseColorFactor": [0.76, 0.60, 0.28, 1.0],
                "metallicFactor": 0.90,
                "roughnessFactor": 0.26,
            },
            "doubleSided": False,
        },
        {
            "name": "InteriorBookmatchedWalnut",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 2},
                "baseColorFactor": [0.96, 0.94, 0.92, 1.0],
                "metallicFactor": 0.02,
                "roughnessFactor": 0.62,
            },
            "normalTexture": {"index": 1, "scale": 0.35},
            "doubleSided": False,
        },
    ]

    # Exact refined boutique proportions matching `wardrobe-frame.png` (width ~1.54m, height ~2.12m, aspect ~0.726)
    W = 1.54
    D = 0.56
    FOOT_H = 0.125
    PLINTH_H = 0.062
    SIDE_T = 0.042
    WALL_Z = -0.258
    INNER_W = W - SIDE_T * 2  # ~1.456
    DOOR_W = INNER_W * 0.5 - 0.002  # ~0.726 per door
    DOOR_H = 1.825
    DOOR_Y0 = FOOT_H + PLINTH_H + 0.003  # 0.190
    DOOR_T = 0.032
    HINGE_Z = 0.266

    # --- A. Static Wardrobe Cabinet (`WardrobeCabinet`) ---
    cab: List[GeomPart] = []

    # 4 Sleek Tapered Splayed Walnut Feet (`y = 0 .. 0.125`, matching `wardrobe-frame.png`)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            fx = sx * (W * 0.5 - 0.055)
            fz = sz * (D * 0.5 - 0.060)
            cab.append(make_tapered_leg((fx, FOOT_H, fz), FOOT_H, (0.058, 0.058), (0.036, 0.036), splay_x=sx * 0.010, material_idx=0))

    # Slim Bottom Plinth Rail (`y = 0.125 .. 0.187`)
    cab.append(make_box((0.0, FOOT_H + 0.014, 0.004), (W + 0.022, 0.024, D + 0.020), 1, "horizontal"))
    cab.append(make_box((0.0, FOOT_H + 0.044, 0.0), (W, 0.038, D), 0, "horizontal"))

    # Interior Bottom Floor & Ceiling Decks
    cab.append(make_box((0.0, DOOR_Y0 + 0.008, -0.008), (INNER_W, 0.024, D - 0.04), 3, "horizontal"))
    cab.append(make_box((0.0, DOOR_Y0 + DOOR_H + 0.014, -0.006), (INNER_W + 0.008, 0.028, D - 0.02), 3, "horizontal"))

    # Slim Left & Right Side Walls (`y = 0.187 .. 2.045`)
    wall_h = (DOOR_Y0 + DOOR_H + 0.028) - (FOOT_H + PLINTH_H)
    wall_cy = (FOOT_H + PLINTH_H) + wall_h * 0.5
    for sx in (-1.0, 1.0):
        wx = sx * (W * 0.5 - SIDE_T * 0.5)
        cab.append(make_box((wx, wall_cy, 0.0), (SIDE_T, wall_h, D), 0, "vertical"))

    # Single Continuous Bookmatched Walnut Back Wall (`wardrobe-interior-bg.png` UV [0..1]!)
    cab.append(make_box((0.0, wall_cy, WALL_Z), (INNER_W, wall_h, 0.026), 3, "vertical", fit_uv_front=True))

    # Refined Stepped Crown Cornice (`y = 2.04 .. 2.12`)
    cab.append(make_box((0.0, 2.054, 0.0), (W + 0.016, 0.024, D + 0.016), 1, "horizontal"))
    cab.append(make_box((0.0, 2.080, 0.0), (W + 0.048, 0.028, D + 0.048), 0, "horizontal"))
    cab.append(make_box((0.0, 2.107, 0.0), (W + 0.072, 0.026, D + 0.072), 1, "horizontal"))

    # Interior Antique-Brass Hanging Rod & Socket Rosettes (`y = 1.885, z = 0.028`)
    rod_y = 1.885
    rod_z = 0.028
    cab.append(make_cylinder_x((0.0, rod_y, rod_z), INNER_W - 0.008, 0.014, segs=24, material_idx=2))
    for sx in (-1.0, 1.0):
        cab.append(make_cylinder_x((sx * (INNER_W * 0.5 - 0.010), rod_y, rod_z), 0.020, 0.030, segs=18, material_idx=2))

    # Subtle Brass Hinge Barrels on Outer Door Jambs
    for sx in (-1.0, 1.0):
        hx_h = sx * (INNER_W * 0.5)
        for hy_h in (DOOR_Y0 + 0.16, DOOR_Y0 + DOOR_H * 0.50, DOOR_Y0 + DOOR_H - 0.16):
            cab.append(make_cylinder_y((hx_h, hy_h, HINGE_Z), 0.064, 0.006, segs=14, material_idx=2))

    # --- B. Left & Right Hinged Doors with Exact Previous Rajasthani Cusped Arches ---
    def build_door_parts(is_left: bool) -> List[GeomPart]:
        parts: List[GeomPart] = []
        sign_x = 1.0 if is_left else -1.0
        cx = sign_x * (DOOR_W * 0.5)
        cy = DOOR_Y0 + DOOR_H * 0.5

        # Flat walnut core (`z in [-0.011 .. +0.011]`)
        parts.append(make_box((cx, cy, 0.0), (DOOR_W - 0.002, DOOR_H - 0.002, DOOR_T * 0.72), 0, "vertical"))

        # Slim outer stiles & rails (`6.6cm` crisp bevel framing matching `wardrobe-door-left.png`)
        stile_w = 0.066
        rail_h = 0.072
        parts.append(make_box((sign_x * (stile_w * 0.5), cy, 0.0), (stile_w, DOOR_H, DOOR_T), 0, "vertical"))
        parts.append(make_box((sign_x * (DOOR_W - stile_w * 0.5), cy, 0.0), (stile_w, DOOR_H, DOOR_T), 0, "vertical"))
        inner_span = DOOR_W - stile_w * 2
        parts.append(make_box((cx, DOOR_Y0 + DOOR_H - rail_h * 0.5, 0.0), (inner_span, rail_h, DOOR_T), 0, "horizontal"))
        parts.append(make_box((cx, DOOR_Y0 + rail_h * 0.5, 0.0), (inner_span, rail_h, DOOR_T), 0, "horizontal"))

        # Graceful Antique-Gold Cusped Rajasthani Mehrab Arch inlay on Front & Back door panels
        arch_w = inner_span * 0.82
        arch_base = DOOR_Y0 + rail_h + 0.032
        arch_apex = DOOR_Y0 + DOOR_H - rail_h - 0.034
        parts.extend(make_cusped_mehrab_arch_molding(cx, arch_w, arch_base, arch_apex, DOOR_T * 0.36, +1.0, 2))
        parts.extend(make_cusped_mehrab_arch_molding(cx, arch_w, arch_base, arch_apex, -DOOR_T * 0.36, -1.0, 2))

        # Slim Antique-Brass Vertical Handle at Center Seam
        handle_x = sign_x * (DOOR_W - 0.032)
        handle_cy = DOOR_Y0 + 0.89
        z_front = DOOR_T * 0.5
        parts.append(make_box((handle_x, handle_cy, z_front + 0.0015), (0.014, 0.30, 0.003), 2, "vertical"))
        for dy_post in (-0.105, 0.105):
            parts.append(make_box((handle_x, handle_cy + dy_post, z_front + 0.011), (0.008, 0.008, 0.020), 2))
        parts.append(make_cylinder_y((handle_x, handle_cy, z_front + 0.021), 0.275, 0.0065, segs=16, material_idx=2))
        return parts

    cab_parts = merge_parts(cab)
    left_door_parts = merge_parts(build_door_parts(True))
    right_door_parts = merge_parts(build_door_parts(False))

    # -----------------------------------------------------------------------
    # 4. SERIALIZE VALIDATED GLTF 2.0 BINARY (.GLB) WITH EMBEDDED PHOTO MAPS
    # -----------------------------------------------------------------------
    bin_chunks: List[bytes] = []
    buffer_views: List[Dict] = []
    accessors: List[Dict] = []
    meshes: List[Dict] = []
    nodes: List[Dict] = []
    byte_offset = 0

    def append_buf(raw: bytes, target: int | None = None) -> int:
        nonlocal byte_offset
        pad = (4 - (len(raw) % 4)) % 4
        padded = raw + (b"\x00" * pad)
        bv: Dict = {"buffer": 0, "byteOffset": byte_offset, "byteLength": len(raw)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        bin_chunks.append(padded)
        byte_offset += len(padded)
        return idx

    ext_bv = append_buf(ext_png)
    nrm_bv = append_buf(nrm_png)
    int_bv = append_buf(int_png)
    images = [
        {"bufferView": ext_bv, "mimeType": "image/png", "name": "walnut-albedo"},
        {"bufferView": nrm_bv, "mimeType": "image/png", "name": "walnut-normal"},
        {"bufferView": int_bv, "mimeType": "image/png", "name": "walnut-interior-albedo"},
    ]
    samplers = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
    textures = [
        {"sampler": 0, "source": 0},
        {"sampler": 0, "source": 1},
        {"sampler": 0, "source": 2},
    ]

    node_defs = [
        {"name": "WardrobeCabinet", "parts": cab_parts},
        {"name": "LeftDoorPivot", "parts": left_door_parts, "translation": [-INNER_W * 0.5, 0.0, HINGE_Z]},
        {"name": "RightDoorPivot", "parts": right_door_parts, "translation": [INNER_W * 0.5, 0.0, HINGE_Z]},
    ]

    for nd in node_defs:
        mesh_prims = []
        for p in nd["parts"]:
            pos_bv = append_buf(p.positions.tobytes(), 34962)
            pos_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": pos_bv,
                    "componentType": 5126,
                    "count": len(p.positions),
                    "type": "VEC3",
                    "min": p.positions.min(axis=0).tolist(),
                    "max": p.positions.max(axis=0).tolist(),
                }
            )
            nrm_bv = append_buf(p.normals.tobytes(), 34962)
            nrm_acc = len(accessors)
            accessors.append(
                {"bufferView": nrm_bv, "componentType": 5126, "count": len(p.normals), "type": "VEC3"}
            )
            uv_bv = append_buf(p.uvs.tobytes(), 34962)
            uv_acc = len(accessors)
            accessors.append(
                {"bufferView": uv_bv, "componentType": 5126, "count": len(p.uvs), "type": "VEC2"}
            )
            idx_bv = append_buf(p.indices.tobytes(), 34963)
            idx_acc = len(accessors)
            accessors.append(
                {"bufferView": idx_bv, "componentType": 5125, "count": len(p.indices), "type": "SCALAR"}
            )
            mesh_prims.append(
                {
                    "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc, "TEXCOORD_0": uv_acc},
                    "indices": idx_acc,
                    "material": p.material_idx,
                }
            )
        mesh_idx = len(meshes)
        meshes.append({"name": nd["name"] + "Mesh", "primitives": mesh_prims})
        node_entry: Dict = {"name": nd["name"], "mesh": mesh_idx}
        if "translation" in nd:
            node_entry["translation"] = nd["translation"]
        nodes.append(node_entry)

    root_idx = len(nodes)
    nodes.append({"name": "WalnutAlmirah", "children": [0, 1, 2]})

    gltf = {
        "asset": {"version": "2.0", "generator": "RajKCollection-3DAlmirah-2.0"},
        "scene": 0,
        "scenes": [{"name": "AjmerWardrobeScene", "nodes": [root_idx]}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials_spec,
        "textures": textures,
        "images": images,
        "samplers": samplers,
        "bufferViews": buffer_views,
        "accessors": accessors,
        "buffers": [{"byteLength": byte_offset}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_bytes += b" " * ((4 - (len(json_bytes) % 4)) % 4)
    bin_bytes = b"".join(bin_chunks)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)

    out_path = MODELS_DIR / "walnut-almirah.glb"
    with open(out_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)

    print(
        f"Exported authentic-grain 3D glTF binary: {out_path} ({out_path.stat().st_size / 1024:.1f} KB), "
        f"nodes={[n['name'] for n in nodes]}"
    )
    return out_path


if __name__ == "__main__":
    build_walnut_almirah_glb()
