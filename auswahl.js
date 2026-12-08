import {makeWind} from './wind.js';

const scene=document.querySelector('#scene');
const paper=document.querySelector('#paper');
const overview=document.querySelector('#overview');
const choices=[...document.querySelectorAll('[data-angler]')];
const centers=[.185,.507,.85];
let selected=null;

function frame() {
  const w=scene.clientWidth, h=scene.clientHeight;
  const zoom=selected===null?1:(w<650?2.45:1.75);
  const width=Math.max(w,h*1.5)*zoom;
  const height=width/1.5;
  const cx = selected === null ? .5 : centers[selected];
  const overviewY = -Math.min((height-h)*.16,width*.014);
  const x=Math.max(w-width,Math.min(0,w*.5-width*cx));
  const y=selected===null?overviewY:Math.max(h-height,Math.min(0,h*.48-height*.395));
  paper.style.transform='translate('+x+'px,'+y+'px) scale('+width/w+')';
}
function select(index) {
  selected=index;
  scene.classList.toggle('focused',index!==null);
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  overview.hidden=index===null;
  frame();
}
choices.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
paper.addEventListener('click',event=>{
  if(selected!==null) return;
  const rect=paper.getBoundingClientRect();
  const fraction=(event.clientX-rect.left)/rect.width;
  select(Math.max(0,Math.min(2,Math.floor(fraction*3))));
});
function showAll() {
  if(selected===null) return;
  const previous=selected;
  select(null);
  choices[previous].focus({preventScroll:true});
}
overview.addEventListener('click',showAll);
document.addEventListener('keydown',event=>{if(event.key==='Escape') showAll();});
new ResizeObserver(frame).observe(scene);
frame();
requestAnimationFrame(()=>paper.classList.add('ready'));

const toggle=document.querySelector('#wind');
const portrait=document.querySelector('#portrait');
const still=portrait.src;
const cutouts=document.querySelector('#cutouts');
const preference=matchMedia('(prefers-reduced-motion: reduce)');
let paused=preference.matches;
let animation, clock=0, last=0, request=0;

function tick(now) {
  if(last) clock+=Math.min(.1,(now-last)/1000);
  last=now;
  animation.draw(clock);
  request=requestAnimationFrame(tick);
}
function displayWind() {
  cancelAnimationFrame(request);
  last=0;
  if(!animation) return;
  const label=paused?'Wind starten':'Wind pausieren';
  toggle.setAttribute('aria-label',label);
  toggle.title=label;
  toggle.querySelector('.wind-label').textContent=label;
  toggle.toggleAttribute('data-paused',paused);
  if(!paused && !document.hidden) request=requestAnimationFrame(tick);
}
toggle.addEventListener('click',()=>{paused=!paused;displayWind();});
preference.addEventListener('change',()=>{paused=preference.matches;displayWind();});
document.addEventListener('visibilitychange',displayWind);
cutouts.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  cancelAnimationFrame(request);
  animation=null;
  portrait.src=still;
  toggle.hidden=true;
});
cutouts.addEventListener('webglcontextrestored',start);
async function start() {
  try {
    animation=await makeWind(cutouts);
    animation.draw(clock);
    portrait.src=animation.base.src;
    toggle.hidden=false;
    displayWind();
  } catch {
    portrait.src=still;
    toggle.hidden=true;
  }
}
start();
