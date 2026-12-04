/* Ursuppe – Labor-Oberfläche: Versuchswelt, Kontrollwelt, Proben, Messdaten, Akten, Testkammer. */
(()=>{
const $=id=>document.getElementById(id),U=Ursuppe,NI=U.NI,NO=U.NO,IN=U.IN,OUT=U.OUT;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const viewA=UrsuppeView.createView($('worldA')),viewB=UrsuppeView.createView($('worldB'));
let A=null,B=null,sel=null,playing=true,speed=1,proben=[],zoom=1,auto=[],autoDay=0,serie=null;
const KEY='ursuppe-labor-v5',PKEY='ursuppe-proben-v5';
const say=t=>{$('msg').textContent=t};
const CHECKS=[['rHunt','hunt','Angriffe'],['rSex','sex','Zwei Eltern'],['rLearn','learn','Lernen im Leben'],['rSeasons','seasons','Jahreszeiten'],['rWeather','weather','Wetter'],['rKata','kata','Zufällige Katastrophen'],['rHab','lebensraum','Lebensräume'],['rKlima','klima','Temperatur'],['rWasser','wasser','Durst'],['rPfl','pflanzen','Pflanzen-Evolution']];
const TOD={verhungert:'verhungert',alter:'an Altersschwäche gestorben',gefressen:'gefressen worden',katastrophe:'in einer Katastrophe gestorben'};

/* ---------- Welten ---------- */
function setA(w){A=w;autoDay=Math.floor(w.stats().day/20)*20;viewA.setWorld(A);viewA.setZoom(zoom);const c=A.S.cfg;
  $('rRegrow').value=c.regrow;$('rMut').value=c.mut;$('rCost').value=c.cost;for(const[id,k]of CHECKS)$(id).checked=c[k];outs();
  $('capA').textContent='Startnummer '+c.seed+(c.instinct?'':', Start mit reinem Zufall')+(c.inseln?', mit Inseln':'');
  $('vNr').textContent='Versuch · Startnummer '+c.seed;$('vTitel').value=A.S.meta.titel;$('vVermutung').value=A.S.meta.vermutung}
function setB(w){B=w;$('figB').hidden=!B;$('bFork').textContent=B?'Kontrollwelt beenden':'Kontrollwelt abzweigen';$('bFork').classList.toggle('on',!!B);if(B){viewB.setWorld(B);viewB.setZoom(zoom)}if(!B&&sel&&sel.w==='B')sel=null}
const outs=()=>{$('oRegrow').textContent=(+$('rRegrow').value)+'×';$('oMut').textContent=(+$('rMut').value)+'×';$('oCost').textContent=(+$('rCost').value)+'×'};
function fresh(seed,instinct,inseln){setB(null);sel=null;setA(U.createWorld({seed,instinct,inseln}));save();ui();say('Neue Welt mit Startnummer '+seed+' gestartet.')}
const wOf=()=>sel&&sel.w==='B'?B:A;
const cur=()=>{if(!sel)return null;const w=wOf();if(!w)return null;return w.S.cr.find(c=>c.id===sel.id)||null};

/* ---------- Gehirn ---------- */
const bx=$('brain').getContext('2d');
function brain(){
  bx.setTransform(2,0,0,2,0,0);bx.fillStyle='#ffffff';bx.fillRect(0,0,336,440);const c=cur();if(!c)return;const g=c.g,h=g.h;
  const iy=i=>12+(i<15?i:i-1)*14.7,hy=j=>218+(j-(h-1)/2)*Math.min(30,400/h),oy=k=>40+k*60,X0=112,X1=196,X2=258;bx.lineCap='round';
  const wire=(w,s,x1,y1,x2,y2)=>{if(Math.abs(w)<.35)return;const a=clamp(Math.abs(s),.06,1);bx.strokeStyle=s>=0?`rgba(163,35,28,${a})`:`rgba(42,90,160,${a})`;bx.lineWidth=Math.min(2.5,Math.abs(w));bx.beginPath();bx.moveTo(x1,y1);bx.lineTo(x2,y2);bx.stroke()};
  for(let j=0;j<h;j++){for(let i=0;i<NI;i++)if(i!==15)wire(c.w1[j*NI+i],c.w1[j*NI+i]*c.in[i],X0,iy(i),X1,hy(j));for(let k=0;k<NO;k++)wire(c.w2[j*NO+k],c.w2[j*NO+k]*c.hid[j],X1,hy(j),X2,oy(k))}
  const node=(x,y,v,r)=>{const a=clamp(Math.abs(v),0,1);bx.fillStyle=v>=0?`rgba(163,35,28,${.15+a*.85})`:`rgba(42,90,160,${.15+a*.85})`;bx.fillRect(x-r,y-r,r*2,r*2);bx.strokeStyle='#15171a';bx.lineWidth=1;bx.strokeRect(x-r+.5,y-r+.5,r*2-1,r*2-1)};
  bx.font='10px "IBM Plex Mono", monospace';bx.textBaseline='middle';
  for(let i=0;i<NI;i++){if(i===15)continue;node(X0,iy(i),c.in[i],4);bx.fillStyle='#50565e';bx.textAlign='right';bx.fillText(IN[i],X0-9,iy(i))}
  for(let j=0;j<h;j++)node(X1,hy(j),c.hid[j],5);
  for(let k=0;k<NO;k++){node(X2,oy(k),c.out[k],6);bx.fillStyle='#15171a';bx.textAlign='left';bx.fillText(OUT[k],X2+11,oy(k))}
}

/* ---------- Tafeln ---------- */
const pct=(v,a,b)=>clamp((v-a)/(b-a)*100,3,100).toFixed(0);
function ui(){
  const S=A.S,st=A.stats(),sb=B?B.stats():null;
  $('cTag').textContent=st.day;$('cN').textContent=st.n;$('cArt').textContent=st.arten;$('cCarn').textContent=st.carn;$('cGen').textContent=st.maxGen;
  $('cZeit').textContent=S.cfg.seasons?st.jahreszeit+', Jahr '+st.jahr:'ohne Jahreszeiten';$('cWx').textContent=st.wetter+(st.bruecke?', Landbrücke':'');
  const c=cur();if(sel&&!c)sel=null;$('figBrain').hidden=!c;$('cardBtns').hidden=!c;$('capTab').textContent=st.day;
  if(c){const g=c.g,w=wOf(),me=w.maxE(g),tage=v=>Math.round(v/U.LR/U.DAY*10)/10;
    $('card').innerHTML=`<div class="who"><b>${c.name}</b><span class="sub">${sel.w==='B'?'Kontrolle':'Versuch'} · Sippe ${c.clan} · Generation ${c.gen}</span></div>
      <div class="sub">${g.diet>=.5?'Jäger':g.diet>.2?'Allesfresser':'Pflanzenfresser'}, ${tage(c.age)} von höchstens ${tage(c.life)} Tagen alt${c.pname?', Kind von '+c.pname:''}. ${c.kids} Junge${c.kills?', '+c.kills+' Beute':''}${c.learned?', hat '+c.learned+'-mal aus Erfahrung gelernt':''}.</div>
      <div class="act">${c.act||'unterwegs'}</div>
      <div class="sub">${(()=>{const p=w.place(c.x,c.y);return 'Ort: '+p.hab+', Temperatur '+p.temp.toFixed(2)+(w.S.cfg.klima?(Math.abs(p.temp-g.warm)>.12?(p.temp>g.warm?', zu warm':', zu kalt'):', angenehm'):'')+(w.S.cfg.wasser?', Durst '+Math.round(c.th*100)+' %':'')})()}</div>
      <div class="genes">
        <span>Energie</span><div class="meter"><i class="e" style="width:${pct(c.e,0,me)}%"></i></div><span class="num">${Math.round(c.e)}</span>
        <span>Größe</span><div class="meter"><i style="width:${pct(g.size,.6,1.6)}%"></i></div><span class="num">${g.size.toFixed(2)}</span>
        <span>Tempo</span><div class="meter"><i style="width:${pct(g.speed,.5,1.7)}%"></i></div><span class="num">${g.speed.toFixed(2)}</span>
        <span>Sicht</span><div class="meter"><i style="width:${pct(g.sight,.3,1.6)}%"></i></div><span class="num">${g.sight.toFixed(2)}</span>
        <span>Lebensdauer</span><div class="meter"><i style="width:${pct(g.life,.5,3)}%"></i></div><span class="num">${g.life.toFixed(2)}</span>
        <span>Wärmevorliebe</span><div class="meter"><i style="width:${pct(g.warm,0,1)}%"></i></div><span class="num">${g.warm.toFixed(2)}</span>
        <span>Entgiftung</span><div class="meter"><i style="width:${pct(g.entg,0,1)}%"></i></div><span class="num">${g.entg.toFixed(2)}</span>
        <span>Lernfähigkeit</span><div class="meter"><i style="width:${pct(g.lern,0,1)}%"></i></div><span class="num">${g.lern.toFixed(2)}</span>
        <span>Fleischanteil</span><div class="meter"><i class="d" style="width:${pct(g.diet,0,1)}%"></i></div><span class="num">${Math.round(g.diet*100)} %</span>
        <span>Gehirn</span><div class="meter"><i style="width:${pct(g.h,2,12)}%"></i></div><span class="num">${g.h} Zellen</span>
      </div>`}
  else $('card').innerHTML='<p class="hint">Tippe ein Wesen in einer Welt an. Es wird rot markiert, und du siehst hier seine Gene und sein Gehirn.</p>';
  const rows=[['Wesen',s=>s.n],['Arten',s=>s.arten],['Jäger',s=>s.carn],['Höchste Generation',s=>s.maxGen],['Testkammer: Futtersuche',s=>s.koennen.toFixed(1)],['Testkammer: Flucht',s=>s.flucht.toFixed(1)],['Testkammer: Hindernis',s=>s.hindernis.toFixed(1)],['Ø Größe',s=>s.avg.size.toFixed(2)],['Ø Tempo',s=>s.avg.speed.toFixed(2)],['Ø Sicht',s=>s.avg.sight.toFixed(2)],['Ø Lebensdauer',s=>s.avg.life.toFixed(2)],['Ø Lernfähigkeit',s=>s.avg.lern.toFixed(2)],['Ø Fleischanteil',s=>Math.round(s.avg.diet*100)+' %'],['Ø Gehirnzellen',s=>s.avg.h.toFixed(1)],['Pflanzen',s=>s.pflanzen],['Ø Gift der Pflanzen',s=>s.gift.toFixed(2)],['Ø Entgiftung',s=>s.avg.entg.toFixed(2)],['Ø Wärmevorliebe',s=>s.avg.warm.toFixed(2)],['Ø Durst',s=>Math.round(s.durst*100)+' %']];
  $('cmp').innerHTML=`<tr><th></th><th>Versuch</th>${sb?'<th>Kontrolle</th>':''}</tr>`+rows.map(([l,f])=>`<tr><td>${l}</td><td class="a">${f(st)}</td>${sb?'<td>'+f(sb)+'</td>':''}</tr>`).join('');
  const nv=S.novelty;$('nov').style.width=clamp(nv/.6*100,2,100)+'%';$('novT').textContent=S.snaps.length<3?'misst noch':nv>.25?'viel':nv>.09?'etwas':'kaum';
  const cl=Object.entries(S.clans).filter(e=>e[1].n>0).sort((x,y)=>y[1].n-x[1].n).slice(0,5);
  $('clans').innerHTML=cl.map(([k,v])=>`<span><i style="background:hsl(${Math.round(v.hue)} 55% 38%)"></i>${k} · ${v.n}</span>`).join('');
  $('log').innerHTML=S.log.slice(0,18).map(l=>`<li><b>Tag ${l.d}</b><span>${l.text}</span></li>`).join('');
  const ak=A.akten();
  $('akten').innerHTML=ak.length?ak.slice().reverse().map(a=>`<li><span><b>${a.name}</b> <span class="sub">Sippe ${a.clan}, Akte seit Tag ${a.d}</span><br>${a.lebt?'lebt':'ist nach '+a.tage+' Tagen '+(TOD[a.tod]||'gestorben')+', '+a.kids+' Junge'} · ${a.nach} lebende Nachfahren${a.gens.length?'<br><span class="sub">'+a.gens.slice(0,6).map(g=>g.d+'. Generation: '+g.geb+' geboren, '+g.lebt+' leben').join(' · ')+(a.gens.length>6?' · und '+(a.gens.length-6)+' weitere Generationen':'')+'</span>':''}</span>${a.lebt?`<button class="btn small" type="button" data-show="${a.id}">Zeigen</button>`:''}</li>`).join('')
    :'<li><span class="hint">Noch keine Akte. Beobachte ein Wesen in der Versuchswelt und lege eine Akte an, dann siehst du hier, was aus ihm und seinen Nachfahren wird.</span></li>';
  chart();band();kpis(st,sb);
  if(st.day>=autoDay+20){autoDay=Math.floor(st.day/20)*20;auto.unshift({name:'Tag '+st.day+' · '+st.n+' Wesen · '+st.arten+' Arten',data:A.serialize()});if(auto.length>8)auto.length=8;listAuto()}
}
/* Kennzahl-Kacheln unter der Welt: aktueller Wert, Verlauf als kleine Kurve, bei Kontrollwelt deren Wert dazu */
const KPI=[['Wesen','wesen',s=>s.n,0],['Arten','arten',s=>s.arten,0],['Jäger','jaeger',s=>s.carn,0],['Pflanzen','pflanzen',s=>s.pflanzen,0],['Pflanzengift','gift',s=>s.gift,2],['Entgiftung','entgiftung',s=>s.avg.entg,2],['Lernfähigkeit','lernen',s=>s.avg.lern,2]];
function spark(d,k,mn,mx,col,dash){if(d.length<2)return'';const t0=d[0][0],t1=Math.max(d[d.length-1][0],t0+1);return`<polyline fill="none" stroke="${col}" stroke-width="1.4" stroke-dasharray="${dash||''}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="${d.map(r=>((r[0]-t0)/(t1-t0)*100).toFixed(1)+','+(32-(r[k]-mn)/(mx-mn)*30).toFixed(1)).join(' ')}"/>`}
function kpis(st,sb){
  const da=A.S.data.slice(-160),db=B?B.S.data.slice(-160):null;
  $('kpis').innerHTML=KPI.map(([l,key,f,dec])=>{const k=U.COLS.indexOf(key);let mn=1e9,mx=-1e9;for(const d of db?[da,db]:[da])for(const r of d){if(r[k]<mn)mn=r[k];if(r[k]>mx)mx=r[k]}if(dec===0)mn=Math.min(mn,0);if(!(mx-mn>1e-6))mx=mn+1;
    return`<div class="kpi"><span class="l">${l}</span><span class="v num">${f(st).toFixed(dec)}</span><span class="c">${sb?'Kontrolle '+f(sb).toFixed(dec):''}</span><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">${db?spark(db,k,mn,mx,'#6b727a','3 3'):''}${spark(da,k,mn,mx,'#a3231c')}</svg></div>`}).join('')}
function band(){const c=$('band').getContext('2d');c.setTransform(2,0,0,2,0,0);c.fillStyle='#ffffff';c.fillRect(0,0,336,28);
  for(const w of A.S.cr){const x=Math.round(w.g.hue/360*332)+1,h=6+w.g.size*10;c.fillStyle=`hsla(${Math.round(w.g.hue)},55%,38%,.9)`;c.fillRect(x,27-h,2,h);if(w.g.diet>=.5){c.fillStyle='#a3231c';c.fillRect(x,27-h-3,2,3)}}}
function listAuto(){$('auto').innerHTML=auto.length?auto.map((p,i)=>`<li><span>${p.name}</span><button class="btn small" type="button" data-auto="${i}">Zurückspulen</button></li>`).join('')
    :'<li><span class="hint">Alle 20 Tage merkt sich das Labor von selbst einen Stand, die letzten acht bleiben bis zum Schließen der Seite. Damit kannst du zurückspulen.</span></li>'}
function chart(){
  const sel0=$('metric'),key=sel0.value,k=U.COLS.indexOf(key),c=$('chart').getContext('2d'),da=A.S.data.slice(-300),db=B?B.S.data.slice(-300):null,Wd=336,Hd=150;
  c.setTransform(2,0,0,2,0,0);c.fillStyle='#ffffff';c.fillRect(0,0,Wd,Hd);c.setLineDash([]);
  $('capChart').textContent=sel0.options[sel0.selectedIndex].text;
  $('chartLegend').innerHTML='<span class="legend"><span><i style="border-color:#a3231c"></i>Versuch</span>'+(B?'<span><i style="border-color:#15171a;border-top-style:dashed"></i>Kontrolle</span>':'')+'</span>';
  const L=36,R=8,T=8,Bm=20,pw=Wd-L-R,ph=Hd-T-Bm;
  c.strokeStyle='#15171a';c.lineWidth=1;c.beginPath();c.moveTo(L+.5,T);c.lineTo(L+.5,T+ph+.5);c.lineTo(Wd-R,T+ph+.5);c.stroke();
  if(da.length<2)return;let mx=-1e9,mn=1e9;for(const d of db?[da,db]:[da])for(const r of d){if(r[k]>mx)mx=r[k];if(r[k]<mn)mn=r[k]}
  if(['wesen','jaeger','arten','koennen','flucht','hindernis','getragen','pflanzen','verdurstet'].includes(key))mn=0;if(mx-mn<1e-6)mx=mn+1;
  const f=v=>Math.abs(v)>=10||Number.isInteger(v)?String(Math.round(v)):v.toFixed(2);
  c.font='9px "IBM Plex Mono",monospace';c.textBaseline='middle';c.fillStyle='#15171a';
  for(let i=0;i<=3;i++){const y=Math.round(T+ph*i/3)+.5;if(i<3){c.strokeStyle='#e4e6e3';c.beginPath();c.moveTo(L+1,y);c.lineTo(Wd-R,y);c.stroke()}c.strokeStyle='#15171a';c.beginPath();c.moveTo(L-3,y);c.lineTo(L,y);c.stroke();c.textAlign='right';c.fillText(f(mx-(mx-mn)*i/3),L-6,y)}
  const t0=da[0][0],t1=Math.max(da[da.length-1][0],t0+1),d0=da[0][1],d1=da[da.length-1][1];
  for(let i=0;i<=3;i++){const x=Math.round(L+pw*i/3)+.5;c.beginPath();c.moveTo(x,T+ph);c.lineTo(x,T+ph+3);c.stroke();c.textAlign=i===0?'left':i===3?'right':'center';c.fillText(String(Math.round(d0+(d1-d0)*i/3)),x,Hd-7)}
  const line=(d,col,dash,w)=>{c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.setLineDash(dash);c.beginPath();let first=true;for(const r of d){if(r[0]<t0)continue;const x=L+(r[0]-t0)/(t1-t0)*pw,y=T+ph-(r[k]-mn)/(mx-mn)*ph;first?c.moveTo(x,y):c.lineTo(x,y);first=false}c.stroke();c.setLineDash([])};
  if(db)line(db,'#15171a',[4,3],1.1);line(da,'#a3231c',[],1.6)}
function listProben(){
  $('proben').innerHTML=proben.length?proben.map((p,i)=>`<li><span>${p.name}</span><span class="bar"><button class="btn small" type="button" data-load="${i}">Laden</button><button class="btn small" type="button" data-del="${i}">Löschen</button></span></li>`).join('')
    :'<li><span class="hint">Noch keine Probe. „Probe einfrieren" hält den jetzigen Stand fest, damit du später von dort neu starten kannst.</span></li>'}

/* ---------- Bedienung ---------- */
function tap(view,which,ev){const p=view.pick(ev);
  if(p.creature){sel={w:which,id:p.creature.id};showTab('wesen')}
  else if(which==='A'){if(A.drop(p.x,p.y))say(B?'Beeren gestreut. Das ist ein Eingriff, die Kontrollwelt bekommt keine.':'Beeren gestreut.')}
  else say('Die Kontrollwelt bleibt unberührt. Beeren streuen geht nur im Versuch.');
  ui();brain()}
function pointer(cv,view,which){let d=null;
  cv.addEventListener('pointerdown',ev=>{d={x:ev.clientX,y:ev.clientY,moved:false};try{cv.setPointerCapture(ev.pointerId)}catch(e){}});
  cv.addEventListener('pointermove',ev=>{if(!d)return;const dx=ev.clientX-d.x,dy=ev.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<8)return;d.moved=true;viewA.pan(dx,dy);viewB.pan(dx,dy);d.x=ev.clientX;d.y=ev.clientY});
  cv.addEventListener('pointerup',ev=>{if(d&&!d.moved)tap(view,which,ev);d=null});cv.addEventListener('pointercancel',()=>{d=null})}
pointer($('worldA'),viewA,'A');pointer($('worldB'),viewB,'B');
function setZoom(z){zoom=clamp(z,1,4);viewA.setZoom(zoom);viewB.setZoom(zoom);for(const id of['worldA','worldB'])$(id).style.touchAction=zoom>1?'none':'manipulation';
  say(zoom>1?'Zoom '+zoom+'×. Die Kamera folgt dem beobachteten Wesen, mit dem Finger verschiebst du den Ausschnitt.':'Ganze Welt.')}
$('bZoomIn').addEventListener('click',()=>setZoom(zoom*2));$('bZoomOut').addEventListener('click',()=>setZoom(zoom/2));
$('bPlay').addEventListener('click',()=>{playing=!playing;$('bPlay').textContent=playing?'Pause':'Weiter';if(!playing)save()});
document.querySelectorAll('.seg button[data-sp]').forEach(b=>b.addEventListener('click',()=>{speed=+b.dataset.sp;document.querySelectorAll('.seg button[data-sp]').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
$('bFork').addEventListener('click',()=>{if(B){setB(null);say('Kontrollwelt beendet.')}else{setB(A.fork());say('Kontrollwelt abgezweigt. Beide Welten sind jetzt identisch. Ändere eine Bedingung im Versuch und vergleiche.')}ui()});
$('bFreeze').addEventListener('click',()=>{const st=A.stats();proben.unshift({name:'Start '+A.S.cfg.seed+' · Tag '+st.day+' · '+st.n+' Wesen',data:A.serialize()});if(proben.length>6)proben.length=6;
  let kept=true;try{localStorage.setItem(PKEY,JSON.stringify(proben))}catch(e){kept=false}
  say(kept?'Probe eingefroren.':'Probe eingefroren. Der Browserspeicher ist voll, sie bleibt nur bis zum Schließen der Seite erhalten.');listProben()});
$('proben').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.load!==undefined){const p=proben[+b.dataset.load];try{const w=U.createWorld(null,p.data);setB(null);sel=null;setA(w);say('Probe geladen: '+p.name+'. Von hier läuft die Welt exakt wie beim ersten Mal, solange du nichts änderst.')}catch(e){say('Diese Probe ließ sich nicht laden: '+e.message+'.')}ui()}
  else if(b.dataset.del!==undefined){proben.splice(+b.dataset.del,1);try{localStorage.setItem(PKEY,JSON.stringify(proben))}catch(e){}listProben()}});
$('auto').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const p=auto[+b.dataset.auto];setB(null);sel=null;setA(U.createWorld(null,p.data));say('Zurückgespult auf '+p.name+'. Ohne Eingriff läuft von hier alles wieder genauso ab.');ui()});
$('akten').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;sel={w:'A',id:+b.dataset.show};showTab('wesen');ui();brain()});
$('bAkte').addEventListener('click',()=>{const c=cur();if(!c)return;if(sel.w!=='A'){say('Akten gibt es nur für Wesen der Versuchswelt.');return}say(A.mark(c.id)?'Akte für '+c.name+' angelegt. Alle Nachfahren werden ab jetzt mitgezählt.':c.name+' hat schon eine Akte.');ui()});
$('bTest').addEventListener('click',()=>{const c=cur();if(!c)return;const w=wOf(),s=w.ability(c.g),z=w.stats();say(c.name+' in der Testkammer, jeweils von 10 Punkten: Futtersuche '+s.futter.toFixed(1)+' (Welt '+z.koennen.toFixed(1)+'), Flucht vor einem Prüf-Jäger '+s.flucht.toFixed(1)+' (Welt '+z.flucht.toFixed(1)+'), Beeren hinter einem Hindernis '+s.hindernis.toFixed(1)+' (Welt '+z.hindernis.toFixed(1)+'). Getestet wird mit den geerbten Verbindungen, ohne das im Leben Gelernte.')});
$('bNeu').addEventListener('click',()=>{$('neu').hidden=!$('neu').hidden});$('bNeuX').addEventListener('click',()=>{$('neu').hidden=true});
$('neu').addEventListener('submit',ev=>{ev.preventDefault();const s=clamp(parseInt($('seed').value,10)||1,1,999999);$('neu').hidden=true;fresh(s,$('inst').checked,$('inseln').checked)});
const rule=(id,key,label)=>$(id).addEventListener('change',()=>{const v=+$(id).value;A.setCfg(key,v,label+' '+v+'×');outs();ui()});
rule('rRegrow','regrow','Beeren wachsen');rule('rMut','mut','Mutationen');rule('rCost','cost','Energieverbrauch');
['rRegrow','rMut','rCost'].forEach(id=>$(id).addEventListener('input',outs));
for(const[id,key,label]of CHECKS)$(id).addEventListener('change',()=>{A.setCfg(key,$(id).checked,label+($(id).checked?' eingeschaltet':' abgeschaltet'));ui()});
$('kata').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const c=sel&&sel.w==='A'?cur():null;
  if(c&&(b.dataset.k==='feuer'||b.dataset.k==='meteor'))A.katastrophe(b.dataset.k,c.x,c.y);else A.katastrophe(b.dataset.k);
  say(b.dataset.k==='bruecke'?(A.S.cfg.inseln?'Das Meer sinkt im Versuch für einige Tage, die Inseln sind verbunden.':'Diese Welt hat keine getrennten Inseln.'):'Ereignis im Versuch ausgelöst'+(B?', die Kontrollwelt bleibt verschont.':'.')+' Feuer und Meteor treffen den Ort des beobachteten Wesens, sonst einen zufälligen.');ui()});
