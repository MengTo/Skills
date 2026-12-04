import {mountPaintedDrawings} from './painted-drawings.js';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
for(const section of document.querySelectorAll('section')){
 let stop;
 const replay=section.querySelector('button');
 function begin(){
   stop?.();
   stop=mountPaintedDrawings(section);
   replay.disabled=motion.matches;
   replay.textContent=motion.matches?'Reduced motion':'Replay ink';
 }
 replay.onclick=begin;
 motion.addEventListener('change',begin);
 begin();
}
