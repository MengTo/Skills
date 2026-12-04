import * as T from 'three';

// The sky shares the district's sun direction and fills the mirrored street camera too.
export function addDistrictSky(scene,direction,clouds){
 const time={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(142,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{time,clouds:{value:clouds},sun:{value:direction}},
  vertexShader:`varying vec3 world;void main(){
   world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
  fragmentShader:`varying vec3 world;uniform vec3 sun;uniform float time;uniform sampler2D clouds;
   float hash(vec2 p){return fract(sin(dot(p,vec2(17.31,71.49)))*4375.42);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   void main(){vec3 dir=normalize(world-cameraPosition);
    float h=max(dir.y,0.);vec2 p=dir.xz/(.19+h)*2.2+vec2(time*.012,time*.003);
    float vapor=.55*noise(p)+.30*noise(p*2.1)+.15*noise(p*4.3);
    vec3 sky=mix(vec3(.69,.76,.77),vec3(.28,.41,.54),smoothstep(-.06,1.,h));
    sky=mix(sky,vec3(.82,.82,.73),smoothstep(.29,.75,vapor)*.82);
    // Broad cloud banks give the canopy a cooler underside facing the street.
    vec2 skyUV=vec2(.49+.75*atan(dir.x,-dir.z)+.0018*sin(time*.042),
                    clamp((dir.y+.065)/.55,.02,.98));
    vec3 bank=texture2D(clouds,clamp(skyUV,.01,.99)).rgb;
    float bankEdge=smoothstep(.01,.18,skyUV.x)*(1.-smoothstep(.82,.99,skyUV.x));
    float coverage=bankEdge*smoothstep(-.04,.12,dir.y)*(.35+.30*vapor);
    sky=mix(sky,bank*vec3(.87,.93,1.02),coverage);
    float toSun=max(0.,dot(dir,sun));
    sky+=vec3(1.,.71,.41)*(.65*pow(toSun,13.)+2.1*pow(toSun,190.));
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`
 }));
 sky.layers.set(1);sky.name='Dawn sky';sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
 return time;
}
