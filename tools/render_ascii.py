#!/usr/bin/env python3
"""Render the WallE CAD model into spinning ASCII frames.

Reads a .glb (no extensions/compression needed), samples points over every
triangle, and for each frame rotates the model about its vertical axis,
z-buffers the points into a grid of character cells and maps shading to an
ASCII ramp. Only numpy is required.

    python3 tools/render_ascii.py                      # writes src/Components/walleFrames.ts
    python3 tools/render_ascii.py --preview 0,12,24    # also print some frames
    python3 tools/render_ascii.py --out - --preview 0  # print only, write nothing
"""
from __future__ import annotations

import argparse
import json
import struct
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent

# Sparse -> dense. Index 0 is reserved for "empty"; every surface cell gets at
# least RAMP[1] so the silhouette never disappears.
RAMP = " .:-=+*#%@"

# Frames are stored theme-neutral: shading as its ramp level ("1".."9", space
# for empty) and outline glyphs as themselves. The page maps levels through
# RAMP on dark backgrounds and through the reversed ramp on light ones, which
# leaves outline glyphs (including "-") untouched.
LEVELS = " 123456789"
OUTLINE = "|/\\_-"

COMPONENTS = {5120: np.int8, 5121: np.uint8, 5122: np.int16,
              5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


# --------------------------------------------------------------------------- glTF

def load_glb(path: Path):
    data = path.read_bytes()
    magic, version, _ = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF" or version != 2:
        raise SystemExit(f"{path}: not a glTF 2.0 binary")
    offset, gltf, binary = 12, None, b""
    while offset < len(data):
        length, kind = struct.unpack_from("<II", data, offset)
        chunk = data[offset + 8: offset + 8 + length]
        if kind == 0x4E4F534A:      # JSON
            gltf = json.loads(chunk)
        elif kind == 0x004E4942:    # BIN
            binary = chunk
        offset += 8 + length
    if gltf is None:
        raise SystemExit(f"{path}: missing JSON chunk")
    if gltf.get("extensionsRequired"):
        raise SystemExit(f"{path}: needs extensions {gltf['extensionsRequired']}")
    return gltf, binary


def read_accessor(gltf, binary: bytes, index: int) -> np.ndarray:
    acc = gltf["accessors"][index]
    view = gltf["bufferViews"][acc["bufferView"]]
    dtype = np.dtype(COMPONENTS[acc["componentType"]])
    width = WIDTHS[acc["type"]]
    start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = view.get("byteStride") or dtype.itemsize * width
    count = acc["count"]
    raw = np.frombuffer(binary, dtype=np.uint8,
                        count=stride * (count - 1) + dtype.itemsize * width, offset=start)
    rows = np.lib.stride_tricks.as_strided(raw, shape=(count, dtype.itemsize * width),
                                           strides=(stride, 1))
    return np.ascontiguousarray(rows).view(dtype).reshape(count, width)


def node_matrix(node) -> np.ndarray:
    if "matrix" in node:
        return np.array(node["matrix"], dtype=np.float64).reshape(4, 4).T  # column-major
    t = np.array(node.get("translation", [0, 0, 0]), dtype=np.float64)
    x, y, z, w = node.get("rotation", [0, 0, 0, 1])
    s = np.array(node.get("scale", [1, 1, 1]), dtype=np.float64)
    r = np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])
    m = np.eye(4)
    m[:3, :3] = r * s
    m[:3, 3] = t
    return m


def srgb_luma(base_color) -> float:
    """Perceived lightness (0..1) of a linear glTF baseColorFactor."""
    rgb = np.clip(np.array(base_color[:3], dtype=np.float64), 0, 1)
    srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - 0.055)
    return float(srgb @ [0.2126, 0.7152, 0.0722])


