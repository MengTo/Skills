float dropSeed(float k){return fract(sin(k*11.73+1.41)*2354.83);}
float rimHeight(float x,float flatWidth,float radius){
  float run=max(0.,abs(x)-flatWidth);
  return sqrt(max(0.,radius*radius-run*run));
}
vec2 wetPearl(vec2 p,vec2 radii){
  vec2 q=p/max(radii,vec2(.05));
  float d=length(q),aa=.58/max(.15,min(radii.x,radii.y));
  float body=1.-smoothstep(1.-aa,1.+aa,d);
  float edge=1.-smoothstep(.94,1.+aa*1.6,d);
  float catchlight=exp(-11.*dot(q-vec2(-.31,.39),q-vec2(-.31,.39)));
  float foot=exp(-18.*pow(abs(q.y+.61),2.))*exp(-1.8*q.x*q.x);
  return vec2(edge*(.28+.48*smoothstep(.28,1.,d)),
    body*(.10+.64*foot+1.32*catchlight+.27*smoothstep(.66,.96,d)));
}
// A short exposure of a moving bead, integrated along its trajectory.
vec2 sprayDrop(vec2 p,vec2 v,float size){
  vec2 trail=v*.011;
  float along=clamp(dot(p,trail)/max(.001,dot(trail,trail)),-.5,.5);
  return wetPearl(p-trail*along,vec2(size))/(1.+.13*length(trail));
}
void glassShower(vec2 px,inout vec3 color){
  if(seasonMix.x<.003)return;
  for(int i=0;i<4;i++){
    vec4 box=glassRects[i];vec2 p=px-box.xy;
    if(box.w<1.||abs(p.x)>box.z+15.||p.y>box.w+88.||p.y< -box.w-54.)continue;
    vec2 shine=vec2(0.);
    float span=box.z-box.w;
    float top=rimHeight(p.x,span,box.w);
    float exposed=1.-smoothstep(box.z-4.,box.z,abs(p.x));
    float line=p.y-top;
    float film=.24+.12*sin(.22*p.x+clock*1.15+float(i));
    float lanes=clamp(floor(box.z/16.+.5),5.,10.);
    for(int j=0;j<10;j++){
      if(float(j)>=lanes)break;
      float seed=17.*float(i)+float(j)+1.;
      float period=1.84+.86*dropSeed(seed);
      float u=clock/period+fract(.61803*float(j)+.36*float(i)+.14*dropSeed(seed));
      float k=seed*53.+floor(u);
      float dt=fract(u)*period-.175;
      float x=((float(j)+.08+.84*dropSeed(k+5.))/lanes*2.-1.)*(span+.79*box.w);
      float y=rimHeight(x,span,box.w);
      vec2 hit=p-vec2(x,y);
      if(abs(hit.x)>33.)continue;
      float size=.80+.46*dropSeed(k+8.);
      if(dt<0.){
        float h=-dt*655.;
        vec2 q=hit-vec2(.12*hit.y,h);
        float streak=exp(-1.46*q.x*q.x)*smoothstep(-4.,1.,q.y)*(1.-smoothstep(0.,30.,q.y));
        shine+=vec2(.43,.77)*streak;
        continue;
      }
      if(dt<.43){
        float life=dt/.43,fade=1.-smoothstep(.21,1.,life);
        // The pressure wave follows the lip and flattens as it spreads.
        float wave=length(vec2(hit.x,line*4.2));
        float ring=exp(-.58*pow(abs(wave-17.*(1.-exp(-6.*life))),2.));
        shine+=vec2(.31,.63)*ring*fade*exposed*smoothstep(0.,.025,dt);
        shine.y+=.92*exp(-.12*dot(hit,hit)-dt*21.);
        for(int n=0;n<4;n++){
          float a=float(n),salt=dropSeed(k+2.7*a);
          vec2 v=vec2((a-1.67)*36.+12.*salt,(61.+52.*salt)*size);
          vec2 loc=dt*(v-vec2(0.,336.*dt));
          float strength=fade*smoothstep(-1.,2.,loc.y);
          shine+=sprayDrop(hit-loc,v-vec2(0.,672.*dt),(.79+.56*salt)*size)*strength;
        }
      }
      float age=dt/(period-.175);
      float release=.34+.13*dropSeed(k+4.);
      float gather=smoothstep(.0,release,age);
      float slide=smoothstep(release,release+.245,age);
      float weight=smoothstep(.68,.89,age);
      float drain=smoothstep(.85,.94,age);
      float lateral=x+(dropSeed(k+7.)-.5)*9.*gather-2.2*slide;
      float rim=rimHeight(lateral,span,box.w);
      float dx=p.x-lateral;
      float volume=smoothstep(.0,.052,age)*(1.-smoothstep(release,release+.11,age));
      float pool=volume*exp(-dx*dx/(18.+56.*gather));
      film+=pool;
      // The cap spreads along the curved edge and rounds up before spilling.
      vec2 cap=vec2(2.4+4.9*gather,1.02+1.52*gather)*size;
      shine+=volume*wetPearl(vec2(dx,line-.33*gather),cap)*exposed;
      if(age<release||abs(dx)>9.)continue;
      float fall=max(0.,age-.89)/.11;
      float elongation=sin(3.14159*slide);
      float beadY=mix(rim,-rim,slide)-1.7*slide-2.2*weight-71.*fall*fall;
      vec2 q=vec2(dx+1.4*fall,p.y-beadY);
      vec2 radii=size*vec2(2.13+.84*weight-.74*elongation,2.36+1.58*weight+2.41*elongation+2.28*fall);
      float flow=smoothstep(.0,.13,slide)*(1.-smoothstep(.92,1.,age));
      float ribbon=smoothstep(.0,4.,q.y)*(1.-smoothstep(4.,19.,q.y));
      shine+=vec2(.31,.39)*ribbon*exp(-.89*dx*dx)*elongation;
      // Surface tension draws a narrowing neck between the lip and the
      // descending pearl. The last small bead retracts as the drop detaches.
      float neck=1.-smoothstep(.83,.935,age);
      float join=smoothstep(-.5,1.,q.y)*(1.-smoothstep(-.55,1.55,p.y+rim));
      shine+=vec2(.51,.60)*join*exp(-dx*dx/(.09+3.8*neck))*neck;
      shine+=wetPearl(q,radii)*flow*(.94-.52*elongation);
      shine+=wetPearl(vec2(dx,p.y+rim),vec2(2.58,1.33))*drain*(1.-smoothstep(.94,1.,age));
    }
    float level=line-.90*min(1.6,film);
    shine+=exposed*min(1.,film)*vec2(.53*exp(-.94*abs(level+1.34)),.79*exp(-1.39*abs(level)));
    float wet=seasonMix.x;
    color=mix(color,vec3(.016,.042,.063),wet*min(.83,shine.x));
    color=mix(color,vec3(.96,.99,1.),wet*(1.-exp(-1.52*shine.y)));
  }
}
