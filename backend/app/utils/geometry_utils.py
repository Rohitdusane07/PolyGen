import os
from pathlib import Path
from typing import Tuple, Dict, Any, Optional
import numpy as np
import trimesh


def load_trimesh_object(file_path: Path | str) -> trimesh.Trimesh:
    """
    Load a 3D model file and return a unified trimesh.Trimesh object.
    If the file contains a Scene with multiple geometries, they are concatenated.
    """
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"3D Model file not found: {file_path}")

    loaded = trimesh.load(str(path))
    if isinstance(loaded, trimesh.Trimesh):
        return loaded
    elif isinstance(loaded, trimesh.Scene):
        meshes = [geom for geom in loaded.geometry.values() if isinstance(geom, trimesh.Trimesh)]
        if not meshes:
            raise ValueError(f"No meshes found in scene: {file_path}")
        return trimesh.util.concatenate(meshes)
    else:
        raise ValueError(f"Unsupported geometry type: {type(loaded)}")


def get_mesh_statistics(file_path: Path | str) -> Dict[str, Any]:
    """
    Analyze actual mesh geometry and return real statistics:
    vertices, polygons (faces), bounding box, volume, dimensions.
    """
    mesh = load_trimesh_object(file_path)
    vertices_count = int(len(mesh.vertices))
    polygons_count = int(len(mesh.faces))
    bounds = mesh.bounds
    dimensions = [float(x) for x in (bounds[1] - bounds[0])] if bounds is not None else [0.0, 0.0, 0.0]

    return {
        "vertices": vertices_count,
        "polygons": polygons_count,
        "isWatertight": bool(mesh.is_watertight),
        "dimensions": dimensions,
        "center": [float(x) for x in mesh.centroid] if mesh.centroid is not None else [0.0, 0.0, 0.0],
    }


def cluster_decimate(mesh: trimesh.Trimesh, target_faces: int) -> trimesh.Trimesh:
    """
    Robust native numpy vertex-clustering decimation algorithm.
    Works universally across all platforms with no external compiled C DLL dependency.
    """
    orig_f = len(mesh.faces)
    if orig_f <= target_faces or orig_f < 12:
        return mesh

    bounds = mesh.bounds
    max_span = float(np.max(bounds[1] - bounds[0])) if bounds is not None else 1.0

    low = max_span * 0.005
    high = max_span * 0.40
    best_mesh = mesh
    best_diff = float("inf")

    for _ in range(10):
        mid = (low + high) / 2.0
        v_quant = np.round(mesh.vertices / mid) * mid
        _, idx, inv = np.unique(v_quant, axis=0, return_index=True, return_inverse=True)
        new_f = inv[mesh.faces]
        valid_mask = (new_f[:, 0] != new_f[:, 1]) & (new_f[:, 1] != new_f[:, 2]) & (new_f[:, 2] != new_f[:, 0])
        valid_f = new_f[valid_mask]
        count = len(valid_f)

        if count >= 4:
            diff = abs(count - target_faces)
            if diff < best_diff:
                best_diff = diff
                candidate = trimesh.Trimesh(vertices=v_quant[idx], faces=valid_f, process=True)
                if len(candidate.faces) > 0:
                    best_mesh = candidate

        if count > target_faces:
            low = mid
        else:
            high = mid

    return best_mesh


