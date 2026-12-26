/* ehon.js — 入門頁の絵（線画と版ずれ）。window.Ehon だけを外に出す。
   色の面を少し右下へずらして塗り、その上に藍の線を引く。粒は少なく大きく、泡は雲の形にする（玉をびっしり並べない）。
   値はすべて見せるための見本で、模型の値ではない。色は shared.css の変数を使う。
   Ehon.mount(canvas, 名前)：絵を枠いっぱいに合わせて描き、見えている間だけ動かす。動きを減らす設定では still の1枚。 */
(function(){
'use strict';
const css=getComputedStyle(document.documentElement),v=(n,d)=>css.getPropertyValue(n).trim()||d;
const LN=v('--main','#1f4e79'),ALC=v('--alc','#9a80d4'),K={bg:'#efe5cf',moon:'#f7d9a0',floor:'#e2d3b3',air:'#f8f2e3',white:'#fffdf6',back:'#dfe8e6',kabi:'#c6dde6',kome:'#f7ead0',muro:'#1f4e79',muro2:'#2f6596',sugar:'#f5b533',yeast:'#8fcb9c',wood:'#d9b27c',bran:'#c99b5f',water:'#b9d6e2',liq0:'#e3e6da',liq1:'#f3dc9c',band0:'#d3dacf',band1:'#ebcf84',warm:'#f0a35a',ink:v('--ink','#2a2520')};
const TAU=Math.PI*2,cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,back=x=>{x=cl(x);return 1+2.7*(x-1)**3+1.7*(x-1)**2},sin=Math.sin,cos=Math.cos;
const hex=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'rgb('+x.map((q,i)=>Math.round(mix(q,y[i],t))).join()+')'};
/* 出て（はずんで）→ 消える（しぼむ）。1周の終わりは全部しぼむので、つなぎ目が見えない */
const life=(s,a,b,d=.05)=>back((s-a)/d)*(1-sm(b,b+.04,s));

function brush(c,dark,off=1){
  const LW=4.5,OX=dark?0:6*off,OY=dark?0:5*off;   // 藍の地では線が地に溶けるので、版をずらさない
  const shape=(path,fill,lw=LW)=>{c.save();c.translate(OX,OY);c.fillStyle=fill;c.beginPath();path();c.fill();c.restore();if(lw){c.strokeStyle=LN;c.lineWidth=lw;c.beginPath();path();c.stroke()}};
  const line=(path,lw=LW,col=LN)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();path();c.stroke()};
  const at=(x,y,s,r,f)=>{const sx=Array.isArray(s)?s[0]:s,sy=Array.isArray(s)?s[1]:s;if(Math.min(sx,sy)<.16)return;c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy);f();c.restore()};
  const rice=(a=25,b=15.5,col=K.white)=>shape(()=>c.ellipse(0,0,a,b,0,0,TAU),col);
  const sugar=(h=13)=>shape(()=>c.roundRect(-h,-h,h*2,h*2,h*.4),K.sugar);
  const yeast=(r=33)=>{const k=r/33;shape(()=>c.arc(27*k,-25*k,15*k,0,TAU),K.yeast);shape(()=>c.arc(0,0,r,0,TAU),K.yeast);line(()=>c.arc(0,0,21*k,3.5,4.6))};
  const drop=(k=1)=>shape(()=>{c.moveTo(0,-26*k);c.bezierCurveTo(6*k,-14*k,17*k,-4*k,17*k,8*k);c.arc(0,8*k,17*k,0,Math.PI);c.bezierCurveTo(-17*k,-4*k,-6*k,-14*k,0,-26*k);c.closePath()},ALC);
  const bub=(r=11)=>shape(()=>c.arc(0,0,r,0,TAU),K.white,4);
  /* 麹菌：白いモコモコの丸い玉 */
  const moko=(x,y,R,t,lw=LW)=>{if(R<2)return;const n=R>13?9:7,ring=(e,col,k,dx,dy)=>{c.fillStyle=col;c.beginPath();c.arc(x+dx,y+dy,R*.8*k+e,0,TAU);c.fill();for(let i=0;i<n;i++){const q=i/n*TAU+x*.3+t*.12;c.beginPath();c.arc(x+dx+cos(q)*R*.72*k,y+dy+sin(q)*R*.72*k,R*.33*k+e,0,TAU);c.fill()}};
    ring(Math.min(lw,R*.3),LN,1,0,0);ring(0,K.kabi,1,0,0);ring(0,K.white,.87,-R*.07,-R*.09);if(R>13)line(()=>c.arc(x-R*.05,y-R*.05,R*.5,3.5,4.7),lw*.8)};
  /* 麹：米のまわりに麹菌の玉がくっつく。g=0〜1（玉が1つずつ飛んできて、ぽんとくっつく）。R＝玉の大きさ、n＝玉の数 */
  const even=(a,b,f)=>{let L=0;const N=72,D=[];for(let i=0;i<N;i++){const q=(i+.5)/N*TAU;D.push(L+=Math.hypot(a*sin(q),b*cos(q)))}const k=D.findIndex(d=>d>=f*L);return(k+.5)/N*TAU};   // 楕円のふちを等間隔に
  const koji=(x,y,rot,a,b,g,t,R,n,lw=LW)=>at(x,y,1,rot,()=>{
    rice(a,b,K.kome);if(b>18)line(()=>c.ellipse(0,0,a*.74,b*.66,0,3.5,4.4),lw);
    for(let j=0;j<n;j++){const i=j*(n%3?3:n%5?5:1)%n,q=even(a,b,(i+.5+.16*sin(i*2.3))/n),d=j/n*.62,u=cl((g-d)/.38);if(u<=0)continue;
      const e=1-(1-u)**3,far=(1-e)*R*4,s=R*(.84+.26*Math.abs(sin(i*1.9+1)))*mix(.35,1,e)*Math.min(1,u*5)*(1+sin(cl((u-.6)/.4)*Math.PI)*.16);
      moko(cos(q)*(a*.98+far),sin(q)*(b*1.02+far)+sin(t*1.5+i)*R*.04,s,t+i,lw)}});
  /* 雲：丸を重ねて1つの面にする。C=[[x,y,r]…]、base を渡すとその高さまで下を埋める */
  const cloud=(C,fill,edge,base)=>{if(!C.length)return;if(edge){c.fillStyle=LN;C.forEach(q=>{c.beginPath();c.arc(q[0],q[1],q[2]+Math.min(LW,q[2]*.6),0,TAU);c.fill()})}
    c.fillStyle=fill;C.forEach(q=>{c.beginPath();c.arc(q[0],q[1],q[2],0,TAU);c.fill()});
    if(base!=null){c.beginPath();const a=C[0],z=C[C.length-1];c.moveTo(a[0]-60,base);c.lineTo(a[0]-60,a[1]);C.forEach(q=>c.lineTo(q[0],q[1]));c.lineTo(z[0]+60,z[1]);c.lineTo(z[0]+60,base);c.closePath();c.fill()}
    if(edge)C.forEach((q,i)=>{if(i%2===0&&q[2]>20)line(()=>c.arc(q[0],q[1]+3,q[2]*.6,3.6,4.9),4)})};
  const foam=(t,h,x0,x1,n,y,r,edge,seed)=>{if(h<.4)return;const C=[],z=cl(h/22);for(let i=0;i<n;i++){const u=(i+.5)/n,k=sin(u*Math.PI);C.push([mix(x0-8,x1+8,u)+sin(t*.7+i+seed)*4,y-h*(.78+.22*k)*(.92+.08*sin(i*1.9+seed))+sin(t*1.1+i*1.3+seed)*3.5*z,Math.min(r*(.72+.28*k)*(.86+.28*Math.abs(sin(i*2.4+seed))),h*.7+3*z)])}cloud(C,edge?K.white:K.back,edge&&z>.12,y+12*z)};
  const wave=(x0,x1,y,a,t,b,col)=>{c.fillStyle=col;c.beginPath();for(let x=x0-10;x<=x1+10;x+=8)c.lineTo(x,y+sin(x*.024+t*1.5)*a);c.lineTo(x1+10,b);c.lineTo(x0-10,b);c.fill()};
  const waveLine=(x0,x1,y,a,t)=>line(()=>{for(let x=x0;x<=x1;x+=8)c.lineTo(x,y+sin(x*.024+t*1.5)*a)});
  const pot=(x0,x1,y0,y1,r)=>{c.moveTo(x0,y0);c.lineTo(x0,y1-r);c.quadraticCurveTo(x0,y1,x0+r,y1);c.lineTo(x1-r,y1);c.quadraticCurveTo(x1,y1,x1,y1-r);c.lineTo(x1,y0)};
  const curl=(x,y,l,t,col,lw=5)=>line(()=>{for(let i=0;i<=10;i++)c.lineTo(x+sin(i*.75-t*2.4)*7*(i/10+.3),y-l*i/10)},lw,col);
  return{even,koji,moko,shape,line,at,rice,sugar,yeast,drop,bub,cloud,foam,wave,waveLine,pot,curl};
}

