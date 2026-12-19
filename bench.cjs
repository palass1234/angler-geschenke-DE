const fs=require('node:fs'),s=fs.readFileSync('index.html','utf8')
const between=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const data=new Function(between('const edges=','// A shared')+between('const portraitPins=','function breeze')+';return [edges,portraitPins]')()
const original=new Function('edges','portraitPins',`
 const start=performance.now()
 ${between('const map=new Uint8Array',' for(const [i,name]')}
 const water=performance.now()
 ${between('const steps=128',' gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER')}
 ${between('const rigs=portraitPins','  const buffer=gl.createBuffer()')}
 return new Float32Array(data)
 })
 return {map,indices:new Uint16Array(indices),rigs,ms:[water-start,performance.now()-water]}`)
const ref=original(...data)
console.log('cold water, portraits (ms)',ref.ms)
if(fs.existsSync('motion.js')){
 const assert=require('node:assert/strict')
 const {Worker}=require('node:worker_threads')
 const w=new Worker("const self=globalThis;const {parentPort}=require('node:worker_threads');const postMessage=(v,t)=>parentPort.postMessage(v,t);"+require('./motion.js')(s).worker+";parentPort.once('message',data=>onmessage({data}))",{eval:true})
 w.on('message',result=>{
  for(const key of ['map','indices','rigs'])assert.deepEqual(result[key],ref[key])
  console.log('identical buffers',result.rigs.length,result.map.length,result.indices.length)
  w.terminate()
 })
 w.postMessage(data)
}
