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
  function page(path,name,desc,body,items) {
    const trail=[['Geschenkfinder','/'],['Geschenkideen',hub]];
    if(path!==hub) trail.push([name,path]);
    const data={'@type':'CollectionPage',name,description:desc,url:base+path,inLanguage:'de',mainEntity:list(items),
      breadcrumb:{'@type':'BreadcrumbList',itemListElement:trail.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:base+url}))}};
    pages.set(path,`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(name)} · Angler-Geschenke.de</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${base+path}">${json(data)}
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1080px;padding:24px clamp(18px,5vw,64px);background:#faf4e7;color:#123b40;font:17px/1.6 system-ui;overflow-wrap:anywhere}
nav,footer{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:15px}a{color:#874022;text-underline-offset:4px}a:hover{color:#13645c}
h1,h2,h3{font:normal 1.55rem/1.12 Georgia,serif;text-wrap:balance}h1{font-size:clamp(36px,6vw,68px);margin:56px 0 16px}h2{font-size:clamp(26px,4vw,36px);margin:48px 0 18px}h3{margin:0 0 12px}p{max-width:62ch;margin:0 0 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:16px}.hub{grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));margin-top:32px}
article{background:#fffcf5;padding:24px;border:1px solid #e1d4b8;border-radius:18px}article h2{margin:0 0 16px;font-size:27px}
.shop{display:block;background:#174844;color:#fff9e9;padding:12px;border-radius:10px;font:600 15px/1.45 system-ui;margin:10px 0;text-decoration:none}.shop:hover{background:#215d55;color:white}small{display:block;font-size:13px}
footer{margin:48px 0 24px;border-top:1px solid #cbbfa9;padding-top:20px}
</style></head><body><nav aria-label="Brotkrumen">${trail.map(([t,u])=>u===path?esc(t):'<a href="'+u+'">'+esc(t)+'</a>').join(' / ')}</nav>
<main><h1>${esc(name)}</h1><p>${esc(desc)}</p>${body}</main>
<footer><a href="/">Zum Geschenkfinder</a><a href="${hub}">Alle Ideen</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></footer></body></html>`);
  }
  page(hub,total+' Geschenkideen für Angler','Für wen suchst du ein Geschenk? Wähle die Person und vergleiche Ideen für gemeinsame Zeit, praktische Ausrüstung und Erinnerungen ans Wasser.',
    '<div class="grid hub">'+groups.map(g=>`<article><h2><a href="${g.path}">${g.title}</a></h2><p>${g.description}</p><a href="${g.path}">${g.gifts.flat().length} Ideen ansehen →</a></article>`).join('')+'</div>',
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
        items.push({name,url:base+g.path+'#'+id});
        return `<article id="${id}"><h3>${esc(name)}</h3><p>${esc(copy)}</p>${shop}</article>`;
      }).join('')+'</div></section>';
    }).join('');
    page(g.path,g.title,g.description,html,items);
  }
  const sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...pages.keys()].map(p=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>';
  return {pages,head,entry,sitemap};
};
