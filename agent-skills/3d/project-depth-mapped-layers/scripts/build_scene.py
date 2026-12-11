"""Blender background entry point. Create a packed .blend from registered image layers."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np


def build_layer(spec, scene, root, aspect, tangent, grid, near_white):
    def load(key, data):
        # A file can appear both as colour and as scalar data.
        path = (root / spec[key]).resolve(strict=True)
        image = bpy.data.images.load(str(path), check_existing=False)
        image.colorspace_settings.name = "Non-Color" if data else "sRGB"
        img_aspect = image.size[0] / image.size[1]
        if abs(img_aspect/aspect-1) > 0.003:
            raise ValueError(f"{path.name}: align this map to the shot aspect ratio first")
        return image

    def pixels(image):
        w, h = image.size
        buf = np.empty(w*h*4, dtype=np.float32)
        image.pixels.foreach_get(buf)
        rgba = buf.reshape(h,w,4)
        if not np.allclose(rgba[:,:,0], rgba[:,:,1], atol=1/255) or not np.allclose(rgba[:,:,0], rgba[:,:,2], atol=1/255):
            raise ValueError(f"{image.name}: supply decoded grayscale values for depth or coverage")
        return rgba[:,:,0].copy()

    def sample(plane, u, v):
        h,w = plane.shape
        return plane[np.rint(v*(h-1)).astype(int),np.rint(u*(w-1)).astype(int)]

    near,far = spec["range"]
    if not 0 < near <= far:
        raise ValueError("Each range is [near, far] in positive camera-axis units")
    color = load("color", False)
    depth = pixels(load("depth", True))
    mask_image = load("mask", True) if "mask" in spec else None
    mask = pixels(mask_image) if mask_image else None
    nx, ny = max(2,round(grid*min(1,aspect))),max(2,round(grid*min(1,1/aspect)))
    u,v = np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,ny))
    value = sample(depth,u,v).clip(0,1)
    if not near_white:
        value = 1-value
    distance = 1/(value/near+(1-value)/far)
    xyz = np.stack(((2*u-1)*distance*tangent, (2*v-1)*distance*tangent/aspect, -distance), axis=-1)
    indices = np.arange(nx*ny).reshape(ny,nx)
    faces = np.stack([indices[:-1,:-1],indices[:-1,1:],indices[1:,1:],indices[1:,:-1]],axis=-1)
    z = distance.ravel()[faces]
    keep = np.ptp(z,axis=-1) <= float(spec.get("max_jump",far))
    if mask is not None:
        corners = sample(mask,u,v).ravel()[faces].max(axis=-1)
        centers = sample(mask,(u[:-1,:-1]+u[1:,1:])/2,(v[:-1,:-1]+v[1:,1:])/2)
        keep &= np.maximum(corners,centers) > 0.02
    faces = faces[keep]
    if not faces.size:
        raise ValueError(f"{spec['name']}: no faces, check mask polarity, grid and max_jump")
    mesh = bpy.data.meshes.new(spec["name"])
    mesh.from_pydata(xyz.reshape(-1,3).tolist(),[],faces.tolist())
    mesh.update()
    obj = bpy.data.objects.new(spec["name"],mesh)
    scene.collection.objects.link(obj)
    uv = np.stack([u,v],axis=-1).reshape(-1,2)
    mesh.uv_layers.new(name="Plate").data.foreach_set("uv",np.ascontiguousarray(uv[faces.ravel()],dtype=np.float32).ravel())

    mat = bpy.data.materials.new(spec["name"])
    mat.use_nodes = True
    mesh.materials.append(mat)
    tree = mat.node_tree
    surface = tree.nodes.get("Principled BSDF")
    def texture(image,label,at):
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image, node.label, node.location = image,label,at
        node.extension = "EXTEND"
        return node
    def link(source,input_name):
        tree.links.new(source,surface.inputs[input_name])
    color_node = texture(color,"Registered color",(-720,320))
    link(color_node.outputs["Color"],"Base Color")
    if mask_image:
        matte = texture(mask_image,"Coverage",(-720,30))
        link(matte.outputs["Color"],"Alpha")
    else:
        link(color_node.outputs["Alpha"],"Alpha")
    if "roughness" in spec:
        link(texture(load("roughness",True),"Material roughness",(-420,0)).outputs["Color"],"Roughness")
    if "normal" in spec:
        tex = texture(load("normal",True),"Registered normals",(-720,-330))
        node = tree.nodes.new("ShaderNodeNormalMap")
        node.location = (-360,-290)
        # Camera-relative maps must already use +X right, +Y up, +Z toward the viewer.
        # The reference camera and projected objects are unrotated at construction.
        node.space = {"tangent":"TANGENT","reference-camera":"OBJECT"}[spec["normal_space"]]
        tree.links.new(tex.outputs["Color"],node.inputs["Color"])
        link(node.outputs["Normal"],"Normal")
    return obj


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest",type=Path)
    parser.add_argument("output",type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if args.output.exists() or args.output.suffix.lower() != ".blend":
        parser.error("Choose a new .blend output path")
    cfg=json.loads(args.manifest.read_text())
    width,height = cfg["resolution"]
    fov=float(cfg.get("horizontal_fov",60))
    grid=int(cfg.get("grid_long_edge",180))
    if min(width,height)<1 or not 1<fov<175 or not 3<=grid<=1000 or not cfg["layers"]:
        parser.error("Check resolution, field of view, grid density and layer list")
    scene = bpy.data.scenes.new("Projection")
    # Point the saved file at this dedicated scene, including background-mode invocations.
    bpy.context.window.scene = scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x,scene.render.resolution_y=width,height
    scene.render.resolution_percentage=100
    camera_data=bpy.data.cameras.new("Reference projection")
    camera_data.sensor_fit="HORIZONTAL"
    tangent=math.tan(math.radians(fov)/2)
    camera_data.lens=camera_data.sensor_width/(2*tangent)
    camera_data.clip_start=min(.01,min(l["range"][0] for l in cfg["layers"])*.5)
    camera_data.clip_end=max(100,max(l["range"][1] for l in cfg["layers"])*1.2)
    scene.camera=bpy.data.objects.new("Plate camera",camera_data)
    scene.collection.objects.link(scene.camera)
    for layer in cfg["layers"]:
        build_layer(layer,scene,args.manifest.parent,width/height,tangent,grid,cfg.get("white_near",True))
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)


if __name__=="__main__":
    main()