$('metric').addEventListener('change',chart);
$('bCsv').addEventListener('click',async()=>{const t=A.csv();try{await navigator.clipboard.writeText(t);say('Messdaten kopiert ('+A.S.data.length+' Zeilen). In eine Tabelle einfügen, Trennzeichen ist das Semikolon.')}
  catch(e){const o=$('csvOut');o.hidden=false;o.value=t;o.focus();o.select();say('Kopieren wurde blockiert. Die Daten stehen im Feld unter dem Knopf, dort markieren und kopieren.')}});

$('vTitel').addEventListener('input',()=>A.setMeta('titel',$('vTitel').value));$('vVermutung').addEventListener('input',()=>A.setMeta('vermutung',$('vVermutung').value));

/* ---------- Reiter, Ansicht, Ebenen ---------- */
function showTab(t){document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===t));document.querySelectorAll('.tab').forEach(s=>{s.hidden=s.dataset.tab!==t})}
$('tabs').addEventListener('click',ev=>{const b=ev.target.closest('button');if(b)showTab(b.dataset.tab)});
function setMode(m){viewA.setMode(m);viewB.setMode(m);for(const id of['worldA','worldB'])$(id).classList.toggle('pixel',m==='pixel');document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m));try{localStorage.setItem('ursuppe-ansicht',m)}catch(e){}}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
const setLayers=()=>{const l={trail:$('lTrail').checked,sight:$('lSight').checked};viewA.setLayers(l);viewB.setLayers(l)};
$('lTrail').addEventListener('change',setLayers);$('lSight').addEventListener('change',setLayers);

