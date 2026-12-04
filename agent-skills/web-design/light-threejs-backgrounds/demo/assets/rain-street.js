import * as T from 'three';

// One planar reflection is shared by the wet patches between the raised paint and drains.
export function rainStreet(scene,camera,renderer,maps){
 const height=-3.56,mirror=new T.PerspectiveCamera(),at=new T.Vector3(),look=new T.Vector3(),previous=new T.Vector3(Infinity,0,0);
 const target=new T.WebGLRenderTarget(512,288,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const u={reflection:{value:target.texture},surface:{value:maps.street},reflectionCamera:{value:new T.Matrix4()},texel:{value:new T.Vector2(1/512,1/288)}};
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 p;
 void main(){vec4 v=modelMatrix*vec4(position,1.);p=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}`,
 fragmentShader:`varying vec3 p;uniform sampler2D reflection,surface;uniform mat4 reflectionCamera;uniform vec2 texel;
 void main(){vec2 uv=p.xz*vec2(.29,.24);vec3 tar=texture2D(surface,uv).rgb;
 float pooledWater=texture2D(surface,uv*.24+vec2(.33,.71)).g;
 float wet=smoothstep(.075,.22,pooledWater+.021*sin(p.z*1.6+p.x));
 vec3 eye=normalize(cameraPosition-p);float fres=pow(1.-clamp(eye.y,0.,1.),2.);
 vec4 proj=reflectionCamera*vec4(p,1.);vec2 st=proj.xy/proj.w*.5+.5;
 st+=vec2((tar.r-.16)*.008,sin(p.z*27.+p.x*6.)*.0007)*(1.-.60*wet);
 vec3 reflected=texture2D(reflection,st).rgb*.46;
 reflected+=texture2D(reflection,st+texel*vec2(1.2,.6)).rgb*.27+texture2D(reflection,st-texel*vec2(1.2,.6)).rgb*.27;
 float markings=(1.-smoothstep(.024,.042,abs(abs(p.x)-3.58)))*.65;
 float crosswalk=step(-5.,p.z)*step(p.z,-3.65)*(1.-smoothstep(.37,.42,abs(fract(p.x*.79)-.5)))*step(abs(p.x),3.46);
 float dash=(1.-smoothstep(.04,.065,abs(p.x+.16)))*smoothstep(.58,.65,fract(p.z*.24));
 vec3 base=mix(tar*.59+vec3(.026,.033,.036),vec3(.58,.58,.48)*(1.-tar*.82),max(max(crosswalk*.84,dash*.69),markings));
 vec3 col=mix(base,reflected,clamp(fres*(.28+.63*wet),0.,.83));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(new T.PlaneGeometry(18,92),mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(0,height,-23);scene.add(mesh);
 let dirty=true,lastReflection=-Infinity;
 return {refresh(){dirty=true;},render(time){
   if(!dirty&&previous.distanceToSquared(camera.position)<.012&&Math.abs(time-lastReflection)<.24)return;
   lastReflection=time;
   previous.copy(camera.position);dirty=false;camera.updateMatrixWorld(true);
   mirror.copy(camera);mirror.position.y=2*height-camera.position.y;
   camera.getWorldDirection(look);look.y*=-1;mirror.up.set(0,-1,0);at.copy(mirror.position).add(look);mirror.lookAt(at);mirror.updateMatrixWorld();
   u.reflectionCamera.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   mesh.visible=false;renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null);mesh.visible=true;
 }};
}
