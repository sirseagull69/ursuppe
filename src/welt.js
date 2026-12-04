/* Ursuppe: Menschheit – Simulationskern. Kein DOM, läuft im Browser und in Node.
   Ein Schritt ist ein Monat. Jeder Mensch wird einzeln gerechnet: Arbeit, Essen, Lernen, Kinder, Krankheit, Tod.
   Siedlungen entstehen, wandern, wachsen und gehen unter. Erfindungen werden beim Arbeiten entdeckt und weitergegeben.
   Wiederholbar: aller Zufall kommt aus dem Zufallsgenerator der Welt, die Karte nur aus der Startnummer. */
(function(root){
'use strict';
const W=160,H=100,N=W*H,VERSION=1;

/* ---------- Zufall und Rauschen ---------- */
function makeRng(s){let a=s>>>0;const r=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};r.get=()=>a;r.set=v=>{a=v>>>0};return r}
function hash(x,y,s){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,982451653))|0;h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function vnoise(x,y,s){const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  const a=hash(x0,y0,s),b=hash(x0+1,y0,s),c=hash(x0,y0+1,s),d=hash(x0+1,y0+1,s);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy}
const fbm=(x,y,s)=>vnoise(x,y,s)*.5+vnoise(x*2,y*2,s+1)*.25+vnoise(x*4,y*4,s+2)*.15+vnoise(x*8,y*8,s+3)*.1;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- Gelände ---------- */
const T={TIEF:0,MEER:1,STRAND:2,WIESE:3,WALD:4,STEPPE:5,HUEGEL:6,BERG:7,SCHNEE:8,FLUSS:9};
const TNAME=['tiefes Meer','Meer','Strand','Wiese','Wald','Steppe','Hügel','Gebirge','Schnee','Fluss'];
const RES=['','Feuerstein','Ton','Kupfer','Zinn','Eisen','Kohle'];
const isWater=t=>t===0||t===1||t===9;
const isLand=t=>t>=2&&t<=8;
/* Wildes Essen je Feld (Beeren, Wild, Fisch) und Grundfruchtbarkeit */
const FOODCAP=[0,.5,.45,.6,.75,.4,.3,.06,0,.7];

/* ---------- Erfindungen ----------
   p: Wahrscheinlichkeit je Mensch und Monat bei passender Arbeit; job: bei welcher Arbeit; pre: nötiges Wissen;
   need(s): was die Gegend hergeben muss. Der Kern rechnet bisher bis zur Eisenzeit, spätere Zeitalter folgen. */
const TECH=[
  {id:0,name:'Feuer',p:.00012,job:['sammeln','holz'],pre:[],need:s=>s.res.wald>0,text:'Wärme im Winter, gekochtes Essen nährt mehr'},
  {id:1,name:'Steinwerkzeug',p:.0001,job:['sammeln','holz'],pre:[],need:s=>s.res.stein,text:'mehr Ertrag beim Sammeln und Holzfällen'},
  {id:2,name:'Speer',p:.00008,job:['sammeln'],pre:[1],need:()=>true,text:'Jagd bringt mehr Fleisch'},
  {id:3,name:'Kleidung aus Fell',p:.00007,job:['sammeln'],pre:[1],need:()=>true,text:'weniger Kältetote'},
  {id:4,name:'Hütten',p:.00007,job:['holz','bau'],pre:[1],need:s=>s.res.wald>0,text:'Schutz vor Kälte, Platz für mehr Menschen'},
  {id:5,name:'Ackerbau',p:.000004,job:['sammeln'],pre:[1],need:s=>s.res.fert>.55,text:'Felder, sesshaft werden, viel mehr Essen'},
  {id:6,name:'Töpferei',p:.00002,job:['bau','feld','sammeln'],pre:[0,5],need:s=>s.res.ton,text:'Vorräte verderben langsamer'},
  {id:7,name:'Viehzucht',p:.000015,job:['feld','sammeln'],pre:[5],need:()=>true,text:'mehr Essen und Dünger, aber mehr Seuchen'},
  {id:8,name:'Brunnen',p:.000012,job:['bau'],pre:[1,5],need:()=>true,text:'sauberes Wasser, viel weniger Seuchen'},
  {id:9,name:'Kupfer',p:.000008,job:['bergbau','bau','toepfer'],pre:[0,6],need:s=>s.res.kupfer||s.st.k>2,text:'erste Metallwerkzeuge'},
  {id:10,name:'Bronze',p:.000008,job:['bergbau','schmied'],pre:[9],need:s=>s.res.zinn||s.st.z>0,text:'harte Werkzeuge und Waffen'},
  {id:11,name:'Rad',p:.000006,job:['bau','holz'],pre:[1,5],need:()=>true,text:'Handel reicht weiter, Bauen geht schneller'},
  {id:12,name:'Schrift',p:.000006,job:['bau','toepfer','schmied','feld'],pre:[6,9],need:s=>s.pop>=120,text:'Wissen geht nicht mehr verloren, alle lernen schneller'},
  {id:13,name:'Pflug',p:.000006,job:['feld'],pre:[5,9],need:()=>true,text:'Felder bringen viel mehr'},
  {id:14,name:'Heilkräuter',p:.00001,job:['sammeln','feld'],pre:[0],need:()=>true,text:'weniger Tote durch Seuchen und Alter'},
  {id:15,name:'Eisen',p:.000004,job:['bergbau','schmied'],pre:[10],need:s=>s.res.eisen,text:'die besten Werkzeuge, braucht viel Holz'},
  {id:16,name:'Mauerwerk',p:.000006,job:['bau'],pre:[4,6],need:s=>s.res.stein,text:'Steinhäuser und Mauern gegen Überfälle'},
  {id:17,name:'Bewässerung',p:.000005,job:['feld'],pre:[5,11],need:s=>s.res.wasser,text:'Felder überstehen Dürren'},
  {id:18,name:'Boote',p:.00002,job:['sammeln','holz'],pre:[1],need:s=>s.res.kueste,text:'übers Wasser fahren, fischen, fremde Küsten erreichen'}];
const ZUKUNFT=['Mühlen','Buchdruck','Dampf','Strom'];
const ZEITALTER=[[15,'Eisenzeit'],[10,'Bronzezeit'],[9,'Kupferzeit'],[5,'Jungsteinzeit']];
const has=(k,id)=>(k>>>id&1)===1;
const zeitalter=k=>{for(const[id,n]of ZEITALTER)if(has(k,id))return n;return'Altsteinzeit'};

/* ---------- Namen ---------- */
const SILBEN=[['ar','dun','ma','ra','il','o','bre','sen','na','tu','li','ka','ve','ro'],['wal','do','fen','ri','ta','hel','mo','an','ul','ge','sa','bi','tor','e'],
  ['kha','zu','ra','mir','tes','ya','go','lan','ush','ba','to','ne','ki','am'],['mae','lo','ri','sel','ou','ne','ai','pa','lu','ma','is','ke','ta','vo']];
const FARBEN=['#b4442e','#3f7a3f','#a07a2a','#3d6a9a','#7a4a8a','#5b7a7a'];