def world_triangles(gltf, binary, axis_node: str):
    """Return (N,3,3) world-space triangles, (N,) material lightness, and the
    x/z centre of the node named `axis_node` (the part the model spins around)."""
    lumas = []
    for mat in gltf.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        lumas.append(srgb_luma(pbr.get("baseColorFactor", [1, 1, 1, 1])))

    tris, tri_luma, axis_tris = [], [], []

    def visit(idx: int, parent: np.ndarray, in_axis: bool):
        node = gltf["nodes"][idx]
        m = parent @ node_matrix(node)
        in_axis = in_axis or node.get("name", "").split(":")[0] == axis_node
        if "mesh" in node:
            for prim in gltf["meshes"][node["mesh"]]["primitives"]:
                if prim.get("mode", 4) != 4:
                    continue
                pos = read_accessor(gltf, binary, prim["attributes"]["POSITION"]).astype(np.float64)
                pos = pos @ m[:3, :3].T + m[:3, 3]
                if "indices" in prim:
                    ind = read_accessor(gltf, binary, prim["indices"]).reshape(-1).astype(np.int64)
                else:
                    ind = np.arange(len(pos))
                t = pos[ind[: len(ind) // 3 * 3]].reshape(-1, 3, 3)
                tris.append(t)
                if in_axis:
                    axis_tris.append(t)
                mat = prim.get("material")
                tri_luma.append(np.full(len(t), lumas[mat] if mat is not None else 0.8))
        for child in node.get("children", []):
            visit(child, m, in_axis)

    scene = gltf["scenes"][gltf.get("scene", 0)]
    for root in scene["nodes"]:
        visit(root, np.eye(4), False)
    if not axis_tris:
        names = sorted({n.get("name", "").split(":")[0] for n in gltf["nodes"]} - {""})
        raise SystemExit(f"no node named {axis_node!r}; try one of: {', '.join(names)}")
    body = np.concatenate(axis_tris).reshape(-1, 3)
    axis = (body.min(0) + body.max(0)) / 2
    return np.concatenate(tris), np.concatenate(tri_luma), axis[[0, 2]]


# --------------------------------------------------------------------------- sampling

def sample_surface(tris: np.ndarray, luma: np.ndarray, count: int, seed: int = 7):
    """Area-weighted random points on the surface, with face normals."""
    cross = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    area = np.linalg.norm(cross, axis=1)
    keep = area > 0
    tris, luma, cross, area = tris[keep], luma[keep], cross[keep], area[keep]
    normals = cross / area[:, None]

    rng = np.random.default_rng(seed)
    pick = rng.choice(len(tris), size=count, p=area / area.sum())
    u, v = rng.random(count), rng.random(count)
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    t = tris[pick]
    pts = t[:, 0] + u[:, None] * (t[:, 1] - t[:, 0]) + v[:, None] * (t[:, 2] - t[:, 0])
    return pts, normals[pick], luma[pick]


# --------------------------------------------------------------------------- render

def view_basis(pitch: float):
    """Camera looking along -z after tilting down by `pitch` radians."""
    c, s = np.cos(pitch), np.sin(pitch)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])  # rotation about x


def spin(theta: float):
    c, s = np.cos(theta), np.sin(theta)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rasterise(p, n, luma, scale, px_w, px_h, light):
    """Z-buffer surface points into per-pixel depth, normal and shade (NaN depth = empty)."""
    x = np.floor(p[:, 0] * scale + px_w / 2).astype(np.int64)
    y = np.floor(-p[:, 1] * scale + px_h / 2).astype(np.int64)
    ok = (x >= 0) & (x < px_w) & (y >= 0) & (y < px_h)
    pix = (y * px_w + x)[ok]
    z, n, luma = p[ok, 2] * scale, n[ok], luma[ok]          # depth in pixel units

    # Nearest point (largest z: the camera looks down -z) wins each pixel.
    order = np.lexsort((-z, pix))
    first = np.ones(len(order), dtype=bool)
    first[1:] = pix[order][1:] != pix[order][:-1]
    win = order[first]

    depth = np.full(px_w * px_h, np.nan)
    normal = np.zeros((px_w * px_h, 3))
    shade = np.zeros(px_w * px_h)
    depth[pix[win]] = z[win]
    normal[pix[win]] = n[win]
    diffuse = np.abs(n[win] @ light)                     # two-sided: CAD winding varies
    shade[pix[win]] = (0.08 + 0.92 * diffuse) * (0.45 + 0.55 * luma[win])

    depth, normal, shade = depth.reshape(px_h, px_w), normal.reshape(px_h, px_w, 3), shade.reshape(px_h, px_w)
    return fill_holes(depth, normal, shade)


