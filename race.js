(() => {
'use strict';
const W=512,H=288, ROAD=5.05, MAX=28, DIST=116;
const $=id=>document.getElementById(id), C=$('scene'), g=C.getContext('2d',{alpha:false}), key=['gas','brake','left','right'];
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)), mix=(a,b,t)=>a+(b-a)*t, loop=(i,n)=>((i%n)+n)%n;
const copy={
en:{kicker:'ARCADE / TIME ATTACK',title:'Night Circuit',intro:'One car, one lap above the clouds. Beat your own ghost.',speed:'SPEED',lap:'LAP TIME',best:'PERSONAL BEST',sector:'SECTOR',keys:'WASD / ARROWS  ·  P PAUSE',pause:'Pause',resume:'Resume',brake:'Brake',gas:'Gas',tip:'Brake before tight bends. Going wide slows you down. Your record and ghost stay on this device.',back:'← Sky Transit',pit:'PIT LANE / 07',start:'Start lap',retry:'Race again',hold:'RACE PAUSED',finish:'LAP COMPLETE',record:'NEW PERSONAL BEST',unsupported:'Canvas is unavailable in this browser.',left:'Steer left',right:'Steer right',go:'GO'},
zh:{kicker:'街机 / 单圈计时挑战',title:'霓虹夜赛',intro:'云海之上一人一车。下一圈，追上最快的自己。',speed:'速度',lap:'单圈用时',best:'个人最佳',sector:'赛段',keys:'方向键 / WASD  ·  P 暂停',pause:'暂停',resume:'继续',brake:'刹车',gas:'油门',tip:'急弯前先收油或刹车，冲出路沿会减速。最快纪录和影子车只保存在这台设备。',back:'← 返回空岛',pit:'维修区 / 07',start:'开始计时赛',retry:'再跑一圈',hold:'比赛暂停',finish:'完成一圈',record:'刷新个人纪录',unsupported:'当前浏览器不支持画面渲染。',left:'向左转',right:'向右转',go:'出发'}
};
let lang=new URLSearchParams(location.search).get('lang')==='zh'?'zh':'en';
const P=[[19,65],[8,49],[13,25],[34,13],[54,18],[72,8],[101,12],[115,26],[106,40],[82,48],[80,61],[58,68],[42,57],[30,67]];
const pos=(i,t)=>{
 const a=P[loop(i-1,P.length)],b=P[i],c=P[(i+1)%P.length],d=P[(i+2)%P.length];
 return b.map((v,j)=>.5*((2*v)+(-a[j]+c[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(-a[j]+3*v-3*c[j]+d[j])*t*t*t));
};
const path=[],part=[0];for(let i=0;i<P.length;i++)for(let j=0;j<36;j++){const xy=pos(i,j/36);if(path.length)part.push(part.at(-1)+Math.hypot(xy[0]-path.at(-1)[0],xy[1]-path.at(-1)[1]));path.push(xy);}
part.push(part.at(-1)+Math.hypot(path[0][0]-path.at(-1)[0],path[0][1]-path.at(-1)[1]));path.push(path[0]);
const N=576; let at=0;const rail=Array.from({length:N},(_,i)=>{const s=part.at(-1)*i/N;while(part[at+1]<s)at++;const t=(s-part[at])/(part[at+1]-part[at]);return [mix(path[at][0],path[at+1][0],t),mix(path[at][1],path[at+1][1],t)];});
const heading=rail.map((p,i)=>{const q=rail[(i+1)%N];return Math.atan2(q[1]-p[1],q[0]-p[0]);});
const turn=rail.map((_,i)=>{const d=heading[i]-heading[loop(i-1,N)];return clamp(Math.atan2(Math.sin(d),Math.cos(d))*1.2,-.045,.045);});
const hills=rail.map((_,i)=>{const a=i/N*Math.PI*2;return 1.6*Math.sin(a*3+.6)+1.1*Math.sin(a*5-1)+.45*Math.sin(a*9);});
const map='M'+rail.filter((_,i)=>i%4===0).map(p=>p.map(v=>v.toFixed(1)).join(',')).join('L')+'Z';$('mapline').setAttribute('d',map);$('outline').setAttribute('d',map);
const format=t=>{const ms=Math.round(t*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');};
const storeKey='yyz-night-circuit-07-v1';let saved=null;
try{const obj=JSON.parse(localStorage.getItem(storeKey)||'null');if(obj&&Number.isFinite(obj.time)&&obj.time>0&&Array.isArray(obj.ghost)&&obj.ghost.length>=2&&obj.ghost.length<=2401&&obj.ghost.every((p,i,points)=>Array.isArray(p)&&p.length===(i===0||i===points.length-1?2:3)&&p.every(Number.isFinite)))saved=obj;}catch{}
let state='pit',before='',countdown=0,time=0,place=0,speed=0,lane=0,steer=0,trace=[],lastTrace=-1,newRecord=false,previous=0,frameNow=0;
const held=new Set(),pointer=new Map(),down=k=>held.has(k)||Array.from(pointer.values()).includes(k);
function clear(){held.clear();pointer.clear();touch.forEach(el=>el.classList.remove('held'));}
const t=k=>copy[lang][k];
function redraw(){
 const ready=state==='pit'||state==='finish'||state==='paused'||state==='unsupported';
 $('overlay').hidden=!ready;
 $('start').hidden=state==='unsupported';
 const msg=state==='unsupported'?'unsupported':state==='paused'?'hold':state==='finish'?(newRecord?'record':'finish'):'pit';
 $('notice').textContent=t(msg);
 $('start').textContent=t(state==='paused'?'resume':state==='finish'?'retry':'start')+' ↗';
 $('pause').textContent=t(state==='paused'?'resume':'pause');
 $('pause').disabled=!['running','count','paused'].includes(state);
}
function localize(){
 document.documentElement.lang=lang;document.title=t('title')+' · Sky Transit';
 document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=t(el.dataset.t);});
 $('back').textContent=t('back');$('back').href='./?lang='+lang+'#transit';
 $('lang').textContent=lang==='zh'?'EN':'中文';$('lang').setAttribute('aria-label',lang==='zh'?'Switch to English':'切换到简体中文');
 for(const k of ['left','right'])document.querySelector('[data-key="'+k+'"]').setAttribute('aria-label',t(k));
 redraw();
}
function start(){
 if(!['pit','finish','paused'].includes(state))return;
 if(state==='paused'){togglePause();return;}
 state='count';place=0;speed=0;lane=0;steer=0;time=0;countdown=2.8;trace=[[0,0]];lastTrace=0;newRecord=false;redraw();$('start').blur();
}
function togglePause(){
 if(state==='paused'){state=before;redraw();return;}
 if(state!=='running'&&state!=='count')return;
 before=state;state='paused';clear();redraw();
}
$('start').addEventListener('click',start);$('pause').addEventListener('click',togglePause);
$('lang').addEventListener('click',()=>{lang=lang==='zh'?'en':'zh';const url=new URL(location.href);url.searchParams.set('lang',lang);try{history.replaceState(null,'',url);}catch{}localize();});
const code={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
window.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat&&['running','count','paused'].includes(state)){e.preventDefault();togglePause();return;}if(code[e.code]&&['running','count'].includes(state)){e.preventDefault();held.add(code[e.code]);}});
window.addEventListener('keyup',e=>{if(code[e.code])held.delete(code[e.code]);});
const touch=[...document.querySelectorAll('.touch [data-key]')];
touch.forEach(el=>{
 el.addEventListener('pointerdown',e=>{e.preventDefault();if(!['running','count'].includes(state))return;pointer.set(e.pointerId,el.dataset.key);el.setPointerCapture(e.pointerId);el.classList.add('held');});
 const release=e=>{pointer.delete(e.pointerId);el.classList.toggle('held',down(el.dataset.key));};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,release);
 el.addEventListener('contextmenu',e=>e.preventDefault());
});
window.addEventListener('blur',()=>{clear();toggleAuto();});document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();toggleAuto();}});
function toggleAuto(){if(state==='running'||state==='count')togglePause();}
function update(dt){
 if(state==='count'){countdown-=dt;if(countdown<=0){state='running';redraw();}return;}
 if(state!=='running')return;
 const braking=down('brake'),gas=down('gas'), side=Number(down('right'))-Number(down('left'));
 steer+=(side-steer)*Math.min(1,dt*9);
 const edge=Math.abs(lane)>ROAD-.28;
 speed=clamp(speed+(braking?-25:gas?12.5:-4.2)*dt,0,MAX);
 if(edge&&speed>10)speed=Math.max(10,speed-19*dt);
 const k=turn[Math.floor(place)%N];
 lane=clamp(lane+(steer*(.065*speed+.003*speed*speed)-k*speed*speed*.24)*dt,-6.55,6.55);
 let travel=speed*dt, old=place;
 if(place+travel>=N){
  time+=travel>0?dt*(N-old)/travel:0;place=N;
  newRecord=!saved||time<saved.time;
  if(newRecord){
   trace.push([N,lane]);saved={time,ghost:trace.slice()};try{localStorage.setItem(storeKey,JSON.stringify(saved));}catch{}
  }
  state='finish';clear();redraw();return;
 }
 place+=travel;time+=dt;
 if(time-lastTrace>=.1&&trace.length<2400){trace.push([Math.round(place*100)/100,Math.round(lane*100)/100,Math.round(time*1000)/1000]);lastTrace=time;}
}
function ghostAt(){
 if(!saved||state!=='running'||time>=saved.time)return null;
 const a=saved.ghost;let l=0,r=a.length-1;
 const when=i=>i===a.length-1?saved.time:i===0?0:a[i][2];
 while(r-l>1){const m=(r+l)>>1;if(when(m)<time)l=m;else r=m;}
 return [mix(a[l][0],a[r][0],clamp((time-when(l))/Math.max(.001,when(r)-when(l)),0,1)),mix(a[l][1],a[r][1],clamp((time-when(l))/Math.max(.001,when(r)-when(l)),0,1))];
}
const stamp=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
function poly(pts,c){g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill();}
function noise(i){const n=Math.sin(i*127.1+31.75)*43758.5453123;return n-Math.floor(n);}
function glow(x,y,r,c){if(r<1)return;const grd=g.createRadialGradient(x,y,0,x,y,r);grd.addColorStop(0,c);grd.addColorStop(1,'transparent');g.fillStyle=grd;g.fillRect(x-r,y-r,2*r,2*r);}
const sky=document.createElement('canvas');sky.width=W;sky.height=H;
const bg=sky.getContext('2d');
if(g){
 let grad=bg.createLinearGradient(0,0,0,180);
 for(const [p,c] of [[0,'#111226'],[.33,'#2c2144'],[.66,'#744568'],[.86,'#a56c7e'],[1,'#624863']])grad.addColorStop(p,c);
 bg.fillStyle=grad;bg.fillRect(0,0,W,H);
 for(let i=0;i<116;i++){const x=Math.floor(noise(i)*W),y=Math.floor(noise(i+831)*114);bg.fillStyle=i%9===0?'#fff0c6':i%3===0?'#a58dad':'#685b82';bg.fillRect(x,y,i%11===0?2:1,1);if(i%14===0)bg.fillRect(x+1,y-1,1,3);}
 const mx=383,my=68,R=31;
 const aura=bg.createRadialGradient(mx,my,9,mx,my,65);aura.addColorStop(0,'#ffbb9270');aura.addColorStop(1,'#ffb28a00');bg.fillStyle=aura;bg.fillRect(mx-65,my-65,130,130);
 for(let j=-R;j<=R;j++){const half=Math.floor(Math.sqrt(R*R-j*j));bg.fillStyle=j<5?'#ffe2a6':j<16?'#ffca99':'#ffad94';if(j>7&&j%6===0)bg.fillStyle='#b57883';bg.fillRect(mx-half,my+j,2*half+1,1);}
 for(let i=0;i<18;i++){const x=mx-22+noise(i+324)*44,y=my-18+noise(i+548)*39;bg.fillStyle='#a85a781a';bg.fillRect(Math.round(x),Math.round(y),3+i%5,2+i%4);}
}
function background(){
 g.drawImage(sky,0,0);
 const par=lane*.65+Math.sin(place/N*Math.PI*10)*8;
 for(let layer=0;layer<3;layer++){
  const step=[7,5,3][layer], y0=[138,150,164][layer],amp=[56,43,34][layer],pts=[];
  for(let x=-25;x<=W+30;x+=step){
   const a=x+par*(layer+1);
   const ridge=Math.abs(Math.sin(a/(24-layer*5)+layer*2))*.73+Math.sin(a/(47-layer*7)+layer)*.22+noise(layer*51+Math.floor(x/step))*.12;
   pts.push([x,y0-amp*ridge]);
  }
  poly([...pts,[W+30,205],[-25,205]],['#5a4267','#403553','#26253e'][layer]);
  for(let i=1;i<pts.length;i++){const [x,y]=pts[i];if(noise(i+33*layer)>.58&&y<y0-amp*.45)stamp(x,y,step,1,['#8b5b77','#68516f','#483d60'][layer]);}
 }
 for(let i=0;i<27;i++){
  const x=loop(i*73+noise(i)*78-par*2-frameNow*.42,592)-45,y=136+noise(i+241)*82,w=17+noise(i+91)*93;
  stamp(x+9,y-3,w*.69,3,'#df9aa025');stamp(x,y,w,5,'#bd869b37');stamp(x+10,y+5,w*.81,4,'#885f8f38');
 }
 for(let i=0;i<7;i++){
  const x=loop(i*91+32-par*1.9,560)-18,y=128+noise(i+124)*38,w=12+noise(i+41)*23;
  poly([[x-w,y],[x+w,y],[x+w*.73,y+11],[x+w*.16,y+29],[x-w*.29,y+26],[x-w*.83,y+8]],'#222239');
  stamp(x-w,y,w*2,2,'#70506f');stamp(x-w*.65,y-4,w*.9,4,'#35314a');
  for(let j=0;j<4;j++)if(noise(i*7+j)>.45)stamp(x-w*.69+j*5,y-3,2,2,j%2?'#f6b78f':'#96d4e2');
 }
}
function car(x,y,s,ghost,side,brake){
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(s,s);
 if(ghost){g.globalAlpha=.48;}
 const aqua=ghost?'#a8fff4':'#b5e4e0',pink=ghost?'#4eaeaf':'#e95686',pink2=ghost?'#246688':'#812a65', light=ghost?'#a9fff3':brake?'#fff0be':'#ffb071';
 if(!ghost){
  glow(-22,13,32,brake?'#ff71569c':'#fd5e743e');glow(22,13,32,brake?'#ff71569c':'#fd5e743e');
  poly([[-29,9],[-14,9],[-17,40],[-41,40]],'#e7537640');poly([[14,9],[29,9],[41,40],[17,40]],'#e7537640');
  for(let j=0;j<12;j++) {stamp(-30-j*.65,13+j*2.4,10+j*.75,1,j%2?'#f79a9e61':'#cb578f3b');stamp(20,13+j*2.4,10+j*.7,1,j%3?'#ef779a43':'#ffab9854');}
 }
 stamp(-35,11,70,4,'#151629c9');
 const n=side*3.5;
 poly([[-32,8],[-32,-3],[-26,-11],[-19+n,-19],[-12+n,-22],[12+n,-22],[21+n,-18],[29,-9],[33,-2],[33,9]],pink2);
 poly([[-30,-5],[-23,-11],[-19+n,-19],[-11+n,-22],[12+n,-22],[20+n,-17],[27,-8],[30,-3]],pink);
 poly([[-17+n,-17],[-12+n,-20],[11+n,-20],[17+n,-16],[20+n,-10],[-21+n,-10]],'#263248');
 stamp(-14+n,-19,25,2,aqua);stamp(-15+n,-17,9,2,'#6b91ab');stamp(-19+n,-10,39,2,'#f299aa');
 stamp(-10,-8,20,3,'#ba5585');stamp(-33,0,66,10,'#6c2c58');stamp(-33,8,66,4,'#31223a');
 stamp(-27,9,10,6,'#121521');stamp(17,9,10,6,'#121521');stamp(-28,2,56,4,'#241e35');
 stamp(-28,1,13,4,light);stamp(15,1,13,4,light);stamp(-22,2,6,2,'#fff0c3');stamp(16,2,6,2,'#fff0c3');
 stamp(-6,1,12,6,'#1a2134');stamp(-4,2,8,4,aqua);stamp(-3,3,5,1,'#3a566b');stamp(-29,-8,58,1,'#faa4b0');
 g.restore();
}
function stripe(a,b,l,r,color){
 poly([[a.x+a.s*l,a.y],[a.x+a.s*r,a.y],[b.x+b.s*r,b.y],[b.x+b.s*l,b.y]],color);
}
function roof(x,y,s,flip,i){
 const ww=s*4.9,hh=s*2.35;
 poly([[x-ww*.47,y],[x-ww*.47,y-hh*.69],[x,y-hh],[x+ww*.53,y-hh*.69],[x+ww*.53,y]],'#322942');
 poly([[x-ww*.47,y-hh*.69],[x,y-hh],[x+ww*.53,y-hh*.69],[x+.07*ww,y-hh*.52]],'#9c627d');
 poly([[x,y-hh*.66],[x+ww*.53,y-hh*.69],[x+ww*.53,y],[x,y]],'#453453');
 stamp(x-ww*.35,y-hh*.47,ww*.30,hh*.24,'#b37c88');stamp(x+ww*.11,y-hh*.48,ww*.32,hh*.27,'#ffc290');
 stamp(x+ww*.17,y-hh*.43,ww*.18,hh*.18,'#fff5c9');stamp(x-ww*.36,y-hh*.42,ww*.22,Math.max(1,hh*.05),'#ff9b98');
 if(s>8){stamp(x+ww*.24,y-hh*.47,1,hh*.26,'#745069');stamp(x+ww*.11,y-hh*.38,ww*.32,1,'#a77878');glow(x+ww*.22,y-hh*.35,hh*.9,'#ffc08933');}
}
function pine(x,y,s,i){
 const h=s*(1.7+noise(i)*1.75),w=h*(.27+noise(i+123)*.12);
 stamp(x-w*.13,y-h*.8,w*.27,h*.8,'#252335');
 for(let k=0;k<3;k++){
  const yy=y-h*(1-k*.21), ww=w*(.55+k*.25);
  poly([[x,yy],[x+ww,yy+h*.37],[x-ww,yy+h*.37]],k===0?'#3f4653':'#293648');
  poly([[x,yy],[x,yy+h*.37],[x+ww,yy+h*.37]],k===0?'#253342':'#1d2839');
  stamp(x-ww*.7,yy+h*.31,ww*.51,Math.max(1,s*.07),'#59606c');
 }
}
function lamps(a,i){
 const warm=i<N/3||i>N*.77;
 const lit=warm?'#ffcc98':'#a3f4f0';
 for(const dir of [-1,1]){
  if(i%16&&dir===1)continue;
  const x=a.x+a.s*(ROAD+1.15)*dir,y=a.y,s=a.s,h=s*2.7;
  if(x<-70||x>W+70||y<28||y>H+40)continue;
  if(s>4){
   poly([[x,y],[x-s*1.5*dir,y+s*.29],[x-s*2.5*dir,y+s*.14],[x-s*.42*dir,y-s*.12]],warm?'#ffa16b2e':'#8ae4eb27');
   glow(x-s*.43*dir,y,Math.min(44,s*1.5),warm?'#ffbd852b':'#a6ecff2d');
  }
  stamp(x-s*.06,y-h,s*.13,h,'#504060');stamp(x-s*.24,y-s*.18,s*.48,s*.18,'#221d35');
  stamp(x-Math.max(0,dir)*s*.74,y-h,s*.74,s*.19,'#67506f');
  const lx=x-s*.46*dir;
  glow(lx,y-h,Math.min(s*1.22,59),warm?'#ffc48c65':'#92fcf266');
  stamp(lx-s*.34,y-h-s*.12,s*.68,s*.14,'#47334f');stamp(lx-s*.30,y-h+s*.1,s*.60,s*.14,lit);
  if(s>10)stamp(lx-s*.21,y-h+s*.14,s*.42,s*.06,'#fff4d9');
  if(s>3)stamp(x-s*.07,y-h*.74,s*.083,h*.60,warm?'#9b6277':'#668298');
 }
}
function gate(a,i){
 const {s,x,y}=a;const half=ROAD*s+3*s,h=s*3.25, yy=y-h, c=i===14?'#fff1bc':'#a8f2ed';
 if(s<1.1||s>39||yy<-29)return;
 for(const dir of [-1,1]){
  const xx=x+dir*half*.75;
  stamp(xx-s*.18,yy,s*.36,h,'#50425e');stamp(xx-s*.18,yy,s*.09,h,'#c68091');
  stamp(xx-s*.37,y-s*.16,s*.74,s*.16,'#342c48');
 }
 stamp(x-half*.75,yy-s*.45,half*1.5,s*.64,'#35273d');
 stamp(x-half*.75,yy-s*.46,half*1.5,s*.089,'#f289a0');
 stamp(x-half*.75,yy+s*.17,half*1.5,s*.078,c);
 if(s>=4){g.textAlign='center';g.fillStyle=c;g.font='bold '+Math.max(4,Math.floor(s*.47))+'px monospace';g.fillText(i===14?'NIGHT CIRCUIT / 07':i===192?'02 / MOONRIDGE':'03 / CLOUDLINE',x,yy+s*.055);}
}
function render(){
 background();
 const base=Math.floor(place),frac=place-base,h0=mix(hills[base%N],hills[(base+1)%N],frac);
 let direction=-frac*turn[base%N],off=0;const samples=[];
 const bob=(state==='running'?Math.sin(place*1.6)*speed*.008:0);
 for(let j=0;j<=DIST;j++){
  const idx=(base+j)%N,z=j-frac+2.0, s=119/Math.max(1.2,z);
  samples.push({x:W/2+s*(off-lane*.89),y:116+bob+s*(3.25+h0-hills[idx]),s,idx,z});
  off+=direction;direction+=turn[idx]*.61;
 }
 let gh=ghostAt(),ghj=gh?gh[0]-place+.02:null,ghostDone=false;
 for(let j=DIST-1;j>=0;j--){
  const a=samples[j],b=samples[j+1],idx=a.idx;
  if(a.y>b.y+.13){
   const row=Math.floor(idx/3)%2, shoulder=Math.floor(idx/2)%2;
   stripe(a,b,-ROAD-4.2,ROAD+4.2,row?'#38354b':'#32334a');
   stripe(a,b,-ROAD-2.3,ROAD+2.3,row?'#444052':'#3e3b4e');
   stripe(a,b,-ROAD-.16,ROAD+.16,row?'#383749':'#323343');
   stripe(a,b,-ROAD+.28,ROAD-.28,row?'#323243':'#2c2d3f');
   if(idx%4<2)stripe(a,b,-.048,.048,'#a89aab');
   for(const d of [-1,1]){
    const low=d>0?ROAD-.17:-ROAD-.12,high=d>0?ROAD+.12:-ROAD+.17;
    stripe(a,b,low,high,shoulder?'#e995aa':'#89516f');
    if(idx%3!==0){const x=(ROAD+1.13)*d;stripe(a,b,x-.053,x+.053,idx%8<2?'#ffe4ab':'#92788a');}
    const lampDist=Math.min(idx%8,8-idx%8),x=(ROAD-.43)*d;
    if(lampDist<4){const alpha=[.20,.13,.08,.036][lampDist],tone=idx<N/3||idx>N*.77?'255,159,120':'120,217,242';
     stripe(a,b,x-.52,x+.52,'rgba('+tone+','+(alpha*.59)+')');stripe(a,b,x-.22,x+.22,'rgba('+tone+','+alpha+')');}
    if(Math.abs(turn[(idx+8)%N])>.025&&idx%4===0){const k=(ROAD+.67)*d;stripe(a,b,k-.09,k+.09,'#ffe4ac');}
    if(j<48&&idx%2===0){const x=(ROAD+noise(idx+d*7)*2)*d;stripe(a,b,x-.018,x+.043,'#766579');}
   }
   if(idx===14||idx===192||idx===384)for(let k=0;k<18;k++)stripe(a,b,-ROAD+2*ROAD*k/18,-ROAD+2*ROAD*(k+1)/18,k%2?'#513957':'#f4dac0');
   if(j<39){
    const dim=1-j/39,left=lane*.89-.99+steer*.66,right=lane*.89+.99+steer*.66;
    for(const center of [left,right]){const spread=.28+j*.061, intensity=.122*dim*dim;
     stripe(a,b,center-spread,center+spread,'rgba(255,190,117,'+(intensity*.63)+')');
     stripe(a,b,center-spread*.47,center+spread*.47,'rgba(255,214,155,'+intensity+')');
    }
   }
  }
  if(j>=2){
   if(idx%11===2||idx%19===1){const d=idx%2?1:-1,x=a.x+d*(ROAD+2.05+noise(idx)*1.1)*a.s;if(x>-40&&x<W+40)pine(x,a.y,a.s,idx);}
   if(idx%48===20){const d=idx%3?1:-1,x=a.x+d*(ROAD+3.8)*a.s;if(x>-65&&x<W+65)roof(x,a.y,a.s,d,idx);}
   if(idx%8===0)lamps(a,idx);
   if(idx===14||idx===192||idx===384)gate(a,idx);
   if(!ghostDone&&ghj!==null&&ghj>=j&&ghj<j+1){
    const w=ghj-j, s=mix(a.s,b.s,w),x=mix(a.x,b.x,w)+s*gh[1],y=mix(a.y,b.y,w);
    car(x,y-1,Math.min(1.02,s/31),true,0,false);ghostDone=true;
   }
  }
 }
 const x=W/2+lane*3.85,y=230+Math.sin(place*1.8)*Math.min(1,speed*.04);
 const lit=Math.min(base%8,8-base%8)<2;
 if(lit)glow(x,y-8,34,base<N/3||base>N*.77?'#ffb48235':'#94eef736');
 car(x,y,1.15,false,steer,down('brake'));
 if(state==='running'&&speed>7&&Math.abs(lane)>ROAD-.28){
  for(let i=0;i<14;i++){const n=noise(i+Math.floor(frameNow*19)*15);stamp(x+(n-.5)*105,y+14+noise(i+44)*32,1+i%3,1,'#d9ac9460');}
 }
 const vignette=g.createRadialGradient(W/2,H*.58,94,W/2,H*.58,303);vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#110d23a0');
 g.fillStyle=vignette;g.fillRect(0,0,W,H);
}
function telemetry(){
 $('speed').textContent=String(Math.round(speed*6.7)).padStart(3,'0');
 $('time').textContent=format(time);$('best').textContent=saved?format(saved.time):'–';
 $('sector').textContent=Math.min(3,1+Math.floor(place/(N/3)))+' / 3';
 const p=rail[Math.floor(place)%N];$('mapdot').setAttribute('cx',p[0]);$('mapdot').setAttribute('cy',p[1]);
 $('count').textContent=state==='count'?String(Math.ceil(countdown)):state==='running'&&time<.56?t('go'):'';
}
function frame(now){
 const dt=clamp((now-(previous||now))/1000,0,.05);previous=now;
 const active=state==='running'||state==='count'||state==='pit';if(active){if(!reduced||state==='running')frameNow+=dt;update(dt);}
 if(state!==previousState||(active&&(!reduced||state!=='pit')&&now-lastPaint>=(state==='pit'?40:0))){render();telemetry();lastPaint=now;}
 previousState=state;requestAnimationFrame(frame);
}
let previousState='',lastPaint=-100;
if(!g){state='unsupported';$('pause').disabled=true;localize();return;}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
localize();render();telemetry();requestAnimationFrame(frame);
})();