const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {footer,pages}=require('./legal.js');
const analytics = fs.readFileSync(path.join(__dirname, 'analytics.js'),'utf8')
  .replace('Datenschutz bei Google</a>', 'Datenschutz bei Google</a> · <a href="/datenschutz" target="_blank" rel="noopener">Datenschutz</a> · <a href="/impressum" target="_blank" rel="noopener">Impressum</a>');
const partnerCSS = fs.readFileSync(path.join(__dirname,'assets/partnerlinks.css'),'utf8');
const partnerJS = fs.readFileSync(path.join(__dirname,'assets/partnerlinks.js'),'utf8')
  .replace('Bei Red Perch ansehen', 'Eigenwerbung · Bei Red Perch ansehen')
  .replace('Bei Amazon ansehen', 'Werbung · Bei Amazon ansehen')
  .replaceAll("link.target =", "link.referrerPolicy = 'no-referrer'; link.target =");
const source = fs.readFileSync(path.join(__dirname, 'index.html'),'utf8');
const seo = require('./seo.js')(source,partnerJS);
// Keep the original finder intact for SEO extraction. Serve its artwork separately.
const {createHash}=require('node:crypto');
const images=new Map();
const finder=source
  .replace(/const boy=new Image\(\),shed=new Image\(\)\s+boy\.src='[^']+'\s+shed\.src='[^']+'\s+const readyRoom=Promise\.all\(\[boy\.decode\(\),shed\.decode\(\)\]\)/,'')
  .replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g,(_,data)=>{
    const bytes=Buffer.from(data,'base64');
    const id=createHash('sha256').update(bytes).digest('hex').slice(0,24);
    const url='/bilder/'+id+'.webp';
    images.set(url,bytes);
    return url;
  })
  .replaceAll('.map(src=>{const img=new Image();img.src=src;return img})',
    source.includes('await Promise.all(profile.pictures.map(img=>img.decode()))')
      ? '.map(src=>{const img=new Image();img.dataset.src=src;return img})'
      : '$&')
  .replace('await Promise.all(profile.pictures.map(img=>img.decode()))',`
    try {
      await Promise.all(profile.pictures.map(img=>{
        if(img.dataset.src && !img.naturalWidth) img.src=img.dataset.src
        return img.decode()
      }))
    } catch {
      if(index===selectedIndex && !lake.inert && !phase && !direction)
        location.assign('/geschenkideen/'+['sohn','partner','papa','opa'][selectedIndex]+'/')
      return
    }`)
const motion=require('./motion.js')(finder)
const app = Buffer.from(motion.html
  .replace(/<meta name="description"[^>]*>/,()=>seo.head)
  .replace('</html>',()=>seo.entry+'</html>')
  .replace('</html>',()=>footer+'</html>')
  .replace('</title>', '</title><script defer src="/analytics.js"></script>')
  .replace('<style>', () => '<style>'+partnerCSS+'</style><script>'+partnerJS+'</script>\n<style>')
  .replace('function catalogue(){', `function addProducts(){
 const pictures=new Map(${JSON.stringify([...seo.previews]).replaceAll('<','\\\\u003c')})
 const cards=[...find('.list').querySelectorAll('article')]
 for(let i=0;i<cards.length;i+=3){
  const group=cards.slice(i,i+3)
  const numbers=group.map(card=>card.querySelector('span').textContent)
  for(const card of group){
   const title=card.querySelector('b')
   const src=pictures.get(title.textContent)
   if(src && !card.querySelector('.gift-preview')){
    const image=document.createElement('img')
    image.alt=''
    image.className='gift-preview'
    image.width=318
    image.height=232
    image.loading='lazy'
    image.decoding='async'
    image.style.cssText='display:block;width:100%;max-width:318px;height:auto;border-radius:6px;margin-bottom:12px'
    image.src=src
    title.before(image)
   }
   window.addGiftLinks?.(title.parentElement,title.textContent)
  }
  // Platz 1 bleibt auch bei drei verlinkbaren Ideen werbefrei.
  const first=group.find(card=>!card.querySelector('.gift-links')) || group[0]
  first.querySelector('.gift-links')?.remove()
  if(first!==group[0]){
   group[0].before(first)
   group.splice(group.indexOf(first),1)
   group.unshift(first)
   group.forEach((card,j)=>card.querySelector('span').textContent=numbers[j])
  }
 }
}
function catalogue(){`)
  .replace(/^( +)route\.scrollTop=0/gm, '$1addProducts()\n$1route.scrollTop=0'));
