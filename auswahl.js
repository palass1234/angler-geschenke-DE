import {makeWind} from './wind.js?v=mobile-u18-1';
import {makePaperWorld} from './papierwelt.js?v=mobile-u18-1';
import {etappen, profile} from './etappen.js?v=mobile-u18-1';

const picker = document.querySelector('#auswahl');
const scene = document.querySelector('#scene');
const paper = document.querySelector('#paper');
const journey = document.querySelector('#angeltag');
const choices = [...picker.querySelectorAll('[data-angler]')];
const figures = [...paper.querySelectorAll('[data-figur]')];
const phases = [...journey.querySelectorAll('.etappen a')];
const heading = document.querySelector('#etappen-titel');
const illustration = document.querySelector('#etappen-bild');
const ideas = document.querySelector('#gegenstaende');
const next = document.querySelector('#weiter');
const paperWorldQuery = matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)');
const world = paperWorldQuery.matches ? makePaperWorld(document.querySelector('#welt')) : null;
let selected = null;

function highlight(index) {
  figures.forEach((figure, i) => figure.classList.toggle('beleuchtet', i === index));
  choices.forEach((button, i) => button.classList.toggle('beleuchtet', i === index));
}

function address(index, phase) {
  return '#angeltag/' + profile[index].id + '/' + etappen[phase];
}

choices.forEach((button, index) => {
  const figure = figures[index];
  [button, figure].forEach(target => {
    target.addEventListener('pointerenter', () => highlight(index));
    target.addEventListener('pointerleave', () => highlight(null));
    target.addEventListener('click', () => { location.hash = address(index, 0); });
  });
  button.addEventListener('focus', () => highlight(index));
  button.addEventListener('blur', () => highlight(null));
});

function route() {
  const [section, person, moment] = location.hash.slice(1).split('/');
  const index = profile.findIndex(entry => entry.id === person);
  const phase = etappen.indexOf(moment);
  if (section === 'angeltag' && index === 0 && phase >= 0 && world && paperWorldQuery.matches) {
    selected = 0;
    picker.hidden = true;
    journey.hidden = true;
    highlight(null);
    try {
      world.show(phase);
      return;
    } catch (error) {
      console.error('Die Papierwelt konnte nicht gestartet werden. Die stabile Ansicht wird verwendet.', error);
    }
  }
  world?.hide();
  if (section !== 'angeltag' || index < 0 || phase < 0) {
    const previous = selected;
    selected = null;
    picker.hidden = false;
    journey.hidden = true;
    if (previous !== null && (!location.hash || section === 'auswahl')) {
      choices[previous].focus({preventScroll: true});
      picker.scrollIntoView({block: 'start'});
    }
    return;
  }

  selected = index;
  const angler = profile[index];
  const story = angler.momente[phase];
  highlight(null);
  document.querySelector('#profil-name').textContent = angler.name;
  phases.forEach((link, i) => {
    link.href = address(index, i);
    if (i === phase) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
  illustration.src = '/assets/' + story.bild + '.webp';
  illustration.alt = story.alt;
  heading.textContent = story.titel;
  document.querySelector('#moment-text').textContent = story.text;
  ideas.replaceChildren(...story.ideen.flatMap(([name, reason]) => {
    const item = document.createElement('dt');
    const description = document.createElement('dd');
    item.textContent = name;
    description.textContent = reason;
    return [item, description];
  }));
  const last = phase === etappen.length - 1;
  next.href = last ? '#auswahl' : address(index, phase + 1);
  next.textContent = last ? 'Zur Anglerauswahl' : (phase === 0 ? 'Weiter ans Wasser' : 'Mit nach Hause');
  picker.hidden = true;
  journey.hidden = false;
  heading.focus({preventScroll: true});
  journey.scrollIntoView({block: 'start'});
}

window.addEventListener('hashchange', route);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && selected !== null) location.hash = 'auswahl';
});

function frame() {
  const w = scene.clientWidth, h = scene.clientHeight;
  if (!w) return;
  const width = Math.max(w, h * 1.5);
  const y = -Math.min((width / 1.5 - h) * .16, width * .014);
  paper.style.transform = 'translate(' + (w - width) / 2 + 'px,' + y + 'px) scale(' + width / w + ')';
}
new ResizeObserver(frame).observe(scene);
frame();
route();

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
  toggle.hidden=picker.hidden;
  const label=paused?'Wind starten':'Wind pausieren';
  toggle.setAttribute('aria-label',label);
  toggle.title=label;
  toggle.querySelector('.wind-label').textContent=label;
  toggle.toggleAttribute('data-paused',paused);
  if(!paused && !document.hidden && !picker.hidden) request=requestAnimationFrame(tick);
}
toggle.addEventListener('click',()=>{paused=!paused;displayWind();});
preference.addEventListener('change',()=>{paused=preference.matches;displayWind();});
document.addEventListener('visibilitychange',displayWind);
window.addEventListener('hashchange',displayWind);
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
    toggle.hidden=picker.hidden;
    displayWind();
  } catch {
    portrait.src=still;
    toggle.hidden=true;
  }
}
start();
