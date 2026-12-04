import {surfaceGrid} from './surface-grid.js';
export const fragment=`
uniform sampler2D paint,elevation;
uniform vec2 probeUvCenter,portraitPixels;
uniform float probeStrength,hoverVisibility,time;
uniform vec3 impactWave;
varying vec2 vUv;
${surfaceGrid}
vec2 surveyWarp(vec2 uv,float depth){
  float dome=smoothstep(.19,.43,uv.y)*(.76-depth);
  return vec2(.041*depth+.014*sin(uv.y*10.),-.053*depth)
         +(uv-vec2(.51,.54))*vec2(.32,.28)*dome;
}
vec2 transmit(vec2 slope,float thickness){
  vec3 ray=refract(vec3(0.,0.,-1.),normalize(vec3(slope,1.)),1./1.46);
  return thickness*ray.xy/max(.2,-ray.z);
}
vec2 liquidDisplacement(vec2 uv){
  if(impactWave.z>=0.){
    float t=impactWave.z;
    vec2 delta=uv-impactWave.xy;
    float dist=length(delta),radius=.54*(1.-pow(1.-t,1.72));
    float width=.058+.027*t,d=dist-radius;
    float envelope=exp(-d*d/(width*width*.45))*smoothstep(0.,.07,t)*(1.-smoothstep(.58,1.,t));
    // Successive slopes magnify then compress the image across the moving wavefront.
    return transmit(delta/max(dist,.001)*(1.12*sin(d*106.)*envelope),.049);
  }
  return vec2(0.);
}
vec3 surfaceMesh(vec3 color,vec2 coord,vec2 uv,vec4 base,float depth,sampler2D photograph){
  vec2 sheet=uv+surveyWarp(uv,depth);
  vec2 cell=vec2(sheet.x*42.+sheet.y*21.,sheet.y*36.4);
  float edge,node,grain;
  gridDistances(cell,edge,node,grain);
  // Concentrate the lattice along the receding temples, crown and collar.
  // Let the photographic features stay visible on the forward facial plane.
  float fringe=smoothstep(.45,1.,length((uv-vec2(.51,.525))*vec2(3.95,3.24)));
  float relief=smoothstep(.20,.74,1.-depth);
  float glint=.5+.5*sin(uv.x*16.+uv.y*11.+depth*7.-time*.92);
  float density=(.095+.30*fringe+.20*relief)*(.67+.33*glint)*smoothstep(.15,.88,base.a);
  float pitch=clamp(portraitPixels.y/685.,.77,1.36);
  float line=1.-smoothstep(.13,1.08,edge);
  float dotMark=1.-smoothstep(.74,2.67,node/pitch);
  float bead=1.-smoothstep(.44,1.79,grain/pitch);
  vec3 tint=mix(vec3(.43,.84,.91),vec3(1.,.75,.45),smoothstep(.48,.83,uv.x+.11*glint));
  color=mix(color,tint,density*(line*.34+bead*.73+dotMark*.53));
  if(probeStrength<.002)return color;
  vec2 offset=(coord-probeUvCenter)*portraitPixels;
  float radius=clamp(portraitPixels.y*.15,58.,135.);
  float reach=(1.-smoothstep(radius*.25,radius,length(offset)))*probeStrength*hoverVisibility;
  if(reach<.003)return color;
  float hit=smoothstep(.15,.72,texture2D(photograph,probeUvCenter).a);
  float strength=reach*hit*smoothstep(.08,.85,base.a);
  vec2 shift=vec2(2.1,.55)*strength/portraitPixels;
  vec4 red=texture2D(photograph,uv+shift),blue=texture2D(photograph,uv-shift);
  color.rb+=vec2((red.r-base.r)*red.a,(blue.b-base.b)*blue.a)*.88;
  float wire=1.-smoothstep(.30,1.45,edge);
  color=mix(color,overlayInk(color,vec3(.58,.80,.83)),wire*strength*.80);
  return mix(color,overlayInk(color,vec3(1.,.79,.53)),(1.-smoothstep(1.,2.65,node))*strength*.94);
}

void main(){
 vec2 uv=vUv+liquidDisplacement(vUv);
 vec4 base=texture2D(paint,uv);
 float height=textureLod(elevation,uv,2.4).r;
 gl_FragColor=vec4(surfaceMesh(base.rgb,vUv,uv,base,height,paint),base.a);
}`;