def simplify_mesh(
    input_path: Path | str,
    output_path: Path | str,
    target_reduction: float,
    target_polygons: Optional[int] = None
) -> Tuple[int, int, int, int]:
    """
    Simplify mesh geometry to target reduction ratio or target polygon count.
    Returns: (original_polys, original_verts, optimized_polys, optimized_verts)
    """
    mesh = load_trimesh_object(input_path)
    orig_polys = int(len(mesh.faces))
    orig_verts = int(len(mesh.vertices))

    if orig_polys < 10:
        mesh.export(str(output_path))
        return orig_polys, orig_verts, orig_polys, orig_verts

    # Calculate target face count
    if target_polygons is not None and orig_polys > 0:
        target_f = max(4, min(orig_polys - 2, target_polygons))
    else:
        ratio = max(0.05, min(0.95, target_reduction))
        target_f = max(4, int(orig_polys * (1.0 - ratio)))

    # Try fast_simplification if unblocked, else fall back to cluster_decimate
    optimized_mesh = None
    try:
        import fast_simplification
        ratio = 1.0 - (target_f / orig_polys)
        v = np.ascontiguousarray(mesh.vertices, dtype=np.float32)
        f = np.ascontiguousarray(mesh.faces, dtype=np.int32)
        v_simp, f_simp = fast_simplification.simplify(v, f, target_reduction=ratio)
        optimized_mesh = trimesh.Trimesh(vertices=v_simp, faces=f_simp, process=True)
    except Exception:
        # AppLocker, DLL failure, or missing fast_simplification -> use robust cluster_decimate
        optimized_mesh = cluster_decimate(mesh, target_f)

    # Save to output path
    out_format = Path(output_path).suffix.lstrip(".").lower()
    if out_format == "glb":
        optimized_mesh.export(str(output_path), file_type="glb")
    elif out_format in ("gltf", "obj", "stl"):
        optimized_mesh.export(str(output_path), file_type=out_format)
    else:
        optimized_mesh.export(str(output_path))

    opt_polys = int(len(optimized_mesh.faces))
    opt_verts = int(len(optimized_mesh.vertices))
    return orig_polys, orig_verts, opt_polys, opt_verts


