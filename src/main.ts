import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

type HazardKind = 'desk' | 'stack' | 'bar' | 'paper';
type Hazard = { mesh: THREE.Group; lane: number; z: number; kind: HazardKind; hit: boolean };
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
<div class="game">
  <div class="hud">
    <div class="topbar">
      <div class="brand">DHORA <b>KHA!</b><small>THE SCHOOL RUN</small></div>
      <div class="stats"><button class="pause-btn" id="pauseBtn" aria-label="Pause game">Ⅱ</button><div><small>DISTANCE</small><strong id="distance">000</strong></div><div><small>PAPER BALLS</small><strong id="ammo">05</strong></div><div><small>COINS</small><strong id="coins">000</strong></div><div><small>BEST</small><strong id="best">000</strong></div></div>
    </div>
    <div class="mission"><span id="missionText">স্যার থেকে পালা!</span><div class="chase-track"><i id="chaseBar"></i></div><small id="chaseLabel">SNAKE MAN</small></div>
    <div class="bottom-hud"><div class="hint">A / ← → Move · Space / ↑ Jump · ↓ Slide · F Throw</div><div class="mobile-controls">
      <button data-act="left" aria-label="Left">←</button><button data-act="jump" aria-label="Jump">↑</button><button data-act="slide" aria-label="Slide">↓</button><button data-act="throw" aria-label="Throw">●</button><button data-act="right" aria-label="Right">→</button>
    </div></div>
  </div>
  <div class="overlay" id="intro"><div class="panel">
    <div class="eyebrow">A BANGLADESHI SCHOOL ESCAPE</div><h1>DHORA <span>KHA!</span></h1>
    <p class="bangla">স্যার পেছনে! ক্লাসরুম, করিডর আর স্কুলের মাঠ পেরিয়ে পালা।</p>
    <div class="howto"><div><b>← →</b><small>LANE CHANGE</small></div><div><b>↑</b><small>JUMP</small></div><div><b>↓</b><small>SLIDE</small></div><div><b>F / ●</b><small>THROW</small></div></div>
    <button class="start" id="start">দৌড় শুরু কর!</button><p class="tiny">No login · No audio · Play with keyboard or touch</p>
  </div></div>
  <div class="overlay" id="pause" style="display:none"><div class="panel compact"><div class="eyebrow">TAKE A BREATH</div><h1>PAUSED</h1><button class="start" id="resume">আবার দৌড়া!</button></div></div>
  <div class="overlay" id="over" style="display:none"><div class="panel">
    <div class="eyebrow">THE TEACHER CAUGHT YOU</div><h1>ধরা খাইছস!</h1><p class="bangla quote">“কিচ্ছু পড়ি নাই সত্যি। না না পড়ার কথা বলিস না”</p>
    <div class="result"><div><small>DISTANCE</small><strong id="finalDistance">0 m</strong></div><div><small>BEST RUN</small><strong id="finalBest">0 m</strong></div></div>
    <button class="start" id="again">আবার খেলি</button>
  </div></div>
  <div class="toast" id="toast"></div>
  <div class="crosshair">DHORA KHA! <span>•</span> RUN!</div>
