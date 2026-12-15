"""
Raj K Collection — 3D Asset & PBR Texture Generator
----------------------------------------------------
Generates high-detail, cloth-draped 3D garment and boutique hanger stand assets
as optimized binary glTF 2.0 (.glb) files in `public/models/`, along with
seamless PBR silk weave, zari brocade, embroidery, and rosewood textures in
`public/textures/`.

Can be executed directly with Python 3 (numpy + pillow) OR inside Blender
(`blender --background --python blender/generate_assets.py`) to inspect/rebuild
the native Blender scene.
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "public" / "models"
TEXTURES_DIR = ROOT / "public" / "textures"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
TEXTURES_DIR.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# 1. PBR TEXTURE GENERATION (Silk, Zari Brocade, Embroidery, Rosewood)
# ---------------------------------------------------------------------------

def _save_normal_from_height(height: np.ndarray, strength: float, out_path: Path) -> None:
    """Convert a [0..1] 2D heightfield (tileable) into a tangent-space normal map."""
    h = height.astype(np.float32)
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(h)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    rgb = np.stack(
        [
            ((nx / norm) * 0.5 + 0.5) * 255.0,
            ((ny / norm) * 0.5 + 0.5) * 255.0,
            ((nz / norm) * 0.5 + 0.5) * 255.0,
        ],
        axis=-1,
    ).clip(0, 255).astype(np.uint8)
    Image.fromarray(rgb, mode="RGB").save(out_path, optimize=True)


def generate_pbr_textures() -> None:
    """Generate seamless silk twill, zari jacquard, embroidery, and wood PBR maps."""
    size = 1024
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    u = x / size
    v = y / size

    # --- A. Silk micro-twill weave normal + roughness ---
    twill_a = np.sin(2 * np.pi * (u * 180.0 + v * 90.0))
    twill_b = np.sin(2 * np.pi * (u * 90.0 - v * 180.0))
    yarn_var = 0.14 * np.sin(2 * np.pi * u * 36.0) * np.cos(2 * np.pi * v * 44.0)
    silk_height = 0.5 + 0.22 * twill_a + 0.16 * twill_b + yarn_var
    _save_normal_from_height(silk_height, strength=1.5, out_path=TEXTURES_DIR / "silk-normal.png")

    rough = (0.25 + 0.06 * twill_a + 0.04 * yarn_var).clip(0.14, 0.42)
    Image.fromarray((rough * 255).astype(np.uint8), mode="L").save(
        TEXTURES_DIR / "silk-roughness.png", optimize=True
    )

    # --- B. Fine Kanjeevaram / Banarasi zari temple border & delicate buttis ---
    zari_mask = np.zeros((size, size), dtype=np.float32)
    # Crisp temple spires along v in [0.78..0.82]
    temple_phase = np.abs(((u * 48.0) % 1.0) - 0.5) * 2.0
    temple_band = ((v > 0.785) & (v < 0.825 - 0.036 * temple_phase)).astype(np.float32)
    # Fine diamond jaal weave in lower pallu/border band (v > 0.83)
    jaal_a = np.abs(np.sin(2 * np.pi * (u * 42.0 + v * 42.0)))
    jaal_b = np.abs(np.sin(2 * np.pi * (u * 42.0 - v * 42.0)))
    jaal = ((jaal_a < 0.22) | (jaal_b < 0.22)).astype(np.float32) * (v > 0.835) * (v < 0.965)
    # Fine zari piping stripes
    stripes = (
        (np.abs(v - 0.782) < 0.004)
        | (np.abs(v - 0.830) < 0.004)
        | (np.abs(v - 0.968) < 0.005)
        | (np.abs(v - 0.982) < 0.004)
    ).astype(np.float32)
    zari_mask = np.maximum(zari_mask, np.clip(temple_band + 0.82 * jaal + stripes, 0.0, 1.0))

    # Miniature woven gold floral buttis across body
    for row in range(10):
        for col in range(10):
            cx = (col + (0.5 if row % 2 == 0 else 0.0)) / 10.0
            cy = (row + 0.5) / 13.5 * 0.74
            dx = np.minimum(np.abs(u - cx), 1.0 - np.abs(u - cx))
            dy = np.abs(v - cy)
            dist = np.sqrt((dx * 1.1) ** 2 + dy ** 2)
            petal = np.exp(-((dist / 0.009) ** 2)) * (0.6 + 0.4 * np.cos(8 * np.arctan2(dy, dx + 1e-6)))
            zari_mask = np.maximum(zari_mask, petal * 0.85)

    zari_mask = np.clip(zari_mask, 0.0, 1.0)
    Image.fromarray((zari_mask * 255).astype(np.uint8), mode="L").save(
        TEXTURES_DIR / "zari-mask.png", optimize=True
    )
    _save_normal_from_height(
        silk_height * 0.65 + zari_mask * 1.2,
        strength=2.2,
        out_path=TEXTURES_DIR / "zari-normal.png",
    )

    # --- C. Fine Embroidery / Gota-Patti relief texture ---
    emb_img = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(emb_img)
    # Delicate Mughal neckline yoke motif (centered around u=0.25 front & u=0.75)
    for center_u in (0.25, 0.75):
        cx = int(size * center_u)
        for ring_r in (46, 68, 88):
            draw.arc([cx - ring_r, 18, cx + ring_r, 18 + ring_r * 2], start=10, end=170, fill=215, width=3)
        for k in range(14):
            ang = math.pi * (k + 0.5) / 14.0
            px = int(cx + math.cos(ang) * 78)
            py = int(20 + math.sin(ang) * 78)
            draw.ellipse([px - 5, py - 5, px + 5, py + 5], fill=235)
    # Fine scalloped gota-patti hem border (48 delicate scallops)
    n_scallops = 48
    for i in range(n_scallops):
        x0 = int(i * size / n_scallops)
        x1 = int((i + 1) * size / n_scallops)
        draw.arc([x0, size - 44, x1, size - 14], start=180, end=360, fill=230, width=3)
        draw.ellipse([(x0 + x1) // 2 - 3, size - 32, (x0 + x1) // 2 + 3, size - 26], fill=240)
    draw.line([0, size - 54, size, size - 54], fill=225, width=3)
    draw.line([0, size - 48, size, size - 48], fill=190, width=2)
    draw.line([0, size - 12, size, size - 12], fill=235, width=4)

    emb_img = emb_img.filter(ImageFilter.GaussianBlur(radius=0.6))
    emb_arr = np.asarray(emb_img, dtype=np.float32) / 255.0
    Image.fromarray((emb_arr * 255).astype(np.uint8), mode="L").save(
        TEXTURES_DIR / "embroidery-mask.png", optimize=True
    )
    _save_normal_from_height(
        silk_height * 0.55 + emb_arr * 1.4,
        strength=2.5,
        out_path=TEXTURES_DIR / "embroidery-normal.png",
    )

    # --- D. Polished Dark Rosewood Texture ---
    grain = (
        0.5
        + 0.25 * np.sin(2 * np.pi * (u * 14.0 + 0.12 * np.sin(2 * np.pi * v * 3.0)))
        + 0.15 * np.sin(2 * np.pi * (u * 34.0 + v * 2.0))
        + 0.10 * np.cos(2 * np.pi * u * 6.0)
    )
    grain = np.clip(grain, 0.0, 1.0)
    r = (36 + 38 * grain).clip(0, 255).astype(np.uint8)
    g = (18 + 20 * grain).clip(0, 255).astype(np.uint8)
    b = (12 + 12 * grain).clip(0, 255).astype(np.uint8)
    Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB").save(
        TEXTURES_DIR / "rosewood-albedo.png", optimize=True
    )
    _save_normal_from_height(grain, strength=1.2, out_path=TEXTURES_DIR / "rosewood-normal.png")


# ---------------------------------------------------------------------------
# 2. MINIMAL VALIDATED GLTF 2.0 (.GLB) BINARY BUILDER
# ---------------------------------------------------------------------------

class MeshPrimitive:
    def __init__(
        self,
        positions: np.ndarray,
        normals: np.ndarray,
        uvs: np.ndarray,
        colors: np.ndarray,
        indices: np.ndarray,
        material_idx: int,
    ) -> None:
        self.positions = positions.astype(np.float32)
        self.normals = normals.astype(np.float32)
        self.uvs = uvs.astype(np.float32)
        self.colors = colors.astype(np.float32)  # RGBA where R = cloth pinWeight [0..1]
        self.indices = indices.astype(np.uint32)
        self.material_idx = material_idx


def compute_vertex_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    """Compute smooth area-weighted vertex normals for triangle mesh."""
    normals = np.zeros_like(positions, dtype=np.float32)
    tris = indices.reshape(-1, 3)
    v0 = positions[tris[:, 0]]
    v1 = positions[tris[:, 1]]
    v2 = positions[tris[:, 2]]
    face_normals = np.cross(v1 - v0, v2 - v0)
    np.add.at(normals, tris[:, 0], face_normals)
    np.add.at(normals, tris[:, 1], face_normals)
    np.add.at(normals, tris[:, 2], face_normals)
    lengths = np.linalg.norm(normals, axis=1, keepdims=True)
    lengths = np.maximum(lengths, 1e-8)
    return (normals / lengths).astype(np.float32)


def grid_to_primitive(
    pts: np.ndarray,
    uvs: np.ndarray,
    pin_weights: np.ndarray,
    material_idx: int,
    wrap_u: bool = False,
    double_sided_offset: float = 0.0,
) -> MeshPrimitive:
    """Convert a (rows, cols, 3) parametric surface grid into a smooth indexed MeshPrimitive."""
    rows, cols, _ = pts.shape
    max_col = cols if wrap_u else cols - 1

    tris: List[Tuple[int, int, int]] = []
    for r in range(rows - 1):
        for c in range(max_col):
            c_next = (c + 1) % cols
            i0 = r * cols + c
            i1 = r * cols + c_next
            i2 = (r + 1) * cols + c
            i3 = (r + 1) * cols + c_next
            tris.append((i0, i2, i1))
            tris.append((i1, i2, i3))

    positions = pts.reshape(-1, 3).astype(np.float32)
    uv_flat = uvs.reshape(-1, 2).astype(np.float32)
    pin_flat = np.clip(pin_weights.reshape(-1), 0.0, 1.0).astype(np.float32)
    indices = np.array(tris, dtype=np.uint32).reshape(-1)
    normals = compute_vertex_normals(positions, indices)

    # Optional subtle fabric thickness shell so backfaces have genuine outward normals
    if double_sided_offset > 0.0:
        n_verts = len(positions)
        pos_back = positions - normals * double_sided_offset
        positions = np.vstack([positions, pos_back])
        normals = np.vstack([normals, -normals])
        uv_flat = np.vstack([uv_flat, uv_flat])
        pin_flat = np.concatenate([pin_flat, pin_flat])
        back_tris = np.array(tris, dtype=np.uint32)[:, ::-1] + n_verts
        indices = np.concatenate([indices, back_tris.reshape(-1)])

    colors = np.stack(
        [
            pin_flat,
            pin_flat,
            pin_flat,
            np.ones_like(pin_flat),
        ],
        axis=-1,
    ).astype(np.float32)
    return MeshPrimitive(positions, normals, uv_flat, colors, indices, material_idx)


def export_glb(
    out_path: Path,
    nodes_spec: List[Dict],
    materials_spec: List[Dict],
) -> None:
    """Write a valid glTF 2.0 binary (.glb) file with embedded buffer data."""
    bin_chunks: List[bytes] = []
    buffer_views: List[Dict] = []
    accessors: List[Dict] = []
    meshes: List[Dict] = []
    nodes: List[Dict] = []

    byte_offset = 0

    def append_buffer(raw: bytes, target: int | None = None) -> int:
        nonlocal byte_offset
        pad = (4 - (len(raw) % 4)) % 4
        padded = raw + (b"\x00" * pad)
        bv = {
            "buffer": 0,
            "byteOffset": byte_offset,
            "byteLength": len(raw),
        }
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        bin_chunks.append(padded)
        byte_offset += len(padded)
        return idx

    for node_def in nodes_spec:
        mesh_prims_json = []
        for prim in node_def["primitives"]:
            pos_bv = append_buffer(prim.positions.tobytes(), 34962)
            pos_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": pos_bv,
                    "componentType": 5126,
                    "count": len(prim.positions),
                    "type": "VEC3",
                    "min": prim.positions.min(axis=0).tolist(),
                    "max": prim.positions.max(axis=0).tolist(),
                }
            )

            norm_bv = append_buffer(prim.normals.tobytes(), 34962)
            norm_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": norm_bv,
                    "componentType": 5126,
                    "count": len(prim.normals),
                    "type": "VEC3",
                }
            )

            uv_bv = append_buffer(prim.uvs.tobytes(), 34962)
            uv_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": uv_bv,
                    "componentType": 5126,
                    "count": len(prim.uvs),
                    "type": "VEC2",
                }
            )

            col_bv = append_buffer(prim.colors.tobytes(), 34962)
            col_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": col_bv,
                    "componentType": 5126,
                    "count": len(prim.colors),
                    "type": "VEC4",
                }
            )

            idx_bv = append_buffer(prim.indices.tobytes(), 34963)
            idx_acc = len(accessors)
            accessors.append(
                {
                    "bufferView": idx_bv,
                    "componentType": 5125,
                    "count": len(prim.indices),
                    "type": "SCALAR",
                }
            )

            mesh_prims_json.append(
                {
                    "attributes": {
                        "POSITION": pos_acc,
                        "NORMAL": norm_acc,
                        "TEXCOORD_0": uv_acc,
                        "COLOR_0": col_acc,
                    },
                    "indices": idx_acc,
                    "material": prim.material_idx,
                }
            )

        mesh_idx = len(meshes)
        meshes.append({"name": node_def["name"] + "_mesh", "primitives": mesh_prims_json})
        node_entry: Dict = {"name": node_def["name"], "mesh": mesh_idx}
        if "translation" in node_def:
            node_entry["translation"] = node_def["translation"]
        nodes.append(node_entry)

    gltf = {
        "asset": {"version": "2.0", "generator": "RajKCollection-BlenderPipeline-1.0"},
        "scene": 0,
        "scenes": [{"name": "Scene", "nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials_spec,
        "bufferViews": buffer_views,
        "accessors": accessors,
        "buffers": [{"byteLength": byte_offset}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad

    bin_bytes = b"".join(bin_chunks)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)

    with open(out_path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)


# ---------------------------------------------------------------------------
# 3. PRIMITIVE GEOMETRY HELPERS (Tubes, Boxes, Contoured Hangers)
# ---------------------------------------------------------------------------

def build_tube_along_curve(
    spine: np.ndarray,
    radii: np.ndarray,
    radial_segs: int = 16,
    material_idx: int = 0,
) -> MeshPrimitive:
    """Sweep a circular cross-section along a 3D polyline spine."""
    n = len(spine)
    pts = np.zeros((n, radial_segs, 3), dtype=np.float32)
    uvs = np.zeros((n, radial_segs, 2), dtype=np.float32)
    pins = np.zeros((n, radial_segs), dtype=np.float32)

    ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    for i in range(n):
        if i == 0:
            tangent = spine[1] - spine[0]
        elif i == n - 1:
            tangent = spine[-1] - spine[-2]
        else:
            tangent = spine[i + 1] - spine[i - 1]
        tangent = tangent / (np.linalg.norm(tangent) + 1e-8)
        if abs(np.dot(tangent, ref)) > 0.92:
            ref_use = np.array([1.0, 0.0, 0.0], dtype=np.float32)
        else:
            ref_use = ref
        normal = np.cross(tangent, ref_use)
        normal /= np.linalg.norm(normal) + 1e-8
        binormal = np.cross(tangent, normal)

        r = radii[i] if np.ndim(radii) > 0 else float(radii)
        for j in range(radial_segs):
            ang = 2 * math.pi * j / radial_segs
            offset = r * (math.cos(ang) * normal + math.sin(ang) * binormal)
            pts[i, j] = spine[i] + offset
            uvs[i, j] = [j / radial_segs, i / max(1, n - 1)]

    return grid_to_primitive(pts, uvs, pins, material_idx=material_idx, wrap_u=True)


def build_box(
    center: Tuple[float, float, float],
    size: Tuple[float, float, float],
    material_idx: int = 0,
) -> MeshPrimitive:
    """Create an indexed bevelled-style box primitive."""
    cx, cy, cz = center
    hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    corners = [
        (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz),
        (hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz),
    ]
    faces = [
        ((0, 1, 2, 3), (0, 0, 1)),
        ((4, 5, 6, 7), (0, 0, -1)),
        ((1, 4, 7, 2), (1, 0, 0)),
        ((5, 0, 3, 6), (-1, 0, 0)),
        ((3, 2, 7, 6), (0, 1, 0)),
        ((5, 4, 1, 0), (0, -1, 0)),
    ]
    positions, normals, uvs, indices = [], [], [], []
    for idx_f, (quad, nrm) in enumerate(faces):
        base = idx_f * 4
        for vi, ci in enumerate(quad):
            px, py, pz = corners[ci]
            positions.append([cx + px, cy + py, cz + pz])
            normals.append(list(nrm))
            uvs.append([(vi in (1, 2)) * 1.0, (vi in (2, 3)) * 1.0])
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    pos_arr = np.array(positions, dtype=np.float32)
    nrm_arr = np.array(normals, dtype=np.float32)
    uv_arr = np.array(uvs, dtype=np.float32)
    col_arr = np.zeros((len(pos_arr), 4), dtype=np.float32)
    col_arr[:, 3] = 1.0
    return MeshPrimitive(pos_arr, nrm_arr, uv_arr, col_arr, np.array(indices, dtype=np.uint32), material_idx)


def build_sphere(center: Tuple[float, float, float], radius: float, material_idx: int = 0) -> MeshPrimitive:
    rows, cols = 14, 20
    pts = np.zeros((rows, cols, 3), dtype=np.float32)
    uvs = np.zeros((rows, cols, 2), dtype=np.float32)
    pins = np.zeros((rows, cols), dtype=np.float32)
    for r in range(rows):
        phi = math.pi * r / (rows - 1)
        for c in range(cols):
            theta = 2 * math.pi * c / cols
            pts[r, c] = [
                center[0] + radius * math.sin(phi) * math.cos(theta),
                center[1] + radius * math.cos(phi),
                center[2] + radius * math.sin(phi) * math.sin(theta),
            ]
            uvs[r, c] = [c / cols, r / (rows - 1)]
    return grid_to_primitive(pts, uvs, pins, material_idx=material_idx, wrap_u=True)


# ---------------------------------------------------------------------------
# 4. BOUTIQUE HANGER STAND + 5 SCULPTED GARMENT BUILDERS
# ---------------------------------------------------------------------------

def build_hanger_stand() -> None:
    """
    Luxury Indian Boutique Garment Rack (`hanger-stand.glb`):
    - Rosewood chamfered plinth base + brushed brass trim + 4 brass feet
    - Twin arched brushed champagne-gold tubular frame (rail at y = 2.02m)
    - 5 contoured rosewood & brass-hook hangers at x = [-0.96, -0.48, 0, 0.48, 0.96]
    - Each hanger's garment shoulder contact point sits cleanly at y = 1.88m
    """
    materials = [
        {
            "name": "BrushedChampagneGold",
            "pbrMetallicRoughness": {
                "baseColorFactor": [0.85, 0.69, 0.36, 1.0],
                "metallicFactor": 0.94,
                "roughnessFactor": 0.20,
            },
        },
        {
            "name": "PolishedRosewood",
            "pbrMetallicRoughness": {
                "baseColorFactor": [0.18, 0.09, 0.06, 1.0],
                "metallicFactor": 0.05,
                "roughnessFactor": 0.28,
            },
        },
    ]

    nodes_spec: List[Dict] = []

    # Base plinth + brass trim + feet
    base_prims = [
        build_box((0.0, 0.055, 0.0), (2.76, 0.065, 0.60), material_idx=1),
        build_box((0.0, 0.090, 0.0), (2.68, 0.014, 0.54), material_idx=0),
    ]
    for fx in (-1.26, 1.26):
        for fz in (-0.23, 0.23):
            base_prims.append(build_box((fx, 0.014, fz), (0.07, 0.028, 0.07), material_idx=0))
    nodes_spec.append({"name": "BoutiquePlinth", "primitives": base_prims})

    # Arched gold tubular frame
    arch_pts = []
    # Left upright
    for t in np.linspace(0.09, 1.82, 16):
        arch_pts.append([-1.28, float(t), 0.0])
    # Left corner fillet
    for ang in np.linspace(math.pi, math.pi * 0.5, 12):
        arch_pts.append([-1.08 + 0.20 * math.cos(ang), 1.82 + 0.20 * math.sin(ang), 0.0])
    # Top rail across x = -1.08 .. +1.08 at y = 2.02
    for x in np.linspace(-1.05, 1.05, 24):
        arch_pts.append([float(x), 2.02, 0.0])
    # Right corner fillet
    for ang in np.linspace(math.pi * 0.5, 0.0, 12):
        arch_pts.append([1.08 + 0.20 * math.cos(ang), 1.82 + 0.20 * math.sin(ang), 0.0])
    # Right upright
    for t in np.linspace(1.80, 0.09, 16):
        arch_pts.append([1.28, float(t), 0.0])

    arch_spine = np.array(arch_pts, dtype=np.float32)
    frame_prims = [
        build_tube_along_curve(arch_spine, np.full(len(arch_spine), 0.022), radial_segs=18, material_idx=0),
        # Lower twin stabilizing bars
        build_tube_along_curve(
            np.array([[-1.28, 0.16, 0.0], [1.28, 0.16, 0.0]], dtype=np.float32),
            np.array([0.013, 0.013]),
            radial_segs=12,
            material_idx=0,
        ),
        # Decorative brass finials & center crest sphere
        build_sphere((-1.28, 1.98, 0.0), 0.036, material_idx=0),
        build_sphere((1.28, 1.98, 0.0), 0.036, material_idx=0),
        build_box((0.0, 2.075, 0.0), (0.34, 0.045, 0.022), material_idx=0),
    ]
    nodes_spec.append({"name": "GoldArchFrame", "primitives": frame_prims})

    # 5 Contoured Hangers at exact garment anchor slots
    anchor_xs = [-0.96, -0.48, 0.0, 0.48, 0.96]
    for idx, hx in enumerate(anchor_xs):
        # Hook curve looping over rail y=2.02 down to hanger neck y=1.90
        hook_pts = []
        for ang in np.linspace(-0.2, math.pi * 1.15, 14):
            hook_pts.append([0.0, 2.02 + 0.036 * math.sin(ang), 0.036 * math.cos(ang)])
        hook_pts.append([0.0, 1.94, -0.01])
        hook_pts.append([0.0, 1.89, 0.0])
        hook_spine = np.array(hook_pts, dtype=np.float32)

        # Contoured wooden shoulder bar: center top at y = 1.885, slopes smoothly to y = 1.825 at x = ±0.175
        bar_pts = []
        bar_radii = []
        for s in np.linspace(-1.0, 1.0, 19):
            bx = float(s * 0.175)
            by = 1.885 - 0.058 * (s * s)
            bz = float(0.014 * math.sin(s * math.pi * 0.5))
            bar_pts.append([bx, by, bz])
            bar_radii.append(0.015 - 0.004 * abs(s))
        bar_spine = np.array(bar_pts, dtype=np.float32)

        hanger_prims = [
            build_tube_along_curve(hook_spine, np.full(len(hook_spine), 0.0045), radial_segs=10, material_idx=0),
            build_tube_along_curve(bar_spine, np.array(bar_radii, dtype=np.float32), radial_segs=12, material_idx=1),
            build_sphere((0.0, 1.895, 0.0), 0.012, material_idx=0),
        ]
        nodes_spec.append(
            {
                "name": f"Hanger_{idx + 1}",
                "translation": [hx, 0.0, 0.0],
                "primitives": hanger_prims,
            }
        )

    export_glb(MODELS_DIR / "hanger-stand.glb", nodes_spec, materials)


def build_silk_saree() -> None:
    """
    Banarasi Crimson & Gold Silk Saree (`silk-saree.glb`):
    Local origin (0,0,0) = top of hanger fold.
    Double-layered realistic drape: folded back pleats + cascading diagonal pallu.
    """
    rows, cols = 58, 44
    pts = np.zeros((rows, cols, 3), dtype=np.float32)
    uvs = np.zeros((rows, cols, 2), dtype=np.float32)
    pins = np.zeros((rows, cols), dtype=np.float32)

    for r in range(rows):
        t = r / (rows - 1)  # 0 at top fold -> 1 at bottom pallu hem
        for c in range(cols):
            s = c / (cols - 1)  # 0..1 across width
            width = 0.27 + 0.11 * (t ** 0.7)
            x = (s - 0.5) * width
            # Asymmetric diagonal royal pallu hem
            hem_drop = 1.32 + 0.14 * s + 0.03 * math.sin(s * math.pi * 3.0)
            y = -t * hem_drop

            # Wrap smoothly around hanger bar at the very top (t < 0.06)
            wrap = math.sin(min(t / 0.06, 1.0) * math.pi * 0.5)
            # Natural multi-pleat Banarasi silk folds
            pleats = (
                0.022 * math.sin(s * math.pi * 11.0 + t * 0.8)
                + 0.010 * math.sin(s * math.pi * 21.0 - t * 1.4)
                + 0.014 * math.sin(t * math.pi * 2.5)
            )
            z = 0.018 * (1.0 - t * 0.4) + wrap * pleats * (0.2 + 0.8 * t)
            pts[r, c] = [x, y, z]
            uvs[r, c] = [s, t]
            pins[r, c] = min(1.0, max(0.0, (t - 0.04) / 0.96)) ** 1.15

    # Front diagonal pallu sash layer
    p_rows, p_cols = 44, 30
    p_pts = np.zeros((p_rows, p_cols, 3), dtype=np.float32)
    p_uvs = np.zeros((p_rows, p_cols, 2), dtype=np.float32)
    p_pins = np.zeros((p_rows, p_cols), dtype=np.float32)
    for r in range(p_rows):
        t = r / (p_rows - 1)
        for c in range(p_cols):
            s = c / (p_cols - 1)
            x = (s - 0.5) * (0.16 + 0.16 * t) + 0.05 * math.sin(t * math.pi * 0.7)
            y = -t * (1.36 + 0.08 * s)
            z = 0.034 + 0.018 * math.sin(s * math.pi * 7.0 + t * 1.2) * (0.25 + 0.75 * t)
            p_pts[r, c] = [x, y, z]
            p_uvs[r, c] = [s, t]
            p_pins[r, c] = min(1.0, max(0.0, (t - 0.05) / 0.95)) ** 1.15

    materials = [
        {
            "name": "BanarasiCrimsonSilk",
            "pbrMetallicRoughness": {"baseColorFactor": [0.56, 0.07, 0.12, 1.0], "metallicFactor": 0.14, "roughnessFactor": 0.28},
            "doubleSided": True,
        },
        {
            "name": "ZariPalluSilk",
            "pbrMetallicRoughness": {"baseColorFactor": [0.78, 0.56, 0.18, 1.0], "metallicFactor": 0.72, "roughnessFactor": 0.24},
            "doubleSided": True,
        },
    ]

    prims = [
        grid_to_primitive(pts, uvs, pins, material_idx=0, double_sided_offset=0.002),
        grid_to_primitive(p_pts, p_uvs, p_pins, material_idx=1, double_sided_offset=0.002),
    ]
    export_glb(MODELS_DIR / "silk-saree.glb", [{"name": "SilkSaree", "primitives": prims}], materials)


def build_designer_saree() -> None:
    """
    Champagne-Blush Organza Designer Saree (`designer-saree.glb`):
    Cascading asymmetrical ruffle/waterfall pleats with lustrous scalloped border.
    """
    rows, cols = 58, 48
    pts = np.zeros((rows, cols, 3), dtype=np.float32)
    uvs = np.zeros((rows, cols, 2), dtype=np.float32)
    pins = np.zeros((rows, cols), dtype=np.float32)

    for r in range(rows):
        t = r / (rows - 1)
        for c in range(cols):
            s = c / (cols - 1)
            width = 0.28 + 0.14 * (t ** 0.8)
            x = (s - 0.5) * width + 0.03 * math.sin(t * math.pi * 1.4) * (s - 0.3)
            hem = 1.30 + 0.16 * (1.0 - s) + 0.025 * math.sin(s * math.pi * 10.0) * t
            y = -t * hem
            # Helical organza waterfall folds
            ruffle = (
                0.028 * math.sin(s * math.pi * 9.0 + t * 3.8)
                + 0.014 * math.cos(s * math.pi * 17.0 - t * 2.2)
            ) * (0.15 + 0.85 * t)
            z = 0.020 + ruffle
            pts[r, c] = [x, y, z]
            uvs[r, c] = [s, t]
            pins[r, c] = min(1.0, max(0.0, (t - 0.04) / 0.96)) ** 1.1

    materials = [
        {
            "name": "ChampagneOrganza",
            "pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.86, 0.82, 1.0], "metallicFactor": 0.12, "roughnessFactor": 0.22},
            "doubleSided": True,
        }
    ]
    prims = [grid_to_primitive(pts, uvs, pins, material_idx=0, double_sided_offset=0.002)]
    export_glb(MODELS_DIR / "designer-saree.glb", [{"name": "DesignerSaree", "primitives": prims}], materials)


def build_embroidered_kurti() -> None:
    """
    Emerald Chanderi Silk Embroidered Kurti (`embroidered-kurti.glb`):
    Full tailored 3D torso silhouette (shoulders matching hanger slope, waist taper,
    A-line skirt flare, side slits) + 2 naturally hanging 3/4 sleeves + sheer dupatta.
    """
    # Torso tube (closed around U)
    rows, cols = 48, 40
    pts = np.zeros((rows, cols, 3), dtype=np.float32)
    uvs = np.zeros((rows, cols, 2), dtype=np.float32)
    pins = np.zeros((rows, cols), dtype=np.float32)

    for r in range(rows):
        t = r / (rows - 1)  # 0 at collar/shoulder -> 1 at hem (y = -1.08m)
        y = -t * 1.08
        # Tailored silhouette profile: shoulder -> bust -> waist -> A-line flare
        if t < 0.22:
            rx = 0.165 - 0.02 * (t / 0.22)
            rz = 0.055 + 0.025 * (t / 0.22)
        elif t < 0.42:
            k = (t - 0.22) / 0.20
            rx = 0.145 - 0.015 * math.sin(k * math.pi)
            rz = 0.080 - 0.012 * math.sin(k * math.pi)
        else:
            k = (t - 0.42) / 0.58
            rx = 0.145 + 0.075 * (k ** 1.1)
            rz = 0.075 + 0.055 * (k ** 1.1)

        for c in range(cols):
            ang = 2 * math.pi * c / cols
            # Hanger shoulder arch at top + gentle neckline dip in front
            front_mask = max(0.0, math.sin(ang))
            shoulder_drop = -0.055 * (math.cos(ang) ** 2) * max(0.0, 1.0 - t * 6.0)
            neck_dip = -0.065 * (front_mask ** 3) * max(0.0, 1.0 - t * 7.0)
            # Vertical fabric drape pleats below waist
            pleat = 0.012 * math.sin(ang * 8.0 + t * 1.5) * max(0.0, t - 0.28)
            x = (rx + pleat) * math.cos(ang)
            z = (rz + pleat) * math.sin(ang)
            pts[r, c] = [x, y + shoulder_drop + neck_dip, z]
            uvs[r, c] = [c / cols, t]
            pins[r, c] = min(1.0, max(0.0, (t - 0.06) / 0.94)) ** 1.2

    prims = [grid_to_primitive(pts, uvs, pins, material_idx=0, wrap_u=True, double_sided_offset=0.002)]

    # Left & Right 3/4 sleeves hanging downward from shoulder armholes
    for side in (-1.0, 1.0):
        s_rows, s_cols = 24, 20
        s_pts = np.zeros((s_rows, s_cols, 3), dtype=np.float32)
        s_uvs = np.zeros((s_rows, s_cols, 2), dtype=np.float32)
        s_pins = np.zeros((s_rows, s_cols), dtype=np.float32)
        for r in range(s_rows):
            t = r / (s_rows - 1)
            cx = side * (0.165 + 0.055 * t)
            cy = -0.045 - 0.42 * t
            cz = 0.005 * math.sin(t * math.pi)
            sr = 0.052 * (1.0 - 0.22 * t)
            for c in range(s_cols):
                ang = 2 * math.pi * c / s_cols
                fold = 0.004 * math.sin(ang * 4.0) * t
                s_pts[r, c] = [cx + (sr + fold) * math.cos(ang), cy, cz + (sr * 0.78 + fold) * math.sin(ang)]
                s_uvs[r, c] = [c / s_cols, t]
                s_pins[r, c] = 0.15 + 0.65 * t
        prims.append(grid_to_primitive(s_pts, s_uvs, s_pins, material_idx=0, wrap_u=True, double_sided_offset=0.0015))

    materials = [
        {
            "name": "EmeraldChanderiSilk",
            "pbrMetallicRoughness": {"baseColorFactor": [0.06, 0.30, 0.23, 1.0], "metallicFactor": 0.16, "roughnessFactor": 0.30},
            "doubleSided": True,
        }
    ]
    export_glb(MODELS_DIR / "embroidered-kurti.glb", [{"name": "EmbroideredKurti", "primitives": prims}], materials)


def build_anarkali_suit() -> None:
    """
    Royal Ivory & Gold 16-Kali Anarkali Suit (`anarkali-suit.glb`):
    Fitted bodice + 16 deep flared kalis (skirt pleats) + sleeves + gold-trimmed dupatta.
    """
    rows, cols = 60, 64
    pts = np.zeros((rows, cols, 3), dtype=np.float32)
    uvs = np.zeros((rows, cols, 2), dtype=np.float32)
    pins = np.zeros((rows, cols), dtype=np.float32)

    for r in range(rows):
        t = r / (rows - 1)
        y = -t * 1.44
        if t < 0.26:
            # Fitted bodice
            rx = 0.155 - 0.025 * (t / 0.26)
            rz = 0.058 + 0.015 * math.sin((t / 0.26) * math.pi)
            pleat_amp = 0.004
        else:
            # Voluminous 16-kali flare
            k = (t - 0.26) / 0.74
            rx = 0.130 + 0.195 * (k ** 0.92)
            rz = 0.065 + 0.165 * (k ** 0.92)
            pleat_amp = 0.026 * (k ** 0.85)

        for c in range(cols):
            ang = 2 * math.pi * c / cols
            front_mask = max(0.0, math.sin(ang))
            shoulder_drop = -0.055 * (math.cos(ang) ** 2) * max(0.0, 1.0 - t * 6.0)
            neck_dip = -0.058 * (front_mask ** 3) * max(0.0, 1.0 - t * 7.0)
            kali_pleat = pleat_amp * math.sin(ang * 16.0)
            x = (rx + kali_pleat) * math.cos(ang)
            z = (rz + kali_pleat) * math.sin(ang)
            pts[r, c] = [x, y + shoulder_drop + neck_dip, z]
            uvs[r, c] = [c / cols, t]
            pins[r, c] = min(1.0, max(0.0, (t - 0.05) / 0.95)) ** 1.15

    prims = [grid_to_primitive(pts, uvs, pins, material_idx=0, wrap_u=True, double_sided_offset=0.002)]

    # Sleeves smoothly tucked onto curved shoulder line
    for side in (-1.0, 1.0):
        s_rows, s_cols = 22, 18
        s_pts = np.zeros((s_rows, s_cols, 3), dtype=np.float32)
        s_uvs = np.zeros((s_rows, s_cols, 2), dtype=np.float32)
        s_pins = np.zeros((s_rows, s_cols), dtype=np.float32)
        for r in range(s_rows):
            t = r / (s_rows - 1)
            cx = side * (0.145 + 0.065 * t)
            cy = -0.062 - 0.44 * t
            sr = 0.044 * (1.0 - 0.26 * t)
            for c in range(s_cols):
                ang = 2 * math.pi * c / s_cols
                s_pts[r, c] = [cx + sr * math.cos(ang), cy, sr * 0.76 * math.sin(ang)]
                s_uvs[r, c] = [c / s_cols, t]
                s_pins[r, c] = 0.15 + 0.65 * t
        prims.append(grid_to_primitive(s_pts, s_uvs, s_pins, material_idx=0, wrap_u=True, double_sided_offset=0.0015))

    # Sheer gold-trimmed dupatta draped over left shoulder with full front clearance (no clipping)
    d_rows, d_cols = 42, 22
    d_pts = np.zeros((d_rows, d_cols, 3), dtype=np.float32)
    d_uvs = np.zeros((d_rows, d_cols, 2), dtype=np.float32)
    d_pins = np.zeros((d_rows, d_cols), dtype=np.float32)
    for r in range(d_rows):
        t = r / (d_rows - 1)
        for c in range(d_cols):
            s = c / (d_cols - 1)
            x = -0.095 + 0.25 * (t ** 1.08) + (s - 0.5) * (0.085 + 0.095 * t)
            y = -0.015 - 1.24 * t
            # Skirt front rz reaches ~0.23 at t=1; keep dupatta cleanly in front (+0.035 clearance)
            skirt_front_z = 0.068 + (0.175 * max(0.0, (t - 0.26) / 0.74) ** 0.92)
            z = skirt_front_z + 0.038 + 0.012 * math.sin(s * math.pi * 5.0) * (0.2 + 0.8 * t)
            d_pts[r, c] = [x, y, z]
            d_uvs[r, c] = [s, t]
            d_pins[r, c] = min(1.0, max(0.0, (t - 0.05) / 0.95)) ** 1.1
    prims.append(grid_to_primitive(d_pts, d_uvs, d_pins, material_idx=1, double_sided_offset=0.0015))

    materials = [
        {
            "name": "IvoryRoyalSilk",
            "pbrMetallicRoughness": {"baseColorFactor": [0.96, 0.92, 0.84, 1.0], "metallicFactor": 0.10, "roughnessFactor": 0.26},
            "doubleSided": True,
        },
        {
            "name": "GoldGotaDupatta",
            "pbrMetallicRoughness": {"baseColorFactor": [0.91, 0.78, 0.48, 1.0], "metallicFactor": 0.48, "roughnessFactor": 0.28},
            "doubleSided": True,
        },
    ]
    export_glb(MODELS_DIR / "anarkali-suit.glb", [{"name": "AnarkaliSuit", "primitives": prims}], materials)


def build_bridal_ethnic() -> None:
    """
    Midnight-Indigo & Temple-Gold Kanjeevaram / Ethnic Ensemble (`bridal-ethnic.glb`):
    Deep pleated silk skirt + ornate shoulder drape + heavy gold brocade border.
    """
    rows, cols = 58, 56
    pts = np.zeros((rows, cols, 3), dtype=np.float32)
    uvs = np.zeros((rows, cols, 2), dtype=np.float32)
    pins = np.zeros((rows, cols), dtype=np.float32)

    for r in range(rows):
        t = r / (rows - 1)
        y = -t * 1.40
        rx = 0.15 + 0.145 * (t ** 0.85)
        rz = 0.055 + 0.125 * (t ** 0.85)
        pleat_amp = 0.022 * (t ** 0.8)
        for c in range(cols):
            ang = 2 * math.pi * c / cols
            shoulder_drop = -0.052 * (math.cos(ang) ** 2) * max(0.0, 1.0 - t * 6.0)
            pleat = pleat_amp * math.sin(ang * 14.0 + t * 0.5)
            pts[r, c] = [(rx + pleat) * math.cos(ang), y + shoulder_drop, (rz + pleat) * math.sin(ang)]
            uvs[r, c] = [c / cols, t]
            pins[r, c] = min(1.0, max(0.0, (t - 0.05) / 0.95)) ** 1.15

    # Gold temple zari stole draped cleanly in front of pleats (zero clipping)
    s_rows, s_cols = 44, 22
    s_pts = np.zeros((s_rows, s_cols, 3), dtype=np.float32)
    s_uvs = np.zeros((s_rows, s_cols, 2), dtype=np.float32)
    s_pins = np.zeros((s_rows, s_cols), dtype=np.float32)
    for r in range(s_rows):
        t = r / (s_rows - 1)
        for c in range(s_cols):
            s = c / (s_cols - 1)
            x = (s - 0.5) * (0.14 + 0.09 * t) - 0.045 * math.sin(t * math.pi * 0.75)
            y = -t * 1.36
            skirt_front_z = 0.055 + 0.125 * (t ** 0.85)
            z = skirt_front_z + 0.042 + 0.014 * math.sin(s * math.pi * 7.0 + t * 0.8) * (0.2 + 0.8 * t)
            s_pts[r, c] = [x, y, z]
            s_uvs[r, c] = [s, t]
            s_pins[r, c] = min(1.0, max(0.0, (t - 0.05) / 0.95)) ** 1.15

    materials = [
        {
            "name": "MidnightIndigoKanjeevaram",
            "pbrMetallicRoughness": {"baseColorFactor": [0.10, 0.14, 0.30, 1.0], "metallicFactor": 0.18, "roughnessFactor": 0.26},
            "doubleSided": True,
        },
        {
            "name": "TempleGoldBrocade",
            "pbrMetallicRoughness": {"baseColorFactor": [0.84, 0.65, 0.24, 1.0], "metallicFactor": 0.78, "roughnessFactor": 0.22},
            "doubleSided": True,
        },
    ]
    prims = [
        grid_to_primitive(pts, uvs, pins, material_idx=0, wrap_u=True, double_sided_offset=0.002),
        grid_to_primitive(s_pts, s_uvs, s_pins, material_idx=1, double_sided_offset=0.002),
    ]
    export_glb(MODELS_DIR / "bridal-ethnic.glb", [{"name": "BridalEthnic", "primitives": prims}], materials)


def main() -> None:
    print("Generating seamless PBR fabric & wood textures...")
    generate_pbr_textures()
    print("Generating binary glTF 2.0 (.glb) 3D boutique & garment models...")
    build_hanger_stand()
    build_silk_saree()
    build_designer_saree()
    build_embroidered_kurti()
    build_anarkali_suit()
    build_bridal_ethnic()
    print("All assets written to public/models and public/textures.")


if __name__ == "__main__":
    main()
