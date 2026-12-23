"""
Parametric CAD-precision Blender generator for TUA Spacecraft & Hardware GLBs:
  1. assets/models/tua/launch-vehicle.glb
  2. assets/models/tua/launch-pad.glb
  3. assets/models/tua/turksat-6a.glb
  4. assets/models/tua/imece.glb
  5. assets/models/tua/parabolic-antenna.glb

Preserves exact world-space dimensions, origins, and facing axes expected by
src/core/city_webgl/tua_mission_center_3d.js (upgradeMissionModel).

Run from project root:
  blender --background --python scripts/blender/build_tua_spacecraft_assets.py
"""

import math
import os
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(PROJECT_ROOT, "assets", "models", "tua")


def to_bl(x, y, z):
    """Convert Three.js (x, y_up, z) to Blender (x, -z, y) for glTF export_yup=True."""
    return Vector((float(x), float(-z), float(y)))


def rot_three_to_bl(rx=0.0, ry=0.0, rz=0.0):
    """Build 4x4 rotation matrix in Blender space matching Three.js XYZ Euler (rx, ry, rz)."""
    m_x = Matrix.Rotation(rx, 4, "X") if abs(rx) > 1e-6 else Matrix.Identity(4)
    m_y = Matrix.Rotation(ry, 4, "Z") if abs(ry) > 1e-6 else Matrix.Identity(4)
    m_z = Matrix.Rotation(-rz, 4, "Y") if abs(rz) > 1e-6 else Matrix.Identity(4)
    return m_x @ m_y @ m_z


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.45, emission=None, emission_strength=0.0, coat=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if coat > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def create_mesh_obj(name, bm, mat, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_box(bm, cx, cy, cz, sx, sy, sz, bevel=0.0, rot=(0.0, 0.0, 0.0), parent_m=None):
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    m = Matrix.Translation(to_bl(cx, cy, cz)) @ rot_three_to_bl(*rot) @ Matrix.Diagonal((sx, sz, sy, 1.0))
    if parent_m is not None:
        m = parent_m @ m
    bmesh.ops.transform(bm, matrix=m, verts=verts)
    if bevel > 0.0:
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, offset_type="OFFSET", segments=2, profile=0.5, affect="EDGES", clamp_overlap=True)


def add_cyl(bm, cx, cy, cz, r_top, r_bot, height, segs=32, rot=(0.0, 0.0, 0.0), parent_m=None):
    res = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r_bot, radius2=r_top, depth=height
    )
    verts = res["verts"]
    m = Matrix.Translation(to_bl(cx, cy, cz)) @ rot_three_to_bl(*rot)
    if parent_m is not None:
        m = parent_m @ m
    bmesh.ops.transform(bm, matrix=m, verts=verts)


def add_strut(bm, a, b, radius, segs=10, parent_m=None):
    va = to_bl(*a)
    vb = to_bl(*b)
    diff = vb - va
    length = diff.length
    if length < 1e-5:
        return
    res = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=length)
    verts = res["verts"]
    q = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    m = Matrix.Translation((va + vb) * 0.5) @ q.to_matrix().to_4x4()
    if parent_m is not None:
        m = parent_m @ m
    bmesh.ops.transform(bm, matrix=m, verts=verts)


def add_lathe(bm, profile_ry, segs=48, offset=(0.0, 0.0, 0.0), rot=(0.0, 0.0, 0.0), parent_m=None, close_ends=True):
    rings = []
    m = Matrix.Translation(to_bl(*offset)) @ rot_three_to_bl(*rot)
    if parent_m is not None:
        m = parent_m @ m
    for r, y in profile_ry:
        ring = []
        for i in range(segs):
            a = (i / segs) * math.tau
            p = m @ to_bl(math.cos(a) * r, y, math.sin(a) * r)
            ring.append(bm.verts.new(p))
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new([r0[i], r0[j], r1[j], r1[i]])
    if close_ends:
        if profile_ry[0][0] > 1e-5:
            bm.faces.new(list(reversed(rings[0])))
        if profile_ry[-1][0] > 1e-5:
            bm.faces.new(rings[-1])


