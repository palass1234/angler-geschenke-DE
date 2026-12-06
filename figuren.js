/* Each joint stays attached to its paper cut-out as the figure changes pose. */
window.UferArt = (() => {
  const people = [
    {age:'Unter 18', jacket:'#39746c', shade:'#23514e', light:'#72a091',skin:'#e6ab7e',shadow:'#b57853',hair:'#654530',cap:'#b78140',leg:'#626956'},
    {age:'18 bis 30',jacket:'#8d985d',shade:'#505f3f',light:'#b2b779',skin:'#ce9065',shadow:'#995f44',hair:'#554637',cap:'#b85736',leg:'#344e4b'},
    {age:'Über 30',jacket:'#c18c45',shade:'#8d6439',light:'#deb668',skin:'#d6a177',shadow:'#a37452',hair:'#858279',cap:'#455f68',leg:'#414f4b'}
  ];
  const shape=(d,fill,more='')=>`<path d="${d}" fill="${fill}" ${more}/>`;
  const line=(d,stroke,width=2)=>shape(d,'none',`stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`);
  function chair(id) {
    return `<g class="folding-chair"><g class="chair-frame">${line('M47 196 118 283m-9-83-60 83','#524d3e',6)}${line('M44 195 115 282m-9-83-60 83','#aeae91',2)}${shape('m38 148 15-6 28 62 37-6 3 10-49 10z','#556955')}${shape('m39 146 16-5 24 52-14 7z',id===0?'#88926a':'#748369')}${shape('m70 198 47-5 7 11-51 8z','#9a9d77')}</g></g>`;
  }
  function mug() {
    return line('M165 149q14-4 12 4t-12 6','#414f43',3)+shape('m147 145 22 1-3 20-16-1z','#d6ad66')+shape('m148 145 20 1-1 4-18-1z','#f0cea0')+line('m153 146 1 16','#e6c58e',2);
  }
  function face(p,id) {
    const hair = id===0 ? shape('m75 63-5-13 6-16 12-10 4 3 10-7 12 5 10 5 6 10-9 5-12-5-6 7-7 3-2 13-7-5-4 9z',p.hair)+shape('m78 43 12-12 11 1-11 5-4 8z','#896542') :
      id===1 ? shape('m72 57 3-19 9-16 20-4 17 10 4 15-11-3-21 7-10 11z',p.cap)+shape('m72 51 9-7 36-9 10 4 1 9-28 1-23 13z','#95442d')+line('m81 39 5-11m4 8 6-12m4 9 4-10','#d2835a',2) :
      shape('m72 58 2-17 11-13 22-4 15 13-1 7 20 2-1 4-28 1-29 12z',p.cap)+shape('m74 48 13-15 18-3-12 12z','#637980');
    const beard = id===2?shape('m87 65 6 7 11 3 15-5-1 15-13 10-14-4-7-13z',p.hair)+shape('m94 78 9 6 13-7-5 11-8 3z','#a7a398'):id===1?shape('m90 70 11 8 13-3-2 8-11 5-10-6z','#775b49'):'';
    return `<g class="head-joint">${shape('m83 75 20 1 3 23-19 11-11-15z',p.shadow)}${shape('m76 50 13-17 21 3 12 14-1 12 6 8-8 3-3 10-11 6-14-8-7-12-7 1-5-9z',p.skin)}${shape('m79 52 15-12 11 1-10 9-7 17 5 13-6-4-6-9z',p.shadow)}${shape('m99 63 13-8 2 11-7 6z',id===0?'#efb88e':'#dfaa82')}${hair}${shape('m77 59 7-3 4 6-3 7-6-1z',p.skin)}${beard}${line('m107 53 9-1',p.hair,2.4)}<circle cx="113" cy="58.4" r="1.7" fill="#303a30"/>${line('m115 75 5-2','#80573e',1.8)}</g>`;
  }
  function legs(p,walk) {
    if (walk) return `<g class="walk-leg back-leg">${shape('m78 174 20 4-4 47-13 51-15-3 9-51z',p.leg)}${shape('m68 262 16 4-1 12 12 4 2 5-35-1z','#393f35')}</g><g class="walk-leg near-leg">${shape('m99 170 18 2 1 48 3 49-16 5-6-52z',p.shade)}${shape('m104 265 18-3 3 12 16 6-1 5-35 2z','#39433b')}</g>`;
    return shape('m76 178 23-5 41 16 7 16-19 49-16-4 8-42-43-4z','#475247')+shape('m113 244 18 6-4 14 12 8-1 6-32-7z','#394238')+shape('m80 178 24-5 47 7 9 12-2 61-19 2-6-51-49 1-14-10z',p.leg)+shape('m91 185 50 1 7 12-3 43-6-40-48-4z','#79816b')+shape('m138 244 21 1 3 15 17 8-1 7-40-3z','#37443d')+line('m140 269 34 3','#888775',2);
  }
  function arms(p,id,pose) {
    const upper=shape('m95 104 13 3 17 37-10 12-22-20-10-19z',p.shade)+shape('m95 103 11 5 14 30-7 5-20-26z',p.jacket);
    const hand=shape('m146 143 7-5 6 1-1 3 7-1 4 4-6 5-13 1z',p.skin);
    let prop='';
    if(pose==='point') prop=shape('m149 142 6-4 18-2 3 2-14 5-2 5-9 3z',p.skin);
    else if(pose==='wave') prop=shape('m147 143 8-5 5-9 3 1-1 7 9-6 2 2-6 9-8 8-9 1z',p.skin);
    else if(id===1&&pose==='idle') prop='<g class="flask">'+shape('m131 136 5-6 7 3 2-3 25 8-5 17-28-12 1-4z','#49685a')+shape('m135 132 5-3 5 2-3 8-6-3z','#c8bc95')+line('m148 135 17 6','#829388',2)+'</g>';
    else if(pose==='tea') prop=mug();
    const pour=id===1&&pose==='idle'?shape('m120 154 18 2-3 13-13-1z','#d1a569')+line('m132 137-3 18','#bc874a',1.7).replace('<path','<path class="pour"'):'';

    return `<g class="arm-far">${shape('m83 105 13 6-3 32 30 9-4 11-44-11z',p.shade)}${shape('m116 152 12-1 10 6-5 5-14-1z',p.shadow)}${pour}</g><g class="arm-joint">${upper}<g class="forearm">${shape('m113 140 10 4 24-4 7 10-31 13-11-4z',p.jacket)}${line('m119 156 28-9',p.light,2)}${hand}${prop}</g></g>`;
  }
  function person(id,pose='idle') {
    const p=people[id],walking=pose==='walk',standing=walking||(id===2 && ['idle','wave'].includes(pose));
    const torso=shape('m78 91 15 2 10-3 16 16-4 40 6 32-13 12-41-1-6-15 6-33-4-22z',p.jacket)+shape('m73 99 10-6-2 33-11 52 17 9-20 1-6-15 6-33z',p.shade)+shape('m86 94 13 8 9-11 6 8-10 12-21-9z',p.light)+line('m101 110-4 65','#4c5646',2)+shape('m102 133 12-2-1 13-12 2z',p.shade)+line('m71 173 17 4',p.light,2);
    const stool=standing?'':chair(id);
    const gear=id===0&&pose==='idle'?line('M159 147q27 35 12 43','#d4c8a4',1.5)+shape('m171 186 4 5-3 5-2-4z','#b65b42'):'';
    const packed=id===2&&pose==='idle'?`<g class="packed-chair">${line('m134 182 27 91m-5-91-22 92','#556357',4)}${shape('m128 155 18-5 14 30-11 12z','#8b9364')}${shape('m138 180 19-4 6 12-21 3z','#a1a377')}</g>`:'';
    const rod = (id===0 && pose==='idle') || ['rest','point','tea'].includes(pose)
      ? line('M144 272 161 226Q185 181 213 155','#354a3c',2.4)+line('M212 156q9 31 9 63','#b8ad89',.9)+shape('m146 264 5 2-6 15-5-2z','#80573b')+shape('m151 257 6 1-1 6-7 1-2-3z','#9f9e84')+line('m158 277 2-40-4-7m4 7 5-6','#79684a',2) : '';
    return `<svg viewBox="32 10 169 288" preserveAspectRatio="xMidYMax meet" role="presentation" aria-hidden="true"><ellipse cx="108" cy="282" rx="60" ry="5" fill="#303d31" opacity=".22"/>${rod}<g class="cutout pose-${pose} person-${id}">${stool}${legs(p,standing)}<g class="body-joint">${torso}${face(p,id)}${arms(p,id,pose)}${gear}</g>${packed}</g></svg>`;
  }
  function guestChair() {return `<svg viewBox="32 133 100 156" aria-hidden="true">${chair(1)}</svg>`;}
  function edgeReeds() {
    let paths='';
    for(const side of [0,1]) for(let i=0;i<34;i++){
      const n=(i*127+13)%139, x=side?1442-n:n-8, height=28+(i*61)%156, lean=(side?-1:1)*(9+i%22);
      paths+=shape(`M${x} 278q${lean} -${height*.7} ${lean*1.6} -${height}q-${lean*.15} ${height*.6} -${lean*.9} ${height}z`,['#3c5946','#66764e','#53664b','#8b8956'][i%4]);
    }
    return paths;
  }
  function companion() {
    const clothes={...people[0],jacket:'#a3533b',shade:'#704534',light:'#c88d5f',leg:'#6d715c'};
    const hair=shape('m69 60 3-20 15-12 21-1 13 10-1 14-14-10-15 12-6 28-17 12-9-5 11-15z','#664936');
    const scarf=shape('m73 89 16 7 15-7 5 10-10 8-8 35-10-5 7-30-13-4z','#e3c58f');
    const coat=shape('m72 93 23 5 12-5 12 22-4 32 6 36-49 10-10-13 3-52z',clothes.jacket)+shape('m73 105 3 19-4 51 9 15-12 2-8-13 5-49z',clothes.shade);
    return `<svg viewBox="32 10 169 288" aria-hidden="true"><g class="cutout pose-tea">${chair(0)}${legs(clothes,false)}${coat}${face(clothes,0)}${hair}${scarf}${arms(clothes,0,'tea')}</g></svg>`;
  }
  return {people,person,guestChair,edgeReeds,companion};
})();
