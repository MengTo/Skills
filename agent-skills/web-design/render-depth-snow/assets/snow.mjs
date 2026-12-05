// Orthographic camera, in view units. Pass your existing Three.js namespace.
export function addSnow(THREE,world,seed=57){
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const focusMeters={value:6.5},climate={seasonMix:{value:new THREE.Vector4(0,1,0,0)},lightMix:{value:new THREE.Vector3()}};
  const flakes=new THREE.InstancedBufferGeometry(),seeds=new Float32Array(1450*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=random();
  flakes.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  flakes.setIndex([0,1,2,0,2,3]);
  flakes.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));
  // Size and transparency are independent of fall speed and depth.
  const grains=new Float32Array(seeds.length);
  for(let i=0;i<grains.length;i+=4){
    grains[i]=.00061+.00106*random()**1.65;
    grains[i+1]=.14+.58*random()**1.22;
    grains[i+2]=random()*Math.PI*2;
    grains[i+3]=.55+random()*.9;
  }
  flakes.setAttribute('grain',new THREE.InstancedBufferAttribute(grains,4));
  const flakeUniforms={focusMeters,clock:{value:0},travel:{value:0},wind:{value:0},shutter:{value:0},
    resolution:{value:new THREE.Vector2(1,1)},scale:{value:1},
    seasonMix:climate.seasonMix,lightMix:climate.lightMix};
  const snow=new THREE.Mesh(flakes,new THREE.ShaderMaterial({
    uniforms:flakeUniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,travel,wind,shutter,scale,focusMeters;
      uniform vec2 resolution;
      attribute vec4 seed,grain;
      varying vec2 crystal,trail;varying float coc;
      varying vec4 surface;
      void main(){
        float rate=.82+seed.w*1.87;
        float phase=grain.z+clock*rate;
        float lift=phase*1.63+seed.y*18.;
        float eddy=.77*clock+seed.x*12.+seed.z*8.;
        float depth=12.4-8.35*seed.z+.16*sin(.48*lift);
        float proximity=1.-smoothstep(4.,12.4,depth);
        float radius=max(.78,resolution.y*scale*grain.x*mix(.82,1.42,proximity));
        float speed=(.064+.092*seed.w)*(.88+.47*proximity);
        float drift=(.064+.082*proximity+.033*seed.w)*grain.w;
        float flutter=.018+.032*seed.z;
        vec2 center=fract(seed.xy+vec2(-travel*drift+flutter*sin(phase)+.035*cos(eddy),
          -clock*speed+.009*cos(lift)+.013*sin(eddy)));
        // The smaller eddies pull neighbouring flakes into loose groups.
        // Differentiate the unwrapped path to avoid trails at wraparound.
        vec2 velocity=vec2(-wind*drift+flutter*rate*cos(phase)-.035*.77*sin(eddy),
          -speed-.009*1.63*rate*sin(lift)+.013*.77*cos(eddy))*resolution*1.08;
        vec2 direction=normalize(velocity);
        vec2 side=vec2(direction.y,-direction.x);
        float exposure=min(length(velocity)*shutter,6.3*radius);
        float spin=seed.y*31.+clock*(.5+1.24*seed.x)*sign(seed.x-.5)+.33*sin(lift);
        mat2 tilt=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));
        // The receiver sets the focal distance. Only occasional flakes
        // near the camera produce a broad, low-energy aperture image.
        float distanceToFocus=focusMeters-depth;
        float blur=resolution.y*scale*(.0045*smoothstep(.45,2.52,distanceToFocus)
          +.00112*smoothstep(1.1,5.7,-distanceToFocus));
        coc=blur/radius;
        float extent=radius*1.52+blur+.8;
        vec2 offset=side*position.x*extent+direction*position.y*(extent+.5*exposure);
        crystal=tilt*offset/radius;
        trail=tilt*direction*exposure/radius;
        vec4 projected=projectionMatrix*vec4(0.,0.,-depth,1.);
        gl_Position=vec4((center*2.-1.)*1.08+2.*offset/resolution,projected.z,1.);
        float opacity=grain.y*(.67+.33*abs(sin(phase)))/sqrt(1.+1.6*coc*coc);
        surface=vec4(.16+.52/radius,.42+.43*abs(cos(lift)),seed.x,opacity);
      }`,
    fragmentShader:`
      uniform vec4 seasonMix;uniform vec3 lightMix;
      varying vec2 crystal,trail;varying float coc;
      varying vec4 surface;
      // A thin ice plate with uneven grains fused to two of its edges.
      float plate(vec2 p){
        p=abs(p);
        return max(p.y,dot(p,vec2(.866025,.5)));
      }
      float flake(vec2 p){
        // Soft, slightly faceted aperture with a feathered outer contour.
        float aperture=mix(length(p),plate(p),.35)/(.82+coc);
        float bokeh=(1.-smoothstep(.18,1.04,aperture))*.69;
        if(coc>=1.55)return bokeh;
        p.y/=surface.y;
        float a=plate(p)-.77;
        float b=plate(p.yx-vec2(.29,.68))-.27-.27*surface.z;
        float c=plate(p-vec2(-.54,-.42))-.42+.21*surface.z;
        float d=min(a,min(b,c));
        float edge=surface.x+.55*coc;
        return mix(1.-smoothstep(-edge,edge,d),bokeh,smoothstep(.42,1.55,coc));
      }
      void main(){
        // A tapered shutter keeps a brighter ridge and a soft, feathered tail.
        float coverage=0.;
        for(int i=0;i<9;i++){
          float t=(float(i)-4.)*.125;
          coverage+=flake(crystal-t*trail)*(1.+.61*t-2.8*t*t);
        }
        vec3 ice=mix(vec3(3.7,4.1,4.65),vec3(1.55,2.34,3.55),lightMix.z);
        ice*=1.+(lightMix.x+lightMix.y)*vec3(.32,.03,-.22);
        gl_FragColor=vec4(ice,coverage/6.375*surface.w*seasonMix.y);
      }`
  }));
  snow.name='Drifting snow';snow.frustumCulled=false;snow.renderOrder=8;

  world.add(snow);
  let time=0,travel=0;
  return {snow,uniforms:flakeUniforms,
    step(dt,width,height,{wind=.65,focus=6.5,amount=1,zoom=0,night=0}={}){
      dt=THREE.MathUtils.clamp(dt,0,.06);
      time+=dt;travel+=wind*dt;
      focusMeters.value=focus;climate.seasonMix.value.y=amount;climate.lightMix.value.z=night;
      snow.visible=amount>.001;
      flakeUniforms.clock.value=time;flakeUniforms.travel.value=travel;flakeUniforms.wind.value=wind;
      flakeUniforms.resolution.value.set(width,height);flakeUniforms.scale.value=1-.4*zoom;
      flakeUniforms.shutter.value=dt>0?.036:0;
      flakes.instanceCount=Math.min(seeds.length/4,Math.round(830*THREE.MathUtils.clamp(Math.sqrt(width*height/(2560*1440)),.5,1.4)*(.74+.24*Math.abs(wind))));
    },
    dispose(){world.remove(snow);flakes.dispose();snow.material.dispose()}
  }
}
