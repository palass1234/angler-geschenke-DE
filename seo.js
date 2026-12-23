'use strict';
const base = 'https://angler-geschenke.de';
const hub = '/geschenkideen/';
const profiles = [
  ['son','sohn','deinen Sohn','Vom ersten Fangbuch bis zur Karte seines Lieblingssees. Finde ein Geschenk, das dazu passt, wie lange dein Sohn schon angelt und wie er ans Wasser kommt.'],
  ['partner','partner','deinen Freund oder Mann','Was erzählt er nach dem Angeln? Wähle den Satz, der nach ihm klingt, und finde Ideen für seine nächste Reise, den großen Fang oder mehr Zeit am See.'],
  ['dad','papa','Papa','Schenk Papa einen gemeinsamen Angeltag, eine Auszeit mit seinem Angelkumpel oder etwas Warmes für kalte Morgen am Wasser. Hier findest du Ideen für jeden Wunsch.'],
  ['opa','opa','Opa','Ein altes Angelfoto nachstellen, Geschichten vom See sammeln oder Opa am Ufer überraschen. Entdecke persönliche Geschenkideen, an denen die ganze Familie mitwirken kann.']
];
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json = data => '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...data}).replaceAll('<','\\u003c')+'</script>';
// Read only string arrays from the existing finder. Never run browser code on the server.
function array(source,key,end=']') {
  const marker='const '+key+'=';
  const start=source.indexOf(marker);
  if(start<0) throw Error('Missing '+key);
  const raw=source.slice(start+marker.length).trimStart();
  const stop=raw.indexOf(end);
  if(stop<0) throw Error('Incomplete '+key);
  return JSON.parse(raw.slice(0,stop+end.indexOf(']')+1).replace(/'([^'\\]*)'/g,(_,s)=>JSON.stringify(s)).replace(/,\s*\]/g,']'));
}
function list(items) {
  return {'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,...item}))};
}
module.exports=function build(source,partners) {
  const products=array(partners.replace('products =','products='),'products','];');
  const editions=new Map(array(partners.replace('redPerch = new Map(','redPerch='),'redPerch',']);'));
  function links(name) {
    const edition=editions.get(name);
    const matches=products.filter(row=>row[2].includes(name));
    let out=edition?'<a class="shop" href="https://red-perch.de/product/'+esc(edition[1])+'-das-perfekte-geschenk-fuer-angler/">Eigenwerbung · '+esc(edition[0])+' bei Red Perch ↗</a>':'';
    for(const [asin,title] of matches) out+='<a class="shop" rel="sponsored nofollow" href="https://www.amazon.de/dp/'+asin+'?tag=anglergeschen-21">Werbung · '+esc(title)+' bei Amazon ↗</a>';
    return out+(matches.length?'<small>Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.</small>':'');
  }
  const pages=new Map();
  const groups=profiles.map(([key,slug,who,description])=>{
    const labels=array(source,key+'Labels',key==='son'?']':'\n]');
    const gifts=array(source,key+'Gifts','\n]');
    if(!labels.length||labels.length!==gifts.length||gifts.some(g=>g.length!==3)) throw Error('Profil prüfen: '+key);
    return {path:hub+slug+'/',title:'Geschenke für '+who,description,labels,gifts};
  });
  const total=groups.reduce((n,g)=>n+g.gifts.flat().length,0);
  const title='Geschenke für Angler';
  const description='Finde ein persönliches Angelgeschenk für deinen Sohn, Partner, Papa oder Opa. Öffne den Geschenkfinder oder stöbere direkt in allen '+total+' Ideen.';
  const head='<meta name="description" content="'+description+'">'+json({'@type':'WebSite',name:title,url:base+'/',description,inLanguage:'de'});
  const entry=`<style>
#ideas-entry{position:fixed;z-index:4;bottom:calc(44px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);margin:0;white-space:nowrap;font:600 clamp(12px,3.6vw,15px)/36px system-ui}
#ideas-entry a{display:block;color:#ffedc8;background:#112f36;padding:0 14px;border-radius:22px;text-underline-offset:3px}
body>button[aria-expanded=true]~#ideas-entry,body:has(#route:not([hidden])) #ideas-entry{display:none}
@media(max-height:650px){body main aside{bottom:86px}}
</style><noscript><style>
body main,body>button,body #lake,body #route{display:none!important}
body{background:#112f36;color:#fff4dc;overflow:auto}
body #ideas-entry{position:static;transform:none;text-align:center;margin:20px auto}
#plain-intro{margin:12vh auto 0;padding:20px;max-width:500px;font:22px/1.5 Georgia,serif}
</style><p id="plain-intro">${description}</p></noscript><h1 id="ideas-entry"><a href="${hub}">${title} · Alle ${total} Ideen →</a></h1>`;
  // Reuse the finder's original paper illustrations, even without client JavaScript.
  const artwork=new Map();
  const previews=new Map();
  for(const set of [1,2,3,4,5,6]){
    const images=require('./assets/ideen-'+set+'.json');
    for(const [name,data] of Object.entries(images)){
      const bytes=Buffer.from(data,'base64');
      const key=require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,20);
      const url=hub+'bilder/idee-'+key+'.webp';
      artwork.set(url,bytes);
      previews.set(name,url);
    }
  }
  // The adjacent title and description already convey the idea to screen readers.
  function preview(name){
    const url=previews.get(name);
    if(!url) return '';
    return '<img class="gift-preview" src="'+url+'" alt="" width="318" height="232" loading="lazy" decoding="async">';
  }
  function illustration(key) {
    const marker=key+".src='data:image/webp;base64,";
    const i=source.indexOf(marker);
    if(i<0) return 'none';
    const url=hub+'bilder/'+key+'.webp';
    artwork.set(url,Buffer.from(source.slice(i+marker.length,source.indexOf("'",i+marker.length)),'base64'));
    return 'url("'+url+'")';
  }
  const portraits=[
    ['Mein Sohn','Für seinen ersten Fang und all die Abenteuer danach.','0% 0%','#ffdf94','#764017','-2deg'],
    ['Mein Partner','Für den Mann, der beim Angeln die Zeit vergisst.','100% 0%','#ffcfb4','#853b29','1.4deg'],
    ['Papa','Für einen Tag zu zweit, wie früher am Wasser.','0% 100%','#cbe5dc','#174f4c','-1.3deg'],
    ['Opa','Für den, der zu jedem See eine Geschichte kennt.','100% 100%','#fce4aa','#744423','2deg']
  ];
  const lakeStyle=`
*{box-sizing:border-box}
body{margin:0;color:#142f3a;background:#133e51;font:17px/1.45 system-ui;isolation:isolate;min-height:100svh;display:flex;flex-direction:column}
.scene{position:absolute;inset:0 0 auto;height:max(100svh,740px);overflow:hidden;z-index:-1;background:linear-gradient(#ffebce80,transparent 36%,transparent 62%,#133e51 100%),${illustration('bg')} 64% 0/cover no-repeat,#f7c695;animation:dawn .75s ease-out}
.scene:before,.scene:after{content:'';position:absolute;bottom:-6%;width:clamp(170px,23vw,430px);height:68%;left:-9%;background:${illustration('reed')} left bottom/contain no-repeat;filter:drop-shadow(3px 4px 5px #10273655)}
.scene:after{left:auto;right:-10%;transform:scaleX(-1) rotate(5deg);bottom:-12%}
a{color:inherit;text-underline-offset:4px}
nav{display:flex;justify-content:center;padding:20px 14px 0}
nav a{font-size:15px;font-weight:600;background:#fff7e2eb;border-radius:32px;text-decoration:none;padding:11px 20px;box-shadow:0 3px 6px #64331e29}
main{width:min(1120px,90%);margin:0 auto;text-align:center;flex:1}
header{margin:clamp(24px,5vh,68px) auto 0;text-shadow:0 1px 5px #fff4d9,0 0 22px #ffebca}
header p{font-weight:750;letter-spacing:.13em;text-transform:uppercase;font-size:clamp(12px,1.3vw,15px);margin:0}
h1,h2{font:normal clamp(40px,5.25vw,80px)/1.04 Georgia,serif;letter-spacing:-.04em;margin:12px auto;text-wrap:balance}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(12px,2vw,28px);margin:clamp(70px,13vh,170px) auto 48px;align-items:stretch}
article{min-width:0;animation:arrive .53s ease-out backwards;animation-delay:calc(.12s + var(--i)*.09s)}
article a{display:flex;height:100%;flex-direction:column;text-decoration:none;filter:drop-shadow(0 8px 7px #08233559);transition:transform .23s}
.face{display:block;position:relative;width:87%;max-width:244px;aspect-ratio:1.04;margin:0 auto -10%;background-image:${illustration('faces')};background-size:201% auto;background-position:var(--pos);background-repeat:no-repeat;transition:transform .35s}
.paper{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;padding:26px 15px 23px;transform:rotate(var(--turn));background:linear-gradient(165deg,var(--tint),#fff6de 74%);clip-path:polygon(0 3%,12% 2%,23% 3%,44% 1%,60% 2%,78% 0,87% 2%,100% 1%,99% 54%,100% 98%,78% 97%,60% 100%,38% 98%,16% 99%,0 97%,1% 55%)}
.paper:before{content:'';position:absolute;width:34%;height:17px;top:0;background:#fff5da9c;transform:rotate(-5deg);box-shadow:0 1px 3px #87602722}
h2{font-size:clamp(26px,2.55vw,37px);margin:0 0 10px}
article p{font-size:clamp(16px,1.3vw,18px);margin:0 auto 18px;max-width:23ch;text-wrap:pretty}
strong{margin-top:auto;color:var(--ink);font-size:16px;border-bottom:1px solid}
article a:focus-visible,nav a:focus-visible{outline:4px solid white;outline-offset:4px;box-shadow:0 0 0 8px #18394a}
@media(hover:hover){article a:hover{transform:translateY(-7px)}article a:hover .face{transform:scale(1.05) rotate(var(--turn))}}
footer{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 24px;color:#fff4dc;background:#113648;padding:19px 16px;font-size:15px}
@keyframes dawn{from{opacity:.55;transform:translateY(8px)}}
@keyframes arrive{from{opacity:0;transform:translateY(20px)}}
@media(max-width:900px){
main{width:min(94%,610px)}.cards{grid-template-columns:repeat(2,1fr);margin:58px auto 34px;gap:22px 12px}
.scene{height:850px;background-position:center,61% top}.scene:before,.scene:after{bottom:0;opacity:.72}
header{margin-top:24px}h1{font-size:clamp(35px,8.5vw,54px);max-width:13em}
.face{width:82%;max-width:175px}.paper{padding:21px 10px 19px}article p{font-size:16px;margin-bottom:12px}h2{font-size:clamp(23px,5.9vw,31px)}
}
@media(max-width:480px){nav{padding-top:12px}header{margin-top:19px}h1{max-width:9em}.cards{margin-top:40px}strong{font-size:15px}.scene{background-position:center,61% 0;background-size:100% 100%,auto 100%;background-color:#133e51}.paper{padding-inline:8px}}
@media(max-width:339px){.cards{grid-template-columns:1fr;max-width:245px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;
  // Redaktionelle Entwurfswerte je Idee, keine Shoppreise. Vor Freigabe prüfen.
  const traits = {p:'Persönlich', e:'Emotional', l:'Lustig', a:'Außergewöhnlich', n:'Praktisch', h:'Für jemanden, der schon alles hat'};
  const estimates = new Map([
    ['Seine erste Köderbox', [20, 'pn']],
    ['Mein erster Fang', [10, 'pe', 'diy']],
    ['Ein Tag zu zweit', [0, 'peh']],
    ['Alles fürs Rad', [40, 'n']],
    ['Seine Trinkflasche', [20, 'pn']],
    ['Ein Platz am Ufer', [30, 'n']],
    ['Ordnung für seine Ruten', [40, 'n']],
    ['Sein Lieblingssee', [20, 'pa', 'diy']],
    ['Seine besten Fänge', [20, 'pe', 'diy']],
    ['Ein Zuschuss zur Traumrolle', [10, 'ph']],
    ['Ein Etui für sein Lieblingsstück', [30, 'n']],
    ['Ein Platz für seine besten Köder', [30, 'n']],
    ['Der erste Schritt zum Fjord', [10, 'pa']],
    ['Ein Wochenende am See', [180, 'eah']],
    ['Sein Reisebegleiter', [30, 'n']],
    ['Ein Tag mit einem Angelguide', [200, 'ah']],
    ['Seine persönliche Fangchronik', [20, 'pe']],
    ['Sein Lieblingssee am Schlüsselbund', [10, 'pn', 'diy']],
    ['Ein Sonntag nur für ihn', [0, 'h']],
    ['Feierabend am See', [20, 'ph']],
    ['Sonnenaufgang zu zweit', [30, 'peh']],
    ['Du, ich und der erste Kaffee', [0, 'peh']],
    ['Heute bist du mein Lehrer', [0, 'pe']],
    ['Unser Wochenende am See', [180, 'eah']],
    ['Ein freier Sonntag mit Ersatztermin', [0, 'ph']],
    ['Die fertig gepackte Auszeit', [20, 'nh']],
    ['Eine Nacht am Wasser', [80, 'a']],
    ['Der Termin steht schon', [0, 'ph']],
    ['Ein Boot für zwei', [70, 'ah']],
    ['Proviant für die alte Truppe', [30, 'n']],
    ['Forellen zwischen Lavafeldern', [300, 'a']],
    ['Eine Nacht auf dem Wasser', [250, 'a']],
    ['Hechte unter der Mitternachtssonne', [300, 'a']],
    ['Wärme von unten', [40, 'n']],
    ['Freie Finger fürs Feine', [30, 'n']],
    ['Nach dem Regen wieder startklar', [70, 'n']],
    ['Dasselbe Foto, Jahre später', [20, 'pelh', 'diy']],
    ['Eine Karte unserer Plätze', [20, 'pea', 'diy']],
    ['Papas Angelgeschichten', [0, 'pe']],
    ['Ein Angeltag wie früher', [20, 'eh']],
    ['Frühstück am alten Steg', [20, 'pe']],
    ['Ein Foto mit Verabredung', [10, 'pe', 'diy']],
    ['Der erste Kaffee gehört uns', [0, 'ph']],
    ['Zwei Plätze im Boot', [70, 'ah']],
    ['Vier Jahreszeiten am See', [40, 'aeh']],
    ['Opa, erzähl mal vom Angeln', [10, 'pe', 'diy']],
    ['Damals und heute', [20, 'pelh', 'diy']],
    ['Sein See voller Geschichten', [20, 'pea', 'diy']],
    ['Ein warmer Platz', [40, 'n']],
    ['Wärme bis in die Zehen', [30, 'n']],
    ['Mittagessen direkt am Ufer', [20, 'nh']],
    ['Die Kanne mit unseren Namen', [30, 'pn']],
    ['Eine Angelpose aus Kork', [10, 'peh', 'diy']],
    ['Ein Glücksfisch für Opas Angeltasche', [10, 'peh', 'diy']],
  ]);
  // DIY costs are material estimates used by the slider. Zero means no purchase required.
  function budgetLabel(name){
    const [cost,,kind]=estimates.get(name)||[];
    if(cost===0) return 'Kostenlos';
    if(kind==='diy') return 'Selber basteln';
    return '';
  }
  const finderResults = groups.flatMap(g => g.gifts.flat().map(([name,copy]) => {
    const [cost,tags] = estimates.get(name) || ['', ''];
    return {name,copy,cost,tags,person:g.path,who:g.title,url:g.path};
  }));
  const resultCards=finderResults.map(g=>'<article class="finder-result" data-kind="'+budgetLabel(g.name)+'" data-cost="'+g.cost+'" data-tags="'+g.tags+'" data-person="'+esc(g.person)+'"><a href="'+esc(g.url)+'">'+preview(g.name)+'<strong>'+esc(g.name)+'</strong><span>'+esc(g.who)+'</span><small>'+esc(g.copy)+'</small>'+'<span>'+(budgetLabel(g.name)||(g.cost?'ca. '+g.cost+' €':''))+'</span>'+'</a></article>').join('');
  function filterPanel(selector,count,results=""){
    return `<section class="hub-filter" aria-label="Geschenkideen filtern"><details class="filter-options" open>
    <summary><span>Filter <span class="close-filter">einklappen</span><span class="open-filter">ausklappen</span></span></summary>
    <form id="hub-filter-form" role="search">${selector}<label>Wonach suchst du?<input type="search" name="query" placeholder="z. B. gemeinsamer Tag"></label><div class="preferences" hidden>
    <label>Dein Budget <output for="limit">Offen</output>
      <input id="limit" type="range" min="10" max="210" step="10" value="210" name="budget" aria-describedby="estimate">
    </label>
    <small id="estimate">Die Beträge sind grobe Schätzungen. Ganz rechts bleibt dein Budget offen.</small>
    <fieldset>
      <legend>Diese Ideen mit anzeigen</legend>
      <label><input type="checkbox" name="kind" checked value="Kostenlos">Kostenlos</label>
      <label><input type="checkbox" name="kind" checked value="Selber basteln">Selber basteln</label>
    </fieldset>
    <small>Entferne ein Häkchen, um diese Ideen auszublenden. Beim Basteln zählt das Material zum Budget.</small>
    <fieldset><legend>Was passt zu ihm?</legend>
      ${Object.entries(traits).map(([id,label])=>'<label><input type="checkbox" name="trait" value="'+id+'">'+label+'</label>').join('')}
    </fieldset>
    <small>Du kannst mehrere auswählen. Ein passendes Stichwort genügt.</small>
  </div><button type="reset">Zurücksetzen</button></form></details><p id="hub-count" role="status" aria-live="polite">${count} Ideen</p>${results}<p id="hub-empty" hidden>Keine passenden Ideen. Ändere deine Auswahl oder setze die Filter zurück.</p></section>`;
  }
  const hubFilter=filterPanel(`<label>Für wen?<select name="person"><option value="">Alle</option>${groups.map(g=>'<option value="'+esc(g.path)+'">'+esc(g.title)+'</option>').join('')}</select></label>`,total,'<div id="hub-results" class="hub-results">'+resultCards+'</div>');
  const hubFilterScript=`<script>(()=>{
    const form=document.getElementById('hub-filter-form');
    const cards=[...document.querySelectorAll('#hub-results .finder-result, .gift-collection article')];
    const sections=document.querySelectorAll(".gift-collection > section");
    const budget=form.elements.budget;
    const norm=s=>s.toLocaleLowerCase('de').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
    function update(){
      const q=norm(form.elements.query.value.trim()), person=form.elements.person?.value, topic=form.elements.topic?.value;
      const selected=new FormData(form);
      const tags=selected.getAll('trait'), kinds=selected.getAll('kind');
      const open=budget.value===budget.max;
      const value=open?'Offen':'bis '+budget.value+' €';
      form.querySelector('output').textContent=value;
      budget.setAttribute('aria-valuetext',value);
      let n=0;
      for(const card of cards){
        const data=card.dataset;
        const show=(!person||data.person===person)
          && (!topic||data.topic===topic)
          && (!q||norm(card.textContent).includes(q))
          && (open||(data.cost!==''&&Number(data.cost)<=Number(budget.value)))
          && (!data.kind||kinds.includes(data.kind))
          && (!tags.length||tags.some(tag=>data.tags.includes(tag)));
        card.hidden=!show;
        if(show)n++;
      }
      for(const section of sections) section.hidden=!section.querySelector('article:not([hidden])');
      document.getElementById('hub-count').textContent=n+' von '+cards.length+' Ideen';
      document.getElementById('hub-empty').hidden=n!==0;
    }
    form.addEventListener('input',update);
    form.addEventListener('submit',e=>{e.preventDefault();update()});
    form.addEventListener('reset',()=>setTimeout(update,0));
    update();
    form.querySelector('.preferences').hidden=false;
  })();</script>`;
  const hubFilterStyle=`<style>
  .filter-options summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;cursor:pointer;list-style:none;font-size:clamp(18px,3vw,22px);font-weight:700}
  .filter-options summary::-webkit-details-marker{display:none}
  .filter-options summary::after{content:"";width:10px;height:10px;margin:0 8px 5px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}
  .filter-options[open] summary::after{transform:rotate(225deg);margin:5px 8px 0}
  .filter-options summary:focus-visible{outline:2px solid #986019;outline-offset:3px}
  .filter-options[open] .open-filter,.filter-options:not([open]) .close-filter{display:none}
  .filter-options form{margin-top:12px;scroll-margin-top:72px}
  .hub-filter .filter-options:not([open])+#hub-count{margin:0 0 8px}
  .gift-collection [hidden]{display:none!important}.gift-collection article small{display:block;margin-bottom:8px}main .hub-filter{width:100%;margin:22px 0;background:#e4eee6;box-shadow:none}.hub-filter label,.hub-filter select,.hub-filter input{min-width:0;max-width:100%}
  .preferences{flex:1 0 100%;min-width:0;text-align:left}
  .preferences output{color:#246759}
  .preferences input[type=range]{width:100%;padding:0;accent-color:#174844}
  .preferences fieldset{border:0;padding:0;margin:16px 0 6px;min-width:0}
  .preferences legend{font-weight:bold;margin-bottom:6px}
  .preferences fieldset label{display:inline-flex;align-items:center;margin:3px 2px;padding:8px 12px;border:1px solid #658780;border-radius:22px;min-height:44px;cursor:pointer}
  .preferences fieldset label:has(:checked){background:#174844;color:#fff7e9}
  .preferences fieldset input{min-height:0;accent-color:#246759}
  .preferences label:focus-within{outline:2px solid #986019;outline-offset:2px}
  .hub-filter{max-width:1100px;width:92%;margin:25px auto 55px;padding:24px;background:#fff7e9;border-radius:20px;color:#163d3c;box-shadow:0 8px 24px #08233530}.hub-filter h2{font-size:clamp(25px,4vw,36px);margin:0 0 16px}.hub-filter form{display:flex;flex-wrap:wrap;align-items:end;gap:12px}.hub-filter label{display:grid;gap:5px;font-size:15px;font-weight:650;flex:1 1 200px}.hub-filter input,.hub-filter select,.hub-filter button{font:inherit;min-height:44px;padding:8px 12px;border:1px solid #658780;border-radius:9px;background:white;color:#163d3c}.hub-filter button{cursor:pointer}.hub-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}.hub-results article{animation:none;background:white;border:1px solid #d9d5c6;border-radius:12px}.hub-results article[hidden]{display:none}.hub-results a{display:flex;flex-direction:column;gap:7px;padding:16px;text-decoration:none;filter:none}.hub-results a:hover,.hub-results a:focus-visible{outline:2px solid #27695d;outline-offset:2px}.hub-results strong{margin:0;border:0;font-size:17px;color:#174844}.hub-results span{font-size:13px;font-weight:700}.hub-results small{font-size:14px;line-height:1.5}.hub-filter #hub-count{text-align:left;font-size:14px;font-weight:700;margin:16px 0}@media(max-width:480px){.hub-filter{padding:16px;width:94%}}</style>`;
  const welcome=`<div class="scene" aria-hidden="true"></div>
<nav><a href="/">← Zum Geschenkfinder</a></nav>
<main><header><p>${total} Geschenkideen für Angler</p><h1>Wem möchtest du eine Freude machen?</h1></header>
<div class="cards">${groups.map((g,i)=>{
    const [label,copy,pos,tint,ink,turn]=portraits[i];
    return `<article style="--i:${i};--pos:${pos};--tint:${tint};--ink:${ink};--turn:${turn}"><a href="${g.path}"><span class="face" aria-hidden="true"></span><div class="paper"><h2>${label}</h2><p>${copy}</p><strong>${g.gifts.flat().length} Ideen ansehen →</strong></div></a></article>`;
  }).join('')}</div></main>${hubFilterStyle}${hubFilter}${hubFilterScript}
<footer><a href="/">Geschenkfinder</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></footer>`;
  const papa=hub+'papa/';
  const trip=papa+'angeltag-verschenken/';
  const son=hub+'sohn/';
  const firstCatch=son+'mein-erster-fang/';
  const partner=hub+'partner/';
  const dreamReel=partner+'zuschuss-zur-traumrolle/';
  const photo=source.match(/const dadPictures=\['data:image\/webp;base64,([^']+)'/);
  const picture=photo?'/bilder/'+require('node:crypto').createHash('sha256').update(Buffer.from(photo[1],'base64')).digest('hex').slice(0,24)+'.webp':'';
  const paper=require('./assets/papa-paper.json');
  for(const key of ['lake','breakfast']) artwork.set(hub+'bilder/'+key+'.webp',Buffer.from(paper[key],'base64'));
  const layers=require('./assets/lake-layers.json');
  for(const [key,data] of Object.entries(layers)) artwork.set(hub+'bilder/'+key+'.webp',Buffer.from(data,'base64'));
  const waves=[260,285,332,377,423].map((y,i)=>
    `<image class="wave" href="/geschenkideen/bilder/wave${i}.webp" x="-28" y="${y-2}" width="952" height="${[78,102,100,101,98][i]}" preserveAspectRatio="none" style="--dx:${8+i*4}px;--lift:${1+i*.7}px;--period:${10-i*1.25}s;animation-delay:-${i*1.32}s"/>`).join('');
  const stage=`<div class="theatre"><svg viewBox="0 0 896 504" role="img" aria-label="Papa legt seiner Tochter beim Auswerfen am See die Hand auf die Schulter" xmlns="http://www.w3.org/2000/svg">
  <defs>
  <clipPath id="pair"><path d="M82 504L91 469 87 447 80 411 84 370 81 399 77 434 88 465 84 490 60 473 57 437 49 407 46 376 55 338 57 310 76 256 115 236 132 219Q102 191 119 153L135 135 157 126 181 134 194 155 195 171 201 170 196 184 191 208 181 225 220 258 242 317 249 292 292 275 292 260Q251 226 277 193L290 178 290 167 310 158 336 180 349 214 340 248 323 273 362 281 373 296 399 268 418 250 436 255 433 275 419 278 424 288 437 274 450 277 443 294 453 306 448 312 429 299 418 310Q411 408 358 374L370 462 373 504H246L256 468 246 456 258 389 246 370 223 371 227 431 219 444 225 504Z"/></clipPath>
  <linearGradient id="fadeSky" x2="0" y2="1"><stop offset=".76" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
  <mask id="veil"><rect width="896" height="140" fill="url(#fadeSky)"/></mask>
  <image id="rush" href="/geschenkideen/bilder/reed.webp" x="-42" y="169" width="238" height="357"/>
  </defs>
  <image href="/geschenkideen/bilder/lake.webp" width="896" height="504"/>
  <image href="/geschenkideen/bilder/sky.webp" width="896" height="140" mask="url(#veil)"/>
  <image class="clouds" href="/geschenkideen/bilder/mist.webp" x="-22" width="896" height="96"/>
  <image class="clouds far" href="/geschenkideen/bilder/cloud.webp" x="3" width="896" height="104"/>
  ${waves}
  <g class="duo"><g transform="translate(255 100) scale(.81)">
  <path d="M428 259Q497 94 477 70" fill="none" stroke="#492819" stroke-width="6"/><path d="M429 254Q495 94 477 70Q462 9 250 45" stroke="#fff3cd" fill="none" stroke-width="1.7"/><path d="M251 45q-12 -8 -24 6l22 -2z" fill="#ab311c"/>
  <image href="${picture}" width="504" height="504" clip-path="url(#pair)"/></g></g>
  <g class="bank"><use class="wind" href="#rush"/></g><g transform="translate(896 66) scale(-.87 .87)"><g class="bank"><use class="wind" href="#rush"/></g></g>

  </svg><button type="button" aria-label="Papierkulisse erneut aufbauen" onclick="this.parentNode.querySelectorAll('svg *').forEach(el=>el.getAnimations().forEach(a=>{a.currentTime=0;a.play()}))">↻</button></div>`;
  const paperStyle=`
  .guide{background:#e2ebde;padding:18px 22px;border-radius:14px;margin-bottom:26px;font-size:16px}.guide p{margin:8px 0}.guide nav{gap:0 20px}.guide a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:#174844}main :is(h2,h3)[id]{scroll-margin-top:20px}.theatre{position:relative;margin:0 0 28px}.theatre svg:first-child,.picnic{display:block;width:100%;height:auto;clip-path:polygon(0 1%,17% 0,29% 1%,65% 0,79% 1%,100% 0,100% 99%,82% 100%,68% 98.8%,46% 100%,25% 99%,0 100%)}
  .theatre button{position:absolute;bottom:6%;right:3%;cursor:pointer;color:#143e39;background:#fff2d6;border:0;border-radius:50%;width:44px;height:44px;font:26px Georgia}
  .clouds,.duo,.bank{filter:drop-shadow(1px 5px 4px #40231470)}.wind{transform-origin:70px 502px}.picnic{margin:28px 0}
  main blockquote{background:linear-gradient(154deg,#ffedbb 49.7%,#f4dca3 50%,#ffedc5 54%);transform:rotate(-1deg);border-radius:0;box-shadow:0 8px 10px #45271520}
  @media(prefers-reduced-motion:no-preference){
  .bank{animation:openBank 1.65s cubic-bezier(.15,.7,.2,1) both}.duo{animation:rise 1.2s ease-out both}.wind{animation:sway 4s ease-in-out infinite alternate}.clouds{animation:pass 15s ease-in-out infinite alternate}.clouds.far{animation-duration:23s}.wave{animation:lake var(--period) ease-in-out infinite alternate}.bank:last-child .wind{animation-duration:5.7s}
  @keyframes openBank{from{transform:translateX(138px) rotate(10deg);transform-origin:0 504px}to{transform:translateX(0) rotate(0);transform-origin:0 504px}}
  @keyframes rise{from{transform:translateY(340px)}}@keyframes sway{to{transform:skewX(-2deg)}}@keyframes pass{to{transform:translateX(21px)}}@keyframes lake{from{transform:translate(calc(-1 * var(--dx)),calc(-1 * var(--lift)))}to{transform:translate(var(--dx),var(--lift))}}
  }@media(prefers-reduced-motion:reduce){.theatre button{display:none}}`;
  function page(path,name,desc,body,items) {
    const trail=[['Geschenkfinder','/'],['Geschenkideen',hub]];
    if(path===trip) trail.push(['Für Papa',papa]);
    if(path===firstCatch) trail.push(['Für deinen Sohn',son]);
    if(path===dreamReel) trail.push(['Für deinen Partner',partner]);
    if(path!==hub) trail.push([name,path]);
    const article=path===trip||path===firstCatch||path===dreamReel;
    const data={'@type':'CollectionPage',name,description:desc,url:base+path,inLanguage:'de',mainEntity:list(items),
      breadcrumb:{'@type':'BreadcrumbList',itemListElement:trail.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:base+url}))}};
    if(article){
      data['@type']='Article';
      delete data.mainEntity;
      data.headline=name;
      const words=(desc+' '+body.replace(/<[^>]*>/g,' ')).trim().split(/\s+/).length;
      const minutes=Math.max(1,Math.round(words/200));
      const articleNav=path===trip
        ? '<a href="#gemeinsame-zeit">Passt das zu Papa?</a><a href="#gutschein">Gutscheintext</a><a href="#ablauf">Ablauf</a><a href="#kosten">Kosten</a><a href="#tageskarte">Tageskarte</a><a href="#gastkarte">Gastkarte kaufen</a>'
        : path===dreamReel
          ? '<a href="#nicht-blind-kaufen">Warum ein Zuschuss?</a><a href="#marken">Daiwa oder Shimano?</a><a href="#modell">Das richtige Modell</a><a href="#verpacken">Persönlich verpacken</a><a href="#textvorlage">Textvorlage</a>'
          : '<a href="#warum">Warum es passt</a><a href="#material">Material</a><a href="#anleitung">Anleitung</a><a href="#erste-seite">Textvorlage</a><a href="#fuellen">Ideen fürs Fangbuch</a>';
      body=`<aside class="guide"><strong>Auf einen Blick</strong> · ca. ${minutes} Minuten Lesezeit
      <p>${esc(desc)}</p>
      <nav aria-label="Im Artikel">${articleNav}</nav></aside>`+body;
      if(path===trip&&picture)data.image=base+picture;
      if(path===firstCatch&&previews.get('Mein erster Fang'))data.image=base+previews.get('Mein erster Fang');
      if(path===dreamReel&&previews.get('Ein Zuschuss zur Traumrolle')){
        data.image=base+previews.get('Ein Zuschuss zur Traumrolle');
        data.author={'@type':'Person',name:'Marius'};
      }
    }
    pages.set(path,`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
<title>${esc(name)} · Angler-Geschenke.de</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${base+path}">${json(data)}
<style>${path===hub?lakeStyle:`
*{box-sizing:border-box}body{margin:auto;max-width:1080px;padding:24px clamp(18px,5vw,64px);background:#faf4e7;color:#123b40;font:17px/1.6 system-ui;overflow-wrap:anywhere}
nav,footer{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:15px}a{color:#874022;text-underline-offset:4px}a:hover{color:#13645c}
h1,h2,h3{font:normal 1.55rem/1.12 Georgia,serif;text-wrap:balance}h1{font-size:clamp(36px,6vw,68px);margin:56px 0 16px}h2{font-size:clamp(26px,4vw,36px);margin:48px 0 18px}h3{margin:0 0 12px}p{max-width:62ch;margin:0 0 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:16px}.hub{grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));margin-top:32px}
article{background:#fffcf5;padding:24px;border:1px solid #e1d4b8;border-radius:18px}article h2{margin:0 0 16px;font-size:27px}
.learn-more{display:inline-flex;align-items:center;min-height:44px;font-weight:700;margin:0 0 8px}
.shop{display:block;background:#174844;color:#fff9e9;padding:12px;border-radius:10px;font:600 15px/1.45 system-ui;margin:10px 0;text-decoration:none}.shop:hover{background:#215d55;color:white}small{display:block;font-size:13px}
${article?'main{max-width:780px;margin:auto}main p{max-width:none}main h2{clear:both}blockquote{margin:20px 0;background:#dcece3;padding:24px;border-radius:16px;font:1.35rem/1.5 Georgia,serif}.article-hero{display:block;width:100%;height:auto;max-height:520px;object-fit:cover;border-radius:16px;margin:0 0 28px}@media(max-width:680px){main img{float:none!important;display:block;margin:0 auto 20px!important}}':''}
footer{margin:48px 0 24px;border-top:1px solid #cbbfa9;padding-top:20px}
${article?paperStyle:""}`}
.gift-preview{display:block;width:100%;height:auto;border-radius:10px;margin:0 0 14px}.finder-result .gift-preview{margin:0 0 6px}
</style></head><body>${path===hub?body:`<nav aria-label="Brotkrumen">${trail.map(([t,u])=>u===path?esc(t):'<a href="'+u+'">'+esc(t)+'</a>').join(' / ')}</nav>
<main><h1>${esc(name)}</h1>${path===trip?stage:article?'':'<p>'+esc(desc)+'</p>'}${body}</main>
<footer><a href="/">Zum Geschenkfinder</a><a href="${hub}">Alle Ideen</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></footer>`}</body></html>`);
  }
  // Progressive filter for the four gift collections: all ideas remain visible without JavaScript.
  page(hub,total+' Geschenkideen für Angler','Für wen suchst du ein Geschenk? Wähle die Person und vergleiche Ideen für gemeinsame Zeit, praktische Ausrüstung und Erinnerungen ans Wasser.',
    welcome,
    groups.map(g=>({name:g.title,url:base+g.path})));
  for(const g of groups) {
    const items=[];
    const html=g.gifts.map((group,i)=>{
      const cards=group.map(([name,copy])=>({name,copy,shop:links(name)}));
      const first=cards.findIndex(c=>!c.shop);
      if(first>0) cards.unshift(cards.splice(first,1)[0]);
      cards[0].shop='';
      return '<section><h2>'+esc(g.labels[i])+'</h2><div class="grid">'+cards.map(({name,copy,shop})=>{
        const id='idee-'+(items.length+1);
        const detail=name==='Mein erster Fang'?firstCatch:name==='Ein Zuschuss zur Traumrolle'?dreamReel:'';
        items.push({name,url:base+(detail||g.path+'#'+id)});
        const more=detail?`<a class="learn-more" href="${detail}">Mehr dazu →</a>`:'';
        const [cost,tags]=estimates.get(name)||["",""];
        const price=budgetLabel(name)||(cost?`ca. ${cost} €`:"");
        return `<article id="${id}" data-topic="${i}" data-tags="${tags}" data-cost="${cost}" data-kind="${budgetLabel(name)}">${preview(name)}<h3>${esc(name)}</h3>${price?`<small style="font-weight:700;color:#174844">${price}</small>`:""}<p>${esc(copy)}</p>${more}${shop}</article>`;
      }).join('')+'</div></section>';
    }).join('');
    const tip=g.path===papa?`<aside style="background:#dcece3;padding:22px;border-radius:18px"><h2 style="margin-top:0">Ein Tag nur für uns beide</h2><p>Papa hat schon alles? Bring das Frühstück mit und lass dir seinen Lieblingsplatz zeigen.</p><a href="${trip}">Einen Angeltag mit Papa verschenken →</a></aside>`:'';
    const topics='<label>Thema<select name="topic"><option value="">Alle Themen</option>'+g.labels.map((label,i)=>'<option value="'+i+'">'+esc(label)+'</option>').join('')+'</select></label>';
    page(g.path,tip?items.length+' besondere Geschenke für Papa, der gerne angelt':g.title,g.description,hubFilterStyle+filterPanel(topics,items.length)+'<div class="gift-collection">'+tip+html+'</div>'+hubFilterScript,items);
  }
  page(trip,'Einen Angeltag mit Papa verschenken',
    'Passt ein Angeltag zu Papa? Hier findest du einen Gutscheintext und einen Plan fürs Frühstück am See. Wir zeigen dir, was der Ausflug kostet und wo du eine Gastkarte bekommst.',
    `
    <p>Wann hast du Papa zuletzt gefragt, wie er eigentlich angeln gelernt hat? Vielleicht kennst du die Geschichte von seinem größten Fisch schon auswendig. Aber weißt du auch, wer ihm den ersten Knoten gezeigt hat?</p>
    <h2 id="gemeinsame-zeit">Woran du merkst, dass er sich über Gesellschaft freut</h2>
    <p>Wenn Papa dir nach jedem Ausflug ein Foto vom See schickt und sagt „Da musst du mal mitkommen“, ist das deine Einladung. Sag ihm diesmal gleich, wann du kannst. Genau das macht aus „irgendwann mal“ einen gemeinsamen Samstag.</p>
    <p>Geht er ans Wasser, weil er dort endlich ein paar Stunden für sich hat? Dann verabredet euch erst zum Frühstück am Ende seiner Runde. Oder <a href="${papa}#idee-4">schenk ihm einen freien Sonntag</a>.</p>
    <h2 id="gutschein">Ein Gutschein für euren Angeltag</h2>
    <blockquote>Papa, diesmal komme ich mit! Am ___ hole ich dich um ___ Uhr ab. Du zeigst mir deinen Lieblingsplatz, ich bringe Kaffee und deine Lieblingsbrötchen mit. Und wenn kein Fisch anbeißt, habe ich dich endlich mal für mich. Falls es in Strömen regnet, nehmen wir den ___.</blockquote>
    <p>Schreib die Einladung auf die Rückseite eines alten Fotos von euch beiden. Wenn du keins hast, zeichne zwei kleine Kaffeebecher auf die Karte. Auf jeden kommt ein Vorname.</p>
    <img class="picnic" src="/geschenkideen/bilder/breakfast.webp" width="1152" height="384" alt="Zwei Becher, eine Thermoskanne und Brötchen auf dem Steg" loading="lazy"><h2 id="ablauf">So könnte euer Morgen aussehen</h2>
    <p><strong>Am Vorabend</strong> fragst du Papa, wann er am liebsten losfährt und wie weit ihr zu Fuß geht. Pack zwei Becher, eine Thermoskanne, eine Sitzunterlage und eine warme Schicht mehr ein. Denk an eine Tüte für den Müll.</p>
    <p><strong>Am Wasser</strong> lass dir zeigen, wo du sitzen kannst, ohne beim Auswerfen im Weg zu sein. Du kannst einfach zuschauen. Möchtest du selbst angeln, kläre vorher beim örtlichen Angelverein oder Gewässerbetreiber, welche Erlaubnisse du dafür brauchst.</p>
    <p><strong>Vor dem Heimweg</strong> macht ein Foto von euch beiden am Ufer. Schreib später Ort und Datum darunter und schick es Papa mit deiner liebsten Erinnerung an den Morgen.</p>
    <h2 id="kosten">Was kostet der gemeinsame Angeltag?</h2>
    <p>Ein Beispiel für zwei am vertrauten See, wenn Papa dort schon angeln darf und du ihn begleitest. Rechne etwa 8 Euro für belegte Brötchen, 2 Euro für Kaffee aus der eigenen Küche und 5 Euro für die Fahrt. Das sind zusammen <strong>15 Euro</strong>. Parken oder Leihausrüstung können noch dazukommen.</p>
    <h2 id="tageskarte">Schenk Papa die Tageskarte für einen neuen See</h2>
    <p>Für seinen Lieblingssee hat Papa vielleicht schon eine Jahreskarte. Aber gibt es da diesen einen See, an dem er schon immer mal angeln wollte? Dann besorg ihm die Tageskarte und leg sie zu deiner Einladung. „Papa, diesmal geht’s an den See, von dem du mir immer erzählst.“</p>
    <p>An manchen Gewässern kostet eine Tageskarte für Papa <strong>10 bis 15 Euro</strong>. Mit Frühstück und Fahrt aus unserem Beispiel kommt ihr dann auf <strong>25 bis 30 Euro</strong> für euch beide, wenn du ihn begleitest und nur Papa angelt.</p>
    <h3 id="gastkarte">Wo bekommst du die Gastkarte für Papa?</h3>
    <p><strong>Empfehlung der Redaktion</strong></p>
    <p>Wir haben mit <a href="https://fiskado.de/">Fiskado</a> und <a href="https://www.hejfish.com/kartenkauf">hejfish</a> gute Erfahrungen gemacht. Besonders praktisch finden wir bei beiden die Gewässersuche. Für diese Empfehlungen erhalten wir keine Vergütung.</p>
    <p><strong>Papas Wunschsee ist nicht dabei?</strong> Die Portale führen nicht alle Gewässer. Gib bei Google den Namen des Sees, den Ort und „Angelkarte online kaufen“ ein. Findest du keine Tageskarte, ruf beim örtlichen Angelverein an und frag, ob und wo du eine Gastkarte bekommst.</p>
    <p>Wird beim Kauf eine Fischereischeinnummer abgefragt, ist die von Papa gemeint, wenn er angelt. Für den <a href="https://fiskado.de/informationen-zum-kartenkauf/">Kartenkauf bei Fiskado</a> müssen die erforderlichen Nachweise, etwa der Fischereischein, hochgeladen werden. Bei hejfish genügt je nach Bundesland eine Bestätigung, andernorts ist ein Foto nötig.</p>
    <p>Frag vor dem Kauf beim Angelverein oder der Ausgabestelle nach, was die Karte für euren Termin kostet und ob du sie für Papa besorgen kannst. Muss er sie selbst abholen, schreib einfach auf den Gutschein „Deine Angelkarte geht auf mich.“</p>
    <p><a href="${papa}">Alle Geschenkideen für Papa ansehen →</a></p>`,[]);
  page(firstCatch,'Mein erster Fang: ein persönliches Fangbuch für deinen Sohn',
    'Du kennst dich mit Angelzubehör nicht aus? Mit diesem selbst gemachten Fangbuch schenkst du deinem Sohn einen Platz für seinen ersten Fang und alle Geschichten, die danach kommen.',
    `
    ${preview('Mein erster Fang').replace('class="gift-preview"','class="article-hero"').replace('alt=""','alt="Ein Junge hält seinen ersten Fisch; das Bild liegt in einem selbst gestalteten Fangbuch"')}
    <p>Dein Sohn fängt gerade mit dem Angeln an. Du möchtest ihm zeigen, dass du seine neue Leidenschaft ernst nimmst – aber bei Ruten, Rollen und Ködern klingt alles nach einer eigenen Sprache. Genau dafür ist diese Idee gedacht.</p>
    <p>Du musst nicht erraten, welche Ausrüstung er braucht. Du schenkst ihm etwas, das mit jedem Angeltag wertvoller wird: den Anfang seiner eigenen Geschichte am Wasser.</p>

    <h2 id="warum">Warum dieses Geschenk gerade jetzt passt</h2>
    <p>Später erinnert man sich selten daran, welche Köderpackung man zuerst besaß. Man erinnert sich an den See, an das Warten, an den Menschen daneben – und an den Moment, in dem sich die Schnur zum ersten Mal bewegte.</p>
    <p>Das Fangbuch hält diesen Anfang fest. Es sagt deinem Sohn nicht: „Ich weiß alles über dein Hobby.“ Es sagt: <strong>„Ich sehe, wie wichtig dir das ist.“</strong> Damit wird aus ein paar gebundenen Blättern ein sehr persönliches Geschenk, für das du kein Angelwissen brauchst.</p>

    <h2 id="material">Was du dafür brauchst</h2>
    <ul>
      <li>8 bis 12 feste Blätter Papier oder dünnen Karton</li>
      <li>zwei stärkere Blätter für Vorder- und Rückseite</li>
      <li>eine Schnur, Kordel oder zwei Buchringe</li>
      <li>Schere, Locher, Stift, Fotokleber und zwei Fotos von euch</li>
    </ul>
    <p>Du kannst vorhandenes Material verwenden. Wichtig ist nicht, dass das Buch perfekt aussieht, sondern dass die erste Seite schon von euch beiden erzählt.</p>

    <h2 id="anleitung">So wird daraus sein Fangbuch</h2>
    <ol style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:20px;list-style:none;padding:0"><li><svg role="img" aria-label="Ein A4-Blatt wird mittig in zwei A5-Seiten geteilt." viewBox="0 0 240 180" style="display:block;width:100%;border-radius:14px;background:#eee3ca"><g stroke="#174649" stroke-width="1.6" stroke-linejoin="round" fill="#174649"><rect x="34" y="35" width="172" height="122" fill="#fffdf5"/><path d="M120 35v122" stroke-dasharray="4 4"/><text x="64" y="103">A5</text><text x="151" y="103">A5</text><path d="M111 14l17 40m1-40-17 40"/><circle cx="109" cy="11" r="6" fill="#ed9562"/><circle cx="131" cy="11" r="6" fill="#ed9562"/></g></svg><h3>1. A5-Seiten zuschneiden</h3><p>Schneide die Blätter und beide Deckel auf 14,8 × 21 cm zu. Dafür kannst du ein A4-Blatt quer vor dich legen und in der Mitte teilen.</p></li>
<li><svg role="img" aria-label="Zwei lockere Schlaufen halten die Seiten am linken Rand zusammen." viewBox="0 0 240 180" style="display:block;width:100%;border-radius:14px;background:#eee3ca"><g stroke="#174649" stroke-width="1.6" stroke-linejoin="round" fill="#174649"><rect x="76" y="25" width="106" height="145" rx="4" fill="#cfaa75"/><rect x="79" y="20" width="106" height="145" rx="4" fill="#fffdf5"/><g fill="#fff5df"><circle cx="92" cy="58" r="4"/><circle cx="92" cy="124" r="4"/></g><path d="M92 58c-30 14-30-14 0-8M92 124c-30 14-30-14 0-8" fill="none" stroke="#ad522a" stroke-width="4"/></g></svg><h3>2. Lochen und binden</h3><p>Loche alle Blätter und Deckel links auf gleicher Höhe. Zieh durch jedes Loch eine kurze Kordel und verknote sie locker. Teste, ob sich die Seiten gut umblättern lassen.</p></li>
<li><svg role="img" aria-label="Grüner Umschlag mit Titel, Fisch, Name und Jahr." viewBox="0 0 240 180" style="display:block;width:100%;border-radius:14px;background:#eee3ca"><g stroke="#174649" stroke-width="1.6" stroke-linejoin="round" fill="#174649"><rect x="76" y="25" width="106" height="145" rx="4" fill="#cfaa75"/><rect x="79" y="20" width="106" height="145" rx="4" fill="#246459"/><g fill="#fff5df"><circle cx="92" cy="58" r="4"/><circle cx="92" cy="124" r="4"/></g><path d="M92 58c-30 14-30-14 0-8M92 124c-30 14-30-14 0-8" fill="none" stroke="#ad522a" stroke-width="4"/><g stroke="none" fill="#fff8da" text-anchor="middle" font-size="13"><text x="137" y="56">Mein erster</text><text x="137" y="72">Fang</text><path fill="#ffb571" d="M110 94q20-22 40 0l12-10v20l-12-10q-20 22-40 0"/><circle cx="121" cy="93" r="2" fill="#163c40"/><text x="137" y="131">Max · 2026</text></g></g></svg><h3>3. Das Deckblatt beschriften</h3><p>Schreib „Mein erster Fang“ auf den Umschlag. Ergänze seinen Namen und das Jahr. Für einen kleinen Fisch reichen ein Oval und ein Dreieck.</p></li>
<li><svg role="img" aria-label="Aufgeschlagenes Fangbuch mit zwei eingeklebten Fotos und handschriftlichen Zeilen." viewBox="0 0 240 180" style="display:block;width:100%;border-radius:14px;background:#eee3ca"><g stroke="#174649" stroke-width="1.6" stroke-linejoin="round" fill="#174649"><rect x="9" y="17" width="222" height="146" rx="4" fill="#fffdf5"/><path d="M120 17v146"/><g transform="translate(22 39) rotate(-4 41 31)"><rect width="83" height="62" fill="white"/><path fill="#f3c675" d="M6 6h71v44H6z"/><circle cx="56" cy="19" r="8" fill="#fff5df" stroke="none"/><path fill="#497865" d="M6 33l20-15 17 13 12-4 22 8v15H6Z"/><path fill="#82baba" d="M6 35h71v15H6Z"/><path d="M16 41h24m7 4h18" stroke="white"/><path d="M3 78h74M3 88h50M3 98h63"/></g><g transform="translate(136 39) rotate(4 41 31)"><rect width="83" height="62" fill="white"/><path fill="#bcdce7" d="M6 6h71v44H6z"/><circle cx="56" cy="19" r="8" fill="#fff5df" stroke="none"/><path fill="#497865" d="M6 33l20-15 17 13 12-4 22 8v15H6Z"/><path fill="#82baba" d="M6 35h71v15H6Z"/><path d="M16 41h24m7 4h18" stroke="white"/><path d="M3 78h74M3 88h50M3 98h63"/></g></g></svg><h3>4. Die ersten beiden Einträge gestalten</h3><p>Klebe auf jede Seite ein Foto, etwa vom ersten Ausflug ans Wasser und von eurem Lieblingsplatz. Schreib Datum, Ort und einen Satz dazu, den nur ihr beide versteht.</p></li></ol>
    <p>Vielleicht schreibst du unter das erste Foto „Um fünf warst du schon in Gummistiefeln. Ich hatte noch nicht mal den Kaffee auf.“ Gerade solche kleinen Erinnerungen machen das Buch persönlich. Wenn du die ersten Seiten schon gefüllt hast, sieht dein Sohn, wie wenig es für den nächsten Eintrag braucht. Lass die dritte Seite für ihn frei.</p>

    <h2 id="erste-seite">Eine Textvorlage für die erste Seite</h2>
    <blockquote>Für deinen ersten Fang, den ersten frühen Morgen am See und all die Geschichten, die du später darüber erzählen wirst. Ich bin gespannt, welche Seite du als Nächstes füllst.</blockquote>

    <h2 id="fuellen">Was später ins Fangbuch gehört</h2>
    <p>Mach es ihm leicht, neue Seiten zu füllen. Schreib auf die ersten freien Seiten jeweils dieselben fünf Fragen:</p>
    <ul>
      <li>Wann und wo war ich am Wasser?</li>
      <li>Wer war dabei?</li>
      <li>Was ist passiert – auch wenn nichts angebissen hat?</li>
      <li>Was habe ich heute gelernt?</li>
      <li>Welches Foto, welcher Satz oder welche kleine Erinnerung gehört dazu?</li>
    </ul>
    <p>So entsteht kein nüchternes Fangprotokoll, sondern eine Sammlung seiner ersten Abenteuer. Und vielleicht blättert ihr in ein paar Jahren gemeinsam darin und merkt, dass der wichtigste Fang nicht der größte Fisch war, sondern die Erinnerung daran.</p>
    <h2>Wenn du keine Zeit findest zu basteln</h2>
    <p>Im „Fangbuch für Kinder“ von Tobias Junge kann dein Sohn seine Angeltage festhalten und Fangfotos einkleben. Leg ein Foto von euch beiden mit einer handgeschriebenen Erinnerung auf der Rückseite als Lesezeichen hinein.</p>
    <p><a rel="sponsored nofollow noopener" href="https://www.amazon.de/dp/1701583712?tag=anglergeschen-21">Fangbuch für Kinder bei Amazon ansehen</a><br><small>Werbung · Als Amazon-Partner verdienen wir an qualifizierten Verkäufen.</small></p>
    <p><a href="${son}">Alle Geschenkideen für deinen Sohn ansehen →</a></p>`,[]);
  page(dreamReel,'Eine Angelrolle schenken? Mein Rat zum Zuschuss für seine Traumrolle',
    'Du möchtest deinem Partner eine Angelrolle schenken, kennst aber das richtige Modell nicht? Marius zeigt dir, wie ein Zuschuss zu seiner Traumrolle persönlich wird.',
    `
    ${preview('Ein Zuschuss zur Traumrolle').replace('class="gift-preview"','class="article-hero"').replace('alt=""','alt="Eine Angelrolle liegt neben einem als Geschenk verschnürten Umschlag"')}
    <p>Als seine Partnerin möchtest du ihm seine Traumrolle schenken, kennst dich selbst aber kaum mit Angelrollen aus. Du willst seinen Wunsch ernst nehmen, ohne bei Modell oder Größe danebenzuliegen. Genau dafür ist diese Idee gedacht.</p>
    <p><strong>Von Marius</strong></p>
    <p>Ich angle selbst und weiß: Wenn ein Angler von seiner Traumrolle spricht, meint er selten einfach nur „eine neue Rolle“. Meist hat er schon ein bestimmtes Modell, eine Größe oder wenigstens eine Angelart im Kopf. Mein ehrlicher Rat lautet deshalb: Kauf nicht auf Verdacht irgendeine teure Rolle, nur damit am Geburtstag ein Karton auf dem Tisch liegt.</p>
    <p>Mit einem Zuschuss machst du es nicht unpersönlich. Im Gegenteil: Du zeigst, dass du seinen Wunsch verstanden hast, ohne so zu tun, als müsstest du dich plötzlich mit jedem technischen Detail auskennen. Entscheidend ist, dass der Zuschuss sichtbar zu <em>seiner</em> Traumrolle gehört.</p>
    <p>Der Ratgeber ist für dich gedacht, wenn du seinen Wunsch persönlich unterstützen willst, ohne das technische Modell selbst beurteilen zu können. Suchst du dagegen als Anglerin eine Rolle für dich selbst, ist eine Fachberatung im Angelladen der passendere Weg.</p>

    <h2 id="nicht-blind-kaufen">Warum ich eine Angelrolle nicht blind kaufen würde</h2>
    <p>Eine Rolle muss zur Rute, zur Schnur, zur Angelart und zu den Fischen passen, auf die er angelt. Dazu kommen Dinge wie Größe, Gewicht, Übersetzung und Bremse. Zwei Rollen können fast gleich aussehen und sich am Wasser trotzdem völlig unterschiedlich anfühlen.</p>
    <p>Wenn du das genaue Modell einschließlich der Größenangabe kennst, kannst du natürlich gezielt danach suchen. Kennst du nur den Satz „Ich brauche mal eine neue Rolle“, ist ein Zuschuss die bessere Entscheidung. So vermeidest du einen Fehlkauf und er bekommt wirklich das Modell, mit dem er später gern loszieht.</p>

    <h2 id="marken">Daiwa oder Shimano? Zwei gute Marken – aber noch keine fertige Auswahl</h2>
    <p>Wenn du einen ersten Anhaltspunkt suchst: <strong>Daiwa und Shimano sind aus meiner Sicht zwei gute Adressen.</strong> In meinem Angelalltag begegnen mir beide Marken regelmäßig. Ein guter Angelladen kann dir erklären, welche ihrer Modelle zu seiner Angelart und seinem Budget passen könnten.</p>
    <p>Trotzdem würde ich nicht einfach irgendeine Daiwa- oder Shimano-Rolle bestellen. Der Markenname sagt noch nicht, ob die Rolle zu seiner Rute und seiner Art zu angeln passt. Bei einer Rolle ist das genaue Modell wichtiger als das Logo auf dem Karton.</p>

    <h2 id="modell">So findest du heraus, welche Rolle er wirklich meint</h2>
    <ol>
      <li><strong>Hör auf den vollständigen Namen.</strong> Wenn er von einer Rolle erzählt, merk dir neben Daiwa oder Shimano auch Modell und Zahl. Gerade die Zahl kann für die Größe entscheidend sein.</li>
      <li><strong>Nutze ein vorhandenes Foto.</strong> Hat er dir die Rolle schon einmal auf dem Handy gezeigt, frag nach dem Bild oder dem Link. Dann landet genau dieser Wunsch auf deiner Geschenkkarte.</li>
      <li><strong>Frag seinen Angelkumpel.</strong> Ein guter Freund weiß oft, worüber er seit Wochen redet. Bitte ihn ausdrücklich, nichts zu verraten.</li>
      <li><strong>Geh in seinen Lieblingsangelladen.</strong> Wenn er dort bekannt ist, kann das Team vielleicht einordnen, welche Rolle zu seiner vorhandenen Ausrüstung und seinem Budget passt. Ohne sichere Information lässt du ihn später selbst auswählen.</li>
    </ol>
    <p>Nur die alte Rolle zu fotografieren reicht nicht immer. Vielleicht sucht er bewusst etwas für eine andere Rute oder eine andere Angelart. Im Zweifel bleibt der Zuschuss offen – aber die Karte zeigt, welchem Wunsch er dienen soll.</p>

    <h2 id="verpacken">So wird aus Geld ein persönliches Geschenk</h2>
    <p>Druck ein Bild seiner Wunschrolle aus und kleb es auf einen festen Umschlag. Schreib den Modellnamen darunter, wenn du ihn sicher kennst. In den Umschlag kommt entweder ein Gutschein seines Lieblingsangelladens oder deine selbst geschriebene Zusage über den Betrag.</p>
    <p>Du musst nicht so tun, als würdest du damit die ganze Rolle bezahlen. Ein ehrlicher Zuschuss ist besser als ein großer technischer Fehlkauf. Persönlich wird er durch den Bezug: Du hast zugehört, du kennst seinen Wunsch und du hilfst ihm, ihn sich zu erfüllen.</p>

    <h2 id="textvorlage">Ein Text für deinen Gutschein</h2>
    <blockquote>Ich weiß, dass du bei deiner Angelrolle ganz genau weißt, was zu dir passt. Deshalb habe ich dir nicht irgendeine ausgesucht. Dieser Zuschuss gehört zu deiner Traumrolle. Du suchst das richtige Modell aus – und ich möchte später das erste Foto sehen, auf dem sie mit am Wasser ist.</blockquote>
    <p>Wenn du das genaue Modell kennst, ersetze „deiner Traumrolle“ durch den vollständigen Namen. Das ist nur eine kleine Änderung, zeigt ihm aber sofort: Du hast nicht irgendeinen Gutschein besorgt, sondern seinen Wunsch wirklich mitbekommen.</p>

    <h2>Was am Ende in Erinnerung bleibt</h2>
    <p>Eine gute Rolle begleitet einen Angler oft viele Jahre. Vielleicht weiß er später nicht mehr, welcher Geldschein in welchem Umschlag lag. Aber er wird wissen, wer zugehört hat, als er zum dritten Mal von genau diesem Modell erzählt hat. Genau darin steckt das eigentliche Geschenk.</p>
    <p><strong>Dein nächster Schritt:</strong> Sichere jetzt – wenn möglich – Modellname und Größe. Druck dann das Bild aus und gestalte mit der Vorlage den Umschlag für seine Traumrolle.</p>
    <p><a href="${partner}">← Zurück zu den Geschenkideen für deinen Partner</a></p>`,[]);
  const sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...pages.keys()].map(p=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>';
  return {pages,head,entry,sitemap,artwork,previews};
};
