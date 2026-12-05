const ease=(v,a,b)=>{const x=Math.min(1,Math.max(0,(v-a)/(b-a)));return x*x*(3-2*x)};

// The operator can interrupt the automatic pass by turning the figure.
// All phases share a clock so the eyes track the leading edge of the reveal.
export function scanPose(t,still=false){
  const phase=still?5.05:t;
  const wipe=ease(phase,1.26,2.54);
  // Both ends of the pass land on a still frame. The engraving starts just
  // behind the beam and recedes before the glass folds back into its lip.
  const detail=Math.min(1,Math.max(0,(phase-1.59)/1.25),Math.max(0,(7.36-phase)/.62));
  return {
    turn:still?0:ease(phase,0,.92)*(1-ease(phase,3.46,4.65)),
    beam:still?0:ease(phase,.54,.94)*(1-ease(phase,2.34,2.54)),
    width:ease(phase,.92,1.43)*(1-ease(phase,7.32,7.81)),
    reveal:wipe*(1-ease(phase,6.96,7.58)),
    alpha:ease(phase,.85,1.06)*(1-ease(phase,7.34,7.81)),
    angle:(-.94+1.56*ease(phase,1.73,3.24))*(1-ease(phase,3.24,4.68)),
    detail,
    sweep:1-wipe
  };
}
// A quick look left leads the light. The glass, its labels and the contact
// line all follow the same clock, even when rendering skips a frame.
export function pickerPose(t,still=false){
  const phase=still?2:Math.max(0,t);
  const reveal=ease(phase,.24,1.04);
  return {
    picker:true,alpha:0,width:ease(phase,.14,.34),reveal,sweep:1-reveal,
    turn:ease(phase,0,.30)*(1-ease(phase,1.03,1.57)),
    beam:ease(phase,.14,.29)*(1-ease(phase,.90,1.04)),
    arrival:Math.min(1.25,phase)
  };
}

const repeat=10,finish=7.86;
export function scanCycle(){
  let elapsed=-4.3,requested=false,paused=false;
  return {
    request(){requested=true},
    tick(dt,blocked,reduced,held=false){
      if(blocked){elapsed=-6;requested=false;paused=false;return null}
      if(reduced){
        if(requested)paused=!paused;
        requested=false;elapsed=-6;
        return paused?scanPose(0,true):null;
      }
      paused=false;
      if(requested&&elapsed<0)elapsed=0;
      // Queue a replay during the exit instead of cutting the last frames.
      requested=requested&&!held&&elapsed>=6.74;
      // A late hover reverses the closing stroke instead of popping open.
      // In the fully settled interval all poses are identical.
      if(held&&elapsed>6.74)elapsed=Math.max(6.74,elapsed-1.5*dt);
      else elapsed=held?Math.min(elapsed+dt,5.05):elapsed+dt;
      if(elapsed>=finish){
        // Preserve the fractional frame at the boundary to avoid clock drift.
        elapsed=requested?0:(elapsed-finish)%repeat+finish-repeat;requested=false;
      }
      return elapsed<0?null:scanPose(elapsed);
    }
  };
}

// The lower-right button is the anchor. Keep the readout clear of its hit area.
export function scanBounds(view,button,target){
  const w=Math.min(488,Math.max(318,view.x*.38),view.x*.89,view.y*.548);
  const h=w*.505;
  const right=button.x+button.z,base=button.y+button.w+Math.min(20,view.y*.02);
  return target.set(right-w*.5,base+.5*h,w,h);
}

export function scanExposure(dt,widthDelta,revealDelta){
  if(!(dt>0))return [0,0,0];
  const duration=Math.min(4,.038/dt);
  const limit=v=>Math.max(-.096,Math.min(.096,v*duration));
  return [limit(widthDelta),limit(revealDelta),duration];
}
