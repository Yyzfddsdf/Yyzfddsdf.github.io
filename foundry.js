(() => {
'use strict';
const $=id=>document.getElementById(id), params=new URLSearchParams(location.search);
let zh=params.get('lang')==='zh', n=2, state, last=null, view=null;
const copy={kicker:['LOGISTICS PUZZLE / STATION 08','物流谜题 / 第 08 站'],title:['Twin Rail Foundry','双轨工坊'],intro:['Two cranes. One press. Keep a tray loaded to save the next trip.','两台吊机，一座压机。把托盘留在位，下次就能少搬一次。'],camera:['FOUNDRY CAM / DUSK','工坊镜头 / 暮色'],row:['ROW TRAY A','行托盘 A'],col:['COLUMN TRAY B','列托盘 B'],reset:['Reset','重置'],cost:['ENERGY USED','已用能量'],goal:['BEST POSSIBLE','最少能量'],done:['TILES DONE','已完成'],rule:['Select any unfinished tile. A row change costs 3; a column change costs 1. The first tile loads both trays.','任选一块未完成的砖。换行耗 3 点，换列耗 1 点。第一块需要搬两个托盘。'],foot:['Each tile is one matrix product entry. The order changes the energy bill, not the result.','每块砖对应矩阵乘积的一格。改变加工顺序会改变能耗，结果不变。']};
const tr=(en,cn)=>zh?cn:en;
const A=[[1,2],[-1,3],[2,0]], B=[[4,0,-2],[1,3,5]];
const cost=(a,b,r,c)=>(a===r?0:3)+(b===c?0:1);
function fresh(){return {a:-1,b:-1,total:0,filled:new Set()};}
function place(s,r,c,size){
 if(!Number.isInteger(r)||!Number.isInteger(c)||r<0||c<0||r>=size||c>=size||s.filled.has(r*size+c))return null;
 const move={r,c,row:s.a!==r,col:s.b!==c,delta:cost(s.a,s.b,r,c)};
 s.filled.add(r*size+c);s.a=r;s.b=c;s.total+=move.delta;return move;
}
function optimum(size){
 const end=(1<<(size*size))-1,memo=new Map();
 function solve(mask,r,c){if(mask===end)return 0;const key=[mask,r,c].join(',');if(memo.has(key))return memo.get(key);let best=Infinity;
 for(let i=0;i<size*size;i++)if(!(mask&(1<<i))){const a=Math.floor(i/size),b=i%size;best=Math.min(best,cost(r,c,a,b)+solve(mask|(1<<i),a,b));}
 memo.set(key,best);return best;} return solve(0,-1,-1);
}
const goals={2:optimum(2),3:optimum(3)};
function setLanguage(){
 document.documentElement.lang=zh?'zh-CN':'en';document.title=tr('Twin Rail Foundry · Sky Transit','双轨工坊 · 空岛航线');
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=copy[el.dataset.t][zh?1:0]);
 $('lang').textContent=tr('中文','English');$('back').textContent=tr('← Sky Transit','← 空岛航线');$('back').href='./?lang='+tr('en','zh')+'#transit';
 document.querySelector('.modes').setAttribute('aria-label',tr('Difficulty','难度'));document.querySelector('.view').setAttribute('aria-label',tr('3D foundry','三维工坊'));
 update();
}
function start(size){
 n=size;state=fresh();last=null;const g=$('grid');g.style.setProperty('--n',n);g.replaceChildren();
 const axis=(text,cls='')=>{const el=document.createElement('span');el.className='axis '+cls;el.textContent=text;g.append(el);};
 axis('');for(let c=0;c<n;c++)axis('B'+(c+1));
 for(let r=0;r<n;r++){axis('A'+(r+1),'row');for(let c=0;c<n;c++){
 const b=document.createElement('button');b.className='tile';b.dataset.r=r;b.dataset.c=c;b.innerHTML='<b></b><span></span>';
 b.addEventListener('click',()=>{const m=place(state,r,c,n);if(!m)return;last=m;update();view?.move(m);});g.append(b);
 }}
 $('easy').setAttribute('aria-pressed',String(n===2));$('hard').setAttribute('aria-pressed',String(n===3));view?.reset();update();
}
function update(){
 const pad=x=>String(x).padStart(2,'0');
 $('cost').textContent=pad(state.total);$('goal').textContent=pad(goals[n]);$('done').textContent=state.filled.size+'/'+(n*n);
 $('loadedA').textContent=state.a<0?'—':'A'+(state.a+1)+' · '+A[state.a].join(' / ');
 $('loadedB').textContent=state.b<0?'—':'B'+(state.b+1)+' · '+B.map(row=>row[state.b]).join(' / ');
 for(const b of document.querySelectorAll('.tile')){
 const r=Number(b.dataset.r),c=Number(b.dataset.c),done=state.filled.has(r*n+c),v=A[r].reduce((sum,a,i)=>sum+a*B[i][c],0),d=cost(state.a,state.b,r,c);
 b.querySelector('b').textContent=done?String(v):'·';b.querySelector('span').textContent=done?'✓':'+'+d;
 b.setAttribute('aria-disabled',String(done));b.setAttribute('aria-label',tr('Tile '+(r+1)+', '+(c+1)+(done?', result '+v:', cost '+d),'第 '+(r+1)+' 行，第 '+(c+1)+' 列'+(done?'，结果 '+v:'，耗能 '+d)));
 }
 const done=state.filled.size===n*n;
 $('status').textContent=done?(state.total===goals[n]?tr('Optimal run. Every tray move counted.','达成最省能耗！') : tr('Run complete. Can you save '+(state.total-goals[n])+' energy?','加工完成。试试看能不能省下 '+(state.total-goals[n])+' 点。'))
 :last?(last.row&&last.col?tr('Both cranes moved.','两台吊机都移动了。'):last.row?tr('Amber crane moved. Column tray stayed.','琥珀吊机换了行托盘，列托盘没动。'):tr('Mint crane moved. Row tray stayed.','薄荷吊机换了列托盘，行托盘没动。')):tr('Choose your first tile.','选一块砖开始。');
}
$('easy').onclick=()=>{if(n!==2)start(2);};$('hard').onclick=()=>{if(n!==3)start(3);};$('reset').onclick=()=>start(n);
$('lang').onclick=()=>{zh=!zh;params.set('lang',tr('en','zh'));history.replaceState(null,'','?'+params.toString());setLanguage();};
start(2);setLanguage();
function setup(){
 const T=window.THREE;if(!T)return null;
 const host=$('stage'), scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,7,-7,.1,100);
 const probe=document.createElement('canvas');
 let renderer;
 try{if(!probe.getContext('webgl2')&&!probe.getContext('webgl'))throw Error('No WebGL');
 renderer=new T.WebGLRenderer({canvas:probe,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 }catch{renderer=software(T);}
 function software(T){
  const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d');
  let w=1,h=1;
  const sides=[[[4,5,6,7],[0,1,0],1.15],[[1,2,6,5],[1,0,0],.64],[[2,3,7,6],[0,0,1],.82],[[0,1,5,4],[0,0,-1],.9],[[0,3,7,4],[-1,0,0],.91]];
  const points=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]];
  const rgb=(color,x,y,z,scale,emit)=>{
   const warm=Math.max(0,1-Math.hypot(x+2,y-2,z+1.5)/6)*.24,cool=Math.max(0,1-Math.hypot(x-3,y-2,z-2)/6)*.19;
   const c=[color>>16,(color>>8)&255,color&255];
   return 'rgb('+c.map((v,i)=>Math.min(255,Math.round(v*(scale+emit*.48)+warm*[255,134,62][i]+cool*[37,200,174][i]))).join(',')+')';
  };
  return {domElement,setSize(a,b){w=a;h=b;const d=Math.min(devicePixelRatio,1.5);domElement.width=Math.round(a*d);domElement.height=Math.round(b*d);ctx.setTransform(d,0,0,d,0,0);},render(s,c){
   s.updateMatrixWorld(true);c.updateMatrixWorld(true);
   const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#172d40');sky.addColorStop(.62,'#345963');sky.addColorStop(1,'#132936');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
   const faces=[];s.traverseVisible(o=>{if(!o.isMesh)return;
    const vertices=points.map(v=>{const p=new T.Vector3(v[0]/2,v[1]/2,v[2]/2).applyMatrix4(o.matrixWorld);return p.project(c);});
    const pos=new T.Vector3().setFromMatrixPosition(o.matrixWorld);
    for(const [idx,normal,shade] of sides){if(c.position.x*normal[0]+c.position.y*normal[1]+c.position.z*normal[2]<=0)continue;
     const pts=idx.map(i=>vertices[i]);faces.push({pts,layer:o.userData.layer??0,depth:pts.reduce((a,p)=>a+p.z,0)/4,color:rgb(o.material.color.getHex(),pos.x,pos.y,pos.z,shade,o.material.emissiveIntensity||0)});}
   });
   faces.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);for(const face of faces){ctx.beginPath();face.pts.forEach((v,i)=>{const x=(v.x+1)*w/2,y=(1-v.y)*h/2;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();ctx.fillStyle=ctx.strokeStyle=face.color;ctx.lineWidth=.55;ctx.fill();ctx.stroke();}
  }};
 }
 const geom=new T.BoxGeometry(1,1,1), material=new Map();
 const box=(x,y,z,w,h,d,color,g=scene,emit=0)=>{
 const key=color+':'+emit;if(!material.has(key))material.set(key,new T.MeshStandardMaterial({color,roughness:.78,emissive:color,emissiveIntensity:emit}));
 const o=new T.Mesh(geom,material.get(key));o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=!emit;o.receiveShadow=true;g.add(o);return o;
 };
 const amber=0xffad63,mint=0x71f1cd,iron=0x465c65,dark=0x20303a;
 scene.add(new T.HemisphereLight(0xb9deff,0x303040,1.25));
 const sun=new T.DirectionalLight(0xffbf82,2.1);sun.position.set(-9,13,-7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:35});scene.add(sun);
 const rim=new T.DirectionalLight(0x78a9ff,.85);rim.position.set(8,5,6);scene.add(rim);
 function bulb(x,y,z,col,power){const l=new T.PointLight(col,power,7);l.position.set(x,y,z);scene.add(l);}
 box(0,-1.05,0,11.6,.7,8.8,0x192c3b).userData.layer=-2;box(0,-.63,0,12,.22,9,0x5a7377).userData.layer=-2;
 for(let x=0;x<12;x++)for(let z=0;z<9;z++)box(x-5.5,-.46,z-4,.976,.16,.976,[0x42555d,0x4d6669,0x394d55,0x465d63][(x*17+z*7+x*z)%4]).userData.layer=-1;
 for(let i=0;i<18;i++){const k=(i*73)%17;box((i%9)-4,-1.6-(k%4)*.18,i<9?-2.9:2.7,1.1,1.4+(k%3)*.48,2, i%3?0x253943:0x304653).userData.layer=-2;}
 for(let x=-5;x<=5;x+=1){box(x,-.32,4.18,.73,.12,.21,x%2?0xb57c46:0x202a32);box(x,.05,-4.22,.08,.78,.08,iron);}
 box(0,.42,-4.22,10,.08,.1,iron);
 function gantry(z,col){
  for(const x of [-4.9,4.9]){box(x,1.38,z,.4,3.55,.46,iron);box(x,-.13,z,.76,.44,.77,dark);box(x,2.36,z,.46,.15,.51,col,scene,.34);}
  for(const dz of [-.29,.29])box(0,3.0,z+dz,10.2,.20,.17,iron);
  for(let x=-4;x<=4;x+=.6)box(x,3.08,z,.13,.10,.69,0x65767b);
  for(let i=0;i<3;i++){const x=-3.5+i*3.5;box(x,-.29,z,1.28,.13,.94,dark);box(x,-.21,z,1.12,.06,.73,col,scene,.09);}
  const cab=new T.Group();cab.position.set(-4.25,0,z);scene.add(cab);
  box(0,2.91,0,.76,.44,.88,dark,cab);box(0,2.73,.47,.52,.11,.08,col,cab,.8);
  box(0,1.95,0,.05,1.26,.06,0x93a6a3,cab);box(0,1.25,0,.97,.32,.71,col,cab,.18);
  for (const x of [-.41,.41])box(x,1.43,0,.06,.08,.73,0xd0dade,cab);
  return cab;
 }
 const cranes=[gantry(-2.55,amber),gantry(2.22,mint)];bulb(-2,2.5,-1.5,amber,2.8);bulb(3,2,2,mint,2.1);
 box(0,-.08,0,3.6,.7,2.4,dark).userData.layer=-.5;box(0,.3,0,3.16,.09,2.16,0x516365).userData.layer=-.5;
 const stamps=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)stamps.push(box((c-1)*.94,.42,(r-1)*.64,.78,.18,.52,amber,scene,.51));
 for(const x of [-2.4,2.4]){box(x,.52,0,.54,1.83,1.04,0x30414e);box(x,1.48,0,.59,.13,1.1,0x718286);box(x,.34,.56,.31,.13,.07,mint,scene,.65);}
 for(let i=0;i<9;i++){box(-3.7+(i%3)*.35,.02+Math.floor(i/3)*.29,-3.55,.31,.27,.5,0x765b4a);}
 const bg=new T.Color(0x172d3d);scene.background=bg;scene.fog=new T.Fog(0x172d3d,22,54);
 for(let i=0;i<29;i++){const x=(i*33%41)-22,z=-10-(i*7%29);box(x,-4-(i%4)*.3,z,2+i%6,.22+(i%4)*.16,1.9+i%5,i%2?0x284453:0x365463).userData.layer=-3;}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');let frame=0;
 const draw=()=>renderer.render(scene,camera);
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const hh=Math.max(5.6,8.65*h/w);Object.assign(camera,{left:-hh*w/h,right:hh*w/h,top:hh,bottom:-hh});camera.position.set(13,11,16);camera.lookAt(0,.46,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();};
 const reset=()=>{cancelAnimationFrame(frame);frame=0;cranes.forEach(c=>c.position.x=-4.25);stamps.forEach(o=>o.visible=false);draw();};
 const move=m=>{cancelAnimationFrame(frame);const goals=[-3.5+m.r*3.5,-3.5+m.c*3.5],from=cranes.map(o=>o.position.x);const t=performance.now();stamps.forEach((o,i)=>o.visible=Math.floor(i/3)<n&&i%3<n&&state.filled.has(Math.floor(i/3)*n+i%3));
 function tick(now){const p=reduce.matches?1:Math.min(1,(now-t)/470),q=p*p*(3-2*p);
 cranes.forEach((o,i)=>{o.position.x=from[i]+(goals[i]-from[i])*q;});
 if(p<1){frame=requestAnimationFrame(tick);}else{frame=0;stamps.forEach((o,i)=>o.visible=state.filled.has(Math.floor(i/3)*n+(i%3))&&Math.floor(i/3)<n&&i%3<n);}
 draw();}tick(t);
 };
 host.append(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);renderer.domElement.remove();view=null;},{once:true});new ResizeObserver(resize).observe(host);reset();resize();return {reset,move};
}
try{view=setup();}catch{ /* The static illustration and puzzle remain available without WebGL. */ }
})();