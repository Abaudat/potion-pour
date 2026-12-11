"""Generic restyle of a CC0 base model into a Potion Pour sprite.

Usage (inside Blender): set NAME in globals, then exec this file.
All per-sprite settings live in CONFIG below.
"""
import bpy, sys, importlib, math, os, bmesh, mathutils
sys.path.insert(0, "D:/Projects/potion-pour/art")
import lib; importlib.reload(lib)
from lib import *

SRC = "D:/Projects/potion-pour/art/source/"

WIZARD_POST = '''
# Shadowed face under the hat with two glowing eyes
body = next(o for o in objs if o.type == "MESH" and not o.name.startswith("Icosphere"))
mw = body.matrix_world
vs = [mw @ v.co for v in body.data.vertices]
z0 = min(v.z for v in vs); H = max(v.z for v in vs) - z0
band = [v for v in vs if z0 + 0.60 * H < v.z < 0.66 * H + z0]
cx = sum(v.x for v in band) / len(band); cy = sum(v.y for v in band) / len(band)
hz = z0 + 0.665 * H
face = prim("sphere", "Face", (cx, cy, hz), (0.25 * H / 2.98, 0.25 * H / 2.98, 0.26 * H / 2.98), mat=toon("wiz_face", "#241A44", "#120A22"), outline=0)
fwd = mathutils.Vector((0.45, -0.9, 0)).normalized()
side = mathutils.Vector((0.9, 0.45, 0)).normalized()
eye = toon("wiz_eye", "#FFE45C", "#FFB020", emission=2.5)
for s in (-1, 1):
    p = mathutils.Vector((cx, cy, hz - 0.01 * H)) + fwd * 0.22 * H / 2.98 + side * s * 0.075 * H / 2.98
    prim("sphere", f"Eye{s}", p, (0.035 * H / 2.98, 0.02 * H / 2.98, 0.05 * H / 2.98), mat=eye, outline=0)
'''

WIZ_ORB = '''
staff = next(o for o in objs if o.type == "MESH" and any(sl.material and sl.material.name.startswith("wizard_mat20") for sl in o.material_slots))
mw = staff.matrix_world
top = max((mw @ v.co for v in staff.data.vertices), key=lambda p: p.z)
prim("sphere", "Orb", (top.x, top.y, top.z + 0.02 * HEIGHT), (0.032 * HEIGHT,) * 3, mat=toon("wiz_orb", "#7FE8FF", "#2FA8E0", emission=0.4), outline=0.004 * HEIGHT)
'''

