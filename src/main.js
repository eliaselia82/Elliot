import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {CollisionWorld} from './Collision.js';
import {World} from './World.js';
import {Player} from './Player.js';
import {Enemy} from './Enemy.js';
import {BuildingSystem} from './BuildingSystem.js';
import {CameraController} from './CameraController.js';
import {Inventory} from './Inventory.js';
import {ExpansionWorld} from './Expansion.js';
import {JaegerResourceSystem} from './Resource.js';
import {JaegerAssembly} from './JaegerAssembly.js';
import {JAEGER_PARTS} from './JaegerParts.js';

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
const expansion=new ExpansionWorld({THREE,scene,groundHeight:(x,z)=>world.heightAt(x,z)});
const keys={};
const ui={
  wood:document.getElementById('wood'),stone:document.getElementById('stone'),metal:document.getElementById('metal'),
  builds:document.getElementById('builds'),jaegerParts:document.getElementById('jaeger-parts'),health:document.getElementById('health'),
  hunger:document.getElementById('hunger'),stamina:document.getElementById('stamina'),staminaFill:document.getElementById('stamina-fill'),day:document.getElementById('day'),
  message:document.getElementById('message'),quest:document.getElementById('quest'),
  healthFill:document.getElementById('health-fill'),hungerFill:document.getElementById('hunger-fill'),
  clock:document.getElementById('clock'),enemyCount:document.getElementById('enemy-count')
};
let buildCount=0,health=100,hunger=100;
let dayTime=0,hungerClock=0,damageClock=0,gameOver=false,locked=false;
let questDone=false;
function updateHud(){
  ui.wood.textContent=inventory.count('wood');ui.stone.textContent=inventory.count('stone');ui.metal.textContent=inventory.count('metal');
  if(ui.jaegerParts)ui.jaegerParts.textContent=JAEGER_PARTS.reduce((n,part)=>n+Math.min(1,inventory.count(part.id)),0)+'/6';
  ui.builds.textContent=buildCount;ui.health.textContent=Math.ceil(health);
  ui.hunger.textContent=Math.ceil(hunger);ui.stamina.textContent=Math.ceil(player.stamina);ui.staminaFill.style.width=player.stamina+'%';
  ui.healthFill.style.width=health+'%';ui.hungerFill.style.width=hunger+'%';
  ui.enemyCount.textContent=enemies.filter(e=>!e.dead).length;
  ui.quest.textContent=questDone?'Uppdrag klart! Utforska ön och bygg vidare.':`Uppdrag: samla 10 trä, 6 sten och bygg 3 delar (${Math.min(inventory.count('wood'),10)}/10 trä · ${Math.min(inventory.count('stone'),6)}/6 sten · ${Math.min(buildCount,3)}/3 bygg)`;
}
function say(message){
  ui.message.textContent=message;ui.message.classList.add('show');
  clearTimeout(say.timer);say.timer=setTimeout(()=>ui.message.classList.remove('show'),2100);
}
const player=new Player({THREE,scene,collision,say,onHealth:value=>{health=value;updateHud();},groundHeight:(x,z)=>world.heightAt(x,z)});
const inventory=new Inventory();
const jaegerResources=new JaegerResourceSystem({THREE,scene,groundHeight:(x,z)=>world.heightAt(x,z),say});
const jaegerAssembly=new JaegerAssembly({THREE,scene,collision,inventory,player,groundHeight:(x,z)=>world.heightAt(x,z),say});
player.setTool(inventory.equipped||'hand');
inventory.onChange=()=>{inventory.save();updateHud();renderInventory();};
inventory.onBuild=()=>{buildCount++;updateHud();};
inventory.onRemove=()=>{buildCount=Math.max(0,buildCount-1);updateHud();};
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

