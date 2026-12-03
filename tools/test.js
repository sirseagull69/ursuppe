/* Prüft die zwei Dinge, auf denen das Labor steht:
   1. Wiederholbarkeit: gleiche Startnummer => exakt gleicher Verlauf.
   2. Abzweigen: eine eingefrorene Kopie läuft exakt so weiter wie das Original.
   Aufruf: node tools/test.js */
const U=require('../src/sim.js');
const run=(w,n)=>{for(let i=0;i<n;i++)w.step(1/30)};
let ok=true;const check=(name,pass,info)=>{console.log((pass?'OK   ':'FEHLER ')+name+(info?'  '+info:''));if(!pass)ok=false};

const a=U.createWorld({seed:7}),b=U.createWorld({seed:7}),c=U.createWorld({seed:8});
run(a,9000);run(b,9000);run(c,9000);
check('gleiche Startnummer, gleicher Verlauf',a.digest()===b.digest(),a.digest());
check('andere Startnummer, anderer Verlauf',a.digest()!==c.digest());

const f=a.fork();check('Abzweig ist identisch',f.digest()===a.digest());
run(a,9000);run(f,9000);
check('Abzweig läuft identisch weiter',f.digest()===a.digest(),a.digest());

const viaJson=U.createWorld(null,JSON.parse(JSON.stringify(a.serialize())));
run(a,3000);run(viaJson,3000);
check('Speichern und Laden ändert nichts',viaJson.digest()===a.digest());

const k=a.fork();a.setCfg('regrow',.5);run(a,6000);run(k,6000);
check('geänderte Bedingung führt zu anderem Verlauf',k.digest()!==a.digest(),'Versuch '+a.stats().n+' Wesen, Kontrolle '+k.stats().n);
const g=k.S.cr[0].g,t1=k.ability(g),before=k.digest(),t2=k.ability(g);
check('Testkammer ist wiederholbar und verändert die Welt nicht',JSON.stringify(t1)===JSON.stringify(t2)&&k.digest()===before,'Futter '+t1.futter+', Flucht '+t1.flucht.toFixed(1)+', Hindernis '+t1.hindernis.toFixed(1)+' (jeweils von 10)');
const ak=U.createWorld({seed:21});run(ak,1500);const first=ak.S.cr[0];ak.mark(first.id);run(ak,24000);const af=ak.akten()[0];
check('Akte zählt Nachfahren je Generation',af.gens.length>0||!af.lebt,af.gens.slice(0,4).map(g=>g.d+'. Gen: '+g.geb+' geboren').join(', ')||'keine Nachfahren');
const z=U.createWorld({seed:11});run(z,3000);const y=z.fork();z.katastrophe('feuer');run(z,3000);run(y,3000);
check('Katastrophe wirkt nur in der Welt, in der sie ausgelöst wird',z.digest()!==y.digest());
const lang=U.createWorld({seed:5});while(lang.stats().day<120)lang.step(1/30);const ls=lang.stats();
check('Welt bleibt über 120 Tage bewohnt',ls.n>=12&&ls.maxGen>20,ls.n+' Wesen, Generation '+ls.maxGen+', '+ls.arten+' Arten');
console.log(ok?'\nAlles in Ordnung.':'\nEs gibt Fehler.');process.exit(ok?0:1);
