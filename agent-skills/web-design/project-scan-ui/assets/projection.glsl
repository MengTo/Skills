uniform vec4 pickerRect;
uniform float pickerReveal;
  vec4 revealedPicker(){
    return vec4(pickerRect.xy+vec2(0.,(1.-pickerReveal)*pickerRect.w),
      pickerRect.z,pickerRect.w*pickerReveal);
  }
  float panelRadius(vec2 halfSize){
    return min(22.,min(halfSize.x,halfSize.y)*.84);
  }
uniform vec4 scanBox,scanEyes,scanShape;
uniform vec3 scanShutter;
uniform float scanDetail;
// One rectangle drives both the optical distortion and the scanned edge.
// Its top is fixed and its lower tangent meets the beam at every height.
vec4 projectedGlass(){
  vec2 halfSize=scanBox.zw*scanShape.yz*.5;
  return vec4(scanBox.xy+vec2(0.,scanBox.w*.5-halfSize.y),halfSize);
}
uniform sampler2D scanModel,scanInk;
vec3 laser(vec2 px,vec2 origin,vec2 hit,float fan){
  vec2 ray=hit-origin;
  vec2 q=px-origin;
  float a=clamp(dot(q,ray)/max(1.,dot(ray,ray)),0.,1.);
  float d=length(q-ray*a);
  float r=length(q);
  float glow=exp(-r*.091)+.65*exp(-length(q*vec2(.024,.66)));
  float width=1.2+fan*a*12.;
  float haze=exp(-d/width)*(.1+.22*fan);
  float line=exp(-d*.29)*.48+.7*(1.-smoothstep(.09,1.02,d));
  return vec3(1.,.035,.017)*(glow+line+haze)+vec3(1.,.69,.59)*
    (1.8*exp(-.22*r*r)+.32*exp(-1.6*d*d));
}
void projectStudy(vec2 px,inout vec3 c){
  if(max(scanShape.x,scanShape.w)<.001)return;
  float beam=scanShape.x,w=scanShape.y,s=scanShape.z,show=scanShape.w;
  bool picking=pickerRect.z>0.;
  vec2 box=picking?pickerRect.zw*2.:scanBox.zw;
  vec2 local=px-(picking?pickerRect.xy:scanBox.xy);
  vec4 pane=picking?revealedPicker():projectedGlass();
  vec2 extent=pane.zw;
  float curve=picking?min(27.,extent.y):panelRadius(extent);
  vec2 point=pane.xy-vec2(0.,extent.y);
  float leading=point.y-(picking?pickerRect.y:scanBox.y);
  float halfLine=(extent.x-curve)*(picking?w:1.);
  if(beam>.001){
    // A narrow pair opens into a luminous sheet along the advancing edge.
    for(int j=0;j<2;j++){
      vec2 source=j==0?scanEyes.xy:scanEyes.zw;
      vec2 end=point+vec2((float(j)-.5)*halfLine*.48,0.);
      c+=beam*laser(px,source,end,w)*(1.-smoothstep(.0,4.,point.y-px.y));
      vec2 a=px-source,b=point-source;
      float u=a.y/min(-1.,b.y);
      if(u>.0&&u<1.){
        float spread=u*halfLine*.9;
        float d=abs(a.x-u*b.x);
        c+=vec3(.22,.008,.004)*beam*w*(1.-smoothstep(.0,spread+1.,d))*(.32+.68*u);
      }
    }
  }
  if((!picking&&show<.001)||any(greaterThan(abs(local),box*.5+24.)))return;
  vec2 uv=local/box+.5;
  float footprint=length(vec2(max(0.,abs(local.x)-halfLine),local.y-leading));
  vec3 trace=vec3(1.,.052,.032)*(.71*exp(-footprint*.20)+.65*exp(-footprint*1.5))
    +vec3(1.,.7,.56)*exp(-1.7*footprint*footprint);
  if(picking){c+=beam*trace;return;}
  // A hairline glint is all that remains as the glass closes.
  float glint=(1.-smoothstep(0.,4.,extent.y))*w*exp(-footprint*1.35);
  vec3 stroke=show*(beam*trace+glint*vec3(.49,.62,.69));
  if(s<=0.){c+=stroke;return;}
  vec2 b=abs(px-pane.xy)-extent+curve;
  float sd=length(max(b,vec2(0.)))+min(max(b.x,b.y),0.)-curve;
  // Only the advancing edges and their newly projected content smear.
  // The upper glass lip and the scene behind it stay in focus.
  float nearFront=exp(-abs(local.y-leading)/max(12.,.32*box.y));
  vec2 wipe=vec2(scanShutter.x*(uv.x-.5),-scanShutter.y*nearFront);
  float blur=length(wipe*box);
  float fill=1.-smoothstep(-.7-.36*blur,.47+.36*blur,sd);
  float light=clamp(.5+.54*uv.y-.26*uv.x,0.,1.);
  // The scene has already passed through the capsule shader, including
  // dispersion, reflected strips and smoked backing. Keep the lip clear.
  float face=smoothstep(.4,12.,-sd);
  float rim=exp(-1.65*abs(sd)/(1.+.18*blur))/(1.+.18*blur);
  vec2 ruler=abs(fract(uv*vec2(24.,12.))-.5);
  float grid=1.-smoothstep(.0,.065,min(ruler.x,ruler.y));
  float draw=smoothstep(.17,.96,scanDetail);
  vec3 glass=c+face*(vec3(.012,.023,.032)+.014*grid*draw+
    vec3(.087,.098,.11)*pow(light,5.));
  vec2 scope=(uv-vec2(.725,.5))*vec2(1.98,1.);
  float radius=length(scope),angle=atan(scope.x,scope.y);
  // Twin arcs grow from twelve o'clock and meet at the lower register.
  float arc=1.-smoothstep(draw*3.23-.08,draw*3.23,abs(angle));
  float orbit=(1.-smoothstep(.0006,.006,abs(radius-.379)))*arc*
    (.24+.43*step(.68,cos(36.*angle)));
  vec2 plane=scope*1.24+.5;
  vec4 sample0=texture2D(scanModel,clamp(plane,0.,1.));
  vec2 velocity=(sample0.gb-vec2(sample0.a*128./255.))*scanShutter.z/6.;
  vec2 trail=clamp(velocity*sample0.a+wipe*vec2(2.46,1.24),vec2(-.072),vec2(.072));
  vec2 shell=sample0.ra;
  if(dot(trail,trail)>.000004){
    for(int i=1;i<=6;i++){
      shell+=texture2D(scanModel,plane-trail*(float(i)/7.)).ra;
    }
    shell/=7.;
  }
  float gate=beam*exp(-.28*abs(local.y-leading));
  glass+=orbit*vec3(.33,.55,.61);
  glass+=vec3(.77,.94,1.)*shell.x*(1.13+.5*gate)+vec3(1.,.038,.024)*gate*shell.y;
  float lock=smoothstep(.34,.89,scanDetail);
  vec2 corners=abs(scope)-vec2(.402,.384)-.024*(1.-lock);
  float tick=min(abs(corners.x),abs(corners.y));
  float ends=1.-smoothstep(.055*lock,.055*lock+.005,-min(corners.x,corners.y));
  if(max(corners.x,corners.y)<.003)
    glass+=vec3(.68,.87,.94)*lock*ends*(1.-smoothstep(.001,.006,tick));
  vec4 ink=texture2D(scanInk,uv);
  if(blur>.45){
    ink.rgb*=ink.a;
    for(int i=1;i<=6;i++){
      vec4 tap=texture2D(scanInk,uv-wipe*(float(i)/7.));
      ink+=vec4(tap.rgb*tap.a,tap.a);
    }
    glass=glass*(1.-ink.a/7.)+ink.rgb/7.;
  }else glass=mix(glass,ink.rgb,ink.a);
  float open=show*smoothstep(.0,3.,extent.y);
  c=mix(c,glass,fill*open);
  float bevel=.075+.24*pow(abs(2.*light-1.),2.);
  c+=vec3(.89,.96,1.)*bevel*rim*open+stroke;
}