# mats: material base name -> (colour, shade, emission) ; tex: (hue, sat, val) for atlas-textured models
CONFIG = {
    "enemy_imp": dict(src="quaternius/46b52ba4-5d2a-4fc8-85cc-3e980f199141.glb", action="Walk", t=0.25, yaw=-50,
        mats={"Demon_Main": (PAL["fire"], PAL["fire_dark"], 0), "Black": ("#4A2E3E", PAL["ink"], 0),
              "Eye_White": ("#FFF3B0", "#E0B040", 0.4), "Eye_Black": (PAL["ink"], "#120A1C", 0)},
        other=("#5A4A6A", PAL["ink"], 0), drop_halo=True),
    "enemy_golem": dict(src="cand/yeti1.glb", action="Walk", t=0.25, yaw=-50,
        mats={"Yeti_Main": ("#E8F7FF", "#7FB6E0", 0), "Yeti_Secondary": (PAL["frost"], PAL["frost_dark"], 0),
              "Yeti_Teeth": (PAL["white"], "#B8C8DA", 0), "Tongue": ("#3A6FD0", "#24408A", 0),
              "Eye_White": (PAL["white"], "#C9D6E6", 0), "Eye_Black": (PAL["ink"], "#120A1C", 0)}),
    "enemy_wisp": dict(src="cand/batQ.glb", action="Bat_Flying", t=0.3, yaw=-50,
        mats={"Main": (PAL["storm"], PAL["storm_dark"], 0), "Belly": (PAL["storm_light"], "#D9A020", 0.2),
              "Black": ("#3A2470", PAL["ink"], 0), "Nose": ("#FF8AD0", "#B04A90", 0),
              "Eyes": ("#FFF6A0", "#E0C040", 0.6)}),
    "enemy_brute": dict(src="cand/blueDemon.glb", action="Walk", t=0.25, yaw=-50,
        mats={"BlueDemon_Main": ("#E0452A", "#8E1E1E", 0), "BlueDemon_Secondary": (PAL["fire_light"], "#E07020", 0.6),
              "Straps": ("#5A3A2E", PAL["ink"], 0), "Wood": ("#3A2A2A", PAL["ink"], 0),
              "Eye_White": ("#FFE070", "#E09030", 0.6), "Eye_Black": (PAL["ink"], "#120A1C", 0)}),
    "enemy_wraith": dict(src="cand/ghostQ.glb", action="Flying_Idle", t=0.3, yaw=-50,
        mats={"Ghost_Main": ("#7FE4FF", "#3A8FD8", 0.3), "Eye_White": (PAL["white"], "#C9D6E6", 0.5),
              "Eye_Black": ("#1A3A70", "#0C1A3A", 0)}),
    "enemy_ogre": dict(src="cand/orc.glb", action="Walk", t=0.25, yaw=-50,
        mats={"Orc_Main": ("#7B5BE0", "#3E2C90", 0), "Orc_Secondary": ("#5A3FB8", "#2C1F70", 0),
              "Orc_Hair": (PAL["storm_light"], "#E0A020", 0.8), "Orc_Mouth": ("#2A1E3A", "#120A1C", 0),
              "Tongue": ("#FF6AA0", "#B03A70", 0), "Belt": ("#4A3060", PAL["ink"], 0),
              "Gold": (PAL["gold"], "#C08020", 0.3), "Metal": ("#B8C0E0", "#6A7090", 0), "Wood": ("#5A3E2E", PAL["ink"], 0),
              "Eye_White": ("#FFF6A0", "#E0C040", 0.6), "Eye_Black": (PAL["ink"], "#120A1C", 0)}),
    "enemy_knight": dict(src="cand/enemyLarge.glb", action="Walk", t=0.25, yaw=-50, tex=(0.5, 0.0, 1.9)),
    "wizard": dict(src="cand/wizGrey.glb", yaw=20, elev=4, flip=True, post=WIZ_ORB,
        mats={"mat22": ("#3D5BE8", "#22308E", 0), "mat21": ("#F6F1E8", "#B9B2C8", 0),
              "mat6": ("#FFC9A0", "#D08870", 0), "mat20": ("#8A5A3A", "#4A2C20", 0),
              "mat12": ("#FFE45C", "#FFB020", 2.0)}),
    "cauldron": dict(src="cand/cauldronQ.glb", yaw=0, elev=20,
        mats={"DarkMetal": ("#3A3550", "#1A1628", 0), "Stone": ("#7C86A6", "#4E5675", 0),
              "Orange": (PAL["gold"], "#C08020", 0.2), "Soup": ("#7CF0FF", "#30A0E0", 1.2)}),
    "flask": dict(src="cand/potionQ1.glb", yaw=0, elev=10,
        mats={"Glass": ("#D8F4FF", "#80B8E0", 0.2), "Brown": ("#9A5B34", "#5A3020", 0)}),
}

cfg = CONFIG[NAME]
reset()
bpy.ops.import_scene.gltf(filepath=SRC + cfg["src"])
objs = list(bpy.data.objects)
arm = next((o for o in objs if o.type == "ARMATURE"), None)

