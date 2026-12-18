(() => {
  if (!['angler-geschenke.de','www.angler-geschenke.de'].includes(location.hostname)) return;
  const id = 'G-LMMGVZHPSF';
  function startJourney(gtag) {
    const $ = s => document.querySelector(s);
    const lake = $('#lake'), route = $('#route'), list = $('#route .list');
    if (!lake || !list) return;
    const hint = navigator.webdriver ? 'webdriver' :
      /bot\b|crawl|spider|headless|preview|lighthouse|slurp/i.test(navigator.userAgent) ? 'crawler_hint' : 'unknown';
    const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
      .replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,90);
    let seq=0, step='', recipient='', variant='', last='entry', since=performance.now();
    let visible=!document.hidden, mediaStart=since, elapsed=0, lastGift='', input=false;
    const now=()=>performance.now();
    const active=()=>Math.round(elapsed+(visible ? now()-mediaStart : 0));
    const cards=new Map();
    function send(event, fields={}) {
      if (window['ga-disable-'+id]) return;
      gtag('event',event,{send_to:id,journey_step:step,recipient_group:recipient,
        choice_id:variant,traffic_hint:hint,input_seen:input?1:0,step_ms:active(),
        event_order:++seq,tracking_version:'finder_2',...fields});
    }
    function product(card) {
      const title=card.querySelector('b')?.textContent.trim().slice(0,95);
      if(!title) return null;
      let header=card.previousElementSibling;
      while(header && !header.matches('h4')) header=header.previousElementSibling;
      const group=card.closest('.group')?.querySelector('h3') || header;
      const category=slug(group?.textContent || 'other');
      return {item_name:title,item_id:slug(title).slice(0,70)+'_'+category.slice(0,19),
        item_category:category,index:Array.from(list.querySelectorAll('article')).indexOf(card)+1};
    }
    function giftEvent(event,card) {
      const item=product(card);
      if(!item) return;
      lastGift=item.item_id;
      send(event,{gift_name:item.item_name,item_list_id:step,items:[item]});
    }
    function stopCard(card,state) {
      clearTimeout(state.timer);state.timer=null;
      if(state.start!=null) {
        const duration=Math.round(now()-state.start);
        if(duration>=1000 && state.seen) send('gift_visible_time',{gift_name:state.name,visible_ms:duration});
        state.start=null;
      }
    }
    function expose(card,state) {
      if(!visible || !state.inView || !card.isConnected) return stopCard(card,state);
      if(state.start!=null) return;
      state.start=now();
      if(!state.seen) state.timer=setTimeout(()=>{
        if(visible && state.inView && card.isConnected && !route.hidden) {
          state.seen=true;giftEvent('view_item_list',card);
        }
      },1000);
    }
    const observer=typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
      for(const entry of entries){
        const state=cards.get(entry.target);
        if(!state) continue;
        state.inView=entry.intersectionRatio>=0.5;
        expose(entry.target,state);
      }
    },{threshold:[0.5]}) : null;
    function sync(){
      const next=lake.inert?'box':route.hidden?(lake.classList.contains('changing')?'transition':'lake'):
        route.classList.contains('catalogue')?'catalogue':!route.classList.contains('done')?'profile':
        list.querySelector('.more')?'shortlist':'all_ideas';
      const who=next==='box'?'none':['son','partner','father','grandfather','all'][Array.from(lake.querySelectorAll('output i')).findIndex(i=>i.classList.contains('on'))] || 'unknown';
      const choice=['profile','shortlist'].includes(next)?'option_'+(route.querySelector('output')?.getAttribute('aria-label')?.split(' ')[0]||'unknown'):'none';
      if(next===step && who===recipient && variant===choice) return;
      for(const [card,state] of cards) stopCard(card,state);
      observer?.disconnect();cards.clear();
      const previous=step||'entry', previous_ms=active();
      step=next;recipient=who;variant=choice;elapsed=0;mediaStart=now();lastGift='';
      send('journey_view',{previous_step:previous,previous_ms,action_name:last});
      if(['catalogue','shortlist','all_ideas'].includes(step)){
        for(const card of list.querySelectorAll('article')){
          const item=product(card);if(!item) continue;
          cards.set(card,{name:item.item_name,seen:false});observer?.observe(card);
        }
      }
    }
    const actions=[
      ['.proof summary','reviews_toggle'],['.voices button:first-child','review_prev'],['.voices button','review_next'],
      ['.pick','choose_recipient'],['nav button:first-child','person_prev'],['nav button','person_next'],
      ['.return,#shedBack','back'],['.arrow:first-child','profile_prev'],['.arrow','profile_next'],
      ['button.select','choose_profile'],['.more','expand_results'],['.all','skip_profile'],
      ['button[aria-expanded]','ribbon_toggle'],['article','gift_tap'],['main','box_surface'],['#vista','lake_surface']
    ];
    function act(name,extra={}){
      const t=now();const repeat=last===name && t-since<700;
      last=name;since=t;
      send('finder_action',{action_name:name,rapid_repeat:repeat?1:0,...extra});
    }
    function click(e){
      if(!e.isTrusted || e.composedPath().includes(host) || !(e.target instanceof Element)) return;
      input=true;
      const card=e.target.closest('#route article'), link=e.target.closest('a[href]');
      const name=link?'link_open':actions.find(([s])=>e.target.closest(s))?.[1]||'other_surface';
      const extra={input_type:e.detail===0?'keyboard_or_assistive':e.pointerType||'pointer'};
      if(card) extra.gift_name=product(card)?.item_name;
      if(link && /^https?:$/.test(link.protocol)) extra.destination=link.hostname===location.hostname?'internal':
        /(^|\.)(amazon\.de|amzn\.to|amzn\.eu)$/.test(link.hostname)?'amazon':
        /(^|\.)red-perch\.de$/.test(link.hostname)?'red_perch':'external';
      act(name,extra);
      if(card && link) giftEvent('select_item',card);
      if(extra.destination && extra.destination!=='internal') send('shop_outbound',{...extra,action_name:name});
    }
    let down;
    document.addEventListener('pointerdown',e=>{
      down=e.isTrusted && e.isPrimary && !e.composedPath().includes(host) ? [e.pointerId,e.clientX,e.clientY] : null;
    },true);
    document.addEventListener('pointerup',e=>{
      if(!down || down[0]!==e.pointerId) return;
      const x=e.clientX-down[1],y=e.clientY-down[2];down=null;
      if(Math.max(Math.abs(x),Math.abs(y))<36) return;
      input=true;
      act(Math.abs(x)>Math.abs(y)?(x>0?'swipe_right':'swipe_left'):(y>0?'drag_down':'drag_up'),{input_type:e.pointerType});
    },true);
    document.addEventListener('click',click,true);
    document.addEventListener('auxclick',e=>{if(e.button===1) click(e)},true);
    function visibility(show){
      if(show===visible) return;
      if(visible) elapsed+=now()-mediaStart;
      visible=show;mediaStart=now();
      for(const [card,state] of cards) expose(card,state);
      send(show?'journey_resume':'journey_pause',{action_name:last,last_gift_id:lastGift});
    }
    document.addEventListener('visibilitychange',()=>visibility(!document.hidden));
    window.addEventListener('pagehide',()=>visibility(false));
    window.addEventListener('pageshow',()=>visibility(!document.hidden));
    const changes=new MutationObserver(sync);
    changes.observe(lake,{attributes:true,attributeFilter:['inert','class']});
    changes.observe(route,{attributes:true,attributeFilter:['hidden','class']});
    for(const node of [lake.querySelector('output'),route.querySelector('output'),list]){
      if(node) changes.observe(node,{childList:true,attributes:true,attributeFilter:['aria-label']});
    }
    sync();
  }
  const key = 'angler-statistik-v2';
  const host = document.createElement('div');
  const ui = host.attachShadow({mode:'open'});
  ui.innerHTML = `
    <style>
      :host{position:fixed;bottom:max(8px,env(safe-area-inset-bottom));left:8px;z-index:2147483647}
      button,section{background:#fffaed;color:#173c35;font:14px/1.45 system-ui;border-radius:16px}
      section{padding:18px;width:min(350px,100vw - 52px);box-shadow:0 4px 28px #142b2840;max-height:70vh;overflow:auto}
      button{cursor:pointer;border:1px solid #173c35;padding:10px;font-weight:600;flex:1}
      aside{display:flex;gap:10px}
      a{color:inherit}
      #edit{padding:5px 10px;font-size:12px}
    </style>
    <section aria-label="Statistik-Cookies">
      <strong>Dürfen wir Statistik-Cookies verwenden?</strong>
      <p>Mit Google Analytics messen wir Seitenaufrufe, Klicks, Wischbewegungen, sichtbare Geschenkideen und Wiederbesuche. Dafür erhält Google Nutzungsdaten und eine Cookie-ID. Du kannst deine Wahl jederzeit unter „Cookies“ ändern. <a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noopener noreferrer">Datenschutz bei Google</a></p>
      <aside><button id="no">Ablehnen</button><button id="yes">Zustimmen</button></aside>
    </section>
    <button id="edit" hidden>Cookies</button>`;
  document.body.append(host);
  const panel = ui.querySelector('section');
  const edit = ui.querySelector('#edit');
  let loaded = false;
  function apply(choice) {
    panel.hidden = choice === 'yes' || choice === 'no';
    edit.hidden = !panel.hidden;
    if (choice !== 'yes') {
      window['ga-disable-' + id] = true;
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        for (const domain of ['', '; Domain=angler-geschenke.de']) {
          document.cookie = name + '=; Max-Age=0; Path=/' + domain;
        }
      }
      if (loaded) location.reload();
      return;
    }
    if (loaded) return;
    loaded = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments)}
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',id,{page_location:location.origin+location.pathname,allow_google_signals:false,allow_ad_personalization_signals:false});
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
    startJourney(gtag);
  }
  function restore(){
    let choice;
    try { choice = localStorage.getItem(key) || (localStorage.getItem('angler-statistik-v1')==='no'?'no':null); } catch {}
    apply(choice);
  }
  edit.onclick = () => { panel.hidden = false; edit.hidden = true; };
  for (const choice of ['yes','no']) {
    ui.querySelector('#'+choice).onclick = () => {
      try { localStorage.setItem(key,choice); } catch {}
      apply(choice);
    };
  }
  window.addEventListener('storage', e => { if (!e.key || e.key === key) restore(); });
  window.addEventListener('pageshow', e => { if (e.persisted) restore(); });
  restore();
})();

