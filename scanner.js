'use strict';
(() => {
const candidates=[[[1,1],[2,2]],[[1,2],[2,1]],[[1,3],[2,0]],[[3,1],[0,2]]];
const base=Array.from({length:32},(_,i)=>[i%4,Math.floor(i/16),Math.floor(i/4)%4]);
const projectors=[(x,z)=>x,(x,z)=>z,(x,z)=>x+z];
const views=[4,4,7];
function signature(candidate,view){
  const project=projectors[view],n=views[view],result=Array.from({length:3},()=>Array(n).fill(0));
  for(const [x,y,z] of base)result[2-y][project(x,z)]=1;
  for(const [x,z] of candidates[candidate])result[0][project(x,z)]=1;
  return result;
}
const patterns=candidates.map((_,c)=>views.map((_,v)=>signature(c,v)));
const compare=(a,v)=>patterns[a][v][0].join('')===patterns[0][v][0].join('');
const matching=mask=>candidates.map((_,i)=>i).filter(i=>views.every((_,v)=>!(mask&(1<<v))||compare(i,v)));
if(typeof module==='object'&&module.exports)module.exports={signature,matching,compare};
if(typeof document==='undefined')return;
const t={
 en:{sector:'SIDE ROUTE / LOST SIGNAL',title:'Scanner Ruins',intro:'An old survey station found a buried relic. Its shape is lost, but the scanners still work. Catch its shadow from three angles and bring it back.',view:'EXCAVATION SITE',rotate:'DRAG TO ORBIT',fallback:'The view is unavailable. The scan grids and puzzle still work.',scans:'Take a scan',scanHelp:'Each scanner shows a flat silhouette. Compare its lit squares against the fragments below.',rebuild:'Choose a reconstruction',choiceHelp:'Switch angles to compare the same view. The three captured views are needed to restore the relic.',restore:'Restore relic ↗',hint:'Read field note',reset:'Reset',footer:'A playful sketch about reconstructing space from observations.',angles:['Front','Side','Diagonal'],capture:'Capture scan',captured:'Scan captured',fragment:'Fragment',open:'No scans yet',fits:'Fits captured views',miss:'Conflicts with',back:'← Sky Transit',left:'Rotate left',right:'Rotate right',none:'The array is ready. Capture a view to start.',pick:'All views captured. Pick a fragment, then restore it.',win:'Relic restored. The survey beacon is back online.',notes:['The low platform looks the same in every fragment. Compare the top row.','One view can hide differences. Keep it and scan from another angle.','Two silhouettes still leave a choice. Find the angle you haven’t captured.','Compare the amber squares of a fragment with the captured top row at each angle.'],remain:n=>n+' fragments fit the evidence so far.',bits:a=>a.map((b,i)=>b?i+1:null).filter(Boolean).join(', '),top:'Top row, lit columns'},
 zh:{sector:'空轨支线 / 失落的信号',title:'扫描遗迹',intro:'废弃的测绘站发现了一件埋藏的遗物。形状已丢失，扫描阵列却还在工作。换三个角度记录轮廓，把它复原。',view:'遗迹发掘现场',rotate:'拖动旋转视角',fallback:'场景无法显示，仍可用扫描网格完成谜题。',scans:'采集轮廓',scanHelp:'每次扫描只会得到平面的剪影。对照下方碎片，看哪些格子亮了。',rebuild:'选择重建形状',choiceHelp:'切换角度，对比同一方向的轮廓。集齐三张扫描图才能复原。',restore:'复原遗物 ↗',hint:'查看现场笔记',reset:'重置',footer:'一个关于如何从观测重建空间的小游戏。',angles:['正面','侧面','斜向'],capture:'采集扫描',captured:'已采集',fragment:'碎片',open:'尚未扫描',fits:'符合已采集轮廓',miss:'不吻合：',back:'← 返回空中轨道',left:'向左旋转',right:'向右旋转',none:'阵列已就绪，选一个方向开始扫描。',pick:'扫描已完成。选好碎片，再复原遗物。',win:'遗物已复原，遗迹信标重新点亮。',notes:['碎片的底座都一样。先看轮廓最上面一排。','一个方向会把部分差异叠在一起。保留这张图，换个角度扫描。','两张轮廓还无法锁定碎片，试试剩下的方向。','逐个切换角度，比较碎片与扫描结果最上排的亮格。'],remain:n=>'还有 '+n+' 个碎片符合已有轮廓。',bits:a=>a.map((b,i)=>b?i+1:null).filter(Boolean).join('、'),top:'顶排亮格列号'}
};
const get=id=>document.getElementById(id), langValue=new URLSearchParams(location.search).get('lang');
let lang=langValue==='zh'?'zh':'en',mask=0,selected=-1,view=0,latest=-1,solved=false,wrong=false,hinted=false;
let camera=.73, drag=null, pulseStart=null,frame=0;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=get('scene');
let ctx;
try{ctx=canvas.getContext('2d');}catch{}
const readout=get('readings');
function node(tag,text,cls){
 const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;
}
function btn(where,i,cls,click){
 const e=node('button',undefined,cls);e.type='button';e.dataset.index=i;e.addEventListener('click',click);get(where).append(e);return e;
}
function scan(i){
 if(solved)return;
 mask|=1<<i;view=latest=i;wrong=false;
 if(ctx&&!motion.matches)pulseStart=performance.now();
 update();
}
const scanBtns=views.map((_,i)=>btn('scans',i,'scan',()=>scan(i)));
const viewBtns=views.map((_,i)=>btn('views',i,'',()=>{view=i;update();}));
const choiceBtns=candidates.map((_,i)=>btn('choices',i,'candidate',()=>{if(!solved){selected=i;wrong=false;update();}}));
function matrix(rows,n){
 const m=node('span',undefined,'matrix');m.setAttribute('aria-hidden','true');m.style.setProperty('--cols',n);
 for(let y=0;y<rows.length;y++)for(let col=0;col<n;col++)m.append(node('i',undefined,rows[y][col]?(y===0?'top':'hit'):''));
 return m;
}
function update(){
 const s=t[lang], survived=matching(mask),count=views.filter((_,i)=>mask&(1<<i)).length;
 document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=s.title+' · Sky Transit';
 document.querySelectorAll('[data-copy]').forEach(el=>{el.textContent=s[el.dataset.copy];});
 get('back').href='./?lang='+lang+'#transit';get('back').textContent=s.back;
 get('left').setAttribute('aria-label',s.left);get('right').setAttribute('aria-label',s.right);
 get('lang').textContent=lang==='zh'?'EN':'中文';get('lang').setAttribute('aria-label',lang==='zh'?'Switch to English':'切换到简体中文');
 readout.textContent='0'+count+' / 03';
 scanBtns.forEach((b,i)=>{
  const isOn=Boolean(mask&(1<<i)),label=isOn?s.captured:s.capture,rows=patterns[0][i],words=node('span');
  b.dataset.captured=String(isOn);b.setAttribute('aria-pressed',String(i===latest));
  b.setAttribute('aria-label',s.angles[i]+': '+label+(isOn?'. '+s.top+' '+s.bits(rows[0]):''));
  words.append(node('strong',s.angles[i]),node('small',label));b.replaceChildren(words,matrix(isOn?rows:[],views[i]));
 });
 viewBtns.forEach((b,i)=>{b.textContent=s.angles[i];b.setAttribute('aria-pressed',String(view===i));});
 choiceBtns.forEach((b,i)=>{
  const rows=patterns[i][view], name=s.fragment+' '+String.fromCharCode(65+i);
  const misses=s.angles.filter((_,v)=>(mask&(1<<v))&&!compare(i,v));
  const state=!count?s.open:(misses.length?s.miss+' '+misses.join(lang==='zh'?'、':', '):s.fits);
  b.setAttribute('aria-pressed',String(selected===i));
  b.setAttribute('aria-disabled',String(solved));
  b.setAttribute('aria-label',name+'. '+s.angles[view]+'. '+s.top+' '+s.bits(rows[0])+'. '+state);
  b.dataset.match=!count?'':(survived.includes(i)?'yes':'no');
  b.replaceChildren(node('strong',name),matrix(rows,views[view]),node('small',state));
 });
 get('restore').disabled=mask!==7||selected<0;
 get('restore').setAttribute('aria-disabled',String(solved||get('restore').disabled));
 const msg=solved?s.win:wrong?(s.miss+' '+s.angles.filter((_,i)=>!compare(selected,i)).join(lang==='zh'?'、':', ')):mask===7?s.pick:mask?s.remain(survived.length):s.none;
 if(get('status').textContent!==msg)get('status').textContent=msg;
 const note=hinted?s.notes[count]:'';
 if(get('field-note').textContent!==note)get('field-note').textContent=note;
 paint();
}
get('hint').onclick=()=>{hinted=!hinted;get('hint').setAttribute('aria-expanded',String(hinted));update();};
get('hint').setAttribute('aria-controls','field-note');get('hint').setAttribute('aria-expanded','false');
get('restore').onclick=()=>{if(mask!==7||selected<0||solved)return;solved=matching(mask).includes(selected);wrong=!solved;if(solved&&ctx&&!motion.matches)pulseStart=performance.now();update();};
get('reset').onclick=()=>{mask=0;selected=latest=-1;view=0;solved=wrong=hinted=false;get('hint').setAttribute('aria-expanded','false');camera=.73;pulseStart=null;update();};
get('lang').onclick=()=>{lang=lang==='zh'?'en':'zh';const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);update();};

const colors={
 basalt:['#34484e','#20323b','#263840'],dark:['#293d44','#1d2a35','#25363c'],raw:['#556363','#35444a','#424f52'],
 stone:['#7d9084','#43575a','#60716f'],moss:['#819b7b','#4d665c','#657f6d'],brick:['#b3a07f','#645c52','#897d6b'],
 brass:['#cfac74','#806647','#a4895b'],screen:['#b7f3d9','#327b76','#549c91'],gem:['#f1ffcf','#4c997e','#8bdbab'],
 cap:['#f8dca1','#916e4c','#c6a067'],wire:['#86c6b0','#386962','#68a68f']
};
const geometry=[];
const add=(x,y,z,w,h,d,p,group=geometry)=>group.push([x,y,z,w,h,d,colors[p]]);
let seed=8263;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let x=-5;x<=5;x++)for(let z=-4;z<=4;z++){
 if(Math.abs(x)*.72+Math.abs(z)>(5.9+rand()*.95))continue;
 const pile=.40+rand()*1.28+(6-Math.abs(x)-Math.abs(z))*.22;
 add(x-.48,-pile,z-.48,.96,pile-.24,.96,rand()<.4?'dark':'basalt');
 add(x-.493,-.3,z-.493,.986,.30,.986,rand()<.35?'stone':rand()<.6?'raw':'moss');
 for(let j=0;j<2;j++)if(rand()<.7)add(x-.38+rand()*.5,0,z-.38+rand()*.5,.11+rand()*.12,.017,.10+rand()*.15,rand()<.55?'raw':'moss');
}
for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)add(x-.49,0,z-.49,.98,.27,.98,(x+z)%2?'brick':'stone');
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 add((i-2)*.56,.27,(j-2)*.56,.548,.68,.548,(i+j)%2?'dark':'basalt');
 add((i-2)*.56,.95,(j-2)*.56,.54,.035,.54,(i+j)%2?'wire':'raw');
}
const stations=[[-3.5,2.6],[-3.2,-2.5],[3.1,-1.9]];
stations.forEach(([x,z],i)=>{
 add(x-.45,.005,z-.45,.9,.18,.9,'dark');
 add(x-.31,.18,z-.31,.62,.22,.62,'stone');
 add(x-.12,.4,z-.12,.24,1.43,.24,'brass');
 add(x-.32,1.61,z-.32,.64,.38,.64,'basalt');
 add(x-.28,1.68,z-.34,.56,.23,.07,'screen');
 add(x-.34,1.68,z-.27,.07,.23,.54,'screen');
 add(x-.41,1.99,z-.39,.82,.095,.78,'brass');
 add(x-.085,2.08,z-.085,.17,.25,.17,'gem');
 for(let q=0;q<4;q++)add(x+(q+1)*.27*(x<0?1:-1),.026,z-.041,.25,.04,.08,i===1?'brass':'wire');
});
for(const [x,z,h] of [[2.78,2.88,3],[-.18,3.2,2],[3.75,.85,4],[.8,-3.1,2]]){
 add(x-.41,.01,z-.41,.82,.22,.82,'raw');
 for(let i=0;i<h;i++)add(x-.29+(i%2)*.08,.23+i*.33,z-.29,.58,.322,.58,i%2?'brick':'stone');
 if(h===3){add(x-.43,1.225,z-.37,.83,.17,.72,'brick');add(x-.07,1.396,z-.07,.14,.25,.14,'cap');}
}
for(let i=0;i<28;i++){
 const x=(rand()-.5)*10,z=(rand()-.5)*8;if(Math.abs(x)+Math.abs(z)<3.5)continue;
 add(x,.015,z,.10+rand()*.32,.06+rand()*.15,.12+rand()*.25,i%3?'moss':'brick');
}
const stars=Array.from({length:72},()=>[rand(),rand(),rand()]);
function polygon(points,color,stroke){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.6;ctx.stroke();}
}
function paint(now=performance.now()){
 if(!ctx)return;
 if(frame){cancelAnimationFrame(frame);frame=0;}
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const dpr=Math.min(devicePixelRatio||1,1.65),width=Math.round(w*dpr),height=Math.round(h*dpr);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const sky=ctx.createRadialGradient(w*.44,h*.35,0,w*.5,h*.48,w*.71);
 sky.addColorStop(0,'#36585a');sky.addColorStop(.56,'#213c44');sky.addColorStop(1,'#172a35');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 for(const [x,y,a] of stars){ctx.fillStyle=a>.86?'#c3e5ccab':'#b3d5c247';ctx.fillRect(Math.round(x*w),Math.round(y*h*.80),a>.8?2:1,a>.8?2:1);}
 for(let j=0;j<5;j++){
  const xx=(j*257%109)/108*w,yy=h*(.42+(j*44%101)/230);
  ctx.fillStyle=j%2?'#b3d5be12':'#80a6ab18';
  ctx.fillRect(Math.round(xx-w*.095),Math.round(yy),w*.19,8);
  ctx.fillRect(Math.round(xx-w*.035),Math.round(yy-7),w*.12,7);
 }
 const s=Math.min(w/15.8,h/10.3),c=Math.cos(camera),q=Math.sin(camera);
 const trans=(x,y,z)=>[w*.50+(c*x-q*z)*s,h*.54+(q*x+c*z)*s*.48-y*s];
 const depth=(x,y,z)=>q*x+c*z+y*.24;
 const outline='#0c1e2545';
 const visible=geometry.slice(),effects=[];
 let p=pulseStart===null?1:(now-pulseStart)/950;
 if(p>=1||motion.matches){pulseStart=null;p=1;}
 if(solved){
  for(const [x,y,z] of base){
   const u=(x-2)*.56,v=(z-2)*.56;
   add(u,.98+y*.34,v,.548,.33,.548,(x+y+z)%3?'wire':'screen',visible);
  }
  for(const [x,z] of candidates[0])add((x-2)*.56,1.66,(z-2)*.56,.548,.42,.548,'gem',visible);
 }else{
  add(-.33,1.16,-.31,.6,.60,.60,'dark',visible);
  add(-.40,1.34,-.39,.74,.085,.76,'brass',visible);
  add(-.19,1.76,-.20,.32,.085,.34,'screen',visible);
 }
 if(latest>=0){
  const [sx,sz]=stations[latest];add(sx-.082,2.31,sz-.085,.162,.12,.17,'cap',visible);
 }
 visible.sort((a,b)=>depth(a[0]+a[3]/2,a[1]+a[4]/2,a[2]+a[5]/2)-depth(b[0]+b[3]/2,b[1]+b[4]/2,b[2]+b[5]/2));
 for(const [x,y,z,a,b,d,shades] of visible){
  const tx=x+a,ty=y+b,tz=z+d,xb=q>=0?tx:x,zb=c>=0?tz:z;
  polygon([trans(xb,y,z),trans(xb,y,tz),trans(xb,ty,tz),trans(xb,ty,z)],shades[1],outline);
  polygon([trans(x,y,zb),trans(tx,y,zb),trans(tx,ty,zb),trans(x,ty,zb)],shades[2],outline);
  polygon([trans(x,ty,z),trans(tx,ty,z),trans(tx,ty,tz),trans(x,ty,tz)],shades[0],outline);
 }
 if(latest>=0){
  const [sx,sz]=stations[latest],origin=trans(sx,1.86,sz),target=trans(0,.97+1.12*p,0);
  const glow=ctx.createRadialGradient(origin[0],origin[1],0,origin[0],origin[1],s*1.05);
  glow.addColorStop(0,'#dfffc771');glow.addColorStop(1,'#dfffc700');ctx.fillStyle=glow;
  ctx.fillRect(origin[0]-s*1.05,origin[1]-s*1.05,s*2.1,s*2.1);
  polygon([origin,[target[0]-s*.68,target[1]+s*.26],[target[0]+s*.63,target[1]+s*.12]],p<1?'#9effdd31':'#9effdd18');
  if(p<1&&!solved){
   const y=.56+p*1.62;
   polygon([trans(-1.16,y,-1.16),trans(1.16,y,-1.16),trans(1.16,y,1.16),trans(-1.16,y,1.16)],'#8deccb30','#c9ffe9ab');
  }
 }
 if(solved){
  const [x,y]=trans(0,2.2,0),radius=s*2.2;
  const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,'#c8ffd952');glow.addColorStop(1,'#c8ffd900');
  ctx.fillStyle=glow;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  for(let i=0;i<11;i++){const star=s*(.47+(i%7)*.16),a=i*2.39;ctx.fillStyle=i%3?'#c8eabb':'#ecca94';ctx.fillRect(x+Math.sin(a)*star,y+Math.cos(a)*star*.8,2,2);}
 }
 if(pulseStart!==null)frame=requestAnimationFrame(paint);
}
if(ctx){
 canvas.addEventListener('pointerdown',e=>{if(e.isPrimary)drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};});
 canvas.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved){if(Math.abs(dx)>5&&Math.abs(dx)>Math.abs(dy)){canvas.setPointerCapture(e.pointerId);drag.moved=true;}else return;}
 camera=(camera+dx*.012)%(Math.PI*2);drag.x=e.clientX;drag.y=e.clientY;paint();
 });
 ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(type=>canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;}));
 get('left').onclick=()=>{camera-=Math.PI/8;paint();};get('right').onclick=()=>{camera+=Math.PI/8;paint();};
 if('ResizeObserver' in window)new ResizeObserver(()=>paint()).observe(canvas);else window.addEventListener('resize',()=>paint());
}else{
 canvas.hidden=true;get('no-scene').hidden=false;document.querySelector('.viewbar').hidden=true;
}
update();
})();
