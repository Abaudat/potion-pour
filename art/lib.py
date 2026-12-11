"""Shared helpers for Potion Pour sprite rendering (run inside Blender)."""
import bpy, math, os
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) if "__file__" in globals() else "D:/Projects/potion-pour"
OUT = os.path.join("D:/Projects/potion-pour", "assets", "sprites")

# Harmonised palette (hex) -------------------------------------------------
PAL = {
    "fire": "#FF6A2B", "fire_dark": "#C8321E", "fire_light": "#FFC24A",
    "frost": "#3FD3F5", "frost_dark": "#2380C8", "frost_light": "#BFF6FF",
    "storm": "#9B5CF0", "storm_dark": "#5B2FB0", "storm_light": "#FFE45C",
    "skin": "#FFC9A0", "wood": "#9A5B34", "stone": "#7C86A6", "stone_dark": "#4E5675",
    "gold": "#FFC93C", "glass": "#BFE9FF", "ink": "#2A1E3A", "white": "#FFF8EE",
    "robe": "#4A63E0", "robe_dark": "#2E3C9E", "beard": "#F2EEE6", "iron": "#5E6780",
}


def hex_rgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def reset():
    _mats.clear()
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights,
                 bpy.data.cameras, bpy.data.worlds, bpy.data.curves, bpy.data.actions,
                 bpy.data.armatures, bpy.data.images):
        for d in list(coll):
            coll.remove(d)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.resolution_percentage = 100
    try:
        sc.eevee.taa_render_samples = 32
    except Exception:
        pass
    world = bpy.data.worlds.new("W")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = hex_rgb("#C9D4FF")
    bg.inputs[1].default_value = 0.6
    return sc


_mats = {}


def toon(name, color, shade=None, emission=0.0):
    """Cel-ish material: 3-step ramp from shade to colour, plus a soft rim."""
    key = (name, color, shade, emission)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    base = hex_rgb(color)
    dark = hex_rgb(shade) if shade else tuple(c * 0.45 for c in base[:3]) + (1,)
    light = tuple(min(1, c * 1.25 + 0.05) for c in base[:3]) + (1,)
    r = ramp.color_ramp
    r.interpolation = "CONSTANT"
    r.elements[0].position = 0.0
    r.elements[0].color = dark
    r.elements[1].position = 0.18
    r.elements[1].color = base
    e = r.elements.new(0.62)
    e.color = light
    nt.links.new(diff.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], ramp.inputs[0])
    # rim light via layer weight
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = 0.25
    rim_ramp = nt.nodes.new("ShaderNodeMapRange")
    rim_ramp.inputs[1].default_value = 0.55
    rim_ramp.inputs[2].default_value = 0.6
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "SCREEN"
    nt.links.new(lw.outputs["Facing"], rim_ramp.inputs[0])
    nt.links.new(rim_ramp.outputs[0], mix.inputs[0])
    nt.links.new(ramp.outputs[0], mix.inputs[6])
    mix.inputs[7].default_value = tuple(c * 0.35 for c in light[:3]) + (1,)
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(mix.outputs[2], em.inputs[0])
    em.inputs[1].default_value = 1.0
    nt.links.new(em.outputs[0], out.inputs[0])
    if emission:
        em.inputs[1].default_value = 1.0 + emission
    _mats[key] = m
    return m


def outline_mat():
    if "Outline" in bpy.data.materials:
        return bpy.data.materials["Outline"]
    m = bpy.data.materials.new("Outline")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = hex_rgb(PAL["ink"])
    # Show only back faces: mix with transparent on front faces
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(geo.outputs["Backfacing"], mix.inputs[0])
    nt.links.new(em.outputs[0], mix.inputs[1])
    nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    m.use_backface_culling = True
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        pass
    return m


def add_outline(obj, thickness=0.06):
    if obj.type != "MESH":
        return
    om = outline_mat()
    obj.data.materials.append(om)
    sol = obj.modifiers.new("Outline", "SOLIDIFY")
    sol.thickness = -thickness
    sol.use_flip_normals = True
    sol.material_offset = len(obj.data.materials) - 1
    sol.use_rim = False
    sol.offset = 1


