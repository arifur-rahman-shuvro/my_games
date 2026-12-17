import * as THREE from 'three';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
<div class="game">
  <div class="hud">
    <div class="top"><div class="brand">DHORA <span>KHA!</span></div><div class="score"><small>DISTANCE</small><strong id="score">000</strong></div></div>
    <div class="bottom"><div class="hint">← → Move · ↑ Jump · ↓ Slide</div><div class="controls"><button data-act="left">←</button><button data-act="jump">↑</button><button data-act="right">→</button></div></div>
  </div>
  <div class="overlay" id="intro"><div class="panel"><div class="eyebrow">A BANGLADESHI SCHOOL RUNNER</div><h1>DHORA <span style="color:#ffc857">KHA!</span></h1><p>স্যার পেছনে! দৌড়া, লাফ দে, আর কাগজের বল এড়িয়ে চল!</p><button class="start" id="start">দৌড় শুরু কর!</button></div></div>
  <div class="overlay" id="over" style="display:none"><div class="panel"><div class="eyebrow">CAUGHT!</div><h1>ধরা খাইছস!</h1><p id="final">কিচ্ছু পড়ি নাই সত্যি। না না পড়ার কথা বলিস না</p><button class="start" id="again">আবার খেলি</button></div></div>
</div>`;

const game = document.querySelector('.game') as HTMLDivElement;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#a8c8d9'); scene.fog = new THREE.Fog('#a8c8d9', 22, 85);
const camera = new THREE.PerspectiveCamera(58, innerWidth/innerHeight, .1, 150);
camera.position.set(0,5.2,10.5); camera.lookAt(0,1,0);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true;
renderer.outputColorSpace=THREE.SRGBColorSpace; game.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x536174,2));
const sun=new THREE.DirectionalLight(0xffffff,2.4); sun.position.set(-5,12,7); sun.castShadow=true; scene.add(sun);
const mat=(color:string,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,120),mat('#777d72')); ground.rotation.x=-Math.PI/2; ground.position.z=-35; ground.receiveShadow=true; scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(8,120),mat('#454b55')); road.rotation.x=-Math.PI/2; road.position.set(0,.012,-35); scene.add(road);
for(const x of [-1.33,1.33]) for(let z=12;z>-95;z-=8){const line=new THREE.Mesh(new THREE.BoxGeometry(.06,.025,3.5),mat('#e9e5ce'));line.position.set(x,.035,z);scene.add(line)}
// Schoolyard walls and classroom blocks
for(const side of [-1,1]){
 const wall=new THREE.Mesh(new THREE.BoxGeometry(3.8,4,90),mat(side<0?'#d9b78c':'#c6a47d')); wall.position.set(side*6,2,-34);scene.add(wall);
 for(let z=5;z>-78;z-=10){const win=new THREE.Mesh(new THREE.BoxGeometry(.08,1.2,1.5),mat('#4b7180'));win.position.set(side*4.05,2.4,z);scene.add(win)}
}
// Player: stylized low-poly student placeholder until supplied character model is integrated
const player=new THREE.Group(); scene.add(player); player.position.set(0,0,3);
const skin=mat('#c98e68'), shirt=mat('#171b24'), pants=mat('#eee9dc'), black=mat('#171717');
const body=new THREE.Mesh(new THREE.BoxGeometry(.72,.85,.38),shirt);body.position.y=1.35;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),skin);head.position.y=2.05;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),black);hair.scale.set(1,.52,1);hair.position.set(0,2.27,0);player.add(hair);
const beard=new THREE.Mesh(new THREE.SphereGeometry(.25,12,8),black);beard.scale.set(1,.55,.75);beard.position.set(0,1.87,.13);player.add(beard);
for(const x of [-.2,.2]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,.75,.3),pants);leg.position.set(x,.48,0);player.add(leg);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.28,.16,.42),black);shoe.position.set(x,.12,.08);player.add(shoe)}
const obstacles:THREE.Mesh[]=[]; const obstacleMat=mat('#d85c42');
function spawnObstacle(z:number){const o=new THREE.Mesh(new THREE.BoxGeometry(.9,1.15,.75),obstacleMat);o.position.set((Math.floor(Math.random()*3)-1)*2, .58,z);o.castShadow=true;scene.add(o);obstacles.push(o)}
for(let i=0;i<12;i++)spawnObstacle(-14-i*9);
let lane=0, running=false, distance=0, jumping=0, speed=18, last=0, spawnClock=0;
const scoreEl=document.querySelector('#score')!, intro=document.querySelector('#intro') as HTMLDivElement, over=document.querySelector('#over') as HTMLDivElement;
function move(dir:number){if(!running)return;lane=Math.max(-1,Math.min(1,lane+dir))}
function jump(){if(running&&jumping<=0)jumping=.78}
function act(a:string){if(a==='left')move(-1);if(a==='right')move(1);if(a==='jump')jump();if(a==='slide'&&running)player.scale.y=.55}
window.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')move(-1);if(e.key==='ArrowRight'||e.key==='d')move(1);if(e.key==='ArrowUp'||e.key===' ')jump();if(e.key==='ArrowDown'||e.key==='s')player.scale.y=.55});
window.addEventListener('keyup',e=>{if(['ArrowDown','s'].includes(e.key))player.scale.y=1});
game.querySelectorAll<HTMLButtonElement>('[data-act]').forEach(b=>{const a=b.dataset.act!;b.addEventListener('pointerdown',e=>{e.preventDefault();act(a)})});
function start(){distance=0;speed=18;lane=0;jumping=0;player.position.set(0,0,3);player.scale.y=1;obstacles.forEach((o,i)=>o.position.set((Math.floor(Math.random()*3)-1)*2,.58,-14-i*9));running=true;intro.style.display='none';over.style.display='none'}
document.querySelector('#start')!.addEventListener('click',start);document.querySelector('#again')!.addEventListener('click',start);
function end(){running=false;over.style.display='grid'}
function animate(t:number){requestAnimationFrame(animate);const dt=Math.min((t-last)/1000,.04)||0;last=t;
 if(running){distance+=dt*speed;speed=Math.min(27,18+distance*.012);scoreEl.textContent=String(Math.floor(distance)).padStart(3,'0');player.position.x=THREE.MathUtils.damp(player.position.x,lane*2,12,dt);
 if(jumping>0){jumping-=dt;player.position.y=Math.sin((.78-jumping)/.78*Math.PI)*1.65}else player.position.y=0;
 player.rotation.z=THREE.MathUtils.damp(player.rotation.z,(lane*-.08),8,dt);
 spawnClock+=dt;if(spawnClock>1.25){spawnObstacle(-88);spawnClock=0}
 for(const o of obstacles){o.position.z+=speed*dt;if(o.position.z>8){o.position.z=-90-Math.random()*25;o.position.x=(Math.floor(Math.random()*3)-1)*2}
 const close=Math.abs(o.position.z-player.position.z)<.65&&Math.abs(o.position.x-player.position.x)<.75;
 if(close&&player.position.y<.65&&player.scale.y>.8){end();break}}
 }
 renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