const gzip = require('node:zlib').gzipSync(app);
const previous = new Set(['/auswahl_deines_anglers','/index.html','/start','/start-2','/start-3','/angeltag','/geschenkefinder','/merkliste','/geschenkideen/kaffee-am-ufer','/geschenkideen/zeit-am-wasser','/geschenkideen/karte-vom-lieblingssee','/geschenkideen/trocken-unterwegs']);
http.createServer((req,res)=>{
  function send(status,type,body,extra={}) {
    res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff',...extra});
    res.end(req.method==='HEAD'?undefined:body);
  }
  if (!['GET','HEAD'].includes(req.method)) return send(405,'text/plain','',{Allow:'GET, HEAD'});
  let url;
  try {url=new URL(req.url,'http://localhost');} catch {return send(400,'text/plain','Ungültiger Pfad');}
  const p=url.pathname;
  if(p===motion.url)return send(200,'text/javascript; charset=utf-8',motion.worker,{'Cache-Control':'public, max-age=31536000, immutable'})
  if(images.has(p)) return send(200,'image/webp',images.get(p),{'Cache-Control':'public, max-age=31536000, immutable'});
  if(seo.artwork?.has(p)) return send(200,'image/webp',seo.artwork.get(p),{'Cache-Control':'public, max-age=86400'});
  if(seo.pages.has(p+'/')) return send(301,'text/plain','',{Location:p+'/'+url.search});
  if(seo.pages.has(p)) return send(200,'text/html; charset=utf-8',seo.pages.get(p),{'Referrer-Policy':'no-referrer'});
  const legalPage=pages.get(p.replace(/\/$/,''));
  if(legalPage) {
    const key=p.replace(/\/$/,'');
    const desc=key==='/impressum'?'Anbieter, Kontakt und Hinweise zur Werbung und zu Partnerlinks auf angler-geschenke.de.':'Informationen zu Datenschutz, Hosting, Statistik und deinen Einwilligungen auf angler-geschenke.de.';
    return send(200,'text/html; charset=utf-8',legalPage.replace('</title>',`</title><meta name="description" content="${desc}"><link rel="canonical" href="https://angler-geschenke.de${key}">`),{'Referrer-Policy':'no-referrer'});
  }
  if (p==='/analytics.js') return send(200,'text/javascript; charset=utf-8',analytics,{'Cache-Control':'no-cache'});
  if (previous.has(p.replace(/\/$/,''))) return send(301,'text/plain','',{Location:'/'+url.search});
  if (p==='/') {
    const compressed = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    return send(200,'text/html; charset=utf-8',compressed ? gzip : app,{
      'Cache-Control':'no-cache',Vary:'Accept-Encoding',
      ...(compressed ? {'Content-Encoding':'gzip'} : {})
    });
  }
  if (p==='/google44423315ddbbe10e.html') return send(200,'text/html; charset=utf-8',fs.readFileSync(path.join(__dirname,'google44423315ddbbe10e.html')));
  if (p==='/robots.txt') return send(200,'text/plain; charset=utf-8','User-agent: *\nAllow: /\nSitemap: https://angler-geschenke.de/sitemap.xml');
  if (p==='/sitemap.xml') return send(200,'application/xml',seo.sitemap);
  send(404,'text/html; charset=utf-8','<html lang="de"><title>Seite nicht gefunden</title><p>Hier führt kein Weg ans Wasser. <a href="/">Zur Geschenkbox</a></p></html>');
}).listen(Number(process.env.PORT||3000),'0.0.0.0');


