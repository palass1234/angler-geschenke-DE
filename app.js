const savedKey = 'uferpost.gemerkt.v1';
const count = document.querySelector('[data-count]');
const buttons = [...document.querySelectorAll('[data-save]')];
const list = document.querySelector('[data-saved-list]');
const status = document.createElement('span');
status.className = 'status';
status.setAttribute('role','status');
document.body.append(status);
let timer;

function announce(message) {
  status.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(()=>{ status.textContent = ''; }, 2500);
}
function getSaved() {
  try {
    const ids = JSON.parse(localStorage.getItem(savedKey) || '[]');
    const saved = new Map();
    if (Array.isArray(ids)) {
      for (const entry of ids) {
        if (!Array.isArray(entry) || entry.length !== 2) continue;
        const [id, path] = entry;
        if (typeof id !== 'string' || typeof path !== 'string') continue;
        const url = new URL(path, location.origin);
        if (url.origin === location.origin && url.pathname === '/geschenkideen/'+id) saved.set(id,url.pathname+url.search);
      }
    }
    return saved;
  } catch { return new Map(); }
}
function refreshSaved() {
  const saved = getSaved();
  count.textContent = saved.size;
  buttons.forEach(button=>{
    const active = saved.has(button.dataset.save);
    button.hidden = false;
    button.setAttribute('aria-pressed',String(active));
    button.setAttribute('aria-label',(active?'Von der Merkliste entfernen: ':'Merken: ')+button.dataset.name);
  });
  if (list) {
    list.hidden = false;
    const tiles = [...list.querySelectorAll('[data-gift]')];
    tiles.forEach(tile=>{
      const path = saved.get(tile.dataset.gift);
      tile.hidden = !path;
      if (path) tile.querySelectorAll('a').forEach(link=>{link.href = path;});
    });
    document.querySelector('#empty').hidden = tiles.some(tile=>!tile.hidden);
  }
}
buttons.forEach(button=>button.addEventListener('click',()=>{
  const saved = getSaved();
  const id = button.dataset.save;
  const remove = saved.has(id);
  if (remove) saved.delete(id);
  else saved.set(id,button.dataset.saveUrl);
  try { localStorage.setItem(savedKey, JSON.stringify([...saved])); }
  catch { announce('Dein Browser konnte die Merkliste nicht speichern.'); return; }
  refreshSaved();
  if (list && remove) (list.querySelector('article:not([hidden]) button') || document.querySelector('#empty a'))?.focus();
  announce(remove?'Idee aus der Merkliste entfernt.':'Idee für später gemerkt.');
}));
refreshSaved();
window.addEventListener('storage', refreshSaved);
window.addEventListener('pageshow', refreshSaved);

const turn = document.querySelector('.turn');
if (turn) {
  turn.hidden = false;
  turn.addEventListener('click',()=>{
    const card = document.querySelector('.postcard');
    const back = card.querySelector('.post-back');
    const open = back.hidden;
    back.hidden = !open;
    card.querySelector('.post-art>img').hidden = open;
    card.classList.toggle('turned',open);
    turn.setAttribute('aria-expanded',String(open));
    turn.querySelector('span').textContent = open?'Bild ansehen':'Karte wenden';
  });
}
const printButton = document.querySelector('[data-print]');
if (printButton) {
  const fields = [...document.querySelectorAll('[data-out]')].map(output=>[document.getElementById(output.dataset.out),output]);
  function updateCard() {
    fields.forEach(([field,output])=>{output.textContent = field.value;});
  }
  fields.forEach(([field])=>field.addEventListener('input',updateCard));
  window.addEventListener('beforeprint',updateCard);
  window.addEventListener('pageshow',updateCard);
  printButton.hidden = false;
  printButton.addEventListener('click',()=>{updateCard();window.print();});
}
