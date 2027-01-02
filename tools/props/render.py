# blender -b -P tools/props/render.py -- <out.png> <name>...
# One row per model: as committed on the left, as it is now on the right.
import math
import os
import subprocess
import sys
import tempfile

import bpy
import mathutils

out, *names = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
before = tempfile.mkdtemp()


def load(path):
    known = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    added = set(bpy.data.objects) - known
    root = next(o for o in added if o.parent is None)
    root.rotation_mode = 'XYZ'
    root.rotation_euler.z += math.radians(55)
    bpy.context.view_layer.update()
    points = [o.matrix_world @ mathutils.Vector(c) for o in added if o.type == 'MESH' for c in o.bound_box]
    return root, points


way = mathutils.Vector((0, -1, 0.85)).normalized()
rotation = way.to_track_quat('Z', 'Y')
right, up = rotation @ mathutils.Vector((1, 0, 0)), rotation @ mathutils.Vector((0, 1, 0))

rows = []
for name in names:
    old = os.path.join(before, f'{name}.glb')
    with open(old, 'wb') as file:
        found = subprocess.run(['git', 'show', f'HEAD:public/models/{name}.glb'], stdout=file).returncode == 0
    paths = [old if found else None, f'public/models/{name}.glb']
    rows.append([load(path) if path else None for path in paths])

spans = []
for row in rows:
    seen = [(p.dot(right), p.dot(up)) for item in row if item for p in item[1]]
    spans.append((max(x for x, _ in seen) - min(x for x, _ in seen), max(y for _, y in seen) - min(y for _, y in seen)))
column = max(width for width, _ in spans) * 1.15
top = 0
for row, (_, height) in zip(rows, spans):
    middle = top - height / 2
    for i, item in enumerate(row):
        if not item:
            continue
        root, points = item
        xs, ys = [p.dot(right) for p in points], [p.dot(up) for p in points]
        root.location += right * ((i - 0.5) * column - (min(xs) + max(xs)) / 2) + up * (middle - (min(ys) + max(ys)) / 2)
    top -= height * 1.15 + 0.2

width, height = column * 2, -top
camera = bpy.data.cameras.new('camera')
camera.type = 'ORTHO'
camera.ortho_scale = max(width, height)
eye = bpy.data.objects.new('camera', camera)
scene.collection.objects.link(eye)
scene.camera = eye
eye.location = up * (top / 2) + way * 60
eye.rotation_euler = rotation.to_euler()
sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 2.5
lamp = bpy.data.objects.new('sun', sun)
scene.collection.objects.link(lamp)
lamp.rotation_euler = (0.7, -0.5, 0)
scene.world = bpy.data.worlds.new('world')
scene.world.use_nodes = True
background = scene.world.node_tree.nodes['Background']
background.inputs[0].default_value = (0.35, 0.37, 0.38, 1)
scene.view_settings.view_transform = 'Standard'
scale = min(130, 1900 / max(width, height))
scene.render.resolution_x, scene.render.resolution_y = int(width * scale), int(height * scale)
scene.render.filepath = os.path.abspath(out)
bpy.ops.render.render(write_still=True)
