/* Ursuppe: Menschheit – Zeichnung. Weltkarte in Pixeln und das Dorf aus der Nähe mit einzelnen Menschen.
   Nur Anzeige: nichts hier verändert die Welt. Zufall für die Optik kommt aus einer festen Streufunktion, damit nichts flackert. */
(function(root){
'use strict';
const hash=(a,b,c)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,982451653))|0;h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return(h>>>0)/4294967296};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* Farben je Gelände: Grundton und zweiter Ton für das Muster */
const PAL=[['#2b5683','#2e5d8a'],['#3d74a8','#4279ad'],['#d9c58f','#d2bd86'],['#6a9a4a','#73a352'],['#2f5e33','#376b3b'],['#b5a35c','#bfad66'],['#7d7a62','#86836a'],['#6f6c64','#8a8780'],['#e8e8e4','#dcdcd6'],['#4a82b6','#5a8cbc']];
const ERZ={1:'#d8d2c0',2:'#b0703a',3:'#c77b3a',4:'#b9bcc4',5:'#8a3a2a',6:'#2b2b2b'};
const JOBFARBE={sammeln:'#8a6a3a',feld:'#5a7a2a',holz:'#5b3a28',bau:'#a08a6a',toepfer:'#b0603a',bergbau:'#6f6c64',schmied:'#2b2b2b',kind:'#c9a0c0',alt:'#e0e0d8',krank:'#a3231c'};
const HAUT=['#e0b48a','#c9966a','#a8744a','#7a5236'];
const JOBTEXT={sammeln:'sammelt und jagt',feld:'arbeitet auf dem Feld',holz:'fällt Holz',bau:'baut',toepfer:'töpfert',bergbau:'gräbt nach Erz',schmied:'schmiedet',kind:'spielt',alt:'erzählt am Feuer',krank:'liegt krank'};