/* ---------- Versuchsreihe ---------- */
const SKEYS=[['Wesen',s=>s.n],['Pflanzen',s=>s.pflanzen],['Gift der Pflanzen',s=>s.gift],['Ø Entgiftung',s=>s.avg.entg],['Ø Wärmevorliebe',s=>s.avg.warm],['Arten',s=>s.arten],['Jäger',s=>s.carn],['Futtersuche',s=>s.koennen],['Flucht',s=>s.flucht],['Ø Größe',s=>s.avg.size],['Ø Tempo',s=>s.avg.speed],['Ø Lebensdauer',s=>s.avg.life],['Ø Lernfähigkeit',s=>s.avg.lern],['Ø Fleischanteil',s=>s.avg.diet],['Ø Gehirnzellen',s=>s.avg.h]];
function serTable(res){
  if(!res.length){$('serTab').innerHTML='';return}
  const f=v=>Math.abs(v)>=10?v.toFixed(0):v.toFixed(2),mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  $('serTab').innerHTML='<tr><th></th><th>Versuch</th><th>Kontrolle</th><th>Urteil</th></tr>'+SKEYS.map(([l,g])=>{const v=res.map(r=>g(r.v)),k=res.map(r=>g(r.k)),mv=mean(v),mk=mean(k);
    const getrennt=Math.min(...v)>Math.max(...k)||Math.max(...v)<Math.min(...k),rel=Math.abs(mv-mk)/Math.max(Math.abs(mk),Math.abs(mv),1e-6);
    const u=res.length<2?'':getrennt?'deutlich':rel>.15?'Tendenz':'kein Unterschied';
    return`<tr><td>${l}</td><td class="a">${f(mv)}<br><span class="sub">${f(Math.min(...v))} bis ${f(Math.max(...v))}</span></td><td>${f(mk)}<br><span class="sub">${f(Math.min(...k))} bis ${f(Math.max(...k))}</span></td><td>${u}</td></tr>`}).join('')}
