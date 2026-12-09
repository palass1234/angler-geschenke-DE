const halls = [
  { id: 'flur', title: 'Im Flur', time: '05:42', ratio: 2, face: [.52,.24], words: 'Kommst du mit? Der See ist gleich da.',
    gift: [.795,.626], titleGift: 'Stirnlampe', verb: 'Licht anheben', why: 'Damit er beim Packen beide Hände frei hat.',
    exits: [[.15,.44,1,'Zum See']], pitch: 0, yaw: 0 },
  { id: 'see', title: 'Am Wasser', time: '07:16', ratio: 2, face: [.31,.18], words: 'Siehst du den roten Punkt da draußen?',
    gift: [.451,.55], titleGift: 'Angelhandschuhe', verb: 'Den Stoff fühlen', why: 'Warme Hände. Freie Fingerspitzen für den Knoten.',
    exits: [[.89,.59,2,'Mit nach Hause'],[.075,.52,0,'Zum Flur']], pitch: 0, yaw: -.12 },
  { id: 'zimmer', title: 'Unter Freunden', time: '17:38', ratio: 1.5, face: [.59,.34], words: 'Guck mal. Genau da saßen wir.',
    gift: [.497,.72], titleGift: 'Sein See als Fotoabzug', verb: 'Foto ansehen', why: 'Für den Morgen, von dem er immer noch erzählt.',
    exits: [[.065,.51,-1,'Zur Anglerauswahl'],[.923,.36,1,'Noch mal ans Ufer']], pitch: -.035, yaw: 0 }
];
const phases = ['vorher','am-wasser','zuhause'];
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const TAU = Math.PI * 2;
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
const url = index => index < 0 ? '#auswahl' : '#angeltag/jung/' + phases[index];
const asset = name => '/assets/' + name + '.webp';
const degrees = angle => angle * 180 / Math.PI;
const worldWidth = 2.64;
const memoKey = 'angler-papierwelt-funde-v1';