def add_torus(bm, cx, cy, cz, major_r, minor_r, maj_segs=48, min_segs=10, rot=(0.0, 0.0, 0.0), parent_m=None):
    m = Matrix.Translation(to_bl(cx, cy, cz)) @ rot_three_to_bl(*rot)
    if parent_m is not None:
        m = parent_m @ m
    rings = []
    for i in range(maj_segs):
        a = (i / maj_segs) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for j in range(min_segs):
            b = (j / min_segs) * math.tau
            r = major_r + math.cos(b) * minor_r
            y = math.sin(b) * minor_r
            ring.append(bm.verts.new(m @ to_bl(ca * r, y, sa * r)))
        rings.append(ring)
    for i in range(maj_segs):
        ni = (i + 1) % maj_segs
        for j in range(min_segs):
            nj = (j + 1) % min_segs
            bm.faces.new([rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]])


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
# 1. LAUNCH VEHICLE (launch-vehicle.glb)  height 0..0.99 m, vertical +Y
# =============================================================================
def build_launch_vehicle():
    clear_scene()
    m_ceramic = make_pbr_mat("LV_Ceramic", (0.91, 0.93, 0.92), metallic=0.14, roughness=0.34, coat=0.35)
    m_carbon = make_pbr_mat("LV_Carbon", (0.12, 0.16, 0.20), metallic=0.45, roughness=0.42)
    m_steel = make_pbr_mat("LV_Steel", (0.36, 0.43, 0.48), metallic=0.78, roughness=0.32)
    m_alum = make_pbr_mat("LV_Aluminum", (0.68, 0.74, 0.78), metallic=0.72, roughness=0.28)
    m_red = make_pbr_mat("LV_Crimson", (0.76, 0.14, 0.18), metallic=0.18, roughness=0.34, coat=0.30)
    m_copper = make_pbr_mat("LV_Copper", (0.82, 0.56, 0.34), metallic=0.86, roughness=0.25)

    bm_cer, bm_car, bm_stl, bm_alu, bm_red, bm_cop = [bmesh.new() for _ in range(6)]

    # Main white orbital core + ogive payload fairing (0.045..0.99 m)
    fuselage = [
        (0.001, 0.045), (0.078, 0.045), (0.084, 0.068), (0.084, 0.525),
        (0.080, 0.545), (0.080, 0.618), (0.095, 0.656), (0.100, 0.695),
        (0.100, 0.800), (0.090, 0.870), (0.064, 0.932), (0.028, 0.978), (0.001, 0.992)
    ]
    add_lathe(bm_cer, fuselage, segs=48)

    # Dark carbon interstage band + thrust skirt
    add_cyl(bm_car, 0, 0.575, 0, 0.0825, 0.0825, 0.072, segs=48)
    add_cyl(bm_car, 0, 0.055, 0, 0.085, 0.078, 0.032, segs=48)

    # 5 Clustered regenerative-cooled bell engine nozzles (1 center + 4 outer)
    nozzle_prof = [(0.008, 0.045), (0.015, 0.036), (0.021, 0.016), (0.024, 0.000), (0.021, 0.000), (0.017, 0.016), (0.010, 0.036)]
    add_lathe(bm_stl, nozzle_prof, segs=24, offset=(0, 0, 0), close_ends=False)
    for i in range(4):
        a = i * math.pi * 0.5 + math.pi * 0.25
        add_lathe(bm_stl, nozzle_prof, segs=24, offset=(math.cos(a) * 0.042, 0.002, math.sin(a) * 0.042), close_ends=False)

    # Turkish aerospace crimson livery bands & copper separation rings
    add_cyl(bm_red, 0, 0.475, 0, 0.0855, 0.0855, 0.026, segs=48)
    add_cyl(bm_red, 0, 0.705, 0, 0.1015, 0.1015, 0.016, segs=48)
    add_torus(bm_cop, 0, 0.655, 0, 0.095, 0.0045, maj_segs=48, min_segs=8)
    add_torus(bm_alu, 0, 0.538, 0, 0.084, 0.0045, maj_segs=48, min_segs=8)
    add_torus(bm_alu, 0, 0.125, 0, 0.085, 0.0045, maj_segs=48, min_segs=8)

    # 4 External avionics/LOX raceways + swept beveled delta aero-fins + upper grid-fin pods
    for i in range(4):
        a = i * math.pi * 0.5
        sx, sz = math.sin(a), math.cos(a)
        # Avionics raceway tunnel
        add_box(bm_alu, sx * 0.085, 0.31, sz * 0.085, 0.015, 0.38, 0.018, bevel=0.003, rot=(0, a, 0))
        # Swept stabilizer fin + copper leading edge
        add_box(bm_car, sx * 0.108, 0.115, sz * 0.108, 0.012, 0.125, 0.068, bevel=0.003, rot=(0.24, a, 0))
        add_box(bm_stl, sx * 0.132, 0.088, sz * 0.132, 0.016, 0.072, 0.016, bevel=0.003, rot=(0, a, 0))
        # Interstage titanium grid-fin actuator pod
        add_box(bm_stl, sx * 0.088, 0.585, sz * 0.088, 0.024, 0.032, 0.016, bevel=0.003, rot=(0, a, 0))

    create_mesh_obj("LV_Ceramic", bm_cer, m_ceramic)
    create_mesh_obj("LV_Carbon", bm_car, m_carbon)
    create_mesh_obj("LV_Steel", bm_stl, m_steel)
    create_mesh_obj("LV_Aluminum", bm_alu, m_alum)
    create_mesh_obj("LV_Crimson", bm_red, m_red)
    create_mesh_obj("LV_Copper", bm_cop, m_copper)
    export_glb("launch-vehicle.glb")


