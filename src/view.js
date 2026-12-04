/* Ursuppe – Anzeige. Zeichnet eine Welt auf ein Canvas, ändert an der Welt nichts.
   Zwei Ansichten: 'labor' (klare Vektorzeichnung in voller Auflösung) und 'pixel' (Pixelwelt). */
(function(root){
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function blob(w,h,cols,seed){const c=mk(w,h),x=c.getContext('2d');
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){const dx=(px+.5-w/2)/(w/2),dy=(py+.5-h/2)/(h/2),d=dx*dx+dy*dy+hash(px+seed,py)*.22-.1;if(d>1)continue;
    const sh=dx*.6+dy*.8+hash(px*3+seed,py*3)*.35;x.fillStyle=d>.8||sh>.42?cols[0]:sh>-.2?cols[1]:cols[2];x.fillRect(px,py,1,1)}return c}
function art(rows,pal,flip){const w=rows[0].length,c=mk(w,rows.length),x=c.getContext('2d');
  rows.forEach((r,y)=>{for(let i=0;i<w;i++){const ch=r[flip?w-1-i:i];if(pal[ch]){x.fillStyle=pal[ch];x.fillRect(i,y,1,1)}}});return c}
const HERB=['..o...o..','.oOo.oOo.','.oOOOOOo.','oOOkOOkOo','oOOOOOOOo','oOwwwwwOo','.oOOOOOo.','..oo.oo..'];
const CARN=['o.......o..','oOo...oOo..','oOOoooOOo..','oOyOOOyOOoo','oOOOOOOOOOo','oOfOfOfOOo.','.oOOOOOOo..','..oo..oo...'];
let SP=null;
function shared(){if(SP)return SP;const tree=k=>{const c=mk(15,19),x=c.getContext('2d');x.fillStyle='#4a3220';x.fillRect(6,12,3,7);x.fillStyle='#6b4a2f';x.fillRect(7,12,1,7);
    x.drawImage(blob(15,14,k?['#245c3a','#2f7a48','#4a9a58']:['#2c6a33','#3c8a3f','#62ae52'],k*7+3),0,0);return c};
  SP={tree:[tree(0),tree(1)],bush:blob(9,7,['#2a6b3a','#398748','#58a85a'],21),rock:blob(7,5,['#6f6b66','#959089','#b9b4ab'],5)};return SP}

function berry(b,px){const f=b.pg?b.pg.farbe:.5,h=Math.round(285+f*105)%360;return px?`hsl(${h} 75% 58%)`:`hsl(${h} 62% 40%)`}
function createView(canvas){
  const out=canvas.getContext('2d');out.imageSmoothingEnabled=false;
  /* Gezeichnet wird die ganze Welt in einen Puffer, auf das Canvas kommt der Ausschnitt der Kamera */
  let buf=mk(8,8),cx=buf.getContext('2d'),zoom=1,cam={x:128,y:80},follow=true;
  let world=null,bg=null,deco=[],shim=[],flies=[],bruecke=false;const sprites=new Map();
  let mode='labor',layers={trail:false,sight:true},terrain=null,frameN=0;const trails=new Map();
  function sprite(c){let s=sprites.get(c.id);if(s)return s;const h=Math.round(c.g.hue),car=c.g.diet>=.5;
    const pal={o:`hsl(${h} 35% 18%)`,O:`hsl(${h} ${car?70:62}% ${car?52:64}%)`,k:'#1c1410',w:`hsl(${h} 60% 86%)`,y:'#ffe14d',f:'#ffffff'};
    s=[art(car?CARN:HERB,pal,false),art(car?CARN:HERB,pal,true)];sprites.set(c.id,s);return s}
  function setWorld(w){
    world=w;bruecke=w.S.bridge>0;const W=w.W,H=w.H,hm=w.hm,sx=w.S.map[0],sp=shared();canvas.width=W;canvas.height=H;out.imageSmoothingEnabled=false;buf=mk(W,H);cx=buf.getContext('2d');cx.imageSmoothingEnabled=false;cam={x:W/2,y:H/2};
    bg=mk(W,H);const b=bg.getContext('2d'),im=b.createImageData(W,H);shim=[];deco=[];sprites.clear();
    const C={d:[38,84,128],w:[58,116,166],s:[104,172,196],a:[232,214,160],g1:[92,158,74],g2:[108,176,86],g3:[130,194,100]},HC=[null,[[50,112,58],[62,128,64],[76,140,72]],[[78,120,96],[92,134,104],[104,146,112]],[[214,190,126],[224,202,140],[232,214,156]],[[128,124,116],[146,142,132],[164,160,150]]],hab=w.hab,big=hab&&hab.length===W*H;
    const v=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),q=yf*yf*(3-2*yf);return(hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-q)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*q};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const h=hm[x+y*W],di=((x+y)&1)*.012;let c;
      if(h<.4-di)c=C.d;else if(h<.455-di)c=C.w;else if(h<.48)c=C.s;else if(h<.505)c=C.a;else{const g=v(x*.06+40,y*.06+9)*.65+v(x*.14+40,y*.14+9)*.35+di*2;const hb=big?hab[x+y*W]:0,pal=hb?HC[hb]:[C.g1,C.g2,C.g3];c=g<.42?pal[0]:g<.58?pal[1]:pal[2]}
      const i=(x+y*W)*4;im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2];im.data[i+3]=255;if(h<.455&&hash(x,y)<.05)shim.push(x,y,hash(y,x)*40)}
    b.putImageData(im,0,0);
    for(let i=0;i<900;i++){const x=(hash(i,sx)*W)|0,y=(hash(sx,i)*H)|0;if(hm[x+y*W]<.52)continue;const r=hash(x,y);
      if(r<.75){b.fillStyle='#3f7d3a';b.fillRect(x,y,1,2);b.fillRect(x+1,y+1,1,1)}else{b.fillStyle=r<.85?'#f6e85e':r<.93?'#f29ac0':'#ffffff';b.fillRect(x,y,1,1);b.fillStyle='#3f7d3a';b.fillRect(x,y+1,1,1)}}
    for(let i=0;i<60&&deco.length<22;i++){const x=8+hash(i+.5,sx)*(W-16),y=14+hash(sx,i+.5)*(H-20);if(hm[(x|0)+(y|0)*W]>.54)deco.push({x,y,s:sp.tree[i%2],ox:7,oy:18})}
    for(let i=0;i<40&&deco.length<30;i++){const x=8+hash(i+9.5,sx)*(W-16),y=14+hash(sx,i+9.5)*(H-20);if(hm[(x|0)+(y|0)*W]>.53)deco.push({x,y,s:sp.rock,ox:3,oy:4})}
    flies=[];for(let i=0;i<24;i++)flies.push({x:hash(i,3)*W,y:hash(3,i)*H,p:hash(i,i)*TAU});
    terrain=buildTerrain(w);trails.clear();
  }
  /* Gelände der Labor-Ansicht: Wasser, Land und Höhenlinien, dreifach aufgelöst */
  function buildTerrain(w){const W=w.W,H=w.H,hm=w.hm,hab=w.hab,big=hab&&hab.length===W*H,sc=3,TW=W*sc,TH=H*sc,c=mk(TW,TH),x2=c.getContext('2d'),im=x2.createImageData(TW,TH),d=im.data,lv=new Int16Array(TW*TH),hh=new Float32Array(TW*TH);
    const at=(x,y)=>{const xi=Math.min(W-2,x|0),yi=Math.min(H-2,y|0),fx=x-xi,fy=y-yi,i=xi+yi*W;return(hm[i]*(1-fx)+hm[i+1]*fx)*(1-fy)+(hm[i+W]*(1-fx)+hm[i+W+1]*fx)*fy};
    for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){const h=at(x/sc,y/sc),i=x+y*TW;hh[i]=h;lv[i]=h<.485?-1:Math.floor((h-.485)*42)}
    for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){const i=x+y*TW,h=hh[i],l=lv[i];let r,g,b;
      if(l<0){const k=clamp((h-.3)/.185,0,1);r=244+k*6;g=247+k*4;b=250}else{const k=clamp((h-.485)/.3,0,1);r=241-k*9;g=242-k*8;b=238-k*9;
        /* Lebensräume als zarte Töne und Muster: Wald grünlich mit Punkten, Sumpf bläulich mit Strichen, Wüste warm, Fels grau mit Schraffur */
        if(big){const hb=hab[Math.min(W-1,(x/sc)|0)+Math.min(H-1,(y/sc)|0)*W];
          if(hb===1){r-=14;g-=6;b-=16;if((x%6===0)&&(y%6===3))r=g=b=150}
          else if(hb===2){r-=10;g-=4;b+=2;if(y%5===0&&((x+y)%9)<4){r-=40;g-=30;b-=20}}
          else if(hb===3){r+=6;g-=2;b-=22}
          else if(hb===4){r-=22;g-=22;b-=20;if((x+y)%7===0){r-=28;g-=28;b-=28}}}}
      const nr=x+1<TW?lv[i+1]:l,nd=y+1<TH?lv[i+TW]:l;
      if(nr!==l||nd!==l){if(l<0||nr<0||nd<0){r=21;g=23;b=26}else{r-=34;g-=32;b-=34}}
      const q=i*4;d[q]=r;d[q+1]=g;d[q+2]=b;d[q+3]=255}
    x2.putImageData(im,0,0);return c}
  function drawLab(now,sel){
    const S=world.S,W=world.W,H=world.H,t=now/1000,dpr=Math.min(window.devicePixelRatio||1,2),cw=Math.max(256,Math.round(canvas.clientWidth*dpr))||512,g=out;
    if(canvas.width!==cw){canvas.width=cw;canvas.height=Math.round(cw*H/W)}
    if(zoom>1&&follow&&sel){const c=S.cr.find(c=>c.id===sel.id);if(c){cam.x+=(c.x-cam.x)*.12;cam.y+=(c.y-cam.y)*.12}}
    const vw=W/zoom,vh=H/zoom;cam.x=clamp(cam.x,vw/2,W-vw/2);cam.y=clamp(cam.y,vh/2,H-vh/2);
    const k=canvas.width/vw;g.setTransform(k,0,0,k,-(cam.x-vw/2)*k,-(cam.y-vh/2)*k);g.imageSmoothingEnabled=true;g.setLineDash([]);g.lineCap='round';
    g.drawImage(terrain,0,0,W,H);
    g.lineWidth=.15;g.strokeStyle='rgba(21,23,26,.07)';g.beginPath();for(let x=32;x<W;x+=32){g.moveTo(x,0);g.lineTo(x,H)}for(let y=32;y<H;y+=32){g.moveTo(0,y);g.lineTo(W,y)}g.stroke();
    g.font='2.6px "IBM Plex Mono",monospace';g.fillStyle='rgba(80,86,94,.85)';g.textBaseline='top';g.textAlign='left';for(let x=32;x<W;x+=32)g.fillText(String(x),x+.8,cam.y-vh/2+.8);for(let y=32;y<H;y+=32)g.fillText(String(y),cam.x-vw/2+.8,y+.8);
    /* Busch: kleines grünes Kreuz, Beeren als Punkte daneben */
    g.strokeStyle='rgba(80,86,94,.9)';g.lineWidth=.3;g.beginPath();for(const b of S.bush){if(b.tmp)continue;g.moveTo(b.x-1,b.y);g.lineTo(b.x+1,b.y);g.moveTo(b.x,b.y-1);g.lineTo(b.x,b.y+1)}g.stroke();
    /* Beerenfarbe zeigt die Farbe der Pflanze: von Violett (0) bis Orange (1). Das Gift ist unsichtbar, wie für die Wesen. */
    for(const b of S.bush){if(!b.n)continue;g.fillStyle=berry(b);for(let i=0;i<b.n&&i<4;i++){g.beginPath();g.arc(b.x+1.6+i*.95,b.y-1.2,.4,0,TAU);g.fill()}}
    g.strokeStyle='rgba(21,23,26,.8)';g.lineWidth=.3;g.beginPath();for(const m of S.meat){g.moveTo(m.x-.9,m.y-.9);g.lineTo(m.x+.9,m.y+.9);g.moveTo(m.x+.9,m.y-.9);g.lineTo(m.x-.9,m.y+.9)}g.stroke();
    for(const f of S.fx){const q=clamp(f.t/2.5,0,1);g.strokeStyle=f.k==='meteor'?`rgba(21,23,26,${q})`:`rgba(200,90,20,${q})`;g.lineWidth=1.2;g.beginPath();g.arc(f.x,f.y,f.r*(1.05-q*.4),0,TAU);g.stroke();g.fillStyle=f.k==='meteor'?`rgba(21,23,26,${q*.15})`:`rgba(200,90,20,${q*.2})`;g.fill()}
    frameN++;const rec=frameN%5===0;
    if(layers.trail){for(const c of S.cr){let tr=trails.get(c.id);if(!tr){tr=[];trails.set(c.id,tr)}if(rec){tr.push(c.x,c.y);if(tr.length>70)tr.splice(0,2)}
        if(tr.length>3){g.strokeStyle=`hsla(${Math.round(c.g.hue)},55%,38%,.35)`;g.lineWidth=.3;g.beginPath();g.moveTo(tr[0],tr[1]);for(let i=2;i<tr.length;i+=2)g.lineTo(tr[i],tr[i+1]);g.lineTo(c.x,c.y);g.stroke()}}
      if(trails.size>600){const alive=new Set(S.cr.map(c=>c.id));for(const id of trails.keys())if(!alive.has(id))trails.delete(id)}}
    for(const c of S.cr){const r=Math.max(1,c.r*.5),hue=Math.round(c.g.hue),car=c.g.diet>=.5,ca=Math.cos(c.a),sa=Math.sin(c.a);
      if(c.call){const rr=2.5+((t*8+c.id)%4);g.strokeStyle=c.call>0?'rgba(21,23,26,.13)':'rgba(42,90,160,.18)';g.lineWidth=.25;g.beginPath();g.arc(c.x,c.y,rr,0,TAU);g.stroke()}
      g.strokeStyle='rgba(21,23,26,.8)';g.lineWidth=.25;g.beginPath();g.moveTo(c.x+ca*r,c.y+sa*r);g.lineTo(c.x+ca*(r+1.5),c.y+sa*(r+1.5));g.stroke();
      g.fillStyle=`hsl(${hue} 55% ${car?36:38}%)`;g.beginPath();g.arc(c.x,c.y,r,0,TAU);g.fill();
      if(car||c.hit>0){g.strokeStyle=c.hit>0?'#15171a':'#a3231c';g.lineWidth=.4;g.beginPath();g.arc(c.x,c.y,r+.5,0,TAU);g.stroke()}
      if(c.carry){g.fillStyle='#8a3b63';g.beginPath();g.arc(c.x,c.y-r-.8,.4,0,TAU);g.fill()}
      if(c.fresh>0){g.strokeStyle='rgba(21,23,26,.5)';g.lineWidth=.2;g.beginPath();g.arc(c.x,c.y,r+1.2,0,TAU);g.stroke()}}
    if(sel){const c=S.cr.find(q=>q.id===sel.id);if(c){const r=Math.max(1,c.r*.5);
      if(layers.sight){g.setLineDash([1.2,1.2]);g.strokeStyle='rgba(163,35,28,.75)';g.lineWidth=.25;g.beginPath();g.arc(c.x,c.y,14+c.g.sight*26,0,TAU);g.stroke();g.setLineDash([])}
      g.strokeStyle='#a3231c';g.lineWidth=.4;g.beginPath();g.arc(c.x,c.y,r+1.4,0,TAU);g.stroke();
      g.strokeStyle='#15171a';g.lineWidth=.4;g.beginPath();g.arc(c.x,c.y,r+2.2,-Math.PI/2,-Math.PI/2+TAU*clamp(c.e/world.maxE(c.g),0,1));g.stroke();
      g.font='italic 4px "Source Serif 4",Georgia,serif';g.textAlign='left';g.textBaseline='middle';g.lineWidth=1;g.strokeStyle='rgba(252,252,250,.92)';g.strokeText(c.name,c.x+r+3.4,c.y-r-2.4);g.fillStyle='#a3231c';g.fillText(c.name,c.x+r+3.4,c.y-r-2.4)}}
    g.setTransform(1,0,0,1,0,0);const ss=S.cfg.seasons?Math.sin(TAU*((S.t/world.DAY/world.YEAR)%1)):0;
    if(ss<-.05){g.fillStyle=`rgba(120,160,210,${-ss*.09})`;g.fillRect(0,0,canvas.width,canvas.height)}
    if(S.wx.k==='duerre'){g.fillStyle='rgba(200,150,40,.09)';g.fillRect(0,0,canvas.width,canvas.height)}
    const bl=50*k,bx0=10*dpr,by0=canvas.height-10*dpr;g.strokeStyle='#15171a';g.lineWidth=1*dpr;g.beginPath();g.moveTo(bx0,by0-4*dpr);g.lineTo(bx0,by0);g.lineTo(bx0+bl,by0);g.lineTo(bx0+bl,by0-4*dpr);g.stroke();
    g.font=`${9*dpr}px "IBM Plex Mono",monospace`;g.fillStyle='#15171a';g.textAlign='left';g.textBaseline='alphabetic';g.fillText('50 Schritte',bx0+4*dpr,by0-5*dpr);
  }
  function draw(now,sel,night){
    if(!world)return;if((world.S.bridge>0)!==bruecke){const keep=cam;setWorld(world);cam=keep}
    if(mode==='labor'){drawLab(now,sel);return}
    const S=world.S,W=world.W,H=world.H,t=now/1000,sp=shared();if(canvas.width!==W){canvas.width=W;canvas.height=H;out.imageSmoothingEnabled=false}
    out.setTransform(1,0,0,1,0,0);out.imageSmoothingEnabled=false;cx.drawImage(bg,0,0);
    cx.fillStyle='#bfe4ee';for(let i=0;i<shim.length;i+=3)if(Math.sin(t*2+shim[i+2])>.7)cx.fillRect(shim[i],shim[i+1],2,1);
    for(const m of S.meat){const x=Math.round(m.x),y=Math.round(m.y);cx.fillStyle='#8f2f2a';cx.fillRect(x-2,y-1,4,2);cx.fillStyle='#d9675c';cx.fillRect(x-1,y-2,2,1);cx.fillStyle='#f4f0d8';cx.fillRect(x+1,y-1,1,1)}
    const list=deco.map(s=>({y:s.y,d:()=>{cx.fillStyle='rgba(20,40,30,.28)';cx.fillRect(Math.round(s.x-s.ox+1),Math.round(s.y),s.s.width-2,2);cx.drawImage(s.s,Math.round(s.x-s.ox),Math.round(s.y-s.oy))}}));
    for(const b of S.bush)list.push({y:b.y,d:()=>{const x=Math.round(b.x),y=Math.round(b.y);if(!b.tmp){cx.fillStyle='rgba(20,40,30,.28)';cx.fillRect(x-3,y,7,1);cx.drawImage(sp.bush,x-4,y-6)}
      cx.fillStyle=berry(b,true);const P=b.tmp?[[-2,0],[1,-1],[2,1],[-1,2]]:[[-2,-4],[1,-3],[2,-5],[-1,-2]];for(let i=0;i<b.n&&i<4;i++)cx.fillRect(x+P[i][0],y+P[i][1],1,1)}});
    for(const c of S.cr){const s=sprite(c),sc=c.g.size*(.55+.45*c.grow),w=Math.max(3,Math.round(s[0].width*sc)),h=Math.max(3,Math.round(s[0].height*sc)),hop=c.v>2?Math.abs(Math.sin(c.ph*.6))*2:0;
      list.push({y:c.y,d:()=>{const x=Math.round(c.x-w/2),y=Math.round(c.y-h-hop);cx.fillStyle='rgba(20,40,30,.3)';cx.fillRect(x+1,Math.round(c.y),w-2,1);
        cx.drawImage(s[Math.cos(c.a)<0?1:0],x,y,w,h);
        if(c.hit>0){cx.fillStyle='#fff';cx.fillRect(x+w,y-5,3,5);cx.fillStyle='#d9483b';cx.fillRect(x+w+1,y-4,1,2);cx.fillRect(x+w+1,y-1,1,1)}
        else if(c.ate>0){cx.fillStyle='#ff5c93';cx.fillRect(x+w,y-3,1,2);cx.fillRect(x+w+2,y-3,1,2);cx.fillRect(x+w+1,y-2,1,2)}
        if(c.carry){cx.fillStyle='#ff5c93';cx.fillRect(x+(w>>1)-1,y-2,2,2)}
        if(c.call){cx.fillStyle=c.call>0?'#fff7a8':'#9ad0ff';cx.fillRect(x-2,y-2,1,2);cx.fillRect(x-4,y-3,1,4);cx.fillRect(x-6,y-4,1,6)}
        if(c.fresh>0){cx.fillStyle='#fff7a8';cx.fillRect(x-1,y-2,1,1);cx.fillRect(x+w,y+1,1,1);cx.fillRect(x+(w>>1),y-3,1,1)}
        if(sel&&c.id===sel.id){cx.fillStyle='#ffcf4a';const X=x-2,Y=y-2,X2=x+w+1,Y2=Math.round(c.y)+1;cx.fillRect(X,Y,3,1);cx.fillRect(X,Y,1,3);cx.fillRect(X2-2,Y,3,1);cx.fillRect(X2,Y,1,3);cx.fillRect(X,Y2,3,1);cx.fillRect(X,Y2-2,1,3);cx.fillRect(X2-2,Y2,3,1);cx.fillRect(X2,Y2-2,1,3)}}})}
    list.sort((a,b)=>a.y-b.y);for(const o of list)o.d();
    for(const f of S.fx){const k=clamp(f.t/2.5,0,1);cx.fillStyle=f.k==='meteor'?`rgba(255,255,255,${k*.8})`:`rgba(255,130,40,${k*.55})`;cx.beginPath();cx.arc(f.x,f.y,f.r*(1.05-k*.4),0,TAU);cx.fill();cx.fillStyle=`rgba(255,225,90,${k*.6})`;cx.beginPath();cx.arc(f.x,f.y,f.r*.45*(1.2-k),0,TAU);cx.fill()}
    const ss=S.cfg.seasons?Math.sin(TAU*((S.t/world.DAY/world.YEAR)%1)):0,wx=S.wx.k;
    if(ss<-.05){cx.fillStyle=`rgba(232,242,255,${-ss*.24})`;cx.fillRect(0,0,W,H)}
    if(wx==='duerre'){cx.fillStyle='rgba(214,170,60,.13)';cx.fillRect(0,0,W,H)}
    if(wx==='regen'){cx.fillStyle='rgba(205,228,255,.6)';for(let i=0;i<70;i++)cx.fillRect((i*37+t*70)%W|0,(i*53+t*260)%H|0,1,3)}
    if(wx==='kaelte'){cx.fillStyle='rgba(200,225,255,.12)';cx.fillRect(0,0,W,H);cx.fillStyle='#ffffff';for(let i=0;i<60;i++)cx.fillRect((i*41+Math.sin(t+i)*6)%W|0,(i*67+t*38)%H|0,1,1)}
    if(night){const n=clamp(Math.sin(S.t/world.DAY*TAU-1.6)*.9-.15,0,1)*.5;
      if(n>.01){cx.fillStyle=`rgba(18,22,70,${n})`;cx.fillRect(0,0,W,H);if(n>.2)for(const f of flies){f.p+=.016;f.x+=Math.cos(f.p*.7)*.15;f.y+=Math.sin(f.p*.9)*.12;if(Math.sin(f.p*3)>0){cx.fillStyle='#fff7a8';cx.fillRect(f.x|0,f.y|0,1,1)}}}}
    if(sprites.size>700){const alive=new Set(S.cr.map(c=>c.id));for(const k of sprites.keys())if(!alive.has(k))sprites.delete(k)}
    if(zoom>1&&follow&&sel){const c=S.cr.find(c=>c.id===sel.id);if(c){cam.x+=(c.x-cam.x)*.12;cam.y+=(c.y-cam.y)*.12}}
    const vw=W/zoom,vh=H/zoom;cam.x=clamp(cam.x,vw/2,W-vw/2);cam.y=clamp(cam.y,vh/2,H-vh/2);
    out.drawImage(buf,Math.round(cam.x-vw/2),Math.round(cam.y-vh/2),vw,vh,0,0,W,H);
  }
  function setZoom(z){zoom=clamp(z,1,4);follow=true;if(zoom===1&&world)cam={x:world.W/2,y:world.H/2}}
  function pan(dx,dy){if(zoom===1)return;const r=canvas.getBoundingClientRect();cam.x-=dx/r.width*world.W/zoom;cam.y-=dy/r.height*world.H/zoom;follow=false}
  function pick(ev){const r=canvas.getBoundingClientRect(),bw=parseFloat(getComputedStyle(canvas).borderLeftWidth)||0,vw=world.W/zoom,vh=world.H/zoom,rd=v=>mode==='pixel'?Math.round(v):v,x=rd(cam.x-vw/2)+(ev.clientX-r.left-bw)/(r.width-2*bw)*vw,y=rd(cam.y-vh/2)+(ev.clientY-r.top-bw)/(r.height-2*bw)*vh;
    follow=true;let best=null,bd=mode==='pixel'?100/zoom+20:36/zoom+12;for(const c of world.S.cr){const d=(c.x-x)**2+(c.y-4-y)**2;if(d<bd){bd=d;best=c}}return{x,y,creature:best}}
  return{setWorld,draw,pick,setZoom,pan,setMode:m=>{mode=m==='pixel'?'pixel':'labor'},setLayers:l=>{layers=l;if(!l.trail)trails.clear()},get mode(){return mode},get zoom(){return zoom},get world(){return world}}}
root.UrsuppeView={createView};
})(self);
