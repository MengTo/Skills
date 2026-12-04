import * as T from 'three';

export const sunDirection=new T.Vector3(.43,.65,-.72).normalize();
const fullscreen='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Fade the last metres of the shadow camera to open sky. Its rectangular bounds
// must never read as a light source or as a diagonal cut in the atmosphere.
const sunlight=`
uniform sampler2D solarDepth;uniform mat4 solar;uniform vec3 sun;
float visibility(vec3 p){
 vec4 s=solar*vec4(p,1.);vec3 q=s.xyz/s.w*.5+.5;
 vec3 edge=min(q,1.-q);
 float coverage=smoothstep(.006,.12,min(edge.x,min(edge.y,edge.z)));
 vec2 penumbra=vec2(.0028,.0017);
 float depth=q.z-.0017;
 float a=smoothstep(depth-.0018,depth+.0018,texture2D(solarDepth,q.xy+penumbra).r);
 float b=smoothstep(depth-.0018,depth+.0018,texture2D(solarDepth,q.xy-penumbra).r);
 float c=smoothstep(depth-.0018,depth+.0018,texture2D(solarDepth,q.xy+penumbra.yx*vec2(-1.,1.)).r);
 float d=smoothstep(depth-.0018,depth+.0018,texture2D(solarDepth,q.xy+penumbra.yx*vec2(1.,-1.)).r);
 return mix(1.,(a+b+c+d)*.25,coverage);
}`;
export {sunlight};
const beaconField=`
uniform sampler2D lampDepth;uniform mat4 lamp;uniform vec3 lampPosition;
float beaconAt(vec3 p){
 vec4 clip=lamp*vec4(p,1.);
 if(clip.w<.18||clip.w>28.)return 0.;
 vec3 q=clip.xyz/clip.w*.5+.5;
 float radius=length((q.xy-.5)*vec2(2.,2.18));
 if(radius>=.99)return 0.;
 float z=q.z-.0011;
 vec2 k=vec2(.009,.006);
 float open=.25*(smoothstep(z-.001,z+.001,texture2D(lampDepth,q.xy+k).r)
                +smoothstep(z-.001,z+.001,texture2D(lampDepth,q.xy-k).r)
                +smoothstep(z-.001,z+.001,texture2D(lampDepth,q.xy+k.yx*vec2(1.,-1.)).r)
                +smoothstep(z-.001,z+.001,texture2D(lampDepth,q.xy-k.yx*vec2(1.,-1.)).r));
 float distanceToLamp=length(p-lampPosition);
 return open*exp(-radius*radius*2.1)*(1.-smoothstep(.62,.99,radius))/(1.+.019*distanceToLamp*distanceToLamp);
}`;
export {beaconField};
const volumeFragment=`
uniform sampler2D depthMap,noiseMap;
uniform mat4 unproject,cameraWorld;uniform vec3 eye;uniform float time;
varying vec2 vUv;
${sunlight}
${beaconField}
// Adjacent atlas slices share the same lattice. Trilinear interpolation keeps
// the steam continuous around corners and along a moving camera ray.
float noise(vec3 p){
 vec3 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 uv=(cell.xz+f.xz+.5+cell.y*vec2(29.,17.))/128.;
 return mix(texture2D(noiseMap,uv).r,texture2D(noiseMap,uv+vec2(29.,17.)/128.).r,f.y);
}
void main(){
 float d=texture2D(depthMap,vUv).x;
 vec4 local=unproject*vec4(vUv*2.-1.,d*2.-1.,1.);
 vec3 pos=(cameraWorld*vec4(local.xyz/local.w,1.)).xyz;
 vec3 dir=normalize(pos-eye);float reach=min(length(pos-eye),72.);
 float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float trans=1.,light=0.;float stepLength=reach/44.;
 float phase=.68+2.1*pow(max(0.,dot(dir,sun)),5.);
 for(int i=0;i<44;i++){
   float distanceAlong=(float(i)+.17+.65*jitter)*stepLength;
   vec3 p=eye+dir*distanceAlong;
   float n=noise(p*.31+vec3(-time*.092,time*.037,time*.023));
   float whorl=noise(p*.94+vec3(time*.063,-time*.028,0.));
   float ground=exp(-.11*max(p.y+2.,0.));
   float depthVeil=smoothstep(2.,19.,distanceAlong);
   float alleyFog=exp(-.035*p.x*p.x)*smoothstep(-32.,-6.,p.z);
   float density=(.0007+.0025*ground+.009*alleyFog)*(.19+1.36*n)*(.11+.89*depthVeil);
   vec2 drift=vec2(sin(p.y*.58+time*.20)*.42,cos(p.y*.34+time*.26)*.41);
   vec2 plume=p.xz-vec2(4.,-5.)-drift;
   density+=.082*exp(-.42*dot(plume,plume)-.16*abs(p.y-.3))*smoothstep(.22,.80,.62*n+.38*whorl);
   // Trace sunlight back to the two modeled sunshades. Aerosols in their lee
   // catch the sun in the gaps between blades. The depth map shadows each sample.
   float drop=7.70-p.y;
   vec2 canopy=p.xz+sun.xz*(drop/sun.y);
   vec2 first=(canopy-vec2(5.65,-3.4))/vec2(1.85,2.10);
   vec2 second=(canopy-vec2(5.60,-12.6))/vec2(1.95,2.35);
   float underShade=(exp(-dot(first,first))+exp(-dot(second,second)))
        *smoothstep(-.3,1.1,drop)*(1.-smoothstep(7.5,14.,drop));
   // A second, wider pool catches light between the upper floors over the crossing.
   // Its shadow boundary comes from the actual buildings, railings and suspended deck.
   vec2 crossing= (p.xz-vec2(-2.3,-15.0)) / vec2(3.3,6.8);
   float crossingMist=exp(-dot(crossing,crossing)-.058*(p.y-2.)*(p.y-2.));
   density+=.037*crossingMist*smoothstep(.11,.77,.72*n+.28*whorl);
   density+=.091*underShade*(.28+.72*smoothstep(.18,.78,.73*n+.27*whorl));
   density*=1.-smoothstep(57.,76.,distanceAlong);
   // A building, transit deck or louver between this air sample and the sun
   // interrupts scattering. No billboard or screen-space shaft is drawn.
   float direct=visibility(p)*phase*(2.15+2.5*underShade);
   // Twin inspection lamps beneath the receiver cabins scatter through the same depth-limited air.
   vec3 lampAxis=normalize(vec3(-.49,-.81,.29));
   for(int k=0;k<2;k++){
     vec3 offset=p-vec3(5.20+.46*float(k),6.012,1.02);
     float along=dot(offset,lampAxis),radial=length(offset-lampAxis*along);
     float aperture=max(.09,.10+along*.11);
     direct+=8.5*exp(-1.24*radial*radial/(aperture*aperture))*smoothstep(-.13,.18,along)*(1.-smoothstep(3.3,7.,along));
   }
   float stepTrans=exp(-density*stepLength);
   light+=trans*(1.-stepTrans)*direct*(.61+.53*n+.19*whorl);
   trans*=stepTrans;
 }
 // March the lamp only over its finite light volume. Small apertures stay smooth
 // even when the sun pass integrates all the way to a distant patch of sky.
 vec3 rayStart=eye-lampPosition;
 float nearest=-dot(rayStart,dir);
 float offsetSq=dot(rayStart,rayStart)-nearest*nearest;
 float chord=sqrt(max(0.,18.*18.-offsetSq));
 float start=max(0.,nearest-chord),end=min(reach,nearest+chord);
 float localLight=0.;
 if(end>start){
   float stride=(end-start)/40.;
   for(int j=0;j<40;j++){
     float distanceAlong=start+(float(j)+.5)*stride;
     vec3 p=eye+dir*distanceAlong;
     float irradiance=beaconAt(p);
     if(irradiance>.001){
       float curl=noise(p*.72+vec3(-time*.19,time*.075,0.));
       float mist=exp(-.085*dot(p.xz-vec2(3.1,1.35),p.xz-vec2(3.1,1.35)));
       float dust=.018+.044*curl*curl+mist*(.012+.032*curl);
       localLight+=irradiance*dust*stride*17.5*exp(-.012*distanceAlong)*(1.-smoothstep(12.,18.,length(p-lampPosition)));
     }
   }
 }
 gl_FragColor=vec4(light,trans,reach/72.,localLight);
}`;
const compositeFragment=`
uniform sampler2D street,depthMap,air;uniform vec2 airTexel;uniform mat4 inverseLens;uniform float nearClip,farClip;
varying vec2 vUv;
float viewDepth(float z){return nearClip*farClip/(farClip-(farClip-nearClip)*z);}
void main(){
 vec3 base=texture2D(street,vUv).rgb;
 // Depth weighting prevents a bright shaft from leaking across a nearby parapet.
 vec4 ray=inverseLens*vec4(vUv*2.-1.,1.,1.);
 float reach=min(viewDepth(texture2D(depthMap,vUv).r)*length(ray.xyz/ray.z),72.)/72.;
 vec3 airSample=vec3(0.);float sum=0.;
 for(int i=0;i<4;i++){
   vec2 offset=vec2(float(i-2*(i/2))-.5,float(i/2)-.5);
   vec4 v=texture2D(air,vUv+offset*airTexel*.74);
   float weight=1./(.025+abs(v.b-reach));airSample+=v.rga*weight;sum+=weight;
 }
 airSample/=sum;
 // Cool reflected skylight in the pavement and masonry balances the low copper sun.
 float shadowTone=1.-smoothstep(.08,.62,dot(base,vec3(.2126,.7152,.0722)));
 base*=mix(vec3(1.),vec3(.83,.97,1.12),shadowTone*.82);
 vec3 color=base*airSample.y+vec3(.105,.16,.218)*(1.-airSample.y)+vec3(1.48,1.04,.62)*airSample.x+vec3(1.31,.95,.60)*airSample.z;
 color=max(vec3(0.),color);
 gl_FragColor=vec4(1.-exp(-1.15*color),1.);
 #include <colorspace_fragment>
}`;