# =============================================================================
# 2. LAUNCH PAD & SERVICE GANTRY (launch-pad.glb)
# =============================================================================
def build_launch_pad():
    clear_scene()
    m_dark = make_pbr_mat("LP_Dark", (0.14, 0.18, 0.22), metallic=0.42, roughness=0.48)
    m_steel = make_pbr_mat("LP_Steel", (0.30, 0.38, 0.44), metallic=0.72, roughness=0.36)
    m_alum = make_pbr_mat("LP_Aluminum", (0.68, 0.74, 0.78), metallic=0.70, roughness=0.30)
    m_amber = make_pbr_mat("LP_Amber", (0.94, 0.66, 0.22), metallic=0.30, roughness=0.38)
    m_red = make_pbr_mat("LP_Red", (0.78, 0.16, 0.20), metallic=0.25, roughness=0.36)

    bm_dk, bm_stl, bm_alu, bm_amb, bm_red = [bmesh.new() for _ in range(5)]

    # Stepped chamfered launch concrete deck & flame trench
    add_cyl(bm_dk, 0, 0.034, 0, 0.44, 0.49, 0.068, segs=48)
    add_cyl(bm_stl, 0, 0.084, 0, 0.39, 0.42, 0.042, segs=48)
    add_torus(bm_amb, 0, 0.107, 0, 0.335, 0.010, maj_segs=48, min_segs=10)
    # 4 Hold-down launch clamps around central rocket exhaust port
    for i in range(4):
        a = i * math.pi * 0.5 + math.pi * 0.25
        add_box(bm_amb, math.cos(a) * 0.115, 0.125, math.sin(a) * 0.115, 0.032, 0.052, 0.042, bevel=0.004, rot=(0, -a, 0))

    # 4-Column cross-braced steel lattice service gantry tower at (0.28, y, -0.122)
    cols = [(0.214, -0.20), (0.346, -0.20), (0.214, -0.045), (0.346, -0.045)]
    for cx, cz in cols:
        add_box(bm_stl, cx, 0.46, cz, 0.024, 0.72, 0.024, bevel=0.003)
    for lvl in range(4):
        y0 = 0.16 + lvl * 0.155
        y1 = y0 + 0.155
        add_box(bm_stl, 0.28, y0, -0.122, 0.175, 0.020, 0.202, bevel=0.003)
        # X-bracing struts on front & back faces
        add_strut(bm_alu, (0.214, y0, -0.045), (0.346, y1, -0.045), 0.007)
        add_strut(bm_alu, (0.346, y0, -0.045), (0.214, y1, -0.045), 0.007)
        add_strut(bm_alu, (0.214, y0, -0.200), (0.346, y1, -0.200), 0.007)
        add_strut(bm_alu, (0.346, y0, -0.200), (0.214, y1, -0.200), 0.007)
    # Top crane deck + lightning arrester spire
    add_box(bm_amb, 0.28, 0.81, -0.122, 0.195, 0.032, 0.210, bevel=0.004)
    add_cyl(bm_alu, 0.34, 0.90, -0.19, 0.004, 0.010, 0.16, segs=12)
    # Swing-arm cryo umbilical boom reaching toward rocket upper stage
    add_strut(bm_alu, (0.22, 0.73, -0.113), (0.085, 0.635, -0.032), 0.011)
    add_strut(bm_amb, (0.22, 0.56, -0.113), (0.090, 0.510, -0.032), 0.008)

    # Twin deluge water-suppression towers on front pad
    for sx in (-0.25, 0.25):
        add_cyl(bm_red, sx, 0.135, 0.19, 0.022, 0.026, 0.068, segs=18)
        add_cyl(bm_alu, sx, 0.178, 0.19, 0.012, 0.018, 0.024, segs=14)

    create_mesh_obj("LP_Dark", bm_dk, m_dark, smooth=False)
    create_mesh_obj("LP_Steel", bm_stl, m_steel, smooth=False)
    create_mesh_obj("LP_Aluminum", bm_alu, m_alum)
    create_mesh_obj("LP_Amber", bm_amb, m_amber, smooth=False)
    create_mesh_obj("LP_Red", bm_red, m_red)
    export_glb("launch-pad.glb")


