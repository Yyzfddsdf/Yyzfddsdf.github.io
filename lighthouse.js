(() => {
'use strict';
const levels=[
 {title:['The first signal','第一束信号'],source:[0,4],goal:[4,5],walls:[[1,1],[0,2],[3,4],[5,3]],mirrors:[[2,4],[2,1],[4,1]],initial:[1,1,0]},
 {title:['Across the stone ridge','穿过石脊'],source:[0,5],goal:[5,0],walls:[[0,0],[2,0],[4,3],[2,4],[4,1]],mirrors:[[1,5],[1,2],[3,2],[3,4],[5,4]],initial:[1,0,0,1,1]}
];
// Direction indexes: east, south, west, north. 0 = slash, 1 = backslash.
const dirs=[[1,0],[0,1],[-1,0],[0,-1]],labels=['e','s','w','n'],reflection=[[3,2,1,0],[1,0,3,2]];
const key=(x,y)=>x+6*y;
function trace(level,turns){
 const walls=new Set(level.walls.map(([x,y])=>key(x,y)));
 const mirrors=new Map(level.mirrors.map(([x,y],i)=>[key(x,y),i]));
 const segments=Array.from({length:36},()=>new Set());
 const past=new Set();
 let [x,y]=level.source, dir=0, result='exit';
 segments[key(x,y)].add(dir);
 while(true){
  x+=dirs[dir][0];y+=dirs[dir][1];
  if(x<0||y<0||x>5||y>5)break;
  const i=key(x,y),state=i+36*dir;
  if(past.has(state)){result='loop';break;}past.add(state);
  segments[i].add((dir+2)%4);
  if(x===level.goal[0]&&y===level.goal[1]){result='lit';break;}
  if(walls.has(i)){result='wall';break;}
  if(mirrors.has(i))dir=reflection[turns[mirrors.get(i)]][dir];
  segments[i].add(dir);
 }
 return {segments,result};
}
const params=new URLSearchParams(location.search);
let zh=params.get('lang')==='zh',round=0,turns=[...levels[0].initial];
const get = id=>document.getElementById(id),tr = (en,cn)=>zh?cn:en,board=get('board');
board.replaceChildren();
const cells=[];
for(let i=0;i<36;i++){
 const cell=document.createElement('div');cell.className='lamp-tile';cell.setAttribute('aria-hidden','true');board.appendChild(cell);cells.push(cell);
}
const mirrors=[];
function build(restoreFocus){
 const level=levels[round];
 mirrors.splice(0);
 for(let i=0;i<cells.length;i++){
   const x=i%6,y=Math.floor(i/6), mirror=level.mirrors.findIndex(([a,b])=>x===a&&y===b);
   const cell=document.createElement(mirror>=0?'button':'div');
   cell.className='lamp-tile';
   if(mirror<0)cell.setAttribute('aria-hidden','true');
   else{
    cell.classList.add('mirror');cell.type='button';
    cell.addEventListener('click',()=>{turns[mirror]^=1;paint();});
    mirrors[mirror]=cell;
   }
   if(level.walls.some(([a,b])=>x===a&&y===b))cell.classList.add('wall');
   if(x===level.source[0]&&y===level.source[1]){cell.classList.add('source');cell.textContent='◆';}
   if(x===level.goal[0]&&y===level.goal[1]){cell.classList.add('goal');cell.textContent='◇';}
   cells[i].replaceWith(cell);cells[i]=cell;
 }
 paint();
 if(restoreFocus)mirrors[0].focus();
}
const statuses={
 exit:['The beam disappears into the clouds.','光束射进了云里。'],
 wall:['The beam hit a stone block.','光束被石块挡住了。'],
 loop:['The beam is circling between mirrors.','光束在镜子之间绕圈。'],
 lit:['Beacon lit. The skyrail is back on course!','灯塔点亮了，空中列车重新找到航线。']
};
function paint(){
 const level=levels[round], {segments,result}=trace(level,turns);
 cells.forEach((cell,i)=>{
  cell.querySelectorAll('.beam').forEach(n=>n.remove());
  segments[i].forEach(d=>{const ray=document.createElement('span');ray.className='beam '+labels[d];ray.setAttribute('aria-hidden','true');cell.appendChild(ray);});
 });
 const goal=cells[key(...level.goal)];
 goal.classList.toggle('lit',result==='lit');
 mirrors.forEach((mirror,i)=>{
  mirror.classList.toggle('slash',turns[i]===0);
  const [x,y]=level.mirrors[i];
  const direction=turns[i]===0?tr('slash','正斜线'):tr('backslash','反斜线');
  mirror.setAttribute('aria-label',tr('Mirror '+(i+1)+', row '+(y+1)+', column '+(x+1)+': '+direction,'镜子 '+(i+1)+'，第 '+(y+1)+' 行，第 '+(x+1)+' 列：'+direction));
 });
 get('next').disabled=result!=='lit';
 get('report').textContent=statuses[result][+zh];
 get('route').textContent=tr('ROUTE 0','路线 0')+(round+1)+' / 02';
 get('puzzle').textContent=level.title[+zh];
 get('next').textContent=round===0?tr('Next route →','下一条路线 →'):tr('Play again ↻','重新挑战 ↻');
}
function translate(){
 document.documentElement.lang=tr('en','zh-CN');
 document.title=tr('Moonlight Lighthouse · Yizhe Yang','月光灯塔 · 杨艺哲');
 get('back').href='./?lang='+tr('en','zh')+'#transit';
 get('back').textContent=tr('← Back to the skyrail','← 返回空中环线');
 get('label').textContent=tr('AFTER HOURS / FIELD PUZZLE 01','夜间支线 / 解谜 01');
 get('title').textContent=tr('Moonlight Lighthouse','月光灯塔');
 get('instructions').textContent=tr('The skyrail has lost its beacon. Turn the mirrors and guide the beam from the little generator to the lighthouse.','空中列车失去了指引。转动镜子，把光从发射器引到灯塔。');
 get('note').textContent=tr('Select a mirror to turn it. The beam updates immediately.','点击镜子改变方向，光束会立即更新。');
 get('legend').textContent=tr('◆ Generator   ◇ Lighthouse   ╱ / ╲ Rotating mirrors','◆ 发射器　◇ 灯塔　╱ / ╲ 可旋转的镜子');
 get('reset').textContent=tr('Reset mirrors','重置镜子');
 get('lang').textContent=tr('中文','EN');
 get('lang').setAttribute('aria-label',tr('切换为中文','Switch to English'));
 board.setAttribute('aria-label',tr('Mirror puzzle board','光路谜题棋盘'));
}
get('reset').addEventListener('click',()=>{turns=[...levels[round].initial];paint();});
get('next').addEventListener('click',()=>{if(get('next').disabled)return;round=(round+1)%levels.length;turns=[...levels[round].initial];build(true);});
get('lang').addEventListener('click',()=>{zh=!zh;translate();paint();});
translate();build();
})();
