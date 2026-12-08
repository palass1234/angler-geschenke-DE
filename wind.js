// Each vertex stays attached at the root and flexes towards the free paper edge.
function mesh(layers, atlas) {
  const values = [];
  for (const [index, layer] of layers.entries()) {
    const [x,y,w,h] = layer.box;
    const [rx,ry] = layer.root;
    const dx = layer.tip[0]-rx, dy = layer.tip[1]-ry;
    const length = Math.hypot(dx,dy);
    const cols = Math.max(3,Math.ceil(w/10)), rows = Math.max(3,Math.ceil(h/10));
    // Mostly horizontal breeze. Curls pointing sideways lift at their tips.
    const lift = -.42*Math.abs(dx)/length;
    function vertex(i,j) {
      const px = x+w*i/cols, py = y+h*j/rows;
      const along = Math.max(0, Math.min(1, ((px-rx)*dx+(py-ry)*dy)/(length*length)));
      const bend = along*along*layer.travel;
      values.push(px, py, (layer.atlas[0]+px-x)/atlas.width,
        (layer.atlas[1]+py-y)/atlas.height, bend, bend*lift, rx/750, index*.83);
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

const vertexSource = `
attribute vec2 position, texcoord, displacement, timing;
varying vec2 uv;
uniform float time;
void main(){
  float t=time-timing.x;
  float gust=.65*sin(t*1.35)+.25*sin(t*2.7+.8)+.22*sin(t*.47);
  float breeze=gust+.14*sin(time*4.4+timing.y);
  vec2 pixel=position+displacement*breeze;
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
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexSource));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices=mesh(layers,atlas);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  ['position','texcoord','displacement','timing'].forEach((name,index)=>{
    const slot=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,2,gl.FLOAT,false,32,index*8);
  });
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const time=gl.getUniformLocation(program,'time');
  return seconds=>{
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(time,seconds);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/8);
  };
}

// A pinned affine bend also animates each cutout on devices without WebGL.
function canvasRenderer(canvas,layers,atlas) {
  const ctx=canvas.getContext('2d');
  return seconds=>{
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    layers.forEach(({box,atlas:uv,root,tip,travel},i)=>{
      const [rx,ry]=root, dx=tip[0]-rx, dy=tip[1]-ry;
      const square=dx*dx+dy*dy, t=seconds-rx/750;
      const breeze=.65*Math.sin(t*1.35)+.25*Math.sin(t*2.7+.8)+.22*Math.sin(t*.47)+.14*Math.sin(seconds*4.4+i*.83);
      const shift=travel*breeze/square, lift=-.42*Math.abs(dx)/Math.sqrt(square);
      ctx.setTransform(1+dx*shift,lift*dx*shift,dy*shift,1+lift*dy*shift,rx,ry);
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
  const [base,atlas,layers]=await Promise.all([image('papiergrund'),image('papierschnitte'),
    fetch('/assets/wind.json').then(response=>{
      if(!response.ok) throw Error('Papierschnitte konnten nicht geladen werden.');
      return response.json();
    })]);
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
