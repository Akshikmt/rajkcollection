"""
Converts the user-provided static `wardrobe.glb` (three meshes generated via trimesh:
`wardrobe_front`, `wardrobe_body`, `hardware`) into a rigged, hollow, hinge-openable
binary glTF 2.0 model at `public/models/walnut-almirah.glb` while preserving 100% of
the original textures (`wood_front`, `wood_side`), UV coordinates, walnut colour,
brass hardware, handles, hinges, cornice, legs, and Rajasthani arch details.

Operations performed cleanly:
1. Strips ONLY the closed cover rectangle (`tri 0, 1` of `wardrobe_front` at z=0.253)
   so the interior opens up cleanly without touching the legs, plinth, cornice, or body.
2. Preserves the exact outer cabinet shell (`wardrobe_body` non-door tris + `wardrobe_front`
   cornice/plinth/legs) and lines the hollow interior cavity (`left/right jamb faces`,
   `inner walls`, `inner floor`, `inner ceiling`, `inner back panel`) with the original
   `wood_side` / `wood_front` textures, plus a 3D `brass` hanging rod & end brackets.
3. Splits the left & right door fronts (`wardrobe_front`), door side/back bevels
   (`wardrobe_body`), and brass handles (`hardware`) onto real outer hinge pivots:
   - `LeftDoorPivot`  at `[-0.533, 0.0, 0.264]`
   - `RightDoorPivot` at `[+0.533, 0.0, 0.264]`
   with a clean solid `wood_side` interior back face on each swinging door.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC_GLB = Path(
    r"C:\Users\Raj K Production\.gemini\antigravity\brain\e55de57c-3d9f-49f2-97dd-9bb3db5482f1\.user_uploaded\media_1796734207821_fe228bca.glb"
)
OUT_GLB = ROOT / "public" / "models" / "walnut-almirah.glb"


class Prim:
    def __init__(
        self,
        positions: np.ndarray,
        normals: np.ndarray,
        uvs: np.ndarray,
        indices: np.ndarray,
        mat: int,
    ) -> None:
        self.positions = positions.astype(np.float32)
        self.normals = normals.astype(np.float32)
        self.uvs = uvs.astype(np.float32)
        self.indices = indices.astype(np.uint32)
        self.mat = mat


def flat_shaded_from_tris(
    pos: np.ndarray,
    uv: np.ndarray,
    tri_idx: np.ndarray,
    mat: int,
    origin_offset: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Prim:
    """Expand indexed triangles with crisp flat face normals & preserve original UVs."""
    tri_pos = pos[tri_idx].copy()
    tri_pos[:, :, 0] -= origin_offset[0]
    tri_pos[:, :, 1] -= origin_offset[1]
    tri_pos[:, :, 2] -= origin_offset[2]

    v0, v1, v2 = tri_pos[:, 0], tri_pos[:, 1], tri_pos[:, 2]
    fn = np.cross(v1 - v0, v2 - v0)
    lens = np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-8)
    fn = (fn / lens).astype(np.float32)
    tri_nrm = np.repeat(fn[:, None, :], 3, axis=1)

    tri_uv = uv[tri_idx] if uv is not None else np.zeros((len(tri_idx), 3, 2), dtype=np.float32)
    flat_pos = tri_pos.reshape(-1, 3)
    flat_nrm = tri_nrm.reshape(-1, 3)
    flat_uv = tri_uv.reshape(-1, 2)
    indices = np.arange(len(flat_pos), dtype=np.uint32)
    return Prim(flat_pos, flat_nrm, flat_uv, indices, mat)


def make_uv_quad(
    corners: List[Tuple[float, float, float]],
    uv_rect: Tuple[float, float, float, float],
    normal: Tuple[float, float, float],
    mat: int,
) -> Prim:
    """Create a 2-triangle planar quad with custom UV bounds (u0, v0, u1, v1)."""
    u0, v0, u1, v1 = uv_rect
    pos = np.array(corners, dtype=np.float32)
    nrm = np.tile(np.array(normal, dtype=np.float32), (4, 1))
    uvs = np.array([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], dtype=np.float32)
    idx = np.array([0, 1, 2, 0, 2, 3], dtype=np.uint32)
    return Prim(pos, nrm, uvs, idx, mat)


def make_cylinder_x(
    center: Tuple[float, float, float],
    length: float,
    radius: float,
    segs: int = 24,
    mat: int = 2,
) -> Prim:
    cx, cy, cz = center
    hx = length * 0.5
    positions, normals, uvs, indices = [], [], [], []
    for i in range(segs):
        th0 = 2.0 * math.pi * i / segs
        th1 = 2.0 * math.pi * (i + 1) / segs
        c0, s0 = math.cos(th0), math.sin(th0)
        c1, s1 = math.cos(th1), math.sin(th1)
        p = [
            [cx - hx, cy + radius * c0, cz + radius * s0],
            [cx + hx, cy + radius * c0, cz + radius * s0],
            [cx + hx, cy + radius * c1, cz + radius * s1],
            [cx - hx, cy + radius * c1, cz + radius * s1],
        ]
        n = [[0.0, c0, s0], [0.0, c0, s0], [0.0, c1, s1], [0.0, c1, s1]]
        b = len(positions)
        positions.extend(p)
        normals.extend(n)
        uvs.extend([[0.0, i / segs], [1.0, i / segs], [1.0, (i + 1) / segs], [0.0, (i + 1) / segs]])
        indices.extend([b, b + 1, b + 2, b, b + 2, b + 3])
    return Prim(np.array(positions), np.array(normals), np.array(uvs), np.array(indices), mat)


def merge_prims(prims: List[Prim]) -> List[Prim]:
    by_mat: Dict[int, List[Prim]] = {}
    for p in prims:
        if len(p.positions) == 0:
            continue
        by_mat.setdefault(p.mat, []).append(p)
    out: List[Prim] = []
    for mat_idx, group in sorted(by_mat.items()):
        pos_l, nrm_l, uv_l, idx_l = [], [], [], []
        off = 0
        for g in group:
            pos_l.append(g.positions)
            nrm_l.append(g.normals)
            uv_l.append(g.uvs)
            idx_l.append(g.indices + off)
            off += len(g.positions)
        out.append(Prim(np.vstack(pos_l), np.vstack(nrm_l), np.vstack(uv_l), np.concatenate(idx_l), mat_idx))
    return out


def main() -> None:
    raw = SRC_GLB.read_bytes()
    j_len, _ = struct.unpack("<II", raw[12:20])
    src_gltf = json.loads(raw[20 : 20 + j_len].decode("utf-8"))
    b_len, _ = struct.unpack("<II", raw[20 + j_len : 28 + j_len])
    src_bin = raw[28 + j_len : 28 + j_len + b_len]

    def get_acc(acc_idx: int) -> np.ndarray:
        acc = src_gltf["accessors"][acc_idx]
        bv = src_gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        chunk = src_bin[off : off + bv["byteLength"]]
        cols = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[acc["type"]]
        dt = np.float32 if acc["componentType"] == 5126 else (np.uint32 if acc["componentType"] == 5125 else np.uint16)
        arr = np.frombuffer(chunk, dtype=dt)[: acc["count"] * cols]
        return arr.reshape(acc["count"], cols) if cols > 1 else arr

    # Extract original embedded PNG images verbatim (`0 = wood_front`, `1 = wood_side`)
    src_images_bytes: List[bytes] = []
    for img in src_gltf.get("images", []):
        bv = src_gltf["bufferViews"][img["bufferView"]]
        src_images_bytes.append(src_bin[bv["byteOffset"] : bv["byteOffset"] + bv["byteLength"]])

    # Load all 3 meshes
    m_front = src_gltf["meshes"][0]["primitives"][0]
    m_body = src_gltf["meshes"][1]["primitives"][0]
    m_hw = src_gltf["meshes"][2]["primitives"][0]

    pos_f = get_acc(m_front["attributes"]["POSITION"])
    uv_f = get_acc(m_front["attributes"]["TEXCOORD_0"])
    idx_f = get_acc(m_front["indices"]).reshape(-1, 3)

    pos_b = get_acc(m_body["attributes"]["POSITION"])
    uv_b = get_acc(m_body["attributes"]["TEXCOORD_0"])
    idx_b = get_acc(m_body["indices"]).reshape(-1, 3)

    pos_h = get_acc(m_hw["attributes"]["POSITION"])
    idx_h = get_acc(m_hw["indices"]).reshape(-1, 3)

    # Pivot coordinates matching exact outer door hinge edges of `wardrobe.glb`:
    L_PIVOT = (-0.532, 0.0, 0.264)
    R_PIVOT = (0.532, 0.0, 0.264)

    # 1. Partition `wardrobe_front` (`idx_f`):
    #    - tris 0, 1: sealed cover rectangle at z=0.253 spanning x=[-0.567..0.564] -> DROP to open cavity!
    #    - tris 18, 19 & 22..34: LEFT door front faces
    #    - tris 20, 21 & 35..47: RIGHT door front faces
    #    - tris 2..17: cornice, plinth & legs -> STATIC CABINET!
    f_cab_tris, f_ld_tris, f_rd_tris = [], [], []
    for ti, tri in enumerate(idx_f):
        tp = pos_f[tri]
        mn, mx = tp.min(axis=0), tp.max(axis=0)
        cx = float(tp[:, 0].mean())
        # Cover plate at z=0.253 spanning almost full width:
        if abs(float(mn[2]) - 0.253) < 0.005 and (mx[0] - mn[0]) > 0.8 and (mx[1] - mn[1]) > 1.2:
            continue
        # Doors sit at z >= 0.270 and y in [0.135 .. 1.615]
        if mn[2] >= 0.270 and mn[1] >= 0.138 and mx[1] <= 1.612:
            if cx < -0.004:
                f_ld_tris.append(ti)
            else:
                f_rd_tris.append(ti)
        else:
            f_cab_tris.append(ti)

    # 2. Partition `wardrobe_body` (`idx_b`):
    b_cab_tris, b_ld_tris, b_rd_tris = [], [], []
    for ti, tri in enumerate(idx_b):
        tp = pos_b[tri]
        mn, mx = tp.min(axis=0), tp.max(axis=0)
        cx = float(tp[:, 0].mean())
        if mn[2] >= 0.251 and mn[1] >= 0.140 and mx[1] <= 1.610 and mn[0] >= -0.535 and mx[0] <= 0.535:
            if cx < -0.004:
                b_ld_tris.append(ti)
            else:
                b_rd_tris.append(ti)
        else:
            b_cab_tris.append(ti)

    # 3. Partition `hardware` (`idx_h`):
    #    Handles sit at |x| < 0.15 -> rotate with LeftDoorPivot / RightDoorPivot!
    #    Outer barrel hinges sit cleanly on Left/Right outer seams (|x| > 0.50) -> attach to doors!
    h_ld_tris, h_rd_tris = [], []
    for ti, tri in enumerate(idx_h):
        cx = float(pos_h[tri, 0].mean())
        if cx < 0.0:
            h_ld_tris.append(ti)
        else:
            h_rd_tris.append(ti)

    # --- Assemble `WardrobeCabinet` primitives ---
    cab_prims: List[Prim] = [
        flat_shaded_from_tris(pos_f, uv_f, idx_f[f_cab_tris], mat=0),
        flat_shaded_from_tris(pos_b, uv_b, idx_b[b_cab_tris], mat=1),
    ]

    # Front door-frame stiles & rails (`x=-0.567..-0.532`, `x=+0.532..+0.564`, `y=0.119..0.141`, `y=1.608..1.635`)
    # UV mapped cleanly to `wood_front` (`V=0` is TOP cornice edge, `V=1` is BOTTOM floor)
    # Outer left vertical jamb facing +Z
    cab_prims.append(make_uv_quad(
        [(-0.567, 0.119, 0.253), (-0.532, 0.119, 0.253), (-0.532, 1.635, 0.253), (-0.567, 1.635, 0.253)],
        (0.01, 0.92, 0.035, 0.08), (0.0, 0.0, 1.0), mat=0
    ))
    # Outer right vertical jamb facing +Z
    cab_prims.append(make_uv_quad(
        [(0.532, 0.119, 0.253), (0.564, 0.119, 0.253), (0.564, 1.635, 0.253), (0.532, 1.635, 0.253)],
        (0.965, 0.92, 0.99, 0.08), (0.0, 0.0, 1.0), mat=0
    ))
    # Bottom front sill facing +Z (samples lower plinth walnut band near V=0.92)
    cab_prims.append(make_uv_quad(
        [(-0.532, 0.119, 0.253), (0.532, 0.119, 0.253), (0.532, 0.141, 0.253), (-0.532, 0.141, 0.253)],
        (0.06, 0.93, 0.94, 0.915), (0.0, 0.0, 1.0), mat=0
    ))
    # Top front lintel facing +Z (samples upper frame walnut band near V=0.065)
    cab_prims.append(make_uv_quad(
        [(-0.532, 1.608, 0.253), (0.532, 1.608, 0.253), (0.532, 1.635, 0.253), (-0.532, 1.635, 0.253)],
        (0.06, 0.072, 0.94, 0.056), (0.0, 0.0, 1.0), mat=0
    ))

    # Hollow Interior Walnut Lining (`wood_side`, bookmatched veneer `uploaded_glb_img_1.png`, inward-facing!)
    IX0, IX1 = -0.532, 0.532
    IY0, IY1 = 0.141, 1.608
    IZ0, IZ1 = -0.245, 0.254
    # Inner Back Panel (facing +Z, overlapped slightly past ceiling & side edges so zero pinhole!)
    cab_prims.append(make_uv_quad(
        [(IX0 - 0.004, IY0 - 0.004, IZ0), (IX1 + 0.004, IY0 - 0.004, IZ0), (IX1 + 0.004, IY1 + 0.004, IZ0), (IX0 - 0.004, IY1 + 0.004, IZ0)],
        (0.0, 0.0, 1.0, 1.0), (0.0, 0.0, 1.0), mat=3
    ))
    # Inner Left Side Wall (FIXED winding: (-Z) x (+Y) = +X inward into cabinet!)
    cab_prims.append(make_uv_quad(
        [(IX0, IY0 - 0.004, IZ1), (IX0, IY0 - 0.004, IZ0 - 0.004), (IX0, IY1 + 0.004, IZ0 - 0.004), (IX0, IY1 + 0.004, IZ1)],
        (0.0, 0.0, 0.45, 1.0), (1.0, 0.0, 0.0), mat=3
    ))
    # Inner Right Side Wall (FIXED winding: (+Z) x (+Y) = -X inward into cabinet!)
    cab_prims.append(make_uv_quad(
        [(IX1, IY0 - 0.004, IZ0 - 0.004), (IX1, IY0 - 0.004, IZ1), (IX1, IY1 + 0.004, IZ1), (IX1, IY1 + 0.004, IZ0 - 0.004)],
        (0.55, 0.0, 1.0, 1.0), (-1.0, 0.0, 0.0), mat=3
    ))
    # Inner Bottom Floor Deck (facing +Y)
    cab_prims.append(make_uv_quad(
        [(IX0, IY0, IZ1), (IX1, IY0, IZ1), (IX1, IY0, IZ0), (IX0, IY0, IZ0)],
        (0.0, 0.0, 1.0, 0.45), (0.0, 1.0, 0.0), mat=3
    ))
    # Inner Top Ceiling Deck (facing -Y, deep walnut veneer matching interior back)
    cab_prims.append(make_uv_quad(
        [(IX0 - 0.004, IY1, IZ0 - 0.004), (IX1 + 0.004, IY1, IZ0 - 0.004), (IX1 + 0.004, IY1, IZ1), (IX0 - 0.004, IY1, IZ1)],
        (0.05, 0.15, 0.95, 0.85), (0.0, -1.0, 0.0), mat=3
    ))

    # Interior Antique-Brass Hanging Rail & Turned End Brackets (`y = 1.505, z = 0.015`, mat=2 `brass`)
    ROD_Y, ROD_Z = 1.505, 0.015
    cab_prims.append(make_cylinder_x((0.0, ROD_Y, ROD_Z), (IX1 - IX0) - 0.004, 0.012, segs=24, mat=2))
    cab_prims.append(make_cylinder_x((IX0 + 0.010, ROD_Y, ROD_Z), 0.020, 0.025, segs=18, mat=2))
    cab_prims.append(make_cylinder_x((IX1 - 0.010, ROD_Y, ROD_Z), 0.020, 0.025, segs=18, mat=2))

    # --- Assemble `LeftDoorPivot` & `RightDoorPivot` primitives ---
    # Add a clean interior back plate (`mat=1`, facing -Z at z=0.253 in world -> z = 0.253 - 0.264 = -0.011 local)
    # so when doors swing open wide, the interior side of each door displays solid wood veneer cleanly!
    def build_door(f_tris, b_tris, h_tris, pivot, is_left: bool) -> List[Prim]:
        px, py, pz = pivot
        prims = [
            flat_shaded_from_tris(pos_f, uv_f, idx_f[f_tris], mat=0, origin_offset=pivot),
            flat_shaded_from_tris(pos_b, uv_b, idx_b[b_tris], mat=1, origin_offset=pivot),
            flat_shaded_from_tris(pos_h, None, idx_h[h_tris], mat=2, origin_offset=pivot),
        ]
        # World door X span: left = [-0.532 .. -0.006], right = [-0.002 .. +0.532]
        x0 = (0.0 if is_left else -0.534)
        x1 = (0.526 if is_left else 0.0)
        z_back = 0.253 - pz  # -0.011 local
        # Back face (normal 0, 0, -1) with smooth bookmatched door panel wood (`wood_side`)
        prims.append(make_uv_quad(
            [(x1, 0.141, z_back), (x0, 0.141, z_back), (x0, 1.608, z_back), (x1, 1.608, z_back)],
            (0.05, 0.0, 0.48, 1.0) if is_left else (0.52, 0.0, 0.95, 1.0),
            (0.0, 0.0, -1.0),
            mat=1,
        ))
        # Center-seam rabbeted walnut overlap strip (`astragal`) on LeftDoorPivot so ZERO light gap shows when closed!
        if is_left:
            # Extends cleanly across x_world = [-0.008 .. +0.001] right behind front plane (z_local = -0.011 .. +0.008)
            prims.append(make_uv_quad(
                [(0.524, 0.141, 0.008), (0.533, 0.141, 0.008), (0.533, 1.608, 0.008), (0.524, 1.608, 0.008)],
                (0.48, 0.08, 0.52, 0.92), (0.0, 0.0, 1.0), mat=0
            ))
            prims.append(make_uv_quad(
                [(0.533, 0.141, -0.011), (0.524, 0.141, -0.011), (0.524, 1.608, -0.011), (0.533, 1.608, -0.011)],
                (0.46, 0.0, 0.50, 1.0), (0.0, 0.0, -1.0), mat=1
            ))
            prims.append(make_uv_quad(
                [(0.533, 0.141, 0.008), (0.533, 0.141, -0.011), (0.533, 1.608, -0.011), (0.533, 1.608, 0.008)],
                (0.46, 0.0, 0.50, 1.0), (1.0, 0.0, 0.0), mat=1
            ))
        return merge_prims(prims)

    cab_merged = merge_prims(cab_prims)
    ld_merged = build_door(f_ld_tris, b_ld_tris, h_ld_tris, L_PIVOT, True)
    rd_merged = build_door(f_rd_tris, b_rd_tris, h_rd_tris, R_PIVOT, False)

    # Materials:
    # 0 = wood_front (uploaded_glb_img_0.png)
    # 1 = wood_side  (uploaded_glb_img_1.png)
    # 2 = brass      (original metallic brass from wardrobe.glb)
    # 3 = interior   (slightly deeper rich wood_side so interior garments contrast cleanly)
    materials_spec = [
        {
            "name": "wood_front",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                "metallicFactor": 0.04,
                "roughnessFactor": 0.54,
            },
        },
        {
            "name": "wood_side",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 1},
                "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                "metallicFactor": 0.04,
                "roughnessFactor": 0.56,
            },
        },
        {
            "name": "brass",
            "pbrMetallicRoughness": {
                "baseColorFactor": [0.83137255, 0.6745098, 0.2745098, 1.0],
                "metallicFactor": 0.88,
                "roughnessFactor": 0.25,
            },
        },
        {
            "name": "wood_interior",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 1},
                "baseColorFactor": [0.72, 0.68, 0.65, 1.0],
                "metallicFactor": 0.01,
                "roughnessFactor": 0.86,
            },
            "doubleSided": True,
        },
    ]

    # Serialize binary GLB cleanly
    bin_chunks: List[bytes] = []
    buffer_views: List[Dict] = []
    accessors: List[Dict] = []
    meshes: List[Dict] = []
    nodes: List[Dict] = []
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

    images = []
    for ii, img_b in enumerate(src_images_bytes):
        ibv = append_buf(img_b)
        images.append({"bufferView": ibv, "mimeType": "image/png", "name": f"wardrobe_tex_{ii}"})

    samplers = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}]
    textures = [{"sampler": 0, "source": i} for i in range(len(images))]

    node_defs = [
        {"name": "WardrobeCabinet", "prims": cab_merged},
        {"name": "LeftDoorPivot", "prims": ld_merged, "translation": list(L_PIVOT)},
        {"name": "RightDoorPivot", "prims": rd_merged, "translation": list(R_PIVOT)},
    ]

    for nd in node_defs:
        m_prims = []
        for p in nd["prims"]:
            pos_bv = append_buf(p.positions.tobytes(), 34962)
            pos_acc = len(accessors)
            accessors.append({
                "bufferView": pos_bv,
                "componentType": 5126,
                "count": len(p.positions),
                "type": "VEC3",
                "min": p.positions.min(axis=0).tolist(),
                "max": p.positions.max(axis=0).tolist(),
            })
            nrm_bv = append_buf(p.normals.tobytes(), 34962)
            nrm_acc = len(accessors)
            accessors.append({"bufferView": nrm_bv, "componentType": 5126, "count": len(p.normals), "type": "VEC3"})
            uv_bv = append_buf(p.uvs.tobytes(), 34962)
            uv_acc = len(accessors)
            accessors.append({"bufferView": uv_bv, "componentType": 5126, "count": len(p.uvs), "type": "VEC2"})
            idx_bv = append_buf(p.indices.tobytes(), 34963)
            idx_acc = len(accessors)
            accessors.append({"bufferView": idx_bv, "componentType": 5125, "count": len(p.indices), "type": "SCALAR"})
            m_prims.append({
                "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc, "TEXCOORD_0": uv_acc},
                "indices": idx_acc,
                "material": p.mat,
            })
        mesh_idx = len(meshes)
        meshes.append({"name": nd["name"] + "Mesh", "primitives": m_prims})
        n_entry: Dict = {"name": nd["name"], "mesh": mesh_idx}
        if "translation" in nd:
            n_entry["translation"] = nd["translation"]
        nodes.append(n_entry)

    root_idx = len(nodes)
    nodes.append({"name": "WalnutAlmirah", "children": [0, 1, 2]})

    gltf = {
        "asset": {"version": "2.0", "generator": "RajKCollection-RiggedUploadedGLB"},
        "scene": 0,
        "scenes": [{"name": "WardrobeScene", "nodes": [root_idx]}],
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

    with open(OUT_GLB, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
        f.write(bin_bytes)

    print(f"Exported rigged uploaded wardrobe to {OUT_GLB} ({OUT_GLB.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
