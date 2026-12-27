/** Friendly-styled fantasy creatures with patrol/chase/approach behaviour. */
export class Enemy {
  constructor({THREE,scene,collision,x,z,type='skogsande',onAttack,groundHeight=()=>0}){
    this.THREE=THREE;this.collision=collision;this.onAttack=onAttack;this.groundHeight=groundHeight;
    const presets={
      skogsande:{color:0x8c65c9,health:70,speed:2.25,damage:7,range:18,scale:1},
      stenvaektare:{color:0x77868c,health:135,speed:1.55,damage:11,range:15,scale:1.25},
      snabbvarelse:{color:0xe47748,health:48,speed:3.15,damage:5,range:20,scale:.82}
    };
    this.type=type;this.stats=presets[type]??presets.skogsande;this.health=this.stats.health;
    this.radius=.48*this.stats.scale;this.group=new THREE.Group();scene.add(this.group);
    const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.82});
    const bodyMat=mat(this.stats.color),belly=mat(0xf0c77c),eyeMat=mat(0x20202a),glow=mat(0xffe98a);
    const add=(geometry,material,x,y,z)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;this.group.add(m);return m;};
    const s=this.stats.scale;
    this.body=add(new THREE.DodecahedronGeometry(.72*s,1),bodyMat,0,.85*s,0);
    add(new THREE.SphereGeometry(.37*s,12,10),belly,0,.68*s,-.52*s);
    for(const side of [-1,1]){
      add(new THREE.SphereGeometry(.12*s,10,8),glow,side*.25*s,1.08*s,-.56*s);
      add(new THREE.SphereGeometry(.055*s,8,8),eyeMat,side*.25*s,1.08*s,-.66*s);
      const arm=add(new THREE.BoxGeometry(.24*s,.62*s,.25*s),bodyMat,side*.68*s,.7*s,0);
      arm.rotation.z=side*.35;
    }
    if(type==='stenvaektare'){
      for(let i=0;i<3;i++)add(new THREE.ConeGeometry(.22*s,.55*s,5),mat(0x52636c),(i-1)*.38*s,1.42*s,.1*s);
    }else{
      add(new THREE.ConeGeometry(.18*s,.42*s,5),bodyMat,0,1.45*s,.05*s);
    }
    this.group.position.set(x,this.groundHeight(x,z),z);this.position=this.group.position;
    this.home=this.position.clone();this.phase=Math.random()*Math.PI*2;
    this.state='patrol';this.attackTimer=0;this.dead=false;
    const barMat=new THREE.MeshBasicMaterial({color:0x3cda81});
    const barBack=new THREE.MeshBasicMaterial({color:0x30343a});
    this.healthBar=new THREE.Group();
    const back=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.12),barBack);this.healthBar.add(back);
    this.healthFill=new THREE.Mesh(new THREE.PlaneGeometry(1,.08),barMat);this.healthFill.position.z=.01;this.healthBar.add(this.healthFill);
    this.healthBar.position.set(0,2.0*s,0);this.group.add(this.healthBar);
  }
  takeDamage(amount){
    if(this.dead)return;
    this.health=Math.max(0,this.health-amount);
    this.healthFill.scale.x=Math.max(.001,this.health/this.stats.health);
    this.healthFill.position.x=-(1-this.health/this.stats.health)*.5;
    this.body.material.emissive?.setHex(0x553322);
    if(this.health<=0){this.dead=true;this.group.parent.remove(this.group);}
  }
  update(dt,player,dayTime,actors=[]){
    if(this.dead)return;
    const dx=player.position.x-this.position.x,dz=player.position.z-this.position.z;
    const distance=Math.hypot(dx,dz),night=Math.sin(dayTime*.08)<-.15;
    this.state=distance<1.6?'attack':(distance<this.stats.range&&(night||distance<10)?'chase':'patrol');
    let vx=0,vz=0;
    if(this.state==='chase'){vx=dx/Math.max(distance,.001);vz=dz/Math.max(distance,.001);}
    else if(this.state==='patrol'){
      const a=dayTime*.38+this.phase,tx=this.home.x+Math.cos(a)*3.2,tz=this.home.z+Math.sin(a)*3.2;
      const px=tx-this.position.x,pz=tz-this.position.z,len=Math.hypot(px,pz);
      if(len>.2){vx=px/len;vz=pz/len;}
    }
    if(this.state!=='attack'&&(vx||vz)){
      const next=this.collision.moveCircle(this.position,this.radius,vx*this.stats.speed*dt,vz*this.stats.speed*dt,[player,...actors.filter(actor=>actor!==this)],this.position.y,1.8*this.stats.scale);
      const separation=Math.hypot(next.x-player.position.x,next.z-player.position.z);
      if(separation>this.radius+.48){this.position.x=next.x;this.position.z=next.z;}
      this.group.rotation.y=Math.atan2(-vx,-vz);
    }
    this.attackTimer=Math.max(0,this.attackTimer-dt);
    if(this.state==='attack'&&this.attackTimer===0){this.attackTimer=1.35;this.onAttack?.(this.stats.damage);}
    this.position.y=this.groundHeight(this.position.x,this.position.z)+Math.sin(dayTime*3+this.phase)*.07;
    this.body.rotation.z=Math.sin(dayTime*4+this.phase)*.035;
  }
}
