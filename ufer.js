(() => {
  const {people,person,guestChair,edgeReeds} = window.UferArt;
  const $ = id => document.getElementById(id);
  const stage=$('stage'), actors=$('puppets'), controls=$('controls'), title=$('title'), gift=$('gift');
  const ids=['jung','erwachsen','erfahren'];
  const phases=['wahl','hallo','weg','platz','tee','zeigen','ende'];
  const invitations=['„Komm, ich zeig dir meine Stelle.“','„Heute erzähl ich dir das direkt am See.“','„Für dich hab ich den guten Stuhl dabei.“'];
  const copy={
    wahl:['Ein Morgen zu zweit','Wer ist <em>dein Angler?</em>','Wähle ihn aus. Er nimmt dich mit ans Wasser.'],
    hallo:['Seine Einladung','','Er schaut auf, winkt dir zu und wartet auf dich.'],
    weg:['Unterwegs','Durchs <em>Schilf.</em>','Du hörst seine Schritte. Hinter den Bäumen wird es hell.'],
    platz:['Am Lieblingsplatz','„Hier, der ist <em>für dich.“</em>','Er klappt deinen Stuhl auf. Unter deine Füße legt er eine Matte gegen die Kälte.'],
    tee:['Neben ihm','Dein <em>Lieblingstee.</em>','Er reicht dir den Becher. „Den trinkst du doch sonst nie“, sagst du. Er grinst.'],
    zeigen:['Seine Geschichte','„Genau <em>da draußen.“</em>','„Hier haben wir die besten Chancen.“ Er zeigt auf eine Lücke im Schilf. „Genau da hat mir mal ein richtig großer Fisch gebissen.“'],
    ende:['Euer Morgen','„Fast <em>hatte ich ihn.“</em>','„Kurz vorm Kescher war er weg.“ Er lacht. Du wirst dich an diese Stelle erinnern, auch wenn heute nichts beißt.']
  };
  const thoughts={tee:'„Die Matte war eine gute Idee. Sie hält den Becher mit beiden Händen und schaut schon die ganze Zeit aufs Wasser.“',zeigen:'„Jetzt sitzt sie genau dort, wo ich damals saß. Von hier sieht man die Lücke zwischen den Halmen.“',ende:'„Sonst erzähl ich das zu Hause. Heute kennt sie die Stelle. Ein Foto von uns beiden hier wär schön.“'};
  let step='wahl', id=0, his=false, timer;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  $('reeds').innerHTML=edgeReeds();
  function writeURL(replace=false) {
    const url=new URL(location.href);
    url.search='';
    if(step!=='wahl'){
      url.searchParams.set('angler',ids[id]);url.searchParams.set('moment',step);
      if(his) url.searchParams.set('blick','er');
    }
    history[replace?'replaceState':'pushState'](null,'',url);
  }
  function restore() {
    const p=new URLSearchParams(location.search);
    id=ids.indexOf(p.get('angler'));
    const value=p.get('moment');
    step=id<0?'wahl':phases.includes(value)&&value!=='wahl'?value:'hallo';
    if(id<0)id=0;
    his=!!thoughts[step]&&p.get('blick')==='er';
    render(false);
  }
  function go(next,replace=false) {
    step=next;his=false;writeURL(replace);render(true);
  }
  function button(label,fn,primary=false) {
    const el=document.createElement('button');el.type='button';el.className=primary?'primary':'secondary';el.textContent=label;el.addEventListener('click',fn);controls.append(el);
  }
  function actor(index,pose,x,choose=false) {
    const el=document.createElement('div');
    el.className='actor'+(choose?'':' solo')+(pose==='walk'?' walk-across':'');
    el.style.setProperty('--x',x+'%');
    el.innerHTML=person(index,pose);
    if(choose){
      const b=document.createElement('button');b.type='button';b.className='character-button';b.setAttribute('aria-label','Angler auswählen: '+people[index].age);
      b.innerHTML='<span class="name">'+people[index].age+' <b aria-hidden="true">↗</b></span>';
      b.onclick=()=>{id=index;go('hallo');};el.append(b);
    }
    actors.append(el);
  }
  function shoreProps() {
    const chair=document.createElement('div');chair.className='visitor-chair';
    chair.innerHTML=guestChair();actors.append(chair);
  }
  function render(focus) {
    clearTimeout(timer);
    if(gift.open)gift.close();
    const bank=phases.indexOf(step)>=3, seated=!!thoughts[step];
    stage.dataset.phase=step;stage.dataset.bank=bank;stage.dataset.seated=seated;stage.dataset.view=his?'er':'du';
    $('kicker').textContent=his?'Aus seiner Sicht':copy[step][0];
    title.innerHTML=his?'Sein <em>Blick.</em>':step==='hallo'?invitations[id]:copy[step][1];
    $('hint').textContent=his?thoughts[step]:copy[step][2];
    $('chapter').textContent=bank?'Am Lieblingssee':step==='weg'?'Der Uferweg':'Die Begegnung';
    document.querySelectorAll('.trail i').forEach((el,i)=>el.classList.toggle('done',i<=(bank?2:step==='weg'?1:0)));
    $('restart').hidden=step==='wahl';actors.replaceChildren();controls.replaceChildren();
    if(step==='wahl') {
      people.forEach((p,i)=>actor(i,'idle',[19,50,81][i],true));
    } else if(step==='hallo') {
      actor(id,'wave',[23,50,77][id]);
      button('Mit ihm losgehen →',()=>go('weg'),true);
      button('Anderen Angler wählen',()=>go('wahl'));
    } else if(step==='weg') {
      actor(id,'walk',48);
      button('Am Ufer ankommen →',()=>go('platz',true),true);
      timer=setTimeout(()=>go('platz',true),reduced.matches?800:3400);
    } else {
      if(his){
        const companion=document.createElement('div');companion.className='companion';companion.innerHTML=window.UferArt.companion();actors.append(companion);
      }else{
        actor(id,step==='zeigen'?'point':step==='tee'?'tea':'rest',step==='zeigen'?36:40);
        if(step==='platz')shoreProps();
        if(step==='zeigen'||step==='ende'){const ring=document.createElement('div');ring.className='water-ring';actors.append(ring);}
      }
      if(step==='platz')button('Neben ihn setzen →',()=>go('tee'),true);
      if(step==='tee')button('„Warum genau hier?“ →',()=>go('zeigen'),true);
      if(step==='zeigen')button('„Hast du ihn rausbekommen?“ →',()=>go('ende'),true);
      if(step==='zeigen'||step==='ende')button('Seinen Lieblingssee verschenken ↗',()=>gift.showModal(),step==='ende');
      if(seated)button(his?'Zurück zu deinem Blick':'Sein Blick',()=>{his=!his;writeURL();render(true);});
    }
    if(focus)title.focus({preventScroll:true});
  }
  $('restart').onclick=()=>go('wahl');
  gift.querySelector('.close').onclick=gift.querySelector('.return').onclick=()=>gift.close();
  gift.addEventListener('click',e=>{if(e.target===gift){const r=gift.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gift.close();}});
  window.addEventListener('popstate',restore);
  restore();

  let ctx,noise,gain,chirps,busy=false;
  const toggle=$('sound');
  function chirp(){
    if(!ctx||ctx.state!=='running')return;
    const t=ctx.currentTime,osc=ctx.createOscillator(),v=ctx.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(1750,t);osc.frequency.exponentialRampToValueAtTime(2600,t+.105);osc.frequency.exponentialRampToValueAtTime(2100,t+.22);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.024,t+.045);v.gain.exponentialRampToValueAtTime(.0001,t+.23);
    osc.connect(v).connect(ctx.destination);osc.start(t);osc.stop(t+.24);
  }
  function makeAir(){
    const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buf.getChannelData(0);let v=0;
    for(let i=0;i<data.length;i++){v=(v+(Math.random()-.5)*.09)/1.018;data[i]=v;}
    noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;gain=ctx.createGain();gain.gain.value=.18;
    const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=790;noise.connect(filter).connect(gain).connect(ctx.destination);noise.start();
  }
  toggle.onclick=async()=>{
    if(busy)return;busy=true;
    try{
      const enable=toggle.getAttribute('aria-pressed')==='false';
      if(enable){
        if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();makeAir();}
        await ctx.resume();chirp();chirps=setInterval(chirp,8700);
      }else{clearInterval(chirps);await ctx.suspend();}
      toggle.setAttribute('aria-pressed',String(enable));toggle.querySelector('span').textContent=enable?'Ton an':'Ton aus';
    }catch{toggle.querySelector('span').textContent='Ton nicht verfügbar';}finally{busy=false;}
  };
  window.addEventListener('pagehide',()=>{clearInterval(chirps);if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{});toggle.setAttribute('aria-pressed','false');toggle.querySelector('span').textContent='Ton aus';});
})();
