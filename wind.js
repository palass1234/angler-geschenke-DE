// Each vertex stays attached at the root and flexes towards the free paper edge.
const sceneWidth=1536;

function rig(layer,index) {
  const cloud=layer.name.startsWith('wolke');
  const collar=layer.name.startsWith('kragen');
  const loopWidth=sceneWidth+Math.max(0,-layer.box[0]);
  const [rx,ry]=layer.root || [layer.box[0],0];
  const dx=cloud?1:layer.tip[0]-rx, dy=cloud?0:layer.tip[1]-ry;
  const length=Math.hypot(dx,dy);
  const lift=cloud?0:collar?-1.05:-.52*Math.abs(dx)/length;
  return {...layer,cloud,collar,loopWidth,rx,ry,dx,dy,square:length*length,lift,phase:index*.83};
}

// A gust reaches the reeds and each angler in order. Stiff collars lift and
// settle; the clouds keep drifting through the quieter intervals.
function windAt(layer,seconds) {
  if(layer.cloud) {
    return (seconds*layer.speed)%layer.loopWidth;
  }
  const time=seconds-layer.rx/920-(layer.collar ? .12 : 0);
  const gust=.31+.76*Math.sin(time*1.52)+.32*Math.sin(time*2.85+.8)+.22*Math.sin(time*.49);
  const flutter=Math.sin(time*(layer.collar?5.8:4.7)+layer.phase);
  return gust+flutter*(layer.collar ? .22 : .14);
}

function mesh(layers, atlas) {
  const values = [];
  for (const [index, layer] of layers.entries()) {
    const [x,y,w,h] = layer.box;
    const {rx,ry,dx,dy,square,lift}=layer;
    const cols=layer.cloud?1:Math.max(3,Math.ceil(w/10));
    const rows=layer.cloud?1:Math.max(3,Math.ceil(h/10));
    function vertex(i,j) {
      const px = x+w*i/cols, py = y+h*j/rows;
      const along = Math.max(0, Math.min(1, ((px-rx)*dx+(py-ry)*dy)/square));
      const bend = layer.cloud?1:along*along*layer.travel;
      values.push(px, py, (layer.atlas[0]+px-x)/atlas.width,
        (layer.atlas[1]+py-y)/atlas.height, bend, bend*lift, index);
    }
    for (let j=0;j<rows;j++) {
      for (let i=0;i<cols;i++) {
        vertex(i,j); vertex(i+1,j); vertex(i,j+1);
        vertex(i,j+1); vertex(i+1,j); vertex(i+1,j+1);
      }
    }
  }
  return new Float32Array(values);
}

const vertexSource = layerCount => `
attribute vec2 position, texcoord, displacement;
attribute float layerIndex;
varying vec2 uv;
uniform float wind[${layerCount}];
void main(){
  vec2 pixel=position+displacement*wind[int(layerIndex)];
  gl_Position=vec4(pixel*vec2(2./1536.,-2./1024.)+vec2(-1.,1.),0.,1.);
  uv=texcoord;
}`;
const fragmentSource = `
precision mediump float;
uniform sampler2D paper;
varying vec2 uv;
void main(){ gl_FragColor=texture2D(paper,uv); }`;

function gpuRenderer(gl,layers,atlas) {
  function compile(kind,source) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program=gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexSource(layers.length)));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices=mesh(layers,atlas);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  ['position','texcoord','displacement','layerIndex'].forEach((name,index)=>{
    const slot=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,index===3?1:2,gl.FLOAT,false,28,index*8);
  });
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const weights=new Float32Array(layers.length);
  const wind=gl.getUniformLocation(program,'wind[0]');
  return seconds=>{
    gl.clear(gl.COLOR_BUFFER_BIT);
    layers.forEach((layer,i)=>{weights[i]=windAt(layer,seconds);});
    gl.uniform1fv(wind,weights);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/7);
  };
}

// A pinned affine bend also animates each cutout on devices without WebGL.
function canvasRenderer(canvas,layers,atlas) {
  const ctx=canvas.getContext('2d');
  return seconds=>{
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    layers.forEach(layer=>{
      const {box,atlas:uv,rx,ry,dx,dy,travel,square,lift}=layer;
      const offset=windAt(layer,seconds);
      if(layer.cloud) {
        ctx.setTransform(1,0,0,1,rx+offset,ry);
      } else {
        const shift=travel*offset/square;
        ctx.setTransform(1+dx*shift,lift*dx*shift,dy*shift,1+lift*dy*shift,rx,ry);
      }
      ctx.drawImage(atlas,...uv,box[2],box[3],box[0]-rx,box[1]-ry,box[2],box[3]);
    });
  };
}

export async function makeWind(canvas) {
  const image = async name=>{
    const img=new Image();
    img.src='/assets/'+name+'.webp';
    await img.decode();
    return img;
  };
  const [base,atlas,specs]=await Promise.all([image('papiergrund'),image('papierschnitte'),
    fetch('/assets/wind.json').then(response=>{
      if(!response.ok) throw Error('Papierschnitte konnten nicht geladen werden.');
      return response.json();
    })]);
  // Adjacent copies meet off-screen. When the offset wraps, the identical
  // neighbour is already in place in both the GPU and Canvas renderers.
  const layers=specs.map(rig).flatMap(layer=>{
    if(!layer.cloud) return [layer];
    const [x,y,w,h]=layer.box;
    return [-layer.loopWidth,0,layer.loopWidth].map(shift=>({...layer,box:[x+shift,y,w,h]}));
  });
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false});
  let draw;
  if(gl) {
    try { draw=gpuRenderer(gl,layers,atlas); }
    catch { /* The same transparent cutouts work with the 2D renderer below. */ }
  }
  if(!draw) {
    if(gl) {
      const replacement=canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas=replacement;
    }
    draw=canvasRenderer(canvas,layers,atlas);
  }
  return {draw,base};
}
