"""
Parametric CAD-precision Blender generator for TUA Mission Control Center Furniture:
  1. assets/models/tua/tua-console-desk.glb   (shared sculpted shell for all 4 mission desks)
  2. assets/models/tua/tua-orbit-plinth.glb   (centerpiece holographic Earth orbit projector plinth)

Run from project root:
  blender --background --python scripts/blender/build_tua_interior_furniture.py

Coordinate mapping (Three.js Y-up -> Blender Z-up for glTF export_yup=True):
  Three.js (x, y, z)  <=>  Blender (x, -z, y)
"""

import math
import os
import bpy
import bmesh
from mathutils import Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(PROJECT_ROOT, "assets", "models", "tua")


def to_bl(x, y, z):
    return Vector((float(x), float(-z), float(y)))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def create_mesh_obj(name, bm, mat):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_beveled_box(bm, cx, cy, cz, sx, sy, sz, bevel=0.0, rot_x_three=0.0, rot_y_three=0.0, rot_z_three=0.0):
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    scale_m = Matrix.Diagonal((sx, sz, sy, 1.0))
    # Map Three.js Euler (rotX around X, rotY around Y_up=Z_bl, rotZ around Z_three=-Y_bl)
    rx = Matrix.Rotation(rot_x_three, 4, "X") if abs(rot_x_three) > 1e-6 else Matrix.Identity(4)
    ry = Matrix.Rotation(rot_y_three, 4, "Z") if abs(rot_y_three) > 1e-6 else Matrix.Identity(4)
    rz = Matrix.Rotation(-rot_z_three, 4, "Y") if abs(rot_z_three) > 1e-6 else Matrix.Identity(4)
    trans_m = Matrix.Translation(to_bl(cx, cy, cz))
    bmesh.ops.transform(bm, matrix=trans_m @ ry @ rx @ rz @ scale_m, verts=verts)
    if bevel > 0.0:
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(
            bm,
            geom=edges,
            offset=bevel,
            offset_type="OFFSET",
            segments=2,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )


def add_extruded_profile_x(bm, pts_zy, x_start, x_end, bevel=0.0):
    """Extrude a closed 2D polygon in Three.js (z, y) plane along Three.js X."""
    v0 = [bm.verts.new(to_bl(x_start, y, z)) for (z, y) in pts_zy]
    v1 = [bm.verts.new(to_bl(x_end, y, z)) for (z, y) in pts_zy]
    n = len(pts_zy)
    bm.faces.new(v0)
    bm.faces.new(list(reversed(v1)))
    side_edges = []
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new([v0[i], v0[j], v1[j], v1[i]])
        side_edges.extend(f.edges)
    if bevel > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(set(side_edges)),
            offset=bevel,
            offset_type="OFFSET",
            segments=2,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )


def add_lathe_solid(bm, profile_ry, segments=48, cy_offset=0.0):
    """Revolve a closed (radius, y) profile around Three.js Y-axis."""
    rings = []
    for r, y in profile_ry:
        ring = []
        for i in range(segments):
            a = (i / segments) * math.tau
            ring.append(bm.verts.new(to_bl(math.cos(a) * r, y + cy_offset, math.sin(a) * r)))
        rings.append(ring)
    m = len(rings)
    for k in range(m - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new([r0[i], r0[j], r1[j], r1[i]])
    # Cap top and bottom if open radius > 0
    if profile_ry[0][0] > 1e-4:
        bm.faces.new(list(reversed(rings[0])))
    if profile_ry[-1][0] > 1e-4:
        bm.faces.new(rings[-1])


def export_glb(filename):
    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
    )
    print(f"Exported -> {out_path}")


