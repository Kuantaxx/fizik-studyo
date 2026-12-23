"""
Parametric CAD-precision Blender generator for TUA Mission Control Center Interior.
Produces: assets/models/tua/tua-mission-hall.glb
Spacious Grand Hall Dimensions: 36.0 m (W) x 56.0 m (D) x 11.8 m (H)

Run from project root:
  blender --background --python scripts/blender/build_tua_mission_hall.py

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
OUT_GLB = os.path.join(PROJECT_ROOT, "assets", "models", "tua", "tua-mission-hall.glb")


def to_bl(x, y, z):
    """Convert Three.js (x, y_up, z) to Blender (x, -z, y)."""
    return Vector((float(x), float(-z), float(y)))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0, alpha=1.0):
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
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    return mat


def create_mesh_obj(name, bm, mat):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer.data[loop_idx].uv = (v.x * 0.22, v.y * 0.22)
            elif ax >= ay:
                uv_layer.data[loop_idx].uv = (v.y * 0.22, v.z * 0.22)
            else:
                uv_layer.data[loop_idx].uv = (v.x * 0.22, v.z * 0.22)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_beveled_box(bm, cx, cy, cz, sx, sy, sz, bevel=0.0, rot_y_three=0.0):
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    scale_m = Matrix.Diagonal((sx, sz, sy, 1.0))
    rot_m = Matrix.Rotation(rot_y_three, 4, "Z") if abs(rot_y_three) > 1e-6 else Matrix.Identity(4)
    trans_m = Matrix.Translation(to_bl(cx, cy, cz))
    bmesh.ops.transform(bm, matrix=trans_m @ rot_m @ scale_m, verts=verts)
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


def add_extruded_profile_z(bm, pts_xy, z_start, z_end, bevel=0.0):
    v_front = [bm.verts.new(to_bl(x, y, z_start)) for (x, y) in pts_xy]
    v_back = [bm.verts.new(to_bl(x, y, z_end)) for (x, y) in pts_xy]
    n = len(pts_xy)
    bm.faces.new(v_front)
    bm.faces.new(list(reversed(v_back)))
    side_edges = []
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new([v_front[i], v_front[j], v_back[j], v_back[i]])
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


def add_ring_cylinder(bm, cx, cy, cz, r_outer, r_inner, height, segments=72):
    y0 = cy - height * 0.5
    y1 = cy + height * 0.5
    top_out, top_in, bot_out, bot_in = [], [], [], []
    for i in range(segments):
        a = (i / segments) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        top_out.append(bm.verts.new(to_bl(cx + ca * r_outer, y1, cz + sa * r_outer)))
        top_in.append(bm.verts.new(to_bl(cx + ca * r_inner, y1, cz + sa * r_inner)))
        bot_out.append(bm.verts.new(to_bl(cx + ca * r_outer, y0, cz + sa * r_outer)))
        bot_in.append(bm.verts.new(to_bl(cx + ca * r_inner, y0, cz + sa * r_inner)))
    for i in range(segments):
        j = (i + 1) % segments
        bm.faces.new([top_out[i], top_out[j], top_in[j], top_in[i]])
        bm.faces.new([bot_in[i], bot_in[j], bot_out[j], bot_out[i]])
        bm.faces.new([bot_out[i], bot_out[j], top_out[j], top_out[i]])
        bm.faces.new([top_in[i], top_in[j], bot_in[j], bot_in[i]])


def build_tua_mission_hall():
    clear_scene()

    mat_ceramic = make_pbr_mat("Mat_CeramicWall", (0.76, 0.83, 0.90), metallic=0.22, roughness=0.46)
    mat_hull = make_pbr_mat("Mat_TitaniumHull", (0.14, 0.20, 0.27), metallic=0.62, roughness=0.34)
    mat_hull_dark = make_pbr_mat("Mat_TitaniumDark", (0.08, 0.12, 0.17), metallic=0.68, roughness=0.32)
    mat_copper = make_pbr_mat("Mat_BrushedCopper", (0.83, 0.62, 0.41), metallic=0.82, roughness=0.26)
    mat_floor = make_pbr_mat("Mat_FloorDeck", (0.16, 0.21, 0.27), metallic=0.28, roughness=0.36)
    mat_viewport = make_pbr_mat(
        "Mat_ViewportGlass",
        (0.11, 0.22, 0.34),
        metallic=0.18,
        roughness=0.14,
        emission=(0.10, 0.28, 0.46),
        emission_strength=0.65,
    )
    mat_led = make_pbr_mat(
        "Mat_OverheadLED",
        (0.86, 0.94, 1.0),
        metallic=0.0,
        roughness=0.2,
        emission=(0.86, 0.94, 1.0),
        emission_strength=1.8,
    )
    mat_cyan = make_pbr_mat(
        "Mat_AccentCyan",
        (0.32, 0.76, 0.98),
        metallic=0.0,
        roughness=0.25,
        emission=(0.24, 0.76, 0.98),
        emission_strength=1.6,
    )
    mat_glass_rail = make_pbr_mat(
        "Mat_BalustradeGlass",
        (0.55, 0.80, 0.96),
        metallic=0.05,
        roughness=0.10,
        alpha=0.34,
    )

    bm_ceramic = bmesh.new()
    bm_hull = bmesh.new()
    bm_hull_dark = bmesh.new()
    bm_copper = bmesh.new()
    bm_floor = bmesh.new()
    bm_viewport = bmesh.new()
    bm_led = bmesh.new()
    bm_cyan = bmesh.new()
    bm_glass_rail = bmesh.new()

    # =========================================================================
    # 1. GRAND AEROSPACE FLOOR DECK (36.0 m W x 56.0 m D)
    # =========================================================================
    add_beveled_box(bm_floor, 0.0, -0.18, 0.0, 36.4, 0.36, 56.4, bevel=0.0)
    # Wide central ceremonial promenade spine (x: ±2.6m) + glowing cyan rails
    add_beveled_box(bm_hull_dark, 0.0, 0.006, 0.0, 5.20, 0.014, 55.4, bevel=0.004)
    for sx in (-2.58, 2.58):
        add_beveled_box(bm_cyan, sx, 0.014, 0.0, 0.048, 0.012, 55.2, bevel=0.0)
    # Perimeter technical cable-trench grates (x = ±17.1)
    for sx in (-17.15, 17.15):
        add_beveled_box(bm_hull_dark, sx, 0.006, 0.0, 0.50, 0.012, 54.6, bevel=0.0)
        add_beveled_box(bm_copper, sx - (0.26 if sx > 0 else -0.26), 0.010, 0.0, 0.035, 0.010, 54.6, bevel=0.0)
    # Concentric machined floor rings framing central Earth Orbit Seal (r = 4.0m) + amphitheater ring (r = 7.4m)
    add_ring_cylinder(bm_hull, 0.0, 0.015, 0.0, 4.42, 4.04, 0.028, segments=72)
    add_ring_cylinder(bm_copper, 0.0, 0.022, 0.0, 4.08, 4.00, 0.018, segments=72)
    add_ring_cylinder(bm_hull_dark, 0.0, 0.008, 0.0, 7.65, 7.45, 0.014, segments=84)

    # =========================================================================
    # 2. 11 SCULPTED ARCHED AEROSPACE PORTAL RIBS (z = -23.0..+23.0)
    # =========================================================================
    rib_z_positions = (-23.0, -18.4, -13.8, -9.2, -4.6, 0.0, 4.6, 9.2, 13.8, 18.4, 23.0)
    for rz in rib_z_positions:
        for side in (-1.0, 1.0):
            profile = [
                (side * 17.90, 0.0),
                (side * 17.32, 0.0),
                (side * 17.32, 2.75),
                (side * 17.02, 3.10),
                (side * 17.02, 7.45),
                (side * 16.25, 8.95),
                (side * 8.60, 10.65),
                (side * 8.15, 11.45),
                (side * 17.90, 11.45),
            ]
            if side < 0:
                profile = list(reversed(profile))
            add_extruded_profile_z(bm_hull, profile, rz - 0.28, rz + 0.28, bevel=0.04)
            add_beveled_box(bm_copper, side * 17.00, 5.25, rz, 0.07, 4.10, 0.16, bevel=0.01)
            add_beveled_box(bm_cyan, side * 16.98, 1.48, rz, 0.045, 1.90, 0.06, bevel=0.0)

        # Transverse overhead truss beam + linear LED cove across grand skylight
        add_beveled_box(bm_hull, 0.0, 11.42, rz, 16.6, 0.30, 0.38, bevel=0.035)
        add_beveled_box(bm_copper, 0.0, 11.26, rz, 16.1, 0.045, 0.24, bevel=0.0)
        add_beveled_box(bm_led, 0.0, 11.21, rz, 15.2, 0.05, 0.095, bevel=0.0)

    # =========================================================================
    # 3. EAST & WEST PANORAMIC SPACE VIEWPORT WALLS (x = ±17.95)
    # =========================================================================
    for side in (-1.0, 1.0):
        wx = side * 17.96
        add_beveled_box(bm_ceramic, wx, 1.48, 0.0, 0.52, 2.96, 55.6, bevel=0.035)
        add_beveled_box(bm_copper, side * 17.56, 3.00, 0.0, 0.62, 0.13, 55.4, bevel=0.02)
        add_beveled_box(bm_hull_dark, side * 17.64, 2.86, 0.0, 0.48, 0.16, 55.4, bevel=0.015)

        # Tall panoramic space viewport band (y = 3.06..7.25)
        add_beveled_box(bm_viewport, side * 17.88, 5.16, 0.0, 0.20, 4.20, 55.4, bevel=0.0)
        add_beveled_box(bm_ceramic, wx, 9.20, 0.0, 0.52, 3.90, 55.6, bevel=0.035)
        add_beveled_box(bm_hull, side * 17.60, 7.28, 0.0, 0.48, 0.20, 55.4, bevel=0.02)

        for i in range(len(rib_z_positions) - 1):
            zm = 0.5 * (rib_z_positions[i] + rib_z_positions[i + 1])
            add_beveled_box(bm_hull_dark, side * 17.72, 5.16, zm, 0.18, 4.16, 0.11, bevel=0.01)
            for k in (-1.2, 0.0, 1.2):
                add_beveled_box(bm_hull_dark, side * 17.66, 1.45, zm + k, 0.06, 2.05, 0.07, bevel=0.008)

        # Longitudinal ceiling coffers, acoustic baffles & linear light coves
        add_beveled_box(bm_ceramic, side * 13.0, 10.82, 0.0, 9.6, 0.40, 55.6, bevel=0.04)
        add_beveled_box(bm_hull, side * 8.28, 11.08, 0.0, 0.42, 0.80, 55.6, bevel=0.03)
        add_beveled_box(bm_copper, side * 8.44, 10.66, 0.0, 0.18, 0.08, 55.0, bevel=0.01)
        add_beveled_box(bm_led, side * 8.58, 10.56, 0.0, 0.14, 0.08, 53.2, bevel=0.0)

        for bx in (10.2, 11.9, 13.6, 15.3):
            add_beveled_box(bm_hull_dark, side * bx, 10.52, 0.0, 0.09, 0.26, 53.6, bevel=0.01)

    # Grand Central Skylight Oculus Glazing (y = 11.78)
    add_beveled_box(bm_viewport, 0.0, 11.78, 0.0, 16.6, 0.20, 55.8, bevel=0.0)
    add_beveled_box(bm_hull, 0.0, 11.58, 0.0, 0.28, 0.28, 55.4, bevel=0.025)

    # =========================================================================
    # 4. MONUMENTAL NORTH TELEMETRY BULKHEAD (z = -27.84)
    #    Live canvas screen sits at (0, 5.25, -27.24), size 17.60 x 7.42
    # =========================================================================
    add_beveled_box(bm_ceramic, 0.0, 5.85, -27.84, 36.0, 11.7, 0.52, bevel=0.035)
    add_beveled_box(bm_hull_dark, 0.0, 5.25, -27.48, 22.0, 8.60, 0.26, bevel=0.035)
    # 4-sided beveled aerospace frame framing the 17.60 x 7.42 live telemetry screen
    add_beveled_box(bm_hull, 0.0, 9.28, -27.30, 22.4, 0.68, 0.38, bevel=0.045)
    add_beveled_box(bm_hull, 0.0, 1.24, -27.30, 22.4, 0.64, 0.38, bevel=0.045)
    for sx in (-1.0, 1.0):
        add_beveled_box(bm_hull, sx * 10.05, 5.25, -27.30, 2.25, 8.60, 0.38, bevel=0.045)
        add_beveled_box(bm_hull_dark, sx * 10.05, 5.25, -27.10, 1.50, 6.40, 0.06, bevel=0.01)
        add_beveled_box(bm_cyan, sx * 10.05, 8.20, -27.05, 1.25, 0.07, 0.05, bevel=0.0)
        add_beveled_box(bm_cyan, sx * 10.05, 2.30, -27.05, 1.25, 0.07, 0.05, bevel=0.0)
    add_beveled_box(bm_copper, 0.0, 9.66, -27.22, 22.6, 0.14, 0.42, bevel=0.02)
    add_beveled_box(bm_led, 0.0, 9.10, -27.10, 18.2, 0.075, 0.09, bevel=0.0)
    # Lower technical ventilation plinth
    add_beveled_box(bm_hull_dark, 0.0, 0.46, -27.42, 21.8, 0.92, 0.44, bevel=0.025)
    for gx in (-8.0, -4.0, 0.0, 4.0, 8.0):
        add_beveled_box(bm_copper, gx, 0.46, -27.18, 2.8, 0.065, 0.045, bevel=0.0)

    # North-corner angled telemetry server racks (x = ±14.3, z = -26.85)
    for sx in (-1.0, 1.0):
        add_beveled_box(bm_hull_dark, sx * 14.3, 2.35, -26.85, 2.80, 4.70, 1.05, bevel=0.045, rot_y_three=sx * 0.22)
        add_beveled_box(bm_copper, sx * 14.3, 4.74, -26.85, 2.84, 0.09, 1.08, bevel=0.015, rot_y_three=sx * 0.22)
        for ry in (1.2, 2.1, 3.0, 3.9):
            add_beveled_box(bm_cyan, sx * 14.18, ry, -26.30, 2.05, 0.05, 0.045, bevel=0.0, rot_y_three=sx * 0.22)

    # =========================================================================
    # 5. SOUTH AIRLOCK PORTAL & GRAND VIP OBSERVATION MEZZANINE (z = +27.84)
    # =========================================================================
    for sx in (-1.0, 1.0):
        add_beveled_box(bm_ceramic, sx * 11.2, 5.85, 27.84, 13.6, 11.7, 0.48, bevel=0.035)
    add_beveled_box(bm_ceramic, 0.0, 8.80, 27.84, 9.0, 5.8, 0.48, bevel=0.035)
    # Chamfered double aerospace airlock portal
    add_beveled_box(bm_hull, 0.0, 2.95, 27.68, 7.60, 5.90, 0.56, bevel=0.055)
    add_beveled_box(bm_viewport, 0.0, 2.55, 27.44, 6.10, 4.95, 0.18, bevel=0.0)
    add_beveled_box(bm_hull_dark, 0.0, 2.55, 27.30, 0.16, 4.95, 0.20, bevel=0.01)
    add_beveled_box(bm_copper, 0.0, 5.20, 27.30, 6.75, 0.30, 0.48, bevel=0.035)
    add_beveled_box(bm_cyan, 0.0, 5.42, 27.18, 5.90, 0.055, 0.06, bevel=0.0)

    # Cantilevered VIP Observation Mezzanine Balcony (y = 6.05m, clear overhead)
    add_beveled_box(bm_hull, 0.0, 6.05, 25.75, 34.4, 0.38, 3.80, bevel=0.045)
    add_beveled_box(bm_copper, 0.0, 5.90, 23.88, 34.4, 0.10, 0.14, bevel=0.015)
    add_beveled_box(bm_led, 0.0, 5.80, 24.00, 32.8, 0.055, 0.09, bevel=0.0)
    add_beveled_box(bm_glass_rail, 0.0, 6.84, 23.94, 33.8, 1.22, 0.07, bevel=0.0)
    add_beveled_box(bm_copper, 0.0, 7.48, 23.94, 34.0, 0.085, 0.11, bevel=0.015)
    for mx in (-15.0, -10.0, -5.0, 0.0, 5.0, 10.0, 15.0):
        add_beveled_box(bm_hull_dark, mx, 6.84, 23.94, 0.10, 1.26, 0.11, bevel=0.01)

    # =========================================================================
    # 6. MONOLITHIC OBSERVER BENCHES (z = -21.2, x = ±13.6)
    # =========================================================================
    for sx in (-1.0, 1.0):
        add_beveled_box(bm_hull, sx * 13.6, 0.22, -21.2, 3.10, 0.44, 0.86, bevel=0.045)
        add_beveled_box(bm_copper, sx * 13.6, 0.48, -21.2, 3.18, 0.095, 0.92, bevel=0.025)
        add_beveled_box(bm_cyan, sx * 13.6, 0.04, -20.76, 2.65, 0.035, 0.035, bevel=0.0)

    create_mesh_obj("TUA_Hall_Ceramic", bm_ceramic, mat_ceramic)
    create_mesh_obj("TUA_Hall_TitaniumHull", bm_hull, mat_hull)
    create_mesh_obj("TUA_Hall_TitaniumDark", bm_hull_dark, mat_hull_dark)
    create_mesh_obj("TUA_Hall_BrushedCopper", bm_copper, mat_copper)
    create_mesh_obj("TUA_Hall_FloorDeck", bm_floor, mat_floor)
    create_mesh_obj("TUA_Hall_ViewportGlass", bm_viewport, mat_viewport)
    create_mesh_obj("TUA_Hall_OverheadLED", bm_led, mat_led)
    create_mesh_obj("TUA_Hall_AccentCyan", bm_cyan, mat_cyan)
    create_mesh_obj("TUA_Hall_BalustradeGlass", bm_glass_rail, mat_glass_rail)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
    )
    print(f"Exported Grand TUA Mission Hall GLB (36x56x11.8m) -> {OUT_GLB}")


if __name__ == "__main__":
    build_tua_mission_hall()
