(() => {
'use strict';
const $=id=>document.getElementById(id);
function fail(message){$('error').textContent=message}
if(!window.THREE){fail('Three.js پیدا نشد. فایل three.min.js را کنار index.html قرار دهید.');return}
const T=window.THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.08,230);
camera.rotation.order='YXZ';
let renderer;
try{renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'})}
catch(e){fail('WebGL در این مرورگر در دسترس نیست.');return}
renderer.setPixelRatio(1);
$('world').append(renderer.domElement);
const sceneMat=new T.MeshBasicMaterial({vertexColors:true});
let seed=57491;
function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
const cells=new Map(),heights=new Map(), key=(x,y,z)=>x+','+y+','+z, flat=(x,z)=>x+','+z;
function put(x,y,z,c){cells.set(key(x,y,z),{x,y,z,c})}
function get(x,y,z){return cells.has(key(x,y,z))}
function land(x,z){return Math.hypot(x,z)<27+Math.sin(x*.45)*.7+Math.cos(z*.4)*.7}
function ground(x,z){return heights.get(flat(Math.round(x),Math.round(z)))??-10}
for(let x=-28;x<=28;x++)for(let z=-28;z<=28;z++){
 if(!land(x,z))continue;
 let r=Math.hypot(x,z),h=r>24?0:r>20?1:2;
 heights.set(flat(x,z),h);
 for(let y=-2;y<h;y++)put(x,y,z,y===h-1?(r>19?0xd9bd7a:[0x749849,0x809f50,0x6e9044][Math.floor(rnd()*3)]):y>0?0x886141:0x9b8060)
}
for(let y=2;y<15;y++){
 let r=y<4?3:y<10?2:1;
 for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)
 if(Math.max(Math.abs(x),Math.abs(z))===r)put(x,y,z,y===5||y===6||y===10?0xa44932:0xf0dfbb)
}
for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
 put(x,15,z,0x38494d);
 if(Math.max(Math.abs(x),Math.abs(z))===2&&(x===0||z===0))put(x,17,z,0x34444b);
 put(x,18,z,0x944332)
}
let trunks=[];
for(let i=0;i<70;i++){
 let x=Math.round((rnd()-.5)*43),z=Math.round((rnd()-.5)*43),r=Math.hypot(x,z),h=ground(x,z);
 if(r<9||r>20||trunks.some(v=>Math.hypot(x-v.x,z-v.z)<3)||Math.hypot(x-6,z-4)<5)continue;
 trunks.push({x,z});
 for(let k=0;k<3;k++)put(x,h+k,z,0x795133);
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
 if(Math.abs(a)+Math.abs(b)>3)continue;
 put(x+a,h+3,z+b,0x40733c);
 if(Math.abs(a)<2&&Math.abs(b)<2)put(x+a,h+4,z+b,0x528749)
 }
}
// Only exposed faces are sent to the GPU. Static sunlight and occlusion are baked once.
const faces=[
 [[1,0,0],[[.5,0,-.5],[.5,1,-.5],[.5,1,.5],[.5,0,.5]],.78],
 [[-1,0,0],[[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5],[-.5,0,-.5]],.62],
 [[0,1,0],[[-.5,1,-.5],[-.5,1,.5],[.5,1,.5],[.5,1,-.5]],1],
 [[0,-1,0],[[-.5,0,.5],[-.5,0,-.5],[.5,0,-.5],[.5,0,.5]],.48],
 [[0,0,1],[[.5,0,.5],[.5,1,.5],[-.5,1,.5],[-.5,0,.5]],.72],
 [[0,0,-1],[[-.5,0,-.5],[-.5,1,-.5],[.5,1,-.5],[.5,0,-.5]],.58]
];
let positions=[],colors=[],indices=[],colorCache=new Map();
function color(c){if(!colorCache.has(c))colorCache.set(c,new T.Color(c));return colorCache.get(c)}
for(const v of cells.values())for(const [n,verts,light] of faces){
 const [nx,ny,nz]=n,{x,y,z,c}=v;
 if(get(x+nx,y+ny,z+nz))continue;
 let shade=light;
 if(ny===1||nx===1||nz===1){
 let sx=x+nx*.51,sy=y+.5+ny*.51,sz=z+nz*.51;
 for(let t=1;t<=18;t++){
 let d=t*.7;
 if(get(Math.round(sx+d*.5),Math.floor(sy+d),Math.round(sz+d*.4))){shade*=.66;break}
 }
 }
 let occ=0;
 for(const [ox,oy,oz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
 if(ox*nx+oy*ny+oz*nz===0&&get(x+nx+ox,y+ny+oy,z+nz+oz))occ++
 }
 shade*=1-occ*.045;
 let base=positions.length/3,co=color(c);
 for(const p of verts){positions.push(x+p[0],y+p[1],z+p[2]);colors.push(co.r*shade,co.g*shade,co.b*shade)}
 indices.push(base,base+1,base+2,base,base+2,base+3)
}
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
scene.add(new T.Mesh(geo,sceneMat));
cells.clear();positions=[];colors=[];indices=[];colorCache.clear();
const seaMat=new T.MeshBasicMaterial({color:0x25859c});
const sea=new T.Mesh(new T.PlaneGeometry(450,450),seaMat);
sea.rotation.x=-Math.PI/2;sea.position.y=-.32;scene.add(sea);
function basic(geometry,c,x,y,z,opts={}){
 let m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:c,...opts}));m.position.set(x,y,z);scene.add(m);return m
}
const lamp=basic(new T.BoxGeometry(1.05,1.05,1.05),0xffcf75,0,16.5,0);
const beam=new T.Group();beam.position.set(0,16.5,0);scene.add(beam);
let ray=new T.Mesh(new T.ConeGeometry(2.5,38,6,1,true),new T.MeshBasicMaterial({color:0xffdc89,transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide}));
ray.rotation.z=Math.PI/2;ray.position.x=19;beam.add(ray);
const ux=6,uz=4,uy=ground(ux,uz),dummy=new T.Object3D();
const ring=new T.InstancedMesh(new T.BoxGeometry(.4,.1,.4),new T.MeshBasicMaterial({color:0x75f5a1}),24);
for(let i=0;i<24;i++){
 let a=i*Math.PI/12;dummy.position.set(ux+Math.cos(a)*2,uy+.07,uz+Math.sin(a)*2);dummy.updateMatrix();ring.setMatrixAt(i,dummy.matrix)
}
scene.add(ring);
const gemMesh=new T.InstancedMesh(new T.OctahedronGeometry(.42),new T.MeshBasicMaterial({color:0xffffff}),48);
gemMesh.count=0;gemMesh.frustumCulled=false;scene.add(gemMesh);
const gems=[];
function spawn(kind){
 for(let tries=0;tries<100;tries++){
 let x=(rnd()-.5)*46,z=(rnd()-.5)*46,r=Math.hypot(x,z),h=ground(x,z);
 if(r<6||r>23||h<0||Math.hypot(x-ux,z-uz)<3||trunks.some(v=>Math.hypot(x-v.x,z-v.z)<1.4)||gems.some(v=>Math.hypot(x-v.x,z-v.z)<1.8))continue;
 gems.push({x,z,y:h+.9,kind});return
 }
}
let dropClock=0;
const required=()=>day+4;
function beginDrops(){gems.length=0;dropClock=0}
function tickDrops(dt){
 // Gold rate grows by 12% of the initial rate per day.
 const interval=night?8/(1+drop*.4):3.5/(1+.12*(day-1));
 const cap=night?24:28;
 dropClock+=dt;
 let attempts=0;
 while(dropClock>=interval&&attempts<4){
 dropClock-=interval;attempts++;
 if(gems.length<cap)spawn(night?'blue':'gold');
 else{dropClock=0;break}
 }
 if(attempts===4)dropClock=0
}
function drawGems(now){
 gemMesh.count=gems.length;
 gems.forEach((v,i)=>{
 dummy.position.set(v.x,v.y+Math.sin(now*.002+i)*.12,v.z);
 dummy.rotation.set(0,now*.0015+i,0);dummy.scale.set(1,1.5,1);dummy.updateMatrix();
 gemMesh.setMatrixAt(i,dummy.matrix);
 gemMesh.setColorAt(i,new T.Color(v.kind==='gold'?0xffbd49:0x54dfff))
 });
 gemMesh.instanceMatrix.needsUpdate=true;if(gemMesh.instanceColor)gemMesh.instanceColor.needsUpdate=true
}
let day=1,night=false,time=150,gold=0,blue=0,score=0,today=0,allGold=0,allBlue=0;
let speed=0,drop=0,quests=[false,false,false],mode='start';
let p=new T.Vector3(),vy=0,grounded=false,vx=0,vz=0,yaw=0,pitch=0,viewYaw=0,viewPitch=0;
let keys=new Set(),jump=false,dirty=true;
const fa=n=>Math.ceil(n).toLocaleString('fa-IR');
const dayLength=()=>Math.max(65,150-(day-1)*8);
const speedCost=()=>2+speed,dropCost=()=>3+drop*2;
function questCheck(){
 [allGold>=8,allBlue>=3,speed+drop>=1].forEach((ok,i)=>{
 if(ok&&!quests[i]){quests[i]=true;score+=10}
 })
}
function reset(){
 day=1;night=false;time=dayLength();gold=blue=score=today=allGold=allBlue=speed=drop=0;
 quests=[false,false,false];p.set(-5,ground(-5,15),15);
 vy=vx=vz=yaw=pitch=viewYaw=viewPitch=0;grounded=false;jump=false;keys.clear();
 camera.position.set(p.x,p.y+1.62,p.z);camera.rotation.set(0,0,0);
 beginDrops();hud();dirty=true
}
function hud(){
 $('phase').textContent=(night?'شب ':'روز ')+fa(day);
 $('timebar').style.width=Math.max(0,time/(night?65:dayLength())*100)+'%';
 $('timebar').style.background=night?'#63dfff':'#ffcf77';
 $('timer').textContent='◷ '+fa(Math.max(0,time))+' ثانیه';
 $('gold').textContent=fa(gold);$('blue').textContent=fa(blue);$('score').textContent=fa(score);
 $('quota').textContent=fa(required())+' زرد برای غروب';
 $('rate').textContent='نرخ زرد '+fa(100+12*(day-1))+'٪';
 let main=night?'فانوس روشن است. کریستال آبی جمع کن.':
 'موجودی زرد '+fa(gold)+' / '+fa(required())+' برای فانوس · امروز '+fa(today)+' زرد جمع شده.';
 let q=quests.findIndex(v=>!v);
 $('mission').textContent=main+' · '+(q<0?'ماموریت‌های پاداش کامل شد':
 ['پاداش ۱۰ برای جمع‌آوری ۸ زرد','پاداش ۱۰ برای جمع‌آوری ۳ آبی','پاداش ۱۰ برای خرید یک ارتقا'][q]);
}
function show(title,desc,buttons,tag){
 $('title').textContent=title;$('desc').textContent=desc;$('tag').textContent=tag;
 $('actions').replaceChildren();
 for(let b of buttons){
 let btn=document.createElement('button');btn.textContent=b.label;btn.disabled=!!b.disabled;
 btn.onclick=b.run;$('actions').append(btn)
 }
 $('screen').style.display='grid';dirty=true
}
function play(){
 try{renderer.domElement.requestPointerLock()}catch(e){fail('قفل ماوس در این مرورگر در دسترس نیست.')}
}
function stop(next){
 mode=next;keys.clear();jump=false;vx=vz=0;
 if(document.pointerLockElement)document.exitPointerLock()
}
function pause(){
 stop('pause');show('توقف','زمان بازی متوقف شده است.',[
 {label:'ادامه',run:play},{label:'شروع دوباره',run:()=>{reset();play()}}
 ],'بازی')
}
function lose(){
 stop('lost');show('پایان بقا','فانوس در غروب به '+fa(required())+' کریستال زرد نیاز داشت. امتیاز '+fa(score)+'.',[
 {label:'شروع دوباره',run:()=>{reset();play()}}
 ],'روز '+fa(day))
}
function upgrades(){
 stop('upgrade');
 show('حلقه ارتقا','سرعت سطح '+fa(speed)+' / ۱۰ · دراپ شب سطح '+fa(drop)+' / ۵',[
 {label:speed>=10?'سرعت کامل':'سرعت +۱ · '+fa(speedCost())+' آبی',
 disabled:speed>=10||blue<speedCost(),
 run:()=>{blue-=speedCost();speed++;questCheck();hud();upgrades()}},
 {label:drop>=5?'دراپ کامل':'دراپ +۱ · '+fa(dropCost())+' زرد',
 disabled:drop>=5||gold<dropCost(),
 run:()=>{gold-=dropCost();drop++;questCheck();hud();upgrades()}},
 {label:'بازگشت',run:play}
 ],'آبی برای سرعت · زرد برای دراپ')
}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===renderer.domElement){
 mode='play';$('screen').style.display='none';dirty=true;
 }else if(mode==='play')pause();
 keys.clear()
});
document.addEventListener('pointerlockerror',()=>fail('مرورگر اجازه قفل ماوس نداد. از مرورگر دیگری استفاده کنید.'));
$('start').onclick=play;
document.addEventListener('mousemove',e=>{
 if(mode!=='play')return;
 yaw-=e.movementX*.0022;pitch=Math.max(-1.45,Math.min(1.45,pitch-e.movementY*.0022))
});
document.addEventListener('keydown',e=>{
 if(mode!=='play')return;
 if(['Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();
 keys.add(e.code);
 if(e.code==='Space'&&!e.repeat)jump=true;
 if(e.code==='KeyE'&&!e.repeat&&Math.hypot(p.x-ux,p.z-uz)<2.8)upgrades()
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(mode==='play')pause()});
function canMove(x,z,y){
 let g=ground(x,z);
 if(g<0||g>y+.38)return false;
 if(Math.abs(x)<3.8&&Math.abs(z)<3.8)return false;
 return !trunks.some(v=>Math.hypot(x-v.x,z-v.z)<.7)
}
function step(dt){
 let f=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
 let s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 let len=Math.hypot(f,s)||1,sp=(5+speed*.65)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?1.55:1);
 let a=1-Math.exp(-dt*12);
 viewYaw+=(yaw-viewYaw)*Math.min(1,dt*22);viewPitch+=(pitch-viewPitch)*Math.min(1,dt*22);
 vx+=((-Math.sin(viewYaw)*f+Math.cos(viewYaw)*s)/len*sp-vx)*a;
 vz+=((-Math.cos(viewYaw)*f-Math.sin(viewYaw)*s)/len*sp-vz)*a;
 let count=Math.max(1,Math.ceil(Math.hypot(vx,vz)*dt/.15));
 for(let i=0;i<count;i++){
 if(canMove(p.x+vx*dt/count,p.z,p.y))p.x+=vx*dt/count;
 if(canMove(p.x,p.z+vz*dt/count,p.y))p.z+=vz*dt/count
 }
 if(jump&&grounded){vy=8;grounded=false}jump=false;
 vy-=22*dt;p.y+=vy*dt;
 let g=ground(p.x,p.z);
 if(p.y<=g){p.y=g;vy=0;grounded=true}else grounded=false;
 camera.position.set(p.x,p.y+1.62,p.z);camera.rotation.set(viewPitch,viewYaw,0);
 for(let i=gems.length-1;i>=0;i--){
 let v=gems[i];
 if(Math.hypot(p.x-v.x,p.z-v.z)<1.05&&Math.abs(p.y+1-v.y)<2){
 if(v.kind==='gold'){gold++;today++;allGold++;score+=3}
 else{blue++;allBlue++;score+=5}
 gems.splice(i,1);questCheck()
 }
 }
}
function advance(){
 if(!night){
 if(gold<required()){lose();return}
 gold-=required();night=true;time=65;beginDrops();
 }else{
 day++;night=false;time=dayLength();today=0;beginDrops()
 }
 hud()
}
const skyDay=new T.Color(0x9bd5ed),skyNight=new T.Color(0x101b37);
const waterDay=new T.Color(0x25859c),waterNight=new T.Color(0x102d49);
const lampOff=new T.Color(0x8b6b42),lampOn=new T.Color(0xffda83);
scene.background=new T.Color();scene.fog=new T.Fog(0x9bd5ed,38,150);
const labelPos=new T.Vector3(),labelText=()=>{
 let el=$('ringlabel');
 labelPos.set(ux,uy+1.5,uz).project(camera);
 let visible=mode==='play'&&Math.hypot(p.x-ux,p.z-uz)<22&&labelPos.z>-1&&labelPos.z<1;
 if(!visible){if(el.textContent)el.textContent='';return}
 let text='سرعت '+fa(speed)+'/۱۰ · دراپ '+fa(drop)+'/۵';
 if(el.textContent!==text)el.textContent=text;
 el.style.left=(labelPos.x*.5+.5)*innerWidth+'px';
 el.style.top=(-labelPos.y*.5+.5)*innerHeight+'px';
};
let scale=.75,fps=30,quality='low',slowTime=0,fastTime=0,daylight=1;
function resize(){
 renderer.setSize(Math.max(1,Math.floor(innerWidth*scale)),Math.max(1,Math.floor(innerHeight*scale)),false);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true
}
function setQuality(q){
 quality=q;scale=q==='high'?1:q==='mid'?.85:.7;
 fps=q==='high'?60:q==='mid'?45:30;slowTime=fastTime=0;resize()
}
$('quality').onchange=e=>setQuality(e.target.value);
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&mode==='play')pause();dirty=true
});
let last=performance.now(),lastDraw=last,acc=0,hudTime=0;
function frame(now){
 requestAnimationFrame(frame);
 let raw=Math.max(0,(now-last)/1000);last=now;
 if(mode==='play'){
 if(raw>.045){slowTime+=raw;fastTime=0}else if(raw<.024){fastTime+=raw;slowTime=0}
 else{slowTime=0;fastTime=0}
 if(slowTime>1.5&&scale>.5){scale=Math.max(.5,scale-.1);slowTime=0;resize()}
 if(fastTime>8){let max=quality==='high'?1:quality==='mid'?.85:.7;
 if(scale<max){scale=Math.min(max,scale+.05);resize()}fastTime=0}
 acc+=Math.min(raw,.25);
 }else{acc=0}
 if(!dirty&&(mode!=='play'||now-lastDraw<1000/fps-1))return;
 lastDraw=now;
 if(mode==='play'){
 let elapsed=acc;acc=0;
 // Fixed small physics steps keep movement and collisions stable at low frame rates.
 let sim=Math.min(elapsed,.12),n=Math.max(1,Math.ceil(sim/(1/60)));
 for(let i=0;i<n;i++)step(sim/n);
 tickDrops(Math.min(elapsed,Math.max(0,time)));
 time-=elapsed;if(time<=0)advance();
 hudTime+=elapsed;if(hudTime>.2){hud();hudTime=0}
 }
 let dt=Math.min(.1,Math.max(0,raw));
 if(mode==='play')daylight+=(Number(!night)-daylight)*(1-Math.exp(-dt*2));
 scene.background.copy(skyNight).lerp(skyDay,daylight);
 scene.fog.color.copy(scene.background);
 sceneMat.color.setRGB(.22+.78*daylight,.28+.72*daylight,.43+.57*daylight);
 seaMat.color.copy(waterNight).lerp(waterDay,daylight);
 lamp.material.color.copy(lampOff).lerp(lampOn,1-daylight);
 beam.visible=daylight<.65;beam.rotation.y=now*.00045;
 if(mode==='play'||dirty)drawGems(now);
 labelPos.set(ux,uy+1.5,uz);labelText();
 renderer.render(scene,camera);dirty=false
}
reset();setQuality($('quality').value);requestAnimationFrame(frame);
})();
