const tau = Math.PI * 2;
const clamp = n => Math.min(1, Math.max(0, n));
const ease = n => { const t = clamp(n); return t*t*(3-2*t); };

function sampleMap(image, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.drawImage(image, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size).data;
}

export function portraitStudy(photo, elevation) {
  const size = 160, pixels = sampleMap(photo, size);
  const height = elevation && sampleMap(elevation, size);
  const index = (x,y) => 4*(Math.min(size-1, Math.floor(clamp(y)*size))*size + Math.min(size-1, Math.floor(clamp(x)*size)));
  const solid = (x,y) => x>=0 && x<1 && y>=0 && y<1 && pixels[index(x,y)+3]>145;
  const points = [], links = [], cells = new Map();
  // Invert the hover shader's triangular lattice so the released nodes start on its wires.
  for (let row=1; row<37; row++) {
    const sheetY=row/36.4;
    for (let col=0; col<65; col++) {
      const sheetX=(col-sheetY*21)/42;
      let x=sheetX, y=sheetY;
      for (let step=0; step<4; step++) {
        const depth=height ? height[index(x,1-y)]/255 : 0;
        const dome=ease((y-.19)/.24)*(.76-depth);
        x+=.8*(sheetX-x-.041*depth-.014*Math.sin(y*10)-.32*(x-.51)*dome);
        y+=.8*(sheetY-y+.053*depth-.28*(y-.54)*dome);
      }
      y=1-y;
      if (!solid(x,y)) continue;
      const key=row*72+col;
      const node={x,y,seed:((col*73+row*137)%251)/251};
      for (const previous of [key-1,key-72,key-73]) {
        const neighbor=cells.get(previous);
        if (neighbor && solid((x+neighbor.x)/2,(y+neighbor.y)/2)) links.push([node,neighbor]);
      }
      cells.set(key,node);points.push(node);
    }
  }
  return {solid,points,links};
}
export function drawImpact(ctx,study,hit,t,w,h){
    const radius=.54*(1-Math.pow(1-t,1.72)), band=.058+.027*t;
    const fade=1-ease((t-.58)/.42);
    for (const n of study.points) {
      const dx=n.x-hit.x,dy=n.y-hit.y,dist=Math.hypot(dx,dy),delta=dist-radius;
      const front=1-ease(Math.abs(delta)/band);
      n.shock=front*fade;
      n.light=fade*Math.max(front,(1-ease(dist/.16))*(1-ease(t/.29)));
      const travel=n.shock*(.026+.025*n.seed)/Math.max(.008,dist);
      const side=(n.seed-.5)*.58;
      n.px=(n.x+(dx-dy*side)*travel)*w;n.py=(n.y+(dy+dx*side)*travel)*h;
    }
    // Batch similarly lit marks into paths to keep a touch ripple to a few dozen draw calls.
    const levels=12;
    const wires=Array.from({length:levels},()=>new Path2D());
    const dots=Array.from({length:levels},()=>new Path2D());
    const fringes=Array.from({length:levels},()=>new Path2D());
    for (const [a,b] of study.links) {
      const level=Math.round((a.light+b.light)*.5*(levels-1));
      if (!level) continue;
      const gap=Math.max(a.shock,b.shock)*.34;
      const dx=b.px-a.px,dy=b.py-a.py;
      wires[level].moveTo(a.px+dx*gap,a.py+dy*gap);
      wires[level].lineTo(b.px-dx*gap,b.py-dy*gap);
    }
    for (const n of study.points) {
      const level=Math.round(n.light*(levels-1));
      if (!level) continue;
      const r=Math.max(1.15,w*.0021)*(.72+.5*n.seed+.30*n.shock);
      const fringeX=n.px+r*n.shock*1.45;
      fringes[level].moveTo(fringeX+r,n.py);fringes[level].arc(fringeX,n.py,r,0,tau);
      dots[level].moveTo(n.px+r,n.py);dots[level].arc(n.px,n.py,r,0,tau);
    }
    ctx.globalCompositeOperation='overlay';
    ctx.lineWidth=Math.max(.8,w*.001);ctx.strokeStyle='#b1d6d7';
    for (let level=1;level<levels;level++) {
      const light=level/(levels-1);
      ctx.globalAlpha=light*.82;ctx.stroke(wires[level]);
      ctx.globalAlpha=light*.64;ctx.fillStyle='#65c9d0';ctx.fill(fringes[level]);
      ctx.globalAlpha=light;ctx.fillStyle='#ffcf99';ctx.fill(dots[level]);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
