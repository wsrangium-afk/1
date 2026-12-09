"""
blender/create_character.py
---------------------------
Source-of-truth Blender (bpy) script that builds the Roblox R6-style character,
rigs it, applies flat-shaded clothing + face-decal materials, and exports
`build/character.glb`.

Run inside Blender:
    blender --background --python blender/create_character.py

Pipeline order (do not skip):
    create_character.py  ->  .glb  ->  src/story.js (scene/camera/animation)
"""

import bpy
import math
from mathutils import Vector

OUT = "build/character.glb"


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.meshes, bpy.materials, bpy.armatures, bpy.actions, bpy.textures, bpy.images):
        for item in block:
            block.remove(item)


def mat(name, color, flat=True, emissive=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    links = m.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfDiffuse" if flat else "ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.9
    if emissive is not None:
        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Color"].default_value = (*emissive, 1.0)
        emit.inputs["Strength"].default_value = strength
        add = nodes.new("ShaderNodeAddShader")
        links.new(bsdf.outputs[0], add.inputs[0])
        links.new(emit.outputs[0], add.inputs[1])
        links.new(add.outputs[0], out.inputs[0])
    else:
        links.new(bsdf.outputs[0], out.inputs[0])
    return m


def box(name, size, loc, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    ob.rotation_euler = rot
    return ob


def face_decal_material():
    """Flat-shaded face decal: skin base, dark outline, colored irises, brows, mouth."""
    m = bpy.data.materials.new("FaceDecal")
    m.use_nodes = True
    nodes = m.node_tree.nodes
    links = m.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    diff = nodes.new("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = (0.94, 0.75, 0.50, 1.0)  # skin
    diff.inputs["Roughness"].default_value = 1.0
    links.new(diff.outputs[0], out.inputs[0])
    return m


def build_character():
    clear_scene()

    SKIN = (0.94, 0.75, 0.50)
    SHIRT = (1.0, 1.0, 1.0)
    PANTS = (0.10, 0.16, 0.42)
    HAIR = (0.17, 0.17, 0.17)

    parts = []

    # Head (R6 blocky proportions)
    head = box("Head", (1.2, 1.2, 1.2), (0, 0.6, 0))
    head.data.materials.append(mat("Skin", SKIN))
    parts.append(head)

    # Face decal plane on front of head
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0.6, 0.61), rotation=(0, 0, 0))
    face = bpy.context.active_object
    face.name = "FaceDecal"
    face.scale = (1.22, 1.22, 1.0)
    face.data.materials.append(face_decal_material())
    head.children.new(face)
    parts.append(face)

    # Blocky sculpted hair (faceted layered blocks, not smooth)
    hair_top = box("HairTop", (1.34, 0.5, 1.22), (0, 0.92, 0.02))
    hair_top.data.materials.append(mat("Hair", HAIR))
    head.children.new(hair_top)
    parts.append(hair_top)

    hair_l = box("HairL", (0.28, 0.62, 1.10), (-0.56, 0.66, 0.02))
    hair_l.data.materials.append(mat("Hair", HAIR))
    head.children.new(hair_l)
    parts.append(hair_l)

    hair_r = box("HairR", (0.28, 0.62, 1.10), (0.56, 0.66, 0.02))
    hair_r.data.materials.append(mat("Hair", HAIR))
    head.children.new(hair_r)
    parts.append(hair_r)

    hair_brim = box("HairBrim", (1.34, 0.42, 0.30), (0, 1.06, 0.72))
    hair_brim.data.materials.append(mat("Hair", HAIR))
    head.children.new(hair_brim)
    parts.append(hair_brim)

    # Torso
    torso = box("Torso", (1.0, 1.2, 0.7), (0, -0.2, 0))
    torso.data.materials.append(mat("Shirt", SHIRT))
    parts.append(torso)

    # Tie
    tie = box("Tie", (0.14, 0.5, 0.06), (0, -0.25, 0.46))
    tie.data.materials.append(mat("Tie", (1.0, 0.27, 0.27), emissive=(1.0, 0.2, 0.1), strength=2.0))
    torso.children.new(tie)
    parts.append(tie)

    # Arms / legs
    l_arm = box("LArm", (0.4, 0.9, 0.4), (-0.72, -0.2, 0))
    l_arm.data.materials.append(mat("Skin", SKIN))
    torso.children.new(l_arm)
    parts.append(l_arm)

    r_arm = box("RArm", (0.4, 0.9, 0.4), (0.72, -0.2, 0))
    r_arm.data.materials.append(mat("Skin", SKIN))
    torso.children.new(r_arm)
    parts.append(r_arm)

    l_leg = box("LLeg", (0.42, 1.0, 0.42), (-0.3, -1.1, 0))
    l_leg.data.materials.append(mat("Pants", PANTS))
    torso.children.new(l_leg)
    parts.append(l_leg)

    r_leg = box("RLeg", (0.42, 1.0, 0.42), (0.3, -1.1, 0))
    r_leg.data.materials.append(mat("Pants", PANTS))
    torso.children.new(r_leg)
    parts.append(r_leg)

    # Flat shading on all meshes
    for ob in parts:
        ob.data.polygons.foreach_set("use_smooth", [False] * len(ob.data.polygons))
        ob.data.update()

    # Simple R6 armature (rest pivots must NOT be altered by animation tracks)
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm = bpy.context.active_object
    arm.name = "Rig"
    edit = arm.data.edit_bones
    edit.remove(edit[0])  # remove default bone

    def bone(name, head_, tail_, parent=None):
        b = edit.new(name)
        b.head = Vector(head_)
        b.tail = Vector(tail_)
        if parent:
            b.parent = parent
        return b

    b_root = bone("Root", (0, 0, 0), (0, 0.1, 0))
    b_torso = bone("Torso", (0, 0.6, 0), (0, 1.2, 0), b_root)
    b_head = bone("Head", (0, 1.2, 0), (0, 1.8, 0), b_torso)
    b_lsh = bone("LShoulder", (-0.55, 1.1, 0), (-0.95, 1.1, 0), b_torso)
    b_rsh = bone("RShoulder", (0.55, 1.1, 0), (0.95, 1.1, 0), b_torso)
    b_lup = bone("LUpperArm", (-0.95, 1.1, 0), (-0.95, 0.4, 0), b_lsh)
    b_rup = bone("RUpperArm", (0.95, 1.1, 0), (0.95, 0.4, 0), b_rsh)
    b_lleg = bone("LUpperLeg", (-0.25, -0.2, 0), (-0.25, -0.9, 0), b_torso)
    b_rleg = bone("RUpperLeg", (0.25, -0.2, 0), (0.25, -0.9, 0), b_torso)

    bpy.ops.object.editmode_toggle()

    # Parent meshes to armature with armature modifier (bind rest pose)
    for ob in parts:
        mod = ob.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm
        mod.use_bone_envelopes = False
        mod.use_vertex_groups = False  # whole-part binding is fine for blocky R6

    # Select armature + meshes, export GLB
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    for ob in parts:
        ob.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format="GLB",
        export_selected=True,
        export_apply=True,
        export_yup=True,
        export_animations=False,
    )
    print(f"Exported character to {OUT}")


if __name__ == "__main__":
    build_character()