# =============================================================================
# 1. TUA MISSION CONTROL CONSOLE DESK (tua-console-desk.glb)
#    Exact compatibility with buildConsoleDesk():
#    - Tabletop top surface: y = 1.015 (deckOverlay at y = 1.018)
#    - Live screen plane: (-0.32, 1.56, -0.34), size 1.92x0.96, rotX = -0.14
# =============================================================================
def build_console_desk():
    clear_scene()
    mat_carbon = make_pbr_mat("Mat_ConsoleCarbon", (0.10, 0.14, 0.20), metallic=0.58, roughness=0.34)
    mat_titanium = make_pbr_mat("Mat_ConsoleTitanium", (0.19, 0.27, 0.36), metallic=0.72, roughness=0.28)
    mat_ceramic = make_pbr_mat("Mat_ConsoleCeramic", (0.76, 0.82, 0.88), metallic=0.22, roughness=0.44)
    mat_copper = make_pbr_mat("Mat_ConsoleCopper", (0.84, 0.62, 0.40), metallic=0.84, roughness=0.24)
    mat_cyan = make_pbr_mat(
        "Mat_ConsoleCyan",
        (0.28, 0.78, 0.98),
        metallic=0.0,
        roughness=0.2,
        emission=(0.24, 0.76, 0.98),
        emission_strength=1.5,
    )

    bm_carbon = bmesh.new()
    bm_titanium = bmesh.new()
    bm_ceramic = bmesh.new()
    bm_copper = bmesh.new()
    bm_cyan = bmesh.new()

    # Chamfered stepped plinth footing (y = 0..0.10)
    add_beveled_box(bm_carbon, 0.0, 0.05, 0.02, 3.42, 0.10, 1.74, bevel=0.02)
    add_beveled_box(bm_copper, 0.0, 0.095, 0.87, 3.24, 0.02, 0.03, bevel=0.004)

    # Sculpted cantilevered aerospace side cheek wings (x = ±1.36)
    cheek_profile = [
        (-0.62, 0.09),
        (0.66, 0.09),
        (0.76, 0.22),
        (0.56, 0.89),
        (0.74, 0.92),
        (0.74, 1.00),
        (-0.66, 1.00),
        (-0.74, 0.84),
        (-0.70, 0.24),
    ]
    for sx in (-1.0, 1.0):
        x0 = sx * 1.36 - 0.13
        x1 = sx * 1.36 + 0.13
        add_extruded_profile_x(bm_titanium, cheek_profile, x0, x1, bevel=0.022)
        # Brushed-copper front accent strip along the angled cheek edge
        add_beveled_box(bm_copper, sx * 1.36, 0.54, 0.67, 0.055, 0.66, 0.045, bevel=0.008, rot_x_three=0.28)
        # Ceramic outer side inlay panel
        add_beveled_box(bm_ceramic, sx * 1.495, 0.52, -0.02, 0.025, 0.56, 0.88, bevel=0.006)
        # Subtle cyan status slit on outer cheek
        add_beveled_box(bm_cyan, sx * 1.512, 0.72, 0.12, 0.015, 0.04, 0.52, bevel=0.0)

    # Recessed central technical chassis + angled ventilation louvers
    add_beveled_box(bm_carbon, 0.0, 0.50, -0.10, 2.46, 0.76, 0.88, bevel=0.025)
    for vy in (0.26, 0.38, 0.50, 0.62, 0.74):
        add_beveled_box(bm_titanium, 0.0, vy, 0.35, 2.18, 0.035, 0.04, bevel=0.006)
    # Rear service access panels
    for rx in (-0.62, 0.62):
        add_beveled_box(bm_titanium, rx, 0.50, -0.555, 1.05, 0.62, 0.035, bevel=0.008)

    # Sculpted beveled worktop deck (top surface strictly at y = 1.015)
    add_beveled_box(bm_titanium, 0.0, 0.960, 0.08, 3.26, 0.11, 1.44, bevel=0.022)
    # Soft chamfered front wrist-rest lip
    add_beveled_box(bm_carbon, 0.0, 0.995, 0.78, 3.06, 0.045, 0.10, bevel=0.012)
    # Recessed brushed-copper tray border around right-side hardware exhibit zone
    add_beveled_box(bm_copper, 0.92, 1.016, 0.14, 1.12, 0.012, 1.04, bevel=0.003)
    add_beveled_box(bm_carbon, 0.92, 1.018, 0.14, 1.06, 0.012, 0.98, bevel=0.002)

    # Twin articulated hydraulic monitor arms + deeply beveled display housing
    # Screen center: (-0.32, 1.56, -0.34), rotX = -0.14
    for ax in (-0.86, 0.22):
        add_beveled_box(bm_titanium, ax, 1.12, -0.44, 0.12, 0.28, 0.14, bevel=0.015)
        add_beveled_box(bm_copper, ax, 1.24, -0.44, 0.14, 0.05, 0.16, bevel=0.008)
        add_beveled_box(bm_carbon, ax, 1.38, -0.42, 0.09, 0.28, 0.10, bevel=0.01, rot_x_three=-0.14)

    # Main beveled telemetry screen frame backing (strictly behind screen z = -0.34)
    add_beveled_box(bm_carbon, -0.32, 1.56, -0.40, 2.08, 1.10, 0.085, bevel=0.02, rot_x_three=-0.14)
    # Sculpted titanium outer shroud + brushed-copper glare visor hood
    add_beveled_box(bm_titanium, -0.32, 2.115, -0.47, 2.12, 0.055, 0.14, bevel=0.012, rot_x_three=-0.14)
    add_beveled_box(bm_copper, -0.32, 2.145, -0.46, 2.06, 0.025, 0.11, bevel=0.006, rot_x_three=-0.14)
    add_beveled_box(bm_titanium, -0.32, 1.015, -0.31, 2.10, 0.055, 0.12, bevel=0.01, rot_x_three=-0.14)
    for sx in (-1.345, 0.705):
        add_beveled_box(bm_titanium, sx, 1.56, -0.39, 0.06, 1.12, 0.12, bevel=0.01, rot_x_three=-0.14)
    # Rear glowing telemetry spine on the back of monitor housing
    add_beveled_box(bm_cyan, -0.32, 1.56, -0.452, 1.48, 0.04, 0.02, bevel=0.0, rot_x_three=-0.14)

    create_mesh_obj("TUA_Console_Carbon", bm_carbon, mat_carbon)
    create_mesh_obj("TUA_Console_Titanium", bm_titanium, mat_titanium)
    create_mesh_obj("TUA_Console_Ceramic", bm_ceramic, mat_ceramic)
    create_mesh_obj("TUA_Console_Copper", bm_copper, mat_copper)
    create_mesh_obj("TUA_Console_Cyan", bm_cyan, mat_cyan)
    export_glb("tua-console-desk.glb")