const recipes=[
 {id:'workbench',name:'Crafting-bänk',icon:'🛠️',cost:{wood:8,stone:4},bench:false,once:true},
 {id:'axe',name:'Yxa',icon:'🪓',cost:{wood:5,stone:3},bench:true,tool:true},
 {id:'pickaxe',name:'Hacka',icon:'⛏️',cost:{wood:4,stone:5},bench:true,tool:true},
 {id:'sword',name:'Svärd',icon:'⚔️',cost:{wood:6,stone:4},bench:true,tool:true},
 {id:'barrier',name:'Lås upp barriär',icon:'🚧',cost:{wood:5},bench:true,unlock:true},
 {id:'roof',name:'Lås upp tak',icon:'🏠',cost:{wood:8,stone:2},bench:true,unlock:true},
 {id:'stairs',name:'Lås upp trappa',icon:'🪜',cost:{wood:8,stone:3},bench:true,unlock:true},
 {id:'door',name:'Lås upp dörr',icon:'🚪',cost:{wood:7,stone:2},bench:true,unlock:true},
 {id:'window',name:'Lås upp fönster',icon:'🪟',cost:{wood:6,stone:4},bench:true,unlock:true},
 {id:'pillar',name:'Lås upp pelare',icon:'🪵',cost:{wood:6,stone:5},bench:true,unlock:true},
 {id:'tower',name:'Lås upp vakttorn',icon:'🏰',cost:{wood:15,stone:12,metal:3},bench:true,unlock:true}
];
const inventoryPanel=document.getElementById('inventory-panel');
let workbenchPosition=null;
function nearWorkbench(){return !!workbenchPosition&&Math.hypot(player.position.x-workbenchPosition.x,player.position.z-workbenchPosition.z)<5.5;}
const slotGrid=document.getElementById('backpack-slots');
const recipeList=document.getElementById('recipe-list');
function costText(cost){
 return Object.entries(cost).map(([id,n])=>n+' '+({wood:'trä',stone:'sten',metal:'metall'}[id])).join(' · ');
}
function renderInventory(){
 if(!slotGrid)return;
 slotGrid.innerHTML=inventory.slots.map((slot,i)=>{
  const icons={wood:'🪵',stone:'🪨',metal:'⛓️',workbench:'🛠️',axe:'🪓',pickaxe:'⛏️',sword:'⚔️',jaeger_left_arm:'🦾',jaeger_right_arm:'🦾',jaeger_left_leg:'🦿',jaeger_right_leg:'🦿',jaeger_torso:'🛡️',jaeger_head:'🤖'};
  return '<div class="backpack-slot"><small>'+(i+1)+'</small>'+(slot?(icons[slot.id]||'📦')+'<b>'+slot.count+'</b>':'<span>—</span>')+'<em>'+(slot?slot.id:'')+'</em></div>';
 }).join('');
 recipeList.innerHTML=recipes.map(r=>{
  const owned=r.once&&(r.id==='workbench'?inventory.workbench:inventory.unlocked.has(r.id));
  const ownedTool=r.tool&&inventory.count(r.id)>0;
  const needsBench=r.bench&&(!inventory.workbench||!nearWorkbench());
  const can=inventory.has(r.cost)&&!owned&&!ownedTool&&!needsBench;
  return '<button class="recipe '+(can?'':'disabled')+'" data-recipe="'+r.id+'" '+(can?'':'disabled')+'><span>'+r.icon+' '+r.name+'</span><small>'+(owned?'REDAN KLAR':needsBench?(inventory.workbench?'GÅ TILL CRAFTING-BÄNKEN':'KRÄVER CRAFTING-BÄNK'):costText(r.cost))+'</small></button>';
 }).join('');
 document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('equipped',player.tool===b.dataset.tool));
}
function placeWorkbench(){
 const g=new THREE.Group(),woodMat=new THREE.MeshStandardMaterial({color:0x8b603e,roughness:.9}),metalMat=new THREE.MeshStandardMaterial({color:0x59666a,metalness:.65,roughness:.4});
 const top=new THREE.Mesh(new THREE.BoxGeometry(2.1,.22,1.15),woodMat);top.position.y=1.05;top.castShadow=true;g.add(top);
 for(const x of [-.82,.82])for(const z of [-.36,.36]){
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.16,1,.16),woodMat);leg.position.set(x,.5,z);leg.castShadow=true;g.add(leg);
 }
 const vice=new THREE.Mesh(new THREE.BoxGeometry(.32,.22,.28),metalMat);vice.position.set(.62,1.27,-.28);g.add(vice);
 g.position.set(player.position.x+2,world.heightAt(player.position.x+2,player.position.z+1),player.position.z+1);
 scene.add(g);workbenchPosition=g.position.clone();
 collision.addBox(g.position.x,g.position.z,.95,.58,{mesh:g,minY:g.position.y,maxY:g.position.y+1.4});
}
if(inventory.workbench)placeWorkbench();
function craft(id){
 const r=recipes.find(x=>x.id===id);if(!r)return;
 if(r.bench&&!inventory.workbench){say('Du behöver bygga en crafting-bänk först.');return;}
 if(r.bench&&!nearWorkbench()){say('Gå närmare crafting-bänken för att tillverka detta.');return;}
 if(r.once&&(r.id==='workbench'?inventory.workbench:inventory.unlocked.has(id))){say('Det receptet är redan upplåst.');return;}
 if(r.tool&&inventory.count(id)>0){say('Du har redan tillverkat det verktyget.');return;}
 if(!inventory.has(r.cost)){say('Du saknar material till receptet.');return;}
 inventory.removeResources(r.cost);
 if(r.id==='workbench'){
  if(!inventory.add('workbench',1)){Object.entries(r.cost).forEach(([item,n])=>inventory.add(item,n));say('Ryggsäcken är full!');return;}
  inventory.workbench=true;placeWorkbench();say('Crafting-bänken är byggd!');
 }
 else if(r.tool){
  if(!inventory.add(id,1)){Object.entries(r.cost).forEach(([item,n])=>inventory.add(item,n));say('Ryggsäcken är full!');return;}
  player.setTool(id);inventory.equipped=id;say(r.name+' tillverkad och utrustad!');
 }
 else if(r.unlock){inventory.unlock(id);say(r.name.replace('Lås upp ','')+' upplåst!');}
 inventory.save();updateHud();renderInventory();
}
function toggleInventory(force){
 const open=force===undefined?inventoryPanel.classList.contains('hidden'):force;
 inventoryPanel.classList.toggle('hidden',!open);
 if(open){document.exitPointerLock?.();menu.classList.add('hidden');renderInventory();}
 else if(start.classList.contains('hidden'))renderer.domElement.requestPointerLock?.();
}
document.getElementById('inventory-toggle').addEventListener('click',()=>toggleInventory());
document.getElementById('close-inventory').addEventListener('click',()=>toggleInventory(false));
document.getElementById('save-game').addEventListener('click',()=>{inventory.save();say('Ryggsäcken har sparats!');});
recipeList.addEventListener('click',event=>{const b=event.target.closest('[data-recipe]');if(b)craft(b.dataset.recipe);});
document.querySelectorAll('[data-tool]').forEach(button=>button.addEventListener('click',()=>{
 const tool=button.dataset.tool;
 if(tool!=='hand'&&inventory.count(tool)===0){say('Du måste tillverka verktyget först.');return;}
 player.setTool(tool);inventory.equipped=tool;inventory.save();renderInventory();say('Utrustat: '+button.textContent.trim());
}));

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
  if(!locked&&start.classList.contains('hidden')&&!gameOver&&inventoryPanel.classList.contains('hidden'))menu.classList.remove('hidden');
  else menu.classList.add('hidden');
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
  if(jaegerResources.collectNearest(player,inventory)){updateHud();renderInventory();return;}
  if(jaegerAssembly.interact()){updateHud();renderInventory();return;}
  let best=null,bestDistance=3.5;
  for(const item of world.resources){
    const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);
    if(d<bestDistance){best=item;bestDistance=d;}
  }
  if(best){
    const bonus=(best.type==='wood'&&player.tool==='axe')||(best.type!=='wood'&&player.tool==='pickaxe')?2:1;
    const amount=best.amount*bonus;
    if(!inventory.add(best.type,amount)){say('Ryggsäcken är full! Öppna den med I.');return;}
    best.meshes.forEach(mesh=>scene.remove(mesh));collision.remove(best.collider);
    world.resources.splice(world.resources.indexOf(best),1);
    say('+'+amount+' '+(best.type==='wood'?'trä 🪵':best.type==='stone'?'sten 🪨':'metall ⛓️'));
    updateHud();renderInventory();return;
  }
  let food=null,distance=3;
  for(const item of world.food){
    const d=Math.hypot(player.position.x-item.x,player.position.z-item.z);
    if(d<distance){food=item;distance=d;}
  }
  if(food){
    hunger=Math.min(100,hunger+30);scene.remove(food.mesh);
    world.food.splice(world.food.indexOf(food),1);say('Bär hittade! +mat');updateHud();
  }else say('Kom närmare en resurs eller en bärbuske.');
}
const buildKeys={Digit1:'wall',Digit2:'floor',Digit3:'roof',Digit4:'stairs',Digit5:'barrier',Digit6:'door',Digit7:'window',Digit8:'pillar',Digit9:'tower'};
document.addEventListener('keydown',event=>{
  keys[event.code]=true;
  if(['Space','ArrowUp','ArrowDown'].includes(event.code))event.preventDefault();
  if(event.repeat)return;
  if(event.code==='KeyE')gather();
  if(event.code==='KeyI'||event.code==='KeyC')toggleInventory();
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
  const part=slot.dataset.part;if(!inventory.unlocked.has(part)){say('Den byggdelen är låst. Lås upp den vid crafting-bänken.');return;}
  building.select(part);if(!building.active)building.toggle();
  document.querySelectorAll('.slot').forEach(el=>el.classList.toggle('selected',el===slot));
}));
document.getElementById('build-toggle').addEventListener('click',()=>building.toggle());
document.getElementById('gather-button').addEventListener('click',gather);
document.getElementById('attack-button').addEventListener('click',()=>player.attack(enemies));
function update(dt){
  if(gameOver)return;
  dayTime+=dt;world.update(dt);expansion.update(dt);jaegerResources.update(dt,dayTime);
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
  player.update(dt,keys,dayTime,enemies);ui.stamina.textContent=Math.ceil(player.stamina);ui.staminaFill.style.width=player.stamina+'%';
  player.position.x=Math.max(-70,Math.min(70,player.position.x));
  player.position.z=Math.max(-70,Math.min(70,player.position.z));
  for(const enemy of enemies)enemy.update(dt,player,dayTime,enemies);
  for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dead)enemies.splice(i,1);
  building.update();cameraController.update(dt,player.position);
  if(!questDone&&inventory.count('wood')>=10&&inventory.count('stone')>=6&&buildCount>=3){questDone=true;say('Uppdrag slutfört! Du är öns byggmästare.');}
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
window.__gameModuleReady=true;
