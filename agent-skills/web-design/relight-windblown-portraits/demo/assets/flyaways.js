import * as T from 'three';


// Cubic guides in thousandths of each photograph, measured from its top left.
// Each tuft starts inside a lock, follows its part and opens toward the light.
export const guides=[
    [5,597,74,541,9,422,15,339,91],
    [9,513,55,356,33,284,171,206,206],
    [6,380,116,285,170,303,300,146,320],
    [11,337,235,255,361,192,425,54,358],
    [8,287,327,192,467,123,365,38,443],
    [6,263,369,152,445,126,479,133,566],
    [5,270,435,190,487,227,571,194,599],
    [6,623,112,718,91,760,229,796,259],
    [7,699,193,778,264,743,341,834,401],
    [5,742,323,792,397,740,463,787,508]
  ];

// The wisps and the long photographic locks feel the same travelling gust.
export const gustField=`
float hairGust(float t,float lag,float y){
  return sin(t*1.9-lag*1.7)+.38*sin(t*3.2-lag*2.4+y*10.);
}`;

function strands(guides){
  const positions=[],tangents=[],fibers=[],indices=[];
  let seed=833;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const jitter=()=>random()-.5;
  for(const [count,x,y,ax,ay,bx,by,ex,ey] of guides){
    for(let i=0;i<count;i++){
      const spread=jitter(),phase=jitter(),thickness=.54+.46*random();
      const point=(x,y)=>new T.Vector3(x/1000,1-y/1000,0);
      const path=new T.CubicBezierCurve3(
        point(x+jitter()*32,y+jitter()*29),
        point(ax+jitter()*37,ay+spread*42),
        point(bx+spread*57,by+jitter()*54),
        point(ex+jitter()*45,ey+spread*76)
      );
      const length=path.getLength(),steps=32;
      const reach=i===0?1:.62+random()*.38;
      for(let j=0;j<=steps;j++){
        const along=j/steps;
        const p=path.getPoint(along*reach),tangent=path.getTangent(along*reach);
        const index=positions.length/3;
        for(const side of [-1,1]){
          positions.push(p.x,p.y,side);
          tangents.push(tangent.x,tangent.y);
          fibers.push(along,phase,thickness,length*reach);
        }
        if(j)indices.push(index-2,index-1,index,index,index-1,index+1);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('tangentXY',new T.Float32BufferAttribute(tangents,2));
  geometry.setAttribute('fiber',new T.Float32BufferAttribute(fibers,4));
  geometry.setIndex(indices);
  return geometry;
}

const vertex=`
  uniform float time,wind,hover;
  uniform vec2 pointer,portraitPixels;
  uniform vec3 leftLight,rightLight;
  attribute vec4 fiber;
  attribute vec2 tangentXY;
  varying vec3 tint;
  varying vec2 coverage,center;
  ${gustField}
  float surveyBand(float d,float w){return exp(-d*d/(w*w));}
  void main(){
    float s=fiber.x,phase=fiber.y,weight=fiber.z;
    vec2 p=position.xy;
    vec2 normal=vec2(-tangentXY.y,tangentXY.x);
    float lag=s+.42*phase;
    float gust=hairGust(time,lag,p.y);
    float flutter=sin(time*4.2-5.6*s+phase*6.+p.x*15.);
    float bend=wind*fiber.w*s*s*(1.23-weight*.43);
    vec2 air=vec2(-.078,.098)*gust+normal*(.031*flutter+.024*sin(time*2.6+p.y*17.+phase));
    p+=bend*air;
    p+=pointer*vec2(.003,.0015)*hover*(1.-s);
    center=p;
    float rim=smoothstep(.41,.65,p.x);
    float shine=surveyBand(s-.49-phase*.27-.19*gust,.14);
    float specular=shine+.52*surveyBand(s-.71+.15*flutter,.069);
    vec3 light=mix(leftLight,rightLight,rim);
    vec3 hair=mix(vec3(.025,.046,.071),light,(.08+.79*specular)*(.72+.27*weight));
    tint=hair;
    float alpha=smoothstep(.025,.28,s)*(1.-smoothstep(.63,1.,s))*(.52+.45*weight);
    alpha*=smoothstep(.001,.016,1.-p.y);
    coverage=vec2(position.z,alpha);
    float width=clamp(portraitPixels.x/735.,.81,1.55)*(.62+.58*weight)*(1.-.37*s);
    gl_Position=vec4((p+normal*position.z*width/portraitPixels)*2.-1.,0.,1.);
  }`;

const fragment=`
  varying vec3 tint;
  varying vec2 coverage,center;
  void main(){
    float alpha=coverage.y*exp(-4.8*coverage.x*coverage.x);
    gl_FragColor=vec4(tint,alpha);
  }`;


export function addHair(scene, uniforms, paths=guides){
  const mesh=new T.Mesh(strands(paths),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:false,depthTest:false,transparent:true,uniforms
  }));
  mesh.renderOrder=1;
  mesh.frustumCulled=false;
  scene.add(mesh);
}