function serEnd(text){if(serie&&serie.worker)serie.worker.terminate();serie=null;$('bSeries').textContent='Versuchsreihe starten';$('serMsg').textContent=text}
function serStart(){
  if(serie){serEnd('Versuchsreihe abgebrochen.');return}
  const cfg=A.S.cfg,sets=[];for(const k of['regrow','mut','cost','hunt','sex','learn','seasons','weather','kata','lebensraum','klima','wasser','pflanzen'])if(cfg[k]!==U.DEFAULTS[k])sets.push([k,cfg[k]]);
  if(!sets.length){$('serMsg').textContent='Die Versuchsbedingungen sind gerade die Standardbedingungen. Ändere zuerst etwas, zum Beispiel das Beerenwachstum.';return}
  const reps=+$('sReps').value,tage=+$('sTage').value,ab=20,seeds=[];for(let i=0;i<reps;i++)seeds.push(5000+Math.floor(Math.random()*90000));
  const res=[];serie={worker:null,stop:false};$('bSeries').textContent='Abbrechen';serTable(res);
  const head='Geprüft wird: '+sets.map(s=>s[0]+' = '+s[1]).join(', ')+', ab Tag '+ab+'. ';
  const onMsg=m=>{if(!serie)return;if(m.type==='p')$('serMsg').textContent=head+'Welt '+(res.length+1)+' von '+reps+', Tag '+m.day+' von '+tage+'.';
    else if(m.type==='r'){res.push(m);serTable(res)}
    else if(m.type==='done')serEnd(head+'Fertig nach '+reps+' Welten über je '+tage+' Tage. „Deutlich" heißt: Die Werte von Versuch und Kontrolle überschneiden sich in keiner Welt.')};
  $('serMsg').textContent=head+'Startet.';
  const local=()=>{/* Ohne Hintergrund-Rechner (z. B. bei direkt geöffneter Datei): stückweise im Vordergrund rechnen */
    let i=0,v=null,k=null,forked=false;const tick=()=>{if(!serie)return;
      if(!v){if(i>=seeds.length){onMsg({type:'done'});return}v=U.createWorld({seed:seeds[i]});forked=false}
      const t0=performance.now();
      while(performance.now()-t0<14){if(!forked){if(v.stats().day<ab){for(let q=0;q<60;q++)v.step(1/30);continue}k=v.fork();for(const[key,val]of sets)v.setCfg(key,val);forked=true}
        if(v.stats().day>=tage){onMsg({type:'r',seed:seeds[i],v:v.stats(),k:k.stats()});v=null;i++;break}
        for(let q=0;q<30;q++){v.step(1/30);k.step(1/30)}}
      if(v)onMsg({type:'p',day:v.stats().day});setTimeout(tick,0)};tick()};
  try{const w=new Worker('src/worker.js');serie.worker=w;w.onmessage=e=>onMsg(e.data);w.onerror=()=>{if(serie&&serie.worker===w){w.terminate();serie.worker=null;local()}};w.postMessage({seeds,ab,tage,sets})}catch(e){local()}
}
$('bSeries').addEventListener('click',serStart);

