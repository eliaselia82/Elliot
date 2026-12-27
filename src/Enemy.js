/** Extensible enemy actor: patrol -> chase -> attack. */
export class Enemy {
  constructor({ THREE, scene, collision, x, z, type = 'skogsande', onAttack }) {
    this.THREE = THREE; this.collision = collision; this.onAttack = onAttack;
    const presets = {
      skogsande: { color:0x7358ad, health:70, speed:2.2, damage:8, range:17 },
      stenvaektare: { color:0x65777b, health:120, speed:1.55, damage:13, range:14 },
      snabbvarelse: { color:0xb45b42, health:45, speed:3.1, damage:6, range:19 }
    };
    this.type = type; this.stats = presets[type] ?? presets.skogsande;
    this.health = this.stats.health; this.radius = type === 'stenvaektare' ? .7 : .48;
    this.group = new THREE.Group(); scene.add(this.group);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1,1.25,1), new THREE.MeshStandardMaterial({color:this.stats.color,roughness:.85}));
    body.position.y=.72; body.castShadow=true; this.group.add(body);
    const eyeMat = new THREE.MeshStandardMaterial({color:0xffe78a,emissive:0x553300});
    for (const xEye of [-.24,.24]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(.14,.14,.08),eyeMat);
      eye.position.set(xEye,.88,-.53); this.group.add(eye);
    }
    this.group.position.set(x,0,z); this.position=this.group.position;
    this.home=this.position.clone(); this.phase=Math.random()*Math.PI*2;
    this.state='patrol'; this.attackTimer=0; this.dead=false;
  }
  takeDamage(amount) {
    if (this.dead) return;
    this.health -= amount;
    this.group.children[0].material.color.setHex(0xf5c1a8);
    setTimeout(() => { if (!this.dead) this.group.children[0].material.color.setHex(this.stats.color); }, 100);
    if (this.health <= 0) { this.dead=true; this.group.parent.remove(this.group); }
  }
  update(dt, player, dayTime) {
    if (this.dead) return;
    const dx=player.position.x-this.position.x, dz=player.position.z-this.position.z;
    const distance=Math.hypot(dx,dz);
    const night=Math.sin(dayTime*.08)<-.15;
    this.state = distance < 1.55 ? 'attack' : (distance < this.stats.range && (night || distance < 9) ? 'chase' : 'patrol');
    let vx=0,vz=0;
    if (this.state==='chase') { vx=dx/Math.max(distance,.001); vz=dz/Math.max(distance,.001); }
    else if (this.state==='patrol') {
      const angle=dayTime*.45+this.phase;
      const targetX=this.home.x+Math.cos(angle)*3.2, targetZ=this.home.z+Math.sin(angle)*3.2;
      const px=targetX-this.position.x,pz=targetZ-this.position.z,len=Math.hypot(px,pz);
      if(len>.2){vx=px/len;vz=pz/len;}
    }
    if (this.state!=='attack' && (vx||vz)) {
      const next=this.collision.moveCircle(this.position,this.radius,vx*this.stats.speed*dt,vz*this.stats.speed*dt);
      // Keep enemies from walking through the player.
      const separation=Math.hypot(next.x-player.position.x,next.z-player.position.z);
      if(separation>this.radius+.48){this.position.x=next.x;this.position.z=next.z;}
      this.group.rotation.y=Math.atan2(-vx,-vz);
    }
    this.attackTimer=Math.max(0,this.attackTimer-dt);
    if(this.state==='attack' && this.attackTimer===0){this.attackTimer=1.15;this.onAttack?.(this.stats.damage);}
    this.position.y=.05+Math.sin(dayTime*3+this.phase)*.08;
  }
}