def convert_mesh_format(input_path: Path | str, output_path: Path | str, target_format: str) -> Path:
    """
    Convert a 3D model to GLB, GLTF, OBJ, or STL.
    """
    mesh = load_trimesh_object(input_path)
    fmt = target_format.lower()
    out_path = Path(output_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    if fmt == "glb":
        mesh.export(str(out_path), file_type="glb")
    elif fmt == "gltf":
        mesh.export(str(out_path), file_type="gltf")
    elif fmt == "obj":
        mesh.export(str(out_path), file_type="obj")
    elif fmt == "stl":
        mesh.export(str(out_path), file_type="stl")
    else:
        mesh.export(str(out_path))

    return out_path


def infer_geometry_kind(prompt: str) -> str:
    """Infer geometry kind keyword from text prompt."""
    p = prompt.lower()
    if any(k in p for k in ["sword", "blade", "saber", "katana", "dagger"]):
        return "sword"
    if any(k in p for k in ["castle", "keep", "fortress", "tower"]):
        return "castle"
    if any(k in p for k in ["chest", "coffer", "vault", "box", "crate"]):
        return "chest"
    if any(k in p for k in ["drone", "robot", "bot", "mech"]):
        return "drone"
    if any(k in p for k in ["character", "hero", "warrior", "knight", "person"]):
        return "character"
    if any(k in p for k in ["crystal", "gem", "shard", "diamond"]):
        return "crystal"
    if any(k in p for k in ["tree", "oak", "pine", "plant", "forest"]):
        return "tree"
    if any(k in p for k in ["rock", "stone", "boulder"]):
        return "rock"
    if any(k in p for k in ["shield", "aegis", "buckler"]):
        return "shield"
    if any(k in p for k in ["helm", "helmet", "crown"]):
        return "helm"
    if any(k in p for k in ["potion", "flask", "vial", "bottle"]):
        return "potion"
    if any(k in p for k in ["chair", "seat", "throne", "stool", "bench"]):
        return "chair"
    if any(k in p for k in ["table", "desk", "workbench"]):
        return "table"
    if any(k in p for k in ["car", "vehicle", "truck", "tank", "jeep"]):
        return "vehicle"
    if any(k in p for k in ["dragon", "wyrm", "drake"]):
        return "dragon"
    if any(k in p for k in ["shoe", "shoes", "sneaker", "sneakers", "boot", "boots", "footwear"]):
        return "shoe"
    return "generic"


def _paint_mesh(mesh: trimesh.Trimesh, rgba: list[int]) -> trimesh.Trimesh:
    mesh.visual.vertex_colors = np.tile(np.array(rgba, dtype=np.uint8), (len(mesh.vertices), 1))
    return mesh


def _make_crystal_spire(radius: float, height: float, tip: float, sections: int = 6) -> trimesh.Trimesh:
    shaft = trimesh.creation.cylinder(radius=radius, height=height, sections=sections)
    shaft.apply_translation([0, height / 2.0, 0])
    cone = trimesh.creation.cone(radius=radius, height=tip, sections=sections)
    cone.apply_translation([0, height, 0])
    base = trimesh.creation.cone(radius=radius, height=height * 0.25, sections=sections)
    base.apply_transform(trimesh.transformations.rotation_matrix(np.pi, [1, 0, 0]))
    return trimesh.util.concatenate([base, shaft, cone])


def create_reference_mesh(kind: str, output_path: Path | str) -> trimesh.Trimesh:
    """
    Creates a detailed, multi-part, multi-color 3D mesh (crystal, sword, shield, chest, drone)
    with distinct metallic/accent parts and exports it as a genuine binary GLB file.
    """
    kind = kind.lower()
    parts = []

    if kind == "crystal":
        # Carved dark basalt rock plinth + brass ring + 5 faceted hexagonal spires
        plinth = _paint_mesh(trimesh.creation.cylinder(radius=0.95, height=0.36, sections=10), [36, 42, 56, 255])
        plinth.apply_translation([0, -0.82, 0])
        parts.append(plinth)

        ring = _paint_mesh(trimesh.creation.annulus(r_min=0.76, r_max=0.88, height=0.06, sections=32), [234, 179, 8, 255])
        ring.apply_translation([0, -0.62, 0])
        parts.append(ring)

        spire_specs = [
            (0.36, 1.35, 0.58, [0, -0.58, 0], (0.04, [0, 0, 1]), [167, 139, 250, 255]),
            (0.24, 0.92, 0.38, [0.42, -0.6, 0.18], (-0.32, [0, 0, 1]), [34, 211, 238, 255]),
            (0.22, 0.80, 0.35, [-0.44, -0.6, 0.1], (0.36, [0, 0, 1]), [139, 92, 246, 255]),
            (0.18, 0.65, 0.28, [-0.15, -0.6, -0.38], (-0.34, [1, 0, 0]), [56, 189, 248, 255]),
            (0.16, 0.52, 0.24, [0.26, -0.6, -0.32], (-0.28, [1, 0, 0]), [192, 132, 252, 255]),
        ]
        for r, h, t, pos, (ang, axis), col in spire_specs:
            sp = _paint_mesh(_make_crystal_spire(r, h, t, 6), col)
            sp.apply_transform(trimesh.transformations.rotation_matrix(ang, axis))
            sp.apply_translation(pos)
            parts.append(sp)

        mesh = trimesh.util.concatenate(parts)

    elif kind == "sword":
        # Forged blade + tapered diamond tip + glowing fuller + golden crossguard + leather grip + crown pommel
        blade = _paint_mesh(trimesh.creation.box(extents=[0.22, 2.0, 0.055]), [215, 224, 238, 255])
        blade.apply_translation([0, 0.62, 0])
        parts.append(blade)

        tip = _paint_mesh(trimesh.creation.cone(radius=0.14, height=0.52, sections=4), [232, 238, 248, 255])
        tip.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 4, [0, 1, 0]))
        tip.apply_translation([0, 1.62, 0])
        parts.append(tip)

        fuller = _paint_mesh(trimesh.creation.box(extents=[0.045, 1.65, 0.072]), [139, 92, 246, 255])
        fuller.apply_translation([0, 0.55, 0])
        parts.append(fuller)

        ricasso = _paint_mesh(trimesh.creation.box(extents=[0.3, 0.16, 0.11]), [51, 65, 85, 255])
        ricasso.apply_translation([0, -0.32, 0])
        parts.append(ricasso)

        guard = _paint_mesh(trimesh.creation.box(extents=[1.05, 0.12, 0.16]), [234, 179, 8, 255])
        guard.apply_translation([0, -0.44, 0])
        parts.append(guard)

        for sx in (-0.56, 0.56):
            quill = _paint_mesh(trimesh.creation.cone(radius=0.09, height=0.28, sections=6), [245, 158, 11, 255])
            quill.apply_transform(trimesh.transformations.rotation_matrix(-np.sign(sx) * np.pi / 2, [0, 0, 1]))
            quill.apply_translation([sx, -0.40, 0])
            parts.append(quill)

        gem = _paint_mesh(trimesh.creation.icosphere(subdivisions=1, radius=0.09), [34, 211, 238, 255])
        gem.apply_translation([0, -0.44, 0.09])
        parts.append(gem)

        grip = _paint_mesh(trimesh.creation.cylinder(radius=0.068, height=0.72, sections=20), [42, 25, 61, 255])
        grip.apply_translation([0, -0.84, 0])
        parts.append(grip)

        for ry in (-0.60, -0.84, -1.08):
            ring = _paint_mesh(trimesh.creation.cylinder(radius=0.078, height=0.03, sections=20), [245, 158, 11, 255])
            ring.apply_translation([0, ry, 0])
            parts.append(ring)

        pommel = _paint_mesh(trimesh.creation.icosphere(subdivisions=1, radius=0.14), [234, 179, 8, 255])
        pommel.apply_translation([0, -1.28, 0])
        parts.append(pommel)

        mesh = trimesh.util.concatenate(parts)

    elif kind == "shield":
        # Curved heater shield plate + dark frame + gold cross straps + domed boss + corner rivets
        plate = _paint_mesh(trimesh.creation.box(extents=[1.3, 1.8, 0.1]), [16, 185, 129, 255])
        plate.vertices[:, 2] += (plate.vertices[:, 0] ** 2) * -0.18
        parts.append(plate)

        v_band = _paint_mesh(trimesh.creation.box(extents=[0.14, 1.72, 0.12]), [203, 213, 225, 255])
        v_band.apply_translation([0, 0, 0.04])
        parts.append(v_band)

        h_band = _paint_mesh(trimesh.creation.box(extents=[1.22, 0.14, 0.12]), [203, 213, 225, 255])
        h_band.apply_translation([0, 0.18, 0.04])
        parts.append(h_band)

        bezel = _paint_mesh(trimesh.creation.cylinder(radius=0.30, height=0.08, sections=28), [234, 179, 8, 255])
        bezel.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
        bezel.apply_translation([0, 0.18, 0.09])
        parts.append(bezel)

        boss = _paint_mesh(trimesh.creation.icosphere(subdivisions=2, radius=0.24), [226, 232, 240, 255])
        boss.apply_translation([0, 0.18, 0.14])
        parts.append(boss)

        gem = _paint_mesh(trimesh.creation.icosphere(subdivisions=1, radius=0.09), [34, 211, 238, 255])
        gem.apply_translation([0, 0.18, 0.34])
        parts.append(gem)

        for rx, ry in [(-0.56, 0.78), (0.56, 0.78), (-0.56, -0.78), (0.56, -0.78), (0, 0.82), (0, -0.82)]:
            rv = _paint_mesh(trimesh.creation.icosphere(subdivisions=1, radius=0.045), [245, 158, 11, 255])
            rv.apply_translation([rx, ry, 0.08])
            parts.append(rv)

        mesh = trimesh.util.concatenate(parts)

    elif kind == "chest":
        # Rich oak trunk base + domed arched lid + forged iron & gold bands + lock plate + gems
        base = _paint_mesh(trimesh.creation.box(extents=[1.62, 0.76, 1.06]), [139, 84, 42, 255])
        base.apply_translation([0, -0.3, 0])
        parts.append(base)

        lid = _paint_mesh(trimesh.creation.cylinder(radius=0.53, height=1.62, sections=24), [120, 72, 34, 255])
        lid.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [0, 0, 1]))
        lid.apply_translation([0, 0.08, 0])
        parts.append(lid)

        for by in (-0.64, 0.06):
            rim = _paint_mesh(trimesh.creation.box(extents=[1.70, 0.08, 1.13]), [234, 179, 8, 255])
            rim.apply_translation([0, by, 0])
            parts.append(rim)

        for sx in (-0.52, 0.52):
            strap = _paint_mesh(trimesh.creation.box(extents=[0.11, 0.82, 1.15]), [42, 49, 60, 255])
            strap.apply_translation([sx, -0.28, 0])
            parts.append(strap)
            arch = _paint_mesh(trimesh.creation.cylinder(radius=0.56, height=0.11, sections=24), [234, 179, 8, 255])
            arch.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [0, 0, 1]))
            arch.apply_translation([sx, 0.08, 0])
            parts.append(arch)

        lock = _paint_mesh(trimesh.creation.box(extents=[0.28, 0.34, 0.12]), [245, 158, 11, 255])
        lock.apply_translation([0, -0.02, 0.56])
        parts.append(lock)

        key = _paint_mesh(trimesh.creation.cylinder(radius=0.05, height=0.14, sections=16), [24, 28, 36, 255])
        key.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
        key.apply_translation([0, 0.0, 0.58])
        parts.append(key)

        mesh = trimesh.util.concatenate(parts)

    elif kind == "drone":
        # Carbon fuselage + silver canopy + gimbal camera + 4 shrouded rotor nacelles + landing skids
        hull = _paint_mesh(trimesh.creation.icosphere(subdivisions=3, radius=0.46), [30, 36, 48, 255])
        hull.vertices[:, 1] *= 0.45
        hull.vertices[:, 2] *= 1.32
        parts.append(hull)

        canopy = _paint_mesh(trimesh.creation.icosphere(subdivisions=2, radius=0.38), [203, 213, 225, 255])
        canopy.vertices[:, 1] *= 0.36
        canopy.vertices[:, 2] *= 1.15
        canopy.apply_translation([0, 0.09, -0.04])
        parts.append(canopy)

        gimbal = _paint_mesh(trimesh.creation.icosphere(subdivisions=2, radius=0.17), [31, 41, 55, 255])
        gimbal.apply_translation([0, -0.14, 0.44])
        parts.append(gimbal)

        lens = _paint_mesh(trimesh.creation.cylinder(radius=0.1, height=0.12, sections=20), [34, 211, 238, 255])
        lens.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
        lens.apply_translation([0, -0.14, 0.56])
        parts.append(lens)

        for rx, rz in [(0.88, 0.72), (-0.88, 0.72), (0.88, -0.72), (-0.88, -0.72)]:
            arm = _paint_mesh(trimesh.creation.cylinder(radius=0.045, height=1.18, sections=12), [51, 65, 85, 255])
            arm.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
            yaw = np.arctan2(rx, rz)
            arm.apply_transform(trimesh.transformations.rotation_matrix(yaw, [0, 1, 0]))
            arm.apply_translation([rx * 0.5, 0.06, rz * 0.5])
            parts.append(arm)

            duct = _paint_mesh(trimesh.creation.annulus(r_min=0.29, r_max=0.36, height=0.09, sections=28), [31, 41, 55, 255])
            duct.apply_translation([rx, 0.08, rz])
            parts.append(duct)

            glow_ring = _paint_mesh(trimesh.creation.annulus(r_min=0.27, r_max=0.30, height=0.025, sections=28), [34, 211, 238, 255])
            glow_ring.apply_translation([rx, 0.04, rz])
            parts.append(glow_ring)

            hub = _paint_mesh(trimesh.creation.cylinder(radius=0.085, height=0.12, sections=16), [203, 213, 225, 255])
            hub.apply_translation([rx, 0.09, rz])
            parts.append(hub)

        mesh = trimesh.util.concatenate(parts)

    else:
        mesh = _paint_mesh(trimesh.creation.icosphere(subdivisions=3, radius=1.0), [139, 92, 246, 255])

    mesh.fix_normals()
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    mesh.export(str(output_path), file_type="glb")
    return mesh
