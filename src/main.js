import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {CollisionWorld} from './Collision.js';
import {World} from './World.js';
import {Player} from './Player.js';
import {Enemy} from './Enemy.js';
import {BuildingSystem} from './BuildingSystem.js';
import {CameraController} from './CameraController.js';

// ------------------------------------------------------------
// Renderer, lighting and world
// ------------------------------------------------------------
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x86d5f4);
scene.fog=new THREE.Fog(0x86d5f4,55,155);
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.1,240);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff6ff,0x597044,2.1));
const sun=new THREE.DirectionalLight(0xfff0cf,2.4);
sun.position.set(-35,55,25);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-90;sun.shadow.camera.right=90;
sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;
scene.add(sun);
const collision=new CollisionWorld();
const world=new World({scene,collision});
const keys={};
const ui={
  wood:document.getElementById('wood'),stone:document.getElementById('stone'),
  builds:document.getElementById('builds'),health:document.getElementById('health'),
  hunger:document.getElementById('hunger'),day:document.getElementById('day'),
  message:document.getElementById('message'),quest:document.getElementById('quest'),
  healthFill:document.getElementById('health-fill'),hungerFill:document.getElementById('hunger-fill'),
  clock:document.getElementById('clock'),enemyCount:document.getElementById('enemy-count')
};
let woodCount=0,stoneCount=0,buildCount=0,health=100,hunger=100;
let dayTime=0,hungerClock=0,damageClock=0,gameOver=false,locked=false;
let questDone=false;
function updateHud(){
  ui.wood.textContent=woodCount;ui.stone.textContent=stoneCount;
  ui.builds.textContent=buildCount;ui.health.textContent=Math.ceil(health);
  ui.hunger.textContent=Math.ceil(hunger);
  ui.healthFill.style.width=health+'%';ui.hungerFill.style.width=hunger+'%';
  ui.enemyCount.textContent=enemies.filter(e=>!e.dead).length;
  ui.quest.textContent=questDone?'Uppdrag klart! Utforska ön och bygg vidare.':`Uppdrag: samla 10 trä, 6 sten och bygg 3 delar (${Math.min(woodCount,10)}/10 trä · ${Math.min(stoneCount,6)}/6 sten · ${Math.min(buildCount,3)}/3 bygg)`;
}
function say(message){
  ui.message.textContent=message;ui.message.classList.add('show');
  clearTimeout(say.timer);say.timer=setTimeout(()=>ui.message.classList.remove('show'),2100);
}
const player=new Player({THREE,scene,collision,say,onHealth:value=>{health=value;updateHud();},groundHeight:(x,z)=>world.heightAt(x,z)});
const inventory={
  get wood(){return woodCount;},set wood(value){woodCount=value;},
  onChange:updateHud,onBuild(){buildCount++;updateHud();},
  onRemove(){buildCount=Math.max(0,buildCount-1);updateHud();}
};
const cameraController=new CameraController({camera,collision,domElement:renderer.domElement});
cameraController.distance=10.5;cameraController.minDistance=4.5;cameraController.maxDistance=17;
const enemies=[];
const enemyTypes=['skogsande','stenvaektare','snabbvarelse'];
function spawnEnemy(x,z,type){
  enemies.push(new Enemy({THREE,scene,collision,x,z,type,groundHeight:(a,b)=>world.heightAt(a,b),onAttack:damage=>{
    player.damage(damage);say('En skogsvarelse kom för nära!');
    if(player.health<=0)endGame();
  }}));
}
for(let i=0;i<11;i++){
  const a=Math.random()*Math.PI*2,r=20+Math.random()*38;
  spawnEnemy(Math.cos(a)*r,Math.sin(a)*r,enemyTypes[i%enemyTypes.length]);
}
const building=new BuildingSystem({THREE,scene,collision,player,inventory,say,groundHeight:(x,z)=>world.heightAt(x,z)});
const start=document.getElementById('start');
const menu=document.getElementById('pause');
function startGame(){
  start.classList.add('hidden');menu.classList.add('hidden');
  renderer.domElement.requestPointerLock?.();
}
document.getElementById('play').addEventListener('click',startGame);
document.getElementById('resume').addEventListener('click',()=>renderer.domElement.requestPointerLock?.());
document.addEventListener('pointerlockchange',()=>{
  locked=document.pointerLockElement===renderer.domElement;
  if(!locked&&start.classList.contains('hidden')&&!gameOver)menu.classList.remove('hidden');
  if(locked)menu.classList.add('hidden');
});
document.addEventListener('mousemove',event=>{
  if(!locked)return;
  player.yaw-=event.movementX*.0024;
  cameraController.yaw=player.yaw;
  cameraController.pitch=Math.max(-.08,Math.min(.72,cameraController.pitch+event.movementY*.0017));
});
function endGame(){
  if(gameOver)return;gameOver=true;document.getElementById('game-over').classList.remove('hidden');
  document.exitPointerLock?.();
}
function gather(){
  let best=null,bestDistance=3.5;
  for(const item of world.resources){
    const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);
    if(d<bestDistance){best=item;bestDistance=d;}
  }
  if(best){
    if(best.type==='wood')woodCount+=best.amount;else stoneCount+=best.amount;
    best.meshes.forEach(mesh=>scene.remove(mesh));collision.remove(best.collider);
    world.resources.splice(world.resources.indexOf(best),1);
    say(best.type==='wood'?'+3 trä 🪵':'+2 sten 🪨');updateHud();return;
  }
  let food=null,distance=3;
  for(const item of world.food){
    const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);
    if(d<distance){food=item;distance=d;}
  }
  if(food){
    hunger=Math.min(100,hunger+30);scene.remove(food.mesh);
    world.food.splice(world.food.indexOf(food),1);say('Bär hittade! +mat');updateHud();
  }else say('Kom närmare ett träd, en sten eller en bärbuske.');
}
const buildKeys={Digit1:'wall',Digit2:'floor',Digit3:'roof',Digit4:'stairs',Digit5:'barrier',Digit6:'door',Digit7:'window',Digit8:'pillar',Digit9:'tower'};
document.addEventListener('keydown',event=>{
  keys[event.code]=true;
  if(['Space','ArrowUp','ArrowDown'].includes(event.code))event.preventDefault();
  if(event.repeat)return;
  if(event.code==='KeyE')gather();
  if(event.code==='KeyF')player.attack(enemies);
  if(event.code==='KeyB')building.toggle();
  if(event.code==='KeyR'&&building.active)building.rotate();
  if(event.code==='KeyQ'&&building.active)building.demolish();
  if(buildKeys[event.code]){building.select(buildKeys[event.code]);document.querySelectorAll('.slot').forEach(el=>el.classList.toggle('selected',el.dataset.part===buildKeys[event.code]));}
  if(event.code==='Escape'&&locked)document.exitPointerLock?.();
});
document.addEventListener('keyup',event=>keys[event.code]=false);
renderer.domElement.addEventListener('mousedown',event=>{
  if(!locked&&!building.active)return;
  if(event.button===0&&building.active)building.place();
  if(event.button===2&&building.active)building.demolish();
});
renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());
document.querySelectorAll('.slot').forEach(slot=>slot.addEventListener('click',()=>{
  const part=slot.dataset.part;building.select(part);if(!building.active)building.toggle();
  document.querySelectorAll('.slot').forEach(el=>el.classList.toggle('selected',el===slot));
}));
document.getElementById('build-toggle').addEventListener('click',()=>building.toggle());
document.getElementById('gather-button').addEventListener('click',gather);
document.getElementById('attack-button').addEventListener('click',()=>player.attack(enemies));
function update(dt){
  if(gameOver)return;
  dayTime+=dt;world.update(dt);
  const day=Math.floor(dayTime/180)+1,phase=(dayTime%180)/180;
  const daylight=(Math.sin(phase*Math.PI*2-Math.PI/2)+1)/2;
  ui.day.textContent=day;ui.clock.textContent=daylight>.25?'DAG':'NATT';
  sun.intensity=.22+daylight*2.15;
  sun.position.set(Math.cos(phase*Math.PI*2)*42,22+daylight*42,Math.sin(phase*Math.PI*2)*42);
  scene.background.setHSL(.54,.62,.22+daylight*.32);
  scene.fog.color.copy(scene.background);
  hungerClock+=dt;
  if(hungerClock>15){hunger=Math.max(0,hunger-1);hungerClock=0;updateHud();}
  if(hunger<=0){
    damageClock+=dt;
    if(damageClock>1.5){player.damage(1);damageClock=0;if(player.health<=0)endGame();}
  }
  player.update(dt,keys,dayTime,enemies);
  player.position.x=Math.max(-70,Math.min(70,player.position.x));
  player.position.z=Math.max(-70,Math.min(70,player.position.z));
  for(const enemy of enemies)enemy.update(dt,player,dayTime,enemies);
  for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dead)enemies.splice(i,1);
  building.update();cameraController.update(dt,player.position);
  if(!questDone&&woodCount>=10&&stoneCount>=6&&buildCount>=3){questDone=true;say('Uppdrag slutfört! Du är öns byggmästare.');}
  ui.enemyCount.textContent=enemies.length;
}
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.04);last=now;
  update(dt);renderer.render(scene,camera);
}
requestAnimationFrame(loop);
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
updateHud();
