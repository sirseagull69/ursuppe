/* Ursuppe – Simulationskern.
   Kein DOM, kein Math.random: jede Welt hat ihren eigenen Zufallsgenerator mit Startnummer.
   Gleiche Startnummer + gleiche Bedingungen = exakt derselbe Verlauf. Läuft im Browser und in Node. */
(function(root){
const W=256,H=160,NI=15,NO=4,CAP=220,DAY=60,LR=.4,TAU=Math.PI*2;
const DEFAULTS={seed:1,instinct:true,start:40,bushes:52,regrow:1,mut:1,cost:1,hunt:true};
const RANGE={size:[.6,1.6],speed:[.5,1.7],sight:[.3,1.6],diet:[0,1],life:[.5,3]};
const N1=['Bru','Mi','Hil','Fen','Ka','Lo','Ru','Ta','Ni','Pip','Mo','Wim','Zu','Eli','Os','Ju','Fri','Gre','Ha','Ole'];
const N2=['no','ra','de','ni','li','bo','ka','mo','sel','da','tz','x','la','rik','ne','to'];
const COLS=['t','tag','wesen','jaeger','geburten','verhungert','alter','gefressen','groesse','tempo','sicht','fleischanteil','gehirn','lebensdauer'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  return(hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v}
const fbm=(x,y)=>vn(x,y)*.6+vn(x*2.1,y*2.1)*.28+vn(x*4.3,y*4.3)*.12;
function makeRng(seed){let s=seed>>>0;const f=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
  f.get=()=>s;f.set=v=>{s=v|0};return f}

function createWorld(cfg,saved){
  const hm=new Float32Array(W*H),rng=makeRng(1);let S=null,grid=[],GW=0,GH=0;const CELL=32;
  const rnd=(a,b)=>b===undefined?rng()*a:a+rng()*(b-a),gauss=()=>(rng()+rng()+rng()-1.5)*2,pick=a=>a[(rng()*a.length)|0];
  const day=()=>Math.floor(S.t/DAY)+1,maxE=g=>100*g.size*g.size,name=()=>pick(N1)+pick(N2);
  const isLand=(x,y)=>x>3&&y>5&&x<W-3&&y<H-2&&hm[(x|0)+(y|0)*W]>.485;
  function log(text){S.log.unshift({d:day(),text});if(S.log.length>60)S.log.length=60}
  function fillMap(){const[sx,sy]=S.map;let land=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const ex=Math.abs(x/W-.5)*2,ey=Math.abs(y/H-.5)*2,h=fbm(x*.021+sx,y*.03+sy)-Math.pow(Math.max(ex,ey),5)*.25;hm[x+y*W]=h;if(h>.505)land++}
    return land/(W*H)}
  function spot(){for(let i=0;i<400;i++){const x=rnd(8,W-8),y=rnd(12,H-6);if(hm[(x|0)+(y|0)*W]>.53)return[x,y]}return[W/2,H/2]}

  function genome(){
    const h=6,s=S.cfg.instinct?.12:.6,g={size:rnd(.85,1.15),speed:rnd(.8,1.2),sight:rnd(.7,1.1),diet:rnd(0,.22),life:rnd(.85,1.15),hue:rnd(360),h,w1:[],b1:[],w2:[],b2:[]};
    for(let i=0;i<h*NI;i++)g.w1.push(gauss()*s);for(let i=0;i<h;i++)g.b1.push(gauss()*s*.5);
    for(let i=0;i<h*NO;i++)g.w2.push(gauss()*s);for(let i=0;i<NO;i++)g.b2.push(gauss()*s*.5);
    if(S.cfg.instinct){g.w1[1]=2.2;g.w2[0]=1.6;g.w1[NI+12]=2.5;g.w2[NO]=1.5;g.b2[1]=.9;g.b2[2]=.6}
    return g}
  function mutate(p){
    const m=S.cfg.mut,g={size:p.size,speed:p.speed,sight:p.sight,diet:p.diet,life:p.life,hue:(p.hue+gauss()*7*m+360)%360,h:p.h,w1:p.w1.slice(),b1:p.b1.slice(),w2:p.w2.slice(),b2:p.b2.slice()};
    for(const k of['size','speed','sight','life'])g[k]=clamp(g[k]*(1+gauss()*.05*m),RANGE[k][0],RANGE[k][1]);
    g.diet=clamp(g.diet+gauss()*.04*m,0,1);
    const mw=a=>{for(let i=0;i<a.length;i++){a[i]+=gauss()*.08*m;if(rng()<.03*m)a[i]+=gauss()*.6}};
    mw(g.w1);mw(g.b1);mw(g.w2);mw(g.b2);
    if(rng()<.04*m&&g.h<12){g.h++;for(let i=0;i<NI;i++)g.w1.push(gauss()*.1);g.b1.push(0);for(let i=0;i<NO;i++)g.w2.push(gauss()*.1)}
    else if(rng()<.03*m&&g.h>2){const j=(rng()*g.h)|0;g.w1.splice(j*NI,NI);g.b1.splice(j,1);g.w2.splice(j*NO,NO);g.h--}
    return g}
  const runtime=c=>{c.in=new Float32Array(NI);c.hid=new Float32Array(12);c.out=new Float32Array(NO);c.r=3.5*c.g.size*(.55+.45*c.grow);return c};
  function make(g,x,y,par){
    const c=runtime({id:S.nextId++,name:name(),clan:par?par.clan:null,gen:par?par.gen+1:1,g,x,y,a:rnd(TAU),e:0,age:0,life:160*g.life*rnd(.9,1.1),cd:0,rcd:6*g.life,kids:0,kills:0,ph:0,v:0,hit:0,ate:0,fresh:0,grow:par?0:1,pname:par?par.name:'',mem:0,act:''});
    if(!c.clan)c.clan=c.name;c.e=maxE(g)*.6;
    const cl=S.clans[c.clan]||(S.clans[c.clan]={n:0,peak:0,dom:false,hue:g.hue});cl.n++;if(cl.n>cl.peak)cl.peak=cl.n;
    if(c.gen>S.rec.gen){S.rec.gen=c.gen;if([5,10,25,50,100,200,400,800,1600].includes(c.gen))log('Generation '+c.gen+' erreicht: '+c.name+' aus der Sippe '+c.clan)}
    if(g.h>S.rec.brain){S.rec.brain=g.h;log('Größtes Gehirn bisher: '+g.h+' Zellen bei '+c.name)}
    if(g.diet>=.5&&!S.rec.carn){S.rec.carn=true;log('Erster Fleischfresser geboren: '+c.name)}
    S.cr.push(c);return c}
  function die(c,why,by){
    if(c.dead)return;c.dead=true;const cl=S.clans[c.clan];cl.n--;S.cnt[why]++;S.dead++;
    S.meat.push({x:c.x,y:c.y,e:maxE(c.g)*(by?.5:.25),t:45});
    if(why==='alt'&&c.age>S.rec.old+20){S.rec.old=c.age;log(c.name+' stirbt als bisher ältestes Wesen mit '+Math.round(c.age/LR/DAY)+' Tagen')}
    if(by){by.kills++;if(!S.rec.kill){S.rec.kill=true;log('Erster Jagderfolg: '+by.name+' reißt '+c.name)}}
    if(cl.n===0&&cl.peak>=10)log('Die Sippe '+c.clan+' ist ausgestorben (einst '+cl.peak+' Wesen)')}
  function put(I,o,found,dx,dy,d2,sr,ca,sa){if(!found){I[o]=I[o+1]=I[o+2]=0;return}const d=Math.sqrt(d2)||1;I[o]=(dx*ca+dy*sa)/d;I[o+1]=(dy*ca-dx*sa)/d;I[o+2]=1-d/sr}
  function buildGrid(){GW=Math.ceil(W/CELL);GH=Math.ceil(H/CELL);grid=[];for(let i=0;i<GW*GH;i++)grid.push([]);for(const c of S.cr)grid[clamp((c.x/CELL)|0,0,GW-1)+clamp((c.y/CELL)|0,0,GH-1)*GW].push(c)}

  function step(dt){
    S.t+=dt;const L=dt*LR,cfg=S.cfg;
    for(const b of S.bush){if(b.tmp)continue;if(b.n<4){b.t-=L*cfg.regrow;if(b.t<=0){b.n++;b.t=rnd(5,8)}}}
    for(let i=S.meat.length-1;i>=0;i--){const m=S.meat[i];m.t-=L;if(m.t<=0||m.e<=0)S.meat.splice(i,1)}
    for(let i=S.bush.length-1;i>=0;i--)if(S.bush[i].tmp&&S.bush[i].n<=0)S.bush.splice(i,1);
    buildGrid();const born=[];
    for(const c of S.cr){
      if(c.dead)continue;const g=c.g,I=c.in,sr=14+g.sight*26,ca=Math.cos(c.a),sa=Math.sin(c.a);
      let bd=sr*sr,bx=0,by=0,nb=null;
      for(const b of S.bush){if(b.n<=0)continue;const dx=b.x-c.x,dy=b.y-c.y,d=dx*dx+dy*dy;if(d<bd){bd=d;bx=dx;by=dy;nb=b}}
      put(I,0,nb,bx,by,bd,sr,ca,sa);
      let md=sr*sr,mx=0,my=0,nm=null;
      for(const m of S.meat){const dx=m.x-c.x,dy=m.y-c.y,d=dx*dx+dy*dy;if(d<md){md=d;mx=dx;my=dy;nm=m}}
      put(I,3,nm,mx,my,md,sr,ca,sa);
      let od=sr*sr,ox=0,oy=0,no=null;const gx=clamp((c.x/CELL)|0,0,GW-1),gy=clamp((c.y/CELL)|0,0,GH-1);
      for(let yy=Math.max(0,gy-2);yy<=Math.min(GH-1,gy+2);yy++)for(let xx=Math.max(0,gx-2);xx<=Math.min(GW-1,gx+2);xx++)
        for(const o of grid[xx+yy*GW]){if(o===c||o.dead)continue;const dx=o.x-c.x,dy=o.y-c.y,d=dx*dx+dy*dy;if(d<od){od=d;ox=dx;oy=dy;no=o}}
      put(I,6,no,ox,oy,od,sr,ca,sa);I[9]=no?Math.tanh((no.g.size-g.size)*3):0;I[10]=no?no.g.diet:0;
      const me=maxE(g);I[11]=c.e/me;I[12]=isLand(c.x+ca*(3+c.r),c.y+sa*(3+c.r))?0:1;I[13]=1;I[14]=c.mem;
      const Hd=c.hid,O=c.out,h=g.h;
      for(let j=0;j<h;j++){let s=g.b1[j];const o=j*NI;for(let i=0;i<NI;i++)s+=g.w1[o+i]*I[i];Hd[j]=Math.tanh(s)}
      for(let k=0;k<NO;k++){let s=g.b2[k];for(let j=0;j<h;j++)s+=g.w2[j*NO+k]*Hd[j];O[k]=Math.tanh(s)}
      c.mem=O[3];c.a+=O[0]*4*dt;
      if(c.grow<1)c.grow=Math.min(1,c.grow+L/8);c.r=3.5*g.size*(.55+.45*c.grow);
      const vq=(O[1]+1)/2*g.speed,v=vq*22;c.v=v;
      const nx=c.x+Math.cos(c.a)*v*dt,ny=c.y+Math.sin(c.a)*v*dt;
      if(isLand(nx,ny)){c.x=nx;c.y=ny;c.ph+=v*dt*.7}else c.v=0;
      c.e-=L*cfg.cost*(.7*g.size*g.size+.9*g.size*g.size*vq*vq+.01*sr+.05*h);
      c.cd-=dt;c.rcd-=L;c.hit-=dt;c.ate-=dt;c.fresh-=dt;c.age+=L;c.act=c.v<2?'ruht':'unterwegs';
      if(O[2]>0&&c.cd<=0){
        const reach=4+3*g.size,
          eatB=()=>{if(nb&&bd<reach*reach&&g.diet<.95){nb.n--;c.e+=25*(1-Math.pow(g.diet,1.5));c.cd=.5;c.ate=.7;c.act='frisst Beeren';return true}},
          eatM=()=>{if(nm&&md<reach*reach&&g.diet>.05){const ch=Math.min(20,nm.e);nm.e-=ch;c.e+=ch*Math.pow(g.diet,.7);c.cd=.5;c.ate=.7;c.act='frisst Fleisch';return true}},
          hitO=()=>{if(cfg.hunt&&no&&g.diet>.15&&od<(c.r+no.r+1)*(c.r+no.r+1)){no.e-=40*g.size*Math.pow(g.diet,.7);no.hit=.6;c.cd=.6;c.act='greift an';if(no.e<=0)die(no,'gefressen',c);return true}};
        if(g.diet>=.5){hitO()||eatM()||eatB()}else{eatB()||eatM()||hitO()}
      }
      if(c.hit>0)c.act='wird angegriffen';
      if(c.e>me)c.e=me;
      if(c.e<=0)die(c,'verhungert');else if(c.age>c.life)die(c,'alt');
      else if(c.e>.7*me&&c.age>8*g.size*g.life*g.life&&c.rcd<=0&&S.cr.length+born.length<CAP){
        const ce=c.e*.3;c.e-=ce+5;c.rcd=6*g.life;c.kids++;const a=rnd(TAU);let x=c.x+Math.cos(a)*5,y=c.y+Math.sin(a)*5;if(!isLand(x,y)){x=c.x;y=c.y}
        born.push([mutate(g),x,y,c,ce])}
    }
    for(const[g,x,y,p,ce]of born){const k=make(g,x,y,p);k.e=Math.min(ce,maxE(g));k.fresh=1.2;S.cnt.geburt++}
    if(S.dead){S.cr=S.cr.filter(c=>!c.dead);S.dead=0}
    S.floorT-=dt;
    if(S.cr.length<12&&S.floorT<=0){S.floorT=1;const[x,y]=spot(),src=S.cr.length&&rng()<.5?mutate(S.cr[(rng()*S.cr.length)|0].g):genome();make(src,x,y,null);
      if(!S.rec.immi){S.rec.immi=true;log('Die Welt ist fast leer, neue Wesen wandern ein')}}
    S.sampT-=dt;if(S.sampT<=0){S.sampT=12;sample()}
    S.snapT-=dt;
    if(S.snapT<=0){S.snapT=150;const a=stats().avg,v=[a.size,a.speed,a.sight,a.diet*2,a.h/6,a.life];S.snaps.push(v);if(S.snaps.length>12)S.snaps.shift();
      const o=S.snaps[Math.max(0,S.snaps.length-6)];let d=0;for(let i=0;i<v.length;i++)d+=Math.abs(v[i]-o[i]);S.novelty=d}
  }
  function sample(){
    const st=stats(),a=st.avg,n=st.n,k=S.cnt,r4=v=>Math.round(v*1e4)/1e4;
    S.data.push([Math.round(S.t),st.day,n,st.carn,k.geburt,k.verhungert,k.alt,k.gefressen,r4(a.size),r4(a.speed),r4(a.sight),r4(a.diet),r4(a.h),r4(a.life)]);
    S.cnt={geburt:0,verhungert:0,alt:0,gefressen:0};
    if(S.data.length>3000)S.data=S.data.filter((_,i)=>i%2===1);
    if(n>S.rec.pop){S.rec.pop=n;for(const m of[100,150,200])if(n>=m&&!S.rec['p'+m]){S.rec['p'+m]=true;log(m+' Wesen leben gleichzeitig')}}
    if(n>20)for(const key in S.clans){const cl=S.clans[key];if(!cl.dom&&cl.n>n*.5){cl.dom=true;log('Die Sippe '+key+' stellt mehr als die Hälfte aller Wesen')}if(cl.n<=0&&cl.peak<10)delete S.clans[key]}
  }
  function stats(){const n=S.cr.length,a={size:0,speed:0,sight:0,diet:0,h:0,life:0};let carn=0,maxGen=0;
    for(const c of S.cr){a.size+=c.g.size;a.speed+=c.g.speed;a.sight+=c.g.sight;a.diet+=c.g.diet;a.h+=c.g.h;a.life+=c.g.life;if(c.g.diet>=.5)carn++;if(c.gen>maxGen)maxGen=c.gen}
    if(n)for(const k in a)a[k]/=n;return{n,carn,maxGen,avg:a,day:day()}}
  function drop(x,y){if(!isLand(x,y))return false;S.bush.push({x,y,n:4,t:0,tmp:true});return true}
  function setCfg(k,v,label){if(S.cfg[k]===v)return;S.cfg[k]=v;if(label)log('Eingriff: '+label)}
  function serialize(){
    return{v:2,cfg:S.cfg,map:S.map,rng:rng.get(),t:S.t,nextId:S.nextId,log:S.log,data:S.data,snaps:S.snaps,clans:S.clans,rec:S.rec,cnt:S.cnt,novelty:S.novelty,floorT:S.floorT,sampT:S.sampT,snapT:S.snapT,bush:S.bush,meat:S.meat,
      cr:S.cr.map(c=>({id:c.id,name:c.name,clan:c.clan,gen:c.gen,g:c.g,x:c.x,y:c.y,a:c.a,e:c.e,age:c.age,life:c.life,cd:c.cd,rcd:c.rcd,kids:c.kids,kills:c.kills,ph:c.ph,v:c.v,hit:c.hit,ate:c.ate,fresh:c.fresh,grow:c.grow,pname:c.pname,mem:c.mem,act:c.act}))}}
  function csv(){return COLS.join(';')+'\n'+S.data.map(r=>r.join(';')).join('\n')}
  function digest(){let s=S.cr.length+':'+rng.get()+':';let a=0;for(const c of S.cr)a+=c.x*3+c.y*7+c.e;return s+a.toFixed(6)}

  if(saved){
    if(saved.v!==2||!saved.cr||!saved.map)throw new Error('Unbekannter Speicherstand');
    const d=JSON.parse(JSON.stringify(saved));
    S={cfg:Object.assign({},DEFAULTS,d.cfg),map:d.map,t:d.t,nextId:d.nextId,cr:[],bush:d.bush,meat:d.meat,log:d.log,data:d.data,snaps:d.snaps,clans:d.clans,rec:d.rec,cnt:d.cnt,novelty:d.novelty,floorT:d.floorT,sampT:d.sampT,snapT:d.snapT,dead:0};
    rng.set(d.rng);fillMap();for(const o of d.cr)S.cr.push(runtime(o));
  }else{
    const c=Object.assign({},DEFAULTS,cfg);rng.set(c.seed);
    S={cfg:c,map:[0,0],t:0,nextId:1,cr:[],bush:[],meat:[],log:[],data:[],snaps:[],clans:{},rec:{gen:1,brain:6,carn:false,kill:false,pop:0,old:0},cnt:{geburt:0,verhungert:0,alt:0,gefressen:0},novelty:0,floorT:0,sampT:0,snapT:150,dead:0};
    for(let i=0;i<40;i++){S.map=[rnd(100),rnd(100)];const f=fillMap();if(f>.42&&f<.75)break}
    for(let i=0;i<c.bushes;i++){const[x,y]=spot();S.bush.push({x,y,n:1+((rng()*4)|0),t:rnd(6)})}
    for(let i=0;i<c.start;i++){const[x,y]=spot();make(genome(),x,y,null)}
    log(c.start+' Wesen erwachen'+(c.instinct?' mit einem Urinstinkt':' ohne jedes Vorwissen'));
  }
  const api={W,H,NI,NO,DAY,LR,hm,step,stats,drop,setCfg,serialize,csv,digest,isLand,maxE,fork:()=>createWorld(null,serialize()),get S(){return S}};
  return api}

const Ursuppe={createWorld,DEFAULTS,COLS,W,H,NI,NO,DAY,LR};
if(typeof module!=='undefined'&&module.exports)module.exports=Ursuppe;else root.Ursuppe=Ursuppe;
})(typeof self!=='undefined'?self:this);
