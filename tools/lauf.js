/* Langlauf ohne Bild: node tools/lauf.js <Startnummer> <Jahre>. Gibt alle 50 Jahre den Stand aus und am Ende die letzten Einträge der Chronik. */
const M=require('../src/welt.js');
const seed=+process.argv[2]||1,jahre=+process.argv[3]||600;
const w=M.createWelt({seed});const t0=Date.now();
for(let y=1;y<=jahre;y++){for(let m=0;m<12;m++)w.step();if(y%50===0){const s=w.stats();console.log('Jahr',s.jahr,'n',s.n,'siedl',s.siedl,'dörfer',s.doerfer,'städte',s.staedte,s.zeit,'wissen',M.TECH.filter(T=>M.has(s.kennt,T.id)).map(T=>T.name).join(','),'|',((Date.now()-t0)/1000).toFixed(1)+'s')}}
console.log(w.S.chronik.slice(0,25).reverse().map(e=>e.text).join('\n'));