export function makePaperWorld(root) {
  const view = root.querySelector('.welt-blick');
  const camera = root.querySelector('.welt-kamera');
  const tags = root.querySelector('.welt-zonen');
  const note = root.querySelector('.welt-fundzettel');
  const mark = note.querySelector('a');
  const hint = root.querySelector('.welt-hilfe');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(memoKey) || '[]')); } catch {}
  let index = -1, place, request = 0, last = 0, width, height, focal;
  let x, z, yaw, pitch, targetX, targetZ, targetYaw, targetPitch;
  let anchors = [], giftLayer, giftPos, hasGift = false, lifted = 0;
  let pointer = null, travelling = false, timer, revealTimer, voiceTimer;
  const keys = new Set();

  function point(u,v,depth) {
    return {x:(u-.5)*worldWidth*depth, y:(.5-v)*worldWidth*depth/place.ratio, z:depth};
  }

  function transform(pos,w,h,angle=0,tilt=0) {
    return 'translate3d('+pos.x+'px,'+(-pos.y)+'px,'+(-pos.z)+'px) rotateY('+angle+'rad) rotateX('+tilt+'rad) translate('+(-w/2)+'px,'+(-h/2)+'px)';
  }

  function plane(pos,w,h,src,style='',angle=0,tilt=0) {
    const node = document.createElement('div');
    node.className = 'welt-ebene '+style;
    node.style.cssText = 'width:'+w+'px;height:'+h+'px;transform:'+transform(pos,w,h,angle,tilt);
    const child = document.createElement(src ? 'img' : 'i');
    if (src) {child.src=asset(src);child.alt='';child.draggable=false;}
    node.append(child);
    camera.append(node);
    return node;
  }

  function surround() {
    const radius = 1750, count = 16, wallH = 2150;
    const wallW = 2*radius*Math.tan(Math.PI/count);
    for(let i=0;i<count;i++) {
      const angle=(i/count-.5)*TAU;
      const wall=document.createElement('div');
      wall.className='raumwand';
      wall.style.cssText='width:'+(wallW+2)+'px;height:'+wallH+'px;background-image:url('+asset('raum-'+place.id)+');background-size:'+count*100+'% 100%;background-position:'+i*100/(count-1)+'% center;transform:'+transform({x:radius*Math.sin(angle),y:0,z:radius*Math.cos(angle)},wallW+2,wallH,-angle);
      camera.append(wall);
    }
    // A real horizontal floor closes the ring even when looking down close to a wall.
    const floor=plane({x:0,y:-680,z:0},4100,4100,null,'boden',0,Math.PI/2);
    floor.replaceChildren();
    floor.style.background='#827052 url('+asset('boden-'+place.id)+') repeat';
    floor.style.backgroundSize='360px 240px';
  }

  function buildRoom() {
    camera.replaceChildren(); surround();
    for(const [suffix,depth,style] of [['grund',1090,'kulisse'],['figur',815,'schicht atmet'],['fund',790,'schicht']]) {
      const w=worldWidth*depth;
      const layer=plane({x:0,y:0,z:depth},w,w/place.ratio,'welt-'+place.id+'-'+suffix,style);
      if(suffix==='fund') giftLayer=layer;
    }
    if(index===1) {
      for(const [lx,lz,h,a] of [[-470,520,380,-.16],[595,640,310,.18],[-790,265,430,.68],[830,-110,400,-.8]]) {
        plane({x:lx,y:-330+h*.5,z:lz},h*.52,h,'raum-schilf','schwingt',a);
      }
      const float=point(.838,.587,1040);
      plane(float,72,8,null,'ringe');
    } else {
      for(let i=0;i<14;i++) {
        const pos={x:Math.sin(i*9.3)*500,y:Math.cos(i*7.7)*230,z:430+(i%5)*90};
        const dust=plane(pos,2+i%3,2+i%3,null,'staub');
        dust.firstChild.style.animationDelay=(-i*.73)+'s';
      }
    }
    giftPos=point(...place.gift,790);
  }

  function addAnchor(pos,label,href,kind,dest) {
    const link=document.createElement('a');
    link.className='welt-anker '+kind; link.href=href; link.setAttribute('aria-label',label);
    const dot=document.createElement('span');dot.className='punkt';dot.ariaHidden='true';
    const flag=document.createElement('span');flag.className='fahne';flag.textContent=label;
    link.append(dot,flag); tags.append(link);
    const anchor={pos,label,link,flag,dest,kind};
    link.addEventListener('click',event=>{
      event.preventDefault();
      if(travelling) return;
      if(kind==='fund') {
        hasGift=!hasGift;
        note.hidden=!hasGift;
        if(hasGift) { aim(pos,.12); refreshNote(); }
        link.setAttribute('aria-expanded',String(hasGift));
        hint.hidden=hasGift;
        if(hasGift) mark.focus({preventScroll:true});
      } else if(kind==='stimme') {
        root.classList.add('spricht');
        hint.hidden=true;
        const line=root.querySelector('.welt-stimme');
        line.textContent='„'+place.words+'“';
        clearTimeout(voiceTimer);
        voiceTimer=setTimeout(()=>{line.textContent='';root.classList.remove('spricht');hint.hidden=hasGift;},4200);
      } else travel(anchor);
    });
    if(kind==='fund') {link.setAttribute('aria-expanded','false');link.setAttribute('aria-controls','fundzettel');}
    anchors.push(anchor);
  }

  function refreshNote() {
    note.querySelector('strong').textContent=place.titleGift;
    note.querySelector('span').textContent=place.why;
    mark.textContent=saved.has(place.id)?'✓ Für ihn gemerkt':'Für ihn merken';
  }
  mark.addEventListener('click',event=>{
    event.preventDefault();
    if(saved.has(place.id)) saved.delete(place.id); else saved.add(place.id);
    try {localStorage.setItem(memoKey,JSON.stringify([...saved]));} catch {}
    refreshNote();
  });

  function aim(pos,step) {
    const dx=pos.x-x, dz=pos.z-z;
    targetYaw=yaw+wrap(Math.atan2(dx,dz)-yaw);
    targetPitch=clamp(Math.atan2(pos.y,Math.hypot(dx,dz)),-.36,.36);
    targetX=clamp(x+dx*step,-360,360);targetZ=clamp(z+dz*step,-320,340);
  }

  function travel(anchor) {
    if(travelling) return;
    travelling=true;keys.clear();pointer=null;root.classList.remove('zieht');
    hasGift=false; note.hidden=true;aim(anchor.pos,.30);
    clearTimeout(revealTimer);
    revealTimer=setTimeout(()=>root.classList.add('wechselt'),reduced.matches?0:290);
    timer=setTimeout(()=>{location.hash=url(anchor.dest);},reduced.matches?20:580);
  }

  function resize() {
    width=root.clientWidth;height=root.clientHeight;
    focal=height/(width<height?1.38:1.13);
    view.style.perspective=focal+'px';
  }
  const observer=new ResizeObserver(()=>{if(index>=0) {resize();wake();}});observer.observe(root);

  function show(next) {
    hide();
    index=next;place=halls[next];
    document.body.classList.add('in-der-welt');root.hidden=false;
    const title=root.querySelector('h1');title.textContent=place.title;
    title.setAttribute('aria-description',[
      'Der junge Angler packt im Flur. Auf der Bank liegt die Stirnlampe, durch die offene Tür geht es zum See.',
      'Ihr sitzt am Wasser. Vor seinen Händen schwingt das Schilf. Draußen auf dem See treibt die Pose.',
      'Zwei gleichaltrige Freunde am Tisch. Zwischen ihren Händen liegt ein Foto vom See.'
    ][index]);
    root.querySelector('time').textContent=place.time;
    hint.textContent=matchMedia('(pointer:coarse)').matches?'Ziehen zum Umsehen · Auf den Boden tippen zum Gehen':'Ziehen zum Umsehen · Pfeiltasten zum Gehen';
    hint.hidden=false;note.hidden=true;hasGift=false;lifted=0;
    root.classList.remove('erkundet','wechselt','spricht');
    x=z=targetX=targetZ=0;yaw=targetYaw=place.yaw;pitch=targetPitch=place.pitch;
    resize();buildRoom();anchors=[];tags.replaceChildren();
    addAnchor(giftPos,place.verb,'#fundzettel','fund');
    for(const [u,v,dest,label] of place.exits) addAnchor(point(u,v,1080),label,url(dest),'weg',dest);
    addAnchor(point(...place.face,815),'Ihm zuhören','#stimme','stimme');
    title.focus({preventScroll:true}); last=0; render(0);
  }

  function hide() {
    index=-1;travelling=false;pointer=null;keys.clear();clearTimeout(timer);clearTimeout(revealTimer);
    clearTimeout(voiceTimer);root.querySelector('.welt-stimme').textContent='';
    cancelAnimationFrame(request);request=0;root.hidden=true;document.body.classList.remove('in-der-welt');
    root.classList.remove('zieht');camera.replaceChildren();anchors=[];tags.replaceChildren();
  }

  function move(forward,side) {
    const s=Math.sin(targetYaw), c=Math.cos(targetYaw);
    targetX=clamp(targetX+s*forward+c*side,-360,360);
    targetZ=clamp(targetZ+c*forward-s*side,-320,340);
    root.classList.add('erkundet');
    if(forward>0 && targetZ>=320) {
      const path=anchors.find(a=>a.dest!==undefined &&
        Math.abs(wrap(Math.atan2(a.pos.x-targetX,a.pos.z-targetZ)-targetYaw))<.21);
      if(path) travel(path);
    }
  }

  function locate(anchor,sy,cy,sp,cp) {
    const pos=anchor.pos;
    const dx=pos.x-x,dz=pos.z-z,dy=pos.y+(anchor.kind==='fund'?lifted*(index===1?2:24):0);
    const right=cy*dx-sy*dz, ahead=sy*dx+cy*dz;
    const depth=cp*ahead+sp*dy, up=cp*dy-sp*ahead;
    let px=width/2+right*focal/Math.max(1,depth),py=height/2-up*focal/Math.max(1,depth);
    const gap=width<520?74:82;
    const edge=depth<30||px<28||px>width-28;
    if(anchor.kind==='stimme') {
      anchor.link.hidden=edge||py<72||py>height-36;
      if(anchor.link.hidden) return;
    }
    if(edge) {
      const bearing=wrap(Math.atan2(dx,dz)-yaw);
      px=bearing<0?gap:width-gap;
      py=height*(anchor.kind==='fund' ? .60 : anchor===anchors[1] ? .37 : .78);
      anchor.flag.textContent=bearing<0?'‹ '+anchor.label:anchor.label+' ›';
    } else anchor.flag.textContent=anchor.label;
    px=clamp(px,gap,width-gap);
    py=clamp(py,99,height-65);
    anchor.link.classList.toggle('am-rand',edge);
    anchor.link.style.transform='translate('+px+'px,'+py+'px) translate(-50%,-50%)';
  }

  function wake() {
    if(index>=0&&!request) {last=0;request=requestAnimationFrame(render);}
  }

  function render(now) {
    request=0;
    if(index<0) return;
    const dt=last?Math.min(.045,(now-last)/1000):0;last=now;
    const held=(...codes)=>Number(codes.some(code=>keys.has(code)));
    if(keys.size&&!travelling) {
      const forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
      const side=held('KeyD')-held('KeyA');
      targetYaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*1.35;
      if(forward||side) move(forward*dt*225,side*dt*225);
    }
    const ease=reduced.matches?1:1-Math.exp(-dt*10);
    x+=(targetX-x)*ease;z+=(targetZ-z)*ease;yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;
    lifted+=((hasGift?1:0)-lifted)*ease;
    camera.style.transform='translateZ('+focal+'px) rotateX('+degrees(pitch)+'deg) rotateY('+degrees(yaw)+'deg) translate3d('+(-x)+'px,0,'+z+'px)';
    const giftW=worldWidth*790;
    giftLayer.style.transform=transform({x:0,y:(index===1?2:24)*lifted,z:790-(index===1?2:22)*lifted},giftW,giftW/place.ratio);
    if(index===2) giftLayer.firstChild.style.transform='rotate('+(-4*lifted)+'deg)';
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    for(const anchor of anchors) locate(anchor,sy,cy,sp,cp);
    const moving=Math.abs(targetX-x)+Math.abs(targetZ-z)>.025 ||
      Math.abs(targetPitch-pitch)+Math.abs(targetYaw-yaw)>.00008 ||
      Math.abs((hasGift?1:0)-lifted)>.001;
    if(keys.size||moving) request=requestAnimationFrame(render);
  }

  root.addEventListener('pointerdown',event=>{
    if(travelling||event.target.closest('a, .welt-fundzettel')||!event.isPrimary||event.button!==0) return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,drag:false};
    root.setPointerCapture(event.pointerId);
  });
  root.addEventListener('pointermove',event=>{
    if(!pointer||event.pointerId!==pointer.id||travelling) return;
    if(Math.hypot(event.clientX-pointer.startX,event.clientY-pointer.startY)>4) pointer.drag=true;
    if(pointer.drag) {
      targetYaw-=(event.clientX-pointer.x)*2.1/Math.max(width,420);
      targetPitch=clamp(targetPitch+(event.clientY-pointer.y)*1.6/height,-.47,.47);
      root.classList.add('zieht','erkundet');
    }
    pointer.x=event.clientX;pointer.y=event.clientY;
  });
  root.addEventListener('pointerup',event=>{
    if(!pointer||event.pointerId!==pointer.id) return;
    if(!pointer.drag&&!travelling) {
      if(hasGift) {hasGift=false;note.hidden=true;anchors[0].link.setAttribute('aria-expanded','false');hint.hidden=false;}
      else if(event.clientY>height*.55) move(105,(event.clientX/width-.5)*185);
      else targetYaw+=(event.clientX/width-.5)*.8;
    }
    pointer=null;root.classList.remove('zieht');
  });
  root.addEventListener('lostpointercapture',()=>{pointer=null;root.classList.remove('zieht');});
  root.addEventListener('wheel',event=>{
    if(index<0||travelling||event.ctrlKey) return;
    event.preventDefault();move(clamp(event.deltaY*.8,-85,85),clamp(event.deltaX*.6,-60,60));
  },{passive:false});
  window.addEventListener('keydown',event=>{
    if(index<0||event.metaKey||event.ctrlKey||event.altKey) return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD'].includes(event.code)) {
      event.preventDefault();keys.add(event.code);root.classList.add('erkundet');
    }
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',()=>keys.clear());
  for(const name of ['pointermove','pointerup','wheel','click']) root.addEventListener(name,wake,{passive:true});
  window.addEventListener('keydown',wake);
  return {show,hide};
}
