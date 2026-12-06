const profiles = {
  jung: { label: 'Unter 18', image: 'jung', gift: 'zeit-am-wasser', invitation: 'Du hast heute frei? Dann komm beim nächsten Mal wieder mit.', memory: 'Ich hab die Stelle damals gleich meinem Freund gezeigt. Heute zeig ich sie dir.' },
  erwachsen: { label: '18 bis 30', image: 'erwachsen', gift: 'karte-vom-lieblingssee', invitation: 'Von dem Platz hab ich dir so oft erzählt. Jetzt kennst du ihn auch.', memory: 'Sonst zeige ich hinterher das Foto. Heute sieht sie selbst, wo es passiert ist.' },
  erfahren: { label: 'Über 30', image: 'erfahren', gift: 'kaffee-am-ufer', invitation: 'Den zweiten Becher lasse ich ab jetzt in der Tasche. Für deinen Tee.', memory: 'So oft bin ich schon hier gewesen. Den Morgen mit ihr merke ich mir.' }
};

const moments = {
  ankommen: { title: 'Ein Platz für dich.', her: 'Er klappt deinen Stuhl auf und schiebt eine Matte unter deine Füße. Als er die Kanne öffnet, erkennst du deinen Lieblingstee. „Den trinkst du doch sonst nie.“', him: 'Die Matte habe ich schon gestern eingepackt. Nach zehn Minuten zieht die Kälte hier durch die Schuhe. Heute soll sie in Ruhe ihren Tee trinken können.', action: '„Warum sitzen wir genau hier?“', next: 'lieblingsplatz', card: ['„Was hast du heute extra eingepackt?“', 'Schenk ihr zuerst ein. „Magst du den Tee so?“'] },
  lieblingsplatz: { title: 'Genau da draußen.', her: '„Hier haben wir die besten Chancen.“ Er setzt den Becher ab und zeigt aufs Schilf. „Genau da hat mir mal ein richtig großer Fisch gebissen.“', him: 'Ich rücke meinen Stuhl näher an ihren. Jetzt kann sie über meine Schulter schauen. „Siehst du die kleine Lücke zwischen den Halmen?“', action: '„Hast du ihn rausbekommen?“', next: 'erinnerung', card: ['„Woher wusstest du, dass der so groß war?“', 'Frag sie, ob sie die Lücke sieht. Lass ihr Zeit, sie selbst zu entdecken.'] },
  erinnerung: { title: 'Was vom Morgen bleibt.', her: 'Er schüttelt den Kopf und lacht. „Kurz vorm Kescher war er weg. Aber die Stelle vergesse ich nie.“ Ihr sitzt noch eine Weile. Schließlich holt ihr das Handy für das eine Foto heraus: ihr beide, mit dem Schilf im Hintergrund.', him: '', card: ['„Was nehmen wir beim nächsten Mal wieder mit?“', '„Welchen Moment würdest du gern noch einmal erleben?“'] }
};

const giftLabels = {
  'zeit-am-wasser': 'Einen gemeinsamen Angeltag schenken',
  'karte-vom-lieblingssee': 'Seinen Lieblingssee als Karte schenken',
  'kaffee-am-ufer': 'Sein Frühstück am See schenken'
};