/* ---- 4つの場面 ---- */
const S={};
// 1 米：酵母が寄るが、食べられずにはね返る
S.rice={w:680,h:340,sec:7,still:.22,moon:[470,120,120],paint(c,b,s,t){
  const G=[[140,238,-.22],[340,232,.14],[540,238,-.16]],BR=[[0,-1.12,0],[2,-2.02,.5]],hit=[0,0,0];
  BR.forEach(([g,a,o])=>{const u=(s*2+o)%1;if(u>.5&&u<.68)hit[g]=(u-.5)/.18});
  G.forEach(([x,y,r],i)=>{const h=hit[i],k=h?sin(h*Math.PI*4)*(1-h):0;b.at(x+k*9,y+sin(t*1.2+i*2)*4,[1+k*.05,1-k*.05],r+k*.05,()=>{b.rice(84,52);b.line(()=>c.ellipse(0,0,63,34,0,3.5,4.4))})});
  // 近づく → ぶつかって つぶれる → 大きくはね返る → 少し離れて様子を見る
  BR.forEach(([g,a,o],i)=>{const u=(s*2+o)%1,[x,y,r]=G[g],k=a-r,e=1/Math.hypot(cos(k)/84,sin(k)/52),d=u<.5?1-sm(.2,.5,u)**1.6:1-(1-cl((u-.5)/.3))**3,over=u>.5?sin(cl((u-.5)/.5)*Math.PI)*26:0,m=e+38+72*d+over,near=cl(1-d*6);
    b.at(x+cos(a)*m,y+sin(a)*m,[1+near*.16,1-near*.2],a+Math.PI/2+(u>.5?sin((u-.5)*18)*.35*(1-u)*2:0),()=>b.yeast(37))});
}};
// 2 麹：米が白いモコモコに包まれ、糖が出てくる（麹室の暗がりなので地は藍）
S.koji={w:680,h:340,sec:8,still:.74,moon:[340,165,150],dark:true,paint(c,b,s,t){
  const out=1-sm(.92,.98,s),G=[[180,184,-.1],[500,184,.09]];
  G.forEach(([x,y,r],i)=>b.koji(x,y+sin(t*1.3+i*2)*3,r,112,62,cl((s-.07-i*.05)/.42)*out,t,27,8));
  [[0,40,52,.42],[1,340,62,.47],[0,316,306,.53],[1,642,50,.58],[0,38,306,.63],[1,644,304,.68]].forEach(([g,x,y,a],i)=>{const e=sm(a,a+.13,s);
    b.at(mix(G[g][0],x,e)+sin(t*.9+i)*5*e,mix(G[g][1],y,e)-sin(e*Math.PI)*26+cos(t*1.1+i*2)*5*e,life(s,a,.92),i*.7+t*.25*(i%2?1:-1),()=>b.sugar(18))});
}};
// 3 酵母：左の糖を食べて、右へアルコール、上へ泡
S.yeast={w:680,h:340,sec:6,still:.52,moon:[345,165,140],paint(c,b,s,t){
  const n=4,X=340,Y=186;let sx=1,sy=1;
  for(let i=0;i<n;i++){const u=((s*2+i/n)%1+1)%1;
    if(u<.5){const w=u/.5,x=mix(40,X-20,w);if(w<1)b.at(x,Y+18+sin(w*6+1)*22,Math.min(back(w*6),1-sm(.88,1,w)*.9),w*4,()=>b.sugar(21))}
    if(u>.48&&u<.66){const w=(u-.48)/.18,k=sin(w*Math.PI*3)*(1-w)*.13;sx+=k;sy-=k}
  }
  for(let i=0;i<n;i++){const u=((s*2+i/n)%1+1)%1;if(u>.5){const w=(u-.5)/.5;
    b.at(mix(X+30,650,w),Y+20-sin(w*Math.PI)*34,Math.min(back(w*4),1-sm(.86,1,w)*.95)*1.45,sin(t*2+i)*.12,()=>b.drop(1));
    b.at(X-28+(i%2)*46+sin(w*9+i)*9,mix(Y-60,14,w),Math.min(back(w*4),1-sm(.8,1,w)),0,()=>b.bub(11+i%2*4))}}
  b.at(X,Y+sin(t*1.2)*4,[sx*1.95,sy*1.95],sin(t*.7)*.07,()=>{c.lineWidth=2.4;b.shape(()=>c.arc(27,-25,15,0,TAU),K.yeast,2.4);b.shape(()=>c.arc(0,0,33,0,TAU),K.yeast,2.4);b.line(()=>c.arc(0,0,23,3.5,4.5),2.4)});
}};
// 4 タンク：液に漂う麹（KO・ここでは米につけず玉だけ）から糖が出て、そばの酵母（YE・src＝もらう麹）がすぐ食べ、アルコールと泡に変える。底の米は溶けていく
const KO=[[306,446],[172,540],[502,552],[424,556]];
const RG=[];[[7,660],[6,619]].forEach(([n,y],r)=>{for(let i=0;i<n;i++)RG.push({x:350+(i-(n-1)/2)*61+(r%2?4:-3),y:y+((i*7+r*3)%5-2)*2.2,a:((i*37+r*53)%11-5)*.16,o:(r===1?.08:.5)+((i*5)%7)/7*.26,keep:r===0&&i%2===1})});
const YE=[[188,442,-1],[428,440,-1],[338,540,0],[534,452,1]].map((p,i)=>({x:p[0],y:p[1],from:p[2],b:[0,0,.16,.22][i],src:[1,0,0,2][i],p:i*1.7}));
const AL=[[248,508],[384,492],[250,600],[350,618],[560,618],[142,622],[366,436]].map((p,i)=>({x:p[0],y:p[1],b:.34+i*.06,p:i*2.1}));
S.tank={w:640,h:620,ox:30,oy:128,sec:15,still:.5,moon:[500,235,170],floor:640,paint(c,b,s,t){
  const L=112,R=588,TOP=150,BOT=694,SUR=372,act=sm(.12,.26,s)*(1-sm(.70,.82,s)),fh=back((s-.16)/.3)*sm(.16,.24,s)*(1-sm(.62,.84,s)),gold=sm(.25,.85,s)*(1-sm(.94,1,s));
  c.save();c.beginPath();b.pot(L,R,TOP,BOT,84);c.closePath();c.fillStyle=K.air;c.fill();c.clip();
  b.foam(t+3,fh*142,L,R,6,SUR-6,60,false,1.3);
  b.wave(L,R,SUR,3+5*act,t,BOT+20,hex(K.liq0,K.liq1,gold));
  c.fillStyle=hex(K.band0,K.band1,gold);c.beginPath();for(let x=L-20;x<=R+20;x+=12)c.lineTo(x,585+sin(x*.013-t*.6)*16);c.lineTo(R+20,BOT+20);c.lineTo(L-20,BOT+20);c.fill();
  RG.forEach((r,i)=>{const q=s-(.12+r.o*.62),z=(1-sm(0,.07,q)*(r.keep?.35:1))*(r.keep?1-sm(.93,.975,s):1),f=sm(0,.035,s-(1-r.o)*.02);b.at(r.x,mix(r.y-90,r.y,f)+sin(t*1.3+r.x)*1.5*act,z*f*1.1,r.a,()=>b.rice())});
  RG.forEach((r,i)=>{if(i%3)return;const q=s-(.15+r.o*.62);if(q>0&&q<.17){const e=sm(0,.12,q);b.at(r.x+sin(i*2.3+t)*10+(350-r.x)*.1*e,r.y-(35+i*29%95)*e,back(q/.03)*(1-sm(.13,.17,q))*.95,i+t*.35*(i%2?1:-1),()=>b.sugar(15))}});
  const kp=KO.map(([x,y],i)=>({x:x+sin(t*.55+i*2.1)*13,y:y+cos(t*.7+i*1.6)*9}));                     // 漂う麹。おわりに溶けて消える
  kp.forEach((k,i)=>b.at(k.x,k.y,Math.max(0,back((s-.005-i*.012)/.05))*(1-sm(.74+i*.03,.83+i*.03,s)),0,()=>b.moko(0,0,29-i%2*4,t*1.6+i*2)));
  const end=1-sm(.93,.975,s),pos=YE.map((y,i)=>{const m=y.from<0,q=m?y:YE[y.from],e=m?1:sm(y.b,y.b+.1,s),g=m?back((s-.01)/.05):s>y.b?back((s-y.b)/.09):0;return{x:mix(q.x+22,y.x,e)+sin(t*.8+y.p)*9,y:mix(q.y-20,y.y,e)+cos(t*.65+y.p)*8,g:Math.max(0,g)*end}});
  AL.forEach(a=>{if(s>a.b)b.at(a.x+sin(t*.9+a.p)*5,a.y+cos(t*.7+a.p)*6,Math.max(0,back((s-a.b)/.06))*end,sin(t*1.1+a.p)*.09,()=>b.drop())});
  const PER=1/6;pos.forEach((p,i)=>{if(p.g<.05)return;const u=((s/PER)+i*.37)%1,st=s-u*PER,on=st>Math.max(.14,YE[i].from<0?0:YE[i].b+.08)&&st<.70,d=i%2?1:-1;let sx=1,sy=1;
    if(on&&u>.42&&u<.78){const w=(u-.42)/.36,k=sin(w*Math.PI*3)*(1-w)*.17;sx+=k;sy-=k}
    if(on&&u>.44){const w=(u-.44)/.56;b.at(p.x+(i%2?16:-14)+sin(w*11+i)*8,mix(p.y-30,SUR+10,w*w*(3-2*w)),back(w*5)*(1-sm(.92,1,w)),0,()=>b.bub(10+i%3*3))}
    if(on&&u>.46){const w=(u-.46)/.54;b.at(Math.max(140,Math.min(560,p.x+d*(30+34*sm(0,.6,w)))),p.y+16+30*sm(0,.8,w),back(w*4)*(1-sm(.8,1,w))*.8,0,()=>b.drop())}
    b.at(p.x,p.y,[p.g*sx,p.g*sy],sin(t*.6+i)*.14,()=>b.yeast());
    if(on&&u<.46){const w=u/.44,e=w*w*(3-2*w),x0=kp[YE[i].src].x,y0=kp[YE[i].src].y;b.at(mix(x0,p.x,e)+d*sin(e*Math.PI)*16,mix(y0,p.y,e)-sin(e*Math.PI)*14,back(w*4)*(1-sm(.88,1,w)),e*3.2*d,()=>b.sugar())}});
  b.waveLine(L-16,R+16,SUR,3+5*act,t);
  b.foam(t,fh*104,L,R,7,SUR+4,56,true,0);
  c.restore();
  b.line(()=>b.pot(L,R,TOP,BOT,84),9);b.line(()=>{c.moveTo(L-18,TOP);c.lineTo(L,TOP);c.moveTo(R,TOP);c.lineTo(R+18,TOP)},9);
  b.line(()=>{c.moveTo(L+28,TOP+40);c.lineTo(L+28,TOP+130);c.moveTo(L+28,TOP+158);c.lineTo(L+28,TOP+172)},9,K.white);
}};

