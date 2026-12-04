/* Ursuppe · Menschheit – Oberfläche: Weltkarte mit Lagebericht, Dorf aus der Nähe, Zeitalter, Chronik, Versuch gegen Kontrolle. */
(()=>{
const $=id=>document.getElementById(id),M=Menschheit,K=MenschheitKarte;
const KEY='ursuppe-menschheit-v1';
const karte=K.createKarte($('karte')),karteA=K.createKarte($('karteA')),karteB=K.createKarte($('karteB'));
let A=null,B=null,X=null,sel=null,selP=null,tab='welt',playing=true,speed=10,acc=0,chronikN=40;
const fmt=n=>Math.round(n).toLocaleString('de-DE');
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const JZ=['Winter','Winter','Frühling','Frühling','Frühling','Sommer','Sommer','Sommer','Herbst','Herbst','Herbst','Winter'];
const jahrVon=t=>Math.floor(t/12)+1;
const TYP={lager:'Lager',dorf:'Dorf',stadt:'Stadt'};
const STATION=[[0,'Feuer'],[1,'Steinwerkzeug'],[5,'Ackerbau'],[6,'Töpferei'],[9,'Kupfer'],[10,'Bronze'],[12,'Schrift'],[15,'Eisen'],[-1,'Mühlen'],[-1,'Dampf'],[-1,'Strom']];
const setH=(el,h)=>{if(el._h!==h){el.innerHTML=h;el._h=h}};

/* ---------- Welt wechseln ---------- */
function setA(w){A=w;karte.setWelt(A);karteA.setWelt(A);sel=null;selP=null;karte.setSel(null);karte.setDorf(null)}
function setB(w){B=w;if(B)karteB.setWelt(B);$('tabVersuch').hidden=!B;$('bVersuch').textContent=B?'Versuch beenden':'Versuch starten';if(!B&&tab==='versuch')zeigeTab('welt')}
function neueWelt(seed){setB(null);X=null;setA(M.createWelt({seed}));save();ui()}

/* ---------- Kopf, Legende, Pfad ---------- */
function kopf(){const st=A.stats(),S=A.S;
  setH($('meta'),`Jahr <b>${fmt(st.jahr)}</b> · ${JZ[st.monat]} · <b>${st.voelker}</b> Völker · <b>${fmt(st.n)}</b> Menschen · <b>${st.staedte}</b> Städte · <b>${st.doerfer}</b> Dörfer · ${st.zeit}`);
  if(karte.mode==='dorf'){const s=S.siedl.find(x=>x.id===karte.dorf);
    setH($('pfad'),s?`<button type="button" data-zu="welt">Welt</button><span>›</span><span>${esc(S.volk[s.v].name)}</span><span>›</span><b>${esc(TYP[s.typ]+' '+s.name)}</b>`:'');$('pfad').hidden=!s;
    setH($('legende'),Object.entries(K.JOBFARBE).map(([k,c])=>`<span><i style="background:${c}"></i>${K.JOBTEXT[k]}</span>`).join(''))}
  else{$('pfad').hidden=true;
    setH($('legende'),S.volk.filter(v=>S.siedl.some(s=>s.v===v.id)).map(v=>`<span><i style="background:${v.farbe}"></i>${esc(v.name)}</span>`).join('')+'<span>Rot gestrichelt: Problem</span><span>Ort antippen: Lagebericht</span>')}}

/* ---------- Lagebericht ---------- */
function probHtml(pr){if(!pr.length)return'<p class="hinweis">Keine größeren Probleme.</p>';
  return'<div class="probleme">'+pr.map(p=>`<span class="w ${p.w>=3?'a':p.w===2?'e':''}">${p.w>=3?'akut':p.w===2?'ernst':'leicht'}</span><span><b>${esc(p.titel)}.</b> ${esc(p.text)}</span>`).join('')+'</div>'}
function kannListe(k){const n=M.TECH.filter(T=>M.has(k,T.id)).map(T=>T.name);return n.length?n.join(', '):'noch nichts, nur was jedes Tier weiß'}
function bericht(){const S=A.S;
  if(karte.mode==='dorf'){const s=S.siedl.find(x=>x.id===karte.dorf);if(!s){karte.setDorf(null);return bericht()}
    const p=selP?A.person(selP):null;if(p&&p.s===s.id)return setH($('bericht'),personHtml(p,s));
    return setH($('bericht'),lageHtml(s,true))}
  const s=sel?S.siedl.find(x=>x.id===sel):null;
  if(s)return setH($('bericht'),lageHtml(s,false));
  /* Übersicht der Völker */
  const vs=S.volk.map(v=>A.volkInfo(v.id)).filter(v=>v.n>0).sort((a,b)=>b.n-a.n);
  setH($('bericht'),`<div><div class="kick">Lagebericht</div><h2>Die Völker</h2><div class="unter">Tippe einen Ort auf der Karte an, dann siehst du, wie es den Menschen dort geht.</div></div>
    <div class="voelker">${vs.map(v=>`<button class="volk" type="button" data-volk="${v.id}"><b><i style="background:${v.farbe}"></i>${esc(v.name)}</b><span>${fmt(v.n)} Menschen · ${v.sied.length} ${v.sied.length===1?'Ort':'Orte'} · ${v.zeit}</span>${v.prob.length?`<span class="krise">${esc(v.prob[0].titel)} in ${esc(v.prob[0].ort)}</span>`:'<span class="hinweis">ruhig</span>'}</button>`).join('')||'<p class="hinweis">Die Menschheit ist ausgestorben.</p>'}</div>`)}
function lageHtml(s,imDorf){const S=A.S,v=S.volk[s.v],pr=A.probleme(s),j=s.jobs||{},jn=Object.values(j).reduce((a,b)=>a+b,0)||1,eat=Math.max(1,s.pop*.85);
  const offen=M.TECH.filter(T=>!M.has(s.known,T.id));
  const leg=Object.entries(j).filter(e=>e[1]>0).map(([k,n])=>`<span><i style="background:${K.JOBFARBE[k]}"></i>${K.JOBTEXT[k]} ${n}</span>`).join('');
  return`<div><div class="kick">Lagebericht${B?' · Versuchswelt':''}</div><h2>${esc(s.name)}</h2><div class="unter">${TYP[s.typ]} · ${esc(v.name)} · ${fmt(s.pop)} Menschen · seit Jahr ${fmt(jahrVon(s.gr))} · ${M.zeitalter(s.known)}</div></div>
    <div class="block"><h3 class="${pr.length?'krise':''}">Probleme</h3>${probHtml(pr)}</div>
    <div class="block"><h3>Woran gearbeitet wird</h3><div class="balken">${Object.entries(j).filter(e=>e[1]>0).map(([k,n])=>`<i style="width:${n/jn*100}%;background:${K.JOBFARBE[k]}" title="${K.JOBTEXT[k]}"></i>`).join('')}</div><p class="legende">${leg}</p></div>
    <div class="block"><h3>Vorräte</h3><div class="zeilen">
      <span>Essen</span><div class="mess"><i class="${s.st.e<eat*2?'r':''}" style="width:${Math.min(100,s.st.e/eat/12*100)}%"></i></div><span class="num">${Math.round(s.st.e/eat)} Monate</span>
      <span>Holz</span><div class="mess"><i style="width:${Math.min(100,s.st.h/Math.max(1,s.pop)*20)}%"></i></div><span class="num">${fmt(s.st.h)}</span>
      <span>Wald nahebei</span><div class="mess"><i class="${s.wald<3?'r':''}" style="width:${Math.min(100,s.wald*3)}%"></i></div><span class="num">${s.wald.toFixed(1)}</span>
      ${s.typ!=='lager'?`<span>Häuser</span><div class="mess"><i style="width:${Math.min(100,s.haeuser*6/Math.max(1,s.pop)*100)}%"></i></div><span class="num">${s.haeuser} für ${s.haeuser*(M.has(s.known,16)?7:5)}</span>`:''}
      ${s.st.b+s.st.w>1?`<span>Metallwerkzeug</span><div class="mess"><i style="width:${Math.min(100,(s.st.b+s.st.w)/Math.max(1,s.pop)*200)}%"></i></div><span class="num">${fmt(s.st.b+s.st.w)}</span>`:''}
    </div>${s.brunnen?'<p class="hinweis">Mit Brunnen.</p>':''}</div>
    <div class="block"><h3>Was sie können</h3><p style="margin:0">${kannListe(s.known)}</p></div>
    <div class="block"><h3>Eingreifen</h3><div class="knoepfe">
      <button class="knopf klein" type="button" data-e="regen">Regen schicken</button>
      ${s.krank?'<button class="knopf klein" type="button" data-e="heilen">Seuche heilen</button>':''}
      <button class="knopf klein" type="button" data-e="wald">Wald nachwachsen</button>
      ${offen.length?`<select id="eWissen" aria-label="Wissen zum Schenken">${offen.map(T=>`<option value="${T.id}">${T.name}</option>`).join('')}</select><button class="knopf klein" type="button" data-e="wissen">Wissen schenken</button>`:''}
    </div><p class="hinweis">${B?'Wirkt nur in der Versuchswelt, die Kontrolle bleibt unberührt.':'Tipp: Starte vorher oben einen Versuch, dann läuft eine Kontrollwelt ohne deinen Eingriff mit.'}</p></div>
    ${imDorf?'<p class="hinweis">Tippe einen Menschen an, dann siehst du sein Leben.</p>':'<div class="knoepfe"><button class="knopf voll" type="button" data-dorf="'+s.id+'">'+(s.typ==='stadt'?'In die Stadt':s.typ==='lager'?'Ins Lager':'Ins Dorf')+' schauen</button><button class="knopf" type="button" data-zu="voelker">Alle Völker</button></div>'}`}
function personHtml(p,s){const S=A.S,a=Math.floor(A.age(p)),find=id=>id?A.person(id):null,ma=find(p.ma),pa=find(p.pa),pt=find(p.pt);
  const eltern=(ma||pa)?[ma,pa].filter(Boolean).map(x=>x.n).join(' und '):(p.ma?'verstorben':'unbekannt');
  return`<div><div class="kick">Beobachtet</div><h2>${esc(p.n)}, ${a} Jahre</h2><div class="unter">${a<14?(p.m?'Junge':'Mädchen'):(p.m?'Mann':'Frau')} · ${K.JOBTEXT[p.j]||p.j} · ${esc(TYP[s.typ]+' '+s.name)}</div></div>
    <div class="gedanke">„${gedanke(p,s)}“</div>
    <div class="zeilen"><span>Satt</span><div class="mess"><i class="${s.satt<.7?'r':''}" style="width:${s.satt*100}%"></i></div><span class="num">${Math.round(s.satt*100)} %</span>
      <span>Gesund</span><div class="mess"><i class="${p.h<.5?'r':''}" style="width:${p.h*100}%"></i></div><span class="num">${Math.round(p.h*100)} %</span></div>
    <div class="block"><h3>Familie</h3><p style="margin:0">Eltern: ${esc(eltern)}${pt?' · '+(p.m?'Frau':'Mann')+': '+esc(pt.n):''} · ${p.kids} ${p.kids===1?'Kind':'Kinder'}</p></div>
    <div class="block"><h3>Kann</h3><p style="margin:0">${kannListe(p.k)}</p></div>
    <div class="knoepfe"><button class="knopf" type="button" data-p="0">Zurück zum Ort</button></div>`}
function gedanke(p,s){const pr=A.probleme(s).map(x=>x.titel),a=A.age(p);
  if(a<12){if(pr.includes('Hunger'))return'Ich habe Hunger.';if(pr.includes('Seuche'))return'Mama sagt, ich darf nicht zu den Kranken.';return['Wann darf ich mit den Großen mit?','Ich hab einen Frosch gefangen.','Morgen bau ich mir ein Haus aus Stöcken.'][p.id%3]}
  if(pr.includes('Seuche'))return s.brunnen?'Schon wieder jemand krank. Wir haben doch einen Brunnen.':'Schon wieder jemand krank. Ob es am Wasser liegt?';
  if(pr.includes('Hunger'))return a<12?'Ich habe Hunger.':'Der Vorrat reicht nicht bis zur nächsten Ernte.';
  if(pr.includes('Überfall'))return'Seit dem Überfall schlafe ich schlecht.';
  if(pr.includes('Kälte'))return'Wenn wir nur mehr Holz hätten. Die Nächte sind zu kalt.';
  if(pr.includes('Holz wird knapp'))return'Der Wald ist weit geworden, man läuft einen halben Tag für einen Arm voll Holz.';
  if(pr.includes('Boden ausgelaugt'))return'Die Felder bringen jedes Jahr weniger.';
  if(pr.includes('Zu eng'))return'Wir schlafen zu fünft auf einem Fleck. Wir brauchen mehr Häuser.';
  return{feld:'Wenn es im Sommer regnet, wird die Ernte gut.',holz:'Die Bäume hier sind dick und alt.',toepfer:'Der Ton am Fluss ist gut.',schmied:'Das Feuer muss heißer werden.',bergbau:'Im Berg glänzt es grün. Das ist gutes Erz.',
    sammeln:'Im Wald gibt es Beeren, wenn man weiß, wo.',kind:'Wann darf ich mit den Großen mit?',alt:'Früher war hier alles Wald.',bau:'Noch ein Haus, dann haben alle Platz.',krank:'Mir ist so heiß und kalt zugleich.'}[p.j]||'Heute ist ein guter Tag.'}

/* ---------- Zeitalter und Meldungen ---------- */
function leiste(){const S=A.S,vs=S.volk.map(v=>A.volkInfo(v.id)).filter(v=>v.n>0);
  const weit=v=>{let i=-1;STATION.forEach(([id],k)=>{if(id>=0&&M.has(v.k,id))i=k});return i};
  const erreicht=Math.max(-1,...vs.map(weit));
  let h=STATION.map(([id,n],k)=>`<div class="st ${id<0?'weit':k<=erreicht?'da':'weit'}" style="grid-row:1;grid-column:${k+1}" ${id<0?'title="kommt in einer späteren Etappe"':''}>${n}</div>`).join('');
  vs.forEach((v,r)=>{const i=weit(v);if(i>=0)h+=`<div class="mk" style="grid-row:${r+2};grid-column:${i+1};color:${v.farbe}">▲ ${esc(v.name)}</div>`;else h+=`<div class="mk" style="grid-row:${r+2};grid-column:1;color:${v.farbe}">· ${esc(v.name)}</div>`});
  setH($('leiste'),h)}
function ticker(){setH($('ticker'),A.S.log.slice(0,5).map(e=>`<div><span>Jahr ${fmt(jahrVon(e.t))}</span><span class="${e.typ==='krise'||e.typ==='krieg'||e.typ==='verlust'?'krise':''}">${esc(e.text)}</span></div>`).join('')||'<div><span></span><span class="hinweis">Noch ist nichts passiert.</span></div>')}

/* ---------- Chronik ---------- */
function chronik(){const S=A.S;
  let worst=null;for(const s of S.siedl)for(const p of A.probleme(s))if(!worst||p.w>worst.p.w||(p.w===worst.p.w&&s.pop>worst.s.pop))worst={p,s};
  setH($('jetzt'),worst&&worst.p.w>=2?`<div class="kick">Jetzt</div><b style="font-size:20px">${esc(worst.p.titel)} in ${esc(worst.s.name)}</b><div>${esc(worst.p.text)} ${esc(TYP[worst.s.typ])} · ${esc(S.volk[worst.s.v].name)} · ${fmt(worst.s.pop)} Menschen.</div><div class="knoepfe"><button class="knopf klein" type="button" data-zeig="${worst.s.id}">Auf der Karte zeigen</button></div>`:'');
  setH($('eintraege'),S.chronik.slice(0,chronikN).map(e=>`<li><span class="j">${fmt(jahrVon(e.t))}</span><span class="${e.typ==='krise'||e.typ==='krieg'||e.typ==='verlust'?'krise':''}">${e.typ==='eingriff'?'<b>':''}${esc(e.text)}${e.typ==='eingriff'?'</b>':''}</span></li>`).join(''));
  $('bMehr').hidden=S.chronik.length<=chronikN;
  const kn=M.TECH.filter(T=>S.erf[T.id]!=null).sort((a,b)=>S.erf[a.id]-S.erf[b.id]);
  setH($('wissen'),kn.length?kn.map(T=>`${T.name} <span class="hinweis">(${fmt(jahrVon(S.erf[T.id]))})</span>`).join(', '):'Noch nichts.');
  const lost=M.TECH.filter(T=>M.has(S.verloren||0,T.id)&&!M.has(S.kennt,T.id));setH($('verloren'),lost.length?'Vergessen: '+lost.map(T=>T.name).join(', '):'');
  kurve()}
function kurve(){const cv=$('kurve'),c=cv.getContext('2d'),S=A.S,h=S.hist,Wd=336,Hd=150;c.setTransform(2,0,0,2,0,0);c.fillStyle='#fff';c.fillRect(0,0,Wd,Hd);
  const L=34,R=8,T=8,Bm=20,pw=Wd-L-R,ph=Hd-T-Bm;c.strokeStyle='#15171a';c.lineWidth=1;c.beginPath();c.moveTo(L+.5,T);c.lineTo(L+.5,T+ph+.5);c.lineTo(Wd-R,T+ph+.5);c.stroke();
  if(h.length<2)return;let mx=1;for(const r of h)for(const n of r.v)if(n>mx)mx=n;const y0=h[0].y,y1=h[h.length-1].y;
  c.font='9px "IBM Plex Mono",monospace';c.fillStyle='#15171a';c.textAlign='right';c.textBaseline='middle';c.fillText(fmt(mx),L-5,T+2);c.fillText('0',L-5,T+ph);c.textAlign='left';c.fillText('Jahr '+fmt(y0),L,Hd-7);c.textAlign='right';c.fillText(fmt(y1),Wd-R,Hd-7);
  S.volk.forEach((v,i)=>{c.strokeStyle=v.farbe;c.lineWidth=1.6;c.beginPath();h.forEach((r,k)=>{const x=L+(r.y-y0)/Math.max(1,y1-y0)*pw,y=T+ph-(r.v[i]||0)/mx*ph;k?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()});
  setH($('kurveLeg'),S.volk.map(v=>`<span><i style="background:${v.farbe}"></i>${esc(v.name)}</span>`).join(''))}

/* ---------- Versuch ---------- */
function versuch(){if(!B)return;const zahl=w=>{const s=w.stats();return[['Menschen',fmt(s.n)],['Orte',s.siedl],['Zeitalter',s.zeit.replace('steinzeit','st.')]]};
  const z=w=>zahl(w).map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('');setH($('zA'),z(A));setH($('zB'),z(B));
  setH($('vEingriffe'),X.eingriffe.length?X.eingriffe.map(e=>`<div>Jahr ${fmt(e.jahr)}: ${esc(e.text)}</div>`).join(''):'<div class="hinweis">Noch keiner. Wähle in der Welt einen Ort und greif im Lagebericht ein.</div>');
  const ea=A.S.erf,eb=B.S.erf,rows=M.TECH.filter(T=>ea[T.id]!=null||eb[T.id]!=null).sort((a,b)=>Math.min(ea[a.id]??1e9,eb[a.id]??1e9)-Math.min(ea[b.id]??1e9,eb[b.id]??1e9));
  setH($('vErf'),'<tr><th></th><th>Mit Eingriff</th><th>Kontrolle</th></tr>'+rows.map(T=>`<tr><td>${T.name}</td><td class="a">${ea[T.id]!=null?'Jahr '+fmt(jahrVon(ea[T.id])):'noch nicht'}</td><td>${eb[T.id]!=null?'Jahr '+fmt(jahrVon(eb[T.id])):'noch nicht'}</td></tr>`).join(''));
  const na=A.S.pp.length,nb=B.S.pp.length,jahre=Math.floor((A.S.t-X.start)/12);
  const kr=w=>w.S.log.filter(e=>e.typ==='krieg'&&e.t>=X.start).length;
  let diff=0,cnt=0;for(const T of M.TECH){if(ea[T.id]!=null&&eb[T.id]!=null&&ea[T.id]>=X.start){diff+=(eb[T.id]-ea[T.id])/12;cnt++}}
  let satz=jahre<5?'Der Versuch hat gerade erst begonnen.':`Nach ${fmt(jahre)} Jahren leben mit Eingriff ${nb?(na>=nb?Math.round((na/nb-1)*100)+' % mehr':Math.round((1-na/nb)*100)+' % weniger'):'mehr'} Menschen als in der Kontrolle.`;
  if(cnt)satz+=` Erfindungen kommen im Schnitt ${Math.abs(Math.round(diff/cnt))} Jahre ${diff>=0?'früher':'später'}.`;
  const ka=kr(A),kb=kr(B);if(ka||kb)satz+=` Überfälle: ${ka} mit Eingriff, ${kb} in der Kontrolle.`;
  if(!X.eingriffe.length)satz+=' Noch hast du nichts verändert, beide Welten laufen deshalb exakt gleich.';
  setH($('vSatz'),esc(satz))}

/* ---------- Gesamt ---------- */
function ui(){kopf();if(tab==='welt'){bericht();leiste();ticker()}else if(tab==='chronik')chronik();else if(tab==='versuch')versuch()}
function zeigeTab(t){tab=t;document.querySelectorAll('#reiter button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===t));document.querySelectorAll('.tab').forEach(s=>{s.hidden=s.dataset.tab!==t});ui()}

/* ---------- Bedienung ---------- */
$('reiter').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b)zeigeTab(b.dataset.tab)});
$('karte').addEventListener('click',ev=>{const p=karte.pick(ev);
  if(karte.mode==='dorf'){selP=p.person?p.person.id:null;karte.setPerson(selP)}
  else{const s=p.siedlung;if(s&&s.id===sel){karte.setDorf(s.id);selP=null;karte.setPerson(null)}else{sel=s?s.id:null;karte.setSel(sel)}}
  ui()});
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.volk!==undefined){const v=A.volkInfo(+b.dataset.volk);const s=v.sied.slice().sort((x,y)=>y.pop-x.pop)[0];if(s){sel=s.id;karte.setSel(sel)}ui()}
  else if(b.dataset.dorf){karte.setDorf(+b.dataset.dorf);selP=null;karte.setPerson(null);ui()}
  else if(b.dataset.zu==='welt'){karte.setDorf(null);selP=null;ui()}
  else if(b.dataset.zu==='voelker'){sel=null;karte.setSel(null);ui()}
  else if(b.dataset.p!==undefined){selP=null;karte.setPerson(null);ui()}
  else if(b.dataset.zeig){sel=+b.dataset.zeig;karte.setSel(sel);karte.setDorf(null);zeigeTab('welt')}
  else if(b.dataset.e){const s=karte.mode==='dorf'?karte.dorf:sel;if(!s)return;const art=b.dataset.e,arg=art==='wissen'?+$('eWissen').value:undefined;
    if(A.eingriff(art,s,arg)){const ort=A.S.siedl.find(x=>x.id===s);const txt={regen:'Regen über ',heilen:'Seuche geheilt in ',wald:'Wald nachwachsen um ',wissen:(M.TECH[arg]||{}).name+' geschenkt an '}[art]+(ort?ort.name:'');
      if(B)X.eingriffe.push({jahr:A.stats().jahr,text:txt});save()}ui()}});