/* ---------- Speichern und Schleife ---------- */
function save(){try{localStorage.setItem(KEY,JSON.stringify({A:A.serialize(),B:B?B.serialize():null}))}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function boot(d){
  try{proben=JSON.parse(localStorage.getItem(PKEY)||'[]')||[]}catch(e){proben=[]}
  let ansicht='labor';try{ansicht=localStorage.getItem('ursuppe-ansicht')||'labor'}catch(e){}setMode(ansicht);setLayers();
  let ok=false;try{const s=d&&d.A?d:JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.A){setA(U.createWorld(null,s.A));setB(s.B?U.createWorld(null,s.B):null);ok=true}}catch(e){ok=false}
  if(!ok){setB(null);setA(U.createWorld({seed:1+Math.floor(Math.random()*9999),instinct:true}))}
  playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;$('bPlay').textContent=playing?'Pause':'Weiter';listProben();listAuto();ui();
  let lastUi=0,lastBrain=0,lastSave=performance.now();
  const adv=dt=>{A.step(dt);if(B)B.step(dt)};
  (function frame(now){
    if(playing){if(speed===1)adv(1/60);else if(speed>0){for(let i=0;i<speed/2;i++)adv(1/30)}else{const t0=performance.now();let n=0;while(performance.now()-t0<11&&n<600){adv(1/30);n++}}}
    const s=cur();viewA.draw(now,sel&&sel.w==='A'?s:null,speed===1);if(B)viewB.draw(now,sel&&sel.w==='B'?s:null,speed===1);
    if(now-lastBrain>90){brain();lastBrain=now}
    if(now-lastUi>300){ui();lastUi=now}
    if(now-lastSave>20000){save();lastSave=now}
    requestAnimationFrame(frame);
  })(performance.now());
}
/* Für die Browser-Konsole: UrsuppeLab.A ist die Versuchswelt, UrsuppeLab.B die Kontrolle */
window.UrsuppeLab={get A(){return A},get B(){return B},get sel(){return cur()}};
window.claude?.hot?.snapshot?.(()=>({A:A.serialize(),B:B?B.serialize():null}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
})();
