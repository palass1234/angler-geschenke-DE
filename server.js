const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const canonical = '/auswahl_deines_anglers';
const app = fs.readFileSync(path.join(__dirname, 'index.html'));
const assets = new Map();
const types = {'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const files = ['papierwelt.css','papierwelt.js','auswahl.css','auswahl.js','etappen.js','wind.js',...fs.readdirSync(path.join(__dirname,'assets')).map(name=>'assets/'+name)];
for (const file of files) assets.set('/'+file, {body:fs.readFileSync(path.join(__dirname,file)),type:types[path.extname(file)]});
const previous = new Set(['/angeltag','/geschenkefinder','/merkliste','/geschenkideen/kaffee-am-ufer','/geschenkideen/zeit-am-wasser','/geschenkideen/karte-vom-lieblingssee','/geschenkideen/trocken-unterwegs']);
http.createServer((req,res)=>{
  function send(status,type,body,extra={}) {
    res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff',...extra});
    res.end(req.method==='HEAD'?undefined:body);
  }
  if (!['GET','HEAD'].includes(req.method)) return send(405,'text/plain','',{Allow:'GET, HEAD'});
  let url;
  try {url=new URL(req.url,'http://localhost');} catch {return send(400,'text/plain','Ungültiger Pfad');}
  const p=url.pathname;
  if (p==='/'||previous.has(p)||p===canonical+'/'||(p===canonical&&(url.searchParams.has('moment')||url.searchParams.has('angler')))) return send(302,'text/plain','',{Location:canonical});
  if (p===canonical) return send(200,'text/html; charset=utf-8',app,{'Cache-Control':'no-cache'});
  if (assets.has(p)) {const asset=assets.get(p);return send(200,asset.type,asset.body,{'Cache-Control':'public, max-age=0, must-revalidate'});}
  if (p==='/robots.txt') return send(200,types['.txt'],'User-agent: *\nAllow: /\nSitemap: https://angler-geschenke.de/sitemap.xml');
  if (p==='/sitemap.xml') return send(200,'application/xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://angler-geschenke.de'+canonical+'</loc></url></urlset>');
  send(404,'text/html; charset=utf-8','<html lang="de"><title>Seite nicht gefunden</title><p>Hier führt kein Weg ans Wasser. <a href="'+canonical+'">Zur Anglerauswahl</a></p></html>');
}).listen(Number(process.env.PORT||3000),'0.0.0.0');
