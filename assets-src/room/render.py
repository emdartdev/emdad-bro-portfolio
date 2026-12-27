"""python render.py export | python render.py <view> <on|off> <scale> <samples> [patch|wall|calendar|guitar|notes|boombox]
patch redraws only the computer, wall only the pictures on the wall, calendar only the calendar, and lays it over the last full picture, which is about five times faster."""
import math, sys, time
import bpy
from mathutils import Vector
import scene as S

def camera(name):
    p, t, f, a, w = S.CAMS[name]
    c = bpy.data.cameras.new(name); c.lens_unit = "FOV"; c.sensor_fit = "HORIZONTAL"; c.angle = math.radians(f); c.clip_end = 100; c.clip_start = .01
    o = bpy.data.objects.new(name, c); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.collection.objects.link(o); return o, w, round(w / a)

PATCHES = {"patch": ((.46, -.78, .775), (1.31, -.08, 1.42)),   # the computer and the light it throws nearby
           "wall": ((.34, -.04, 1.30), (2.22, 0, 2.24)),          # the pictures on the wall
           "calendar": ((-2.02, -.02, 1.47), (-1.64, 0, 1.93)),  # only in the room view
           "notes": ((.51, -.50, .97), (1.13, -.40, 1.37)),       # the sticky notes and the front of the monitor
           "guitar": ((2.045, -.13, 1.08), (2.62, 0, 2.17)),       # not in the screen view
           "boombox": ((-.12, -.34, 1.00), (.52, -.08, 1.42))}
def region(cam, kind):
    PATCH = PATCHES[kind]
    from bpy_extras.object_utils import world_to_camera_view as see
    P = [see(bpy.context.scene, cam, Vector((x, y, z))) for x in (PATCH[0][0], PATCH[1][0]) for y in (PATCH[0][1], PATCH[1][1]) for z in (PATCH[0][2], PATCH[1][2])]
    return [max(0, min(p.x for p in P)), max(0, min(p.y for p in P)), min(1, max(p.x for p in P)), min(1, max(p.y for p in P))]

def paste(path, old, box):
    import numpy as np
    from PIL import Image, ImageFilter
    im = Image.open(path).convert("RGB"); w, h = im.size; base = Image.open(old).convert("RGB").resize((w, h), Image.LANCZOS)
    e = round(w * .008); m = Image.new("L", (w, h), 0); m.paste(255, (round(box[0] * w) + e if box[0] > 0 else 0, round((1 - box[3]) * h) + e if box[3] < 1 else 0, round(box[2] * w) - e if box[2] < 1 else w, round((1 - box[1]) * h) - e if box[1] > 0 else h))
    base.paste(im, (0, 0), m.filter(ImageFilter.GaussianBlur(e / 3))); base.save(path)

def render(name, on, scale, samples, patch=None):
    sc = bpy.context.scene; o, w, h = camera(name); sc.camera = o; S.set_lamp(on); r = sc.render
    r.engine = "CYCLES"; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, int(scale * 100); r.image_settings.file_format = "PNG"; r.threads_mode = "FIXED"; r.threads = 9
    c = sc.cycles; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 6; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .75
    r.filepath = str(S.OUT / f"{name}_{'on' if on else 'off'}{'' if scale == 1 else '_test'}.png")
    full = S.OUT / f"{name}_{'on' if on else 'off'}.png"; r.use_border = bool(patch); r.use_crop_to_border = False
    if patch: bpy.context.view_layer.update(); b = region(o, patch); r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = b; r.filepath = r.filepath.replace('.png', '_patch.png'); print('patch', [round(v, 3) for v in b])
    t = time.time(); bpy.ops.render.render(write_still=True); print("rendered", r.filepath, round(time.time() - t), "s")
    if patch: paste(r.filepath, full, b); import os; os.replace(r.filepath, r.filepath.replace("_patch", ""))

if __name__ == "__main__":
    S.build(); a = sys.argv[1:]
    if a[0] == "export": S.export()
    else: render(a[0], a[1] == "on", float(a[2]), int(a[3]), next((k for k in PATCHES if k in a), None))
