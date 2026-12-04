import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {batch,markings} from './materials.js';

// Two street vehicles pass under the railway. Their lamps and reflections travel with them.
export function addTraffic(scene){
 const box=new T.BoxGeometry(),wheel=new T.CylinderGeometry(.115,.115,.095,14);
 const body=new RoundedBoxGeometry(.76,.23,1.67,3,.072),roof=new RoundedBoxGeometry(.66,.21,.94,3,.068);
 const alloy=new T.MeshStandardMaterial({color:0x959a96,metalness:.50,roughness:.37});
 const glass=new T.MeshPhysicalMaterial({color:0x3c5152,clearcoat:1,roughness:.19,metalness:.36});
 const rubber=new T.MeshStandardMaterial({color:0x292b2b,roughness:.88});
 const lamp=new T.MeshBasicMaterial({color:new T.Color(3.8,2.7,1.55)});
 const red=new T.MeshBasicMaterial({color:0xdb4929});
 const traffic=[];
 function part(group,g,mat,x,y,z){
  const mesh=new T.Mesh(g,mat);mesh.position.set(x,y,z);group.add(mesh);return mesh;
 }
 for(let i=0;i<3;i++){
   const group=new T.Group();group.name='Street shuttle';scene.add(group);
   group.position.set(i===1?-1.54:1.45,-3.54,0);if(i===1)group.rotation.y=Math.PI;
   part(group,body,alloy,0,.215,0);part(group,roof,glass,0,.39,-.11);
   const roofPanel=part(group,box,alloy,0,.5,-.11);roofPanel.scale.set(.43,.024,.65);
   for(const side of [-1,1]){
     for(const z of [-.53,.54])part(group,wheel,rubber,side*.363,.115,z).rotation.z=Math.PI*.5;
     const head=part(group,box,lamp,side*.237,.255,.826);head.scale.set(.18,.037,.02);
     const tail=part(group,box,red,side*.257,.26,-.829);tail.scale.set(.12,.028,.016);
   }
   batch(group);traffic.push(group);
 }
 return time=>{
   traffic[0].position.z=-53+((time*1.85+43)%64);
   traffic[1].position.z=9-((time*1.57+13)%64);
   traffic[2].position.z=-53+((time*1.85+12)%64);
 };
}

// A shallow spun-metal aerial with a ribbed back and an offset feed assembly.
export function addReceiverDish(scene){
 const mount=new T.Group();mount.position.set(6.82,8.10,-4.26);scene.add(mount);
 const back=new T.MeshStandardMaterial({color:0x8d948f,roughness:.44,metalness:.48,side:T.DoubleSide});
 const brass=new T.MeshStandardMaterial({color:0xae8968,roughness:.44,metalness:.48});
 const poles=[{p:[0,.34,0],s:[.13,.88,.13]},{p:[0,0,0],s:[.78,.08,.72]}];
 markings(mount,poles,new T.BoxGeometry(),back);
 const plate=new T.Group();plate.position.y=.77;mount.add(plate);
 plate.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.46,.41,.79).normalize());
 const profile=Array.from({length:18},(_,i)=>{const r=.88*i/17;return new T.Vector2(r,.34*r*r);});
 plate.add(new T.Mesh(new T.LatheGeometry(profile,64),back));
 const edge=new T.Mesh(new T.TorusGeometry(.88,.021,8,64),brass);edge.rotation.x=Math.PI/2;edge.position.y=.264;plate.add(edge);
 for(let j=0;j<3;j++){
   const angle=Math.PI*2*j/3;
   const rim=new T.Vector3(.82*Math.cos(angle),.23,.82*Math.sin(angle));
   const end=new T.Vector3(0,.68,0),length=end.distanceTo(rim);
   const rod=new T.Mesh(new T.CylinderGeometry(.009,.009,length,6),brass);
   rod.position.copy(end).lerp(rim,.5);rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.clone().sub(rim).normalize());plate.add(rod);
 }
 const sensor=new T.Mesh(new T.CylinderGeometry(.057,.080,.14,16),brass);sensor.position.y=.68;plate.add(sensor);
 batch(plate);
}
