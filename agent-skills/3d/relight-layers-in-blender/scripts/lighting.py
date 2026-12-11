"""Add an animated area light and an optional viewport hover controller."""
import argparse
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from bpy_extras import view3d_utils
from mathutils import Vector, geometry

TAG = "layered_lighting_role"


def objects(scene):
    return {obj[TAG]:obj for obj in scene.objects if TAG in obj}


def add_rig(scene, subject):
    existing = objects(scene)
    if existing:
        raise ValueError("This scene already contains a layered lighting rig")
    if not scene.camera or not subject or subject.type != 'MESH':
        raise ValueError("Choose a mesh subject in a scene with a camera")
    # Projected mesh builders can retain loose points outside the matte.
    used = {v for face in subject.data.polygons for v in face.vertices}
    if not used:
        raise ValueError("Choose a mesh with faces")
    vertices = np.asarray([tuple(subject.matrix_world @ subject.data.vertices[i].co) for i in used])
    low, high = vertices.min(0), vertices.max(0)
    focus = Vector((low + high)/2)
    size = max(.05, float((high-low).max())*.5)
    orientation = scene.camera.matrix_world.to_quaternion()
    right,up,back = [orientation @ Vector(axis) for axis in [(1,0,0),(0,1,0),(0,0,1)]]
    collection = bpy.data.collections.new("Layered lighting")
    scene.collection.children.link(collection)

    def member(role, data=None):
        obj = bpy.data.objects.new("Layered light / "+role,data)
        obj[TAG] = role
        collection.objects.link(obj)
        if not data:
            obj.empty_display_size = size*.08
        return obj

    aim = member("aim")
    aim.location = focus
    orbit = member("orbit")
    hover = member("hover position")
    hover_aim = member("hover aim")
    def copy_position(obj, target, name, influence):
        link = obj.constraints.new("COPY_LOCATION")
        link.name,link.target,link.influence = name,target,influence
    copy_position(aim,hover_aim,"Pointer aim",0)

    def lamp(role, strength, color, extent):
        data = bpy.data.lights.new(role,"AREA")
        data.energy, data.color, data.shape, data.size = strength*size**2,color,'DISK',extent*size
        obj = member(role,data)
        track = obj.constraints.new("DAMPED_TRACK")
        track.target,track.track_axis = aim,"TRACK_NEGATIVE_Z"
        return obj

    key = lamp("raking key",360,(1.0,.88,.73),.56)
    key["subject radius"] = size
    copy_position(key,orbit,"Orbit position",1)
    copy_position(key,hover,"Pointer position",0)
    # Resolve the final position before the aim constraint.
    key.constraints.move(0,len(key.constraints)-1)
    fill = lamp("cool fill",70,(.59,.82,1.0),1.8)
    fill.location = focus - 1.5*size*right + 1.6*size*up + 2.5*size*back
    for i in range(17):
        fraction = i/16
        angle = fraction * 2*math.pi
        orbit.location = focus + size*((1.9*math.sin(angle))*right +
                                      (.75+.42*math.cos(angle))*up +
                                      (1.65+.45*math.cos(angle))*back)
        orbit.keyframe_insert(data_path="location",frame=scene.frame_start+fraction*(scene.frame_end-scene.frame_start))
    scene.frame_set(scene.frame_current)
    return key


def covered(obj, point, face, cache):
    """Resolve registered grayscale Coverage maps on convex projection-grid cells."""
    mat = obj.active_material
    if not mat or not mat.use_nodes or face < 0:
        return True
    tex = next((n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.label=="Coverage" and n.image),None)
    if tex is None or not obj.data.uv_layers.active:
        return True
    image = tex.image
    key = image.as_pointer()
    if key not in cache:
        w,h=image.size
        buf=np.empty(w*h*4,dtype=np.float32)
        image.pixels.foreach_get(buf)
        cache[key]=(255*buf.reshape(h,w,4)[:,:,0]).astype(np.uint8)
    matte = cache[key]
    polygon = obj.data.polygons[face]
    indices = list(polygon.loop_indices)
    local = obj.matrix_world.inverted_safe() @ point
    mesh = obj.data
    unit = [Vector(axis) for axis in [(1,0,0),(0,1,0),(0,0,1)]]
    for i in range(1,len(indices)-1):
        tri = [indices[0],indices[i],indices[i+1]]
        corners=[mesh.vertices[mesh.loops[k].vertex_index].co for k in tri]
        weights = geometry.barycentric_transform(local,*corners,*unit)
        if min(weights) >= -.0001:
            uv = sum((mesh.uv_layers.active.data[k].uv * a for k,a in zip(tri,weights)),Vector((0,0)))
            h,w = matte.shape
            return matte[min(h-1,max(0,round(uv.y*(h-1)))),min(w-1,max(0,round(uv.x*(w-1))))] >= 100
    return True


