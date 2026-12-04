import {portraitStudy,drawImpact} from './particles.js';
import {fragment} from './ripple.js';
import * as T from 'three';
const stage=document.querySelector('figure'), button=document.querySelector('button');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=stage.querySelector('canvas'), loader=new T.TextureLoader();
async function mount(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true});
 const scene=new T.Scene(), camera=new T.Camera();
 const params={time:0,portraitPixels:new T.Vector2()};
 const sources={paint:'silver-rain.png',elevation:'silver-rain-depth.webp',};
 await Promise.all(Object.entries(sources).map(async ([id,url])=>{
   params[id]=await loader.loadAsync('./assets/'+url);
 }));
 const target=new T.Vector2(.5,.5);
 let over=false,visible=true,pending=false,last=0,clock=0;
 const study=portraitStudy(params.paint.image,params.elevation.image);
 const sparks=stage.querySelector('.sparks'),ctx=sparks.getContext('2d');
 let hit=null,down;
 Object.assign(params,{probeUvCenter:target,probeStrength:0,hoverVisibility:1,impactWave:new T.Vector3(0,0,-1)});
 const u=Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]));
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:fragment,transparent:true,depthWrite:false,uniforms:u
 }));
 quad.frustumCulled=false;
 scene.add(quad);
 function impact(x,y){
   if(motion.matches||!study.solid(x,y))return;
   hit={x,y,start:performance.now()};
   wake();
 }
 stage.addEventListener('pointerdown',e=>{down=e.isPrimary&&e.button===0?e:null;});
 stage.addEventListener('pointercancel',()=>{down=null;});
 stage.addEventListener('pointerup',e=>{
   if(down&&down.pointerId===e.pointerId&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<9)impact(...point(e));
   down=null;
 });
 button.onclick=()=>impact(.51,.42);
 function point(event){
   const box=stage.getBoundingClientRect();
   return [(event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height];
 }
 stage.addEventListener('pointermove',event=>{
   if(event.pointerType==='touch')return;
   const [x,y]=point(event);
   over=study.solid(x,y);
   target.set(x,1-y);
   wake();
 });
 stage.addEventListener('pointerleave',()=>{over=false;wake();});
 function wake(){
   if(!pending&&visible&&!document.hidden){pending=true;requestAnimationFrame(draw);}
 }
 function draw(now){
   pending=false;
   if(!visible||document.hidden)return;
   const dt=Math.min(.05,(now-last)/1000), k=1-Math.exp(-dt*10);
   last=now;
   const moving=!motion.matches;
   if(moving)clock+=dt;
   u.probeStrength.value=moving?T.MathUtils.lerp(u.probeStrength.value,over?1:0,k):0;
   if(hit){
     ctx.clearRect(0,0,sparks.width,sparks.height);
     const t=Math.max(0,(now-hit.start)/860);
     if(!moving||t>=1){hit=null;params.impactWave.z=-1;u.hoverVisibility.value=1;}
     else{
       params.impactWave.set(hit.x,1-hit.y,t);
       u.hoverVisibility.value=T.MathUtils.smoothstep(t,.55,1);
       drawImpact(ctx,study,hit,t,sparks.width,sparks.height);
     }
   }
   u.time.value=clock;
   renderer.render(scene,camera);
   stage.classList.add('ready');
   if(moving)wake();
 }
 new ResizeObserver(()=>{
   const size=stage.clientWidth, scale=Math.min(2,devicePixelRatio,2048/size);
   renderer.setDrawingBufferSize(size,size,scale);
   params.portraitPixels.set(canvas.width,canvas.height);
   sparks.width=canvas.width;sparks.height=canvas.height;
   wake();
 }).observe(stage);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake();}).observe(stage);
 function controls(){
   button.disabled=motion.matches;
   button.textContent=motion.matches?'Reduced motion':'Send a ripple';
   wake();
 }
 motion.addEventListener('change',controls);
 document.addEventListener('visibilitychange',wake);
 canvas.addEventListener('webglcontextlost',()=>{stage.classList.remove('ready');visible=false;});
 canvas.addEventListener('webglcontextrestored',()=>{visible=true;wake();});
 controls();
}
mount().catch(error=>{button.disabled=true;console.warn(error);});
