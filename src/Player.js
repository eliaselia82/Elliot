/** Player movement and simple close-range combat input. */
export class Player {
  constructor({ THREE, scene, collision, say, onHealth }) {
    this.THREE = THREE;
    this.collision = collision;
    this.say = say;
    this.onHealth = onHealth;
    this.group = new THREE.Group();
    scene.add(this.group);
    const block = (w,h,d,material,x,y,z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
      mesh.position.set(x,y,z); mesh.castShadow = true; this.group.add(mesh); return mesh;
    };
    const material = color => new THREE.MeshStandardMaterial({ color, roughness: .8 });
    block(.85,1.05,.48,material(0x287bd1),0,1.35,0);
    block(.72,.72,.72,material(0xffcf91),0,2.25,0);
    block(.76,.2,.76,material(0x493222),0,2.72,0);
    this.legs = [block(.32,.85,.38,material(0x35405b),-.23,.43,0), block(.32,.85,.38,material(0x35405b),.23,.43,0)];
    this.arms = [block(.25,.85,.28,material(0xffcf91),-.58,1.35,0), block(.25,.85,.28,material(0xffcf91),.58,1.35,0)];
    this.radius = .48;
    this.health = 100;
    this.yaw = 0;
    this.velocityY = 0;
    this.onGround = true;
    this.attackCooldown = 0;
    this.position = this.group.position;
  }
  update(dt, keys, dayTime) {
    const forward = new this.THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));
    const right = new this.THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const move = new this.THREE.Vector3();
    if (keys.KeyW) move.add(forward);
    if (keys.KeyS) move.sub(forward);
    if (keys.KeyD) move.add(right);
    if (keys.KeyA) move.sub(right);
    if (move.lengthSq()) {
      move.normalize();
      const next = this.collision.moveCircle(this.position, this.radius, move.x * 7 * dt, move.z * 7 * dt);
      this.position.x = next.x; this.position.z = next.z;
      this.group.rotation.y = Math.atan2(-move.x,-move.z);
      this.legs[0].rotation.x = Math.sin(dayTime * 13) * .45;
      this.legs[1].rotation.x = -this.legs[0].rotation.x;
      this.arms[0].rotation.x = -this.legs[0].rotation.x * .6;
      this.arms[1].rotation.x = -this.legs[1].rotation.x * .6;
    } else {
      [...this.legs,...this.arms].forEach(part => part.rotation.x = 0);
    }
    if (keys.Space && this.onGround) { this.velocityY = 8; this.onGround = false; }
    this.velocityY -= 20 * dt;
    this.position.y += this.velocityY * dt;
    if (this.position.y < 0) { this.position.y = 0; this.velocityY = 0; this.onGround = true; }
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
  }
  damage(amount) {
    this.health = Math.max(0, this.health - amount);
    this.onHealth?.(this.health);
  }
  attack(enemies) {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = .48;
    const facing = new this.THREE.Vector3(-Math.sin(this.group.rotation.y),0,-Math.cos(this.group.rotation.y));
    let hit = false;
    for (const enemy of enemies) {
      const offset = enemy.position.clone().sub(this.position); offset.y = 0;
      const distance = offset.length();
      if (distance < 2.45 && distance > .001 && facing.dot(offset.normalize()) > .25) {
        enemy.takeDamage(35); hit = true;
      }
    }
    this.say(hit ? 'Träff! 👊' : 'Sving! Ingen fiende framför dig.');
  }
}
