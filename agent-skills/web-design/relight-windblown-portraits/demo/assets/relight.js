import {gustField} from './flyaways.js';
export const fragment=`
uniform sampler2D paint,surface,masks,fibers,elevation;
uniform vec2 pointer;
uniform float hover,wind,time;
uniform vec3 keyColor,rimColor;
varying vec2 vUv;
${gustField}
void main(){
 vec2 coord=vUv;
 float sweptHair=1.;
 float ends=1.-smoothstep(.10,.322,coord.x);
 float locks=smoothstep(.335,.43,coord.y)*(1.-smoothstep(.63,.775,coord.y));
 float gust=hairGust(time,ends,coord.y);
 vec2 uv=coord+vec2(.020*gust,-.021*gust-.007*sin(time*4.+coord.y*28.))*ends*locks*wind*sweptHair;
 vec3 fiberMap=texture2D(fibers,uv).rgb;
 float strand=sin(uv.x*26.+uv.y*8.5+1.8*sin(uv.y*15.));
 float breeze=sin(time*1.58+uv.y*11.+strand)+.39*sin(time*2.7+uv.y*14.-strand);
 uv-=vec2(.00265*breeze,.00064*sin(time*1.8+uv.x*17.))*fiberMap.b*wind*(1.-sweptHair);
 // Offset nearer surfaces against the city as the viewpoint crosses the portrait.
 float measured=texture2D(elevation,coord).r;
 uv-=pointer*vec2(.007,.0035)*measured*hover;
 vec4 base=texture2D(paint,uv);
 float beam=.45;
 if(base.a<.002)discard;
 vec3 surf=texture2D(surface,uv).rgb,region=texture2D(masks,uv).rgb;
 vec2 xy=surf.rg*2.-1.;vec3 n=normalize(vec3(xy,sqrt(max(.001,1.-dot(xy,xy)))));
 float rough=surf.b,depth=region.r,glass=region.b;
 vec3 light=normalize(vec3(pointer.x*1.6,.38+pointer.y*1.05,.67));
 vec3 neutral=normalize(vec3(0.,.38,.71)),view=vec3(0.,0.,1.);
 float shade=dot(n,light)-dot(n,neutral);
 vec3 outColor=base.rgb*(1.+hover*shade*(.41+.14*depth));
 float raised=texture2D(masks,uv+light.xy*.021).r-depth;
 outColor*=1.-hover*.10*smoothstep(.012,.085,raised);
 vec3 reflected=reflect(-light,n);vec3 ref0=reflect(-neutral,n);
 float exponent=mix(125.,10.,rough);
 float glint=pow(max(0.,dot(reflected,view)),exponent);
 float resting=pow(max(0.,dot(ref0,view)),exponent);
 float gloss=(1.-rough)*(.025+.115*glass+.032*region.g);
 outColor+=keyColor*(glint-resting*.38)*gloss*hover;
 float strip=exp(-pow((reflected.x+.14+reflected.y*.22)/(.065+.21*rough),2.))*smoothstep(-.25,.65,reflected.z);
 outColor+=keyColor*strip*(.013+.115*glass+.012*region.g)*hover;
 float edge=pow(1.-n.z,2.)*max(0.,dot(n,-light));
 outColor+=rimColor*edge*.12*hover;
 // A soft sky source lifts the face at rest. The grazing strip stays on the lens, hair and collar.
 vec3 skylight=normalize(vec3(.49,.64,.65));
 float hair=fiberMap.b*base.a;
 float cheek=smoothstep(.40,.78,depth)*(1.-glass)*(1.-hair);
 float sky=max(dot(n,skylight),0.);
 float accent=.91+.09*sin(time*.41+uv.x*2.);
 outColor+=rimColor*(.016+.044*sky)*(.66*cheek+.40*hair+.27*glass);
 // Soft street bounce opens the shadow cheek, with a warm-to-cool falloff
 // across the measured face normals. Preserve the blacks in the hair and visor.
 float opposite=1.-smoothstep(.38,.64,uv.x);
 float reflectedSky=clamp(dot(n,normalize(vec3(-.66,.23,.66))),0.,1.);
 outColor+=rimColor*(.014+.032*reflectedSky)*cheek*opposite;
 vec2 towardSky=vec2(.0048,.0036);
 float contour=max(0.,base.a-texture2D(paint,uv+towardSky).a);
 float softEdge=max(0.,base.a-texture2D(paint,uv+towardSky*3.2).a);
 vec3 backlight=mix(rimColor,keyColor,smoothstep(.37,.64,uv.x));
 outColor+=backlight*(.26*contour+.075*softEdge)*(.32+.68*uv.y)*accent;
 // Two long sources follow measured fiber flow. The lobe travels across the locks as the eye moves.
 float angle=.5*atan(fiberMap.g*2.-1.,fiberMap.r*2.-1.);
 vec3 tangent=normalize(vec3(cos(angle),-sin(angle),-.76*dot(n.xy,vec2(cos(angle),-sin(angle)))));
 vec3 warmHalf=normalize(vec3(-.67+pointer.x*.65,.87+pointer.y*.23,1.18));
 vec3 coolHalf=normalize(vec3(.91+pointer.x*.48,.61+pointer.y*.19,1.05));
 float copper=exp(-pow((abs(dot(tangent,warmHalf))-.29)*3.1,2.));
 float silver=exp(-pow((abs(dot(tangent,coolHalf))-.24)*3.9,2.));
 float grain=smoothstep(.008,.34,dot(base.rgb,vec3(.24,.53,.23)));
 float lampDrift=wind*.035*sin(time*.57);
 float warmReach=exp(-pow((uv.x-.32-.07*pointer.x-lampDrift)/.15,2.));
 float coolReach=exp(-pow((uv.x-.63-.09*pointer.x+lampDrift*.55)/.18,2.));
 float crown=smoothstep(.54,.94,uv.y);
 outColor+=hair*(grain*.80+.20)*(.60+.40*crown)*(keyColor*warmReach*(.105+.34*copper)+rimColor*coolReach*(.095+.39*silver));
 float comb=exp(-pow((uv.y-.782-.12*abs(uv.x-.5)-.044*pointer.y-lampDrift)/.065,2.));
 outColor+=hair*comb*(.03+.12*grain)*mix(keyColor,rimColor,smoothstep(.32,.65,uv.x));
 outColor+=hair*softEdge*vec3(.28,.23,.18)+keyColor*.038*beam*sky*(1.-glass);
 // Grazing sunlight separates individual locks from the buildings. Modulate it by
 // the recorded strand contrast so the highlight keeps the texture of the cutout.
 float fibersLit=smoothstep(.018,.24,dot(base.rgb,vec3(.26,.55,.19)));
 float sunward=smoothstep(.42,.75,uv.x)*(.35+.65*crown);
 float strandSheen=hair*sunward*(.14+.86*fibersLit)*(.30+.70*silver);
 outColor+=keyColor*(.16*strandSheen+.052*cheek*max(0.,n.x)*sky);

 gl_FragColor=vec4(outColor,base.a);
}`;
