import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {markings} from './materials.js';

// Outriggers on the first row of roofs carry the suspended service car.
export function addAerialLine(scene,maps){
  const a=new T.Vector3(-6.08,7.15,-3.75),b=new T.Vector3(6.40,7.85,-2.85);
  const mid=a.clone().lerp(b,.52);mid.y-=a.distanceTo(b)*.043;
  const rail=new T.QuadraticBezierCurve3(a,mid,b);
  const iron=new T.MeshStandardMaterial({color:0x514e46,map:maps.iron,metalness:.45,roughness:.52});
  const alloy=new T.MeshStandardMaterial({color:0xbfb9ac,map:maps.concrete,roughness:.57,metalness:.36});
  const glass=new T.MeshPhysicalMaterial({color:0x466469,emissive:0x243638,emissiveIntensity:.40,roughness:.22,metalness:.43,clearcoat:.9});
  const amber=new T.MeshBasicMaterial({color:0xffb764});
  const box=new T.BoxGeometry(1,1,1);
  const carrier=new T.Group();carrier.name='Aerial service carriage';scene.add(carrier);
  function part(parent,geometry,mat,x,y,z,w,h,d){
    const piece=new T.Mesh(geometry,mat);piece.position.set(x,y,z);piece.scale.set(w,h,d);parent.add(piece);return piece;
  }
  for(const x of [-.105,.105]){
    const line=new T.Mesh(new T.TubeGeometry(rail,64,.015,5,false),iron);line.position.z=x;scene.add(line);
  }
  for(const pin of [a,b]){
    part(scene,box,alloy,pin.x,pin.y,pin.z,.34,.42,.42);
    part(scene,box,iron,pin.x,pin.y+.19,pin.z,.48,.055,.53);
  }
  const shell=new T.Mesh(new RoundedBoxGeometry(1.30,.50,.54,3,.092),alloy);
  shell.position.y=-.49;carrier.add(shell);carrier.scale.setScalar(.79);
  part(carrier,box,iron,0,-.21,0,1.38,.065,.64);
  part(carrier,box,iron,0,-.76,0,1.22,.07,.54);
  for(let i=0;i<4;i++)part(carrier,box,glass,-.48+i*.315,-.45,.27,.26,.21,.018);
  const trim=new T.MeshStandardMaterial({color:0x9c8769,metalness:.38,roughness:.38});
  for(let i=0;i<4;i++)part(carrier,box,trim,-.48+i*.315,-.364,.283,.19,.014,.009);
  part(carrier,box,iron,0,-.61,.26,1.12,.021,.052);
  for(const x of [-.48,.48]){
    part(carrier,box,iron,x,-.1,0,.058,.22,.10);
    const wheel=part(carrier,new T.CylinderGeometry(.087,.087,.22,12),iron,x,.021,0,1,1,1);wheel.rotation.x=Math.PI*.5;
    part(carrier,box,amber,x,-.62,.278,.14,.026,.02);
  }
  // The near receiver has a shuttered inspection lamp, with a ceramic insulator and feed cable.
  const receiver=new T.Group(),mount=new T.Vector3(5.37,6.02,.98);receiver.position.copy(mount);scene.add(receiver);
  part(receiver,box,iron,0,.075,0,.9,.14,.32);part(receiver,box,iron,-.31,.31,-.02,.09,.52,.12);
  part(receiver,box,amber,0,.008,.037,.74,.022,.21);
  const slats=Array.from({length:9},(_,i)=>({p:[-.35+i*.088,.01,.15],s:[.017,.07,.13]}));
  markings(receiver,slats,box,alloy);
  const tangent=new T.Vector3();
  return function update(time){
    const fraction=.58+.28*Math.sin(time*.085+.55);
    rail.getPoint(fraction,carrier.position);
    rail.getTangent(fraction,tangent);carrier.rotation.y=-Math.atan2(tangent.z,tangent.x);
    carrier.rotation.z=Math.asin(tangent.y)*.38;
  };
}
