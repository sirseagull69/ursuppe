/* Ursuppe – Simulationskern.
   Kein DOM, kein Math.random: jede Welt hat ihren eigenen Zufallsgenerator mit Startnummer.
   Gleiche Startnummer + gleiche Bedingungen = exakt derselbe Verlauf. Läuft im Browser und in Node. */
(function(root){
const W=384,H=240,NI=30,NO=7,CAP=330,DAY=60,YEAR=16,LR=.4,TAU=Math.PI*2;
/* Pflanzen: Belegungsraster in Feldern von PC Schritten, höchstens eine Pflanze je Feld, höchstens PCAP Pflanzen */
const PC=10,PW=Math.ceil(W/PC),PH=Math.ceil(H/PC),PCAP=760;
const DEFAULTS={seed:1,instinct:true,start:48,bushes:170,regrow:1,mut:1,cost:1,hunt:true,sex:true,learn:true,seasons:true,weather:true,kata:true,inseln:true,lebensraum:true,klima:true,wasser:true,pflanzen:true};
const RANGE={size:[.6,1.6],speed:[.5,1.7],sight:[.3,1.6],diet:[0,1],life:[.5,3],lern:[0,1],warm:[0,1],entg:[0,1]};
const N1=['Bru','Mi','Hil','Fen','Ka','Lo','Ru','Ta','Ni','Pip','Mo','Wim','Zu','Eli','Os','Ju','Fri','Gre','Ha','Ole'];
const N2=['no','ra','de','ni','li','bo','ka','mo','sel','da','tz','x','la','rik','ne','to'];
const COLS=['t','tag','wesen','jaeger','arten','geburten','geklont','verhungert','alter','gefressen','katastrophe','groesse','tempo','sicht','fleischanteil','gehirn','lebensdauer','lernen','koennen','flucht','hindernis','getragen','pflanzen','gift','entgiftung','waerme','verdurstet'];
/* Sinne (Eingänge) und Entscheidungen (Ausgänge) des Gehirns, in dieser Reihenfolge. Index 15 ist der feste Eingang 1. */
const IN=['Beere voraus','Beere seitlich','Beere nah','Fleisch voraus','Fleisch seitlich','Fleisch nah','Wesen voraus','Wesen seitlich','Wesen nah','größer als ich','frisst Fleisch','ähnlich wie ich','verwandt','Energie','Hindernis','','Gedächtnis','hoher Ruf','tiefer Ruf','Ruf seitlich','Jahreszeit','mein Alter','trage Beere',
  'Wasser voraus','Wasser seitlich','Wasser nah','Durst','zu warm / zu kalt','wärmer voraus','Beerenfarbe'];
const OUT=['Drehen','Laufen','Beißen','Merken','Paaren','Rufen','Tragen'];
const WETTER={normal:'ruhig',regen:'Regen',duerre:'Dürre',kaelte:'Kälte'};
/* Lebensräume und ihre Wirkung: Laufkosten, Tempo, Sichtweite, Durst, Fruchtbarkeit für Pflanzen */
const HAB=['Wiese','Wald','Sumpf','Wüste','Fels'];
const HF={move:[1,1.15,1.7,1.1,1.5],speed:[1,.9,.6,1,.75],sight:[1,.55,1,1.15,1.1],thirst:[1,.9,.5,1.8,1.1],fert:[1,1.1,.8,.25,.2]};
const DEFPG={warm:.5,moist:.5,grow:1,seed:.8,nut:1,gift:0,farbe:.5};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  return(hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v}
const fbm=(x,y)=>vn(x,y)*.6+vn(x*2.1,y*2.1)*.28+vn(x*4.3,y*4.3)*.12;
function makeRng(seed){let s=seed>>>0;const f=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
  f.get=()=>s;f.set=v=>{s=v|0};return f}
/* Genetischer Abstand: ab 1 gelten zwei Wesen als verschiedene Arten und können sich nicht paaren */
function dist(a,b){let dh=Math.abs(a.hue-b.hue);if(dh>180)dh=360-dh;return dh/50+Math.abs(a.size-b.size)*1.5+Math.abs(a.diet-b.diet)*1.5+Math.abs(a.life-b.life)*.5+Math.abs((a.warm??.5)-(b.warm??.5))*1.5}

function createWorld(cfg,saved){
  const big=!(cfg&&cfg.scenario),N=W*H,nb=big?N:1;
  /* hm: gerade gültige Landkarte, hm0: Karte ohne Meeresarme, ch: Tiefe der Meeresarme.
     temp0: Grundtemperatur, moist0: Feuchte, hab: Lebensraum, wd: Abstand zum Wasser, nwx/nwy: nächstes Wasserfeld */
  const hm=new Float32Array(N),hm0=new Float32Array(nb),ch=new Float32Array(nb),temp0=new Float32Array(nb),moist0=new Float32Array(nb),hab=new Uint8Array(nb),wd=new Float32Array(nb),nwx=new Int16Array(nb),nwy=new Int16Array(nb);
  const rng=makeRng(1);let S=null,grid=[],pgrid=[],GW=0,GH=0;const CELL=32;
  const rnd=(a,b)=>b===undefined?rng()*a:a+rng()*(b-a),gauss=()=>(rng()+rng()+rng()-1.5)*2,pick=a=>a[(rng()*a.length)|0];
  const day=()=>Math.floor(S.t/DAY)+1,maxE=g=>100*g.size*g.size,name=()=>pick(N1)+pick(N2);
  const season=()=>S.cfg.seasons?Math.sin(TAU*((S.t/DAY/YEAR)%1)):0;
  const idx=(x,y)=>clamp(x|0,0,W-1)+clamp(y|0,0,H-1)*W;
  const isLand=(x,y)=>x>3&&y>5&&x<W-3&&y<H-2&&hm[(x|0)+(y|0)*W]>.485;
  /* Temperatur an einem Ort: Grundwert, verschoben durch Jahreszeit und Wetter */
  const tempShift=()=>(S.cfg.seasons?.12*season():0)+(S.wx.k==='kaelte'?-.15:S.wx.k==='duerre'?.06:0);
  const tempAt=(x,y)=>big?clamp(temp0[idx(x,y)]+tempShift(),0,1):.5;
  function log(text){S.log.unshift({d:day(),text});if(S.log.length>80)S.log.length=80}

  function fillMap(){
    if(S.cfg.scenario){
      /* Testkammer: flache Arena in der Mitte der Welt, gleich groß wie früher */
      S.cfg.inseln=false;const wall=S.cfg.scenario.kind==='hindernis',cx=W/2,cy=H/2;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++)hm[x+y*W]=x>cx-108&&x<cx+108&&y>cy-64&&y<cy+68&&!(wall&&x>=cx-4&&x<=cx+2&&y>=cy-24&&y<=cy+24)?.6:.3;return .6}
    const[sx,sy]=S.map,ins=S.cfg.inseln;let land=0;
    for(let y=0;y<H;y++){const c1=W*.34+Math.sin(y*.05+sx)*10,c2=W*.67+Math.sin(y*.043+sy)*10;
      for(let x=0;x<W;x++){const ex=Math.abs(x/W-.5)*2,ey=Math.abs(y/H-.5)*2,h=fbm(x*.021+sx,y*.03+sy)-Math.pow(Math.max(ex,ey),5)*.25,i=x+y*W;
        hm0[i]=h;ch[i]=ins?Math.max(clamp(1-Math.abs(x-c1)/7,0,1),clamp(1-Math.abs(x-c2)/7,0,1))*.2:0;if(h-ch[i]>.505)land++}}
    /* Feuchte und Lebensräume immer aus der Karte mit geschlossenem Meer, damit sie beim Laden gleich bleiben */
    applySea(true);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=x+y*W,h=hm0[i];
      const t=clamp(.1+.78*(y/H)+(fbm(x*.017+sx+90,y*.017+sy+40)-.5)*.35-Math.max(0,h-.6)*1.4,0,1);
      const m=clamp((fbm(x*.028+sx+50,y*.028+sy+20)-.5)*1.4+.5+.3*Math.exp(-wd[i]/10)-.12,0,1);
      temp0[i]=t;moist0[i]=m;hab[i]=h>.72?4:(m>.7&&h<.62)?2:(t>.68&&m<.42)?3:m>.52?1:0}
    applySea();return land/(W*H)}
  function applySea(closed){const open=!closed&&S.bridge>0;for(let i=0;i<N;i++)hm[i]=hm0[i]-(open?0:ch[i]);computeWater()}
  /* Abstand zum nächsten Wasser für jedes Feld: zwei Durchgänge über die Karte, jedes Feld übernimmt das nächste Wasser seiner Nachbarn.
     Das Ergebnis hängt nur von der Karte ab, nicht von früheren Rechnungen. */
  function computeWater(){
    for(let i=0;i<N;i++){if(hm[i]<=.485){wd[i]=0;nwx[i]=i%W;nwy[i]=(i/W)|0}else{wd[i]=1e9;nwx[i]=-1;nwy[i]=-1}}
    const take=(i,j,x,y)=>{if(nwx[j]<0)return;const dx=x-nwx[j],dy=y-nwy[j],d=Math.sqrt(dx*dx+dy*dy);if(d<wd[i]){wd[i]=d;nwx[i]=nwx[j];nwy[i]=nwy[j]}};
    for(let y=0;y<H;y++){
      for(let x=0;x<W;x++){const i=x+y*W;if(x>0)take(i,i-1,x,y);if(y>0){take(i,i-W,x,y);if(x>0)take(i,i-W-1,x,y);if(x<W-1)take(i,i-W+1,x,y)}}
      for(let x=W-2;x>=0;x--){const i=x+y*W;take(i,i+1,x,y)}}
    for(let y=H-1;y>=0;y--){
      for(let x=W-1;x>=0;x--){const i=x+y*W;if(x<W-1)take(i,i+1,x,y);if(y<H-1){take(i,i+W,x,y);if(x<W-1)take(i,i+W+1,x,y);if(x>0)take(i,i+W-1,x,y)}}
      for(let x=1;x<W;x++){const i=x+y*W;take(i,i-1,x,y)}}}
  /* Steigt das Meer wieder, werden Wesen im Wasser ans nächste Ufer gespült oder ertrinken */
  function seaRise(){S.bridge=0;applySea();for(const c of S.cr){if(isLand(c.x,c.y))continue;let ok=false;for(let d=1;d<=14&&!ok;d++)for(const sg of[-1,1])if(isLand(c.x+sg*d,c.y)){c.x+=sg*d;ok=true;break}if(!ok)die(c,'katastrophe')}
    for(const b of S.bush)if(!b.tmp&&!isLand(b.x,b.y))b.hp=-1;
    if(S.dead){S.cr=S.cr.filter(c=>!c.dead);S.dead=0}}
  function spot(){for(let i=0;i<400;i++){const x=rnd(8,W-8),y=rnd(12,H-6);if(hm[(x|0)+(y|0)*W]>.53)return[x,y]}return[W/2,H/2]}
  function spotNear(cx,cy,r){for(let i=0;i<200;i++){const x=cx+rnd(-r,r),y=cy+rnd(-r,r);if(x>8&&y>12&&x<W-8&&y<H-6&&hm[(x|0)+(y|0)*W]>.53)return[x,y]}return spot()}

  /* ---------- Pflanzen ---------- */
  function plantGenome(x,y){const i=idx(x,y);return{warm:clamp(temp0[i]+gauss()*.05,0,1),moist:clamp(moist0[i]+gauss()*.05,0,1),grow:rnd(.8,1.2),seed:rnd(.6,1),nut:rnd(.8,1.2),gift:rng()<.3?rnd(.3,.7):rnd(0,.1),farbe:rng()}}
  function plantMut(p){const m=S.cfg.mut,q=Object.assign({},p);for(const k of['warm','moist','gift','farbe'])q[k]=clamp(q[k]+gauss()*.04*m,0,1);for(const k of['grow','seed','nut'])q[k]=clamp(q[k]*(1+gauss()*.05*m),.3,1.8);return q}
  function newPlant(x,y,pg,n){const b={x,y,n,t:rnd(5,8),pg,age:0,life:500*(1.4-.4*pg.grow)*rnd(.7,1.3),hp:1,f:1};b.f=fit(b);return b}
  /* Wie gut eine Pflanze an ihrem Ort gedeiht: Boden, Temperatur und Feuchte gegen ihre Vorlieben */
  function fit(b){if(!S.cfg.pflanzen||!big)return 1;const i=idx(b.x,b.y);let f=1;
    if(S.cfg.lebensraum){f*=HF.fert[hab[i]];const dm=(moist0[i]-b.pg.moist)/.3;f*=Math.exp(-dm*dm)}
    if(S.cfg.klima){const d=(tempAt(b.x,b.y)-b.pg.warm)/.2;f*=Math.exp(-d*d)}return f}
  const growRate=b=>S.cfg.pflanzen?b.f*b.pg.grow*(1-.6*b.pg.gift)/(.5+.5*b.pg.nut)*2.2:1;
  /* Alle halbe Sekunde: Pflanzen altern, leiden unter falschem Klima oder Kahlfraß, säen sich aus */
  function plantTick(Lt){
    if(!S.cfg.pflanzen||!big)return;
    const occ=new Uint8Array(PW*PH),cellOf=(x,y)=>clamp((x/PC)|0,0,PW-1)+clamp((y/PC)|0,0,PH-1)*PW;let count=0;
    for(const b of S.bush)if(!b.tmp){occ[cellOf(b.x,b.y)]=1;count++}
    const neu=[];
    for(const b of S.bush){if(b.tmp||b.hp<0)continue;
      b.f=fit(b);b.age+=Lt;
      if(b.f<.15)b.hp-=(.15-b.f)*Lt*.4;else b.hp=Math.min(1,b.hp+Lt*.04*b.f);
      if(b.age>b.life||b.hp<=0||!isLand(b.x,b.y)){b.hp=-1;continue}
      if(b.n>=1&&count+neu.length<PCAP&&rng()<Lt*.08*b.f){
        b.n--;const a=rnd(TAU),r=4+b.pg.seed*24*rng(),x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r,k=cellOf(x,y);
        if(isLand(x,y)&&!occ[k]){occ[k]=1;neu.push(newPlant(x,y,plantMut(b.pg),0))}}}
    S.bush=S.bush.filter(b=>b.tmp||b.hp>=0);for(const b of neu)S.bush.push(b);
    if(count<20){for(let i=0;i<10;i++){const[x,y]=spot();S.bush.push(newPlant(x,y,plantGenome(x,y),1))}if(!S.rec.preseed){S.rec.preseed=true;log('Die Pflanzen sind fast verschwunden, neue keimen aus')}}
    if(!S.rec.gift){let n=0,s=0;for(const b of S.bush)if(!b.tmp){n++;s+=b.pg.gift}if(n>50&&s/n>.5){S.rec.gift=true;log('Mehr als die Hälfte des Pflanzengifts ist erreicht: die Pflanzen wehren sich')}}}

  /* ---------- Wesen ---------- */
  function genome(hue){
    const h=6,s=S.cfg.instinct?.12:.6,g={size:rnd(.85,1.15),speed:rnd(.8,1.2),sight:rnd(.7,1.1),diet:rnd(0,.22),life:rnd(.85,1.15),lern:rnd(0,.15),warm:rnd(.35,.65),entg:rnd(0,.1),hue:hue===undefined?rnd(360):(hue+gauss()*5+360)%360,h,w1:[],b1:[],w2:[],b2:[]};
    for(let i=0;i<h*NI;i++)g.w1.push(gauss()*s);for(let i=0;i<h;i++)g.b1.push(gauss()*s*.5);
    for(let i=0;i<h*NO;i++)g.w2.push(gauss()*s);for(let i=0;i<NO;i++)g.b2.push(gauss()*s*.5);
    if(S.cfg.instinct){g.w1[1]=2.2;g.w2[0]=1.6;g.w1[NI+14]=2.5;g.w2[NO]=1.5;g.b2[1]=.9;g.b2[2]=.6;g.b2[4]=.5;g.b2[5]=0;g.b2[6]=-.6}
    return g}
  const GK=['size','speed','sight','diet','life','lern','warm','entg'];
  const copyG=p=>({size:p.size,speed:p.speed,sight:p.sight,diet:p.diet,life:p.life,lern:p.lern,warm:p.warm,entg:p.entg,hue:p.hue,h:p.h,w1:p.w1.slice(),b1:p.b1.slice(),w2:p.w2.slice(),b2:p.b2.slice()});
  /* Kind zweier Eltern: jedes Gen und jede Gehirnzelle kommt von Mutter oder Vater */
  function cross(a,b){
    const g=copyG(a);for(const k of GK)if(rng()<.5)g[k]=b[k];
    let dh=b.hue-a.hue;if(dh>180)dh-=360;if(dh<-180)dh+=360;g.hue=(a.hue+dh*rng()+360)%360;
    for(let j=0;j<g.h&&j<b.h;j++)if(rng()<.5){for(let i=0;i<NI;i++)g.w1[j*NI+i]=b.w1[j*NI+i];g.b1[j]=b.b1[j];for(let k=0;k<NO;k++)g.w2[j*NO+k]=b.w2[j*NO+k]}
    for(let k=0;k<NO;k++)if(rng()<.5)g.b2[k]=b.b2[k];return g}
  function mutate(g){
    const m=S.cfg.mut;g.hue=(g.hue+gauss()*7*m+360)%360;
    for(const k of['size','speed','sight','life'])g[k]=clamp(g[k]*(1+gauss()*.05*m),RANGE[k][0],RANGE[k][1]);
    g.diet=clamp(g.diet+gauss()*.04*m,0,1);g.lern=clamp(g.lern+gauss()*.03*m,0,1);g.warm=clamp(g.warm+gauss()*.03*m,0,1);g.entg=clamp(g.entg+gauss()*.03*m,0,1);
    const mw=a=>{for(let i=0;i<a.length;i++){a[i]+=gauss()*.08*m;if(rng()<.03*m)a[i]+=gauss()*.6}};
    mw(g.w1);mw(g.b1);mw(g.w2);mw(g.b2);
    if(rng()<.04*m&&g.h<12){g.h++;for(let i=0;i<NI;i++)g.w1.push(gauss()*.1);g.b1.push(0);for(let i=0;i<NO;i++)g.w2.push(gauss()*.1)}
    else if(rng()<.03*m&&g.h>2){const j=(rng()*g.h)|0;g.w1.splice(j*NI,NI);g.b1.splice(j,1);g.w2.splice(j*NO,NO);g.h--}
    return g}
  /* w1/w2 sind die Verbindungen, mit denen das Wesen gerade denkt. Solange es nichts gelernt hat, sind es die geerbten. */
  const runtime=c=>{c.in=new Float32Array(NI);c.hid=new Float32Array(12);c.out=new Float32Array(NO);c.r=3.5*c.g.size*(.55+.45*c.grow);if(!c.w1){c.w1=c.g.w1;c.w2=c.g.w2}return c};
  function make(g,x,y,mo,fa){
    const c=runtime({id:S.nextId++,name:name(),clan:mo?mo.clan:null,gen:mo?Math.max(mo.gen,fa?fa.gen:0)+1:1,g,x,y,a:rnd(TAU),e:0,age:0,life:160*g.life*rnd(.9,1.1),cd:0,rcd:6*g.life,kids:0,kills:0,eaten:0,learned:0,carry:0,cpg:null,th:0,ph:0,v:0,hit:0,ate:0,fresh:0,call:0,grow:mo?0:1,
      mid:mo?mo.id:0,fid:fa?fa.id:0,pname:mo?(fa?mo.name+' und '+fa.name:mo.name):'',marks:[],mem:0,act:''});
    for(const p of[mo,fa])if(p)for(const m of p.marks){const e=c.marks.find(q=>q.id===m.id);if(e)e.d=Math.min(e.d,m.d+1);else c.marks.push({id:m.id,d:m.d+1})}
    for(const m of c.marks){const ak=S.akten.find(a=>a.id===m.id);if(ak)ak.geb[m.d]=(ak.geb[m.d]||0)+1}
    if(!c.clan)c.clan=c.name;c.e=maxE(g)*.6;
    const cl=S.clans[c.clan]||(S.clans[c.clan]={n:0,peak:0,dom:false,hue:g.hue});cl.n++;if(cl.n>cl.peak)cl.peak=cl.n;
    if(c.gen>S.rec.gen){S.rec.gen=c.gen;if([5,10,25,50,100,200,400,800,1600].includes(c.gen))log('Generation '+c.gen+' erreicht: '+c.name+' aus der Sippe '+c.clan)}
    if(g.h>S.rec.brain){S.rec.brain=g.h;log('Größtes Gehirn bisher: '+g.h+' Zellen bei '+c.name)}
    if(g.diet>=.5&&!S.rec.carn){S.rec.carn=true;log('Erster Fleischfresser geboren: '+c.name)}
    S.cr.push(c);return c}
  function die(c,why,by){
    if(c.dead)return;c.dead=true;const cl=S.clans[c.clan];if(cl)cl.n--;S.cnt[why]++;S.dead++;if(!c.bot){S.score=c.eaten;S.deathT=S.t}
    S.meat.push({x:c.x,y:c.y,e:maxE(c.g)*(by?.5:.25),t:45});if(c.carry){c.carry=0;S.bush.push({x:c.x,y:c.y,n:1,t:0,tmp:true,pg:c.cpg||DEFPG})}
    const ak=S.akten.find(a=>a.id===c.id);if(ak){ak.tod=why;ak.tage=Math.round(c.age/LR/DAY*10)/10;ak.kids=c.kids}
    if(why==='alter'&&c.age>S.rec.old+20){S.rec.old=c.age;log(c.name+' stirbt als bisher ältestes Wesen mit '+Math.round(c.age/LR/DAY)+' Tagen')}
    if(why==='verdurstet'&&!S.rec.durst){S.rec.durst=true;log('Erstes Wesen verdurstet: '+c.name)}
    if(by){by.kills++;if(!S.rec.kill){S.rec.kill=true;log('Erster Jagderfolg: '+by.name+' reißt '+c.name)}}
    if(cl&&cl.n===0&&cl.peak>=10)log('Die Sippe '+c.clan+' ist ausgestorben (einst '+cl.peak+' Wesen)')}
  /* Lernen im Leben: Was gerade aktiv war, wird nach einer guten Erfahrung verstärkt und nach einer schlechten abgeschwächt. Nachkommen erben das Gelernte nicht. */
  function learn(c,R){
    const g=c.g;if(!S.cfg.learn||g.lern<.01||!R)return;
    if(c.w1===g.w1){c.w1=g.w1.slice();c.w2=g.w2.slice()}
    const lr=g.lern*.15*R,I=c.in,Hd=c.hid,O=c.out,h=g.h;
    for(let j=0;j<h;j++){const hj=Hd[j],dj=hj*(1-hj*hj);
      for(let k=0;k<NO;k++){const q=j*NO+k;c.w2[q]=clamp(c.w2[q]+lr*hj*O[k],-5,5)}
      for(let i=0;i<NI;i++){const q=j*NI+i;c.w1[q]=clamp(c.w1[q]+lr*I[i]*dj,-5,5)}}
    c.learned++}
  function put(I,o,found,dx,dy,d2,sr,ca,sa){if(!found){I[o]=I[o+1]=I[o+2]=0;return}const d=Math.sqrt(d2)||1;I[o]=(dx*ca+dy*sa)/d;I[o+1]=(dy*ca-dx*sa)/d;I[o+2]=Math.max(0,1-d/sr)}
  function buildGrid(){GW=Math.ceil(W/CELL);GH=Math.ceil(H/CELL);grid=[];pgrid=[];for(let i=0;i<GW*GH;i++){grid.push([]);pgrid.push([])}
    const cellOf=(x,y)=>clamp((x/CELL)|0,0,GW-1)+clamp((y/CELL)|0,0,GH-1)*GW;
    for(const c of S.cr)grid[cellOf(c.x,c.y)].push(c);for(const b of S.bush)if(b.n>0)pgrid[cellOf(b.x,b.y)].push(b)}
  const kin=(c,o)=>o.id===c.mid||o.id===c.fid||c.id===o.mid||c.id===o.fid||(c.mid!==0&&c.mid===o.mid);

  /* Wetter und Katastrophen */
  function katastrophe(kind,x,y,manual){
    const pre=manual?'Eingriff: ':'';let tote=0;const kill=(c,dmg)=>{c.e-=dmg;c.hit=.6;if(c.e<=0){die(c,'katastrophe');tote++}};
    if(kind==='feuer'||kind==='meteor'){
      if(x===undefined)[x,y]=spot();const r=kind==='feuer'?40:55;
      for(const b of S.bush){if((b.x-x)**2+(b.y-y)**2<r*r){b.n=0;b.t=rnd(15,25);if(!b.tmp&&S.cfg.pflanzen)b.hp-=kind==='feuer'?.8:2}}
      for(const c of S.cr)if(!c.dead&&(c.x-x)**2+(c.y-y)**2<r*r)kill(c,kind==='feuer'?50:1e6);
      S.fx.push({k:kind,x,y,r,t:2.5});log(pre+(kind==='feuer'?'Ein Feuer vernichtet einen Landstrich':'Ein Meteor schlägt ein')+', '+tote+' Wesen sterben')}
    else if(kind==='seuche'){
      const live=S.cr.filter(c=>!c.dead);if(!live.length)return;const z=pick(live);
      for(const c of live){const d=dist(c.g,z.g);if(d<.7)kill(c,maxE(c.g)*.8*(1-d/.7))}
      log(pre+'Eine Seuche befällt Wesen, die '+z.name+' ähneln, '+tote+' sterben')}
    else if(kind==='kaelte'){S.wx={k:'kaelte',until:S.t+DAY*3};log(pre+'Ein Kälteeinbruch beginnt')}
    else if(kind==='duerre'){S.wx={k:'duerre',until:S.t+DAY*4};log(pre+'Eine lange Dürre beginnt')}
    else if(kind==='bruecke'){if(!S.cfg.inseln||S.cfg.scenario)return;S.bridge=S.t+DAY*rnd(4,7);S.nextBridge=S.bridge+DAY*rnd(40,80);applySea();log(pre+'Das Meer sinkt, Landbrücken verbinden die Inseln')}
    if(S.dead){S.cr=S.cr.filter(c=>!c.dead);S.dead=0}}

  function step(dt){
    S.t+=dt;const L=dt*LR,cfg=S.cfg,ss=season();
    if(S.t>=S.wx.until){
      if(!cfg.weather)S.wx={k:'normal',until:S.t+DAY*3};
      else{const r=rng();S.wx=r<.66?{k:'normal',until:S.t+DAY*rnd(2,5)}:r<.86?{k:'regen',until:S.t+DAY*rnd(1,2)}:r<.95?{k:'duerre',until:S.t+DAY*rnd(1,2.5)}:{k:'kaelte',until:S.t+DAY*rnd(1,2)};
        if(S.wx.k==='duerre'||S.wx.k==='kaelte')log(WETTER[S.wx.k]+' setzt ein')}}
    if(cfg.inseln&&!cfg.scenario){if(S.bridge>0&&S.t>=S.bridge){seaRise();log('Das Meer steigt wieder, die Inseln sind getrennt')}else if(!S.bridge&&S.t>=S.nextBridge)katastrophe('bruecke')}
    if(cfg.kata&&day()>S.kday){S.kday=day();if(rng()<.025)katastrophe(pick(['feuer','feuer','seuche','seuche','kaelte','duerre','meteor']))}
    const wx=S.wx.k,klimaPfl=cfg.klima&&cfg.pflanzen&&big,tsh=tempShift();
    /* Mit Klima und lebenden Pflanzen wirkt die Jahreszeit über die Temperatur, sonst wie früher direkt aufs Wachstum */
    const regrowF=Math.max(0,cfg.regrow*(cfg.seasons&&!klimaPfl?.95+.35*ss:1)*(wx==='regen'?1.5:wx==='duerre'?.5:1)),costF=cfg.cost*(1+(cfg.seasons?.12*Math.max(0,-ss):0))*(wx==='kaelte'?1.35:1);
    for(const b of S.bush){if(b.tmp){b.t+=L;if(b.t>220)b.n=0;continue}if(b.n<4&&b.hp>=0){b.t-=L*regrowF*growRate(b);if(b.t<=0){b.n++;b.t=rnd(5,8)}}}
    S.ptT-=dt;if(S.ptT<=0){S.ptT=.5;plantTick(.5*LR)}
    for(let i=S.meat.length-1;i>=0;i--){const m=S.meat[i];m.t-=L;if(m.t<=0||m.e<=0)S.meat.splice(i,1)}
    for(let i=S.bush.length-1;i>=0;i--)if(S.bush[i].tmp&&S.bush[i].n<=0)S.bush.splice(i,1);
    for(let i=S.fx.length-1;i>=0;i--){S.fx[i].t-=dt;if(S.fx[i].t<=0)S.fx.splice(i,1)}
    buildGrid();const born=[],useHab=cfg.lebensraum&&big,useKlima=cfg.klima&&big,useWasser=cfg.wasser&&big;
    for(const c of S.cr){
      if(c.dead)continue;const g=c.g,I=c.in,k0=idx(c.x,c.y),hb=useHab?hab[k0]:0,sr=(14+g.sight*26)*HF.sight[hb],ca=Math.cos(c.a),sa=Math.sin(c.a);
      const gx=clamp((c.x/CELL)|0,0,GW-1),gy=clamp((c.y/CELL)|0,0,GH-1),R=Math.ceil(sr/CELL);
      let bd=sr*sr,bx=0,by=0,nb=null;
      for(let yy=Math.max(0,gy-R);yy<=Math.min(GH-1,gy+R);yy++)for(let xx=Math.max(0,gx-R);xx<=Math.min(GW-1,gx+R);xx++)
        for(const b of pgrid[xx+yy*GW]){if(b.n<=0)continue;const dx=b.x-c.x,dy=b.y-c.y,d=dx*dx+dy*dy;if(d<bd){bd=d;bx=dx;by=dy;nb=b}}
      put(I,0,nb,bx,by,bd,sr,ca,sa);
      let md=sr*sr,mx=0,my=0,nm=null;
      for(const m of S.meat){const dx=m.x-c.x,dy=m.y-c.y,d=dx*dx+dy*dy;if(d<md){md=d;mx=dx;my=dy;nm=m}}
      put(I,3,nm,mx,my,md,sr,ca,sa);
      let od=sr*sr,ox=0,oy=0,no=null,hi=0,lo=0,loud=0,cs=0;
      for(let yy=Math.max(0,gy-2);yy<=Math.min(GH-1,gy+2);yy++)for(let xx=Math.max(0,gx-2);xx<=Math.min(GW-1,gx+2);xx++)
        for(const o of grid[xx+yy*GW]){if(o===c||o.dead)continue;const dx=o.x-c.x,dy=o.y-c.y,d=dx*dx+dy*dy;if(d<od){od=d;ox=dx;oy=dy;no=o}
          if(o.call!==0&&d<3600){const dd=Math.sqrt(d)||1,s=Math.abs(o.call)*(1-dd/60);if(o.call>0){if(s>hi)hi=s}else if(s>lo)lo=s;if(s>loud){loud=s;cs=(dy*ca-dx*sa)/dd}}}
      put(I,6,no,ox,oy,od,sr,ca,sa);
      const gd=no?dist(g,no.g):9;I[9]=no?Math.tanh((no.g.size-g.size)*3):0;I[10]=no?no.g.diet:0;I[11]=no?clamp(1-gd,0,1):0;I[12]=no&&kin(c,no)?1:0;
      const me=maxE(g);I[13]=c.e/me;I[14]=isLand(c.x+ca*(3+c.r),c.y+sa*(3+c.r))?0:1;I[15]=1;I[16]=c.mem;I[17]=hi;I[18]=lo;I[19]=cs;I[20]=ss;I[21]=Math.min(1,c.age/c.life);I[22]=c.carry;
      /* Wasser: Richtung und Nähe des nächsten Ufers, dazu der eigene Durst */
      if(useWasser){const wxp=nwx[k0]+.5-c.x,wyp=nwy[k0]+.5-c.y,w2=wxp*wxp+wyp*wyp;put(I,23,w2<2500,wxp,wyp,w2,50,ca,sa);I[26]=c.th}else{I[23]=I[24]=I[25]=I[26]=0}
      /* Temperatur: wie weit sie von der eigenen Vorliebe abweicht, und ob es vorne wärmer wird */
      const T=useKlima?clamp(temp0[k0]+tsh,0,1):g.warm;
      if(useKlima){I[27]=clamp((T-g.warm)*3,-1,1);I[28]=clamp((clamp(temp0[idx(c.x+ca*8,c.y+sa*8)]+tsh,0,1)-T)*25,-1,1)}else{I[27]=I[28]=0}
      I[29]=nb?(nb.pg?nb.pg.farbe:.5)*2-1:0;
      const Hd=c.hid,O=c.out,h=g.h,w1=c.w1,w2=c.w2;
      for(let j=0;j<h;j++){let s=g.b1[j];const o=j*NI;for(let i=0;i<NI;i++)s+=w1[o+i]*I[i];Hd[j]=Math.tanh(s)}
      for(let k=0;k<NO;k++){let s=g.b2[k];for(let j=0;j<h;j++)s+=w2[j*NO+k]*Hd[j];O[k]=Math.tanh(s)}
      if(c.bot){/* Prüf-Jäger der Testkammer: läuft stur auf das nächste Wesen zu und beißt */const ziel=S.cr.find(q=>!q.bot&&!q.dead);if(ziel)c.a=Math.atan2(ziel.y-c.y,ziel.x-c.x);O[0]=0;O[1]=1;O[2]=1;O[3]=0;O[4]=-1;O[5]=0;O[6]=-1;c.e=me}
      c.mem=O[3];c.a+=O[0]*4*dt;c.call=Math.abs(O[5])>.3?O[5]:0;
      if(c.grow<1)c.grow=Math.min(1,c.grow+L/8);c.r=3.5*g.size*(.55+.45*c.grow);
      const vq=(O[1]+1)/2*g.speed,v=vq*22*HF.speed[hb];c.v=v;
      const nx=c.x+Math.cos(c.a)*v*dt,ny=c.y+Math.sin(c.a)*v*dt;
      if(isLand(nx,ny)){c.x=nx;c.y=ny;c.ph+=v*dt*.7}else c.v=0;
      /* Durst steigt mit der Zeit, schneller in Hitze, Wüste und Dürre. Am Ufer wird getrunken. */
      let thirstCost=0;
      if(useWasser){c.th=Math.min(1,c.th+L/45*HF.thirst[hb]*(1+1.5*Math.max(0,T-.55))*(wx==='duerre'?1.4:1));
        if(wd[k0]<3.5+c.r*.4){c.th=Math.max(0,c.th-dt*1.2)}
        thirstCost=(c.th>.5?3*(c.th-.5):0)+(c.th>=1?2:0)}
      const tempCost=useKlima?2.5*Math.max(0,Math.abs(T-g.warm)-.12):0,entgCost=cfg.pflanzen&&big?.4*g.entg:0;
      c.e-=L*costF*(.7*g.size*g.size+.9*g.size*g.size*vq*vq*HF.move[hb]+.01*sr+.05*h+(cfg.learn?.3*g.lern:0)+(c.call?.15:0)+thirstCost+tempCost+entgCost);
      c.cd-=dt;c.rcd-=L;c.hit-=dt;c.ate-=dt;c.fresh-=dt;c.age+=L;c.act=c.call?'ruft':c.v<2?'ruht':'unterwegs';
      if(useWasser&&wd[k0]<3.5+c.r*.4&&c.th>.02)c.act='trinkt';
      if(O[2]>0&&c.cd<=0){
        const reach=4+3*g.size,
          eatB=()=>{if(nb&&bd<reach*reach&&g.diet<.95){
            /* Beeren: Nährwert und Gift kommen von der Pflanze, Entgiftung mildert den Schaden */
            const pg=nb.pg||DEFPG,pfl=cfg.pflanzen&&big,nut=pfl?pg.nut:1,gift=pfl?pg.gift:0;nb.n--;if(!nb.tmp&&nb.n===0&&pfl)nb.hp-=.06;c.eaten++;
            const gain=25*nut*(1-Math.pow(g.diet,1.5)),harm=30*gift*Math.pow(1-g.entg,1.5);c.e+=gain-harm;c.cd=.5;c.ate=.7;
            c.act=harm>gain*.5?'frisst giftige Beeren':'frisst Beeren';if(harm>2)S.cnt.gift++;learn(c,clamp((gain-harm)/25,-1,1));return true}},
          eatM=()=>{if(nm&&md<reach*reach&&g.diet>.05){const ch=Math.min(20,nm.e);nm.e-=ch;c.e+=ch*Math.pow(g.diet,.7);c.cd=.5;c.ate=.7;c.act='frisst Fleisch';learn(c,g.diet);return true}},
          hitO=()=>{if(cfg.hunt&&no&&g.diet>.15&&od<(c.r+no.r+1)*(c.r+no.r+1)){no.e-=40*g.size*Math.pow(g.diet,.7);no.hit=.6;learn(no,-1);c.cd=.6;c.act='greift an';if(no.e<=0)die(no,'gefressen',c);return true}};
        if(g.diet>=.5){hitO()||eatM()||eatB()}else{eatB()||eatM()||hitO()}
      }
      /* Tragen: eine Beere aufheben statt fressen und woanders wieder ablegen. Abgelegte Beeren bleiben eine Weile liegen. */
      if(!c.bot){if(O[6]>0&&!c.carry&&c.cd<=0&&nb&&nb.n>0&&bd<(4+3*g.size)*(4+3*g.size)){nb.n--;c.carry=1;c.cpg=nb.pg||DEFPG;c.cd=.4;c.act='hebt eine Beere auf';S.cnt.trag++}
        else if(O[6]<=0&&c.carry&&c.cd<=0){c.carry=0;c.cd=.4;S.bush.push({x:c.x,y:c.y,n:1,t:0,tmp:true,pg:c.cpg||DEFPG});c.cpg=null;c.act='legt eine Beere ab'}}
      if(c.hit>0)c.act='wird angegriffen';
      if(c.e>me)c.e=me;
      const reif=c.age>8*g.size*g.life*g.life;
      if(c.e<=0)die(c,c.th>=1?'verdurstet':'verhungert');else if(c.age>c.life)die(c,'alter');
      else if(!cfg.noBreed&&reif&&c.rcd<=0&&S.cr.length+born.length<CAP){
        if(cfg.sex){
          /* Paarung: beide wollen, beide sind reif und satt genug, und sie gehören zur selben Art */
          if(O[4]>0&&c.e>.65*me&&no&&!no.dead&&no.out[4]>0&&no.rcd<=0&&no.age>8*no.g.size*no.g.life*no.g.life&&no.e>.4*maxE(no.g)&&od<(c.r+no.r+8)*(c.r+no.r+8)&&gd<1){
            const ce=c.e*.3;c.e-=ce+5;no.e-=8;c.rcd=6*g.life;no.rcd=3*no.g.life;c.kids++;no.kids++;c.act='paart sich';learn(c,.5);learn(no,.5);born.push([mutate(cross(g,no.g)),c,no,ce,false])}
          /* Notlösung, wenn lange kein Partner da war: Nachwuchs ohne Vater */
          else if(c.e>.85*me&&c.rcd<-25*g.life){const ce=c.e*.3;c.e-=ce+5;c.rcd=6*g.life;c.kids++;born.push([mutate(copyG(g)),c,null,ce,true])}
        }else if(c.e>.7*me){const ce=c.e*.3;c.e-=ce+5;c.rcd=6*g.life;c.kids++;born.push([mutate(copyG(g)),c,null,ce,true])}
      }
    }
    for(const[g,mo,fa,ce,klon]of born){const a=rnd(TAU);let x=mo.x+Math.cos(a)*5,y=mo.y+Math.sin(a)*5;if(!isLand(x,y)){x=mo.x;y=mo.y}
      const k=make(g,x,y,mo,fa);k.e=Math.min(ce,maxE(g));k.th=mo.th*.5;k.fresh=1.2;S.cnt.geburt++;if(klon)S.cnt.klon++}
    if(S.dead){S.cr=S.cr.filter(c=>!c.dead);S.dead=0}
    if(cfg.scenario)return;
    S.floorT-=dt;
    if(S.cr.length<12&&S.floorT<=0){S.floorT=1;const[x,y]=spot(),live=S.cr.length?S.cr[(rng()*S.cr.length)|0]:null;let src;
      if(live&&rng()<.5)src=mutate(copyG(live.g));else{src=genome(live?live.g.hue:undefined);src.warm=clamp(temp0[idx(x,y)]+gauss()*.04,0,1)}
      make(src,x,y,null,null);
      if(!S.rec.immi){S.rec.immi=true;log('Die Welt ist fast leer, neue Wesen wandern ein')}}
    S.sampT-=dt;if(S.sampT<=0){S.sampT=12;sample()}
    S.snapT-=dt;
    if(S.snapT<=0){S.snapT=150;const a=stats().avg,v=[a.size,a.speed,a.sight,a.diet*2,a.h/6,a.life,a.lern*2,a.warm*2,a.entg*2];S.snaps.push(v);if(S.snaps.length>12)S.snaps.shift();
      const o=S.snaps[Math.max(0,S.snaps.length-6)];let d=0;for(let i=0;i<v.length&&i<o.length;i++)d+=Math.abs(v[i]-o[i]);S.novelty=d}
  }
  /* Arten zählen: Wesen, die sich miteinander paaren könnten, bilden eine Gruppe. Gezählt werden Gruppen ab 3 Wesen. */
  function species(){const reps=[];for(const c of S.cr){let f=null;for(const r of reps)if(dist(c.g,r.g)<1){f=r;break}if(f)f.n++;else reps.push({g:c.g,n:1})}return reps.filter(r=>r.n>=3).length}
  /* Testkammer: ein Wesen allein in einer genormten Arena. Verändert diese Welt nicht. */
  function ability(g,kurz){
    const run=(kind,layout,steps)=>{const w=createWorld({scenario:{g:copyG(g),layout,kind}});for(let i=0;i<steps;i++)w.step(1/30);const c=w.S.cr.find(c=>!c.bot);return{w,c}};
    let futter=0;const nl=kurz?1:2;for(let k=0;k<nl;k++){const r=run('futter',k,1500);futter+=r.c?r.c.eaten:r.w.S.score}futter/=nl;
    const h=run('hindernis',0,1500),hindernis=(h.c?h.c.eaten:h.w.S.score)/3*10;
    const f=run('flucht',0,1350),flucht=f.c?10:Math.min(10,f.w.S.deathT/45*10);
    return{futter,flucht,hindernis}}
  function sample(){
    const st=stats(),a=st.avg,n=st.n,k=S.cnt,r4=v=>Math.round(v*1e4)/1e4;S.arten=species();
    S.testT--;if(S.testT<=0&&n){S.testT=5;let s=0,fl=0,hi=0;const m=Math.min(4,n);for(let i=0;i<m;i++){const a=ability(S.cr[(rng()*n)|0].g,true);s+=a.futter;fl+=a.flucht;hi+=a.hindernis}S.koennen=s/m;S.flucht=fl/m;S.hindernis=hi/m}
    S.data.push([Math.round(S.t),st.day,n,st.carn,S.arten,k.geburt,k.klon,k.verhungert,k.alter,k.gefressen,k.katastrophe,r4(a.size),r4(a.speed),r4(a.sight),r4(a.diet),r4(a.h),r4(a.life),r4(a.lern),r4(S.koennen),r4(S.flucht),r4(S.hindernis),k.trag,
      st.pflanzen,r4(st.gift),r4(a.entg),r4(a.warm),k.verdurstet]);
    S.cnt={geburt:0,klon:0,verhungert:0,verdurstet:0,alter:0,gefressen:0,katastrophe:0,trag:0,gift:0};
    if(S.data.length>3000)S.data=S.data.filter((_,i)=>i%2===1);
    if(S.arten>S.rec.arten){S.rec.arten=S.arten;if(S.arten>1)log(S.arten+' Arten leben nebeneinander')}
    if(n>S.rec.pop){S.rec.pop=n;for(const m of[100,150,200,300])if(n>=m&&!S.rec['p'+m]){S.rec['p'+m]=true;log(m+' Wesen leben gleichzeitig')}}
    if(n>20)for(const key in S.clans){const cl=S.clans[key];if(!cl.dom&&cl.n>n*.5){cl.dom=true;log('Die Sippe '+key+' stellt mehr als die Hälfte aller Wesen')}if(cl.n<=0&&cl.peak<10)delete S.clans[key]}
  }
  function stats(){const n=S.cr.length,a={size:0,speed:0,sight:0,diet:0,h:0,life:0,lern:0,warm:0,entg:0};let carn=0,maxGen=0,th=0;
    for(const c of S.cr){for(const k in a)a[k]+=c.g[k];th+=c.th;if(c.g.diet>=.5)carn++;if(c.gen>maxGen)maxGen=c.gen}
    if(n)for(const k in a)a[k]/=n;const yp=(S.t/DAY/YEAR)%1;
    let pf=0,pgift=0;for(const b of S.bush)if(!b.tmp){pf++;pgift+=b.pg.gift}
    return{n,carn,maxGen,avg:a,durst:n?th/n:0,day:day(),arten:S.arten,koennen:S.koennen,flucht:S.flucht,hindernis:S.hindernis,pflanzen:pf,gift:pf?pgift/pf:0,wetter:WETTER[S.wx.k],
      jahreszeit:S.cfg.seasons?['Frühling','Sommer','Herbst','Winter'][Math.floor(((yp+.875)%1)*4)]:'keine',jahr:Math.floor(S.t/DAY/YEAR)+1,bruecke:S.bridge>0}}
  /* Was am Ort eines Wesens gilt: Lebensraum, Temperatur, Abstand zum Wasser */
  function place(x,y){const i=idx(x,y);return big?{hab:HAB[hab[i]],temp:tempAt(x,y),wasser:wd[i]}:{hab:'Testkammer',temp:.5,wasser:99}}
  function drop(x,y){if(!isLand(x,y))return false;S.bush.push({x,y,n:4,t:0,tmp:true,pg:Object.assign({},DEFPG)});return true}
  /* Titel und Vermutung des Versuchs: reine Notiz, ohne Einfluss auf den Verlauf */
  function setMeta(k,v){S.meta[k]=String(v).slice(0,300)}
  function setCfg(k,v,label){if(S.cfg[k]===v)return;S.cfg[k]=v;if(label)log('Eingriff: '+label)}
  /* Akte: ein Wesen markieren und seine Nachfahren verfolgen */
  function mark(id){const c=S.cr.find(c=>c.id===id);if(!c||S.akten.some(a=>a.id===id))return false;if(S.akten.length>=6)S.akten.shift();S.akten.push({id,name:c.name,clan:c.clan,d:day(),tod:'',tage:0,kids:0,geb:[]});c.marks.push({id,d:0});return true}
  function akten(){return S.akten.map(a=>{let nach=0,lebt=false;const leb=[];for(const c of S.cr){if(c.id===a.id){lebt=true;continue}const m=c.marks.find(q=>q.id===a.id);if(m){nach++;leb[m.d]=(leb[m.d]||0)+1}}
    const gens=[];for(let d=1;d<Math.max(a.geb.length,leb.length);d++)gens.push({d,geb:a.geb[d]||0,lebt:leb[d]||0});return Object.assign({},a,{lebt,nach,gens})})}
  function serialize(){
    return{v:5,cfg:S.cfg,map:S.map,rng:rng.get(),t:S.t,nextId:S.nextId,log:S.log,data:S.data,snaps:S.snaps,clans:S.clans,rec:S.rec,cnt:S.cnt,novelty:S.novelty,floorT:S.floorT,sampT:S.sampT,snapT:S.snapT,testT:S.testT,ptT:S.ptT,meta:S.meta,kday:S.kday,wx:S.wx,fx:S.fx,bridge:S.bridge,nextBridge:S.nextBridge,arten:S.arten,koennen:S.koennen,flucht:S.flucht,hindernis:S.hindernis,akten:S.akten,score:S.score,bush:S.bush,meat:S.meat,
      cr:S.cr.map(c=>{const o={id:c.id,name:c.name,clan:c.clan,gen:c.gen,g:c.g,x:c.x,y:c.y,a:c.a,e:c.e,age:c.age,life:c.life,cd:c.cd,rcd:c.rcd,kids:c.kids,kills:c.kills,eaten:c.eaten,learned:c.learned,carry:c.carry,cpg:c.cpg,th:c.th,ph:c.ph,v:c.v,hit:c.hit,ate:c.ate,fresh:c.fresh,call:c.call,grow:c.grow,mid:c.mid,fid:c.fid,pname:c.pname,marks:c.marks,mem:c.mem,act:c.act,o4:c.out[4]};
        if(c.w1!==c.g.w1){o.w1=c.w1;o.w2=c.w2}return o})}}
  function csv(){return COLS.join(';')+'\n'+S.data.map(r=>r.join(';')).join('\n')}
  function digest(){let a=0;for(const c of S.cr)a+=c.x*3+c.y*7+c.e;for(const b of S.bush)a+=b.n+b.x;return S.cr.length+':'+S.bush.length+':'+rng.get()+':'+a.toFixed(6)}

  if(saved){
    if(saved.v!==5||!saved.cr||!saved.map)throw new Error('Speicherstand aus einer älteren Version, er lässt sich nicht laden');
    const d=JSON.parse(JSON.stringify(saved));
    S={cfg:Object.assign({},DEFAULTS,d.cfg),map:d.map,t:d.t,nextId:d.nextId,cr:[],bush:d.bush,meat:d.meat,log:d.log,data:d.data,snaps:d.snaps,clans:d.clans,rec:d.rec,cnt:d.cnt,novelty:d.novelty,floorT:d.floorT,sampT:d.sampT,snapT:d.snapT,testT:d.testT,ptT:d.ptT,meta:d.meta||{titel:'',vermutung:''},kday:d.kday,wx:d.wx,fx:d.fx,bridge:d.bridge||0,nextBridge:d.nextBridge,arten:d.arten,koennen:d.koennen,flucht:d.flucht,hindernis:d.hindernis,akten:d.akten,score:d.score,deathT:0,dead:0};
    rng.set(d.rng);fillMap();for(const o of d.cr){const c=runtime(o);c.out[4]=o.o4||0;delete c.o4;S.cr.push(c)}
  }else{
    const c=Object.assign({},DEFAULTS,cfg);rng.set(c.seed);
    S={cfg:c,map:[0,0],t:0,nextId:1,cr:[],bush:[],meat:[],log:[],data:[],snaps:[],clans:{},rec:{gen:1,brain:6,carn:false,kill:false,pop:0,old:0,arten:1},cnt:{geburt:0,klon:0,verhungert:0,verdurstet:0,alter:0,gefressen:0,katastrophe:0,trag:0,gift:0},novelty:0,floorT:0,sampT:0,snapT:150,testT:0,ptT:0,kday:1,wx:{k:'normal',until:DAY*3},fx:[],bridge:0,nextBridge:DAY*45,meta:{titel:'',vermutung:''},arten:1,koennen:0,flucht:0,hindernis:0,akten:[],score:0,deathT:0,dead:0};
    if(c.scenario){
      /* Testkammer: flache Arena, Beeren an festen Plätzen, ein einzelnes Wesen, keine Fortpflanzung, keine Umwelt */
      const kind=c.scenario.kind||'futter',cx=W/2,cy=H/2;
      Object.assign(c,{seed:99+c.scenario.layout,sex:false,seasons:false,weather:false,kata:false,learn:false,noBreed:true,regrow:0,cost:.5,hunt:kind==='flucht',lebensraum:false,klima:false,wasser:false,pflanzen:false});rng.set(c.seed);fillMap();
      const bush=(x,y)=>S.bush.push({x,y,n:1,t:1e9,pg:DEFPG,age:0,life:1e9,hp:1,f:1});
      if(kind==='hindernis'){for(const[x,y]of[[cx+18,cy],[cx+24,cy-10],[cx+24,cy+10]])bush(x,y)}
      else for(let i=0;i<10;i++){const a=i/10*TAU+c.scenario.layout*.31,r=28+(i%3)*18;bush(cx+Math.cos(a)*r*1.5,cy+Math.sin(a)*r*.8)}
      const t=make(c.scenario.g,kind==='hindernis'?cx-20:cx,cy,null,null);t.a=0;t.e=maxE(t.g);t.life=1e9;
      if(kind==='flucht'){const bg=genome(0);bg.size=1.3;bg.speed=.85;bg.diet=1;bg.sight=1.6;const b=make(bg,cx-78,cy,null,null);b.bot=true;b.life=1e9}
    }else{
      for(let i=0;i<60;i++){S.map=[rnd(100),rnd(100)];const f=fillMap();if(f>.38&&f<.75)break}
      for(let i=0;i<c.bushes;i++){const[x,y]=spot(),b=newPlant(x,y,plantGenome(x,y),1+((rng()*4)|0));b.age=rnd(b.life*.6);S.bush.push(b)}
      /* Vier Gründersippen, jede an einem eigenen Ort und an dessen Temperatur gewöhnt. Innerhalb einer Sippe sind sich die Wesen ähnlich genug, um sich zu paaren. */
      const base=rnd(360),clans=[name(),name(),name(),name()],homes=clans.map(()=>spot());
      for(let i=0;i<c.start;i++){const k=i%4,[x,y]=spotNear(homes[k][0],homes[k][1],34),gg=genome((base+k*90)%360);gg.warm=clamp(temp0[idx(homes[k][0],homes[k][1])]+gauss()*.03,.05,.95);
        const w=make(gg,x,y,null,null),old=S.clans[w.clan];old.n--;if(old.n<=0)delete S.clans[w.clan];
        w.clan=clans[k];const cl=S.clans[w.clan]||(S.clans[w.clan]={n:0,peak:0,dom:false,hue:w.g.hue});cl.n++;if(cl.n>cl.peak)cl.peak=cl.n}
      log(c.start+' Wesen in vier Sippen erwachen'+(c.instinct?' mit einem Urinstinkt':' ohne jedes Vorwissen'));
    }
  }
  return{W,H,NI,NO,DAY,YEAR,LR,HAB,hm,hab,temp0,moist0,wd,step,stats,place,tempAt,drop,setCfg,setMeta,katastrophe:(k,x,y)=>katastrophe(k,x,y,true),ability,mark,akten,serialize,csv,digest,isLand,maxE,fork:()=>createWorld(null,serialize()),get S(){return S}}}

const Ursuppe={createWorld,dist,DEFAULTS,COLS,IN,OUT,HAB,W,H,NI,NO,DAY,YEAR,LR};
if(typeof module!=='undefined'&&module.exports)module.exports=Ursuppe;else root.Ursuppe=Ursuppe;
})(typeof self!=='undefined'?self:this);
