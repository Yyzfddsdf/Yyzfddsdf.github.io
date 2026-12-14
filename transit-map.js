/* Sky Transit: an original voxel atlas for the three existing exhibits. */
(() => {
'use strict';
const root = document.getElementById('transit');
if (!root) return;
const canvas = root.querySelector('canvas'), holder = canvas.parentElement;
const buttons = Array.from(root.querySelectorAll('[data-stop]'));
const board = root.querySelector('.transit-stops'), enter = root.querySelector('.transit-enter');
const motion = document.getElementById('motion'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = [['Robot Workshop','机器人车间'],['Signal Observatory','信号观测站'],['Safety Checkpoint','安全检查站']];
const blurb = [
 ['Follow the assembly line, pick up a crate and bring it to its destination.','沿着装配线找到货箱，把它送到指定位置。'],
 ['Tune the channels and combine signals to unlock the observatory.','对齐不同信号通道，把它们融合起来，解锁观测站。'],
 ['Inspect incoming packets and decide which ones can pass the gate.','检查送来的数据包，判断哪些可以通过关卡。']
];
const keys = ['embodied','multimodal','safety'];
let selected = 0, startJourney = () => {};
const number = i => '0' + (i + 1);
function sync() {
  const zh = +(document.documentElement.lang === 'zh-CN');
  root.querySelector('h3').textContent = zh ? '穿梭三座岛的空中轨道' : 'A skyrail between worlds.';
  root.querySelector('#transit-description').textContent = blurb[selected][zh];
  root.querySelector('#transit-kicker').textContent = (zh?'空中环线 / ':'SKY TRANSIT / ') + number(selected);
  root.querySelector('#transit-hint').textContent = root.classList.contains('transit-static')
    ? (zh?'在列表选择站点':'SELECT FROM THE STATION LIST')
    : (zh?'拖动旋转 · 点击信标选站':'DRAG TO ROTATE · SELECT A BEACON');
  board.setAttribute('aria-label',zh?'空中轨道站点':'Sky transit stations');
  buttons.forEach((b,i) => {
    b.setAttribute('aria-pressed', String(i === selected));
    b.querySelector('span').textContent=names[i][zh];
  });
  enter.href = 'explore.html?world=' + keys[selected] + '&lang=' + (zh?'zh':'en');
  enter.firstElementChild.textContent = (zh?'进入世界 ':'ENTER WORLD ') + number(selected);
  enter.setAttribute('aria-label', (zh?'进入':'Enter ') + names[selected][zh]);
  const secret=root.querySelector('.transit-secret:not(.transit-ruins):not(.transit-race):not(.transit-foundry)');
  const ruins=root.querySelector('.transit-ruins');
  const race=root.querySelector('.transit-race');
  const foundry=root.querySelector('.transit-foundry');
  if(foundry){foundry.href='foundry.html?lang='+(zh?'zh':'en');foundry.querySelector('span').textContent=zh?'双轨工坊 ↗':'Twin Rail Foundry ↗';}
  if(race){race.href='race.html?lang='+(zh?'zh':'en');race.querySelector('span').textContent=zh?'霓虹夜赛 ↗':'Night Circuit ↗';}
  if(ruins){ruins.href='scanner.html?lang='+(zh?'zh':'en');ruins.querySelector('span').textContent=zh?'扫描遗迹 ↗':'Scanner Ruins ↗';}
  if(secret){secret.href='lighthouse.html?lang='+(zh?'zh':'en');secret.textContent=zh?'✧ 夜间支线：月光灯塔 ↗':'✧ After hours: Moonlight Lighthouse ↗';}
}
function select(i) {
  if (selected === i) return;
  selected = i;
  sync();
  startJourney(i);
}
buttons.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
window.addEventListener('languagechange', sync);
sync();

const T = window.THREE;
let renderer;
function fallback() {
  root.classList.add('transit-static');
  canvas.hidden = true;
  sync();
}
try {
  if (!T) throw Error('No Three');
  renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.44;
} catch (_) {
  fallback();
  return;
}
const scene = new T.Scene(), camera = new T.OrthographicCamera(-14,14,10,-10,.1,150);
const daylight = new T.HemisphereLight(0xd0f6ed,0x3c3545,1.65);
const keyLight = new T.DirectionalLight(0xffe1b2,3.35); keyLight.position.set(-9,15,7);
const rim = new T.DirectionalLight(0x91cfff,1.7); rim.position.set(12,7,-12);
scene.add(daylight,keyLight,rim);
const geometry = new T.BoxGeometry(1,1,1), palette = new Map();
function makeMat(color,glow) {
  const k = color + ':' + glow;
  if (!palette.has(k)) palette.set(k,new T.MeshStandardMaterial({
    color, roughness:.85, emissive:glow?color:0, emissiveIntensity:glow
  }));
  return palette.get(k);
}
const batch = new Map(), dummy = new T.Object3D();
function solid(color,x,y,z,w,h,d,glow=0,yaw=0) {
  const mat = makeMat(color,glow);
  const items = batch.get(mat) || [];
  dummy.position.set(x,y,z); dummy.scale.set(w,h,d); dummy.rotation.set(0,yaw,0);
  dummy.updateMatrix(); items.push(dummy.matrix.clone()); batch.set(mat,items);
}
function box(parent,color,x,y,z,w,h,d,glow=0) {
  const mesh = new T.Mesh(geometry,makeMat(color,glow));
  mesh.position.set(x,y,z); mesh.scale.set(w,h,d);
  parent.add(mesh); return mesh;
}
function group(x,y,z,parent=scene) {
  const g = new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
}
const color = [0xb9ea82,0x76dfeb,0xffbd76];
const picks = [], beacons = [];
const soil = [[0x849361,0x465d4d,0x394951],[0x709d9c,0x3e6874,0x364658],[0xb99368,0x795947,0x4e4149]];
const stations = [new T.Vector3(-7,1.15,2),new T.Vector3(0,1.15,-6.4),new T.Vector3(7,1.15,2)];
let seed=2397;
function rand() { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
stations.forEach((p,index) => {
  const {x,z}=p, shades=soil[index];
  for(let ix=-2;ix<=2;ix++) for(let iz=-2;iz<=2;iz++) {
    if(Math.abs(ix)+Math.abs(iz)===4) continue;
    const xx=x+ix,zz=z+iz, deep=.9+rand()*1.5+(2-Math.max(Math.abs(ix),Math.abs(iz)))*.44;
    solid(shades[2],xx,-deep*.5-.29,zz,.985,deep,.985);
    solid(shades[1],xx,-.27,zz,.995,.55,.995);
    solid(shades[0],xx,.11,zz,.994,.22,.994);
    if(rand()<.69) for(let k=0;k<4;k++) {
      const shade=rand()<.54?shades[1]:shades[0];
      solid(shade,xx+(rand()-.5)*.77,.225,zz+(rand()-.5)*.77,.1+rand()*.17,.014,.1+rand()*.13);
    }
  }
  const beaconX=x+(index===0?-1.65:index===2?1.65:-1.65), beaconZ=z+(index===1?.95:1.55);
  solid(shades[2],beaconX,.37,beaconZ,.85,.29,.85);
  solid(0x536561,beaconX,1.07,beaconZ,.19,1.18,.19);
  solid(shades[2],beaconX,1.61,beaconZ,.58,.18,.58);
  // An unlit outline and a glowing crystal are layered so the map works in both themes.
  const orb = group(beaconX,2.02,beaconZ);
  const pick = box(orb,color[index],0,0,0,.55,.55,.55,1.05);
  pick.rotation.set(.48,.72,.27);
  orb.userData.stop=index;
  const hit = new T.Mesh(new T.BoxGeometry(1.5,1.8,1.5),new T.MeshBasicMaterial({visible:false}));
  hit.userData.stop=index; orb.add(hit);
  picks.push(hit); beacons.push(orb);
});
function workshop(p) {
  const {x,z}=p, metal=0x556867, dark=0x314349, brass=0xe9a75e;
  solid(dark,x,.36,z,.8,.28,.95);
  solid(metal,x,.68,z,.57,.44,.64);
  solid(brass,x,1.16,z,.33,.75,.36);
  solid(brass,x+.62,1.55,z,1.55,.36,.36);
  solid(0x748883,x+1.29,1.32,z,.34,.61,.38);
  solid(dark,x+1.14,.91,z,.10,.28,.12); solid(dark,x+1.44,.91,z,.10,.28,.12);
  solid(metal,x+.73,.48,z+1,2.25,.33,.61);
  for(let k=0;k<9;k++) solid(k%2?0x869387:dark,x-.25+k*.24,.665,z+1,.19,.04,.55);
  solid(0xa76d48,x+1.2,.95,z+1,.48,.55,.46);
  solid(brass,x+1.2,1.234,z+1,.48,.025,.11);
  for(let i=0;i<3;i++){solid(0x496057,x-1.75,.35+i*.17,z-1.12+.14*i,.43,.24,.48);}
}
function observatory(p) {
  const {x,z}=p, metal=0x5e8289, dark=0x334e61;
  solid(dark,x,.42,z,1.62,.42,1.5);
  solid(metal,x,.87,z,.79,.74,.74);
  solid(dark,x,1.51,z,.39,.69,.35);
  for(let ix=-2;ix<=2;ix++) for(let iz=-2;iz<=2;iz++) {
    if(ix*ix+iz*iz>6) continue;
    const r=(ix*ix+iz*iz)*.075;
    solid((ix+iz)%2?0x82b5ba:0x94ccd0,x+ix*.34,1.91+r+iz*.13,z+iz*.34,.336,.18,.336);
  }
  solid(color[1],x,2.62,z-.14,.19,.25,.19,.85);
  solid(metal,x,.26,z+1.46,1.7,.15,.61);
  for(let i=0;i<3;i++) {
    solid(dark,x-.52+i*.52,.49,z+1.44,.36,.38,.36);
    solid(color[1],x-.52+i*.52,.64,z+1.64,.19,.10,.025,.35);
  }
}
function checkpoint(p) {
  const {x,z}=p, dark=0x4d4852, clay=0xa96e53;
  for(let k of [-1,1]) {
    solid(0x615655,x+k*1.03,.38,z-.1,.76,.3,.87);
    solid(dark,x+k*1.03,1.32,z-.1,.53,1.81,.61);
    solid(clay,x+k*1.03,2.21,z-.1,.72,.22,.81);
    solid(color[2],x+k*1.03,1.15,z+.218,.16,.48,.028,.6);
  }
  solid(dark,x,2.39,z-.1,2.86,.42,.66);
  solid(color[2],x,2.4,z+.25,.64,.17,.035,.4);
  for(let k=-3;k<=3;k++) solid(k%2?0x6c6256:0xbba17c,x+k*.23,.239,z+.35,.16,.032,.46);
  solid(0x7e6159,x-1.75,.48,z-1.35,.56,.53,.61);
  solid(0xc47962,x-1.75,.75,z-1.35,.48,.09,.54);
}
workshop(stations[0]); observatory(stations[1]); checkpoint(stations[2]);

const trackY=.9, path=stations.map(p=> new T.Vector3(p.x,trackY,p.z+1.85));
for(let i=0;i<3;i++){
  const a=path[i], b=path[(i+1)%3], dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
  for(const side of [-.33,.33]) {
    const px=-dz/l*side, pz=dx/l*side;
    solid(0x738681,(a.x+b.x)/2+px,trackY,(a.z+b.z)/2+pz,l,.09,.075,0,yaw);
    solid(0x385556,(a.x+b.x)/2+px,trackY-.13,(a.z+b.z)/2+pz,l,.11,.073,0,yaw);
  }
  const count=Math.round(l/.55);
  for(let j=1;j<count;j++){
    const t=j/count,x=a.x+t*dx,z=a.z+t*dz;
    solid(j%3===0?0x778677:0x4d5a50,x,trackY-.08,z,.14,.085,.86,0,yaw);
    if(j%5===0) solid(0x8bc8ac,x,trackY-.16,z,.15,.09,.14,.35,yaw);
  }
}
for(let i=0;i<14;i++){
  const x=(rand()-.5)*24,z=(rand()-.5)*17;
  if(stations.some(p=>Math.hypot(x-p.x,z-p.z)<3.7)) continue;
  const y=-2-rand()*2;
  solid(i%2?0x56676c:0x475d60,x,y,z,.35+rand()*.45,.32+rand()*.35,.35+rand()*.45);
}
for (const [mat, matrices] of batch) {
  const mesh = new T.InstancedMesh(geometry,mat,matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m)); mesh.instanceMatrix.needsUpdate=true;
  scene.add(mesh);
}

const cart = group(path[0].x,trackY,path[0].z);
box(cart,0xe0b16e,0,.23,0,1.0,.33,.67);
box(cart,0x38494b,0,.078,0,1.07,.13,.71);
box(cart,0xf0d6a0,-.07,.45,0,.65,.16,.64);
for(const s of [-1,1]){
  box(cart,0x446568,-.04,.4,s*.328,.49,.20,.041);
  box(cart,0x8eddd6,-.04,.43,s*.355,.39,.11,.026,.37);
}
box(cart,0xffdb92,.53,.23,0,.075,.14,.28,.85);
const cargo = box(cart,color[0],-.13,.605,0,.27,.20,.24,.3);
const ray = new T.Raycaster(), pointer = new T.Vector2();
let angle=.19, elevation=.68, journey, onScreen=false, pending=0, last=0, clock=0;
const animate = () => !reduced.matches && (!motion || motion.getAttribute('aria-pressed') !== 'true');
function request(){ if(onScreen && !pending) pending=requestAnimationFrame(render); }
function theme(){
  const day=document.body.classList.contains('day');
  daylight.intensity=day?2.7:1.65; keyLight.intensity=day?3.7:3.35; rim.intensity=day?.95:1.7;
  request();
}
function fit(){
  const a=Math.max(.1,holder.clientWidth/Math.max(1,holder.clientHeight));
  const span=Math.max(7.8,11.3/a);
  camera.left=-span*a; camera.right=span*a; camera.top=span; camera.bottom=-span;
  camera.updateProjectionMatrix();
  renderer.setSize(holder.clientWidth,holder.clientHeight,false); request();
}
function place(pos,dir){
  cart.position.copy(pos); cart.position.y=trackY+.09;
  if(dir.lengthSq()>.0001) cart.rotation.y=Math.atan2(-dir.z,dir.x);
}
startJourney = i => {
  const previous = journey;
  const start=cart.position.clone();
  const end=path[i];
  const segments=[];
  // A mid-route retarget finishes the current track segment rather than crossing the void.
  if(previous){
    const endpoint=previous.route[previous.segment+1];
    if(endpoint.distanceToSquared(end)>.0001) segments.push(endpoint);
  }
  segments.push(end);
  cargo.material=makeMat(color[i],.3);
  if(!animate()){place(end,end.clone().sub(start));journey=null;}
  else journey={route:[start,...segments],segment:0,t:0};
  request();
};
function render(time){
  pending=0;
  if(!onScreen) {last=0;return;}
  const dt=last?Math.min(.05,(time-last)/1000):0; last=time;
  const moving=animate();
  if(moving) clock+=dt;
  if(journey){
    const {route,segment}=journey, a=route[segment], b=route[segment+1], dir=b.clone().sub(a);
    journey.t += (dt*7.5)/Math.max(.04,dir.length());
    const t=moving?Math.min(1,journey.t):1;
    place(a.clone().lerp(b,t),dir);
    if(t===1){if(segment+2<route.length){journey.segment++;journey.t=0;}else journey=null;}
  }
  beacons.forEach((g,i)=>{
    g.position.y=2.02+(moving?.09*Math.sin(clock*2+i):0);
    g.rotation.y=(moving?clock*.8:0)+i*.45;
    g.scale.setScalar(i===selected?1.26:1);
  });
  const target=new T.Vector3(0,-.27,-1.15), radius=28;
  camera.position.copy(target).add(new T.Vector3(radius*Math.cos(elevation)*Math.sin(angle),radius*Math.sin(elevation),radius*Math.cos(elevation)*Math.cos(angle)));
  camera.lookAt(target);
  renderer.render(scene,camera);
  root.dataset.ready='true';
  if(moving || journey)request(); else last=0;
}
let gesture;
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0 || !e.isPrimary) return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elevation};
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(!gesture || e.pointerId!==gesture.id) return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(Math.hypot(dx,dy)<6 && !gesture.dragged)return;
  gesture.dragged=true;
  angle=gesture.angle-dx*.009;
  if(e.pointerType!=='touch')elevation=Math.max(.42,Math.min(1.08,gesture.elevation+dy*.007));
  request();
});
canvas.addEventListener('pointerup',e=>{
  if(!gesture || e.pointerId!==gesture.id) return;
  if(!gesture.dragged){
    const r=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(picks,false)[0];
    if(hit) select(hit.object.userData.stop);
  }
  gesture=null;
});
canvas.addEventListener('pointercancel',()=>{gesture=null;});
canvas.addEventListener('lostpointercapture',()=>{gesture=null;});
new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;last=0;request();},{rootMargin:'100px'}).observe(holder);
new ResizeObserver(fit).observe(holder);
new MutationObserver(theme).observe(document.body,{attributeFilter:['class']});
if(motion)new MutationObserver(request).observe(motion,{attributeFilter:['aria-pressed']});
reduced.addEventListener('change',request);
canvas.addEventListener('webglcontextlost',()=>{onScreen=false;fallback();});
theme();
fit();
})();
