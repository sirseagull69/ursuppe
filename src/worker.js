/* Ursuppe – Versuchsreihe im Hintergrund: mehrere Startnummern, jeweils Versuch gegen Kontrolle, ohne Bild. */
importScripts('sim.js');
onmessage=e=>{
  const{seeds,ab,tage,sets}=e.data;
  for(const seed of seeds){
    const v=Ursuppe.createWorld({seed});while(v.stats().day<ab)v.step(1/30);
    const k=v.fork();for(const[key,val]of sets)v.setCfg(key,val);
    while(v.stats().day<tage){for(let i=0;i<900;i++){v.step(1/30);k.step(1/30)}postMessage({type:'p',seed,day:v.stats().day})}
    postMessage({type:'r',seed,v:v.stats(),k:k.stats()});
  }
  postMessage({type:'done'});
};