# =============================================================================
# SHARED HELPER: PARABOLIC DISH REFLECTOR (facing local +Z)
# =============================================================================
def add_parabolic_dish(bm_dish, bm_metal, bm_gold, diameter, offset=(0, 0, 0), rot=(0, 0, 0), parent_m=None):
    r = diameter * 0.5
    depth = r * 0.36
    local_m = Matrix.Translation(to_bl(*offset)) @ rot_three_to_bl(*rot)
    if parent_m is not None:
        local_m = parent_m @ local_m

    # Spun parabolic shell facing +Z (build along +Y then rotate +90° around X)
    prof = []
    steps = 14
    for i in range(steps + 1):
        f = i / steps
        prof.append((max(0.001, r * f), depth * f * f))
    # Add outer rim lip & back wall thickness so dish is solid (no backface holes)
    for i in range(steps, -1, -1):
        f = i / steps
        prof.append((max(0.001, r * f), depth * f * f - r * 0.045))
    add_lathe(bm_dish, prof, segs=40, rot=(math.pi * 0.5, 0, 0), parent_m=local_m, close_ends=False)
    add_torus(bm_metal, 0, 0, depth, r, r * 0.024, maj_segs=40, min_segs=8, rot=(math.pi * 0.5, 0, 0), parent_m=local_m)

    # Rear structural spider ribs (6 radial ribs behind the dish)
    for k in range(6):
        ang = (k / 6.0) * math.tau
        add_strut(bm_metal, (0, 0, -r * 0.05), (math.cos(ang) * r * 0.90, math.sin(ang) * r * 0.90, depth * 0.78), r * 0.016, segs=8, parent_m=local_m)

    # Tripod feed-horn struts + gold-plated corrugated feed horn at focal point
    for k in range(3):
        ang = k * math.tau / 3.0 + math.pi / 6.0
        add_strut(
            bm_metal,
            (math.cos(ang) * r * 0.90, math.sin(ang) * r * 0.90, depth * 0.84),
            (0, 0, r * 0.78),
            r * 0.018,
            segs=8,
            parent_m=local_m,
        )
    add_cyl(bm_gold, 0, 0, r * 0.80, r * 0.11, r * 0.055, r * 0.24, segs=24, rot=(math.pi * 0.5, 0, 0), parent_m=local_m)
    add_torus(bm_gold, 0, 0, r * 0.70, r * 0.095, r * 0.016, maj_segs=24, min_segs=8, rot=(math.pi * 0.5, 0, 0), parent_m=local_m)