NEIGHBOURS = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def shifted(a, dy, dx, fill):
    """a[y + dy, x + dx], with `fill` outside the image."""
    out = np.full_like(a, fill)
    h, w = a.shape[:2]
    out[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)] = \
        a[max(0, dy):h - max(0, -dy), max(0, dx):w - max(0, -dx)]
    return out


def fill_holes(depth, normal, shade):
    """Point sampling leaves pinholes; fill empty pixels mostly surrounded by surface."""
    empty = np.isnan(depth)
    d = np.where(empty, -np.inf, depth)
    nb = np.stack([shifted(d, dy, dx, -np.inf) for dy, dx in NEIGHBOURS])
    count = np.isfinite(nb).sum(0)
    best = nb.argmax(0)
    hole = empty & (count >= 5)
    ys, xs = np.nonzero(hole)
    dy = np.array([o[0] for o in NEIGHBOURS])[best[ys, xs]]
    dx = np.array([o[1] for o in NEIGHBOURS])[best[ys, xs]]
    depth, normal, shade = depth.copy(), normal.copy(), shade.copy()
    depth[ys, xs] = depth[ys + dy, xs + dx]
    normal[ys, xs] = normal[ys + dy, xs + dx]
    shade[ys, xs] = shade[ys + dy, xs + dx]
    return depth, normal, shade


def find_edges(depth, normal, filled, depth_px, crease_cos):
    """Silhouettes, depth steps (marked on the nearer side) and sharp creases."""
    d = np.where(filled, depth, -np.inf)
    edge = np.zeros_like(filled)
    with np.errstate(invalid="ignore"):                      # -inf - -inf outside the model
        for dy, dx in NEIGHBOURS:
            nd = shifted(d, dy, dx, -np.inf)
            nf = np.isfinite(nd)
            edge |= filled & ~nf                             # silhouette
            edge |= filled & nf & (d - nd > depth_px)        # we occlude the neighbour
        for dy, dx in [(0, 1), (1, 0)]:                      # one side only: thin lines
            nd = shifted(d, dy, dx, -np.inf)
            nn = shifted(normal, dy, dx, 0.0)
            same_level = filled & np.isfinite(nd) & (np.abs(d - nd) <= depth_px)
            edge |= same_level & (np.abs((normal * nn).sum(-1)) < crease_cos)
    # Drop specks: keep edge pixels that touch at least two others (part of a line).
    touching = sum(shifted(edge, dy, dx, False).astype(int) for dy, dx in NEIGHBOURS)
    return edge & (touching >= 2)


def edge_glyphs(edge, rows, cols, sy, sx):
    """Pick | / \\ - _ for cells a straight-ish edge runs right through.

    A cell gets a glyph only if its edge pixels form one line (thin across,
    long along) that spans most of the cell in that direction; corners,
    clipped fragments and texture are left to the shading ramp.
    """
    out = np.full((rows, cols), "", dtype=object)
    cells = edge.reshape(rows, sy, cols, sx).transpose(0, 2, 1, 3)
    yy, xx = np.mgrid[0:sy, 0:sx]
    for r, c in zip(*np.nonzero(cells.sum((2, 3)) >= min(sx, sy))):
        m = cells[r, c]
        pts = np.stack([xx[m], -yy[m]], 1).astype(float)       # y up
        pts -= pts.mean(0)
        evals, evecs = np.linalg.eigh(pts.T @ pts / len(pts))
        axis = evecs[:, 1]                                       # principal direction
        along = pts @ axis
        across = pts @ evecs[:, 0]
        # Length of the cell along this direction (where the line would exit the box).
        reach = min(sx / max(abs(axis[0]), 1e-6), sy / max(abs(axis[1]), 1e-6))
        if np.ptp(along) < 0.75 * reach or across.std() > 1.2:
            continue
        angle = np.degrees(np.arctan2(axis[1], axis[0])) % 180
        if angle < 30 or angle > 150:
            out[r, c] = "_" if yy[m].mean() > sy * 0.65 else "-"
        elif 65 < angle < 115:
            out[r, c] = "|"
        else:
            out[r, c] = "/" if angle < 90 else "\\"
    return out