function stateFrom(params) {
  const age = params.get('angler');
  if (!Object.hasOwn(profiles, age)) return null;
  const scene = params.get('szene');
  return {age, scene: Object.hasOwn(moments, scene) ? scene : 'ankommen', view: params.get('blick') === 'er' ? 'er' : 'du', card: params.get('karte') === 'offen'};
}
function paramsFor(state) {
  const params = new URLSearchParams({angler: state.age, szene: state.scene, blick: state.view});
  if (state.card) params.set('karte', 'offen');
  return params;
}
function sceneUrl(state) {
  return '/angeltag?' + paramsFor(state).toString();
}
const selectionPath = '/auswahl_deines_anglers';
const invitations = {
  jung: ['„Komm, ich zeig dir meine Stelle.“', 'Er hat den zweiten Stuhl schon über die Schulter geworfen. Am Schilf bleibt er stehen und wartet, bis du neben ihm bist.'],
  erwachsen: ['„Heute erzähl ich dir das direkt am See.“', 'Die Kanne steckt seitlich in seinem Rucksack. Er dreht sich auf dem schmalen Uferweg zu dir um. „Dein Lieblingstee ist übrigens auch dabei.“'],
  erfahren: ['„Für dich hab ich den guten Stuhl dabei.“', 'Wo das Gras in den Uferweg übergeht, wird er langsamer. „Gleich hinter den Bäumen. Da sitzen wir morgens im ersten Licht.“']
};
function entry(age) {
  const selected = Object.hasOwn(profiles,age) ? profiles[age] : null;
  const portraits = Object.entries(profiles).map(([id, p]) => `<a class="portrait" data-person="${id}" href="${selectionPath}?angler=${id}" ${id===age?'aria-current="true"':''}><img width="410" height="820" src="/assets/angler-${p.image}.webp" alt=""><span>${p.label} <b aria-hidden="true">${id===age?'✓':'↗'}</b></span></a>`).join('');
  const choice = `<div class="portraits">${portraits}</div>`;
  if (selected) {
    const [quote, moment] = invitations[age];
    return `<section class="day-entry meeting"><div class="meeting-portrait" data-person="${age}"><img src="/assets/angler-${selected.image}.webp" alt="Dein ausgewählter Angler, ${selected.label}"></div><div class="entry-choice"><p class="day-label">Seine Einladung</p><h1>${quote}</h1><p class="meeting-text">${moment}</p><a class="day-action" href="${sceneUrl({age,scene:'ankommen',view:'du'})}">Mit ihm ans Ufer <span aria-hidden="true">→</span></a><div class="switch-choice"><a href="${selectionPath}">← Anderen Angler wählen</a></div></div></section>`;
  }
  return `<section class="day-entry"><div class="entry-story"><img class="entry-lake" src="/assets/uferplatz.webp" fetchpriority="high" alt=""><div class="entry-title"><p class="day-label">Geschenke für Angler</p><h1>Komm mit<br><em>ans Ufer.</em></h1><p>Verbring einen Morgen an seinem Lieblingsplatz und entdecke, womit du ihm eine Freude machst.</p></div></div><div class="entry-choice" id="anglerwahl"><p class="day-label">Dein Angeltag zu zweit</p><h2>Wer sieht deinem Angler<br>am ähnlichsten?</h2>${choice}<p class="choice-note">Wähle deinen Angler und öffne seine Einladung.</p></div></section>`;
}
function play(state) {
  const p = profiles[state.age];
  const m = moments[state.scene];
  const his = state.view === 'er';
  const gift = state.scene === 'lieblingsplatz' ? 'karte-vom-lieblingssee' : state.scene === 'erinnerung' ? p.gift : null;
  const url = changes => sceneUrl({...state, ...changes});
  const perspectives = [['du','Dein Blick'],['er','Sein Blick']].map(([value,label]) => `<a href="${url({view:value})}" ${value===state.view?'aria-current="true"':''}>${label}</a>`).join('');
  const giftLink = gift ? `<a class="scene-gift" href="/geschenkideen/${gift}?${paramsFor(state)}"><span aria-hidden="true">◇</span> ${giftLabels[gift]} ↗</a>` : '';
  return `<section class="day-scene"><div class="scene-land ${his?'his':''}"><img class="scene-image" src="/assets/${his?'sein-blick':'uferplatz'}.webp" alt="${his?'Deine Begleitung hält ihren Becher am See.':'Vom Angelstuhl aus fällt dein Blick über den winterlichen See.'}"><a class="scene-back" href="${selectionPath}">← Angler wechseln</a><nav class="perspectives" aria-label="Perspektive">${perspectives}</nav></div>
  <div class="scene-script"><div class="scene-person"><img src="/assets/angler-${p.image}.webp" alt=""><div><span class="day-label">Am Lieblingssee</span><small>Dein Angler · ${p.label}</small></div></div><h1>${m.title}</h1><p class="narration">${his ? (m.him || p.memory) : m.her}</p>${!his && state.scene==='erinnerung' ? `<p class="last-line">„${p.invitation}“</p>` : ''}
  <div class="scene-actions">${m.next?`<a class="day-action" href="${url({scene:m.next,card:false})}">${m.action} <span>→</span></a>`:''}${giftLink}</div>
  <div class="question-card"><a aria-expanded="${state.card}" href="${url({card:!state.card})}"><span>${his?'Seine':'Deine'} Gesprächskarte</span><span aria-hidden="true">${state.card?'−':'+'}</span></a>${state.card?`<p>${m.card[his?1:0]}</p>`:''}</div>${!m.next?`<a class="again" href="${selectionPath}">Zur Anglerauswahl</a>`:''}</div></section>`;
}
module.exports = { entry, play, stateFrom, paramsFor, sceneUrl, selectionPath };