</div>`;

const game = document.querySelector('.game') as HTMLDivElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fc5d4');
scene.fog = new THREE.Fog('#9fc5d4', 26, 105);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 180);
camera.position.set(0, 5.1, 11.5);
camera.lookAt(0, 1.3, -2);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
game.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xeaf7ff, 0x5c5547, 2.15));
const sun = new THREE.DirectionalLight(0xffedcf, 2.5);
sun.position.set(-7, 15, 8); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -15; sun.shadow.camera.right = 15; sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
scene.add(sun);
const mat = (color: string | number, roughness = .86, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mats = {
  road: mat('#444b55'), lane: mat('#e6d8b5'), grass: mat('#66805d'), wall: mat('#d9b88e'),
  trim: mat('#a97851'), window: mat('#477384', .35), skin: mat('#bd805e'), shirt: mat('#171c27'),
  pants: mat('#eee9dc'), black: mat('#171717'), shoe: mat('#272b31'), desk: mat('#8d6040'),
  metal: mat('#586675', .48, .5), paper: mat('#f4f0e3'), green: mat('#4e9b68'),
  red: mat('#b84b3f'), yellow: mat('#e4b64e'), snake: mat('#3d8b57'), belly: mat('#c5c78d'),
  eye: mat('#f8f4dc'), iris: mat('#a82e25'), board: mat('#245a4b'),
  panjabi: mat('#f2e7cb'), pajama: mat('#f5f0e4'), pattern: mat('#b64c91'),
  gold: mat('#ffc83d', .32, .45), glasses: mat('#4d3b76', .35, .35), tongue: mat('#e85b79')
};
function box(parent: THREE.Object3D, w: number, h: number, d: number, material: THREE.Material, x=0, y=0, z=0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function sphere(parent: THREE.Object3D, r: number, material: THREE.Material, x=0,y=0,z=0, sx=1,sy=1,sz=1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r,16,12),material); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; parent.add(m); return m;
}
function cylinder(parent: THREE.Object3D, rt: number, rb: number, h: number, material: THREE.Material, x=0,y=0,z=0) {
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}

// Endless school road, classroom wings and repeating scenery.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(44,180), mats.grass); floor.rotation.x=-Math.PI/2; floor.position.set(0,-.08,-62); floor.receiveShadow=true; scene.add(floor);
const road = new THREE.Mesh(new THREE.PlaneGeometry(8.2,180), mats.road); road.rotation.x=-Math.PI/2; road.position.set(0,0,-62); road.receiveShadow=true; scene.add(road);
const laneMarks: THREE.Mesh[]=[];
for (const x of [-1.36,1.36]) for(let z=15;z>-150;z-=8){const m=box(scene,.055,.025,3.5,mats.lane,x,.025,z);laneMarks.push(m)}
const scenery: THREE.Group[]=[];
function makeSchoolWing(side:number,z:number) {
 const g=new THREE.Group();g.position.set(side*7.3,0,z);scene.add(g);
 box(g,5.2,5.5,19,mats.wall,0,2.75,0);
 box(g,5.25,.22,19,mats.trim,0,5.55,0);
 for(let zz=-7;zz<=7;zz+=4){
   box(g,.1,1.35,1.8,mats.trim,side<0?2.57:-2.57,3.35,zz);
   box(g,.08,1.12,1.55,mats.window,side<0?2.64:-2.64,3.38,zz);
   box(g,.16,.12,2,mats.paper,side<0?2.7:-2.7,2.72,zz);
 }
 box(g,1.5,2.2,.12,mats.board,side<0?2.65:-2.65,1.25,0);
 scenery.push(g);
}
for(let z=10;z>-150;z-=19){makeSchoolWing(-1,z);makeSchoolWing(1,z)}
// Goalposts, trees, flagpoles and school signage along the outside.
function makeTree(x:number,z:number){const g=new THREE.Group();g.position.set(x,0,z);cylinder(g,.15,.22,1.8,mat('#76523b'),0,.9,0);sphere(g,1,mat('#477b4d'),0,2,0,1.15,1.25,1);sphere(g,.72,mat('#5d9257'),.35,2.55,.1);scene.add(g);scenery.push(g)}
for(let z=8;z>-145;z-=17){makeTree(-11,z);makeTree(11,z)}
// Player model: a stylised student with black hair, beard, black shirt and white trousers.
const player = new THREE.Group(); player.position.set(0,0,3.2); scene.add(player);
const torso = new THREE.Group(); torso.position.y=1.2; player.add(torso);
box(torso,.78,.92,.42,mats.shirt,0,.35,0);
box(torso,.2,.13,.055,mats.paper,0,.78,.225);box(torso,.055,.65,.035,mats.black,0,.34,.235);
for(const by of [.62,.43,.24,.05])sphere(torso,.018,mats.gold,0,by,.258);
box(torso,.19,.2,.035,mats.shirt,.23,.49,.23);box(torso,.2,.025,.04,mats.paper,.23,.59,.245);
sphere(torso,.16,mats.skin,-.47,.56,0,.8,1,1);sphere(torso,.16,mats.skin,.47,.56,0,.8,1,1);
const head = new THREE.Group();head.position.set(0,2.05,0);player.add(head);
sphere(head,.34,mats.skin,0,0,0,1,.98,.92);
sphere(head,.37,mats.black,0,.18,-.035,1.02,.58,1.02);
sphere(head,.22,mats.black,-.18,.2,.09,.9,.45,.7);sphere(head,.2,mats.black,.16,.24,.08,.9,.42,.72);
sphere(head,.13,mats.black,-.04,.29,.19,1.3,.5,.42);sphere(head,.23,mats.black,0,-.18,.16,1,.56,.7);
for(const x of [-.13,.13]){sphere(head,.047,mats.eye,x,.045,.3,1,.72,.45);sphere(head,.022,mats.black,x,.045,.335);box(head,.105,.035,.045,mats.black,x,.125,.29);}
sphere(head,.045,mats.skin,0,-.035,.32,.75,.8,1.2);box(head,.14,.025,.035,mats.black,0,-.125,.31);
for(const x of [-.34,.34])sphere(head,.075,mats.skin,x,-.015,0,.7,1,1);
box(player,.25,.76,.29,mats.pants,-.2,.48,0);box(player,.25,.76,.29,mats.pants,.2,.48,0);
box(player,.3,.16,.43,mats.shoe,-.2,.1,.08);box(player,.3,.16,.43,mats.shoe,.2,.1,.08);
const arms:THREE.Mesh[]=[];
for(const x of [-.53,.53]){
 const shoulder=sphere(player,.16,mats.shirt,x,1.68,0,1,1,1);
 const arm=cylinder(player,.105,.13,.62,mats.shirt,x,1.34,0);
 arm.rotation.z=x<0?-.16:.16;arms.push(arm);
 sphere(player,.11,mats.skin,x,1.02,.015);
}
const legs:THREE.Group[]=[];
for(const x of [-.2,.2]){
 const leg=new THREE.Group();leg.position.set(x,.82,0);player.add(leg);
 box(leg,.27,.72,.3,mats.pants,0,-.2,0);
 box(leg,.31,.14,.48,mats.shoe,0,-.62,.08);
 sphere(leg,.09,mats.skin,0,-.58,.28);
 legs.push(leg);
}
for(const x of [-.26,.26]){box(player,.16,.24,.025,mat('#d6d1c8'),x,.65,.16);box(player,.29,.3,.035,mats.pants,x*2,.53,.17);box(player,.3,.035,.045,mat('#c9c4b8'),x*2,.68,.19);}
box(player,.13,.12,.045,mats.metal,.48,1.48,.12);
// Snake Man: teacher torso, expressive face, hood and articulated coiling tail.
const snake = new THREE.Group(); scene.add(snake); snake.position.set(0,0,-6);
const snakeBody = new THREE.Group();snake.add(snakeBody);
const snakeCore=cylinder(snakeBody,.4,.52,1.3,mats.snake,0,1.05,0);
const snakeBelly=sphere(snakeBody,.43,mats.belly,0,1.02,.27,.88,1,.34);
const villainTorso=box(snakeBody,.78,1.05,.42,mats.panjabi,0,1.72,0);
box(snakeBody,.16,.26,.46,mats.pattern,0,2.03,.225);
for(const y of [1.35,1.48,2.12]) box(snakeBody,.84,.055,.44,mats.pattern,0,y,.01);
for(const x of [-.23,.23]) box(snakeBody,.28,.76,.32,mats.pajama,x,.48,0);
for(const x of [-.53,.53]) {
 const sleeve=cylinder(snakeBody,.12,.15,.78,mats.panjabi,x,1.78,0);
 sleeve.rotation.z=x<0?-.42:.42;
 box(snakeBody,.27,.12,.31,mats.pattern,x,1.4,0);
}

const snakeHead = new THREE.Group();snakeHead.position.set(0,2.42,.04);snake.add(snakeHead);
sphere(snakeHead,.43,mats.snake,0,0,0,1.12,.92,.85);
sphere(snakeHead,.18,mats.belly,0,-.19,.3,1,.48,.42);
for(const x of [-.17,.17]){
 sphere(snakeHead,.13,mats.eye,x,.1,.32);sphere(snakeHead,.065,mats.iris,x,.1,.43);sphere(snakeHead,.025,mats.black,x,.1,.48);
 box(snakeHead,.27,.045,.045,mats.glasses,x,.23,.37);
}
box(snakeHead,.57,.045,.055,mats.glasses,0,.23,.34);
const tongue=cylinder(snakeHead,.025,.045,.42,mats.tongue,0,-.12,.55);tongue.rotation.x=Math.PI/2;
for(const x of [-.31,.31]){const fang=cylinder(snakeHead,.015,.06,.2,mats.eye,x,-.22,.37);fang.rotation.z=x>0?-.22:.22}
const hood = new THREE.Mesh(new THREE.TorusGeometry(.48,.12,8,18,Math.PI),mats.snake);hood.position.set(0,.12,-.05);hood.rotation.z=Math.PI;snakeHead.add(hood);
const tail:THREE.Mesh[]=[];
for(let i=0;i<6;i++){const seg=sphere(snake,.34-i*.035,mats.snake,Math.sin(i*.5)*.25,.32-i*.035,1.05+i*.56,1,1,1);tail.push(seg)}
const coilCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.05,.45,.05),new THREE.Vector3(.5,.2,.65),new THREE.Vector3(.72,.2,1.45),new THREE.Vector3(.18,.18,2.2),new THREE.Vector3(-.62,.18,2.85),new THREE.Vector3(-.72,.18,3.65),new THREE.Vector3(-.05,.22,4.25),new THREE.Vector3(.75,.25,4.8)]);
const serpentCoil=new THREE.Mesh(new THREE.TubeGeometry(coilCurve,56,.29,12,false),mats.snake);serpentCoil.castShadow=true;snake.add(serpentCoil);
const coilBelly=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-.05,.45,.27),new THREE.Vector3(.5,.2,.88),new THREE.Vector3(.72,.2,1.68),new THREE.Vector3(.18,.18,2.43),new THREE.Vector3(-.62,.18,3.08),new THREE.Vector3(-.72,.18,3.88),new THREE.Vector3(-.05,.22,4.48),new THREE.Vector3(.75,.25,5.03)]),56,.105,8,false),mats.belly);coilBelly.castShadow=true;snake.add(coilBelly);
const transformRings:THREE.Mesh[]=[];for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.9+i*.16,.025,8,40),new THREE.MeshBasicMaterial({color:i===1?0xffd56b:0x8cf0b0,transparent:true,opacity:.72}));ring.rotation.x=Math.PI/2;ring.position.set(0,.55+i*.48,1.25);ring.visible=false;snake.add(ring);transformRings.push(ring);}
for(const x of [-.48,.48]){const arm=cylinder(snakeBody,.11,.14,.85,mats.snake,x,1.75,0);arm.rotation.z=x<0?-.55:.55}
const snakeScales:THREE.Mesh[]=[];
for(let i=0;i<9;i++){const s=sphere(snake,.045,mat('#a9c779'),Math.sin(i*1.7)*.22,.55+Math.cos(i)*.12,1.15+i*.48);snakeScales.push(s)}
serpentCoil.visible=false;coilBelly.visible=false;tail.forEach(t=>t.visible=false);snakeScales.forEach(sc=>sc.visible=false);
const characterLoader=new GLTFLoader();
let importedShuvro:THREE.Group|null=null;
let importedSnakeHuman:THREE.Group|null=null;
let importedSnakeForm:THREE.Group|null=null;
characterLoader.load('/models/shuvro.glb',g=>{
 importedShuvro=g.scene;importedShuvro.scale.setScalar(1);importedShuvro.rotation.y=Math.PI;
 player.children.forEach(c=>c.visible=false);player.add(importedShuvro);
},undefined,e=>console.warn('SHUVRO GLB unavailable; procedural fallback remains active.',e));
characterLoader.load('/models/snake_man_human.glb',g=>{
 importedSnakeHuman=g.scene;importedSnakeHuman.scale.setScalar(1);importedSnakeHuman.rotation.y=Math.PI;
 snake.add(importedSnakeHuman);
},undefined,e=>console.warn('Snake Man human GLB unavailable; procedural fallback remains active.',e));
characterLoader.load('/models/snake_man_serpent.glb',g=>{
 importedSnakeForm=g.scene;importedSnakeForm.scale.setScalar(1);importedSnakeForm.rotation.y=Math.PI;
 importedSnakeForm.visible=false;snake.add(importedSnakeForm);
},undefined,e=>console.warn('Snake Man serpent GLB unavailable; procedural fallback remains active.',e));

const hazards:Hazard[]=[];
type Coin={mesh:THREE.Group;z:number;lane:number;collected:boolean};
const coins:Coin[]=[];
let coinCount=0;
function spawnCoin(l:number,z:number){
 const g=new THREE.Group();g.position.set(l*2.05,1.15,z);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.23,.075,8,20),mats.gold);ring.rotation.y=Math.PI/2;ring.castShadow=true;g.add(ring);
 const glint=sphere(g,.055,mats.paper,0,.0,.02);scene.add(g);coins.push({mesh:g,z,lane:l,collected:false});
}

function deskObstacle(lane:number,z:number,kind:HazardKind):Hazard {
 const g=new THREE.Group();g.position.set(lane*2.05,0,z);
 if(kind==='desk'){
   box(g,1.3,.16,.85,mats.desk,0,.9,0);for(const x of [-.52,.52])for(const zz of [-.3,.3])box(g,.09,.9,.09,mats.metal,x,.43,zz);
   box(g,.5,.06,.36,mats.yellow,0,1.02,-.08);
 }else if(kind==='stack'){
   for(let i=0;i<3;i++)box(g,1.05,.22,.75,i%2?mats.green:mats.red,(i%2)*.08,.18+i*.22,0);
 }else if(kind==='bar'){
   for(const x of [-.58,.58])box(g,.12,1.55,.12,mats.metal,x,.78,0);
   box(g,1.3,.16,.2,mats.yellow,0,1.35,0);
 }else{
   sphere(g,.22,mats.paper,0,.45,0,1,.82,1);for(let i=0;i<3;i++)box(g,.22,.025,.22,mats.paper,0,.45+i*.025,0);
 }
 scene.add(g);const h={mesh:g,lane,z,kind,hit:false};hazards.push(h);return h;
}
let lane=0, running=false, paused=false, distance=0, speed=18, jumpT=0, slideT=0, spawnT=0, paperAmmo=5, throwT=0, chase=0, invulnerable=0, best=Number(localStorage.getItem('dhora-best')||0), last=0, elapsed=0;
const $=(id:string)=>document.getElementById(id)!;
$('best').textContent=String(best).padStart(3,'0');
$('pauseBtn').addEventListener('click',()=>{if(running)togglePause()});
$('missionText').textContent='স্যার থেকে পালা!';
$('coins').textContent='000';

function toast(msg:string){const el=$('toast');el.textContent=msg;el.classList.add('show');window.setTimeout(()=>el.classList.remove('show'),1100)}
function setLane(d:number){if(!running||paused)return;lane=THREE.MathUtils.clamp(lane+d,-1,1)}
function doJump(){if(running&&!paused&&jumpT<=0&&slideT<=0)jumpT=.82}
function doSlide(){if(running&&!paused&&slideT<=0&&jumpT<=0)slideT=.72}
function throwPaper(){if(!running||paused||throwT>0)return;if(paperAmmo<=0){toast('কাগজের বল শেষ!');return}paperAmmo--;throwT=.38;$('ammo').textContent=String(paperAmmo).padStart(2,'0');const ball=sphere(scene,.16,mats.paper,player.position.x,1.65,1.4);const start=ball.position.clone();const target=new THREE.Vector3(snake.position.x,2.1,snake.position.z+1.5);const duration=.5;let t=0;const animateBall=()=>{if(!ball.parent)return;t+=.035;ball.position.lerpVectors(start,target,Math.min(t/duration,1));ball.rotation.x+=.2;if(t>=duration){scene.remove(ball);if(running){chase=Math.max(0,chase-.16);toast('লাগছে! Snake Man পিছিয়ে গেল!')}}else requestAnimationFrame(animateBall)};animateBall()}
function act(a:string){if(a==='left')setLane(-1);if(a==='right')setLane(1);if(a==='jump')doJump();if(a==='slide')doSlide();if(a==='throw')throwPaper()}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')act('left');if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')act('right');if(e.key==='ArrowUp'||e.key==='w'||e.key==='W'||e.key===' ')act('jump');if(e.key==='ArrowDown'||e.key==='s'||e.key==='S')act('slide');if(e.key==='f'||e.key==='F')act('throw');if(e.key==='Escape'&&running)togglePause()});
game.querySelectorAll<HTMLButtonElement>('[data-act]').forEach(b=>{const a=b.dataset.act!;b.addEventListener('pointerdown',e=>{e.preventDefault();act(a)})});
function resetWorld(){
 hazards.forEach(h=>scene.remove(h.mesh));hazards.length=0;
 coins.forEach(c=>scene.remove(c.mesh));coins.length=0;coinCount=0;
 for(let i=0;i<16;i++){const l=Math.floor(Math.random()*3)-1;deskObstacle(l,-16-i*10,randomKind())}
 for(let i=0;i<24;i++)spawnCoin((i%3)-1,-12-i*7);
}
function randomKind():HazardKind{const r=Math.random();return r<.42?'desk':r<.68?'stack':r<.86?'bar':'paper'}
function start(){distance=0;speed=18;lane=0;jumpT=0;slideT=0;spawnT=0;paperAmmo=5;throwT=0;chase=.12;invulnerable=1;elapsed=0;player.position.set(0,0,3.2);player.scale.set(1,1,1);snake.position.set(0,0,-6);running=true;paused=false;$('ammo').textContent='05';$('coins').textContent='000';$('distance').textContent='000';$('intro').style.display='none';$('over').style.display='none';$('pause').style.display='none';resetWorld();toast('দৌড় শুরু!')}
function togglePause(){if(!running)return;paused=!paused;$('pause').style.display=paused?'grid':'none'}
function end(){if(!running)return;running=false;best=Math.max(best,Math.floor(distance));localStorage.setItem('dhora-best',String(best));$('finalDistance').textContent=Math.floor(distance)+' m';$('finalBest').textContent=best+' m';$('best').textContent=String(best).padStart(3,'0');$('over').style.display='grid'}
$('start').addEventListener('click',start);$('again').addEventListener('click',start);$('resume').addEventListener('click',togglePause);
function update(dt:number){
 elapsed+=dt;distance+=speed*dt;speed=Math.min(31,18+distance*.009);chase=Math.min(1,chase+dt*(.008+distance*.000025));invulnerable=Math.max(0,invulnerable-dt);throwT=Math.max(0,throwT-dt);
 $('distance').textContent=String(Math.floor(distance)).padStart(3,'0');$('chaseBar').style.width=(chase*100)+'%';$('missionText').textContent=chase>.78?'স্যার একদম পেছনে! বল ছুড়!':'স্যার থেকে পালা!';
 player.position.x=THREE.MathUtils.damp(player.position.x,lane*2.05,13,dt);
 if(jumpT>0){jumpT=Math.max(0,jumpT-dt);player.position.y=Math.sin((.82-jumpT)/.82*Math.PI)*1.75}else player.position.y=0;
 if(slideT>0){slideT=Math.max(0,slideT-dt);player.scale.y=.52}else player.scale.y=THREE.MathUtils.damp(player.scale.y,1,18,dt);
 player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-lane*.07,8,dt);
 const run=Math.sin(elapsed*speed*.72);
 player.rotation.x=slideT>0?-.12:Math.sin(elapsed*speed*.7)*.025;
 arms[0].rotation.x=run*.55;arms[1].rotation.x=-run*.55;
 if(throwT>0){arms[1].rotation.x=-1.35;arms[1].rotation.z=.95}else if(jumpT>0){arms[0].rotation.x=-1.8;arms[1].rotation.x=-1.8}
 legs[0].rotation.x=slideT>0?-.55:run*.72;
 legs[1].rotation.x=slideT>0?-.55:-run*.72;
 arms[0].rotation.z=slideT>0?-.9:-.16;arms[1].rotation.z=slideT>0?.9:.16;
 torso.rotation.x=slideT>0?.48:0;

 snake.position.z=THREE.MathUtils.damp(snake.position.z,-6+chase*5,1.5,dt);
 snake.position.x=THREE.MathUtils.damp(snake.position.x,player.position.x*.45,2,dt);
 snake.rotation.y=Math.sin(elapsed*2)*.09;snakeHead.rotation.x=Math.sin(elapsed*3)*.04;
 const snakeMode=chase>.52;
 if(importedSnakeHuman)importedSnakeHuman.visible=!snakeMode;
 if(importedSnakeForm)importedSnakeForm.visible=snakeMode;
 snakeBody.visible=!snakeMode && !importedSnakeHuman;
 transformRings.forEach((r,i)=>{r.visible=snakeMode;r.rotation.z=elapsed*(i%2?-.8:1.1);r.scale.setScalar(1+.08*Math.sin(elapsed*5+i));});
 snakeScales.forEach(sc=>sc.visible=snakeMode && !importedSnakeForm);
 snakeCore.visible=snakeMode;snakeBelly.visible=snakeMode;
 serpentCoil.visible=snakeMode && !importedSnakeForm;coilBelly.visible=snakeMode && !importedSnakeForm;
 tail.forEach(t=>t.visible=snakeMode && !importedSnakeForm);
 snakeBody.scale.y=THREE.MathUtils.damp(snakeBody.scale.y,snakeMode ? 0.78 : 1,5,dt);

 tail.forEach((s,i)=>{s.position.x=Math.sin(elapsed*3-i*.7)*(.2+i*.025);s.position.y=.32-i*.035+Math.cos(elapsed*3-i*.65)*.08});
 spawnT+=dt;
 if(spawnT>Math.max(.72,1.35-distance*.0008)){
  spawnT=0;const l=Math.floor(Math.random()*3)-1;deskObstacle(l,-105,randomKind());
  if(Math.random()<.16)deskObstacle(Math.max(-1,Math.min(1,l+(Math.random()<.5?-1:1))),-119,randomKind());
  for(let j=0;j<5;j++)spawnCoin(l,-92-j*2.5);
 }
 for(const c of coins){
  c.z+=speed*dt;c.mesh.position.z=c.z;c.mesh.rotation.y+=dt*2.8;
  if(!c.collected&&Math.abs(c.z-player.position.z)<.8&&Math.abs(c.mesh.position.x-player.position.x)<.78){
   c.collected=true;scene.remove(c.mesh);coinCount++;$('coins').textContent=String(coinCount).padStart(3,'0');$('missionText').textContent='কয়েন: '+coinCount+' · স্যার থেকে পালা!';
  }
 }
 for(let i=coins.length-1;i>=0;i--)if(coins[i].collected||coins[i].z>13){scene.remove(coins[i].mesh);coins.splice(i,1)}

 for(const h of hazards){h.z+=speed*dt;h.mesh.position.z=h.z;if(h.z>12){scene.remove(h.mesh);h.hit=true;continue}if(h.hit)continue;
  const near=Math.abs(h.z-player.position.z)<.78&&Math.abs(h.mesh.position.x-player.position.x)<.83;
  if(near&&invulnerable<=0){
   const safe=(h.kind==='bar'&&slideT>0)||(h.kind!=='bar'&&jumpT>0);
   if(!safe){h.hit=true;chase=Math.min(1,chase+.22);invulnerable=.65;toast(h.kind==='bar'?'মাথা ঠুকলি!':'বাধায় ধাক্কা!');if(chase>=.99||distance>0&&chase>.94)end()}
  }
 }
 for(let i=hazards.length-1;i>=0;i--)if(hazards[i].hit&&hazards[i].z>12){hazards.splice(i,1)}
 for(const m of laneMarks){m.position.z+=speed*dt;if(m.position.z>15)m.position.z-=160}
 for(const s of scenery){s.position.z+=speed*dt;if(s.position.z>25)s.position.z-=171}
 camera.position.x=THREE.MathUtils.damp(camera.position.x,player.position.x*.2,2,dt);camera.lookAt(player.position.x*.12,1.2,-2);
 if(chase>=1)end();
}
function animate(t:number){requestAnimationFrame(animate);const dt=Math.min((t-last)/1000,.04)||0;last=t;if(running&&!paused)update(dt);renderer.render(scene,camera)}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)togglePause()});