$('bPlay').addEventListener('click',()=>{playing=!playing;$('bPlay').textContent=playing?'Pause':'Weiter';if(!playing)save()});
document.querySelectorAll('.seg button[data-sp]').forEach(b=>b.addEventListener('click',()=>{speed=+b.dataset.sp;document.querySelectorAll('.seg button[data-sp]').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
$('bVersuch').addEventListener('click',()=>{if(B){setB(null);X=null}else{setB(A.fork());X={frage:'',start:A.S.t,eingriffe:[]};$('vFrage').value=''}save();ui()});
$('vFrage').addEventListener('input',()=>{if(X)X.frage=$('vFrage').value});
$('bNeu').addEventListener('click',()=>{$('neu').hidden=!$('neu').hidden;$('seed').value=1+Math.floor(Math.random()*99999)});
$('bNeuX').addEventListener('click',()=>{$('neu').hidden=true});
$('neu').addEventListener('submit',ev=>{ev.preventDefault();const s=Math.max(1,Math.min(999999,parseInt($('seed').value,10)||1));$('neu').hidden=true;neueWelt(s)});
$('bMehr').addEventListener('click',()=>{chronikN+=60;chronik()});

/* ---------- Speichern und Schleife ---------- */
function save(){try{localStorage.setItem(KEY,JSON.stringify({A:A.serialize(),B:B?B.serialize():null,X}))}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function boot(d){
  let ok=false;try{const s=d&&d.A?d:JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.A){setA(M.createWelt(null,s.A));setB(s.B?M.createWelt(null,s.B):null);X=s.X||null;if(B&&!X)X={frage:'',start:A.S.t,eingriffe:[]};if(X)$('vFrage').value=X.frage||'';ok=true}}catch(e){ok=false}
  const q=new URLSearchParams(location.search).get('welt');if(q&&+q>0){setB(null);X=null;setA(M.createWelt({seed:+q}));ok=true}
  if(!ok){setB(null);setA(M.createWelt({seed:1+Math.floor(Math.random()*99999)}))}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){playing=false;$('bPlay').textContent='Weiter'}
  ui();let last=performance.now(),lastUi=0,lastSave=last;
  (function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;
    if(playing){if(speed>0){acc+=dt*speed*12;let n=Math.floor(acc);acc-=n;const t0=performance.now();while(n-->0&&performance.now()-t0<30){A.step();if(B)B.step()}if(n>0)acc=0}
      else{const t0=performance.now();while(performance.now()-t0<14){A.step();if(B)B.step()}}}
    if(tab==='welt')karte.draw(now);else if(tab==='versuch'&&B){karteA.draw(now);karteB.draw(now)}
    if(now-lastUi>400){ui();lastUi=now}
    if(now-lastSave>30000){save();lastSave=now}
    requestAnimationFrame(frame)})(last)}
window.MenschheitApp={get A(){return A},get B(){return B}};
window.claude?.hot?.snapshot?.(()=>({A:A.serialize(),B:B?B.serialize():null,X}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
})();