def render(pts, nrm, luma, axis, cols, rows, frames, pitch, cell_aspect, sub,
           edges=True, edge_depth=4.0, edge_crease=0.6):
    # Spin about a vertical axis through the body's centre (axis = its x, z), not
    # the whole model's bounding box: the arms reach forward and would make the
    # body orbit an empty point instead of turning in place.
    lo, hi = pts.min(0), pts.max(0)
    centre = np.array([axis[0], (lo[1] + hi[1]) / 2, axis[1]])
    pts = pts - centre

    cam = view_basis(pitch)
    # Fixed relative to the viewer (upper-left, slightly in front) so the box's
    # top, lit side and shadow side always read as three distinct tones.
    light = np.array([-0.6, 0.7, 0.4])
    light /= np.linalg.norm(light)

    rots = [cam @ spin(-2 * np.pi * f / frames) for f in range(frames)]

    # Fit every frame inside the grid with the same scale so nothing jumps.
    ext = np.max([np.abs((pts @ r.T)[:, :2]).max(0) for r in rots], axis=0)  # half-extents x,y
    sx, sy = sub, int(round(sub * cell_aspect))
    px_w, px_h = cols * sx, rows * sy
    margin = 0.94
    # Pixels are square; cells are cell_aspect times taller than wide.
    scale = margin * min(px_w / (2 * ext[0]), px_h / (2 * ext[1]))

    means, fracs, glyphs = [], [], []
    for r in rots:
        depth, normal, shade = rasterise(pts @ r.T, nrm @ r.T, luma, scale, px_w, px_h, light)
        filled = ~np.isnan(depth)
        edge = find_edges(depth, normal, filled, depth_px=edge_depth, crease_cos=edge_crease)

        bright = np.where(filled, shade, 0).reshape(rows, sy, cols, sx).sum((1, 3))
        cover = filled.reshape(rows, sy, cols, sx).sum((1, 3))
        fracs.append(cover / (sx * sy))
        means.append(np.divide(bright, cover, out=np.zeros_like(bright), where=cover > 0))
        glyphs.append(edge_glyphs(edge, rows, cols, sy, sx) if edges else np.full((rows, cols), ""))

    # Equalise across all frames: each ramp step covers an equal share of the
    # surface cells, so the whole ramp gets used and tones stay stable while spinning.
    means, fracs = np.array(means), np.array(fracs)
    solid = fracs >= 0.18                                 # mostly empty cell -> blank
    steps = len(RAMP) - 1
    cuts = np.quantile(means[solid], np.linspace(0, 1, steps + 1)[1:-1])
    levels = np.where(solid, 1 + np.searchsorted(cuts, means), 0)

    out = []
    for lv, gl in zip(levels, glyphs):
        chars = np.array(list(LEVELS))[lv]
        chars = np.where(gl != "", gl, chars)
        out.append(["".join(row) for row in chars])

    # Trim rows blank in every frame. Trim columns symmetrically about the spin
    # axis (the grid's centre column) so the axis stays at the middle of every
    # frame; all lines keep the same width so a centred <pre> never shifts.
    used_rows = [i for i in range(rows) if any(f[i].strip() for f in out)]
    top, bottom = used_rows[0], used_rows[-1] + 1
    used_cols = [j for f in out for line in f for j, ch in enumerate(line) if ch != " "]
    mid = cols / 2
    half = int(np.ceil(max(mid - min(used_cols), max(used_cols) + 1 - mid)))
    left, right = int(mid - half), int(mid + half)
    return ["\n".join(line[left:right] for line in f[top:bottom]) for f in out]


