'use strict';
// Build the worker and its cooperative fallback from the same geometry code.
function prepare(source){
  function part(start,end){
    const i=source.indexOf(start),j=source.indexOf(end,i)
    if(i<0||j<0) throw Error('Missing finder section: '+start)
    return source.slice(i,j)
  }
  const water=part('const map=new Uint8Array',' for(const [i,name]')
  const grid=part('const steps=128',' gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER')
  const points=part('const rigs=portraitPins.map','  const buffer=gl.createBuffer()')
  const geometry=`function* geometry(edges,portraitPins){
    ${water.replace('const i=x>>5','if(x%64===0)yield; const i=x>>5')}
    yield
    ${grid.replace('for(let i=0;i<steps;i++){','for(let i=0;i<steps;i++){ if(!i && j%32===0)yield;')}
    const rigs=[]
    for(const [n,pins] of portraitPins.entries()){
      ${points.slice(points.indexOf('const w=')).replace('const u=i/steps','if(!i && j%8===0)yield; const u=i/steps')}
      rigs.push(new Float32Array(data))
    }
    return {map,indices:new Uint16Array(indices),rigs}
  }`
  const worker=geometry+`
  self.onmessage=({data})=>{
    const it=geometry(...data)
    let step
    do {step=it.next()} while(!step.done)
    const result=step.value
    postMessage(result,[result.map.buffer,result.indices.buffer,...result.rigs.map(r=>r.buffer)])
  }`
  const url='/motion-'+require('node:crypto').createHash('sha256').update(worker).digest('hex').slice(0,16)+'.js'
  const start=part('Promise.all([bg.decode()', '\n})()')
  const setup=runtime.toString()
  const html=source.replace(water,'').replace(grid,'')
    .replace(points,'const rigs=vertices.map((data,n)=>{\n  '+points.match(/const w=.*\n/)[0])
    .replace('new Float32Array(data),gl.STATIC_DRAW','data,gl.STATIC_DRAW')
    .replace('new Uint16Array(indices),gl.STATIC_DRAW','indices,gl.STATIC_DRAW')
    .replace('function paperLake()','function paperLake(map)')
    .replace('function rigPortraits()','function rigPortraits(indices,vertices)')
    .replace('gl.UNSIGNED_BYTE,bg)','gl.UNSIGNED_BYTE,textureSource(bg))')
    .replace('gl.UNSIGNED_BYTE,img)','gl.UNSIGNED_BYTE,textureSource(img))')
    .replace(/^(bg|reed|faces|family|grain)\.src=/gm,'$1.dataset.src=')
    .replace('if(loaded&&!raf&&!document.hidden)','if(loaded&&lake.classList.contains("ready")&&!raf&&!document.hidden)')
    .replace('const selectedIndex=index','const selectedIndex=index\n if(!loaded)await loadScene()\n if(!loaded||index!==selectedIndex||lake.inert||phase||direction)return')
    .replace(start,()=>geometry+'\nconst workerURL='+JSON.stringify(url)+'\n'+setup.slice(setup.indexOf('{')+1,-1))
  return {html,url,worker}
}

// Runs in the existing lake closure, alongside the original renderer.
function runtime(){
 const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0))
 async function cooperative(){
   const it=geometry(edges,portraitPins)
   for(;;){
     const until=performance.now()+4
     do{
       const step=it.next()
       if(step.done)return step.value
     }while(performance.now()<until)
     await nextTask()
   }
 }
 async function calculate(){
   let worker,timer
   try{
     worker=new Worker(workerURL)
     return await new Promise((resolve,reject)=>{
       timer=setTimeout(reject,10000)
       worker.onmessage=e=>resolve(e.data)
       worker.onerror=worker.onmessageerror=reject
       worker.postMessage([edges,portraitPins])
     })
   }catch{return cooperative()}
   finally{clearTimeout(timer);worker?.terminate()}
 }
 // Stage decoded pixels on a same-origin canvas before WebGL upload.
 function textureSource(image){
   if(!image.complete||!image.naturalWidth||!image.naturalHeight)throw Error('Missing texture')
   const surface=document.createElement('canvas')
   surface.width=image.naturalWidth
   surface.height=image.naturalHeight
   surface.getContext('2d').drawImage(image,0,0)
   return surface
 }
 let scene,mesh,initializing=false,waterDone=false,portraitsDone=false
 const visible=()=>!document.hidden && lake.classList.contains('ready')
 const active=()=>visible()&&!quiet.matches&&phase<.73
 async function animateScene(){
   if(!active()||!loaded||initializing||portraitsDone)return
   initializing=true
   try{
     const buffers=await(mesh??=calculate())
     await nextTask()
     if(!active())return
     if(!waterDone){
       waterDone=true
       try{waterFrame=paperLake(buffers.map)}catch(e){console.warn(e)}
       wake()
     }
     await nextTask()
     if(!active())return
     portraitsDone=true
     try{movingPortrait=rigPortraits(buffers.indices,buffers.rigs)}catch(e){console.warn(e)}
     mesh=null
     wake()
   }finally{initializing=false}
 }
 function loadScene(){
   if(scene)return scene
   grain.src=grain.dataset.src
   scene=Promise.all([bg,reed,faces,family].map(img=>{
     img.src=img.dataset.src
     return img.decode()
   })).then(()=>{
     loaded=true
     resize()
     go(index)
     animateScene()
   }).catch(()=>{
     const fallback=()=>{if(!lake.inert)location.assign('/geschenkideen/')}
     new MutationObserver(fallback).observe(lake,{attributes:true,attributeFilter:['inert']})
     fallback()
   })
   return scene
 }
 function prepareScene(){
   if(document.hidden)return
   loadScene()
   if(!quiet.matches&&!portraitsDone)mesh??=calculate()
 }
 function update(){
   if(!visible()){
     cancelAnimationFrame(raf)
     raf=0
     return
   }
   prepareScene()
   animateScene()
   wake()
 }
 go(index)
 new MutationObserver(update).observe(lake,{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',update)
 quiet.addEventListener('change',update)
 document.querySelector('main').addEventListener('pointerdown',prepareScene,{once:true,passive:true})
 document.querySelector('body>button').addEventListener('click',prepareScene,{once:true})
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(window.requestIdleCallback)requestIdleCallback(prepareScene,{timeout:1500})
   else setTimeout(prepareScene,150)
 }))
}
module.exports=prepare
