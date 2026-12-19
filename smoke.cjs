const assert=require('node:assert/strict')
const http=require('node:http')
const original=http.createServer
let serve
try{http.createServer=f=>({listen(){serve=f}});require('./server.js')}finally{http.createServer=original}
function get(url){
 let body
 serve({url,method:'GET',headers:{}},{writeHead(n){assert.equal(n,200)},end(v){body=v.toString()}})
 return body
}
const html=get('/')
const url=html.match(/const workerURL="([^"]+)"/)[1]
new Function(get(url))
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
scripts.forEach(s=>new Function(s))
const lakeScript=scripts.find(s=>s.includes('const lake='))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function test(quiet,fast){
 const frames=[],listeners={},uploads=[]
 let images=0,ready=false,contexts=0,idle
 const gl=new Proxy({getProgramParameter:()=>true,getShaderParameter:()=>true,isContextLost:()=>false,texImage2D(...args){uploads.push(args.at(-1))}}, {get:(o,k)=>o[k]??(()=>{})})
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})})
 const el={clientWidth:375,clientHeight:800,style:{},classList:{contains:()=>ready,toggle(){},add(){}},querySelector:()=>el,querySelectorAll:()=>[el,el,el,el],setAttribute(){},addEventListener(k,f){listeners[k]=f},getContext(type){if(type==='webgl'){contexts++;return gl}return ctx}}
 const doc={...el,getElementById:()=>el,createElement:()=>({...el,tagName:'CANVAS'})}
 class Image{dataset={};set src(v){assert(v.startsWith('/bilder/'));images++} async decode(){await wait(5);this.complete=true;this.naturalWidth=512;this.naturalHeight=512}}
 const env={document:doc,window:{...el,requestIdleCallback:f=>idle=f},Image,matchMedia:()=>({...el,matches:quiet}),MutationObserver:class{observe(){}},requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame(){},requestIdleCallback:f=>idle=f,devicePixelRatio:1,location:{assign(){throw Error('unexpected redirect')}}}
 const run=new Function(...Object.keys(env),lakeScript.replace(/\}\)\(\)\s*$/,'return {update,enterRoom,state:()=>[loaded,direction]} })()').replace(';(()=>{',';return (()=>{'))
 const control=run(...Object.values(env))
 assert.equal(images,0)
 frames.shift()();frames.shift()()
 assert.equal(images,0)
 if(!fast){idle();await wait(40);assert.equal(images,5);assert.equal(contexts,0)}
 ready=true
 control.update()
 const selection=control.enterRoom()
 await selection
 assert.deepEqual(control.state(),[true,1])
 assert.equal(images,8)
 for(let i=0;i<100&&!quiet&&contexts<2;i++)await wait(10)
 assert.equal(contexts,quiet?0:2)
 assert.equal(uploads.filter(v=>v.tagName==='CANVAS').length,quiet?0:3)
 console.log({quiet,fast,images,contexts})
}
test(false,true).then(()=>test(false,false)).then(()=>test(true,true))