# =============================================================================
# 2. CENTERPIECE HOLOGRAPHIC EARTH ORBIT PLINTH (tua-orbit-plinth.glb)
#    Exact compatibility with tableGroup at (0, 0, 0), height 0..0.62, r = 2.37..2.76
# =============================================================================
def build_orbit_plinth():
    clear_scene()
    mat_hull = make_pbr_mat("Mat_PlinthHull", (0.13, 0.19, 0.26), metallic=0.66, roughness=0.32)
    mat_hull_dark = make_pbr_mat("Mat_PlinthDark", (0.07, 0.11, 0.16), metallic=0.72, roughness=0.30)
    mat_ceramic = make_pbr_mat("Mat_PlinthCeramic", (0.76, 0.83, 0.90), metallic=0.22, roughness=0.45)
    mat_copper = make_pbr_mat("Mat_PlinthCopper", (0.84, 0.62, 0.40), metallic=0.84, roughness=0.24)
    mat_cyan = make_pbr_mat(
        "Mat_PlinthCyan",
        (0.24, 0.78, 0.98),
        metallic=0.0,
        roughness=0.18,
        emission=(0.18, 0.76, 0.98),
        emission_strength=1.8,
    )

    bm_hull = bmesh.new()
    bm_dark = bmesh.new()
    bm_ceramic = bmesh.new()
    bm_copper = bmesh.new()
    bm_cyan = bmesh.new()

    # Stepped chamfered primary lathe body (0..0.60m)
    main_profile = [
        (2.84, 0.00),
        (2.84, 0.06),
        (2.74, 0.12),
        (2.68, 0.34),
        (2.50, 0.44),
        (2.44, 0.56),
        (2.36, 0.62),
        (1.94, 0.62),
        (1.88, 0.56),
    ]
    add_lathe_solid(bm_hull, main_profile, segments=48)

    # Recessed central dark optical projector well (r = 0..1.90)
    well_profile = [
        (1.90, 0.54),
        (1.88, 0.57),
        (1.20, 0.57),
        (0.95, 0.60),
        (0.01, 0.60),
    ]
    add_lathe_solid(bm_dark, well_profile, segments=48)

    # Upper sculpted ceramic collar ring
    collar_profile = [
        (2.54, 0.42),
        (2.58, 0.46),
        (2.50, 0.56),
        (2.42, 0.56),
        (2.46, 0.45),
    ]
    add_lathe_solid(bm_ceramic, collar_profile, segments=48)

    # Brushed-copper precision rim ring at top lip + lower base reveal
    copper_top = [
        (2.38, 0.60),
        (2.42, 0.625),
        (2.34, 0.64),
        (2.26, 0.625),
        (2.26, 0.60),
    ]
    add_lathe_solid(bm_copper, copper_top, segments=48)

    # Glowing optical projector ring around inner lens well
    cyan_ring = [
        (1.96, 0.585),
        (2.04, 0.628),
        (1.92, 0.628),
        (1.88, 0.585),
    ]
    add_lathe_solid(bm_cyan, cyan_ring, segments=48)

    # 12 radial brushed-copper heat-sink / structural buttress fins around perimeter
    for i in range(12):
        ang = (i / 12.0) * math.tau
        r_mid = 2.66
        cx, cz = math.cos(ang) * r_mid, math.sin(ang) * r_mid
        add_beveled_box(bm_copper, cx, 0.28, cz, 0.34, 0.46, 0.085, bevel=0.012, rot_y_three=-ang)
        add_beveled_box(bm_dark, math.cos(ang) * 2.78, 0.16, math.sin(ang) * 2.78, 0.22, 0.24, 0.16, bevel=0.015, rot_y_three=-ang)

    # 4 cardinal telemetry projector pods aligned at 45°, 135°, 225°, 315° toward the 4 desks
    for k in range(4):
        ang = (k * 0.5 + 0.25) * math.pi
        px, pz = math.cos(ang) * 2.28, math.sin(ang) * 2.28
        add_beveled_box(bm_dark, px, 0.68, pz, 0.36, 0.16, 0.26, bevel=0.02, rot_y_three=-ang)
        add_beveled_box(bm_cyan, math.cos(ang) * 2.10, 0.69, math.sin(ang) * 2.10, 0.08, 0.07, 0.18, bevel=0.0, rot_y_three=-ang)

    create_mesh_obj("TUA_Plinth_Hull", bm_hull, mat_hull)
    create_mesh_obj("TUA_Plinth_Dark", bm_dark, mat_hull_dark)
    create_mesh_obj("TUA_Plinth_Ceramic", bm_ceramic, mat_ceramic)
    create_mesh_obj("TUA_Plinth_Copper", bm_copper, mat_copper)
    create_mesh_obj("TUA_Plinth_Cyan", bm_cyan, mat_cyan)
    export_glb("tua-orbit-plinth.glb")


if __name__ == "__main__":
    build_console_desk()
    build_orbit_plinth()
