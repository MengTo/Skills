import * as T from 'three';

// A motorized maintenance lamp is cantilevered over the receiver roof. Its real
// louver blades interrupt both the shadow projection and the fog beneath it.
export function addRoofBeacon(scene){
 const source=new T.Vector3(5.17,6.78,2.04);
 const axis=new T.Vector3(),aim=new T.Vector3();
 const arm=new T.Group();arm.position.copy(source);scene.add(arm);
 const iron=new T.MeshStandardMaterial({color:0x655e50,metalness:.52,roughness:.40});
 const trim=new T.MeshStandardMaterial({color:0xb19b7c,metalness:.67,roughness:.31});
 const lens=new T.MeshBasicMaterial({color:new T.Color(3.3,2.6,1.8)});
 function box(parent,mat,x,y,z,w,h,d){
   const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 box(scene,iron,5.88,7.02,2.06,1.10,.10,.14);
 box(scene,iron,6.43,7.02,1.35,.135,.13,1.58);
 box(scene,trim,5.42,6.96,2.06,.12,.31,.14);
 function barrel(material,nearRadius,farRadius,depth,z){
   const part=new T.Mesh(new T.CylinderGeometry(nearRadius,farRadius,depth,32),material);
   part.rotation.x=Math.PI/2;part.position.z=z;arm.add(part);
 }
 barrel(iron,.17,.34,.41,.20);
 for(let i=0;i<5;i++)barrel(trim,.21+.022*i,.22+.022*i,.018,.36-i*.072);
 barrel(lens,.27,.27,.014,-.025);
 const reach=.73;
 for(const side of [-1,1]){
   box(arm,iron,side*.29,0,-reach*.5,.028,.029,reach);
   box(arm,trim,side*.29,0,-reach,.028,.46,.043);
   box(arm,iron,0,side*.222,-reach,.60,.027,.043);
 }
 for(const x of [-.14,.007,.148])box(arm,iron,x,0,-reach,.037,.44,.038);
 const spot=new T.SpotLight(0xffddab,62,27,.32,.78,2);
 spot.position.copy(source);scene.add(spot,spot.target);
 const camera=new T.PerspectiveCamera(39,1,.13,29);
 camera.position.copy(source);
 function pose(time){
   axis.set(-.45,-.86+Math.sin(time*.19)*.065,.041+Math.sin(time*.15)*.11).normalize();
   aim.copy(source).add(axis);camera.lookAt(aim);camera.updateMatrixWorld(true);
   arm.quaternion.copy(camera.quaternion);spot.target.position.copy(aim);spot.target.updateMatrixWorld();
 }
 pose(0);return {camera,pose};
}
