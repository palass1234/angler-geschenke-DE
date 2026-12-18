const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const analytics = fs.readFileSync(path.join(__dirname, 'analytics.js'));
const app = Buffer.from(fs.readFileSync(path.join(__dirname, 'index.html'),'utf8')
  .replace('</title>', '</title><script defer src="/analytics.js"></script>'));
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
  if (p==='/analytics.js') return send(200,'text/javascript; charset=utf-8',analytics,{'Cache-Control':'no-cache'});
  if (previous.has(p.replace(/\/$/,''))) return send(301,'text/plain','',{Location:'/'+url.search});
  if (p==='/') {
    const compressed = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    return send(200,'text/html; charset=utf-8',compressed ? gzip : app,{
      'Cache-Control':'no-cache',Vary:'Accept-Encoding',
      ...(compressed ? {'Content-Encoding':'gzip'} : {})
    });
  }
  if (p==='/robots.txt') return send(200,'text/plain; charset=utf-8','User-agent: *\nAllow: /\nSitemap: https://angler-geschenke.de/sitemap.xml');
  if (p==='/sitemap.xml') return send(200,'application/xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://angler-geschenke.de/</loc></url></urlset>');
  send(404,'text/html; charset=utf-8','<html lang="de"><title>Seite nicht gefunden</title><p>Hier führt kein Weg ans Wasser. <a href="/">Zur Geschenkbox</a></p></html>');
}).listen(Number(process.env.PORT||3000),'0.0.0.0');

