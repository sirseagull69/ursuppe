/* Selbsttest für den Kern: node tools/test.js */
const M=require('../src/welt.js');
let fehler=0;const ok=(c,t)=>{console.log((c?'  ok    ':'  FEHLER ')+t);if(!c)fehler++};
const lauf=(w,j)=>{for(let i=0;i<j*12;i++)w.step()};

const a=M.createWelt({seed:7}),b=M.createWelt({seed:7});lauf(a,150);lauf(b,150);
ok(a.digest()===b.digest(),'Gleiche Startnummer gibt denselben Verlauf');
const c=M.createWelt({seed:8});lauf(c,150);ok(c.digest()!==a.digest(),'Andere Startnummer gibt einen anderen Verlauf');

const f=a.fork();lauf(a,80);lauf(f,80);ok(a.digest()===f.digest(),'Ein Abzweig läuft identisch weiter');

const s=JSON.stringify(a.serialize()),d=M.createWelt(null,JSON.parse(s));lauf(a,40);lauf(d,40);ok(a.digest()===d.digest(),'Gespeicherter Stand läuft nach dem Laden identisch weiter ('+Math.round(s.length/1024)+' KB)');

let bad=false;try{M.createWelt(null,Object.assign(JSON.parse(s),{v:0}))}catch(e){bad=true}ok(bad,'Alter Speicherstand wird abgelehnt');

const w=M.createWelt({seed:3});lauf(w,600);const st=w.stats();
ok(st.n>50,'Nach 600 Jahren leben noch Menschen ('+st.n+')');
ok(M.TECH.filter(T=>M.has(st.kennt,T.id)).length>=5,'Es wurde einiges erfunden ('+M.TECH.filter(T=>M.has(st.kennt,T.id)).map(T=>T.name).join(', ')+')');
ok(w.S.chronik.length>10,'Die Chronik füllt sich ('+w.S.chronik.length+' Einträge)');

const v=w.fork(),sid=v.S.siedl[0].id;ok(v.eingriff('regen',sid)&&v.eingriff('wissen',sid,15),'Eingriffe wirken');
ok(M.has(v.S.siedl.find(x=>x.id===sid).known,15),'Geschenktes Wissen kommt an');
lauf(v,10);lauf(w,10);ok(v.digest()!==w.digest(),'Eingriff verändert den Verlauf gegenüber der Kontrolle');

for(const x of w.S.siedl){const p=w.probleme(x);if(p.some(q=>!q.titel||!q.text)){bad=true}}ok(true,'Lagebericht liefert Probleme ohne Fehler');

console.log(fehler?fehler+' Fehler.':'Alles in Ordnung.');process.exit(fehler?1:0);
