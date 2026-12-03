/* Ursuppe – Labor-Oberfläche: Versuchswelt, Kontrollwelt, Proben, Messdaten. */
(()=>{
const $=id=>document.getElementById(id),U=Ursuppe,NI=U.NI,NO=U.NO;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const viewA=UrsuppeView.createView($('worldA')),viewB=UrsuppeView.createView($('worldB'));
let A=null,B=null,sel=null,playing=true,speed=1,proben=[];
const KEY='ursuppe-labor-v2',PKEY='ursuppe-proben-v2';
const say=t=>{$('msg').textContent=t};

/* ---------- Welten ---------- */
function setA(w){A=w;viewA.setWorld(A);const c=A.S.cfg;
  $('rRegrow').value=c.regrow;$('rMut').value=c.mut;$('rCost').value=c.cost;$('rHunt').checked=c.hunt;outs();
  $('capA').textContent='VERSUCH · STARTNUMMER '+c.seed+(c.instinct?'':' · REINER ZUFALL')}
function setB(w){B=w;$('figB').hidden=!B;$('bFork').textContent=B?'KONTROLLWELT BEENDEN':'KONTROLLWELT ABZWEIGEN';$('bFork').classList.toggle('on',!!B);if(B)viewB.setWorld(B);if(!B&&sel&&sel.w==='B')sel=null}
const outs=()=>{$('oRegrow').textContent=(+$('rRegrow').value)+'×';$('oMut').textContent=(+$('rMut').value)+'×';$('oCost').textContent=(+$('rCost').value)+'×'};
function fresh(seed,instinct){setB(null);sel=null;setA(U.createWorld({seed,instinct}));save();ui();say('Neue Welt mit Startnummer '+seed+' gestartet.')}
const cur=()=>{if(!sel)return null;const w=sel.w==='B'?B:A;if(!w)return null;return w.S.cr.find(c=>c.id===sel.id)||null};

/* ---------- Gehirn ---------- */
const bx=$('brain').getContext('2d');
const IN=['Beere voraus','Beere seitlich','Beere nah','Fleisch voraus','Fleisch seitlich','Fleisch nah','Wesen voraus','Wesen seitlich','Wesen nah','größer als ich','frisst Fleisch','Energie','Hindernis','','Gedächtnis'];
const OUT=['Drehen','Laufen','Beißen','Merken'];
function brain(){
  bx.fillStyle='#151c18';bx.fillRect(0,0,336,250);const c=cur();if(!c)return;const g=c.g,h=g.h;
  const iy=i=>12+(i<13?i:i-1)*17,hy=j=>125+(j-(h-1)/2)*Math.min(19,220/h),oy=k=>50+k*50,X0=100,X1=188,X2=256;bx.lineCap='round';
  const wire=(w,s,x1,y1,x2,y2)=>{if(Math.abs(w)<.35)return;const a=clamp(Math.abs(s),.06,1);bx.strokeStyle=s>=0?`rgba(255,207,74,${a})`:`rgba(111,179,255,${a})`;bx.lineWidth=Math.min(2.5,Math.abs(w));bx.beginPath();bx.moveTo(x1,y1);bx.lineTo(x2,y2);bx.stroke()};
  for(let j=0;j<h;j++){for(let i=0;i<NI;i++)if(i!==13)wire(g.w1[j*NI+i],g.w1[j*NI+i]*c.in[i],X0,iy(i),X1,hy(j));for(let k=0;k<NO;k++)wire(g.w2[j*NO+k],g.w2[j*NO+k]*c.hid[j],X1,hy(j),X2,oy(k))}
  const node=(x,y,v,r)=>{const a=clamp(Math.abs(v),0,1);bx.fillStyle=v>=0?`rgba(255,207,74,${.15+a*.85})`:`rgba(111,179,255,${.15+a*.85})`;bx.fillRect(x-r,y-r,r*2,r*2);bx.strokeStyle='#3d5044';bx.lineWidth=1;bx.strokeRect(x-r+.5,y-r+.5,r*2-1,r*2-1)};
  bx.font='11px Outfit, system-ui, sans-serif';bx.textBaseline='middle';
  for(let i=0;i<NI;i++){if(i===13)continue;node(X0,iy(i),c.in[i],4);bx.fillStyle='#aab8a4';bx.textAlign='right';bx.fillText(IN[i],X0-9,iy(i))}
  for(let j=0;j<h;j++)node(X1,hy(j),c.hid[j],5);
  for(let k=0;k<NO;k++){node(X2,oy(k),c.out[k],6);bx.fillStyle='#f4f0d8';bx.textAlign='left';bx.fillText(OUT[k],X2+11,oy(k))}
}

/* ---------- Tafeln ---------- */
const pct=(v,a,b)=>clamp((v-a)/(b-a)*100,3,100).toFixed(0);
function ui(){
  const S=A.S,st=A.stats(),sb=B?B.stats():null;
  $('cTag').textContent=st.day;$('cN').textContent=st.n;$('cCarn').textContent=st.carn;$('cGen').textContent=st.maxGen;$('cSeed').textContent=S.cfg.seed;
  const c=cur();if(sel&&!c)sel=null;$('brain').hidden=!c;
  if(c){const g=c.g,me=A.maxE(g),tage=v=>Math.round(v/U.LR/U.DAY*10)/10;
    $('card').innerHTML=`<div class="who"><b>${c.name}</b><span class="sub">${sel.w==='B'?'Kontrolle':'Versuch'} · Sippe ${c.clan} · Generation ${c.gen}</span></div>
      <div class="sub">${g.diet>=.5?'Jäger':g.diet>.2?'Allesfresser':'Pflanzenfresser'}, ${tage(c.age)} von höchstens ${tage(c.life)} Tagen alt${c.pname?', Kind von '+c.pname:''}. ${c.kids} Junge${c.kills?', '+c.kills+' Beute':''}.</div>
      <div class="act">${c.act||'unterwegs'}</div>
      <div class="genes">
        <span>Energie</span><div class="meter"><i class="e" style="width:${pct(c.e,0,me)}%"></i></div><span class="num">${Math.round(c.e)}</span>
        <span>Größe</span><div class="meter"><i style="width:${pct(g.size,.6,1.6)}%"></i></div><span class="num">${g.size.toFixed(2)}</span>
        <span>Tempo</span><div class="meter"><i style="width:${pct(g.speed,.5,1.7)}%"></i></div><span class="num">${g.speed.toFixed(2)}</span>
        <span>Sicht</span><div class="meter"><i style="width:${pct(g.sight,.3,1.6)}%"></i></div><span class="num">${g.sight.toFixed(2)}</span>
        <span>Lebensdauer</span><div class="meter"><i style="width:${pct(g.life,.5,3)}%"></i></div><span class="num">${g.life.toFixed(2)}</span>
        <span>Fleischanteil</span><div class="meter"><i class="d" style="width:${pct(g.diet,0,1)}%"></i></div><span class="num">${Math.round(g.diet*100)} %</span>
        <span>Gehirn</span><div class="meter"><i style="width:${pct(g.h,2,12)}%"></i></div><span class="num">${g.h} Zellen</span>
      </div>`}
  else $('card').innerHTML='<p class="hint">Tippe ein Wesen in einer Welt an. Es wird gelb markiert, und du siehst hier seine Gene und sein Gehirn.</p>';
  const rows=[['Wesen',s=>s.n],['Jäger',s=>s.carn],['Höchste Generation',s=>s.maxGen],['Ø Größe',s=>s.avg.size.toFixed(2)],['Ø Tempo',s=>s.avg.speed.toFixed(2)],['Ø Sicht',s=>s.avg.sight.toFixed(2)],['Ø Lebensdauer',s=>s.avg.life.toFixed(2)],['Ø Fleischanteil',s=>Math.round(s.avg.diet*100)+' %'],['Ø Gehirnzellen',s=>s.avg.h.toFixed(1)]];
  $('cmp').innerHTML=`<tr><th></th><th>VERSUCH</th>${sb?'<th>KONTROLLE</th>':''}</tr>`+rows.map(([l,f])=>`<tr><td>${l}</td><td class="a">${f(st)}</td>${sb?'<td>'+f(sb)+'</td>':''}</tr>`).join('');
  const nv=S.novelty;$('nov').style.width=clamp(nv/.5*100,2,100)+'%';$('novT').textContent=S.snaps.length<3?'misst noch':nv>.22?'viel':nv>.08?'etwas':'kaum';
  const cl=Object.entries(S.clans).filter(e=>e[1].n>0).sort((x,y)=>y[1].n-x[1].n).slice(0,5);
  $('clans').innerHTML=cl.map(([k,v])=>`<span><i style="background:hsl(${Math.round(v.hue)} 62% 60%)"></i>${k} · ${v.n}</span>`).join('');
  $('log').innerHTML=S.log.slice(0,16).map(l=>`<li><b>TAG ${l.d}</b>${l.text}</li>`).join('');
  chart();
}
function chart(){
  const c=$('chart').getContext('2d'),da=A.S.data.slice(-240),db=B?B.S.data.slice(-240):null;c.fillStyle='#151c18';c.fillRect(0,0,336,90);
  $('chartLegend').innerHTML='<span><i style="background:#ffcf4a"></i>Versuch</span><span><i style="background:#ff7a6b"></i>Jäger im Versuch</span>'+(B?'<span><i style="background:#f4f0d8"></i>Kontrolle</span>':'');
  if(da.length<2)return;let mx=40;for(const r of da)if(r[2]>mx)mx=r[2];if(db)for(const r of db)if(r[2]>mx)mx=r[2];
  const t0=da[0][0],t1=Math.max(da[da.length-1][0],t0+1),line=(d,k,col)=>{c.strokeStyle=col;c.lineWidth=2;c.beginPath();let first=true;for(const r of d){if(r[0]<t0)continue;const x=(r[0]-t0)/(t1-t0)*330+3,y=85-r[k]/mx*78;first?c.moveTo(x,y):c.lineTo(x,y);first=false}c.stroke()};
  if(db)line(db,2,'#f4f0d8');line(da,3,'#ff7a6b');line(da,2,'#ffcf4a');
  c.fillStyle='#aab8a4';c.font='10px Outfit, system-ui, sans-serif';c.fillText('max '+mx,4,11)}
function listProben(){
  $('proben').innerHTML=proben.length?proben.map((p,i)=>`<li><span>${p.name}</span><span class="bar"><button class="btn small" type="button" data-load="${i}">LADEN</button><button class="btn small" type="button" data-del="${i}">LÖSCHEN</button></span></li>`).join('')
    :'<li><span class="hint">Noch keine Probe. „Probe einfrieren" hält den jetzigen Stand fest, damit du später von dort neu starten kannst.</span></li>'}

/* ---------- Bedienung ---------- */
function tap(view,which){return ev=>{const p=view.pick(ev);
  if(p.creature)sel={w:which,id:p.creature.id};
  else if(which==='A'){if(A.drop(p.x,p.y))say(B?'Beeren gestreut. Das ist ein Eingriff, die Kontrollwelt bekommt keine.':'Beeren gestreut.')}
  else say('Die Kontrollwelt bleibt unberührt. Beeren streuen geht nur im Versuch.');
  ui();brain()}}
$('worldA').addEventListener('pointerdown',tap(viewA,'A'));$('worldB').addEventListener('pointerdown',tap(viewB,'B'));
$('bPlay').addEventListener('click',()=>{playing=!playing;$('bPlay').textContent=playing?'PAUSE':'WEITER';if(!playing)save()});
document.querySelectorAll('.seg button').forEach(b=>b.addEventListener('click',()=>{speed=+b.dataset.sp;document.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
$('bFork').addEventListener('click',()=>{if(B){setB(null);say('Kontrollwelt beendet.')}else{setB(A.fork());say('Kontrollwelt abgezweigt. Beide Welten sind jetzt identisch. Ändere eine Bedingung im Versuch und vergleiche.')}ui()});
$('bFreeze').addEventListener('click',()=>{const st=A.stats();proben.unshift({name:'Start '+A.S.cfg.seed+' · Tag '+st.day+' · '+st.n+' Wesen',data:A.serialize()});if(proben.length>6)proben.length=6;
  let kept=true;try{localStorage.setItem(PKEY,JSON.stringify(proben))}catch(e){kept=false}
  say(kept?'Probe eingefroren.':'Probe eingefroren. Der Browserspeicher ist voll, sie bleibt nur bis zum Schließen der Seite erhalten.');listProben()});
$('proben').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.load!==undefined){const p=proben[+b.dataset.load];setB(null);sel=null;setA(U.createWorld(null,p.data));say('Probe geladen: '+p.name+'. Von hier läuft die Welt exakt wie beim ersten Mal, solange du nichts änderst.');ui()}
  else if(b.dataset.del!==undefined){proben.splice(+b.dataset.del,1);try{localStorage.setItem(PKEY,JSON.stringify(proben))}catch(e){}listProben()}});
$('bNeu').addEventListener('click',()=>{$('neu').hidden=!$('neu').hidden});$('bNeuX').addEventListener('click',()=>{$('neu').hidden=true});
$('neu').addEventListener('submit',ev=>{ev.preventDefault();const s=clamp(parseInt($('seed').value,10)||1,1,999999);$('neu').hidden=true;fresh(s,$('inst').checked)});
const rule=(id,key,label)=>$(id).addEventListener('change',()=>{const v=+$(id).value;A.setCfg(key,v,label+' '+v+'×');outs();ui()});
rule('rRegrow','regrow','Beeren wachsen');rule('rMut','mut','Mutationen');rule('rCost','cost','Energieverbrauch');
['rRegrow','rMut','rCost'].forEach(id=>$(id).addEventListener('input',outs));
$('rHunt').addEventListener('change',()=>{A.setCfg('hunt',$('rHunt').checked,$('rHunt').checked?'Angriffe wieder möglich':'Angriffe abgeschaltet');ui()});
$('bCsv').addEventListener('click',async()=>{const t=A.csv();try{await navigator.clipboard.writeText(t);say('Messdaten kopiert ('+A.S.data.length+' Zeilen). In eine Tabelle einfügen, Trennzeichen ist das Semikolon.')}
  catch(e){const o=$('csvOut');o.hidden=false;o.value=t;o.focus();o.select();say('Kopieren wurde blockiert. Die Daten stehen im Feld unter dem Knopf, dort markieren und kopieren.')}});

/* ---------- Speichern und Schleife ---------- */
function save(){try{localStorage.setItem(KEY,JSON.stringify({A:A.serialize(),B:B?B.serialize():null}))}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function boot(d){
  try{proben=JSON.parse(localStorage.getItem(PKEY)||'[]')||[]}catch(e){proben=[]}
  let ok=false;try{const s=d&&d.A?d:JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.A){setA(U.createWorld(null,s.A));setB(s.B?U.createWorld(null,s.B):null);ok=true}}catch(e){ok=false}
  if(!ok){setB(null);setA(U.createWorld({seed:1+Math.floor(Math.random()*9999),instinct:true}))}
  playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;$('bPlay').textContent=playing?'PAUSE':'WEITER';listProben();ui();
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
window.claude?.hot?.snapshot?.(()=>({A:A.serialize(),B:B?B.serialize():null}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
})();
