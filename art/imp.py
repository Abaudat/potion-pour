"""Ember Imp: based on Quaternius 'Demon' (CC0, poly.pizza/m/LnfIziKv4o), restyled."""
import bpy, sys, importlib, math
sys.path.insert(0, "D:/Projects/potion-pour/art")
import lib; importlib.reload(lib)
from lib import *

SRC = "D:/Projects/potion-pour/art/source/quaternius/46b52ba4-5d2a-4fc8-85cc-3e980f199141.glb"

reset()
bpy.ops.import_scene.gltf(filepath=SRC)
objs = list(bpy.data.objects)
arm = next(o for o in objs if o.type == "ARMATURE")

MAT = {
    "Demon_Main": toon("imp_skin", PAL["fire"], PAL["fire_dark"]),
    "Black": toon("imp_horn", "#4A2E3E", PAL["ink"]),
    "Eye_White": toon("imp_eyew", "#FFF3B0", "#E0B040", emission=0.4),
    "Eye_Black": toon("imp_pupil", PAL["ink"], "#120A1C"),
}
for o in objs:
    if o.type != "MESH":
        continue
    if o.name.startswith("Icosphere") or "halo" in o.name.lower():  # halo
        o.hide_render = True
        continue
    for s in o.material_slots:
        base = s.material.name.split(".")[0] if s.material else ""
        if base in MAT:
            s.material = MAT[base]
    if o.name.startswith("Trident"):
        for s in o.material_slots:
            s.material = toon("imp_trident", "#5A4A6A", PAL["ink"])
    add_outline(o, 0.03 / o.matrix_world.to_scale().x)

# Pose: a frame of the walk cycle
act = next((a for a in bpy.data.actions if a.name.endswith("|Walk")), None)
if act:
    arm.animation_data_create()
    arm.animation_data.action = act
    try:
        arm.animation_data.action_slot = act.slots[0]
    except Exception:
        pass
    bpy.context.scene.frame_set(int(act.frame_range[0] + (act.frame_range[1] - act.frame_range[0]) * 0.25))

rn = bpy.data.objects["RootNode"]; rn.rotation_mode = "XYZ"; rn.rotation_euler.z = math.radians(-50)  # face screen-left in 3/4
bpy.context.view_layer.update()

# Remove the halo: flat, wide islands floating above the head (evaluated pose)
import bmesh
def islands(bm):
    seen, out = set(), []
    for v in bm.verts:
        if v.index in seen: continue
        st, isl = [v], []
        seen.add(v.index)
        while st:
            x = st.pop(); isl.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen:
                    seen.add(y.index); st.append(y)
        out.append(isl)
    return out
demon = bpy.data.objects["Demon"]
sol = demon.modifiers["Outline"]; sol.show_viewport = sol.show_render = False
dg = bpy.context.evaluated_depsgraph_get(); dg.update()
ev = demon.evaluated_get(dg); me = ev.to_mesh()
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
mw = demon.matrix_world
head_top = None
kill = set()
for isl in islands(bm):
    ps = [mw @ v.co for v in isl]
    lo = [min(p[i] for p in ps) for i in range(3)]; hi = [max(p[i] for p in ps) for i in range(3)]
    if (hi[0] - lo[0]) > 0.5 and (hi[1] - lo[1]) > 0.5 and (hi[2] - lo[2]) < 0.5 and (lo[2] + hi[2]) / 2 > 2.8:
        kill.update(v.index for v in isl)
bm.free(); ev.to_mesh_clear()
bm = bmesh.new(); bm.from_mesh(demon.data); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for i in kill], context="VERTS")
bm.to_mesh(demon.data); bm.free()
sol.show_viewport = sol.show_render = True
bpy.context.view_layer.update()

# frame on bounds
import mathutils
pts = [o.matrix_world @ mathutils.Vector(c) for o in bpy.data.objects if o.type == "MESH" and not o.hide_render for c in o.bound_box]
mn = mathutils.Vector([min(p[i] for p in pts) for i in range(3)])
mx = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
c = (mn + mx) / 2
lights()
camera(target=c, elev=12, azim=0, ortho=max(mx.x - mn.x, mx.z - mn.z) * 1.15)
result = {"objs": [(o.name, o.type, list(o.dimensions)) for o in bpy.data.objects], "path": render("enemy_imp", 512, 512), "action": act.name if act else None}
