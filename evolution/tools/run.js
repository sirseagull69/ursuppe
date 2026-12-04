/* Versuch ohne Bild: lässt Welten mit voller Geschwindigkeit laufen und vergleicht Versuch gegen Kontrolle.
   Jede Wiederholung nimmt eine andere Startnummer. Bis --ab laufen beide Welten identisch, dann wird im Versuch die Bedingung geändert.

   Beispiel:  node tools/run.js --tage 150 --ab 30 --wiederholungen 5 --set regrow=0.5
   Bedingungen (Zahl): regrow (Beeren wachsen), mut (Mutationen), cost (Energieverbrauch)
   Bedingungen (true/false): hunt (Angriffe), sex (zwei Eltern), learn (Lernen), seasons (Jahreszeiten), weather (Wetter), kata (Katastrophen),
   lebensraum (Lebensräume), klima (Temperatur), wasser (Durst), pflanzen (Pflanzen-Evolution)
   Die Messreihen landen als CSV in out/. */
const fs=require('fs'),path=require('path'),U=require('../src/sim.js');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const tage=+arg('tage',100),ab=+arg('ab',20),reps=+arg('wiederholungen',3),start=+arg('start',1);
const sets=[];process.argv.forEach((a,i)=>{if(a==='--set'){const[k,v]=process.argv[i+1].split('=');sets.push([k,v==='true'?true:v==='false'?false:+v])}});
if(!sets.length){console.log('Keine Bedingung geändert. Gib z. B. --set regrow=0.5 an. Aufruf siehe Kopf dieser Datei.');process.exit(1)}
const out=path.join(__dirname,'..','out');fs.mkdirSync(out,{recursive:true});
const run=(w,bisTag)=>{while(w.stats().day<bisTag)w.step(1/30)};
const keys=[['Wesen',s=>s.n],['Pflanzen',s=>s.pflanzen],['Pflanzengift',s=>s.gift],['Entgiftung',s=>s.avg.entg],['Wärmevorliebe',s=>s.avg.warm],['Arten',s=>s.arten],['Jäger',s=>s.carn],['Futtersuche',s=>s.koennen],['Flucht',s=>s.flucht],['Hindernis',s=>s.hindernis],['Lernfähigkeit',s=>s.avg.lern],['Größe',s=>s.avg.size],['Tempo',s=>s.avg.speed],['Sicht',s=>s.avg.sight],['Lebensdauer',s=>s.avg.life],['Fleischanteil',s=>s.avg.diet],['Gehirnzellen',s=>s.avg.h]];
const sumV=keys.map(()=>[]),sumK=keys.map(()=>[]);
console.log(`Versuch: ${sets.map(s=>s.join('=')).join(', ')} ab Tag ${ab}, Messung an Tag ${tage}, ${reps} Wiederholungen\n`);
for(let r=0;r<reps;r++){
  const seed=start+r,v=U.createWorld({seed});run(v,ab);const k=v.fork();
  for(const[key,val]of sets)v.setCfg(key,val,key+' = '+val);
  run(v,tage);run(k,tage);
  fs.writeFileSync(path.join(out,`versuch-${seed}.csv`),v.csv());fs.writeFileSync(path.join(out,`kontrolle-${seed}.csv`),k.csv());
  const sv=v.stats(),sk=k.stats();keys.forEach(([,f],i)=>{sumV[i].push(f(sv));sumK[i].push(f(sk))});
  console.log(`Startnummer ${seed}: Versuch ${sv.n} Wesen (${sv.carn} Jäger), Kontrolle ${sk.n} Wesen (${sk.carn} Jäger)`);
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,span=a=>Math.min(...a).toFixed(2)+' bis '+Math.max(...a).toFixed(2);
console.log('\nMittel über alle Wiederholungen (in Klammern: kleinster bis größter Wert)');
keys.forEach(([name],i)=>console.log(`  ${name.padEnd(14)} Versuch ${mean(sumV[i]).toFixed(2).padStart(7)} (${span(sumV[i])})   Kontrolle ${mean(sumK[i]).toFixed(2).padStart(7)} (${span(sumK[i])})`));
console.log('\nÜberlappen sich die Klammern stark, ist der Unterschied vermutlich Zufall. Mehr Wiederholungen machen es sicherer.');
