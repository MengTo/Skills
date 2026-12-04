import * as T from 'three';
import {resizeScene} from './render-size.js';
import {addAerialLine} from './aerial-line.js';
import {markings} from './materials.js';
import {cityTextures,facadeMaterial} from './district-materials.js';
import {lightDistrict,sunDirection} from './district-light.js';
import {addDistrictSky} from './district-sky.js';
import {addRoofBeacon} from './district-beacon.js';
import {addReceiverDish,addTraffic} from './district-transit.js';
import {rainStreet} from './rain-street.js';
import {addDistrictDetails,airborne} from './district-detail.js';

function panelTexture(word,wide=false){
  const c=document.createElement('canvas');
  c.width=wide?768:144;c.height=wide?132:640;
  const g=c.getContext('2d');
  g.fillStyle='#292724';g.fillRect(0,0,c.width,c.height);
  g.strokeStyle='#be7244';g.lineWidth=4;g.strokeRect(6,6,c.width-12,c.height-12);
  g.fillStyle='#e5bb8b';g.textAlign='center';g.textBaseline='middle';
  if(wide){g.font='600 72px sans-serif';g.fillText(word,c.width/2,c.height*.5);}
  else{
    g.fillStyle='#cd713b';g.fillRect(15,15,c.width-30,38);
    g.fillStyle='#ffe1b4';g.font='bold 22px monospace';g.fillText('SH / 07',72,35);
    g.font='600 88px sans-serif';
    Array.from(word).forEach((v,i)=>g.fillText(v,72,94+(i+.5)*(470/word.length)));
    g.fillStyle='#e7aa71';for(let i=0;i<23;i++)g.fillRect(23+i*4.3,589,1+(i%3),18);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
}

function buildDistrict(onLoad){
  const scene=new T.Scene(),maps=cityTextures(onLoad);scene.background=new T.Color('#c4c7bd');scene.fog=new T.FogExp2('#9aa7ac',.0095);
  scene.add(new T.HemisphereLight('#d9e7ef','#766a5a',.86));
  const sun=new T.DirectionalLight('#ffcf96',2.45);sun.position.copy(sunDirection).multiplyScalar(35);scene.add(sun);
  const camera=new T.PerspectiveCamera(46,1,.1,175);
  let seed=778;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const buildings=[],concrete=[],metal=[],light=[],glass=[];
  const block=(list,x,y,z,w,h,d,a=0)=>list.push({p:[x,y,z],s:[w,h,d],r:[0,0,a]});
  const facade=facadeMaterial(maps);
  const box=new T.BoxGeometry(),ducts=[],reservoirs=[],collars=[],vents=[];
  for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<16;i++){
    const z=2.2-i*4.0-row*1.8+rand()*.5,x=side*(6.7+row*4.0+rand()*1.2);
    const w=2.45+rand()*1.55,d=2.6+rand()*1.1;
    const h=6.8+rand()*7.4+row*2+(i>4?rand()*4:0),base=-4.4,top=base+h;
    block(buildings,x,base+h*.5,z,w,h,d);
    block(buildings,x-.13,top+.48,z,w*.75,.96,d*.78);
    block(concrete,x,top,z,w+.08,.15,d+.09);
    block(metal,x,top+1.13,z-.2,w*.36,.34,d*.44);
    if(i%3!==1){block(metal,x+.4,top+1.84,z,.034,1.78,.034);block(light,x+.4,top+2.76,z,.06,.045,.06);}
    for(let j=1;j<Math.floor(h/2.2);j++)block(concrete,x,base+j*2.2,z,w+.10,.09,d+.11);
    if(row<2&&i%3!==2){
      const ax=x+w*.16,az=z+.23,cy=top+1.17;
      block(reservoirs,ax,cy,az,.52,.86,.52);
      for(const off of [-.37,0,.37])block(collars,ax,cy+off,az,.54,.031,.54);
      block(ducts,x+w*.42,base+h*.50,z+d*.50+.07,.072,h+.27,.072);
      block(ducts,x+w*.37,base+h*.49,z+d*.50+.07,.040,h*.97,.040);
    }
    if(row===0){
      const bx=x-w*.13,bz=z+d*.50+.054;
      for(let floor=1;floor*1.75<h-.25;floor++){
        const by=base+floor*1.75;
        block(metal,bx,by,bz,.43,.245,.16);
        for(let k=0;k<4;k++)block(vents,bx,by-.076+k*.047,bz+.085,.32,.017,.019);
      }
      for(let j=0;j<3;j++)block(metal,x-w*.31+j*w*.31,base+h*.48,z+d/2+.017,.05,h*.91,.052);
      for(let j=0;j<5;j++)block(concrete,x-side*w*.53,base+1.2+j*1.15,z-.36,.28,.39,.62);
      if(i%3===0)block(light,x+w*.32,top-2.15,z+d*.5+.05,.043,3.9,.064);
    }
  }
  // The avenue turns behind these towers. Recessed upper floors catch the dawn
  // while service roofs and lower floors sink into the valley behind the station.
  for(let tier=0;tier<3;tier++)for(let lot=0;lot<13;lot++){
    const x=(lot-6)*5.65+(tier%2)*2.53+rand()*1.2,z=-72-tier*15+rand()*3.5;
    const height=7+rand()*12+tier*2.75;
    const w=2.8+rand()*2.3,d=3.1+rand()*2.6,top=height-4.4;
    block(buildings,x,height*.5-4.4,z,w,height,d);
    const upper=1.9+rand()*2.4;
    block(buildings,x+.18,top+upper*.5,z,w*.72,upper,d*.8);
    block(metal,x+.18,top+upper+.10,z,w*.75,.20,d*.84);
    if(lot%3===tier)block(metal,x+.45,top+upper+1.65,z,.087,3.3,.087);
  }
  // Catwalk railings and diagonal steel braces bridge the street at several depths.
  for(const [z,y] of [[-7,1.15],[-20,4.35],[-42,6.3]]){
    block(metal,0,y,z,15,.25,1.14);
    for(const dz of [-.48,.48]){
      block(metal,0,y+.53,z+dz,15,.044,.054);
      block(light,0,y-.12,z+dz,14.7,.03,.036);
      for(let j=-7;j<=7;j++){block(metal,j,y+.29,z+dz,.038,.51,.044);block(metal,j+.47,y+.27,z+dz,.034,1.02,.04,-1.11);}
    }
  }
  // Access pipes follow the right-hand facade; wires sag between ceramic insulators.
  const cableMat=new T.MeshBasicMaterial({color:'#484942'});
  for(let i=0;i<9;i++){
    const z=-2-i*3.25,y=6.6+(i%3)*.38;
    const curve=new T.CatmullRomCurve3([new T.Vector3(-6.3,y+.76,z),new T.Vector3(-1.7,y-.28,z+.7),new T.Vector3(2.7,y-.41,z+.55),new T.Vector3(6.8,y+.1,z-.22)]);
    scene.add(new T.Mesh(new T.TubeGeometry(curve,24,i%3===0?.032:.013,4,false),cableMat));
  }
  // Vertical sign blades face the street camera, attached to outriggers.
  const labels=['音響研究','都市電波','地下鉄','光学工業','電気商会'];
  function sign(x,y,z,w,h,word,wide=false){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),panelTexture(word,wide));m.position.set(x,y,z+.081);scene.add(m);
    block(metal,x,y,z,w+.082,h+.09,.14);
    for(const yy of [-.31,.31])block(metal,x+Math.sign(x)*w*.77,y+h*yy,z-.05,w*.86,.09,.10);
  }
  sign(5.78,4.25,-1.2,.84,4.8,labels[0]);sign(-5.73,3.6,-3,.64,3.55,labels[1]);
  sign(4.96,2.49,-9,.58,3.35,'録音室');sign(-5.12,3.0,-11.2,.68,3.8,'新宿線');
  sign(5.97,5.0,-10,.78,4.5,labels[3]);sign(-5.9,5.6,-16,.74,4.4,labels[4]);
  sign(5.62,3.55,-23.7,.72,3.7,labels[2]);sign(-2.98,4.83,-20,4.24,.61,'上野  /  UENO',true);
  // A tapered broadcast mast on the far skyline.
  const towerX=1.75,z=-39;block(buildings,towerX,5.1,z,2.45,17.8,2.5);
  for(let i=0;i<6;i++)block(metal,towerX,14.25+i*.55,z,2.5-i*.35,.56,2.7-i*.39);
  block(metal,towerX,19.54,z,.08,4.22,.08);block(light,towerX,21.68,z,.12,.12,.12);
  for(let i=0;i<2;i++){block(light,-2.2+i*4.4,-3.48,-23,.036,.028,75);}
  const basic=color=>new T.MeshStandardMaterial({color,metalness:.19,roughness:.49});
  markings(scene,buildings,box,facade);markings(scene,concrete,box,new T.MeshStandardMaterial({map:maps.concrete,normalMap:maps.relief,normalScale:new T.Vector2(.55,.55),color:'#aaa99d',roughness:.83}));markings(scene,metal,box,new T.MeshStandardMaterial({map:maps.iron,bumpMap:maps.iron,bumpScale:.014,color:'#a7aaa2',roughness:.43,metalness:.46}));markings(scene,light,box,new T.MeshBasicMaterial({color:'#e6ab76'}));
  const tube=new T.CylinderGeometry(.5,.5,1,12);
  markings(scene,reservoirs,tube,basic('#656865'));markings(scene,collars,tube,basic('#8b8d83'));
  markings(scene,ducts,tube,basic('#938d7b'));markings(scene,vents,box,basic('#a3a195'));
  const train=new T.Group();scene.add(train);
  for(let j=0;j<3;j++){
    const carriage=new T.Mesh(box,basic('#c4bbaa'));carriage.scale.set(1.65,.39,.50);carriage.position.set(j*1.78,0,0);train.add(carriage);
    for(let k=0;k<5;k++)block(glass,j*1.78-.58+k*.29,.045,.258,.21,.14,.02);
  }
  markings(train,glass,box,basic('#434a48'));
  addDistrictDetails(scene,maps);
  camera.layers.enable(1);
  const sky=addDistrictSky(scene,sunDirection,maps.clouds);
  return {scene,camera,train,facade,maps,sky};
}