# =============================================================================
# 3 & 4. SATELLITES: TURKSAT 6A (geo=True) & IMECE (geo=False)
# =============================================================================
def build_satellite(geo=True):
    clear_scene()
    m_bus = make_pbr_mat("Sat_GoldMLI" if geo else "Sat_AlumBus", (0.82, 0.64, 0.26) if geo else (0.70, 0.76, 0.80), metallic=0.82, roughness=0.30)
    m_dark = make_pbr_mat("Sat_Carbon", (0.12, 0.16, 0.21), metallic=0.45, roughness=0.42)
    m_alum = make_pbr_mat("Sat_Aluminum", (0.72, 0.78, 0.82), metallic=0.74, roughness=0.28)
    m_solar = make_pbr_mat("Sat_SolarCell", (0.09, 0.20, 0.38), metallic=0.36, roughness=0.22, coat=0.60)
    m_dish = make_pbr_mat("Sat_CeramicDish", (0.90, 0.93, 0.94), metallic=0.18, roughness=0.38)
    m_lens = make_pbr_mat("Sat_OpticLens", (0.06, 0.20, 0.34), metallic=0.32, roughness=0.08, coat=0.85)

    bm_bus, bm_dk, bm_alu, bm_sol, bm_dsh, bm_lns = [bmesh.new() for _ in range(6)]
    tilt_m = rot_three_to_bl(0.24, -0.16, -0.12)

    # Beveled main satellite bus + structural longerons + top/bottom MLI thermal caps
    add_box(bm_dk, 0, 0, 0, 0.39, 0.34, 0.34, bevel=0.018, parent_m=tilt_m)
    add_box(bm_bus, 0, 0.175, 0, 0.415, 0.036, 0.365, bevel=0.008, parent_m=tilt_m)
    add_box(bm_bus, 0, -0.175, 0, 0.415, 0.036, 0.365, bevel=0.008, parent_m=tilt_m)
    for sx in (-0.188, 0.188):
        for sz in (-0.164, 0.164):
            add_box(bm_alu, sx, 0, sz, 0.028, 0.375, 0.028, bevel=0.005, parent_m=tilt_m)

    # Hinged multi-panel solar array wings with framed photovoltaic cells & busbars
    panel_count = 3 if geo else 2
    panel_depth = 0.275 if geo else 0.255
    for side in (-1.0, 1.0):
        wing_m = tilt_m @ Matrix.Translation(to_bl(side * 0.24, 0, 0)) @ rot_three_to_bl(0, 0, side * (0.095 if geo else 0.18))
        add_strut(bm_alu, (-0.055 * side, 0, 0), (0.12 * side, 0, 0), 0.017, segs=10, parent_m=wing_m)
        for idx in range(panel_count):
            px = side * (0.206 + idx * 0.238)
            add_box(bm_alu, px, 0, 0, 0.226, 0.020, panel_depth, bevel=0.004, parent_m=wing_m)
            add_box(bm_sol, px, 0, 0, 0.208, 0.024, panel_depth - 0.018, bevel=0.0, parent_m=wing_m)
            # Silver cell divider grid ribs
            for gz in (-0.06, 0.0, 0.06):
                add_box(bm_alu, px, 0, gz, 0.212, 0.026, 0.005, bevel=0.0, parent_m=wing_m)
            # Inter-panel hinge bracket
            add_strut(bm_dk, (px - 0.118, 0.012, 0.098), (px + 0.118, 0.012, 0.098), 0.007, segs=8, parent_m=wing_m)

    if geo:
        # Türksat 6A: 3 precision Ka/Ku-band parabolic reflectors + thermal radiator fins
        add_parabolic_dish(bm_dsh, bm_alu, bm_bus, 0.32, (-0.215, 0.075, 0.12), (-0.18, -0.28, 0.12), parent_m=tilt_m)
        add_parabolic_dish(bm_dsh, bm_alu, bm_bus, 0.27, (0.205, -0.077, 0.125), (0.12, 0.29, -0.18), parent_m=tilt_m)
        add_parabolic_dish(bm_dsh, bm_alu, bm_bus, 0.20, (0.023, 0.190, -0.096), (-0.28, math.pi, 0), parent_m=tilt_m)
        for rx in (-0.10, 0.10):
            add_box(bm_dsh, rx, 0, -0.182, 0.125, 0.255, 0.022, bevel=0.004, parent_m=tilt_m)
    else:
        # İMECE: High-res Electro-Optical telescope baffle + sapphire objective lens + star trackers
        add_cyl(bm_bus, 0, -0.035, 0.245, 0.108, 0.122, 0.17, segs=36, rot=(math.pi * 0.5, 0, 0), parent_m=tilt_m)
        add_torus(bm_dk, 0, -0.035, 0.332, 0.088, 0.015, maj_segs=36, min_segs=10, rot=(math.pi * 0.5, 0, 0), parent_m=tilt_m)
        add_cyl(bm_lns, 0, -0.035, 0.318, 0.076, 0.076, 0.016, segs=32, rot=(math.pi * 0.5, 0, 0), parent_m=tilt_m)
        for sx in (-0.12, 0.12):
            add_box(bm_dsh, sx, 0.100, 0.202, 0.088, 0.072, 0.062, bevel=0.008, parent_m=tilt_m)
            add_strut(bm_alu, (sx, 0.17, -0.10), (sx * 1.4, 0.285, -0.19), 0.006, segs=8, parent_m=tilt_m)

    create_mesh_obj("Sat_Bus", bm_bus, m_bus)
    create_mesh_obj("Sat_Dark", bm_dk, m_dark)
    create_mesh_obj("Sat_Alum", bm_alu, m_alum)
    create_mesh_obj("Sat_Solar", bm_sol, m_solar, smooth=False)
    create_mesh_obj("Sat_Dish", bm_dsh, m_dish)
    if not geo:
        create_mesh_obj("Sat_Lens", bm_lns, m_lens)
    export_glb("turksat-6a.glb" if geo else "imece.glb")