def shade_smooth(obj, subdiv=2):
    if obj.type != "MESH":
        return
    for p in obj.data.polygons:
        p.use_smooth = True
    if subdiv:
        m = obj.modifiers.new("Sub", "SUBSURF")
        m.levels = subdiv
        m.render_levels = subdiv


def prim(kind, name, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), mat=None, subdiv=2, outline=0.04, parent=None, **kw):
    ops = {
        "sphere": lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, **kw),
        "cube": lambda: bpy.ops.mesh.primitive_cube_add(**kw),
        "cyl": lambda: bpy.ops.mesh.primitive_cylinder_add(vertices=24, **kw),
        "cone": lambda: bpy.ops.mesh.primitive_cone_add(vertices=24, **kw),
        "torus": lambda: bpy.ops.mesh.primitive_torus_add(**kw),
        "ico": lambda: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, **kw),
    }
    ops[kind]()
    o = bpy.context.active_object
    o.name = name
    o.location = loc
    o.scale = scale
    o.rotation_euler = [math.radians(a) for a in rot]
    if mat:
        o.data.materials.append(mat)
    shade_smooth(o, subdiv)
    if outline:
        add_outline(o, outline)
    if parent:
        o.parent = parent
    return o


def bevel_cube(name, loc, scale, mat, width=0.15, rot=(0, 0, 0), outline=0.04, parent=None):
    o = prim("cube", name, loc, scale, rot, mat, subdiv=0, outline=0, parent=parent)
    b = o.modifiers.new("Bevel", "BEVEL")
    b.width = width
    b.segments = 4
    b.limit_method = "NONE"
    b.affect = "EDGES"
    # bevel width is in local units; keep it pre-scale proportional
    for p in o.data.polygons:
        p.use_smooth = True
    if outline:
        add_outline(o, outline)
    return o


def lights(key_dir=(-0.6, -0.8, 1.0), key=3.5, fill=0.8):
    bpy.ops.object.light_add(type="SUN")
    k = bpy.context.active_object
    k.name = "Key"
    k.data.energy = key
    k.data.angle = math.radians(8)
    k.rotation_euler = Vector(key_dir).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.light_add(type="SUN")
    f = bpy.context.active_object
    f.name = "Fill"
    f.data.energy = fill
    f.rotation_euler = Vector((0.8, 0.3, 0.4)).to_track_quat("Z", "Y").to_euler()
    for l in (k, f):
        l.data.use_shadow = l is k


def camera(target=(0, 0, 1), dist=12, elev=12, azim=-20, ortho=3.0):
    bpy.ops.object.camera_add()
    c = bpy.context.active_object
    c.data.type = "ORTHO"
    c.data.ortho_scale = ortho
    e, a = math.radians(elev), math.radians(azim)
    t = Vector(target)
    c.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    c.rotation_euler = (t - c.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = c
    return c


def render(name, w=512, h=512):
    sc = bpy.context.scene
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + ".png")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def toon_tex(name, image, hue=0.5, sat=1.0, val=1.0, emission=0.0):
    """Toon ramp lighting multiplied by a texture (optionally hue-shifted)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    r = ramp.color_ramp
    r.interpolation = "CONSTANT"
    r.elements[0].position = 0.0
    r.elements[0].color = (0.5, 0.45, 0.6, 1)
    r.elements[1].position = 0.18
    r.elements[1].color = (1, 1, 1, 1)
    e = r.elements.new(0.62)
    e.color = (1.18, 1.15, 1.1, 1)
    nt.links.new(diff.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], ramp.inputs[0])
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Linear"
    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Hue"].default_value = hue
    hsv.inputs["Saturation"].default_value = sat
    hsv.inputs["Value"].default_value = val
    nt.links.new(tex.outputs[0], hsv.inputs["Color"])
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs[0].default_value = 1
    nt.links.new(hsv.outputs[0], mul.inputs[6])
    nt.links.new(ramp.outputs[0], mul.inputs[7])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[1].default_value = 1.0 + emission
    nt.links.new(mul.outputs[2], em.inputs[0])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tex.outputs["Alpha"], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    try:
        m.surface_render_method = "DITHERED"
    except Exception:
        pass
    return m
