(() => {
  if (!['angler-geschenke.de','www.angler-geschenke.de'].includes(location.hostname)) return;
  const id = 'G-LMMGVZHPSF';
  const key = 'angler-statistik-v1';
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
      <p>Mit Google Analytics sehen wir, welche Seiten und Geschenkideen ihr euch anseht. Dafür erhält Google Nutzungsdaten und eine Cookie-ID. Du kannst deine Wahl jederzeit unter „Cookies“ ändern. <a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noopener noreferrer">Datenschutz bei Google</a></p>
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
    gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  function restore(){
    let choice;
    try { choice = localStorage.getItem(key); } catch {}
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

