import * as T from 'three';
import {markings} from './materials.js';
import {sunlight,beaconField} from './district-light.js';

function poster(text,vertical){
 const c=document.createElement('canvas');c.width=vertical?216:860;c.height=vertical?760:238;
 const g=c.getContext('2d'),w=c.width,h=c.height;
 g.fillStyle='#1b2727';g.fillRect(0,0,w,h);
 const patina=g.createLinearGradient(0,0,w,h);patina.addColorStop(0,'#d7b286');patina.addColorStop(.43,'#c0814b');patina.addColorStop(1,'#74452c');
 g.fillStyle=patina;g.fillRect(7,7,w-14,h-14);
 g.strokeStyle='#292b25';g.lineWidth=4;g.strokeRect(17,17,w-34,h-34);g.fillStyle='#282b27';g.textAlign='center';g.textBaseline='middle';
 if(vertical){
   g.font='bold 110px sans-serif';[...text].forEach((l,i)=>g.fillText(l,w*.52,125+i*139));
   g.fillRect(29,h-73,w-58,2);g.font='25px monospace';g.fillText('AUDIO LAB',w/2,h-46);
 }else{
   g.textAlign='left';g.font='bold 83px sans-serif';g.fillText(text,35,98);g.fillRect(34,154,w-68,3);
   g.font='30px monospace';g.fillText('OPTICAL INSTRUMENTS',37,190);
 }
 for(let j=0;j<1120;j++){const x=(j*79.27)%w,y=(j*j*.53+j*17.13)%h;g.fillStyle=j%2?'#0f11100f':'#fff6dc18';g.fillRect(x,y,1+j%5,1);}
 for(const x of [12,w-12])for(const y of [12,h-12]){g.fillStyle='#55534c';g.beginPath();g.arc(x,y,3.4,0,Math.PI*2);g.fill();}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshStandardMaterial({map,roughness:.51,metalness:.16,emissive:'#c29368',emissiveMap:map,emissiveIntensity:.21});
}
export function addDistrictDetails(scene,maps){
 const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,18);
 const cabinet=new T.MeshStandardMaterial({map:maps.iron,color:'#c1bab0',metalness:.34,roughness:.53});
 const tin=new T.MeshStandardMaterial({color:'#899297',metalness:.65,roughness:.37,bumpMap:maps.iron,bumpScale:.005});
 const dark=new T.MeshStandardMaterial({color:'#323b40',map:maps.iron,roughnessMap:maps.concrete,metalness:.37,roughness:.68});
 const warm=new T.MeshBasicMaterial({color:'#d09055'}),cool=new T.MeshBasicMaterial({color:'#c1d7d0'});
 const shells=[],frames=[],darkBits=[],metalRings=[],glows=[],tubes=[],fins=[],pales=[];
 const b=(list,p,s,r=[0,0,0])=>list.push({p,s,r});
 // Independent service stacks with fan shrouds, paired pipes and slatted sun shades.
 for(const [x,z,height,sgn] of [[7.06,.64,5.9,1],[-6.81,-1.9,5.5,-1],[6.02,-11,7.8,1],[-6.1,-18,6.75,-1],[5.92,-26,8.65,1]]){
   const facade=z+.83;
   for(let row=0;row<4;row++){
     const cy=height-row*.85;
     b(shells,[x,cy,facade],[1.49,.69,.43]);
     b(darkBits,[x,cy,facade+.231],[1.33,.54,.025]);
     for(let q=0;q<2;q++){
       const fx=x-.37+q*.73;
       b(metalRings,[fx,cy,facade+.255],[.219,.219,.219]);
       for(let j=0;j<6;j++)b(fins,[fx,cy,facade+.27],[.32,.023,.018],[0,0,j*Math.PI/6]);
     }
     for(let j=0;j<5;j++)b(fins,[x,cy-.19+j*.095,facade+.29],[1.30,.011,.014]);
     b(frames,[x,cy-.38,facade],[1.68,.055,.54]);
   }
   for(let j=0;j<3;j++)b(tubes,[x+sgn*(.93+j*.135),height-2,facade+.10],[.075+j*.012,5.8,.075+j*.012]);
   for(let j=0;j<6;j++)b(frames,[x+sgn*1.08,height-4.3+j*.85,facade+.12],[.57,.044,.15]);
 }
 // Cantilevered sunshades above the near service deck cast broken shafts down the alley.
 for(const [x,y,z,length] of [[5.65,7.64,-3.4,3.2],[5.60,7.78,-12.6,3.6]]){
   for(const dz of [-length/2,length/2]){
     b(frames,[x,y,z+dz],[2.94,.086,.11]);
     b(darkBits,[x+1.23,y-.43,z+dz],[.09,1.16,.09],[0,0,-.71]);
   }
   b(frames,[x-1.43,y,z],[.077,.10,length+.1]);
   for(let j=0;j<8;j++)b(frames,[x-1.34+j*.39,y+.075,z],[.14,.10,length],[0,0,-.27]);
 }
 // A rounded corner building interrupts the rectangular massing. Bands wrap the entire drum.
 const drum=new T.CylinderGeometry(1.23,1.27,6.7,48,1,true,Math.PI*.018,Math.PI*1.97);
 const tower=new T.Mesh(drum,new T.MeshStandardMaterial({map:maps.concrete,normalMap:maps.relief,normalScale:new T.Vector2(.48,.48),color:'#aaa89b',roughness:.74}));tower.position.set(6.59,5.5,-7.9);scene.add(tower);
 for(let j=0;j<12;j++){
   const yy=2.36+j*.56;
   b(tubes,[6.59,yy,-7.9],[2.65,.12,2.65]);b(tubes,[6.59,yy+.19,-7.9],[2.52,.038,2.52]);
   for(let q=0;q<13;q++){
     const a=-1.38+q*.22;
     b(darkBits,[6.59+1.25*Math.sin(a),yy+.29,-7.9+1.25*Math.cos(a)],[.206,.29,.032],[0,a,0]);
   }
 }
 // Cantilevered receiver cabins, with circular optics, ceramic frames and service ladders.
 const ceramic=new T.MeshStandardMaterial({map:maps.concrete,color:'#e8dfcd',metalness:.18,roughness:.43});
 const lens=new T.MeshPhysicalMaterial({color:'#1a292e',metalness:.55,roughness:.14,clearcoat:1});
 const circle=new T.CircleGeometry(.275,56);
 for(const [x,y,z] of [[5.57,6.56,.45],[6.33,7.54,-.04],[7.11,6.56,.45]]){
   const pod=new T.Mesh(new T.BoxGeometry(1.42,.89,1.25),ceramic);pod.position.set(x,y,z);scene.add(pod);
   b(frames,[x,y-.466,z],[1.46,.042,1.30]);b(darkBits,[x,y+.462,z],[1.44,.032,1.28]);
   const port=new T.Mesh(circle,lens);port.position.set(x-.18,y,z+.64);scene.add(port);
   b(metalRings,[x-.18,y,z+.654],[.28,.28,.28]);
   for(let i=0;i<9;i++)b(fins,[x+.39,y-.18+i*.05,z+.635],[.21,.018,.035]);
   b(glows,[x+.42,y+.27,z+.639],[.13,.029,.018]);
   b(darkBits,[x+.71,y-.64,z],[.07,.65,.08],[0,0,-.66]);
 }
 for(let i=0;i<14;i++)b(frames,[7.91,4.50+i*.23,.97],[.32,.024,.095]);
 for(let i=0;i<2;i++)b(tubes,[7.75+i*.32,6.12,.96],[.037,3.7,.037]);
 // A continuous backbone bolts the cantilevers into the adjacent service tower.
 b(darkBits,[8.29,3.92,-.31],[.51,7.70,.68]);
 for(const yy of [5.97,6.95]){b(frames,[7.43,yy,-.21],[3.42,.12,.28]);b(frames,[7.31,yy-.34,-.21],[.095,1.6,.13],[0,0,-1.10]);}
 for(const x of [5.20,5.66]){b(darkBits,[x,6.078,.98],[.27,.12,.31]);b(pales,[x,6.012,1.02],[.22,.024,.14]);}
 // A triangulated radio tower with a glazed equipment deck above the railway.
 const tx=-2.42,tz=-29.5;
 for(const side of [-1,1]){
   b(frames,[tx+side*.43,10.5,tz],[.085,5.14,.085],[0,0,side*.105]);
   for(let j=0;j<7;j++){
     const span=.69-j*.061;
     b(fins,[tx,8.32+j*.58,tz],[2*span,.040,.055]);
     b(frames,[tx,8.58+j*.58,tz],[.039,Math.hypot(span*1.75,.55),.044],[0,0,side*Math.atan(span*1.75/.55)]);
   }
 }
 const exchange=new T.Mesh(new T.BoxGeometry(2.48,10.9,2.04),new T.MeshStandardMaterial({map:maps.office,color:'#b0aca1',roughness:.55}));
 exchange.position.set(tx,2.14,tz);scene.add(exchange);
 b(frames,[tx,7.63,tz],[2.53,.18,2.11]);b(shells,[tx,7.86,tz],[1.65,.40,1.06]);
 b(darkBits,[tx,8.14,tz],[1.54,.48,.95]);b(frames,[tx,8.43,tz],[1.65,.075,1.04]);
 b(tubes,[tx,14.06,tz],[.064,2.53,.064]);b(glows,[tx,15.37,tz],[.105,.09,.105]);
 // The signs and their hanging brackets occupy actual separate depth planes.
 function board(x,y,z,w,h,word,vert=false){
   b(darkBits,[x,y,z],[w+.10,h+.10,.17]);
   const face=new T.Mesh(new T.PlaneGeometry(w,h),poster(word,vert));face.position.set(x,y,z+.10);scene.add(face);
   for(const side of [-1,1])b(frames,[x+side*(w*.5+.015),y,z+.06],[.034,h+.12,.16]);
   for(const side of [-1,1])b(frames,[x,y+side*(h*.5+.019),z+.06],[w+.12,.038,.16]);
 }
 board(7.65,2.94,1.94,2.90,.81,'光学機器');board(-6.22,4.31,-6.61,.86,3.26,'音響工房',true);
 for(const [z,y] of [[-14.2,3.1],[-30,6.25]]){
   b(frames,[0,y,z],[13,.14,.82]);
   b(darkBits,[0,y+.49,z],[13,.69,.61]);b(pales,[0,y+.75,z+.319],[12.6,.032,.021]);
   for(let j=-12;j<=12;j++){b(frames,[j*.50,y+.46,z+.34],[.04,.63,.09]);if(j%3===0)b(glows,[j*.49,y+.32,z+.35],[.30,.14,.017]);}
 }
 const shopMaterials=maps.shops.map(map=>new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#f7dec0',emissiveIntensity:.42,roughness:.54,metalness:.12,side:T.DoubleSide}));
 const bayFront=new T.PlaneGeometry(2.42,2.95);
 // Corner returns and awnings give each photographed storefront a floor, depth and a roof.
 for(let j=0;j<12;j++)for(const side of [-1,1]){
   const z=1-j*3.15,x=side*(4.9+(j%3)*.12),h=2.95;
   const shop=new T.Mesh(bayFront,shopMaterials[(j+(side>0?1:0))%2]);shop.position.set(x-.05*side,-3.27+h/2,z);
   shop.rotation.y=-side*Math.PI*.5;scene.add(shop);
   const lip=new T.Mesh(new T.PlaneGeometry(.87,h),shopMaterials[(j+1)%2]);lip.position.set(x+side*.43,-3.27+h/2,z+1.21);scene.add(lip);
   b(frames,[x+side*.22,-.25,z],[1.18,.12,2.59]);b(frames,[x-side*.13,-.46,z],[.83,.085,2.57],[0,0,side*.13]);
   // Raised seams catch the morning light while the rolled lip shadows the storefront.
   for(let seam=0;seam<5;seam++)b(frames,[x+side*.22,-.174,z-1.1+seam*.55],[1.17,.029,.027]);
   b(darkBits,[x-side*.39,-.325,z],[.045,.092,2.60]);
   b(pales,[x-side*.47,-.50,z],[.032,.031,2.23]);b(shells,[x+side*.35,-3.41,z],[2.35,.24,3.18]);
   b(glows,[x-.04*side,-1.79,z+1.28],[.22,.84,.075]);b(darkBits,[x,-3.27,z+1.45],[.63,.035,.17]);
 }
 // Tracks, drain slots and pavement joints break up the reflected shop lights.
 for(let j=0;j<28;j++)for(const side of [-1,1]){
   const z=7-j*2.8;
   b(frames,[side*4.24,-3.44,z],[.16,.19,2.77]);
   if(j%2===0){
     b(darkBits,[side*3.99,-3.546,z],[.25,.025,.62]);
     for(let k=0;k<9;k++)b(frames,[side*3.99,-3.53,z-.27+k*.065],[.22,.015,.021]);
   }
 }
 markings(scene,shells,box,cabinet);markings(scene,frames,box,tin);markings(scene,darkBits,box,dark);markings(scene,fins,box,tin);
 markings(scene,tubes,cylinder,tin);markings(scene,metalRings,new T.TorusGeometry(1,.105,5,28),tin);
 markings(scene,glows,box,warm);markings(scene,pales,box,cool);
}
export function airborne(scene,light){
 const count=1420,pos=new Float32Array(count*3),seeds=new Float32Array(count);let seed=618;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){pos[i*3]=(random()-.5)*18;pos[i*3+1]=random()*11.3-2.8;pos[i*3+2]=9.4-random()*43;seeds[i]=random();}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('seed',new T.BufferAttribute(seeds,1));
 const uniforms={...light,time:{value:0},pixelScale:{value:1}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute float seed;uniform float time,pixelScale;varying float brightness;
 ${sunlight}
 ${beaconField}
 void main(){vec3 p=position;float a=seed*59.;p.y=mod(p.y+3.+time*(.035+seed*.095),11.3)-3.;
 p.x+=.40*sin(time*.32+a+p.y*.51);p.z+=.27*cos(a+time*.21);
 p.x+=.17*cos(p.z*.33+time*.43);p.y+=.14*sin(a+p.x*.61+time*.28);
 float sunlit=visibility(p);brightness=(.055+1.47*sunlit+3.8*beaconAt(p))*(.24+.76*seed);
 vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(pixelScale*(.32+seed*.83)*44./max(1.,-v.z),1.2,7.2);gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying float brightness;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;
 gl_FragColor=vec4(vec3(1.,.81,.55),brightness*exp(-r*r*4.));}`});
 const particles=new T.Points(geo,mat);particles.layers.set(1);particles.name='Airborne dust';particles.frustumCulled=false;scene.add(particles);
 return uniforms;
}
