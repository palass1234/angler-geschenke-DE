(() => {
  const $ = id => document.getElementById(id);
  const stage=$('stage'), controls=$('actions'), title=$('title'), gift=$('gift');
  const ids=['jung','erwachsen','erfahren'];
  const phases=['wahl','hallo','weg','platz','tee','zeigen','schilf','ende'];
  const invitations=['„Komm, ich zeig dir meine Stelle.“','„Heute erzähl ich dir das direkt am See.“','„Für dich hab ich den guten Stuhl dabei.“'];
  const copy={
    wahl:['Ein Morgen zu zweit','Wer ist <em>dein Angler?</em>','Wähle ihn aus. Er nimmt dich mit ans Wasser.'],
    hallo:['Seine Einladung','','Er schaut auf, winkt dir zu und wartet auf dich.'],
    weg:['Unterwegs','Durchs <em>Schilf.</em>','Du folgst ihm durch das raschelnde Schilf. Hinter den Bäumen liegt der See.'],
    platz:['Am Lieblingsplatz','„Hier, der ist <em>für dich.“</em>','Er klappt deinen Stuhl auf. Unter deine Füße legt er eine Matte gegen die Kälte.'],
    tee:['Neben ihm','Dein <em>Lieblingstee.</em>','Er reicht dir den Becher. „Den trinkst du doch sonst nie“, sagst du. Er grinst.'],
    zeigen:['Seine Geschichte','„Genau <em>da draußen.“</em>','„Hier haben wir die besten Chancen.“ Er zeigt auf eine Lücke im Schilf. „Genau da hat mir mal ein richtig großer Fisch gebissen.“'],
    schilf:['Dein Blick folgt seiner Hand','Die Lücke <em>im Schilf.</em>','Zwischen den goldenen Halmen liegt ein schmaler Streifen Wasser. „Siehst du ihn? Genau dort war das.“ Jetzt kennst du den Platz, von dem er so oft erzählt.'],
    ende:['Euer Morgen','„Fast <em>hatte ich ihn.“</em>','„Kurz vorm Kescher war er weg.“ Er lacht. Du wirst dich an diese Stelle erinnern, auch wenn heute nichts beißt.']
  };
  const thoughts={tee:'„Die Matte war eine gute Idee. Sie hält den Becher mit beiden Händen und schaut schon die ganze Zeit aufs Wasser.“',zeigen:'„Jetzt sitzt sie genau dort, wo ich damals saß. Von hier sieht man die Lücke zwischen den Halmen.“',ende:'„Sonst erzähl ich das zu Hause. Heute kennt sie die Stelle. Ein Foto von uns beiden hier wär schön.“'};
  const mobile=matchMedia('(max-width:760px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const picture=createLakePicture($('picture'),$('still'),$('living'));
  const portraits=[.163,.505,.842], ages=['Unter 18','18 bis 30','Über 30'];
  const shots={
    knoten:[1,[.60,.28],[.59,.77],'Er nimmt die Angelschnur zwischen Daumen und Zeigefinger.'],
    gruss:[2,[.5,.30],[.79,.49],'Er hebt den Blick und begrüßt dich mit der offenen Hand.'],
    weg:[3,[.46,.22],[.50,.50],'Dein Angler dreht sich auf dem schmalen Weg durchs Schilf zu dir um.'],
    platz:[4,[.38,.22],[.51,.59],'Er hält den aufgeklappten Stuhl für dich bereit.'],
    giessen:[5,[.51,.22],[.49,.62],'Er gießt Tee aus der Thermoskanne in einen Emaillebecher.'],
    tee:[5,[.48,.24],[.48,.67],'Er hält dir den warmen Becher hin.'],
    zeigen:[6,[.30,.32],[.68,.46],'Sein ausgestreckter Finger weist auf die Lücke im Schilf.'],
    ende:[7,[.49,.31],[.59,.76],'Er lehnt sich zurück und lächelt zu dir herüber.']
  };
  let step='wahl', id=0, preview=1, his=false, timer,version=0;
  function urlFor(slug){return '/assets/'+ids[id]+'-'+slug+'.webp';}
  function showShot(slug) {
    const [pose,head,hand,desc]=shots[slug];
    return picture.show({url:urlFor(slug),pose,head,hand,desc,focus:[slug==='zeigen'?.47:.5,.43]});
  }
  function showGroup(){
    const frame=$('picture');
    const visibleWidth=Math.min(.99,frame.clientWidth/frame.clientHeight/1.5);
    const x=mobile.matches?Math.max(0,Math.min(1,(portraits[preview]-visibleWidth/2)/(1-visibleWidth))):.5;
    picture.show({url:'/assets/begegnung.webp',pose:0,head:[.5,.4],hand:[.5,.85],focus:[x,mobile.matches?.48:.23],desc:mobile.matches?'Dein Angler, '+ages[preview]+', am See im Morgenlicht.':'Drei Angler am See: ein Junge mit Locken, ein junger Mann mit roter Mütze und ein älterer Angler mit blauem Schirmkäppi.'});
    document.querySelectorAll('[data-preview]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===preview)));
  }
  function writeURL(replace=false) {
    const url=new URL(location.href);
    url.search='';
    if(step!=='wahl'){
      url.searchParams.set('angler',ids[id]);url.searchParams.set('moment',step);
      if(his)url.searchParams.set('blick','er');
    }
    history[replace?'replaceState':'pushState'](null,'',url);
  }
  function restore(){
    const p=new URLSearchParams(location.search);
    id=ids.indexOf(p.get('angler'));
    const value=p.get('moment');
    step=id<0?'wahl':phases.includes(value)&&value!=='wahl'?value:'hallo';
    if(id<0)id=preview;else preview=id;
    his=!!thoughts[step]&&p.get('blick')==='er';
    render(false);
  }
  function go(next,replace=false){step=next;his=false;writeURL(replace);render(true);}
  function choose(i){id=i;preview=i;go('hallo');}
  function button(label,fn,primary=false){
    const el=document.createElement('button');el.type='button';el.className=primary?'primary':'secondary';el.textContent=label;el.addEventListener('click',fn);controls.append(el);
  }
  function sequence(first,second,current){
    if(reduced.matches){showShot(second);return;}
    picture.preload(urlFor(second));
    showShot(first).then(shown=>{
      if(version!==current)return;
      if(!shown){showShot(second);return;}
      timer=setTimeout(()=>{if(version===current)showShot(second);},1350);
    });
  }
  function render(focus){
    clearTimeout(timer);
    const current=++version;
    if(gift.open)gift.close();
    stage.dataset.phase=step;
    const bank=phases.indexOf(step)>=3, seated=!!thoughts[step];
    $('kicker').textContent=his?'Aus seiner Sicht':copy[step][0];
    $('line').innerHTML=his?'Sein <em>Blick.</em>':step==='hallo'?invitations[id]:copy[step][1];
    $('caption').textContent=his?thoughts[step]:copy[step][2];
    $('chapter').textContent=bank?'Am Lieblingssee':step==='weg'?'Der Uferweg':'Die Begegnung';
    document.querySelectorAll('.trail i').forEach((el,i)=>el.classList.toggle('done',i<=(bank?2:step==='weg'?1:0)));
    $('restart').hidden=step==='wahl';controls.replaceChildren();
    if(step==='wahl')showGroup();
    else if(step==='hallo'){
      sequence('knoten','gruss',current);
      button('Mit ihm losgehen →',()=>go('weg'),true);
      button('Anderen Angler wählen',()=>go('wahl'));
      picture.preload(urlFor('weg'));
    }else if(step==='weg'){
      showShot('weg').then(()=>{if(version===current)timer=setTimeout(()=>go('platz',true),reduced.matches?2200:3900);});
      picture.preload(urlFor('platz'));
      button('Am Ufer ankommen →',()=>go('platz',true),true);
    }else{
      if(his)picture.show({url:'/assets/begleitung.webp',pose:5,head:[.29,.29],hand:[.36,.40],focus:[.36,.5],desc:'Vom Nachbarstuhl siehst du deine Begleiterin mit dem warmen Becher aufs Wasser schauen.'});
      else if(step==='schilf')picture.show({url:'/assets/schilfluecke.webp',pose:8,head:[.5,.4],hand:[.5,.6],focus:[.59,.48],desc:'Zwischen zwei Schilfbänken glitzern kleine Ringe im Wasser.'});
      else if(step==='tee')sequence('giessen','tee',current);
      else showShot(step);
      if(step==='platz'){button('Neben ihn setzen →',()=>go('tee'),true);picture.preload(urlFor('giessen'));}
      if(step==='tee'){button('„Warum genau hier?“ →',()=>go('zeigen'),true);picture.preload(urlFor('zeigen'));}
      if(step==='zeigen'){
        button('Seinem Finger folgen →',()=>go('schilf'),true);
        picture.preload('/assets/schilfluecke.webp');
      }
      if(step==='schilf')button('„Hast du ihn rausbekommen?“ →',()=>go('ende'),true);
      if(step==='schilf'||step==='ende')button('Seinen Lieblingssee verschenken ↗',()=>gift.showModal(),step==='ende');
      if(seated)button(his?'Zurück zu deinem Blick':'Sein Blick',()=>{his=!his;writeURL();render(true);});
    }
    if(focus)(step==='wahl'?title:$('line')).focus({preventScroll:true});
  }
  document.querySelectorAll('[data-person]').forEach((b,i)=>b.onclick=()=>choose(i));
  document.querySelectorAll('[data-preview]').forEach((b,i)=>b.onclick=()=>{preview=i;showGroup();});
  $('choose').onclick=()=>choose(preview);
  $('restart').onclick=()=>go('wahl');
  gift.querySelector('.close').onclick=gift.querySelector('.return').onclick=()=>gift.close();
  gift.addEventListener('click',e=>{if(e.target===gift){const r=gift.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gift.close();}});
  window.addEventListener('popstate',restore);
  new ResizeObserver(()=>{if(step==='wahl')showGroup();}).observe(stage);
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