function createKarte(canvas){
  const out=canvas.getContext('2d');let welt=null,mode='welt',dorf=null,sel=null,selP=null,buf=null,bufT=-1,dorfBuf=null,dorfKey='',hover=null;
  const V={x0:0,y0:0,w:0,h:0,s:1};/* Ausschnitt in Feldern, Pixel je Feld auf dem Bildschirm */
  let sprites=[];

  /* ---------- Weltkarte ---------- */
  function baueWelt(){const w=welt,W=w.W,H=w.H,P=4;if(!buf||buf.width!==W*P)buf=mk(W*P,H*P);const c=buf.getContext('2d'),img=c.createImageData(W*P,H*P),d=img.data;
    const rgb={};const col=h=>rgb[h]||(rgb[h]=[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
    const put=(x,y,h)=>{const o=(y*W*P+x)*4,c3=col(h);d[o]=c3[0];d[o+1]=c3[1];d[o+2]=c3[2];d[o+3]=255};
    for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){const i=ty*W+tx,t=w.ter[i],pal=PAL[t],f=w.field[i],o=w.orig[i];
      for(let py=0;py<P;py++)for(let px=0;px<P;px++){const X=tx*P+px,Y=ty*P+py;let h=((X+Y*3)%5===0||hash(X,Y,1)<.12)?pal[1]:pal[0];
        if(f){h=py%2===0?'#d8b84a':'#a88a35'}
        else if(t===3&&o===4){h=hash(X,Y,2)<.15?'#6b4a2a':(hash(X,Y,3)<.3?'#86ad62':'#7aa456')}
        else if(t===4&&hash(X,Y,4)<.25)h='#24492a';
        else if(t===1&&w.elev[i]>.29&&hash(X,Y,5)<.3)h='#5a8cbc';
        put(X,Y,h)}
      const r=w.res[i];if(r>=3&&!f)put(tx*P+1+((tx*7+ty)%2),ty*P+1+((tx+ty*5)%2),ERZ[r])}
    c.putImageData(img,0,0);
    /* Wege zwischen Siedlungen, die handeln */
    const S=w.S,byId=new Map(S.siedl.map(s=>[s.id,s]));c.fillStyle='rgba(160,138,106,.95)';
    for(const[a,b]of S.wege){const A=byId.get(a),B=byId.get(b);if(!A||!B)continue;const x0=A.x*P+2,y0=A.y*P+2,x1=B.x*P+2,y1=B.y*P+2,n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
      for(let k=0;k<=n;k+=2){const x=Math.round(x0+(x1-x0)*k/n),y=Math.round(y0+(y1-y0)*k/n),t=w.ter[(y/P|0)*W+(x/P|0)];if(t>1&&t!==9)c.fillRect(x,y,1,1)}}
    /* Siedlungen */
    for(const s of S.siedl)siedlung(c,s,P);
    bufT=S.t;S.dirty=0}
  const OFF=[];for(let r=0;r<=4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))===r)OFF.push([dx,dy]);
  function siedlung(c,s,P){const w=welt,v=w.S.volk[s.v];
    if(s.typ==='lager'){const n=Math.max(2,Math.min(4,Math.ceil(s.pop/10)));for(let k=0;k<n;k++){const[dx,dy]=OFF[k+1]||[0,0],x=(s.x+dx)*P,y=(s.y+dy)*P;c.fillStyle='#e6d2a8';c.fillRect(x+1,y+1,2,2);c.fillStyle='#6b4a2a';c.fillRect(x+1,y+3,2,1);c.fillStyle=v.farbe;c.fillRect(x+1,y,2,1)}return}
    const n=Math.max(1,Math.min(s.typ==='stadt'?40:16,s.haeuser));let k=0,j=0;
    while(k<n&&j<OFF.length){const[dx,dy]=OFF[j++];const tx=s.x+dx,ty=s.y+dy;if(tx<0||ty<0||tx>=w.W||ty>=w.H)continue;const t=w.ter[ty*w.W+tx];if(t<=1||t===9||t>=7)continue;
      const x=tx*P,y=ty*P;c.fillStyle=s.typ==='stadt'?'#b4442e':'#9a5a3a';c.fillRect(x,y,4,2);c.fillStyle='#c9b48a';c.fillRect(x,y+2,4,2);c.fillStyle='#3a2518';c.fillRect(x+1,y+3,1,1);k++}
    if(s.mauern){const r=s.typ==='stadt'?4:3;c.fillStyle='#8a8780';for(let a=0;a<64;a++){const x=Math.round((s.x+.5+Math.cos(a/64*6.283)*r)*P),y=Math.round((s.y+.5+Math.sin(a/64*6.283)*r)*P);c.fillRect(x,y,1,1)}}
    c.fillStyle=v.farbe;c.fillRect(s.x*P+1,s.y*P-1,2,1)}

  function fitWelt(){V.x0=0;V.y0=0;V.w=welt.W;V.h=welt.H}
  function drawWelt(now){const cw=canvas.width,ch=canvas.height,S=welt.S;
    if(!buf||S.dirty||S.t-bufT>=12)baueWelt();
    out.imageSmoothingEnabled=false;out.fillStyle='#2b5683';out.fillRect(0,0,cw,ch);
    const s=cw/V.w;V.s=s;out.drawImage(buf,V.x0*4,V.y0*4,V.w*4,V.h*4,0,0,cw,V.h*s);
    const dpr=cw/canvas.clientWidth||1,fs=Math.round(11*dpr);out.font=`500 ${fs}px "IBM Plex Mono", monospace`;out.textBaseline='middle';
    /* Problem-Ringe */
    for(const st of S.siedl){const pr=welt.probleme(st);if(!pr.length||pr[0].w<3)continue;const x=(st.x+.5-V.x0)*s,y=(st.y+.5-V.y0)*s,r=(st.typ==='stadt'?5:st.typ==='dorf'?4:3)*s;
      out.strokeStyle='#d33a2c';out.lineWidth=2*dpr;out.setLineDash([5*dpr,4*dpr]);out.lineDashOffset=-now/80;out.beginPath();out.arc(x,y,r,0,6.283);out.stroke();out.setLineDash([])}
    /* Beschriftung: größte Orte und der gewählte */
    const big=S.siedl.filter(x=>x.typ!=='lager').sort((a,b)=>b.pop-a.pop).slice(0,canvas.clientWidth<600?4:10);const lab=new Set(big.map(x=>x.id));if(sel)lab.add(sel);
    for(const st of S.siedl){if(!lab.has(st.id))continue;const x=(st.x+.5-V.x0)*s,y=(st.y-V.y0)*s-6*dpr,v=S.volk[st.v],txt=st.name+' '+st.pop,tw=out.measureText(txt).width+14*dpr;
      const bx=Math.min(cw-tw-2,Math.max(2,x-tw/2)),by=Math.max(2,y-fs-6*dpr);out.fillStyle=st.id===sel?'#ffffff':'rgba(246,245,240,.94)';out.fillRect(bx,by,tw,fs+8*dpr);
      out.strokeStyle=st.id===sel?'#a3231c':'#15171a';out.lineWidth=(st.id===sel?2:1)*dpr;out.strokeRect(bx+.5,by+.5,tw-1,fs+8*dpr-1);out.fillStyle=v.farbe;out.fillRect(bx+4*dpr,by+4*dpr,4*dpr,fs);out.fillStyle='#15171a';out.textAlign='left';out.fillText(txt,bx+11*dpr,by+(fs+8*dpr)/2+1)}
    if(sel){const st=S.siedl.find(x=>x.id===sel);if(st){const x=(st.x+.5-V.x0)*s,y=(st.y+.5-V.y0)*s;out.strokeStyle='#a3231c';out.lineWidth=2*dpr;out.strokeRect(x-6*s/2,y-6*s/2,6*s,6*s)}}}

  /* ---------- Dorf aus der Nähe ---------- */
  const DW=30,DH=19,DP=8;
  function baueDorf(s){const w=welt,W=w.W,H=w.H;const x0=Math.max(0,Math.min(W-DW,s.x-(DW>>1))),y0=Math.max(0,Math.min(H-DH,s.y-(DH>>1)));
    if(!dorfBuf)dorfBuf=mk(DW*DP,DH*DP);const c=dorfBuf.getContext('2d');c.imageSmoothingEnabled=false;
    const px=(x,y,h)=>{c.fillStyle=h;c.fillRect(x,y,1,1)};
    for(let ty=0;ty<DH;ty++)for(let tx=0;tx<DW;tx++){const gx=x0+tx,gy=y0+ty,i=gy*W+gx,t=w.ter[i],pal=PAL[t],X=tx*DP,Y=ty*DP;
      c.fillStyle=pal[0];c.fillRect(X,Y,DP,DP);
      for(let k=0;k<10;k++){const a=Math.floor(hash(gx,gy,k)*DP),b=Math.floor(hash(gy,gx,k+20)*DP);px(X+a,Y+b,pal[1])}
      if(w.field[i]){for(let r=0;r<DP;r++){c.fillStyle=r%2?'#a88a35':'#d8b84a';c.fillRect(X,Y+r,DP,1)}for(let k=0;k<4;k++)px(X+Math.floor(hash(gx,gy,k+40)*DP),Y+Math.floor(hash(gx,gy,k+50)*DP),'#6a9a4a')}
      else if(t===4){const n=1+Math.floor(hash(gx,gy,60)*2);for(let k=0;k<n;k++){const a=1+Math.floor(hash(gx,gy,k+61)*4),b=Math.floor(hash(gx,gy,k+71)*3);c.fillStyle='#24492a';c.fillRect(X+a,Y+b,4,4);c.fillStyle='#3f7a43';c.fillRect(X+a+1,Y+b,2,2);c.fillStyle='#5b3a28';c.fillRect(X+a+1,Y+b+4,1,2)}}
      else if(t===3&&w.orig[i]===4){c.fillStyle='#5b3a28';c.fillRect(X+2,Y+5,2,1);c.fillRect(X+5,Y+2,1,1)}
      else if(t===1||t===0||t===9){for(let k=0;k<2;k++){const a=Math.floor(hash(gx,gy,k+80)*6),b=Math.floor(hash(gx,gy,k+90)*7);c.fillStyle='#7aa8d4';c.fillRect(X+a,Y+b,2,1)}}
      else if(t>=6&&t<=7){c.fillStyle='#5f5c55';c.fillRect(X+1,Y+4,3,2);c.fillRect(X+5,Y+1,2,2)}
      const r=w.res[i];if(r&&!w.field[i]&&r!==1){c.fillStyle=ERZ[r];c.fillRect(X+3,Y+3,2,2)}}
    /* Häuser rund um die Mitte */
    const houses=[];const n=s.typ==='lager'?Math.max(2,Math.ceil(s.pop/6)):Math.max(1,Math.min(60,s.haeuser));let k=0,j=0;
    const OFF2=[];for(let r=0;r<=7;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(Math.max(Math.abs(dx),Math.abs(dy))===r)OFF2.push([dx,dy]);
    while(k<n&&j<OFF2.length){const[dx,dy]=OFF2[j++];const gx=s.x+dx,gy=s.y+dy,t=w.ter[gy*W+gx];if(t<=1||t===9||t>=7||w.field[gy*W+gx])continue;
      const X=(gx-x0)*DP,Y=(gy-y0)*DP;if(X<0||Y<0||X>=DW*DP||Y>=DH*DP)continue;
      if(s.typ==='lager'){c.fillStyle='#e6d2a8';c.fillRect(X+2,Y+2,4,4);c.fillRect(X+3,Y+1,2,1);c.fillStyle='#8a6a4a';c.fillRect(X+3,Y+5,2,1)}
      else{const stein=w.has(s.known,16);c.fillStyle=stein?'#b4442e':'#c9a35a';c.fillRect(X+1,Y+1,6,2);c.fillStyle=stein?'#d2c8b8':'#c9b48a';c.fillRect(X+1,Y+3,6,4);c.fillStyle='#3a2518';c.fillRect(X+3,Y+5,2,2)}
      houses.push([X+4,Y+7]);k++}
    if(!houses.length)houses.push([(s.x-x0)*DP+4,(s.y-y0)*DP+4]);
    const cx=(s.x-x0)*DP+4,cy=(s.y-y0)*DP+4;
    if(w.has(s.known,0)){c.fillStyle='#e07a2a';c.fillRect(cx,cy,2,2);c.fillStyle='#f0b040';c.fillRect(cx,cy-1,1,1)}
    if(s.brunnen){c.fillStyle='#8a8780';c.fillRect(cx+5,cy-3,4,4);c.fillStyle='#3d74a8';c.fillRect(cx+6,cy-2,2,2)}
    if(s.mauern){c.fillStyle='#8a8780';const r=6.2*DP;for(let a=0;a<220;a++)c.fillRect(Math.round(cx+Math.cos(a/220*6.283)*r),Math.round(cy+Math.sin(a/220*6.283)*r*.8),2,2)}
    /* Arbeitsorte je Arbeit */
    const orte={sammeln:[],feld:[],holz:[],bergbau:[]};
    for(let ty=0;ty<DH;ty++)for(let tx=0;tx<DW;tx++){const i=(y0+ty)*W+x0+tx,t=w.ter[i],X=tx*DP+4,Y=ty*DP+4;
      if(w.field[i]===s.id)orte.feld.push([X,Y]);else if(t===4)orte.holz.push([X,Y]);if((t===3||t===4||t===5)&&!w.field[i])orte.sammeln.push([X,Y]);if(t===6||t===7||w.res[i]>=3)orte.bergbau.push([X,Y])}
    for(const k2 in orte){orte[k2].sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy));orte[k2]=orte[k2].slice(0,40)}
    return{x0,y0,houses,orte,cx,cy}}

  function drawDorf(now){const w=welt,s=w.S.siedl.find(x=>x.id===dorf);if(!s){mode='welt';return drawWelt(now)}
    const key=s.id+':'+s.x+':'+s.y+':'+s.haeuser+':'+s.typ+':'+(w.S.t/12|0)+':'+s.brunnen+':'+s.mauern;
    if(key!==dorfKey||!dorfBuf){const info=baueDorf(s);dorfBuf._info=info;dorfKey=key}
    const info=dorfBuf._info,cw=canvas.width,ch=canvas.height,sc=cw/(DW*DP);out.imageSmoothingEnabled=false;out.drawImage(dorfBuf,0,0,DW*DP,DH*DP,0,0,cw,DH*DP*sc);
    const dpr=cw/canvas.clientWidth||1;
    /* Menschen */
    const leute=w.S.pp.filter(p=>p.s===s.id);const zeig=leute.length>140?leute.filter((p,i)=>i%Math.ceil(leute.length/140)===0):leute;
    sprites=[];const t=now/1000;
    for(const p of zeig){const h=info.houses[Math.floor(hash(p.id,1,2)*info.houses.length)],ziel=ortFuer(p,info,h),ph=(t/3+hash(p.id,3,4)*20)%20;
      let x,y;const wob=(a)=>Math.sin(t*2+p.id+a)*1.2;
      if(p.j==='kind'){x=h[0]+Math.sin(t*.8+p.id)*6;y=h[1]+Math.cos(t*.7+p.id*2)*4}
      else if(p.j==='alt'||p.j==='krank'){x=p.j==='alt'?info.cx+Math.cos(p.id)*5:h[0];y=p.j==='alt'?info.cy+Math.sin(p.id)*4:h[1]}
      else{const f=ph<3?ph/3:ph<15?1:ph<18?1-(ph-15)/3:0;x=h[0]+(ziel[0]-h[0])*f+(f===1?wob(0):0);y=h[1]+(ziel[1]-h[1])*f+(f===1?wob(1):0)}
      const X=x*sc,Y=y*sc,u=sc*(p.j==='kind'?.75:1);
      out.fillStyle=HAUT[(p.v*3+p.id)%4];out.fillRect(X-u,Y-4*u,2*u,u);
      out.fillStyle=JOBFARBE[p.j]||'#888';out.fillRect(X-u,Y-3*u,2*u,2*u);
      out.fillStyle='#2b2b2b';out.fillRect(X-u,Y-u,2*u,u);
      sprites.push({p,x:X,y:Y-2*u})}
    /* Beschriftung des gewählten Menschen */
    out.font=`500 ${Math.round(12*dpr)}px "IBM Plex Mono", monospace`;out.textBaseline='middle';
    const sp=sprites.find(o=>o.p.id===selP);
    if(sp){out.strokeStyle='#a3231c';out.lineWidth=2*dpr;out.beginPath();out.arc(sp.x,sp.y,5*sc,0,6.283);out.stroke();
      const txt=sp.p.n+' · '+(JOBTEXT[sp.p.j]||sp.p.j),tw=out.measureText(txt).width+12*dpr,bx=Math.min(cw-tw-2,sp.x+6*sc),by=Math.max(2,sp.y-6*sc-18*dpr);
      out.fillStyle='#ffffff';out.fillRect(bx,by,tw,20*dpr);out.strokeRect(bx+.5,by+.5,tw-1,20*dpr-1);out.fillStyle='#a3231c';out.textAlign='left';out.fillText(txt,bx+6*dpr,by+10*dpr+1)}}
  function ortFuer(p,info,h){const L=info.orte[p.j==='feld'?'feld':p.j==='holz'?'holz':p.j==='bergbau'?'bergbau':p.j==='sammeln'?'sammeln':''];
    if(L&&L.length)return L[Math.floor(hash(p.id,7,welt.S.t/12|0)*L.length)];
    if(p.j==='bau'){const o=info.houses[Math.floor(hash(p.id,8,9)*info.houses.length)];return[o[0]+3,o[1]]}
    return[info.cx+(hash(p.id,5,6)-.5)*14,info.cy+(hash(p.id,6,5)-.5)*10]}

  /* ---------- Bedienung ---------- */
  function draw(now){if(!welt)return;const dpr=Math.min(window.devicePixelRatio||1,2),cw=Math.max(320,Math.round(canvas.clientWidth*dpr));
    const ratio=mode==='dorf'?DH/DW:welt.H/welt.W;if(canvas.width!==cw||Math.abs(canvas.height-Math.round(cw*ratio))>1){canvas.width=cw;canvas.height=Math.round(cw*ratio)}
    if(mode==='dorf')drawDorf(now);else drawWelt(now)}
  function pick(ev){const r=canvas.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*canvas.width,y=(ev.clientY-r.top)/r.height*canvas.height;
    if(mode==='dorf'){let best=null,bd=1e9;for(const o of sprites){const d=(o.x-x)**2+(o.y-y)**2;if(d<bd){bd=d;best=o}}const lim=(canvas.width/40)**2;return{person:best&&bd<lim?best.p:null}}
    const s=V.s,gx=x/s+V.x0,gy=y/s+V.y0;let best=null,bd=1e9;for(const st of welt.S.siedl){const d=(st.x+.5-gx)**2+(st.y+.5-gy)**2;if(d<bd){bd=d;best=st}}return{siedlung:best&&bd<36?best:null,x:gx|0,y:gy|0}}
  return{setWelt:w=>{welt=w;buf=null;dorfKey='';fitWelt()},draw,pick,setSel:id=>{sel=id},setPerson:id=>{selP=id},setDorf:id=>{dorf=id;mode=id?'dorf':'welt';dorfKey=''},
    get mode(){return mode},get dorf(){return dorf},JOBTEXT,JOBFARBE}}
root.MenschheitKarte={createKarte,JOBTEXT,JOBFARBE};
})(typeof self!=='undefined'?self:this);
