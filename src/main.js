import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { CollisionWorld } from './Collision.js';
import { Player } from './Player.js';
import { Enemy } from './Enemy.js';
import { BuildingSystem } from './BuildingSystem.js';
import { CameraController } from './CameraController.js';

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8bd0f0);
scene.fog=new THREE.Fog(0x8bd0f0,35,100);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,180);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdff4ff,0x557044,2));
const sun=new THREE.DirectionalLight(0xfff1cf,2.1);
sun.position.set(-25,40,20);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-55;sun.shadow.camera.right=55;
sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
scene.add(sun);

const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
const grass=mat(0x68b84d),dirt=mat(0x9a7046),wood=mat(0x8b542d);
const leaf=mat(0x2d8d45),leaf2=mat(0x49a94c),rockMat=mat(0x858d91),sand=mat(0xd8c17b),snow=mat(0xffffff);
const ground=new THREE.Mesh(new THREE.BoxGeometry(150,1,150),grass);
ground.position.y=-.55;ground.receiveShadow=true;scene.add(ground);
const shore=new THREE.Mesh(new THREE.BoxGeometry(150,.12,150),sand);
shore.position.y=-.98;scene.add(shore);
for(let i=0;i<28;i++){
  const x=(Math.random()-.5)*125,z=(Math.random()-.5)*125;
  const patch=new THREE.Mesh(new THREE.BoxGeometry(2+Math.random()*5,.04,2+Math.random()*5),dirt);
  patch.position.set(x,-.025,z);patch.rotation.y=Math.random()*Math.PI;scene.add(patch);
}
const collision=new CollisionWorld();
const resources=[];
function addBlock(w,h,d,material,x,y,z){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
function makeTree(x,z){
  const trunk=addBlock(.65,3,.65,wood,x,1.5,z);
  const crown=addBlock(2.8,2.5,2.8,Math.random()>.5?leaf:leaf2,x,3.8,z);
  const collider=collision.addBox(x,z,1.15,1.15,{mesh:crown});
  resources.push({x,z,type:'wood',amount:3,meshes:[trunk,crown],collider});
}
function makeRock(x,z){
  const mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(1.05,0),rockMat);
  mesh.position.set(x,.55,z);mesh.scale.set(1.25,.85,1);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  const collider=collision.addBox(x,z,1.1,1.05,{mesh});
  resources.push({x,z,type:'stone',amount:2,meshes:[mesh],collider});
}
for(let i=0;i<75;i++){
  const x=(Math.random()-.5)*110,z=(Math.random()-.5)*110;
  if(Math.hypot(x,z)<9)continue;makeTree(x,z);
}
for(let i=0;i<28;i++){
  const x=(Math.random()-.5)*100,z=(Math.random()-.5)*100;
  if(Math.hypot(x,z)<10)continue;makeRock(x,z);
}
// Distant mountain ring; the playable forest remains inside it.
for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2,radius=53+Math.random()*10,h=13+Math.random()*17;
  const mountainRadius=8+Math.random()*6;\n  const mountain=new THREE.Mesh(new THREE.ConeGeometry(mountainRadius,h,6),mat(0x687b70));
  mountain.position.set(Math.cos(a)*radius,h/2-.2,Math.sin(a)*radius);
  mountain.castShadow=true;scene.add(mountain);\n  collision.addBox(mountain.position.x,mountain.position.z,mountainRadius*.82,mountainRadius*.82,{mesh:mountain});
  const cap=new THREE.Mesh(new THREE.ConeGeometry(3+Math.random()*2,h*.25,6),snow);
  cap.position.set(mountain.position.x,h*.88,mountain.position.z);scene.add(cap);
}
const foodSpots=[];
for(let i=0;i<22;i++){
  const x=(Math.random()-.5)*100,z=(Math.random()-.5)*100;
  if(Math.hypot(x,z)<12)continue;
  const bush=new THREE.Mesh(new THREE.DodecahedronGeometry(.65,0),mat(0x347d39));
  bush.position.set(x,.45,z);bush.scale.set(1.3,.8,1);bush.castShadow=true;scene.add(bush);
  foodSpots.push({x,z,mesh:bush});
}