/* ---- 5つの工程（小さいので、さらに大きく・少なく） ---- */
// 下ごしらえ：削る → 洗う → 蒸す
S.prep={w:300,h:250,sec:7,still:.13,moon:[0,0,0],paint(c,b,s,t){
  const cut=sm(.06,.32,s),wet=sm(.36,.44,s)*(1-sm(.58,.65,s)),st=sm(.67,.73,s)*(1-sm(.9,.96,s)),rub=sm(.03,.08,s)*(1-sm(.3,.35,s)),z=back(s/.05)*(1-sm(.95,.995,s));
  if(st>0){c.globalAlpha=st;for(let i=0;i<4;i++)b.curl(66+i*56,74+(i%2)*10,60,t+i*1.7,LN,4.5);c.globalAlpha=1}
  [[92,116,-.3],[206,160,-.3]].forEach(([x,y,r],i)=>b.at(x+sin(t*24+i)*1.8*rub,y+sin(t*2.4+i*2)*7*wet,z,r+cut*.5+sin(t*1.8+i)*.15*wet,()=>{
    if(cut<.97)b.shape(()=>c.ellipse(0,0,mix(64,47,cut),mix(41,31,cut),0,0,TAU),K.bran);
    c.fillStyle=K.white;c.beginPath();c.ellipse(cut<.97?6:6,5,46,29,0,0,TAU);c.fill();b.line(()=>c.ellipse(0,0,46,29,0,0,TAU))}));
  if(rub>0)for(let i=0;i<9;i++){const f=(t*.8+i/9)%1,g=i%2,a=i*2.4;c.globalAlpha=rub*(1-f);c.fillStyle=K.bran;c.beginPath();c.arc((g?206:92)+cos(a)*(50+36*f),(g?160:116)+sin(a)*(34+22*f)+f*f*26,5,0,TAU);c.fill()}
  c.globalAlpha=1;
  if(wet>0){const y=mix(262,112,wet);c.globalAlpha=.62;b.wave(-200,500,y,6,t*2,400,K.water);c.globalAlpha=1;b.waveLine(-200,500,y,6,t*2);
    [[60,205],[170,218],[250,196]].forEach(([x,yy],i)=>{if(yy>y+20)b.line(()=>{for(let k=0;k<=8;k++)c.lineTo(x+k*6-24+sin(t+i)*8,yy+sin(k*.8+t*2)*4)},4)})}
  if(st>0)b.at(150,222,[st,1],0,()=>{b.shape(()=>c.roundRect(-118,-10,236,20,6),K.wood);b.line(()=>{for(let i=-3;i<=3;i++){c.moveTo(i*32,-9);c.lineTo(i*32,9)}},3.5)});
}};
// 麹：種をふる → 米がふわふわになる
S.kojiW={w:300,h:250,sec:6,still:.72,dark:true,moon:[150,110,92],paint(c,b,s,t){
  const out=1-sm(.92,.98,s),sow=sm(.03,.08,s)*(1-sm(.26,.32,s));
  if(sow>0)for(let i=0;i<7;i++){const f=(t*.6+i*.37)%1;b.at(48+i*34,14+112*f,sow*(1-sm(.75,1,f)),0,()=>{c.fillStyle=K.white;c.beginPath();c.arc(0,0,5,0,TAU);c.fill()})}   // 種麹（麹菌なので白）
  [[90,166,-.12],[210,165,.1]].forEach(([x,y,r],i)=>{const hop=sin(cl((s-.66-i*.04)/.12)*Math.PI)*18;   // 途中で1度ほぐす
    b.koji(x,y-hop,r,44,27,cl((s-.2-i*.04)/.4)*out,t,14,5,4)});
  b.shape(()=>{c.moveTo(24,176);c.lineTo(24,222);c.lineTo(276,222);c.lineTo(276,176);c.lineTo(262,176);c.lineTo(262,206);c.lineTo(38,206);c.lineTo(38,176);c.closePath()},K.wood);
}};
// 酛：小さな桶で酵母がふえる（1→2→4→8）
const MY=[[150,152],[100,178],[202,180],[98,126],[202,124],[150,196],[150,110],[64,150]].map((p,i)=>i===7?[238,148]:p);
S.moto={w:300,h:250,sec:6,still:.75,moon:[0,0,0],paint(c,b,s,t){
  const x0=48,x1=252,out=1-sm(.92,.97,s);
  c.save();c.beginPath();c.rect(x0,30,x1-x0,200);c.fillStyle=K.air;c.fill();c.clip();b.wave(x0,x1,74,3,t,240,K.liq0);b.waveLine(x0,x1,74,3,t);
  for(let i=0;i<7;i++){const G=i?Math.floor(Math.log2(i))+1:0,B=i?.06+G*.17+(i%3)*.025:0,g=i?(s>B?back((s-B)/.09):0):back(s/.05),q=MY[i?i-2**(G-1):0],e=i?sm(B,B+.12,s):1;
    b.at(mix(q[0]+14,MY[i][0],e)+sin(t*1.2+i)*3,mix(q[1]-12,MY[i][1],e)+cos(t+i*2)*3,Math.max(0,g)*out,sin(t*.8+i)*.15,()=>b.yeast(20))}
  c.restore();
  b.shape(()=>{c.rect(x0-16,34,16,196);c.rect(x1,34,16,196);c.rect(x0-16,216,x1-x0+32,16)},K.wood);
}};
// 醪：大きなタンク。泡が盛り上がって落ち、アルコールがふえる
S.moromi={w:300,h:250,sec:7,still:.52,moon:[0,0,0],paint(c,b,s,t){
  const L=26,R=274,T=20,B=232,Y=106,f=back((s-.12)/.3)*sm(.12,.2,s)*(1-sm(.6,.84,s)),gold=sm(.2,.8,s)*(1-sm(.94,1,s)),out=1-sm(.92,.97,s);
  c.save();c.beginPath();b.pot(L,R,T,B,36);c.closePath();c.fillStyle=K.air;c.fill();c.clip();
  b.foam(t+3,f*62,L,R,4,Y-4,38,false,1.3);b.wave(L,R,Y,4,t,260,hex(K.liq0,K.liq1,gold));
  [[70,212,.2],[116,216,-.3],[164,214,.1],[212,212,-.2],[92,190,-.1],[188,190,.3]].forEach(([x,y,r],i)=>b.at(x,y,back((s-i*.008)/.05)*(i===1||i===3?(1-.35*sm(.5,.6,s))*out:1-sm(.16+(5-i)*.07,.24+(5-i)*.07,s)),r,()=>b.rice(21,13)));
  [[126,150],[178,164]].forEach(([x,y],i)=>b.at(x+sin(t*.8+i*2)*6,y+cos(t+i*2)*4,Math.max(0,back((s-.01-i*.02)/.05))*(1-sm(.74+i*.03,.83+i*.03,s)),0,()=>b.moko(0,0,20,t*1.6+i*2)));
  [[112,176,.18],[190,176,.3],[118,136,.42]].forEach(([x,y,a],i)=>b.at(x+sin(t+i)*4,mix(y+14,y,sm(a,a+.1,s)),life(s,a,a+.24),t*.4+i,()=>b.sugar(10)));
  [[70,152],[230,154]].forEach(([x,y],i)=>b.at(x+sin(t*.9+i*2)*6,y+cos(t*.8+i)*4,back((s-.02-i*.09)/.07)*out*(s>.02+i*.09?1:0),sin(t*.7+i)*.15,()=>b.yeast(19)));
  [[56,200,.36],[242,202,.46],[118,204,.56],[184,204,.66],[150,150,.82]].forEach(([x,y,a],i)=>b.at(x+sin(t+i*2)*3,y,s>a?Math.max(0,back((s-a)/.06))*out:0,0,()=>b.drop(.72)));
  b.waveLine(L,R,Y,4,t);b.foam(t,f*46,L,R,5,Y+4,36,true,0);c.restore();
  b.line(()=>b.pot(L,R,T,B,36),7);b.line(()=>{c.moveTo(L-12,T);c.lineTo(L,T);c.moveTo(R,T);c.lineTo(R+12,T)},7);
}};
// 搾り：押し板が下り、お酒が落ち、布の上に酒粕が残る
S.press={w:300,h:250,sec:6.5,still:.74,moon:[0,0,0],paint(c,b,s,t){
  const f=sm(.12,.66,s)*(1-sm(.94,1,s)),x0=30,x1=206,cb=132,y=mix(40,92,f),lv=mix(232,184,f);
  c.fillStyle=K.air;c.fillRect(x0,18,x1-x0,cb-18);c.fillRect(x0,160,x1-x0,72);
  b.shape(()=>c.roundRect(x0+7,y+12,x1-x0-14,cb-y-14,12),hex(K.liq1,K.white,f));
  for(let i=0;i<8;i++)b.at(x0+30+(i%4)*39+(i>3?-8:4),mix(i>3?74:108,i>3?112:118,f),1-f*.45,(i*1.7%1-.5)*(1-f),()=>b.rice(16,9.5));
  c.save();c.beginPath();c.rect(x0,160,x1-x0,74);c.clip();if(f>.02){b.wave(x0,x1,lv,2.5,t*1.6,240,K.liq1);b.waveLine(x0,x1,lv,2.5,t*1.6)}c.restore();
  if(s>.14&&s<.8)for(let i=0;i<4;i++){const u=(t*.9+i*.27)%1;b.at(x0+28+i*40,mix(cb+12,lv-4,u*u),.5*Math.min(1,u*6)*(1-sm(.9,1,u))*(1-sm(.7,.8,s)),0,()=>b.shape(()=>{c.moveTo(0,-26);c.bezierCurveTo(6,-14,17,-4,17,8);c.arc(0,8,17,0,Math.PI);c.bezierCurveTo(-17,-4,-6,-14,0,-26);c.closePath()},K.liq1,7))}
  b.shape(()=>c.roundRect(x0+4,y,x1-x0-8,14,3),K.wood);b.shape(()=>c.rect((x0+x1)/2-8,4,16,y-4),K.wood);
  c.setLineDash([9,8]);b.line(()=>{c.moveTo(x0,cb+4);c.lineTo(x1,cb+4)},5);c.setLineDash([]);
  b.line(()=>{c.moveTo(x0,18);c.lineTo(x0,cb+4);c.moveTo(x1,18);c.lineTo(x1,cb+4)},6);b.line(()=>b.pot(x0,x1,158,234,12),6);
  const a=sm(.56,.68,s)*(1-sm(.93,.98,s));if(a>0){c.globalAlpha=a;c.fillStyle=K.ink;c.font='800 27px "Hiragino Sans","Yu Gothic",sans-serif';c.textBaseline='middle';c.fillText('酒粕',x1+16,112);c.fillText('お酒',x1+16,206);c.globalAlpha=1}
}};

