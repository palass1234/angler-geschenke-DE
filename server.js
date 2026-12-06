const { createServer } = require('node:http');
const { readFileSync, readdirSync } = require('node:fs');
const { join, extname } = require('node:path');
const { gifts, budgets, recipients } = require('./gifts');

const day = require('./angeltag');

const root = 'https://angler-geschenke.de';
const template = readFileSync(join(__dirname, 'index.html'), 'utf8');
const mark = '<img src="/assets/mark.svg" alt="" width="33" height="38">';
const paths = {
  bookmark: '<path d="M6 3.5h12v17l-6-4-6 4z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  flip: '<path d="M4 8.5a8.5 8.5 0 1 1 0 7M4 3v6h6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  print: '<path d="M7 8V3h10v5M7 17H3V9h18v8h-4M7 14h10v7H7z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
};
function icon(name) {
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page({title, description, path, body, noindex = false, art = 'see'}) {
  const url = root + path;
  const meta = `<link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:locale" content="de_DE"><meta property="og:site_name" content="Uferpost"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${root}/assets/${art}.webp">${noindex ? '<meta name="robots" content="noindex,follow">' : ''}`;
  const values = { title:esc(title), description:esc(description), meta, main:body, mark, bookmark:icon('bookmark') };
  return template.replace(/{{(\w+)}}/g, (_, key) => values[key]);
}
function giftUrl(gift, budget, who) {
  const qs = new URLSearchParams();
  if (budget) qs.set('budget', budget);
  if (who) qs.set('fuer', who);
  return '/geschenkideen/' + gift.slug + (qs.size ? '?' + qs : '');
}
function photo(gift, lazy = true) {
  return `<img src="/assets/${gift.image}.webp" width="640" height="640" alt="${esc(gift.alt)}" ${lazy ? 'loading="lazy"' : ''}>`;
}
function saveButton(gift, url = giftUrl(gift)) {
  return `<button hidden class="save" type="button" data-save="${gift.slug}" data-name="${gift.short}" data-save-url="${esc(url)}" aria-label="Merken: ${gift.short}" aria-pressed="false">${icon('bookmark')}</button>`;
}
function tile(gift) {
  return `<article class="tile" data-gift="${gift.slug}"><div class="tile-art"><a tabindex="-1" aria-hidden="true" href="${giftUrl(gift)}">${photo(gift)}</a>${saveButton(gift)}</div><div class="tile-copy"><small class="eyebrow">${gift.theme}</small><h3><a href="${giftUrl(gift)}">${gift.short}<span aria-hidden="true"> ↗</span></a></h3><p>${gift.scene}</p></div></article>`;
}
function home() {
  const body = `<div class="hero-shell"><section class="wrap hero"><div class="hero-copy"><p class="eyebrow kicker"><i></i> Geschenke für Angler</p><h1>Sein Herz schlägt<br><em>fürs Wasser.</em></h1><p class="lead">Du weißt, wie er strahlt, wenn er vom Angeln erzählt. Finde ein Geschenk, das genau dieses Gefühl trifft.</p><a class="button primary" href="/auswahl_deines_anglers">Gemeinsam ans Ufer ${icon('arrow')}</a><p class="micro">Lieber direkt zu den Ideen? <a class="home-finder" href="/geschenkefinder">Zum Geschenkefinder →</a></p></div>
  <div class="postcard-wrap"><figure class="postcard" id="postkarte"><div class="post-art"><img fetchpriority="high" src="/assets/see.webp" width="1536" height="1024" alt="Illustrierte Uferpostkarte mit einem Angler im Ruderboot vor der aufgehenden Sonne"><div class="post-back" hidden><span class="eyebrow">Post vom Wasser</span><p>„Hier müsste man mal zusammen sitzen. Nur du, ich und eine Kanne Kaffee.“</p><a href="/geschenkideen/zeit-am-wasser">Einen Tag am See schenken ↗</a></div></div><figcaption><span>Grüße vom Wasser</span><button hidden class="turn" type="button" aria-controls="postkarte" aria-expanded="false">${icon('flip')} <span>Karte wenden</span></button></figcaption></figure></div></section></div>
  <section class="wrap collection" id="ideen"><div class="section-top"><div><p class="eyebrow kicker"><i></i> Die Geschenkideen</p><h2>Was macht ihn <em>aus?</em></h2></div><p>Vier kleine Beobachtungen. Wähle die, bei der du sofort an ihn denkst.</p></div><div class="tiles">${gifts.map(tile).join('')}</div></section>`;
  return page({title:'Geschenke für Angler – persönliche Ideen & Geschenkefinder | Uferpost',description:'Finde ein persönliches Angelgeschenk für deinen Mann, Sohn oder Freund. Drei einfache Fragen führen zu einer Idee für dein Budget und einer Karte zum Ausdrucken.',path:'/',body});
}
function finder(params) {
  const gift = gifts.find(item=>item.slug === params.get('moment'));
  const who = Object.hasOwn(recipients, params.get('fuer')) ? params.get('fuer') : '';
  const step = !gift ? 1 : !who ? 2 : 3;
  const base = '/geschenkefinder';
  const momentUrl = gift ? base + '?moment=' + gift.slug : base;
  const back = step === 1 ? '/' : step === 2 ? base : momentUrl;
  const titles = ['Woran denkst du bei ihm?', 'Für wen ist das Geschenk?', 'Was möchtest du ausgeben?'];
  const help = ['Wähle die Szene, die am ehesten zu ihm passt.', 'So bekommt deine Karte den passenden Ton.', 'Das Budget gilt für die ganze Geschenkidee.'];
  let options;
  if (step === 1) options = gifts.map(g=>[g.scene,base+'?moment='+g.slug,g]);
  if (step === 2) options = Object.entries(recipients).map(([id, [label]])=>[label,momentUrl+'&amp;fuer='+id]);
  if (step === 3) options = Object.entries(budgets).map(([id,label])=>[label,giftUrl(gift,id,who)]);
  const body = `<section class="wrap finder"><a class="back" href="${back}">${icon('back')} ${step===1?'Zur Startseite':'Eine Frage zurück'}</a><div class="finder-layout"><div><p class="eyebrow kicker"><i></i> Geschenkefinder · Frage ${step} von 3</p><div class="progress" aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=step?'on':''}"></i>`).join('')}</div><h1>${titles[step-1]}</h1><p class="lead">${help[step-1]}</p><div class="answers">${options.map(([label,href,g])=>`<a href="${href}">${g?photo(g,false):''}<span>${label}</span>${icon('arrow')}</a>`).join('')}</div></div><aside class="finder-print"><img src="/assets/${gift?gift.image:'see'}.webp" alt="${gift?gift.alt:'Angler im Boot bei Sonnenaufgang'}"><span>${gift?gift.theme:'Ein Morgen am Wasser'}</span></aside></div></section>`;
  return page({title:'Geschenkefinder für Angler | Uferpost',description:'Beantworte drei kurze Fragen und entdecke ein persönliches Geschenk für seinen nächsten Tag am Wasser.',path:base,body,noindex:step>1});
}
function detail(gift, params) {
  const budget = Object.hasOwn(budgets,params.get('budget')) ? params.get('budget') : 'mittel';
  const who = Object.hasOwn(recipients,params.get('fuer')) ? params.get('fuer') : '';
  const [title,pitch,plan,wrap,label,link] = gift.choices[budget];
  const scene = day.stateFrom(params);
  const sceneBack = scene ? day.sceneUrl(scene) : '/#ideen';
  function budgetUrl(id) {
    const target = new URL(giftUrl(gift,id,who), root);
    if (scene) day.paramsFor(scene).forEach((value,key) => target.searchParams.set(key,value));
    return esc(target.pathname + target.search);
  }
  const body = `<section class="wrap detail"><a class="back" href="${esc(sceneBack)}">${icon('back')} ${scene ? 'Zurück ans Ufer' : 'Alle Geschenkideen'}</a><div class="detail-grid"><div class="detail-art">${photo(gift,false)}${saveButton(gift,giftUrl(gift,budget,who))}</div><div class="detail-copy"><p class="eyebrow kicker"><i></i> ${gift.theme}</p><h1>${gift.short}</h1><p class="lead">${gift.intro}</p><p class="budget-title" id="budget-label">Dein Geschenkbudget</p><nav class="budget" aria-labelledby="budget-label">${Object.entries(budgets).map(([id,name])=>`<a ${id===budget?'aria-current="true"':''} href="${budgetUrl(id)}">${name}</a>`).join('')}</nav><h2>${title}</h2><p>${pitch}</p><a class="text-link" href="#geschenkplan">So setzt du die Idee um ↓</a></div></div>
  <div class="guide" id="geschenkplan"><div><p class="eyebrow kicker"><i></i> Dein Geschenkplan</p><h2>Von der Idee <br><em>zum Geschenk.</em></h2></div><div><h3>Das brauchst du</h3><p>${plan}</p><h3>So überreichst du es</h3><p>${wrap}</p>${link?`<a class="text-link" href="${link}">${label} ↗</a>`:''}</div></div>
  <section class="stationery" id="grusskarte"><div class="write"><p class="eyebrow kicker"><i></i> Deine Uferpost</p><h2>Ein paar Worte <em>von dir.</em></h2><p>Hier kannst du deinen Gruß direkt auf die Karte schreiben und sie zum Geschenk legen.</p><label for="greeting">Anrede</label><input id="greeting" maxlength="60" value="${who?recipients[who][1]:'Für dich'}"><label for="message">Deine Nachricht</label><textarea id="message" rows="4" maxlength="320">${gift.note}</textarea><label for="signature">Dein Name</label><input id="signature" maxlength="45" placeholder="Unterschrift"><button type="button" hidden class="button primary" data-print>${icon('print')} Karte drucken</button><noscript><p>Zum Drucken verwende die Druckfunktion deines Browsers. Du kannst die Karte auch von Hand ergänzen.</p></noscript></div>
  <div class="letter"><div class="letter-top"><span>Uferpost.</span><img src="/assets/${gift.image}.webp" alt=""></div><div class="letter-content"><b data-out="greeting">${who?recipients[who][1]:'Für dich'}</b><p data-out="message">${gift.note}</p><i data-out="signature"></i></div><small>Vom Ufer, von Herzen.</small></div></section></section>`;
  return page({title:gift.short+' – persönliche Geschenke für Angler | Uferpost',description:gift.intro+' Drei Geschenkideen für unterschiedliche Budgets mit persönlicher Grußkarte.',path:giftUrl(gift),body,art:gift.image});
}
function saved() {
  return page({title:'Deine Merkliste | Uferpost',description:'Die Geschenkideen, die du dir auf diesem Gerät gemerkt hast.',path:'/merkliste',noindex:true,body:`<section class="wrap collection saved-page"><p class="eyebrow kicker"><i></i> Für später</p><h1>Deine <em>Merkliste.</em></h1><p class="lead">Deine gemerkten Geschenkideen auf diesem Gerät.</p><div id="empty" hidden><p>Deine Merkliste ist noch leer. Mit dem Lesezeichen an einer Idee legst du sie hier ab.</p><a class="button primary" href="/#ideen">Ideen entdecken ${icon('arrow')}</a></div><noscript>Aktiviere JavaScript, um Ideen auf diesem Gerät zu merken.</noscript><div class="tiles" data-saved-list hidden>${gifts.map(tile).join('')}</div></section>`});
}
const types = {'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const assets = new Map(['/style.css','/app.js',...readdirSync(join(__dirname,'assets')).map(name=>'/assets/'+name)].map(path=>[path,readFileSync(join(__dirname,path))]));
const sitemap = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',day.selectionPath,'/geschenkefinder',...gifts.map(g=>giftUrl(g))].map(path=>'<url><loc>'+root+path+'</loc></url>').join('')+'</urlset>';
createServer((req,res)=>{
  const send = (code,type,body,headers={})=>{
    res.writeHead(code,{'Content-Type':type,'X-Content-Type-Options':'nosniff',...headers});
    res.end(req.method==='HEAD'?undefined:body);
  };
  if (!['GET','HEAD'].includes(req.method)) return send(405,'text/plain','Methode nicht erlaubt',{Allow:'GET, HEAD'});
  let url;
  try { url = new URL(req.url,'http://localhost'); } catch { return send(400,'text/plain','Ungültige Adresse'); }
  const path = url.pathname;
  if (assets.has(path)) return send(200,types[extname(path)],assets.get(path),{'Cache-Control':'public, max-age=3600'});
  if (path==='/robots.txt') return send(200,types['.txt'],'User-agent: *\nAllow: /\nSitemap: '+root+'/sitemap.xml\n');
  if (path==='/sitemap.xml') return send(200,'application/xml; charset=utf-8',sitemap);
  let html;
  if (path==='/') html=home();
  else if (path===day.selectionPath || path===day.selectionPath+'/') {
    const age = url.searchParams.get('angler');
    html = page({title:'Wähle deinen Angler · Ein Morgen am See | Uferpost',description:'Wähle deinen Angler und begleite ihn an seinen Lieblingssee. Entdecke beim gemeinsamen Angeltag eine persönliche Geschenkidee.',path:day.selectionPath,body:day.entry(age),noindex:!!age,art:'uferplatz'});
  }
  else if (path==='/angeltag') {
    const scene = day.stateFrom(url.searchParams);
    if (!scene) return send(302,'text/plain','Zur Anglerauswahl',{Location:day.selectionPath});
    html = page({title:'Am Lieblingssee · Dein Angeltag | Uferpost',description:'Verbringt gemeinsam einen Morgen am Wasser.',path:'/angeltag',noindex:true,body:day.play(scene)});
  }
  else if (path==='/geschenkefinder') html=finder(url.searchParams);
  else if (path==='/merkliste') html=saved();
  else {
    const gift = gifts.find(g=>giftUrl(g)===path);
    if (gift) html=detail(gift,url.searchParams);
  }
  if (!html) return send(404,'text/html; charset=utf-8',page({title:'Seite nicht gefunden | Uferpost',description:'Zurück zu den Geschenkideen.',path:'/',noindex:true,body:'<section class="wrap collection"><h1>Hier ist kein Anlegesteg.</h1><a class="text-link" href="/">Zur Startseite →</a></section>'}));
  send(200,'text/html; charset=utf-8',html);
}).listen(Number(process.env.PORT || 3000),'0.0.0.0');