# =============================================================================
# 5. PARABOLIC DEEP-SPACE COMMUNICATIONS ANTENNA (parabolic-antenna.glb)
# =============================================================================
def build_parabolic_antenna():
    clear_scene()
    m_dish = make_pbr_mat("Ant_DishCeramic", (0.88, 0.92, 0.94), metallic=0.28, roughness=0.40)
    m_steel = make_pbr_mat("Ant_Steel", (0.28, 0.36, 0.42), metallic=0.74, roughness=0.34)
    m_alum = make_pbr_mat("Ant_Aluminum", (0.70, 0.76, 0.80), metallic=0.76, roughness=0.28)
    m_gold = make_pbr_mat("Ant_GoldFeed", (0.84, 0.64, 0.30), metallic=0.86, roughness=0.24)
    m_dark = make_pbr_mat("Ant_DarkGimbal", (0.14, 0.18, 0.22), metallic=0.52, roughness=0.40)

    bm_dsh, bm_stl, bm_alu, bm_gld, bm_dk = [bmesh.new() for _ in range(5)]

    add_parabolic_dish(bm_dsh, bm_alu, bm_gld, 0.84, (0, 0.055, 0.015), (-0.29, 0, 0))
    # Rear counterweight / RF receiver housing + machined elevation gimbal yoke
    add_box(bm_stl, 0, -0.048, -0.040, 0.20, 0.11, 0.17, bevel=0.014)
    add_cyl(bm_gld, 0, -0.048, -0.135, 0.048, 0.048, 0.04, segs=24, rot=(math.pi * 0.5, 0, 0))
    for sx in (-0.15, 0.15):
        add_strut(bm_alu, (sx, -0.145, -0.06), (sx * 0.58, 0.02, 0.0), 0.020, segs=12)
    add_cyl(bm_dk, 0, -0.152, -0.06, 0.155, 0.175, 0.052, segs=36)

    create_mesh_obj("Ant_Dish", bm_dsh, m_dish)
    create_mesh_obj("Ant_Steel", bm_stl, m_steel, smooth=False)
    create_mesh_obj("Ant_Aluminum", bm_alu, m_alum)
    create_mesh_obj("Ant_Gold", bm_gld, m_gold)
    create_mesh_obj("Ant_Dark", bm_dk, m_dark)
    export_glb("parabolic-antenna.glb")


if __name__ == "__main__":
    build_launch_vehicle()
    build_launch_pad()
    build_satellite(geo=True)
    build_satellite(geo=False)
    build_parabolic_antenna()