// 仕上げ：湯で温めた酒を瓶に詰め、栓をする
S.fin={w:300,h:250,sec:6,still:.8,moon:[0,0,0],paint(c,b,s,t){
  const f=sm(.14,.62,s),run=s>.1&&s<.64,cap=sm(.66,.72,s),out=1-sm(.94,.99,s),top=mix(-4,-262,f),col='#fdf8e4';
  b.shape(()=>c.rect(-10,18,172,22),'#c9cdc6');b.shape(()=>c.rect(140,40,20,14),'#c9cdc6');
  if(run){c.fillStyle=col;c.fillRect(146,54,8,20);b.line(()=>{c.moveTo(146,54);c.lineTo(146,74);c.moveTo(154,54);c.lineTo(154,74)},3)}
  c.globalAlpha=.85;[96,204].forEach((x,i)=>{if(run)b.curl(x,96,36,t+i*2,K.warm,5)});c.globalAlpha=1;
  b.at(150,232,.48,0,()=>{c.globalAlpha=1;c.save();c.beginPath();bottle(c);c.closePath();c.fillStyle='#e6eff0';c.fill();c.clip();c.globalAlpha=out;
    if(run){c.fillStyle=col;c.fillRect(-8,-350,16,top+352)}if(f>.01){b.wave(-84,84,top,run?5:1.5,t*1.8,6,col);b.waveLine(-84,84,top,run?5:1.5,t*1.8)}c.restore();
    b.line(()=>bottle(c),9.5);b.line(()=>{c.moveTo(-54,-176);c.lineTo(-54,-60)},9,K.white);
    if(cap*out>0){c.globalAlpha=cap*out;c.fillStyle=LN;c.beginPath();c.roundRect(-30,-366-(1-cap)*50,60,40,7);c.fill();c.globalAlpha=1}});
}};

