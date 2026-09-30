import bpy
import os
import math
import random

RES_X = int(os.environ.get("OE_SKY_W", 2560))
RES_Y = int(os.environ.get("OE_SKY_H", 1440))
SAMPLES = int(os.environ.get("OE_SKY_SAMPLES", 192))
OUT = os.environ.get("OE_SKY_OUT", "/tmp/oe-sky.png")
SEED = int(os.environ.get("OE_SKY_SEED", 7))

PLUM = (0.078, 0.065, 0.098, 1.0)
NAVY = (0.035, 0.043, 0.086, 1.0)
GOLD = (0.851, 0.671, 0.290)
BLUE = (0.310, 0.702, 0.910)
TEAL = (0.247, 0.788, 0.690)

random.seed(SEED)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.volume_bounces = 2
scene.cycles.volume_step_rate = 2.0
scene.render.resolution_x = RES_X
scene.render.resolution_y = RES_Y
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.filepath = OUT
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = 0.0

try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception:
    scene.cycles.device = "CPU"

world = bpy.data.worlds.new("sky")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wl = world.node_tree.links
wn.clear()
w_out = wn.new("ShaderNodeOutputWorld")
w_bg = wn.new("ShaderNodeBackground")
w_ramp = wn.new("ShaderNodeValToRGB")
w_sep = wn.new("ShaderNodeSeparateXYZ")
w_tex = wn.new("ShaderNodeTexCoord")
w_ramp.color_ramp.elements[0].position = 0.35
w_ramp.color_ramp.elements[0].color = NAVY
w_ramp.color_ramp.elements[1].position = 0.92
w_ramp.color_ramp.elements[1].color = PLUM
w_bg.inputs["Strength"].default_value = 0.35
wl.new(w_tex.outputs["Window"], w_sep.inputs["Vector"])
wl.new(w_sep.outputs["Y"], w_ramp.inputs["Fac"])
wl.new(w_ramp.outputs["Color"], w_bg.inputs["Color"])
wl.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 34
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (0.0, -14.0, 1.4)
cam.rotation_euler = (math.radians(86.0), 0.0, 0.0)
scene.camera = cam


def curtain(name, color, x, y, z, width, height, strength, scale, distortion, rot_z, tilt):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=48, y_subdivisions=48, size=1.0)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (width, height, 1.0)
    ob.rotation_euler = (math.radians(90.0 + tilt), 0.0, math.radians(rot_z))
    ob.location = (x, y, z)

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    n = nt.nodes
    l = nt.links
    n.clear()

    out = n.new("ShaderNodeOutputMaterial")
    emit = n.new("ShaderNodeEmission")
    mix = n.new("ShaderNodeMixShader")
    trans = n.new("ShaderNodeBsdfTransparent")
    noise = n.new("ShaderNodeTexNoise")
    ramp = n.new("ShaderNodeValToRGB")
    coord = n.new("ShaderNodeTexCoord")
    mapping = n.new("ShaderNodeMapping")

    fall_map = n.new("ShaderNodeMapping")
    fall_grad = n.new("ShaderNodeTexGradient")
    fall_ramp = n.new("ShaderNodeValToRGB")

    vert_sep = n.new("ShaderNodeSeparateXYZ")
    vert_ramp = n.new("ShaderNodeValToRGB")

    m_noise_fall = n.new("ShaderNodeMath")
    m_vert = n.new("ShaderNodeMath")
    m_strength = n.new("ShaderNodeMath")

    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Distortion"].default_value = distortion
    mapping.inputs["Scale"].default_value = (1.35, 0.11, 1.0)

    ramp.color_ramp.elements[0].position = 0.40
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)

    fall_map.inputs["Scale"].default_value = (2.0, 2.0, 0.0)
    fall_map.inputs["Location"].default_value = (-1.0, -1.0, 0.0)
    fall_grad.gradient_type = "SPHERICAL"
    fall_ramp.color_ramp.elements[0].position = 0.0
    fall_ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    fall_ramp.color_ramp.elements[1].position = 0.70
    fall_ramp.color_ramp.elements[1].color = (1, 1, 1, 1)

    vert_ramp.color_ramp.elements[0].position = 0.03
    vert_ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    vert_ramp.color_ramp.elements[1].position = 0.34
    vert_ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    vert_ramp.color_ramp.elements.new(0.68)
    vert_ramp.color_ramp.elements[2].color = (1, 1, 1, 1)
    vert_ramp.color_ramp.elements.new(0.99)
    vert_ramp.color_ramp.elements[3].color = (0, 0, 0, 1)

    m_noise_fall.operation = "MULTIPLY"
    m_vert.operation = "MULTIPLY"
    m_strength.operation = "MULTIPLY"
    m_strength.inputs[1].default_value = strength

    emit.inputs["Color"].default_value = (color[0], color[1], color[2], 1.0)

    l.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    l.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    l.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    l.new(coord.outputs["Generated"], fall_map.inputs["Vector"])
    l.new(fall_map.outputs["Vector"], fall_grad.inputs["Vector"])
    l.new(fall_grad.outputs["Fac"], fall_ramp.inputs["Fac"])

    l.new(coord.outputs["Generated"], vert_sep.inputs["Vector"])
    l.new(vert_sep.outputs["Y"], vert_ramp.inputs["Fac"])

    l.new(ramp.outputs["Color"], m_noise_fall.inputs[0])
    l.new(fall_ramp.outputs["Color"], m_noise_fall.inputs[1])
    l.new(m_noise_fall.outputs["Value"], m_vert.inputs[0])
    l.new(vert_ramp.outputs["Color"], m_vert.inputs[1])
    l.new(m_vert.outputs["Value"], m_strength.inputs[0])

    l.new(m_strength.outputs["Value"], emit.inputs["Strength"])
    l.new(m_vert.outputs["Value"], mix.inputs["Fac"])
    l.new(trans.outputs["BSDF"], mix.inputs[1])
    l.new(emit.outputs["Emission"], mix.inputs[2])
    l.new(mix.outputs["Shader"], out.inputs["Surface"])

    mat.blend_method = "BLEND"
    ob.data.materials.append(mat)
    return ob


curtain("aurora_gold", GOLD, -10.0, 16.0, 1.4, 26.0, 13.0, 2.9, 1.9, 2.1, -19.0, 8.0)
curtain("aurora_blue", BLUE, 0.5, 30.0, 3.0, 38.0, 16.0, 3.0, 1.3, 2.4, 6.0, -5.0)
curtain("aurora_teal", TEAL, 9.0, 14.0, 1.2, 25.0, 12.0, 3.3, 2.3, 1.8, 21.0, 6.0)

bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 8.0, 2.0))
dom = bpy.context.active_object
dom.name = "haze"
dom.scale = (140.0, 90.0, 60.0)
hm = bpy.data.materials.new("haze")
hm.use_nodes = True
hnt = hm.node_tree
hn = hnt.nodes
hl = hnt.links
hn.clear()
hout = hn.new("ShaderNodeOutputMaterial")
hvol = hn.new("ShaderNodeVolumeScatter")
hvol.inputs["Density"].default_value = 0.0032
hvol.inputs["Anisotropy"].default_value = 0.42
hvol.inputs["Color"].default_value = (0.42, 0.48, 0.72, 1.0)
hl.new(hvol.outputs["Volume"], hout.inputs["Volume"])
dom.data.materials.append(hm)

bpy.ops.render.render(write_still=True)