function pass(fragment,uniforms){
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:fullscreen,fragmentShader:fragment,uniforms,depthTest:false,depthWrite:false}));mesh.frustumCulled=false;
 const scene=new T.Scene();scene.add(mesh);return scene;
}
function noiseMap(){
 const size=128,data=new Uint8Array(size*size);let seed=48721;
 for(let i=0;i<data.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;data[i]=seed>>>24;}
 const t=new T.DataTexture(data,size,size,T.RedFormat);t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t;
}
export function lightDistrict(renderer,scene,camera,facade,beacon){
 const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
 const surface=new T.WebGLRenderTarget(1,1,{type});surface.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const air=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
 const shadow=new T.WebGLRenderTarget(1536,1536,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});shadow.depthTexture=new T.DepthTexture(1536,1536,T.UnsignedIntType);
 const lightCamera=new T.OrthographicCamera(-27,27,26,-26,.3,110);
 const focus=new T.Vector3(0,1,-13);lightCamera.position.copy(focus).addScaledVector(sunDirection,49);lightCamera.lookAt(focus);lightCamera.updateMatrixWorld(true);
 const solar=new T.Matrix4().multiplyMatrices(lightCamera.projectionMatrix,lightCamera.matrixWorldInverse);
 const depthMat=new T.MeshDepthMaterial({side:T.DoubleSide});
 const lampMap=new T.WebGLRenderTarget(512,512,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 lampMap.depthTexture=new T.DepthTexture(512,512,T.UnsignedIntType);
 const lamp=new T.Matrix4();
 let lastLamp=-Infinity,lastSolar=-Infinity;
 function shadowPass(target,view){
   const oldBackground=scene.background;scene.background=null;scene.overrideMaterial=depthMat;
   renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,view);renderer.setRenderTarget(null);
   scene.overrideMaterial=null;scene.background=oldBackground;
 }
 function refreshShadows(){shadowPass(shadow,lightCamera);lastLamp=-Infinity;}
 function updateBeacon(time){
   if(Math.abs(time-lastLamp)<.12)return;
   beacon.pose(time);
   lamp.multiplyMatrices(beacon.camera.projectionMatrix,beacon.camera.matrixWorldInverse);
   shadowPass(lampMap,beacon.camera);lastLamp=time;
 }
 refreshShadows();updateBeacon(0);
 facade.uniforms.solar.value=solar;facade.uniforms.solarDepth.value=shadow.depthTexture;
 const u={depthMap:{value:surface.depthTexture},solarDepth:{value:shadow.depthTexture},noiseMap:{value:noiseMap()},unproject:{value:camera.projectionMatrixInverse},cameraWorld:{value:camera.matrixWorld},eye:{value:camera.position},solar:{value:solar},sun:{value:sunDirection},time:{value:0}};
 const beam={lamp:{value:lamp},lampDepth:{value:lampMap.depthTexture},lampPosition:{value:beacon.camera.position}};
 Object.assign(u,beam);
 const c={street:{value:surface.texture},air:{value:air.texture},depthMap:{value:surface.depthTexture},airTexel:{value:new T.Vector2()},inverseLens:{value:camera.projectionMatrixInverse},nearClip:{value:camera.near},farClip:{value:camera.far}};
 const fogScene=pass(volumeFragment,u),compose=pass(compositeFragment,c),screen=new T.Camera();
 return {sun:{solar:u.solar,solarDepth:u.solarDepth,sun:u.sun,...beam},resize(w,h){surface.setSize(w,h);const fogScale=Math.min(.30,Math.sqrt(350000/(w*h)));const fw=Math.max(2,Math.round(w*fogScale)),fh=Math.max(2,Math.round(h*fogScale));air.setSize(fw,fh);c.airTexel.value.set(1/fw,1/fh);},
 refreshShadows,render(time){
 if(Math.abs(time-lastSolar)>1.2){shadowPass(shadow,lightCamera);lastSolar=time;}
 updateBeacon(time);u.time.value=time;renderer.setRenderTarget(surface);renderer.render(scene,camera);renderer.setRenderTarget(air);renderer.render(fogScene,screen);renderer.setRenderTarget(null);renderer.render(compose,screen);}};
}
