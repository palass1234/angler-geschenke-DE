/* Image coordinates are normalized to the artwork, so the same gesture stays
   attached to the paper figure at every viewport size. */
window.createLakePicture = function (frame, still, canvas) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, powerPreference:'low-power'});
  let program,texture,locations,job=0,token=0,active,started=0,lastDraw=0,currentURL='';
  let look=0,desiredLook=0;
  const images=new Map();

  function load(url) {
    if(!images.has(url)) {
      const image=new Image();
      const ready=new Promise((resolve,reject)=>{
        image.onload=()=>resolve(image);
        image.onerror=()=>{images.delete(url);reject(new Error('Bild konnte nicht geladen werden.'));};
      });
      images.set(url,ready);
      image.src=url;
    }
    return images.get(url);
  }
  function compile(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function prepare(){
    const vertex=compile(gl.VERTEX_SHADER,`attribute vec2 p;varying vec2 viewUV;
      void main(){viewUV=p*vec2(.5,-.5)+.5;gl_Position=vec4(p,0.,1.);}`);
    const fragment=compile(gl.FRAGMENT_SHADER,`precision highp float;
      varying vec2 viewUV;uniform sampler2D photo;
      uniform vec2 crop,offset,head,hand;
      uniform float time,pose,look;
      float area(vec2 uv,vec2 c,vec2 radius){vec2 d=(uv-c)/radius;return exp(-dot(d,d)*1.9);}
      vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c)*p;}
      vec2 nod(vec2 uv,vec2 center,float t,float radius){
        vec2 pivot=center+vec2(0.,radius*.61);
        float mask=area(uv,center,vec2(radius*.76,radius));
        return mask*(turn(uv-pivot,.014*sin(t*.9))-(uv-pivot)+vec2(.0006*sin(t),.0014*cos(t*.85)));
      }
      void main(){
        vec2 uv=offset+viewUV*crop;
        float t=time;
        vec2 delta=vec2(0.);
        if(pose<.5){
          delta+=nod(uv,vec2(.163,.40),t,.20)+nod(uv,vec2(.506,.39),t+2.,.22)+nod(uv,vec2(.843,.4),t+4.4,.22);
        }else if(pose>7.5){
          float water=smoothstep(.35,.72,uv.y);
          delta.y+=.0017*water*sin(uv.y*76.+sin(uv.x*9.)+t*.95);
        }else{
          delta+=nod(uv,head,t,.23);
          float weight=area(uv,hand,vec2(.13,.21));
          if(pose<1.5){delta+=weight*vec2(.003*sin(4.*t),.002*cos(3.*t));}
          else if(pose<2.5){vec2 pivot=hand+vec2(-.02,.13);delta+=weight*(turn(uv-pivot,.10*sin(t*4.6))-(uv-pivot));}
          else if(pose<3.5){delta+=area(uv,head+vec2(0.,.18),vec2(.14,.28))*vec2(.0018*sin(4.*t),.004*cos(6.*t));}
          else if(pose<4.5){delta+=weight*vec2(.001,-.012)*sin(min(t,1.8)*1.7);}
          else if(pose<5.5){delta+=weight*vec2(.002*sin(t),.005*cos(t*.8));}
          else if(pose<6.5){delta+=weight*vec2(.008,-.005)*sin(min(t,2.)*1.5);}
        }
        uv+=delta+vec2(.0018*look,0.)*(.25+uv.y);
        gl_FragColor=texture2D(photo,clamp(uv,.001,.999));
      }`);
    program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Bildanimation nicht verfügbar');
    gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const at=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const mode of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,mode,gl.LINEAR);
    locations=Object.fromEntries(['crop','offset','head','hand','time','pose','look'].map(k=>[k,gl.getUniformLocation(program,k)]));
  }
  if(gl)try{prepare();}catch{program=null;}
  function stop(){cancelAnimationFrame(job);job=0;}
  function draw(now){
    job=0;
    if(!program||!active||reduced.matches||document.hidden)return;
    if(now-lastDraw>=38 || lastDraw===0){
      lastDraw=now;
      const {art,spec}=active;
      const aspect=canvas.width/canvas.height,ratio=art.naturalWidth/art.naturalHeight;
      const t=(now-started)/1000;
      const approach=Math.min(t/2.5,1);
      const zoom=spec.pose===3?1+Math.min(t/3.6,1)*.075:spec.pose===6?1+.055*approach:1.003;
      const cx=Math.min(1,aspect/ratio)/zoom,cy=Math.min(1,ratio/aspect)/zoom;
      look+=(desiredLook-look)*.13;
      gl.uniform2f(locations.crop,cx,cy);gl.uniform2f(locations.offset,(1-cx)*spec.focus[0],(1-cy)*spec.focus[1]);
      gl.uniform2fv(locations.head,spec.head);gl.uniform2fv(locations.hand,spec.hand);
      gl.uniform1f(locations.time,t);gl.uniform1f(locations.pose,spec.pose);gl.uniform1f(locations.look,look);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.classList.add('ready');
    }
    job=requestAnimationFrame(draw);
  }
  function refresh(){
    stop();canvas.classList.remove('ready');
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.round(frame.clientWidth*dpr));canvas.height=Math.max(1,Math.round(frame.clientHeight*dpr));
    if(program){gl.viewport(0,0,canvas.width,canvas.height);lastDraw=0;draw(performance.now());}
  }
  async function show(spec) {
    const generation=++token;
    let art;
    try{art=await load(spec.url);}catch{return false;}
    if(generation!==token)return false;
    frame.querySelector('.outgoing')?.remove();
    if(currentURL && currentURL!==spec.url && !reduced.matches){
      const cover=still.cloneNode();cover.removeAttribute('id');cover.className='outgoing';cover.alt='';
      cover.style.objectPosition=still.style.objectPosition;frame.append(cover);
      cover.addEventListener('animationend',()=>cover.remove(),{once:true});
    }
    active={art,spec};currentURL=spec.url;started=performance.now();still.src=spec.url;
    still.style.objectPosition=spec.focus.map(v=>v*100+'%').join(' ');
    frame.setAttribute('aria-label',spec.desc);
    if(program){gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,art);}
    refresh();return true;
  }
  new ResizeObserver(refresh).observe(frame);
  reduced.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
  canvas.addEventListener('webglcontextlost',()=>{program=null;stop();canvas.classList.remove('ready');});
  frame.parentElement.addEventListener('pointermove',e=>{desiredLook=Math.max(-1,Math.min(1,e.clientX/innerWidth*2-1));},{passive:true});
  return {show,preload:url=>load(url).catch(()=>{})};
};
