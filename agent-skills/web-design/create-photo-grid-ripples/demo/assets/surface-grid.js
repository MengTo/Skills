// Shared by the portraits and the object pass. Distances are in backing pixels,
// so even the fine third-interval dots stay round at oblique angles.
export const surfaceGrid=`
vec3 overlayInk(vec3 base,vec3 pigment){
  return mix(2.*base*pigment,1.-2.*(1.-base)*(1.-pigment),step(vec3(.5),base));
}
void gridDistances(vec2 cell,out float edge,out float node,out float grain){
  vec3 lanes=vec3(cell,cell.x-cell.y);
  vec3 pixel=max(fwidth(lanes),vec3(.001));
  vec3 dist=abs(fract(lanes+.5)-.5)/pixel;
  edge=min(min(dist.x,dist.y),dist.z);
  node=length((fract(cell+.5)-.5)/pixel.xy);
  grain=length((fract(cell*3.+.5)-.5)/(3.*pixel.xy));
}`;
