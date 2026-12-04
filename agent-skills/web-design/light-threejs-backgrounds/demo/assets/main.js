import {mountCity} from './city.js';
mountCity(document.querySelector('canvas'));
const button=document.querySelector('button');
button.onclick=()=>{
 const raw=document.body.classList.toggle('raw');
 button.textContent=raw?'Restore contrast':'Compare lighting';
};