/* ---- ほかの頁へ行く札の絵 ---- */
const glassy = (b, c, path, y0, y1, col) => { b.shape(path, K.white); c.save(); c.beginPath(); path(); c.clip(); c.fillStyle = col; c.fillRect(-50, y0, 100, y1 - y0); c.restore(); b.line(path, 4); };
const CUP = {   // できあがりの飲み物
  wine: (b, c) => { b.line(() => { c.moveTo(0, 8); c.lineTo(0, 30); c.moveTo(-15, 31); c.lineTo(15, 31); }, 4.5); glassy(b, c, () => { c.moveTo(-17, -31); c.bezierCurveTo(-24, -4, -14, 10, 0, 10); c.bezierCurveTo(14, 10, 24, -4, 17, -31); c.closePath(); }, -14, 12, '#dfe39a'); },
  beer: (b, c) => { b.line(() => c.arc(21, 3, 13, -1.4, 1.4), 5); glassy(b, c, () => c.roundRect(-22, -20, 42, 51, 6), -12, 32, '#f0bf5a'); b.cloud([[-17, -20, 9], [-3, -25, 11], [12, -20, 10]], K.white, true); },
  sake: (b, c) => { b.shape(() => { c.moveTo(-32, -8); c.bezierCurveTo(-30, 14, -18, 22, -13, 24); c.lineTo(13, 24); c.bezierCurveTo(18, 22, 30, 14, 32, -8); c.closePath(); }, K.white, 4); b.shape(() => c.ellipse(0, -8, 32, 13, 0, 0, TAU), K.white, 4); b.line(() => c.ellipse(0, -5, 17, 6.5, 0, 0, TAU), 4); c.fillStyle = '#1f4e79'; c.beginPath(); c.ellipse(0, -5, 6.5, 2.8, 0, 0, TAU); c.fill(); },   // 蛇の目の猪口
};
// くらべる：ワイン・ビール・日本酒が順にはねる
S.cups={w:300,ox:-4.5,h:190,sec:5,still:0,moon:[0,0,0],paint(c,b,s,t){
  [['wine',46,0],['beer',128,0],['sake',230,10]].forEach(([id,x,dy],i)=>{const u=cl((s-.12-i*.2)/.16),z=sin(u*Math.PI);b.at(x,98+dy-z*20,[1.45-z*.04,1.45+z*.05],0,()=>CUP[id](b,c))});
}};
// 2つのタンク：左は糖がぎっしりで酵母が鈍い。右は糖が少しずつできて、アルコールがふえる
S.two={w:330,ox:-15,h:250,sec:7,still:.72,moon:[0,0,0],paint(c,b,s,t){
  const T=34,B=226,out=1-sm(.92,.97,s);
  [[14,140,0],[160,286,1]].forEach(([L,R,right])=>{const m=(L+R)/2,Y=92,f=right?sm(.1,.3,s)*(1-sm(.9,.97,s)):0;
    c.save();c.beginPath();b.pot(L,R,T,B,26);c.closePath();c.fillStyle=K.air;c.fill();c.clip();
    b.foam(t+3,f*30,L,R,3,Y-3,26,false,1.3);b.wave(L,R,Y,right?3.5:1.5,t,250,right?K.liq0:'#f0dfa9');
    if(right){[[-36,206,.2],[2,210,-.2],[38,205,.1]].forEach(([x,y,r])=>b.at(m+x,y,1,r,()=>b.rice(18,11)));
      b.moko(m-26,166,18,t*1.4);
      const u=(t*.45)%1;b.at(mix(m-10,m+16,u),mix(162,142,u)-sin(u*Math.PI)*10,Math.min(1,u*6)*(1-sm(.8,1,u)),u*3,()=>b.sugar(9));
      b.at(m+28+sin(t)*2,136+cos(t*.9)*3,1,sin(t*.8)*.14,()=>b.yeast(17));
      [[-38,128,.2],[34,176,.38],[-4,120,.56],[2,182,.72]].forEach(([x,y,a],i)=>b.at(m+x+sin(t+i*2)*2,y,s>a?Math.max(0,back((s-a)/.06))*out:0,0,()=>b.drop(.6)));
    }else{[[-40,118],[-4,112],[38,122],[-44,154],[40,160],[-30,190],[4,204],[40,198],[-2,176]].forEach(([x,y],i)=>b.at(m+x+sin(t*.4+i*2)*1.5,y,1,i*1.3+t*.06*(i%2?1:-1),()=>b.sugar(10)));
      b.at(m-3,144,1,.45+sin(t*.5)*.05,()=>b.yeast(17))}
    b.waveLine(L,R,Y,right?3.5:1.5,t);b.foam(t,f*22,L,R,4,Y+3,24,true,0);c.restore();
    b.line(()=>b.pot(L,R,T,B,26),6);b.line(()=>{c.moveTo(L-8,T);c.lineTo(L,T);c.moveTo(R,T);c.lineTo(R+8,T)},6)});
}};