export function mountCity(canvas){
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});}catch{return;}
  let streetReady=false,reflectionReady=false;
  const {scene,camera,train,facade,maps,sky}=buildDistrict(()=>{
    streetReady=true;road.refresh();wake();
  });
  addReceiverDish(scene);
  const runTraffic=addTraffic(scene);runTraffic(0);
  const runLine=addAerialLine(scene,maps);
  runLine(0);
  train.position.set(-3,1.51,-7.03);
  const beacon=addRoofBeacon(scene);
  const lighting=lightDistrict(renderer,scene,camera,facade,beacon);
  const road=rainStreet(scene,camera,renderer,maps);
  // Bake this actual intersection once. Windows return sharp reflections of adjacent
  // facades while the rough pipes and housings use Three's prefiltered environment.
  const probe=new T.WebGLCubeRenderTarget(128,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
  const reflectionCamera=new T.CubeCamera(.2,175,probe);
  reflectionCamera.position.set(1.0,3.8,-4.2);reflectionCamera.layers.enable(1);
  const dust=airborne(scene,lighting.sun);
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  let visible=true,pending=false,last=-Infinity,time=0,targetX=0,targetY=0,x=0,y=0,oldW=0,oldH=0,departure=0;
  function wake(){if(!pending&&visible&&!document.hidden){pending=true;requestAnimationFrame(draw);}}
  function draw(now){
    pending=false;if(!visible||document.hidden||!streetReady)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const active=!motion.matches;
    if(active&&now-last<32){wake();return;}
    const dt=Number.isFinite(last)?Math.min(.1,(now-last)/1000):0;last=now;
    if(w!==oldW||h!==oldH){resizeScene(renderer,w,h);lighting.resize(canvas.width,canvas.height);road.refresh();dust.pixelScale.value=renderer.getPixelRatio();camera.aspect=w/h;camera.updateProjectionMatrix();oldW=w;oldH=h;}
    if(active){time+=dt;x=T.MathUtils.damp(x,targetX,3,dt);y=T.MathUtils.damp(y,targetY,3,dt);}else{x=0;y=0;}
    const travel=active?departure:0;
    const narrow=w/h<.82;
    camera.position.set((narrow?1.05:.30)+x*.76+travel*.46,3.32-y*.27+travel*.36,(narrow?19:13.0)-travel*1.54);
    camera.lookAt((narrow?1.25:-.58)+x*.18,3.54-y*.06+travel*.15,-27);
    if(!reflectionReady){
      facade.uniforms.districtReflection.value=null;facade.uniforms.reflectionWeight.value=0;
      scene.environment=null;reflectionCamera.update(renderer,scene);
      facade.uniforms.districtReflection.value=probe.texture;facade.uniforms.reflectionWeight.value=1;
      scene.environment=probe.texture;scene.environmentIntensity=.57;reflectionReady=true;
    }
    const tick=active?time:0;
    sky.value=tick;
    runLine(tick);runTraffic(tick);
    train.position.x=-15+((tick*.70+12)%30);
    road.render(tick);
    dust.time.value=tick;lighting.render(tick);if(canvas.dataset.rendered!=='true')canvas.dataset.rendered='true';
    if(active)wake();
  }
  canvas.parentElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=canvas.getBoundingClientRect();targetX=(e.clientX-b.left)/b.width*2-1;targetY=(e.clientY-b.top)/b.height*2-1;wake();});
  canvas.parentElement.addEventListener('pointerleave',()=>{targetX=targetY=0;wake();});
  function updateDeparture(){
    if(!visible)return;
    const rect=canvas.getBoundingClientRect();
    departure=rect.height?T.MathUtils.clamp(-rect.top/rect.height,0,1):0;wake();
  }
  window.addEventListener('scroll',updateDeparture,{passive:true});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=-Infinity;updateDeparture();}).observe(canvas);
  new ResizeObserver(updateDeparture).observe(canvas);motion.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.dataset.rendered='false';visible=false;});
  canvas.addEventListener('webglcontextrestored',()=>{visible=true;reflectionReady=false;lighting.refreshShadows();road.refresh();wake();});wake();
}
