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
console.log(ok?'\nAlles in Ordnung.':'\nEs gibt Fehler.');process.exit(ok?0:1);