bpy.context.view_layer.update()
_bb = [o.matrix_world @ mathutils.Vector(c) for o in objs if o.type == "MESH" and not o.name.startswith("Icosphere") for c in o.bound_box]
HEIGHT = max(max(p[i] for p in _bb) - min(p[i] for p in _bb) for i in range(3))
for o in objs:
    if o.type != "MESH":
        continue
    if o.name.startswith("Icosphere"):
        o.hide_render = True
        continue
    if cfg.get("drop_mats"):
        idx = [i for i, s in enumerate(o.material_slots) if s.material and s.material.name.split(".")[0] in cfg["drop_mats"]]
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in idx], context="FACES")
        bm.to_mesh(o.data); bm.free()
    for s in o.material_slots:
        if not s.material:
            continue
        base = s.material.name.split(".")[0]
        if "tex" in cfg:
            img = next((n.image for n in s.material.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
            if img:
                s.material = toon_tex(f"{NAME}_{base}", img, *cfg["tex"])
        elif base in cfg.get("mats", {}):
            s.material = toon(f"{NAME}_{base}", *cfg["mats"][base][:2], emission=cfg["mats"][base][2])
        elif cfg.get("auto"):
            nt = s.material.node_tree
            img = next((n.image for n in nt.nodes if n.type == "TEX_IMAGE" and n.image), None) if nt else None
            if img:
                s.material = toon_tex(f"{NAME}_{base}", img, 0.5, cfg.get("sat", 1.15), 1.0)
            else:
                bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None) if nt else None
                col = bsdf.inputs["Base Color"].default_value if bsdf else (0.5, 0.5, 0.5, 1)
                lin2s = lambda x: 1.055 * x ** (1 / 2.4) - 0.055 if x > 0.0031308 else 12.92 * x
                hexc = "#%02X%02X%02X" % tuple(int(max(0, min(1, lin2s(c))) * 255) for c in col[:3])
                over = cfg.get("recolor", {}).get(base)
                s.material = toon(f"{NAME}_{base}", over or hexc, None)
        elif "other" in cfg:
            s.material = toon(f"{NAME}_other", *cfg["other"][:2], emission=cfg["other"][2])
    add_outline(o, cfg.get("outline", 0.012) * HEIGHT / o.matrix_world.to_scale().x)

# Pose
if arm and cfg.get("action"):
    act = next((a for a in bpy.data.actions if a.name.split("|")[-1] == cfg["action"]), None)
    if act:
        arm.animation_data_create()
        arm.animation_data.action = act
        try:
            arm.animation_data.action_slot = act.slots[0]
        except Exception:
            pass
        f0, f1 = act.frame_range
        bpy.context.scene.frame_set(int(f0 + (f1 - f0) * cfg.get("t", 0)))

# Yaw: rotate a pivot over every root
piv = bpy.data.objects.new("Pivot", None)
bpy.context.scene.collection.objects.link(piv)
for o in objs:
    if o.parent is None:
        o.parent = piv
piv.rotation_euler.z = math.radians(cfg.get("yaw", 0))
bpy.context.view_layer.update()

if cfg.get("drop_halo"):
    for o in [o for o in objs if o.type == "MESH" and not o.hide_render]:
        sol = o.modifiers.get("Outline")
        sol.show_viewport = sol.show_render = False
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
        mw = o.matrix_world
        seen, kill = set(), set()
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
            ps = [mw @ v.co for v in isl]
            lo = [min(p[i] for p in ps) for i in range(3)]; hi = [max(p[i] for p in ps) for i in range(3)]
            if (hi[0]-lo[0]) > 0.5 and (hi[1]-lo[1]) > 0.5 and (hi[2]-lo[2]) < 0.5 and (lo[2]+hi[2]) / 2 > 2.8:
                kill.update(v.index for v in isl)
        bm.free(); ev.to_mesh_clear()
        if kill:
            bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[bm.verts[i] for i in kill], context="VERTS")
            bm.to_mesh(o.data); bm.free()
        sol.show_viewport = sol.show_render = True
    bpy.context.view_layer.update()

if cfg.get("post"):
    exec(cfg["post"], globals())

if cfg.get("drop_base"):
    # remove the flat base plate: faces whose verts all sit at the very bottom
    for o in [o for o in objs if o.type == "MESH"]:
        zs = [v.co.z for v in o.data.vertices]
        bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        # islands
        seen, isls = set(), []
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
            isls.append(isl)
        def flatness(isl):
            ps = [v.co for v in isl]
            d = [max(p[i] for p in ps) - min(p[i] for p in ps) for i in range(3)]
            return min(d) / max(max(d), 1e-6), min(p.z for p in ps) if True else 0
        kill = []
        for isl in isls:
            ps = [v.co for v in isl]
            d = sorted(max(p[i] for p in ps) - min(p[i] for p in ps) for i in range(3))
            if d[0] < 0.08 * d[2] and len(isl) <= 64 and d[2] > 0.3 * HEIGHT / o.matrix_world.to_scale().x:
                kill += isl
        if kill:
            bmesh.ops.delete(bm, geom=kill, context="VERTS")
            bm.to_mesh(o.data)
        bm.free()
    bpy.context.view_layer.update()

# Frame on evaluated bounds
dg = bpy.context.evaluated_depsgraph_get(); dg.update()
pts = []
for o in bpy.data.objects:
    if o.type == "MESH" and not o.hide_render:
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        pts += [o.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
mn = mathutils.Vector([min(p[i] for p in pts) for i in range(3)])
mx = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
c = (mn + mx) / 2
lights()
camera(target=c, elev=cfg.get("elev", 12), azim=0, ortho=max(mx.x - mn.x, mx.y - mn.y, mx.z - mn.z) * 1.08)
result = {"path": render(NAME, 512, 512)}
if cfg.get("flip"):
    import numpy as np
    im = bpy.data.images.load(result["path"], check_existing=False)
    w, h = im.size
    px = np.array(im.pixels[:]).reshape(h, w, 4)[:, ::-1, :]
    im.pixels[:] = px.ravel()
    im.filepath_raw = result["path"]; im.file_format = "PNG"; im.save()
    bpy.data.images.remove(im)