class AddLayerLights(bpy.types.Operator):
    bl_idname="object.add_layered_lighting"
    bl_label="Add Layered Lighting Rig"
    bl_options={'REGISTER','UNDO'}

    def execute(self,context):
        try:
            add_rig(context.scene,context.active_object)
        except ValueError as error:
            self.report({'WARNING'},str(error))
            return {'CANCELLED'}
        return {'FINISHED'}


class HoverLayerLight(bpy.types.Operator):
    bl_idname="view3d.hover_layered_light"
    bl_label="Hover Layered Light"

    def invoke(self,context,event):
        self.rig = objects(context.scene)
        if not context.area or context.area.type!='VIEW_3D' or "raking key" not in self.rig:
            return {'CANCELLED'}
        self.region = next(r for r in context.area.regions if r.type=='WINDOW')
        self.view = context.space_data.region_3d
        self.area = context.area
        self.key = self.rig["raking key"]
        self.links = [self.key.constraints["Pointer position"],self.rig["aim"].constraints["Pointer aim"]]
        if any(link.influence for link in self.links):
            return {'CANCELLED'}
        self.shadow = self.key.data.use_shadow
        self.rig["hover position"].location = self.key.matrix_world.translation
        self.rig["hover aim"].location = self.rig["aim"].matrix_world.translation
        for link in self.links:
            link.influence=1
        self.cache={}
        self.scene=context.scene
        self.area.header_text_set("Move to relight   •   S  Shadows   •   Esc  Return to orbit")
        context.window_manager.modal_handler_add(self)
        return {'RUNNING_MODAL'}

    def cancel(self,context):
        for link in self.links:
            link.influence=0
        self.key.data.use_shadow=self.shadow
        self.area.header_text_set(None)
        self.cache.clear()

    def modal(self,context,event):
        if event.type=='ESC' or context.scene!=self.scene:
            self.cancel(context)
            return {'FINISHED'}
        xy=(event.mouse_x-self.region.x,event.mouse_y-self.region.y)
        if not (0<=xy[0]<self.region.width and 0<=xy[1]<self.region.height):
            return {'PASS_THROUGH'}
        if event.type=='S' and event.value=='PRESS':
            self.key.data.use_shadow=not self.key.data.use_shadow
            return {'RUNNING_MODAL'}
        if event.type!='MOUSEMOVE':
            return {'PASS_THROUGH'}
        origin=view3d_utils.region_2d_to_origin_3d(self.region,self.view,xy)
        ray=view3d_utils.region_2d_to_vector_3d(self.region,self.view,xy)
        deps=context.evaluated_depsgraph_get()
        radius=self.key["subject radius"]
        for _ in range(32):
            hit,pt,normal,face,obj,_matrix=self.scene.ray_cast(deps,origin,ray)
            if not hit:
                break
            if covered(obj.evaluated_get(deps),pt,face,self.cache):
                rot=self.scene.camera.matrix_world.to_quaternion()
                self.rig["hover aim"].location=pt
                self.rig["hover position"].location=pt-ray*radius*1.25+rot@Vector((-.65*radius,.45*radius,0))
                break
            origin=pt+ray*max(.0001,radius*.0001)
        return {'PASS_THROUGH'}


if __name__=="__main__":
    for cls in (AddLayerLights,HoverLayerLight):
        if not getattr(bpy.types,cls.__name__,None):
            bpy.utils.register_class(cls)
    if "--" in sys.argv:
        p=argparse.ArgumentParser(description=__doc__)
        p.add_argument("--target",required=True)
        p.add_argument("--output",type=Path,required=True)
        a=p.parse_args(sys.argv[sys.argv.index("--")+1:])
        if a.output.exists() or a.output.suffix.lower()!=".blend":
            p.error("Choose a new .blend output path")
        add_rig(bpy.context.scene,bpy.context.scene.objects.get(a.target))
        bpy.ops.wm.save_as_mainfile(filepath=str(a.output.resolve()),compress=True)