function createWelt(opts,saved){
  const o=saved?{seed:saved.seed}:Object.assign({seed:1},opts||{});
  const seed=o.seed>>>0,rng=makeRng(seed*2654435761+12345);
  const R=(a,b)=>a+rng()*(b-a);

  /* --- Karte aus der Startnummer (nicht gespeichert, wird beim Laden neu berechnet) --- */
  const elev=new Float32Array(N),temp=new Float32Array(N),moist=new Float32Array(N),res=new Uint8Array(N),orig=new Uint8Array(N),cap=new Float32Array(N),fert0=new Float32Array(N),nahWasser=new Uint8Array(N);
  const ter=new Uint8Array(N),wood=new Float32Array(N),food=new Float32Array(N),fert=new Float32Array(N),field=new Int16Array(N);
  (function karte(){
    const s=seed%100000;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;
      const d1=Math.hypot((x-W*.44)/(W*.36),(y-H*.52)/(H*.43)),d2=Math.hypot((x-W*.86)/(W*.09),(y-H*.27)/(H*.15));
      const m=Math.max(1-d1,(1-d2)*.9);
      const ridge=1-Math.abs(2*vnoise(x/16,y/16,s+9)-1);
      let e=fbm(x/20,y/20,s)*.55+m*.62-.12+ridge*ridge*.28*clamp(m*1.6,0,1);
      elev[i]=e;
      temp[i]=clamp(.12+.78*(y/H)-Math.max(0,e-.55)*1.3+(vnoise(x/25,y/25,s+30)-.5)*.12,0,1);
      moist[i]=fbm(x/18,y/18,s+20)}
    for(let i=0;i<N;i++){const e=elev[i],tp=temp[i],mo=moist[i];let t;
      if(e<.26)t=T.TIEF;else if(e<.32)t=T.MEER;else if(e<.34)t=T.STRAND;
      else if(e>.8)t=tp<.45?T.SCHNEE:T.BERG;else if(e>.68)t=T.BERG;else if(e>.58)t=T.HUEGEL;
      else if(mo>.54&&tp>.18)t=T.WALD;else if(mo<.4&&tp>.45)t=T.STEPPE;else t=T.WIESE;
      ter[i]=t}
    /* Flüsse: von hohen Quellen bergab bis ins Meer */
    const quellen=[];for(let i=0;i<N;i++)if(elev[i]>.66&&elev[i]<.8&&hash(i,7,s)<.012)quellen.push(i);
    for(const q of quellen.slice(0,12)){let i=q,steps=0;const seen=new Set();
      while(steps++<220&&!seen.has(i)){seen.add(i);if(ter[i]<=T.MEER)break;if(ter[i]!==T.SCHNEE)ter[i]=T.FLUSS;
        const x=i%W,y=(i/W)|0;let best=-1,be=1e9;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;if(dx&&dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(seen.has(j))continue;const ee=elev[j]+hash(j,3,s)*.01;if(ee<be){be=ee;best=j}}
        if(best<0)break;i=best}}
    for(let i=0;i<N;i++){const x=i%W,y=(i/W)|0;let w=0,k=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const t=ter[ny*W+nx];if(t===T.FLUSS)w=2;else if(t<=T.MEER&&w<1)w=1;if(t<=T.MEER)k=1}
      nahWasser[i]=w|(k<<2);
      const t=ter[i];
      if(t===T.HUEGEL||t===T.BERG){const h=hash(i,11,s);res[i]=h<.035?3:h<.05?4:h<.1?5:h<.13?6:h<.3?1:0}
      else if(t===T.STEPPE&&hash(i,12,s)<.08)res[i]=1;
      else if((w===2||t===T.STRAND)&&isLand(t)&&hash(i,13,s)<.22)res[i]=2;
      orig[i]=t;
      cap[i]=10*FOODCAP[t]*(t===T.WIESE||t===T.WALD?(.7+moist[i]*.5):1)*(temp[i]<.2?.5:1)+((w&3)===2&&isLand(t)?1.5:0);
      fert0[i]=t===T.WIESE?clamp(.45+moist[i]*.5+((w&3)===2?.25:0),0,1):t===T.WALD?.6:t===T.STEPPE?.35:t===T.STRAND?.15:0;
      if(temp[i]<.2)fert0[i]*=.5}
  })();
  function fresh(){for(let i=0;i<N;i++){wood[i]=ter[i]===T.WALD?.6+hash(i,21,seed)*.4:0;food[i]=cap[i];fert[i]=fert0[i];field[i]=0}}

  /* --- Zustand --- */
  let S;
  const idx=(x,y)=>y*W+x;
  const nameAus=(v,n)=>{const sl=SILBEN[v%SILBEN.length];let s='';for(let i=0;i<n;i++)s+=sl[Math.floor(rng()*sl.length)];return s[0].toUpperCase()+s.slice(1)};
  const monat=()=>S.t%12,jahr=()=>Math.floor(S.t/12)+1;
  const age=p=>(S.t-p.b)/12;
  /* Wiederkehrendes kommt nur selten in die Chronik, damit sie lesbar bleibt */
  function selten(key,monate){S.cl=S.cl||{};if(S.t-(S.cl[key]??-1e9)<monate)return false;S.cl[key]=S.t;return true}
  function log(typ,text,v,sid,wichtig){const e={t:S.t,typ,text,v:v==null?-1:v,s:sid==null?-1:sid};S.log.unshift(e);if(S.log.length>200)S.log.length=200;if(wichtig){S.chronik.unshift(e);if(S.chronik.length>400)S.chronik.length=400}}

  /* Felder im Umkreis einer Siedlung, nicht gespeichert */
  const tilesCache=new Map();
  const radius=s=>s.typ==='lager'?4:s.typ==='dorf'?5:6;
  function tiles(s){const key=s.id+':'+s.x+':'+s.y+':'+s.typ;let c=tilesCache.get(s.id);if(c&&c.key===key)return c.list;const r=radius(s),list=[];
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const x=s.x+dx,y=s.y+dy;if(x<0||y<0||x>=W||y>=H||dx*dx+dy*dy>r*r+r)continue;list.push(idx(x,y))}
    tilesCache.set(s.id,{key,list});return list}
  /* Was die Gegend hergibt (für Erfindungen und Arbeit) */
  function gegend(s){const L=tiles(s);let wald=0,stein=false,ton=false,kupfer=false,zinn=false,eisen=false,kohle=false,fb=0,wasser=false,kueste=false;
    for(const i of L){const t=ter[i];if(t===T.WALD)wald+=wood[i];if(t===T.HUEGEL||t===T.BERG||res[i]===1)stein=true;const r=res[i];if(r===2)ton=true;else if(r===3)kupfer=true;else if(r===4)zinn=true;else if(r===5)eisen=true;else if(r===6)kohle=true;
      if(fert0[i]>0&&fert[i]>fb)fb=fert[i];if(t===T.FLUSS)wasser=true;if(t<=T.MEER)kueste=true}
    if(s.typ!=='lager'){const r=radius(s)+5;for(let dy=-r;dy<=r;dy+=1)for(let dx=-r;dx<=r;dx+=1){const x=s.x+dx,y=s.y+dy;if(x<0||y<0||x>=W||y>=H)continue;const q=res[idx(x,y)];if(q===3)kupfer=true;else if(q===4)zinn=true;else if(q===5)eisen=true;else if(q===6)kohle=true}}
    return{wald,stein,ton,kupfer,zinn,eisen,kohle,fert:fb,wasser,kueste}}
  function siteScore(i,agri){const x=i%W,y=(i/W)|0;if(!isLand(ter[i])||ter[i]>=T.BERG)return-1;let sc=0;
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=idx(nx,ny);sc+=food[j]+(agri?fert[j]*.8:0)+(ter[j]===T.WALD?.15:0)+(res[j]?.2:0)}
    if(nahWasser[i]&3)sc+=4;if(temp[i]<.25)sc*=.6;
    for(const s of S.siedl){const d=Math.hypot(s.x-x,s.y-y);if(d<7)sc-=(7-d)*3}
    return sc}
  function bestSite(cx,cy,rmin,rmax,agri){let best=-1,bs=-1e9;
    for(let dy=-rmax;dy<=rmax;dy+=2)for(let dx=-rmax;dx<=rmax;dx+=2){const d=Math.hypot(dx,dy);if(d<rmin||d>rmax)continue;const x=cx+dx,y=cy+dy;if(x<2||y<2||x>=W-2||y>=H-2)continue;const i=idx(x,y);
      if(!landWeg(cx,cy,x,y,false))continue;const sc=siteScore(i,agri);if(sc>bs){bs=sc;best=i}}
    return bs>0?best:-1}
  /* Liegt zwischen zwei Orten überwiegend Land? Mit Booten darf Wasser dazwischen sein */
  function landWeg(x0,y0,x1,y1,boote){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d);let nass=0;
    for(let k=1;k<n;k++){const x=Math.round(x0+(x1-x0)*k/n),y=Math.round(y0+(y1-y0)*k/n);const t=ter[idx(x,y)];if(t<=T.MEER)nass++}
    return boote?nass<=14:nass===0}

  function neuerMensch(v,sid,b,male,ma,pa){const p={id:S.nextP++,n:nameAus(v,2),m:male,b,ma:ma||0,pa:pa||0,pt:0,s:sid,k:0,j:'kind',h:1,im:0,kids:0,v};S.pp.push(p);return p}
  function neueSiedlung(v,x,y,typ,name){const s={id:S.nextS++,name:name||nameAus(v,2+(rng()<.4?1:0)),v,x,y,typ,gr:S.t,st:{e:30,h:6,p:0,k:0,z:0,i:0,b:0,w:0},haeuser:0,brunnen:false,mauern:false,
      krank:0,krankR:0,immun:0,satt:1,ernte:0,letzteErnte:-1,foodShare:.75,bau:0,tote:{hu:0,kr:0,al:0,ka:0,kg:0},raidT:-999,wald:0,pop:0,known:0,jobs:{},umzug:0,partner:[]};
    S.siedl.push(s);return s}

  function start(){
    fresh();
    S={v:VERSION,seed,t:0,nextP:1,nextS:1,pp:[],siedl:[],volk:[],log:[],chronik:[],hist:[],rel:{},wege:[],regen:1,welt:0,cnt:{},erf:{},kriege:{},verloren:0,kennt:0,dirty:1,eingriffe:0};
    /* Startplätze: drei Gegenden auf dem Festland, eine auf der kleinen Insel */
    const cand=[];for(let y=4;y<H-4;y+=3)for(let x=4;x<W-4;x+=3){const i=idx(x,y);if(isLand(ter[i])&&ter[i]<T.HUEGEL&&temp[i]>.3)cand.push(i)}
    const picks=[],insel=cand.filter(i=>i%W>W*.76&&(i/W|0)<H*.45);
    const fest=cand.filter(i=>i%W<W*.72);
    const art=i=>{const g=nahWasser[i];return ter[i]===T.STEPPE?'Steppenvolk':ter[i]===T.WALD?'Waldleute':(g&3)===2?'Flussvolk':(g&4)?'Küstenvolk':'Hügelvolk'};
    for(let k=0;k<3&&fest.length;k++){let best=-1,bs=-1e9;for(const i of fest){const x=i%W,y=(i/W)|0;let dmin=1e9;for(const j of picks)dmin=Math.min(dmin,Math.hypot(j%W-x,(j/W|0)-y));
        const sc=(picks.length?Math.min(dmin,45)*2:0)+hash(i,40+k,seed)*20+siteScore(i,false)*.3+(picks.length&&art(i)===art(picks[0])?-10:0);if(sc>bs){bs=sc;best=i}}if(best>=0)picks.push(best)}
    if(insel.length){let best=insel[0],bs=-1e9;for(const i of insel){const sc=siteScore(i,false)+hash(i,50,seed)*5;if(sc>bs){bs=sc;best=i}}picks.push(best)}
    const used={};
    picks.forEach((i,v)=>{let name=picks.length===4&&v===3?'Inselvolk':art(i);used[name]=(used[name]||0)+1;
      S.volk.push({id:v,name,farbe:FARBEN[v%FARBEN.length]});
      const s=neueSiedlung(v,i%W,(i/W)|0,'lager');
      for(let c=0;c<6;c++){const a=R(17,32)*12,f=neuerMensch(v,s.id,-a,false),m=neuerMensch(v,s.id,-a-R(0,5)*12,true);f.pt=m.id;m.pt=f.id;
        const nk=Math.floor(R(0,3));for(let q=0;q<nk;q++){const ch=neuerMensch(v,s.id,-R(1,13)*12,rng()<.5,f.id,m.id);f.kids++;m.kids++;ch.j='kind'}}
      for(let e=0;e<2;e++)neuerMensch(v,s.id,-R(48,58)*12,rng()<.5);
      log('info',S.volk[v].name+': '+s.name+', eine Sippe von '+S.pp.filter(p=>p.s===s.id).length+' Menschen, lebt als Jäger und Sammler',v,s.id,true)});
    /* Doppelte Namen nach der Himmelsrichtung unterscheiden */
    const zahl={};for(const v of S.volk)zahl[v.name]=(zahl[v.name]||0)+1;
    for(const v of S.volk){if(zahl[v.name]<2)continue;const s=S.siedl.find(x=>x.v===v.id),dx=s.x-W*.44,dy=s.y-H*.52;
      v.name=(Math.abs(dx)>Math.abs(dy)?(dx<0?'Westliche ':'Östliche '):(dy<0?'Nördliche ':'Südliche '))+v.name}
    for(const e of S.chronik)e.text=e.text.replace(/^[^:]+:/,m=>{const s=S.siedl.find(x=>x.id===e.s);return s?S.volk[s.v].name+':':m});
    S.kennt=0;
  }

  /* ---------- Ein Monat ---------- */
  const SEAS=[.25,.3,.55,.9,1,1,1,1,.9,.7,.45,.3];
  function step(){
    const m=monat();
    if(m===0)neuesJahr();
    const bySid=new Map(),byId=new Map();for(const p of S.pp){byId.set(p.id,p);let a=bySid.get(p.s);if(!a){a=[];bySid.set(p.s,a)}a.push(p)}
    const tot=new Set();
    const sterben=(p,s,grund)=>{if(tot.has(p.id))return;tot.add(p.id);S.cnt[grund]=(S.cnt[grund]||0)+1;s.tote[grund]=(s.tote[grund]||0)+1;const pt=byId.get(p.pt);if(pt&&pt.pt===p.id)pt.pt=0};
    const geborene=[];
    for(const s of S.siedl.slice()){const list=bySid.get(s.id)||[];monatSiedlung(s,list,byId,tot,sterben,geborene,m)}
    if(tot.size)S.pp=S.pp.filter(p=>!tot.has(p.id));
    for(const p of geborene)S.pp.push(p);
    /* leere Siedlungen aufgeben */
    const alive=new Set();for(const p of S.pp)alive.add(p.s);
    for(const s of S.siedl)if(!alive.has(s.id)){if(s.typ!=='lager')log('krise',(s.typ==='stadt'?'Die Stadt ':'Das Dorf ')+s.name+' ist verlassen',s.v,s.id,true);
      for(let i=0;i<N;i++)if(field[i]===s.id)field[i]=0;S.dirty=1}
    S.siedl=S.siedl.filter(s=>alive.has(s.id));
    if(!S.pp.length)einwanderer();
    nachwachsen(m);
    S.t++;
  }

  function monatSiedlung(s,list,byId,tot,sterben,geborene,m){
    const pop=list.length;s.pop=pop;if(!pop)return;
    const t=S.t;let known=0;for(const p of list)known|=p.k;s.known=known;
    const kn=id=>has(known,id);
    const L=tiles(s),gg=gegend(s);s.res=gg;s.wald=gg.wald;
    for(const k in s.tote)s.tote[k]*=.93;
    /* Arbeit verteilen */
    const kids=[],workers=[],alte=[];for(const p of list){const a=age(p);if(a<12){p.j='kind';kids.push(p)}else if(a>=58){p.j='alt';alte.push(p)}else if(p.h<.35){p.j='krank'}else workers.push(p)}
    const eat=kids.length*.6+(pop-kids.length);
    const agri=kn(5)&&s.typ!=='lager';
    const bisErnte=agri?((8-m+12)%12||12):2,target=eat*Math.min(bisErnte+1,7);
    const nw=workers.length;
    const wohnBedarf=s.typ==='lager'?0:Math.ceil(pop/(kn(16)?7:5));
    const holzBedarf=pop*.15+(wohnBedarf>s.haeuser?6:0)+(kn(15)?pop*.1:0);
    const bauNoetig=wohnBedarf>s.haeuser||(kn(8)&&!s.brunnen&&pop>40)||(kn(16)&&s.typ==='stadt'&&!s.mauern);
    const neben={holz:s.st.h<holzBedarf*4&&gg.wald>.5?Math.max(0,Math.ceil(Math.min(pop*.08+1,(holzBedarf*4-s.st.h)/6))):0,
      bau:bauNoetig?Math.ceil(Math.min(pop*.06+1,Math.max(0,wohnBedarf-s.haeuser)*2+2)):0,
      toepfer:kn(6)&&gg.ton&&s.st.p<pop*.5?Math.ceil(pop*.02):0,
      bergbau:((kn(9)&&(gg.kupfer||gg.zinn))||(kn(15)&&gg.eisen))&&(s.st.k+s.st.z+s.st.i)<pop*.3?Math.ceil(pop*.03):0,
      schmied:((kn(9)&&s.st.k>=1)||(kn(15)&&s.st.i>=1))&&(s.st.b+s.st.w)<nw?Math.ceil(pop*.025):0};
    /* Essen zuerst: so viele, wie nach bisherigem Ertrag nötig sind, mehr wenn der Vorrat knapp ist */
    const er=Math.max(.6,s.ertrag||2);
    let nFood=Math.round(eat*1.1/er*(s.st.e<target?1.35:s.st.e>eat*14?.75:1));
    nFood=clamp(nFood,Math.min(nw,1),nw);
    let rest=nw-nFood,sumN=0;for(const k in neben)sumN+=neben[k];
    if(sumN>rest){const f=rest/sumN;sumN=0;for(const k in neben){neben[k]=Math.floor(neben[k]*f);sumN+=neben[k]}}
    nFood=nw-sumN;
    let nFeld=0;if(agri){const growing=m>=2&&m<=8;nFeld=Math.min(nFood,Math.max(1,Math.round(nFood*(growing?.8:.4))))}
    const nSam=nFood-nFeld;
    const jobs=[];for(const k in neben)for(let q=0;q<neben[k];q++)jobs.push(k);
    s._fw=(s._fw||0)+nFood;
    let wi=0;const cnt={sammeln:0,feld:0,holz:0,bau:0,toepfer:0,bergbau:0,schmied:0};
    for(let q=0;q<nSam;q++){workers[wi++].j='sammeln';cnt.sammeln++}
    for(let q=0;q<nFeld;q++){workers[wi++].j='feld';cnt.feld++}
    for(const j of jobs){workers[wi++].j=j;cnt[j]++}
    s.jobs=cnt;
    /* Ertrag */
    const tool=1+(kn(1)?.25:0)+Math.min(1,s.st.b/Math.max(1,nw))*.35+Math.min(1,s.st.w/Math.max(1,nw))*.6;
    const nahr=kn(0)?1.15:1;
    if(cnt.sammeln){let pool=0;for(const i of L)pool+=food[i];
      const rate=2.4*tool*(kn(2)?1.2:1)*(kn(18)&&gg.kueste?1.15:1);
      const take=Math.min(cnt.sammeln*rate*(.5+SEAS[m]*.5),pool*.25);
      if(pool>0){const f=1-take/pool;for(const i of L)food[i]*=f}
      const got=take*nahr*(kn(7)?1.1:1);s.st.e+=got;s._fp=(s._fp||0)+got}
    if(agri){const want2=Math.ceil(cnt.feld*2.6);let fl=[];for(const i of L)if(field[i]===s.id)fl.push(i);s.feldN=fl.length;
      if(fl.length<want2){let best=-1,bf=0;for(const i of L){if(field[i]||!isLand(ter[i])||ter[i]>=T.HUEGEL||ter[i]===T.STRAND)continue;const f=fert[i]-(ter[i]===T.WALD?.25:0);if(f>bf){bf=f;best=i}}
        if(best>=0&&bf>.15){field[best]=s.id;if(ter[best]===T.WALD){s.st.h+=wood[best]*8;wood[best]=0;ter[best]=T.WIESE}fl.push(best);S.dirty=1}}
      if(m>=2&&m<=8){const worked=Math.min(fl.length,cnt.feld*2.6);let sum=0;for(let q=0;q<fl.length&&q<worked;q++){const i=fl[q];sum+=fert[i];fert[i]=Math.max(.05,fert[i]-(kn(7)?.0012:.0025))}
        for(const i of fl)if(fert[i]<.22){field[i]=0;S.dirty=1}
        s.feldF=fl.length?sum/Math.max(1,Math.min(fl.length,worked)):0;
        s.ernte+=sum*6.5*(kn(13)?1.45:1)*(kn(17)?1.25:1)*(kn(17)?Math.max(S.regen,.85):S.regen)*(1+(tool-1)*.4)}
      if(m===8){const e=s.ernte*nahr*(kn(7)?1.12:1);s.st.e+=e;s._fp=(s._fp||0)+e;const need=eat*12;
        if(s.letzteErnte>=0&&e<need*.4&&pop>25)log('krise','Missernte in '+s.name+': die Ernte reicht nur für '+Math.max(1,Math.round(e/eat))+' Monate',s.v,s.id,e<need*.25&&pop>80&&selten('m'+s.id,1200));
        s.letzteErnte=e;s.ernte=0}}
    if(cnt.holz){let pool=0;for(const i of L)if(ter[i]===T.WALD)pool+=wood[i];const take=Math.min(cnt.holz*.02*tool,pool*.03);
      if(pool>0){const f=1-take/pool;for(const i of L)if(ter[i]===T.WALD){wood[i]*=f;if(wood[i]<.06){ter[i]=T.WIESE;wood[i]=0;S.dirty=1}}}
      s.st.h+=take*20}
    if(cnt.bau){s.bau+=cnt.bau*.3*(kn(11)?1.3:1);
      while(s.bau>=1){if(wohnBedarf>s.haeuser&&s.st.h>=3){s.st.h-=3;s.haeuser++;s.bau-=1;S.dirty=1}
        else if(kn(8)&&!s.brunnen&&pop>40&&s.st.h>=4){s.st.h-=4;s.brunnen=true;s.bau-=1;S.dirty=1;log('info',s.name+' gräbt einen Brunnen',s.v,s.id)}
        else if(kn(16)&&s.typ==='stadt'&&!s.mauern&&s.st.h>=10){s.st.h-=10;s.mauern=true;s.bau-=1;S.dirty=1;log('info',s.name+' baut eine Stadtmauer',s.v,s.id,true)}
        else{s.bau=Math.min(s.bau,1);break}}
      if(s.typ==='lager')s.haeuser=Math.ceil(pop/6)}
    if(cnt.toepfer)s.st.p+=cnt.toepfer*.8;
    if(cnt.bergbau){if(gg.kupfer)s.st.k+=cnt.bergbau*.25;if(gg.zinn)s.st.z+=cnt.bergbau*.15;if(gg.eisen&&kn(15))s.st.i+=cnt.bergbau*.25}
    if(cnt.schmied){for(let q=0;q<cnt.schmied;q++){if(kn(15)&&s.st.i>=1&&s.st.h>=3){s.st.i-=1;s.st.h-=3;s.st.w+=1}else if(kn(10)&&s.st.k>=.6&&s.st.z>=.3){s.st.k-=.6;s.st.z-=.3;s.st.b+=1}else if(kn(9)&&s.st.k>=1){s.st.k-=1;s.st.b+=.5}}}
    s.st.b*=.99;s.st.w*=.994;s.st.p*=.995;
    /* Essen */
    if(m===8){const r=(s._fp||0)/Math.max(1,s._fw||0);s.ertrag=s.ertrag?s.ertrag*.5+r*.5:r;s._fp=0;s._fw=0}
    s.st.e*=1-(kn(6)&&s.st.p>pop*.2?.012:.025);
    if(s.st.e>=eat){s.st.e-=eat;s.satt=Math.min(1,s.satt+.1)}
    else{const r=s.st.e/eat;s.st.e=0;s.satt=r;
      const q=Math.pow(1-r,1.5)*.025;for(const p of list){const a=age(p);if(rng()<q*(a<5||a>58?2:1))sterben(p,s,'hu')}
      if(r<.6&&pop>15&&t-(s.hungerLog||-99)>60){const gross=r<.35&&pop>60&&t-(s.hungerChronik||-9999)>360;s.hungerLog=t;if(gross)s.hungerChronik=t;log('krise','Hunger in '+s.name+': der Vorrat ist leer',s.v,s.id,gross)}
      if(r<.5&&pop>30&&rng()<(r<.25?.3:.12))flucht(s,list,tot,kn(18))}
    /* Winter */
    const tp=temp[idx(s.x,s.y)];
    if((m>=11||m<=1)&&tp<.6){const need=pop*.12*(1.2-tp);
      if(kn(0)&&s.st.h>=need)s.st.h-=need;
      else{const f=(1-tp)*(kn(0)?.006:.012)*(kn(3)?.4:1)*(kn(4)||s.typ!=='lager'?.6:1);let n=0;for(const p of list)if(rng()<f){sterben(p,s,'ka');n++}
        if(n>=3&&t-(s.kaelteLog||-99)>24){s.kaelteLog=t;log('krise','Kälte in '+s.name+': '+n+' Menschen erfrieren',s.v,s.id)}}}
    /* Seuchen */
    const dichte=s.typ==='lager'?pop/40:pop/Math.max(1,s.haeuser*6);
    if(!s.krank&&t>s.immun){const p0=.0008*Math.max(0,pop-30)/30*Math.pow(Math.max(.5,dichte),1.5)*(s.brunnen?.3:1)*(kn(7)?1.3:1);
      if(rng()<p0){s.krank=Math.round(R(4,10));s.krankR=R(.02,.06);log('krise','Seuche in '+s.name,s.v,s.id,pop>80&&selten('s'+s.id,600))}}
    if(s.krank>0){const f=s.krankR*(kn(14)?.6:1);for(const p of list){if(p.im>t)continue;const a=age(p);if(rng()<f*(a<5||a>55?1.6:1))sterben(p,s,'kr');else if(rng()<.3)p.im=t+180}
      s.krank--;if(!s.krank)s.immun=t+150}
    /* Paare und Kinder */
    const frei=list.filter(p=>!p.pt&&!tot.has(p.id)&&age(p)>=16&&age(p)<45);
    for(const f of frei){if(f.m||f.pt||rng()>.06)continue;const m2=frei.find(q=>q.m&&!q.pt&&!(q.ma&&q.ma===f.ma));if(m2){f.pt=m2.id;m2.pt=f.id}}
    const enge=dichte>1.3?.5:1;
    for(const f of list){if(f.m||tot.has(f.id))continue;const a=age(f);if(a<16||a>42||!f.pt)continue;const pa=byId.get(f.pt);if(!pa||pa.s!==s.id||tot.has(pa.id))continue;
      if(rng()<.022*s.satt*enge*(agri?1.15:1)){const c={id:S.nextP++,n:nameAus(s.v,2),m:rng()<.5,b:t,ma:f.id,pa:pa.id,pt:0,s:s.id,k:0,j:'kind',h:1,im:0,kids:0,v:s.v};f.kids++;pa.kids++;geborene.push(c);S.cnt.geb=(S.cnt.geb||0)+1}}
    /* Lernen: Kinder von den Eltern, alle ein wenig von allen */
    const schrift=kn(12),lern=schrift?2:1;
    let knowers=new Array(TECH.length).fill(0);for(const p of list)for(let id=0;id<TECH.length;id++)if(has(p.k,id))knowers[id]++;
    for(const p of list){if(tot.has(p.id))continue;const a=age(p);if(a<5)continue;const missing=known&~p.k;if(!missing)continue;
      const mo=byId.get(p.ma),fa=byId.get(p.pa),eltern=(mo?mo.k:0)|(fa?fa.k:0);
      for(let id=0;id<TECH.length;id++){if(!has(missing,id))continue;const pre=TECH[id].pre;let ok=true;for(const q of pre)if(!has(p.k,q)){ok=false;break}if(!ok)continue;
        const pr=a<16?(has(eltern,id)?.05:.012)*lern:.004*lern*knowers[id]/pop+.001;if(rng()<pr)p.k|=1<<id}}
    /* Erfinden bei der Arbeit */
    const gr=1+Math.log(1+pop/40)*.5;
    for(const p of workers){if(tot.has(p.id))continue;
      for(const T0 of TECH){if(has(p.k,T0.id))continue;if(!T0.job.includes(p.j))continue;let ok=true;for(const q of T0.pre)if(!has(p.k,q)){ok=false;break}if(!ok||!T0.need(s))continue;
        if(rng()<T0.p*gr*(schrift?1.5:1)){p.k|=1<<T0.id;erfunden(p,s,T0)}}}
    /* Alter und Gesundheit */
    for(const p of list){if(tot.has(p.id))continue;const a=age(p);
      let q=a<1?.012:a<5?.004:a<15?.0008:.0012+Math.max(0,a-38)**2*.000045;if(kn(14))q*=.8;if(s.brunnen)q*=.9;if(s.satt<.7)q*=1.5;
      if(rng()<q)sterben(p,s,'al');
      p.h=clamp(p.h+(s.satt>.8?.05:-.08)-(s.krank&&p.im<=t?.15:0),0,1)}
    /* Lager wandert, Dorf wird gegründet, Stadt entsteht, Gruppen ziehen fort */
    if(s.typ==='lager'){let pool=0;for(const i of L)pool+=food[i];
      if(kn(5)&&knowers[5]>=3&&m===3){const site=bestSite(s.x,s.y,0,6,true);if(site>=0){s.x=site%W;s.y=(site/W)|0}s.typ='dorf';s.haeuser=Math.ceil(pop/8);S.dirty=1;
        log('gruendung',S.volk[s.v].name+' wird sesshaft: '+s.name+' ist das erste Dorf'+(S.siedl.some(o=>o.v===s.v&&o.typ!=='lager'&&o.id!==s.id)?'':' des Volks'),s.v,s.id,true)}
      else if(pool<eat*5&&t-s.umzug>6){const site=bestSite(s.x,s.y,4,12,false);if(site>=0){s.x=site%W;s.y=(site/W)|0;s.umzug=t;S.dirty=1}}}
    else if(s.typ==='dorf'&&pop>=150&&(kn(12)||kn(16)||kn(10))){s.typ='stadt';S.dirty=1;log('gruendung',s.name+' ist jetzt eine Stadt mit '+pop+' Menschen',s.v,s.id,true)}
    if(pop<8&&S.t-s.gr>24){let best=null,bd=22;for(const o of S.siedl){if(o===s||o.v!==s.v||!o.pop)continue;const d=Math.hypot(o.x-s.x,o.y-s.y);if(d<bd&&landWeg(s.x,s.y,o.x,o.y,kn(18))){bd=d;best=o}}
      if(best){for(const p of list)if(!tot.has(p.id))p.s=best.id;for(const k in s.st){best.st[k]+=s.st[k];s.st[k]=0}return}}
    const maxPop=s.typ==='lager'?45:s.typ==='dorf'?160:700;
    if(pop>maxPop&&rng()<(s.typ==='dorf'&&pop<220?.02:.08))abspalten(s,list,tot,kn(18));
  }

  function erfunden(p,s,T0){const v=s.v,welt=has(S.kennt,T0.id),volk=S.siedl.some(o=>o.v===v&&o.id!==s.id&&has(o.known,T0.id));s.known|=1<<T0.id;
    if(!welt){S.kennt|=1<<T0.id;if(S.erf[T0.id]==null)S.erf[T0.id]=S.t;log('erfindung','Jahr '+jahr()+': '+p.n+' aus '+s.name+' erfindet '+T0.name+'. '+T0.text[0].toUpperCase()+T0.text.slice(1)+'.',v,s.id,true)}
    else if(!volk&&!S.siedl.some(o=>o.v===v&&has(o.known,T0.id)&&o.id!==s.id))log('erfindung',p.n+' aus '+s.name+' erfindet '+T0.name+' ganz neu, ohne von den anderen zu wissen',v,s.id,true)}

  /* Bei Hunger ziehen Familien zu Verwandten in eine satte Siedlung oder suchen neues Land */
  function flucht(s,list,tot,boote){let ziel=null,bd=26;for(const o of S.siedl){if(o===s||o.v!==s.v||o.satt<.85||!o.pop)continue;const d=Math.hypot(o.x-s.x,o.y-s.y);if(d<bd&&landWeg(s.x,s.y,o.x,o.y,boote)){bd=d;ziel=o}}
    if(!ziel){abspalten(s,list,tot,boote,true);return}
    let n=0;for(const p of list){if(tot.has(p.id)||p.s!==s.id)continue;if(hash(p.pt?Math.min(p.id,p.pt):p.ma||p.id,S.t,seed+1)<.3){p.s=ziel.id;n++}}
    if(n>=5)log('krise',n+' Menschen fliehen vor dem Hunger aus '+s.name+' nach '+ziel.name,s.v,s.id)}
  function abspalten(s,list,tot,boote,not){
    const site=bestSite(s.x,s.y,6,(boote?22:15)+(not?10:0),s.typ!=='lager');if(site<0)return;
    const key=p=>{const a=age(p);if(a<14&&p.ma)return Math.min(p.ma,(list.find(q=>q.id===p.ma)||{pt:p.ma}).pt||p.ma);return p.pt?Math.min(p.id,p.pt):p.id};
    const go=[];for(const p of list){if(tot.has(p.id))continue;if(hash(key(p),S.t,seed)<.3)go.push(p)}
    if(go.length<(not?15:10))return;
    const ns=neueSiedlung(s.v,site%W,(site/W)|0,s.typ==='lager'?'lager':'dorf');
    const share=go.length/list.length;for(const k in s.st){ns.st[k]=s.st[k]*share;s.st[k]-=ns.st[k]}
    ns.haeuser=ns.typ==='lager'?0:Math.ceil(go.length/8);
    for(const p of go)p.s=ns.id;S.dirty=1;
    log('gruendung',go.length+' Menschen aus '+s.name+(not?' fliehen vor dem Hunger und gründen ':' ziehen fort und gründen ')+(ns.typ==='lager'?'ein neues Lager':'das Dorf '+ns.name),s.v,ns.id,ns.typ!=='lager')}

  /* Stirbt die Menschheit ganz aus, landen nach einer Weile Fremde mit Booten an der Küste */
  function einwanderer(){if(S.leerSeit==null){S.leerSeit=S.t;return}if(S.t-S.leerSeit<120)return;S.leerSeit=null;
    let best=-1,bs=-1e9;for(let y=4;y<H-4;y+=2)for(let x=4;x<W-4;x+=2){const i=idx(x,y);if(!(nahWasser[i]&4))continue;const sc=siteScore(i,true)+hash(i,S.t,seed)*3;if(sc>bs){bs=sc;best=i}}
    if(best<0)return;const v=S.volk.length;S.volk.push({id:v,name:'Fremde vom Meer'+(v>4?' '+(v-3):''),farbe:FARBEN[v%FARBEN.length]});
    const s=neueSiedlung(v,best%W,(best/W)|0,'lager');const k=(1<<0)|(1<<1)|(1<<18);
    for(let c=0;c<7;c++){const f=neuerMensch(v,s.id,S.t-R(17,30)*12,false),m=neuerMensch(v,s.id,S.t-R(18,34)*12,true);f.pt=m.id;m.pt=f.id;f.k=k;m.k=k;if(rng()<.6){const ch=neuerMensch(v,s.id,S.t-R(1,10)*12,rng()<.5,f.id,m.id);f.kids++;m.kids++}}
    S.dirty=1;log('gruendung','Jahr '+jahr()+': Nach Jahren ohne Menschen landen Fremde mit Booten an der Küste und gründen '+s.name,v,s.id,true)}

  /* ---------- Ein Jahr: Wetter, Handel, Krieg, Wissen, Statistik ---------- */
  function neuesJahr(){
    const y=jahr();
    S.regen=clamp(.75+rng()*.5+(rng()<.08?-.4:0),.3,1.3);
    if(S.regen<.6&&S.siedl.some(s=>s.typ!=='lager'))log('krise','Jahr '+y+': eine Dürre, die Felder vertrocknen',-1,-1,S.regen<.45);
    /* Kontakte */
    const L=S.siedl;S.wege=[];
    for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const A=L[a],B=L[b],d=Math.hypot(A.x-B.x,A.y-B.y);
      const boote=has(A.known,18)||has(B.known,18),rad=has(A.known,11)||has(B.known,11);
      const reach=(A.typ==='lager'&&B.typ==='lager'?11:15)*(rad?1.4:1)*(boote?1.3:1);if(d>reach)continue;if(!landWeg(A.x,A.y,B.x,B.y,boote))continue;
      const key=A.id+'-'+B.id,gleich=A.v===B.v;let r=S.rel[key]??(gleich?.5:0);
      const not=(A.satt<.75||A.wald<5)||(B.satt<.75||B.wald<5);
      if(!gleich&&not)r-=.12;const krieg=!gleich&&not&&r<0&&rng()<.15;
      if(krieg){const sa=A.pop*(1+A.st.b/Math.max(1,A.pop)*.6+A.st.w/Math.max(1,A.pop))*(A.mauern?1.5:1),sb=B.pop*(1+B.st.b/Math.max(1,B.pop)*.6+B.st.w/Math.max(1,B.pop))*(B.mauern?1.5:1);
        const [at,de]=sa>=sb?[A,B]:[B,A];const ratio=Math.min(sa,sb)/Math.max(sa,sb);
        const verl=Math.round(de.pop*R(.05,.15)*(de.mauern?.5:1)),va=Math.round(at.pop*R(.01,.05)*(1+ratio));
        toeten(de,verl,'kg');toeten(at,va,'kg');const beute=de.st.e*.4;de.st.e-=beute;at.st.e+=beute;de.raidT=S.t;at.raidT=S.t;r-=.5;
        const vk=Math.min(at.v,de.v)+'-'+Math.max(at.v,de.v),neu=S.t-(S.kriege[vk]||-9999)>240;S.kriege[vk]=S.t;
        if(neu)log('krieg','Krieg: '+S.volk[at.v].name+' überfallen '+de.name+' ('+S.volk[de.v].name+'), '+verl+' Tote',at.v,de.id,true);
        else log('krieg',at.name+' überfällt '+de.name+': '+verl+' Tote, die Vorräte werden geraubt',at.v,de.id,false)}
      if(!krieg&&r>-.2){
        const alt=r;r=Math.min(1,r+.08);if(!gleich&&alt<.5&&r>=.5&&selten('f'+Math.min(A.v,B.v)+'-'+Math.max(A.v,B.v),3600))log('info','Frieden: '+S.volk[A.v].name+' und '+S.volk[B.v].name+' handeln miteinander',A.v,A.id,true);S.wege.push([A.id,B.id,gleich?1:2]);
        /* Wissen wandert mit dem Handel */
        tausch(A,B,rad);tausch(B,A,rad);
        if((A.krank&&!B.krank&&S.t>B.immun)||(B.krank&&!A.krank&&S.t>A.immun)){const z=A.krank?B:A;if(rng()<.3){z.krank=Math.round(R(3,8));z.krankR=R(.02,.05);log('krise','Händler bringen die Seuche nach '+z.name,z.v,z.id)}}
        /* Erz gegen Essen */
        for(const q of['k','i']){if(A.st[q]>3&&B.st[q]<1){const m=A.st[q]*.25;A.st[q]-=m;B.st[q]+=m}else if(B.st[q]>3&&A.st[q]<1){const m=B.st[q]*.25;B.st[q]-=m;A.st[q]+=m}}
        if(A.st.z>2&&!B.res?.zinn){const m=A.st.z*.3;A.st.z-=m;B.st.z+=m}if(B.st.z>2&&!A.res?.zinn){const m=B.st.z*.3;B.st.z-=m;A.st.z+=m}
        if(A.st.e>B.st.e*3&&B.satt<.9){const m=A.st.e*.1;A.st.e-=m;B.st.e+=m}else if(B.st.e>A.st.e*3&&A.satt<.9){const m=B.st.e*.1;B.st.e-=m;A.st.e+=m}}
      S.rel[key]=r}
    /* Wissen der Welt, verlorenes Wissen */
    let k=0;const byV={};for(const p of S.pp){k|=p.k;byV[p.v]=(byV[p.v]||0)|p.k}
    for(const s of S.siedl)if(has(s.known,12))k|=s.known;
    const lost=S.kennt&~k;for(let id=0;id<TECH.length;id++)if(has(lost,id)){S.verloren|=1<<id;log('verlust','Jahr '+y+': '+TECH[id].name+' ist vergessen. Niemand lebt mehr, der es kann',-1,-1,true)}
    S.kennt=k;
    for(const s of S.siedl)if(s.typ!=='lager'&&!has(s.known,12)){}
    /* Statistik */
    const per=S.volk.map(()=>0),sied=S.volk.map(()=>0);for(const p of S.pp)per[p.v]++;for(const s of S.siedl)sied[s.v]++;
    S.hist.push({y,n:S.pp.length,v:per,s:sied,k:S.volk.map(v=>bitcount(byV[v.id]||0))});
    if(S.hist.length>1200){S.hist=S.hist.filter((h,i)=>i%2===0||i>S.hist.length-200)}
    for(const s of S.siedl)if(has(s.known,12))s.schrift=true;
  }
  function tausch(A,B,rad){const neu=A.known&~B.known;if(!neu)return;const pr=(has(A.known,12)?.5:.3)*(rad?1.2:1);
    const ad=S.pp.filter(p=>p.s===B.id&&age(p)>=14);if(!ad.length)return;
    for(let id=0;id<TECH.length;id++){if(!has(neu,id))continue;if(rng()<pr){const p=ad[Math.floor(rng()*ad.length)];let ok=true;for(const q of TECH[id].pre)if(!has(p.k,q))ok=false;if(!ok)continue;p.k|=1<<id;B.known|=1<<id;
      if(A.v!==B.v&&!S.siedl.some(o=>o.v===B.v&&o.id!==B.id&&has(o.known,id)))log('erfindung',S.volk[B.v].name+' lernt '+TECH[id].name+' von '+S.volk[A.v].name,B.v,B.id,true)}}}
  function toeten(s,n,grund){const list=S.pp.filter(p=>p.s===s.id);let k=0;const dead=new Set();for(let q=0;q<n&&list.length;q++){const i=Math.floor(rng()*list.length);dead.add(list[i].id);list.splice(i,1);k++}
    if(!k)return;for(const p of S.pp)if(dead.has(p.pt))p.pt=0;S.pp=S.pp.filter(p=>!dead.has(p.id));s.tote[grund]=(s.tote[grund]||0)+k}
  const bitcount=k=>{let c=0;while(k){c+=k&1;k>>>=1}return c};

  /* ---------- Natur wächst nach ---------- */
  function nachwachsen(m){const sf=SEAS[m]*Math.min(1.1,S.regen+.1);
    for(let i=0;i<N;i++){const c=cap[i]*sf;if(field[i])food[i]=0;else if(food[i]<c)food[i]+=(c-food[i])*.1;
      const t=ter[i];if(t===T.WALD){if(wood[i]<1)wood[i]=Math.min(1,wood[i]+.0025)}
      else if(t===T.WIESE&&orig[i]===T.WALD&&!field[i]){wood[i]+=.0012;if(wood[i]>.35){ter[i]=T.WALD;S.dirty=1}}
      if(!field[i]&&fert[i]<fert0[i])fert[i]=Math.min(fert0[i],fert[i]+.0025)}}

  /* ---------- Probleme einer Siedlung, für den Lagebericht ---------- */
  function probleme(s){const out=[],t=S.t,pop=s.pop||0;if(!pop)return out;const kn=id=>has(s.known,id);
    if(s.krank>0)out.push({w:3,titel:'Seuche',text:'Noch etwa '+s.krank+' Monate. Bisher '+Math.round(s.tote.kr)+' Tote'+(s.brunnen?'':', das Wasser ist ungefiltert')+'.'});
    if(s.satt<.9||s.tote.hu>1)out.push({w:s.satt<.5?3:2,titel:'Hunger',text:s.satt<.5?'Der Vorrat ist leer, Menschen verhungern.':'Das Essen wird knapp'+(s.tote.hu>1?', '+Math.round(s.tote.hu)+' Hungertote zuletzt':'')+'.'});
    if(s.letzteErnte>=0&&s.letzteErnte<(pop*.85)*12*.6&&s.typ!=='lager')out.push({w:2,titel:'Schlechte Ernte',text:'Die letzte Ernte reicht nur für '+Math.max(1,Math.round(s.letzteErnte/(pop*.85)))+' Monate.'});
    const holzJahr=pop*.4*12;if(s.wald<holzJahr/40*3&&(kn(0)||s.typ!=='lager'))out.push({w:s.wald<holzJahr/40?2:1,titel:'Holz wird knapp',text:'Der Wald in der Nähe ist '+(s.wald<1?'fast weg':'stark geschrumpft')+'. Holz braucht man für Feuer, Häuser'+(kn(15)?' und Öfen':'')+'.'});
    if(s.tote.ka>1)out.push({w:2,titel:'Kälte',text:Math.round(s.tote.ka)+' Menschen sind zuletzt erfroren'+(kn(0)?', es fehlt Brennholz':', ohne Feuer')+'.'});
    const dichte=s.typ==='lager'?pop/40:pop/Math.max(1,s.haeuser*6);if(dichte>1.3)out.push({w:1,titel:'Zu eng',text:'Zu wenige Häuser, die Menschen leben dicht gedrängt. Das fördert Seuchen.'});
    if(t-s.raidT<36)out.push({w:2,titel:'Überfall',text:'Vor '+Math.max(1,Math.round((t-s.raidT)/12))+' Jahren überfallen'+(s.mauern?', die Mauer hat geholfen':'')+'.'});
    if((s.feldN||0)>3&&(s.feldF||1)<.3)out.push({w:1,titel:'Boden ausgelaugt',text:'Die Felder bringen kaum noch etwas'+(kn(7)?'':', es fehlt Dünger')+'.'});
    return out.sort((a,b)=>b.w-a.w)}

  /* ---------- Eingriffe von außen ---------- */
  function eingriff(art,sid,arg){const s=S.siedl.find(x=>x.id===sid);if(!s)return false;const L=tiles(s);S.eingriffe++;
    if(art==='regen'){for(const i of L){fert[i]=Math.min(1,Math.max(fert[i],fert0[i])+.15);food[i]=cap[i]}if(s.ernte)s.ernte*=1.4;log('eingriff','Eingriff: Regen über '+s.name,s.v,s.id,true)}
    else if(art==='heilen'){s.krank=0;s.immun=S.t+120;for(const p of S.pp)if(p.s===s.id)p.h=Math.max(p.h,.8);log('eingriff','Eingriff: Die Seuche in '+s.name+' verschwindet',s.v,s.id,true)}
    else if(art==='wald'){for(const i of L)if(orig[i]===T.WALD&&!field[i]){ter[i]=T.WALD;wood[i]=Math.max(wood[i],.8)}S.dirty=1;log('eingriff','Eingriff: Der Wald um '+s.name+' wächst nach',s.v,s.id,true)}
    else if(art==='wissen'){const T0=TECH[arg];if(!T0)return false;const ad=S.pp.filter(p=>p.s===s.id&&age(p)>=16).slice(0,4);for(const p of ad){for(const q of T0.pre)p.k|=1<<q;p.k|=1<<T0.id}s.known|=1<<T0.id;S.kennt|=1<<T0.id;if(S.erf[T0.id]==null)S.erf[T0.id]=S.t;
      log('eingriff','Eingriff: '+s.name+' bekommt das Wissen „'+T0.name+'“ geschenkt',s.v,s.id,true)}
    else return false;
    return true}

  /* ---------- Auswertung ---------- */
  function volkInfo(v){let n=0,k=0;const sied=[];for(const s of S.siedl)if(s.v===v){sied.push(s);n+=s.pop;k|=s.known}
    let prob=[];for(const s of sied)for(const p of probleme(s))prob.push(Object.assign({s:s.id,ort:s.name},p));prob.sort((a,b)=>b.w-a.w);
    return{id:v,name:S.volk[v].name,farbe:S.volk[v].farbe,n,sied,k,zeit:zeitalter(k),prob}}
  function stats(){let k=0;for(const s of S.siedl)k|=s.known;return{jahr:jahr(),monat:monat(),n:S.pp.length,siedl:S.siedl.length,staedte:S.siedl.filter(s=>s.typ==='stadt').length,doerfer:S.siedl.filter(s=>s.typ==='dorf').length,kennt:k,zeit:zeitalter(k),voelker:S.volk.map(v=>volkInfo(v.id)).filter(v=>v.n>0).length}}

  /* ---------- Speichern ---------- */
  const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function enc(arr){const u=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);let s='';for(let i=0;i<u.length;i+=3){const a=u[i],b=u[i+1],c=u[i+2],n=(a<<16)|((b||0)<<8)|(c||0);s+=B64[n>>18&63]+B64[n>>12&63]+(i+1<u.length?B64[n>>6&63]:'=')+(i+2<u.length?B64[n&63]:'=')}return s}
  function dec(s,Typed){const L=s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0),u=new Uint8Array(L);let o=0;const v=c=>B64.indexOf(c);
    for(let i=0;i<s.length;i+=4){const n=(v(s[i])<<18)|(v(s[i+1])<<12)|((v(s[i+2])&63)<<6)|(v(s[i+3])&63);u[o++]=n>>16&255;if(o<L)u[o++]=n>>8&255;if(o<L)u[o++]=n&255}
    return new Typed(u.buffer)}
  function serialize(){return JSON.parse(JSON.stringify({v:VERSION,seed,rng:rng.get(),S:Object.assign({},S,{dirty:0}),ter:enc(ter),wood:enc(wood),food:enc(food),fert:enc(fert),field:enc(field)}))}
  if(saved){if(saved.v!==VERSION)throw new Error('Gespeicherter Stand passt nicht zu dieser Version');
    S=saved.S;S.dirty=1;rng.set(saved.rng);ter.set(dec(saved.ter,Uint8Array));wood.set(dec(saved.wood,Float32Array));food.set(dec(saved.food,Float32Array));fert.set(dec(saved.fert,Float32Array));field.set(dec(saved.field,Int16Array));
    for(const s of S.siedl)s.res=gegend(s)}
  else{start();for(const s of S.siedl)s.res=gegend(s)}

  function digest(){let h=S.t*31+S.pp.length;for(const p of S.pp)h=(h*31+p.id*7+p.k+(p.s<<3))|0;for(const s of S.siedl)h=(h*31+Math.round(s.st.e*100)+s.x*7+s.y)|0;for(let i=0;i<N;i+=7)h=(h*31+Math.round(food[i]*1000)+ter[i])|0;return(h>>>0).toString(16)+':'+rng.get()}
  function person(id){return S.pp.find(p=>p.id===id)||null}

  return{W,H,N,T,TNAME,RES,TECH,ZUKUNFT,ter,wood,food,fert,field,res,elev,temp,orig,nahWasser,
    step,stats,volkInfo,probleme,eingriff,serialize,digest,person,age,zeitalter,has,jahr,monat,
    fork:()=>createWelt(null,serialize()),get S(){return S}}}

const api={createWelt,VERSION,W,H,TECH,ZUKUNFT,TNAME,has,zeitalter};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Menschheit=api;
})(typeof self!=='undefined'?self:this);
