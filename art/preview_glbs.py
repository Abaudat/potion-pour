"""Import every GLB in art/source/quaternius side by side and render a lineup."""
import bpy, sys, glob, os, importlib
sys.path.insert(0, "D:/Projects/potion-pour/art")
import lib; importlib.reload(lib)
from lib import *

reset()
files = sorted(glob.glob("D:/Projects/potion-pour/art/source/quaternius/*.glb"))
info = []
for i, f in enumerate(files):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None]
    for r in roots:
        r.location.x += i * 3.0
    meshes = [o for o in new if o.type == "MESH"]
    info.append({"file": os.path.basename(f), "meshes": [m.name for m in meshes],
                 "mats": sorted({s.material.name for m in meshes for s in m.material_slots if s.material}),
                 "anims": [a.name for a in bpy.data.actions][:12]})
lights()
camera(target=(len(files) * 1.5 - 1.5, 0, 1.2), elev=10, azim=0, ortho=len(files) * 3.0)
result = {"info": info, "path": render("_preview_demons", 1600, 500)}