# --------------------------------------------------------------------------- output

def decode(frame: str, invert: bool = False) -> str:
    """Level digits -> ramp characters (what the page does at runtime)."""
    ramp = RAMP[0] + RAMP[:0:-1] if invert else RAMP
    return "".join(ramp[int(c)] if c.isdigit() else c for c in frame)


def write_ts(path: Path, frames: list[str], args):
    body = ",\n".join(json.dumps(f) for f in frames)
    path.write_text(
        "// Generated by tools/render_ascii.py, do not edit by hand.\n"
        f"// {args.glb.name}: {args.cols}x{args.rows} cells, {args.frames} frames, "
        f"pitch {args.pitch}, edges {args.edges}.\n"
        "// Digits 1-9 are shading levels (space = empty), mapped through RAMP at runtime\n"
        f"// (reversed on light backgrounds); {OUTLINE} are outline glyphs, drawn as-is.\n"
        f"export const RAMP = {json.dumps(RAMP)};\n\n"
        f"export const walleFrames: readonly string[] = [\n{body},\n];\n"
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--glb", type=Path, default=ROOT / "tools" / "models" / "WallEAssembly.glb")
    ap.add_argument("--out", default=str(ROOT / "src" / "Components" / "walleFrames.ts"),
                    help="TypeScript output path, or - to skip writing")
    ap.add_argument("--cols", type=int, default=48)
    ap.add_argument("--rows", type=int, default=26)
    ap.add_argument("--frames", type=int, default=72)
    ap.add_argument("--pitch", type=float, default=0.38, help="downward camera tilt, radians")
    ap.add_argument("--cell-aspect", type=float, default=1.85,
                    help="character cell height / width (monospace is ~0.6em wide; the page uses line-height 1.1)")
    ap.add_argument("--sub", type=int, default=6, help="subsamples per cell horizontally")
    ap.add_argument("--points", type=int, default=1_200_000)
    ap.add_argument("--edges", choices=["none", "outline", "full"], default="outline",
                    help="line glyphs: none (shading only), outline (silhouette only), "
                         "full (silhouette + depth steps + creases)")
    ap.add_argument("--edge-depth", type=float, default=4.0, help="full: depth step (pixels) that counts as an edge")
    ap.add_argument("--edge-crease", type=float, default=0.3, help="full: |cos| between normals below which a crease is drawn")
    ap.add_argument("--axis-node", default="WallEBody",
                    help="name of the model part whose centre the spin axis passes through")
    ap.add_argument("--preview", default="", help="comma-separated frame indices to print")
    args = ap.parse_args()

    gltf, binary = load_glb(args.glb)
    tris, luma, axis = world_triangles(gltf, binary, args.axis_node)
    pts, nrm, pl = sample_surface(tris, luma, args.points)
    frames = render(pts, nrm, pl, axis, args.cols, args.rows, args.frames,
                    args.pitch, args.cell_aspect, args.sub,
                    edges=args.edges != "none",
                    edge_depth=args.edge_depth if args.edges == "full" else np.inf,
                    edge_crease=args.edge_crease if args.edges == "full" else -1.0)

    for i in filter(None, args.preview.split(",")):
        print(f"--- frame {i} ---\n{decode(frames[int(i)])}\n")
    if args.out != "-":
        out = Path(args.out).resolve()
        out.parent.mkdir(parents=True, exist_ok=True)
        write_ts(out, frames, args)
        print(f"wrote {len(frames)} frames ({out.stat().st_size / 1024:.1f} KB) to {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