let woodCount=0,stoneCount=0,buildCount=0,health=100,hunger=100;
let dayTime=0,hungerClock=0,damageClock=0,gameOver=false;
const keys={};
const ui={
  wood:document.getElementById('wood'),stone:document.getElementById('stone'),
  builds:document.getElementById('builds'),health:document.getElementById('health'),
  hunger:document.getElementById('hunger'),day:document.getElementById('day'),
  message:document.getElementById('message')
};
function updateHud(){
  ui.wood.textContent=woodCount;ui.stone.textContent=stoneCount;
  ui.builds.textContent=buildCount;ui.health.textContent=Math.max(0,Math.ceil(health));
  ui.hunger.textContent=Math.max(0,Math.ceil(hunger));
}
function say(message){
  ui.message.textContent=message;ui.message.style.opacity=1;
  clearTimeout(say.timer);say.timer=setTimeout(()=>ui.message.style.opacity=0,1700);
}
const player=new Player({THREE,scene,collision,say,onHealth:value=>{health=value;updateHud();}});
const inventory={get wood(){return woodCount;},set wood(value){woodCount=value;},onChange:updateHud,onBuild(){buildCount++;updateHud();},onRemove(){buildCount=Math.max(0,buildCount-1);updateHud();}};
const cameraController=new CameraController({camera,collision,domElement:renderer.domElement});
const enemies=[];
const enemyTypes=['skogsande','stenvaektare','snabbvarelse'];
for(let i=0;i<8;i++){
  const angle=Math.random()*Math.PI*2,r=18+Math.random()*32;
  const type=enemyTypes[i%enemyTypes.length];
  enemies.push(new Enemy({THREE,scene,collision,x:Math.cos(angle)*r,z:Math.sin(angle)*r,type,onAttack:damage=>{
    player.damage(damage);say('En fiende attackerar dig!');if(player.health<=0)endGame();
  }}));
}
const building=new BuildingSystem({THREE,scene,collision,player,inventory,say});
const start=document.getElementById('start');
let locked=false;
document.getElementById('play').addEventListener('click',()=>{
  start.style.display='none';renderer.domElement.requestPointerLock?.();
});
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener('mousemove',event=>{
  if(!locked)return;
  player.yaw-=event.movementX*.0025;
  cameraController.yaw=player.yaw;
  cameraController.pitch=Math.max(-.12,Math.min(.78,cameraController.pitch+event.movementY*.0018));
});
function endGame(){
  if(gameOver)return;gameOver=true;
  say('Du blev besegrad. Ladda om sidan för att spela igen.');
}
function gather(){
  let best=null,bestDistance=3.3;
  for(const item of resources){
    const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);
    if(d<bestDistance){best=item;bestDistance=d;}
  }
  if(best){
    if(best.type==='wood')woodCount+=best.amount;else stoneCount+=best.amount;
    best.meshes.forEach(mesh=>scene.remove(mesh));collision.remove(best.collider);
    resources.splice(resources.indexOf(best),1);updateHud();
    say(best.type==='wood'?'+3 trä 🪵':'+2 sten 🪨');return;
  }
  let food=null,distance=2.8;
  for(const item of foodSpots){
    const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);
    if(d<distance){food=item;distance=d;}
  }
  if(food){
    hunger=Math.min(100,hunger+28);scene.remove(food.mesh);
    foodSpots.splice(foodSpots.indexOf(food),1);updateHud();say('Du hittade bär! +mat 🍎');
  }else say('Gå närmare ett träd, en sten eller en buske!');
}
document.addEventListener('keydown',event=>{
  keys[event.code]=true;
  if(['Space','ArrowUp','ArrowDown'].includes(event.code))event.preventDefault();
  if(event.repeat)return;
  if(event.code==='KeyE')gather();
  if(event.code==='KeyF')player.attack(enemies);
  if(event.code==='KeyB')building.toggle();
  if(event.code==='KeyR'&&building.active)building.rotate();
  const buildKeys={Digit1:'wall',Digit2:'floor',Digit3:'roof',Digit4:'stairs',Digit5:'barrier'};
  if(buildKeys[event.code])building.select(buildKeys[event.code]);
});
document.addEventListener('keyup',event=>keys[event.code]=false);
renderer.domElement.addEventListener('mousedown',event=>{
  if(event.button===0&&building.active)building.place();
  if(event.button===2&&building.active)building.demolish();
});
renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());

function update(dt){
  if(gameOver)return;
  dayTime+=dt;
  ui.day.textContent=1+Math.floor(dayTime/150);
  hungerClock+=dt;
  if(hungerClock>12){hunger=Math.max(0,hunger-1);hungerClock=0;updateHud();}
  if(hunger<=0){
    damageClock+=dt;
    if(damageClock>1){player.damage(1);damageClock=0;if(player.health<=0)endGame();}
  }
  player.update(dt,keys,dayTime);
  player.position.x=Math.max(-70,Math.min(70,player.position.x));
  player.position.z=Math.max(-70,Math.min(70,player.position.z));
  for(const enemy of enemies)enemy.update(dt,player,dayTime);
  for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dead)enemies.splice(i,1);
  building.update();
  cameraController.update(dt,player.position);
  const daylight=(Math.sin(dayTime*.08)+1)/2;
  sun.intensity=.55+daylight*1.7;
  const sky=new THREE.Color().setHSL(.54,.55,.48+daylight*.12);
  scene.background.copy(sky);
}
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min((now-last)/1000,.04);last=now;
  update(dt);renderer.render(scene,camera);
}
requestAnimationFrame(loop);
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