/* 紙のざらつき（1度だけ作る） */
const paper=document.createElement('canvas');paper.width=paper.height=200;{const g=paper.getContext('2d'),d=g.createImageData(200,200);let s=9;for(let i=0;i<d.data.length;i+=4){s=s*16807%2147483647;const q=s%255;d.data[i]=d.data[i+1]=d.data[i+2]=q>127?255:0;d.data[i+3]=Math.abs(q-127)*.12}g.putImageData(d,0,0)}

function mount(cv,name){
  const o=S[name],c=cv.getContext('2d'),b=brush(c,o.dark);let t=0,last=0,pat=null;
  function draw(){
    const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const d=Math.min(2,devicePixelRatio||1),W=Math.round(w*d),H=Math.round(h*d);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const go=Kura.motionOK(),k=Math.min(W/o.w,H/o.h),s=go?t/o.sec%1:o.still,T=go?t:o.still*o.sec;
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle=o.dark?K.muro:K.bg;c.fillRect(0,0,W,H);
    c.setTransform(k,0,0,k,(W-o.w*k)/2-(o.ox||0)*k,(H-o.h*k)/2-(o.oy||0)*k);c.lineCap=c.lineJoin='round';
    const m=o.moon;c.fillStyle=o.dark?K.muro2:K.moon;c.beginPath();c.arc(m[0],m[1],m[2],0,TAU);c.fill();
    if(o.floor){c.fillStyle=K.floor;c.fillRect(-3000,o.floor,6000,900)}
    o.paint(c,b,s,T);
    c.setTransform(1,0,0,1,0,0);pat=pat||c.createPattern(paper,'repeat');c.globalCompositeOperation='soft-light';c.fillStyle=pat;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';
  }
  Kura.loop(cv,()=>{const n=performance.now();t+=Math.min(.05,(n-last)/1000);last=n;draw()});
  new ResizeObserver(draw).observe(cv);
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',draw);addEventListener('kura-motion',draw);
  draw();
  return{at(s){const q=t;t=s*o.sec;draw();t=q}};   // 点検用：1周のうち s（0〜1）の1枚を描く
}
/* ---- 麹・酛・醪の頁の大きな絵（Kura.peek の draw から呼ぶ。描く中身と値は各頁）---- */
// 台：高さ LH の座標にそろえ、地・丸・紙のざらつきを付ける。f(部品, 幅, 1pxの大きさ)
let pat2=null;
function stage(c,W,H,LH,dark,moon,f){
  const k=H/LH,w=W/k,b=brush(c,dark);c.save();c.globalAlpha=1;c.fillStyle=dark?K.muro:K.bg;c.fillRect(0,0,W,H);
  c.save();c.scale(k,k);c.lineCap=c.lineJoin='round';c.fillStyle=dark?K.muro2:K.moon;c.beginPath();c.arc(w*moon[0],moon[1],moon[2],0,TAU);c.fill();f(b,w,1/k);c.restore();
  pat2=pat2||c.createPattern(paper,'repeat');c.globalCompositeOperation='soft-light';c.fillStyle=pat2;c.fillRect(0,0,W,H);c.restore();
}
// 温度計：f=0〜1、lv=0 低い／1 高め／2 危ない
function thermo(c,b,x,y0,y1,f,lv,text,px,dark){
  const col=['#6aa9dc',K.warm,'#d9482f'][lv],y=mix(y1-26,y0+12,cl(f));
  b.shape(()=>c.roundRect(x-12,y0,24,y1-y0,12),K.white);c.strokeStyle=col;c.lineWidth=11;c.beginPath();c.moveTo(x,y1-16);c.lineTo(x,y);c.stroke();
  b.shape(()=>c.arc(x,y1-8,19,0,TAU),col);
  c.fillStyle=dark?K.white:K.ink;c.font='800 '+Math.max(24,13*px)+'px "Hiragino Sans","Yu Gothic",sans-serif';c.textAlign='center';c.fillText(text,x,y0-14);c.textAlign='left';
}
// 値 v（個数）に合わせて n 個を1つずつふくらませる。戻り値は大きさ0〜1の列（小さすぎる物はかけらに見えるので0にする）
function slots(st,key,n,v,k){const a=st[key]||(st[key]=[]);for(let i=0;i<n;i++){const to=cl(v-i);a[i]=a[i]==null||k>=1?to:a[i]+(to-a[i])*k}return a.map(z=>z<.35?0:z)}
// 底の米の並び：i番目に消える米の場所（端から順に消えないように）
const spread=(i,m)=>i*(m%5?5:m%3?3:7)%m;
// 凡例：絵と同じ部品で小さく描く。L=[[名前, 倍率, f(部品, c), 地が藍か]…]
function keys(el,L){el.textContent='';L.forEach(([name,z,f,dark])=>{const sp=document.createElement('span'),v=document.createElement('canvas');v.width=v.height=66;v.className='kc';v.setAttribute('aria-hidden','true');
  const c=v.getContext('2d');c.translate(33,33);c.scale(z,z);c.lineCap=c.lineJoin='round';f(brush(c,dark),c);sp.append(v,name);el.append(sp)})}
/* 瓶の形。中心 x=0・底 y=0、高さ 340。首の太さ 20・胴の太さ 78（どれも半分の幅） */
const bottle=c=>{c.moveTo(-20, -338); c.lineTo(-20, -268); c.bezierCurveTo(-22, -238, -78, -236, -78, -190); c.lineTo(-78, -16); c.quadraticCurveTo(-78, 0, -62, 0); c.lineTo(62, 0); c.quadraticCurveTo(78, 0, 78, -16); c.lineTo(78, -190); c.bezierCurveTo(78, -236, 22, -238, 20, -268); c.lineTo(20, -338);};
window.Ehon={CUP,bottle,mount,brush,stage,thermo,slots,spread,keys,K,hex,cl,sm,mix,TAU};
})();
