/** Toy-brick minifigure player with responsive movement and melee interaction. */
export class Player {
  constructor({THREE,scene,collision,say,onHealth,groundHeight=()=>0}) {
    this.THREE=THREE;this.collision=collision;this.say=say;this.onHealth=onHealth;
    this.groundHeight=groundHeight;this.group=new THREE.Group();scene.add(this.group);
    const mat=(color,roughness=.72)=>new THREE.MeshStandardMaterial({color,roughness});
    const skin=mat(0xffc928),blue=mat(0x1675c8),darkBlue=mat(0x16416c),black=mat(0x20232b),white=mat(0xffffff);
    const add=(geometry,material,parent=this.group,x=0,y=0,z=0)=>{
      const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
    };
    // Classic toy minifigure silhouette: block torso, cylindrical head and hands.
    add(new THREE.BoxGeometry(1.05,1.05,.58),blue,this.group,0,1.48,0);
    add(new THREE.BoxGeometry(.8,.16,.62),darkBlue,this.group,0,1.0,0);
    this.head=new THREE.Group();this.group.add(this.head);
    add(new THREE.CylinderGeometry(.43,.43,.72,20),skin,this.head,0,2.38,0);
    add(new THREE.CylinderGeometry(.16,.16,.1,16),skin,this.head,0,2.79,0); // top stud
    // Simple friendly face on the forward (-Z) side.
    for(const x of [-.15,.15])add(new THREE.SphereGeometry(.045,8,8),black,this.head,x,2.43,-.405);
    const smile=new THREE.Mesh(new THREE.TorusGeometry(.13,.018,6,16,Math.PI),black);
    smile.position.set(0,2.27,-.408);smile.rotation.z=Math.PI;this.head.add(smile);
    this.legs=[];
    for(const x of [-.27,.27]){
      const leg=new THREE.Group();leg.position.set(x,.96,0);this.group.add(leg);
      add(new THREE.BoxGeometry(.43,.88,.48),darkBlue,leg,0,-.44,0);
      add(new THREE.BoxGeometry(.45,.2,.58),black,leg,0,-.83,-.04);
      this.legs.push(leg);
    }
    this.arms=[];
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*.66,1.82,0);this.group.add(arm);
      add(new THREE.BoxGeometry(.32,.78,.38),blue,arm,0,-.35,0);
      add(new THREE.CylinderGeometry(.18,.18,.25,12),skin,arm,0,-.78,0);
      this.arms.push(arm);
    }
    // Visible tools attach to the right hand and change with the equipped item.
    this.toolModels={};
    const handleMat=mat(0x80552f),metalMat=mat(0x9ca8ad),bladeMat=mat(0xd7e0e2,.32);
    const makeTool=(name)=>{
      const tool=new THREE.Group();this.arms[1].add(tool);tool.position.set(.08,-.78,-.18);tool.rotation.x=-.25;
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,.82,8),handleMat);handle.position.y=-.12;handle.castShadow=true;tool.add(handle);
      if(name==='axe'){
        const head=new THREE.Mesh(new THREE.BoxGeometry(.48,.28,.13),metalMat);head.position.set(.18,.22,0);head.castShadow=true;tool.add(head);
        const edge=new THREE.Mesh(new THREE.BoxGeometry(.12,.34,.15),bladeMat);edge.position.set(.38,.22,0);tool.add(edge);
      }else if(name==='pickaxe'){
        const head=new THREE.Mesh(new THREE.BoxGeometry(.72,.12,.13),metalMat);head.position.y=.24;head.castShadow=true;tool.add(head);
        const tip=new THREE.Mesh(new THREE.ConeGeometry(.09,.34,6),bladeMat);tip.position.set(.34,.24,0);tip.rotation.z=-Math.PI/2;tool.add(tip);
      }else{
        const guard=new THREE.Mesh(new THREE.BoxGeometry(.34,.08,.12),handleMat);guard.position.y=.28;tool.add(guard);
        const blade=new THREE.Mesh(new THREE.BoxGeometry(.12,.78,.055),bladeMat);blade.position.y=.69;blade.castShadow=true;tool.add(blade);
        const point=new THREE.Mesh(new THREE.ConeGeometry(.085,.2,4),bladeMat);point.position.y=1.18;tool.add(point);
      }
      tool.visible=false;return tool;
    };
    this.toolModels.axe=makeTool('axe');this.toolModels.pickaxe=makeTool('pickaxe');this.toolModels.sword=makeTool('sword');
    this.radius=.48;this.health=100;this.yaw=0;this.velocityY=0;this.onGround=true;
    this.attackCooldown=0;this.speed=6.6;this.stamina=100;this.velocity=new THREE.Vector3();this.tool='hand';this.attackSwing=0;
    this.position=this.group.position;this.position.y=this.groundHeight(0,0);
  }
  update(dt,keys,dayTime,actors=[]){
    const forward=new this.THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));
    const right=new this.THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const input=new this.THREE.Vector3();
    if(keys.KeyW)input.add(forward);if(keys.KeyS)input.sub(forward);
    if(keys.KeyD)input.add(right);if(keys.KeyA)input.sub(right);
    if(input.lengthSq())input.normalize();
    const sprinting=(keys.ShiftLeft||keys.ShiftRight)&&input.lengthSq()>.01&&this.stamina>1;
    if(sprinting)this.stamina=Math.max(0,this.stamina-27*dt);else this.stamina=Math.min(100,this.stamina+19*dt);
    const moveSpeed=sprinting?this.speed*1.48:this.speed;
    const acceleration=input.lengthSq()?24:30;
    this.velocity.x+=(input.x*moveSpeed-this.velocity.x)*Math.min(1,acceleration*dt);
    this.velocity.z+=(input.z*moveSpeed-this.velocity.z)*Math.min(1,acceleration*dt);
    const next=this.collision.moveCircle(this.position,this.radius,this.velocity.x*dt,this.velocity.z*dt,actors,this.position.y,2.4);
    this.position.x=next.x;this.position.z=next.z;
    if(input.lengthSq()>.01){
      this.group.rotation.y=Math.atan2(-input.x,-input.z);
      const swing=Math.sin(dayTime*11)*.52;
      this.legs[0].rotation.x=swing;this.legs[1].rotation.x=-swing;
      this.arms[0].rotation.x=-swing*.65;this.arms[1].rotation.x=swing*.65;
    }else{
      this.legs.forEach(part=>part.rotation.x=0);
      this.arms.forEach(part=>part.rotation.x=0);
    }
    const floor=this.groundHeight(this.position.x,this.position.z);
    this.group.position.y+=Math.sin(dayTime*2.8)*.008;
    this.head.rotation.y=Math.sin(dayTime*1.2)*.035;
    if(this.attackSwing>0){this.attackSwing=Math.max(0,this.attackSwing-dt);this.arms[1].rotation.x=-Math.sin((this.attackSwing/.24)*Math.PI)*1.25;}
    if(keys.Space&&this.onGround){this.velocityY=8.5;this.onGround=false;}
    this.velocityY-=22*dt;this.position.y+=this.velocityY*dt;
    if(this.position.y<floor){this.position.y=floor;this.velocityY=0;this.onGround=true;}
    this.attackCooldown=Math.max(0,this.attackCooldown-dt);
  }
  setTool(tool='hand'){
    this.tool=tool;
    for(const [id,mesh] of Object.entries(this.toolModels))mesh.visible=id===tool;
  }
  damage(amount){this.health=Math.max(0,this.health-amount);this.onHealth?.(this.health);}
  attack(enemies){
    if(this.attackCooldown>0)return;this.attackCooldown=.55;this.attackSwing=.24;
    const facing=new this.THREE.Vector3(-Math.sin(this.group.rotation.y),0,-Math.cos(this.group.rotation.y));
    let hit=false;
    for(const enemy of enemies){
      const offset=enemy.position.clone().sub(this.position);offset.y=0;
      const distance=offset.length();
      if(distance<2.6&&distance>.001&&facing.dot(offset.normalize())>.15){enemy.takeDamage(({hand:12,axe:22,pickaxe:16,sword:55})[this.tool]||12);hit=true;}
    }
    this.say(hit?({hand:'Träff! 👊',axe:'Yxträff! 🪓',pickaxe:'Hackträff! ⛏️',sword:'Svärdsträff! ⚔️'}[this.tool]||'Träff!'):'Ingen varelse framför dig.');
  }
}
