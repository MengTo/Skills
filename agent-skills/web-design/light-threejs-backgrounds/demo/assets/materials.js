import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function markings(parent,poses,shape,mat){
 const instance=new T.InstancedMesh(shape,mat,poses.length),helper=new T.Object3D();
 poses.forEach(({p,r=[0,0,0],s=[1,1,1]},i)=>{
   helper.position.set(...p);helper.rotation.set(...r);helper.scale.set(...s);helper.updateMatrix();
   instance.setMatrixAt(i,helper.matrix);
 });
 parent.add(instance);return instance;
}
export function batch(group){
 // Merge only immobile siblings within this assembly. Lid, spindle and gimbal remain independent.
 const buckets=new Map();
 for(const child of [...group.children]){
   if(!child.isMesh || child.isInstancedMesh || Array.isArray(child.material) || child.material.transparent)continue;
   if(!buckets.has(child.material))buckets.set(child.material,[]);
   buckets.get(child.material).push(child);
 }
 for(const [mat,items] of buckets){
   if(items.length<2)continue;
   const parts=items.map(i=>{i.updateMatrix();const g=i.geometry.index?i.geometry.toNonIndexed():i.geometry.clone();g.applyMatrix4(i.matrix);return g});
   const merged=mergeGeometries(parts);if(merged){items.forEach(i=>group.remove(i));group.add(new T.Mesh(merged,mat));}
   parts.forEach(g=>g.dispose());
 }
}
