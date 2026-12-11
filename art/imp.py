import bpy, sys, importlib
sys.path.insert(0, "D:/Projects/potion-pour/art")
import lib; importlib.reload(lib)
from lib import *

reset()
root = bpy.data.objects.new("Imp", None)
bpy.context.scene.collection.objects.link(root)

body = toon("imp_body", PAL["fire"], PAL["fire_dark"])
belly = toon("imp_belly", PAL["fire_light"], "#E0802A")
horn = toon("imp_horn", "#5A3A4E", PAL["ink"])
white = toon("white", PAL["white"], "#C9C2D6")
ink = toon("ink", PAL["ink"], "#120A1C")
flame = toon("flame", PAL["fire_light"], PAL["fire"], emission=1.5)

# body + head (one chunky bean)
prim("sphere", "Body", (0, 0, 0.75), (0.62, 0.55, 0.6), mat=body, parent=root)
prim("sphere", "Belly", (0, -0.32, 0.68), (0.42, 0.28, 0.4), mat=belly, outline=0.02, parent=root)
prim("sphere", "Head", (0, 0, 1.55), (0.78, 0.7, 0.66), mat=body, parent=root)
# eyes
for s in (-1, 1):
    prim("sphere", f"Eye{s}", (0.28 * s, -0.56, 1.62), (0.2, 0.12, 0.24), mat=white, outline=0.02, parent=root)
    prim("sphere", f"Pupil{s}", (0.26 * s, -0.66, 1.6), (0.09, 0.05, 0.12), mat=ink, outline=0, parent=root)
    # angry brow
    prim("cube", f"Brow{s}", (0.28 * s, -0.6, 1.9), (0.2, 0.05, 0.05), rot=(0, -25 * s, 0), mat=ink, subdiv=1, outline=0, parent=root)
    # horns
    prim("cone", f"Horn{s}", (0.52 * s, 0, 2.1), (0.16, 0.16, 0.38), rot=(0, 28 * s, 0), mat=horn, subdiv=1, parent=root)
    # arms
    prim("sphere", f"Arm{s}", (0.62 * s, -0.1, 0.85), (0.17, 0.17, 0.3), rot=(0, -35 * s, 0), mat=body, parent=root)
    # feet
    prim("sphere", f"Foot{s}", (0.3 * s, -0.12, 0.14), (0.22, 0.3, 0.14), mat=belly, parent=root)
# grin
prim("sphere", "Mouth", (0, -0.6, 1.3), (0.26, 0.08, 0.12), mat=ink, outline=0, parent=root)
for s in (-1, 1):
    prim("cone", f"Fang{s}", (0.12 * s, -0.66, 1.37), (0.05, 0.05, 0.08), rot=(180, 0, 0), mat=white, subdiv=0, outline=0, parent=root)
# flame tuft on head
for i, (x, z, s) in enumerate([(0, 2.35, 0.24), (-0.14, 2.22, 0.17), (0.15, 2.24, 0.16)]):
    prim("cone", f"Flame{i}", (x, 0.05, z), (s, s, s * 2.2), mat=flame, subdiv=2, outline=0.025, parent=root)
# tail
prim("cone", "Tail", (0, 0.55, 0.55), (0.1, 0.1, 0.45), rot=(-60, 0, 0), mat=body, subdiv=1, parent=root)

root.rotation_euler = (0, 0, math.radians(-35))
lights()
camera(target=(0, 0, 1.25), elev=10, azim=0, ortho=3.2)
result = {"path": render("enemy_imp", 512, 512)}
