import * as T from 'three';
const surveyFront={value:2};

// Keep the scene portable. Generate repeatable materials without texture requests.
export function cityTextures(onLoad){
 let seed=79;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function tile(base,type){
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=256;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
   if(type==='office'||type==='shop'){
     for(let y=0;y<256;y+=64)for(let x=0;x<256;x+=32){
       ctx.fillStyle=random()<.24?'#ceb894':'#546064';
       ctx.fillRect(x+2,y+2,28,48);
       ctx.fillStyle='#383b39';ctx.fillRect(x+2,y+12,28,2);
       ctx.fillStyle='#b7b4a5';ctx.fillRect(x,y+58,32,2);
     }
   }
   if(type==='shop'){
     ctx.fillStyle='#402f29';ctx.fillRect(0,0,256,58);
     ctx.fillStyle='#ffe5c4';ctx.font='bold 24px monospace';ctx.fillText('東京  /  RADIO',20,37);
   }
   if(type==='clouds'){
     ctx.filter='blur(18px)';ctx.fillStyle='#fff7eb26';
     for(let i=0;i<55;i++)ctx.fillRect(random()*256,random()*256,random()*100,random()*24);
   }else for(let i=0;i<12000;i++){
     ctx.fillStyle=random()<.5?'#ffffff16':'#00000013';
     ctx.fillRect(random()*256,random()*256,type==='street'?8:2,1);
   }
   const map=new T.CanvasTexture(canvas);
   if(type!=='normal')map.colorSpace=T.SRGBColorSpace;
   map.wrapS=map.wrapT=T.RepeatWrapping;
   return map;
 }
 queueMicrotask(onLoad);
 return {clouds:tile('#878e92','clouds'),office:tile('#a09987','office'),plant:tile('#887564','office'),
   shops:[tile('#948a7f','shop'),tile('#a29a86','shop')],concrete:tile('#c2bcaf'),
   relief:tile('#8080ff','normal'),iron:tile('#80807e'),street:tile('#665f59','street')};
}
export function facadeMaterial(maps){
 return new T.ShaderMaterial({uniforms:{
   office:{value:maps.office},plant:{value:maps.plant},concrete:{value:maps.concrete},relief:{value:maps.relief},iron:{value:maps.iron},front:surveyFront,
   districtReflection:{value:null},reflectionWeight:{value:0},solarDepth:{value:null},solar:{value:new T.Matrix4()}
 },vertexShader:`varying vec3 p,n;varying float bay,dist;
 void main(){vec4 pos=instanceMatrix*vec4(position,1.);p=pos.xyz;n=normal;
 bay=fract(sin(dot(instanceMatrix[3].xz,vec2(11.72,72.34)))*3197.69);
 vec4 v=viewMatrix*pos;dist=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec3 p,n;varying float bay,dist;
 uniform samplerCube districtReflection;uniform float reflectionWeight;
 uniform sampler2D office,plant,concrete,relief,iron,solarDepth;uniform mat4 solar;uniform float front;
 float hash(vec2 uv){return fract(sin(dot(uv,vec2(17.9,11.6)))*4596.3);}
 float shadowAt(vec3 p){
 vec4 s=solar*vec4(p,1.);vec3 q=s.xyz/s.w*.5+.5;
 if(any(lessThan(q,vec3(.002)))||any(greaterThan(q,vec3(.998))))return 1.;
 vec2 k=vec2(.00068,.00038);float z=q.z-.0014;
 return .25*(step(z,texture2D(solarDepth,q.xy+k).r)+step(z,texture2D(solarDepth,q.xy-k).r)+step(z,texture2D(solarDepth,q.xy+k.yx*vec2(1.,-1.)).r)+step(z,texture2D(solarDepth,q.xy-k.yx*vec2(1.,-1.)).r));}
 void main(){
 bool side=abs(n.x)>.5,roof=abs(n.y)>.5;vec2 wallUv=roof?p.xz:vec2(side?p.z:p.x,p.y);vec2 tile=wallUv*.247+bay;
 vec3 mineral=texture2D(concrete,tile).rgb,oxide=texture2D(iron,tile*.84).rgb,bump=texture2D(relief,tile).rgb*2.-1.;
 vec3 viewDir=normalize(cameraPosition-p);vec2 par=vec2(side?viewDir.z:viewDir.x,viewDir.y);
 bool curtain=bay<.29;float plates=step(.73,bay);
 vec2 grid=wallUv*(curtain?vec2(3.8,2.):vec2(1.85+bay,1.51+bay*.93));
 vec2 f=fract(grid),cell=floor(grid),aa=clamp(fwidth(grid)*.8,vec2(.004),vec2(.23));
 float trim=curtain?.037:.13+plates*.055;
 vec2 pane=smoothstep(vec2(trim,.14)-aa,vec2(trim,.14)+aa,f)*(1.-smoothstep(vec2(1.-trim,.87)-aa,vec2(1.-trim,.87)+aa,f));
 vec3 reliefNormal=roof?vec3(bump.x,0.,bump.y):vec3(side?0.:bump.x,bump.y,side?bump.x:0.);
 vec3 nn=normalize(n+.42*reliefNormal);
 // Wind-driven rain gathers at ledges and runs down the vertical joints.
 float runoff=smoothstep(.26,.63,texture2D(iron,wallUv*vec2(.72,.064)+bay).r);
 float wet=(roof?.45:.19+.57*runoff)*smoothstep(.02,.43,mineral.r+.13);
 float nd=max(0.,dot(nn,normalize(vec3(.43,.65,-.72))));float vis=shadowAt(p+n*.012);
 vec3 material=mix(mineral*vec3(.83,.82,.78),oxide*.78,plates*.66);
 float stain=smoothstep(.12,.74,texture2D(concrete,tile*vec2(1.75,.21)).g)*.28;
 material*=(.97-stain)*(1.-.28*wet);
 float ledge=smoothstep(.02,.16,f.y)*(1.-smoothstep(.86,.95,f.y));material*=.68+.32*ledge;
 vec3 wall=material*(vec3(.37,.43,.49)+vec3(1.19,.90,.58)*nd*vis);
 vec2 inner=fract(grid+clamp(par,-1.,1.)*.17);
 float room=hash(cell+floor(bay*44.)),blind=step(.9,room);
 float strip=smoothstep(.70,.78,inner.y)*(1.-smoothstep(.81,.89,inner.y))*smoothstep(.12,.23,inner.x)*(1.-smoothstep(.80,.93,inner.x));
 vec3 glass=mix(vec3(.018,.031,.037),vec3(.085,.112,.114),room);
 vec3 reflectDir=reflect(-viewDir,nn);
 vec3 reflection=mix(vec3(.12,.16,.17),vec3(.72,.75,.72),smoothstep(-.12,.68,reflectDir.y));
 vec3 windowNormal=normalize(n+reliefNormal*(.018+.054*wet));
 vec3 streetReflection=textureCube(districtReflection,reflect(-viewDir,windowNormal)).rgb;
 reflection=mix(reflection,streetReflection,reflectionWeight*.78);
 reflection+=vec3(1.,.70,.37)*pow(max(0.,dot(reflectDir,normalize(vec3(.43,.65,-.72)))),10.);
 glass+=reflection*(.15+.51*pow(1.-abs(dot(n,viewDir)),2.));
 glass+=vec3(.70,.41,.17)*(strip*(.14+blind)+blind*.22);
 float slats=.8+.2*smoothstep(.16,.52,fract(inner.y*4.))*smoothstep(.20,.52,room);
 float mullion=smoothstep(.018+.11*aa.x,.048+aa.x,abs(f.x-.5));
 vec3 color=mix(wall,glass*slats,roof?0.:pane.x*pane.y*mullion);
 if(!roof){
   vec2 moduleUV=wallUv*vec2(.31+bay*.09,.235+bay*.07)+vec2(bay,bay*.32);
   vec3 panel=texture2D(office,moduleUV).rgb;
   vec3 photoWall=panel*(vec3(.70,.80,.90)+vec3(1.75,1.15,.58)*nd*vis);
   float lights=smoothstep(.18,.48,dot(panel,vec3(.32,.52,.16)));
   photoWall+=panel*vec3(.72,.58,.40)*lights+reflection*.070*lights;
   color=mix(color,photoWall,curtain?.24:mix(.68,.93,bay));
   float service=step(.69,bay)*step(.70,fract(wallUv.x*.24+bay*.9));
   vec3 plantWall=texture2D(plant,wallUv*.42).rgb*(vec3(.57,.65,.73)+vec3(1.4,.97,.64)*nd*vis);
   color=mix(color,plantWall,service*.91);
 }
 float grazing=pow(1.-abs(dot(nn,viewDir)),2.);
 color+=reflection*wet*(.016+.17*grazing)*(.35+.65*vis);
 float grime=texture2D(iron,tile*vec2(1.4,.23)).g;color*=.87+.19*grime;
 color=mix(color,vec3(.32,.39,.42),1.-exp(-dist*.006));
 if(front<1.2){
   float band=length(p-vec3(.3,2.1,13.))-(front+.18)*61.;
   vec2 line=abs(fract(wallUv*1.5+.5)-.5)/max(fwidth(wallUv*1.5),vec2(.02));
   color+=vec3(.14,.48,.47)*(1.-smoothstep(.5,1.25,min(line.x,line.y)))*exp(-band*band*.19);
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`});
}
