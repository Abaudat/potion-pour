"""Render a lineup of GLBs (original materials), each normalised to the same height.
Set FILES and OUT_NAME in the globals before exec'ing this file."""
import bpy, sys, os, importlib, mathutils
sys.path.insert(0, "D:/Projects/potion-pour/art")
import lib; importlib.reload(lib)
from lib import *

reset()
files = FILES
for i, f in enumerate(files):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ mathutils.Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    mn = mathutils.Vector([min(p[k] for p in pts) for k in range(3)])
    mx = mathutils.Vector([max(p[k] for p in pts) for k in range(3)])
    s = 2.0 / max(mx.z - mn.z, 1e-6)
    piv = bpy.data.objects.new(f"piv{i}", None)
    bpy.context.scene.collection.objects.link(piv)
    for r in roots:
        r.parent = piv
    piv.location = (-(mn.x + mx.x) / 2 * s + i * 2.6, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    piv.scale = (s, s, s)
lights()
n = len(files)
camera(target=((n - 1) * 1.3, 0, 1.0), elev=8, azim=0, ortho=n * 2.6)
sc = bpy.context.scene
sc.render.resolution_x = n * 260
sc.render.resolution_y = 300
sc.render.filepath = f"C:/Users/granb/AppData/Local/Temp/claude/s/187932512980/scratchpad/{OUT_NAME}.png"
bpy.ops.render.render(write_still=True)
result = {"path": sc.render.filepath, "order": [os.path.basename(f) for f in files]}
