/**
 * Grid-snapped toy-brick construction.
 * Piece definitions are data-driven; geometry and collision are created per placed piece.
 */
export class BuildingSystem {
  constructor({THREE,scene,collision,player,inventory,say,groundHeight=()=>0}) {
    this.THREE=THREE;this.scene=scene;this.collision=collision;this.player=player;
    this.inventory=inventory;this.say=say;this.groundHeight=groundHeight;
    this.grid=2;this.rotation=0;this.active=false;this.selected='wall';
    this.preview=null;this.placed=[];
    this.catalog={
      wall:{label:'Tegelvägg',cost:{wood:5},w:2,h:2.6,d:.32,y:1.3,solid:true,hp:180,unlock:'wall'},
      floor:{label:'Golvplatta',cost:{wood:4},w:2,h:.22,d:2,y:.02,solid:false,hp:140,unlock:'floor'},
      roof:{label:'Takplatta',cost:{wood:8,stone:2},w:2.2,h:.22,d:2.2,y:2.8,solid:false,hp:140,unlock:'roof'},
      stairs:{label:'Trappa',cost:{wood:8,stone:3},w:2,h:1.3,d:2,y:.05,solid:false,hp:160,unlock:'stairs'},
      barrier:{label:'Barriär',cost:{wood:5},w:2,h:1,d:.32,y:.5,solid:true,hp:110,unlock:'barrier'},
      door:{label:'Dörr',cost:{wood:7,stone:2},w:2,h:2.6,d:.32,y:1.3,solid:true,hp:150,unlock:'door'},
      window:{label:'Fönstervägg',cost:{wood:6,stone:4},w:2,h:2.6,d:.32,y:1.3,solid:true,hp:150,unlock:'window'},
      pillar:{label:'Pelare',cost:{wood:6,stone:5},w:.55,h:2.8,d:.55,y:1.4,solid:true,hp:200,unlock:'pillar'},
      tower:{label:'Vakttorn',cost:{wood:15,stone:12,metal:3},w:4,h:5.2,d:4,y:2.6,solid:true,hp:420,unlock:'tower'}
    };
    this.woodMat=new THREE.MeshStandardMaterial({color:0xb9783e,roughness:.8});
    this.lightMat=new THREE.MeshStandardMaterial({color:0xe6b66e,roughness:.8});
    this.darkMat=new THREE.MeshStandardMaterial({color:0x68452f,roughness:.9});
    this.stoneMat=new THREE.MeshStandardMaterial({color:0x858b8c,roughness:.96});
    this.metalMat=new THREE.MeshStandardMaterial({color:0x687b82,metalness:.72,roughness:.32});
    this.glassMat=new THREE.MeshStandardMaterial({color:0x77d8ee,metalness:.15,roughness:.2});
    this.ghostValid=new THREE.MeshBasicMaterial({color:0x5dffc0,transparent:true,opacity:.32,depthWrite:false});
    this.ghostInvalid=new THREE.MeshBasicMaterial({color:0xff5d5d,transparent:true,opacity:.34,depthWrite:false});
  }

  select(type) {
    if(!this.catalog[type])return;
    if(!this.inventory.unlocked.has(type)){this.say('Den byggdelen är låst. Lås upp den vid crafting-bänken.');return;}
    this.selected=type;this.refreshPreview();
  }

  toggle() {
    this.active=!this.active;
    if(this.active){this.refreshPreview();this.say('Byggläge: välj del · R roterar · klicka för att bygga.');}
    else{this.clearPreview();this.say('Byggläge avslutat.');}
  }

  clearPreview() {
    if(!this.preview)return;
    this.scene.remove(this.preview);
    this.preview.traverse?.(node=>{if(node.geometry)node.geometry.dispose();});
    this.preview=null;
  }

  refreshPreview() {
    this.clearPreview();
    if(!this.active)return;
    this.preview=this.createPiece(this.selected);
    this.preview.traverse(node=>{
      if(node.isMesh)node.material=this.ghostValid;
    });
    this.scene.add(this.preview);
  }

  getPlacement() {
    const dir=new this.THREE.Vector3(-Math.sin(this.player.yaw),0,-Math.cos(this.player.yaw));
    return {
      x:Math.round((this.player.position.x+dir.x*3)/this.grid)*this.grid,
      z:Math.round((this.player.position.z+dir.z*3)/this.grid)*this.grid
    };
  }

  dimensions() {
    const p=this.catalog[this.selected];
    const quarter=Math.round(this.rotation/(Math.PI/2))%2===1;
    return {w:quarter?p.d:p.w,d:quarter?p.w:p.d};
  }

  canPlace() {
    const p=this.catalog[this.selected],pos=this.getPlacement(),size=this.dimensions();
    if(!this.inventory.unlocked.has(p.unlock)||!this.inventory.has(p.cost))return false;
    if(Math.hypot(pos.x-this.player.position.x,pos.z-this.player.position.z)<1.65)return false;
    const baseY=this.groundHeight(pos.x,pos.z);
    const minY=baseY+p.y-p.h/2,maxY=baseY+p.y+p.h/2;
    if(this.collision.overlapsBox(pos.x,pos.z,size.w/2,size.d/2,this.rotation,null,minY,maxY))return false;
    return true;
  }

  update() {
    if(!this.active||!this.preview)return;
    const p=this.catalog[this.selected],pos=this.getPlacement();
    this.preview.position.set(pos.x,this.groundHeight(pos.x,pos.z)+p.y,pos.z);
    this.preview.rotation.y=this.rotation;
    const material=this.canPlace()?this.ghostValid:this.ghostInvalid;
    this.preview.traverse(node=>{if(node.isMesh)node.material=material;});
  }

  addBox(group,w,h,d,material,x,y,z) {
    const mesh=new this.THREE.Mesh(new this.THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }

  addStuds(group,w,d,y,material) {
    for(let x=-w/2+.25;x<w/2;x+=.5)for(let z=-d/2+.25;z<d/2;z+=.5){
      const stud=new this.THREE.Mesh(new this.THREE.CylinderGeometry(.105,.105,.09,10),material);
      stud.position.set(x,y+.045,z);stud.castShadow=true;group.add(stud);
    }
  }

  createPiece(type) {
    const p=this.catalog[type],g=new this.THREE.Group();
    if(type==='stairs'){
      for(let i=0;i<5;i++){
        const h=(i+1)*.25;
        this.addBox(g,p.w,h,p.d/5,this.woodMat,0,h/2,p.d/2-p.d/10-i*p.d/5);
      }
    } else if(type==='door'){
      this.addBox(g,.48,p.h,.32,this.woodMat,-.76,0,0);
      this.addBox(g,.48,p.h,.32,this.woodMat,.76,0,0);
      this.addBox(g,1.52,.35,.32,this.woodMat,0,p.h/2-.17,0);
      this.addBox(g,1.45,.12,.12,this.lightMat,0,-.8,-.19);
    } else if(type==='window'){
      this.addBox(g,p.w,p.h,p.d,this.woodMat,0,0,0);
      this.addBox(g,1.1,1.05,.08,this.glassMat,0,.12,-.2);
      this.addBox(g,1.25,.12,.12,this.lightMat,0,.12,-.25);
      this.addBox(g,.12,1.2,.12,this.lightMat,0,.12,-.25);
    } else if(type==='pillar'){
      this.addBox(g,.48,p.h-.2,.48,this.stoneMat,0,0,0);
      this.addBox(g,.7,.18,.7,this.lightMat,0,-p.h/2+.12,0);
      this.addBox(g,.7,.18,.7,this.lightMat,0,p.h/2-.12,0);
      this.addStuds(g,.7,.7,p.h/2-.2,this.lightMat);
    } else if(type==='tower'){
      // Four sturdy brick-built legs, cross braces and a raised lookout deck.
      for(const x of [-1.65,1.65])for(const z of [-1.65,1.65]){
        this.addBox(g,.42,p.h,.42,this.stoneMat,x,0,z);
        this.addBox(g,.58,.16,.58,this.metalMat,x,-p.h/2+.15,z);
      }
      for(const y of [-.6,.9]){
        this.addBox(g,3.55,.18,.2,this.metalMat,0,y,-1.65);
        this.addBox(g,3.55,.18,.2,this.metalMat,0,y,1.65);
        this.addBox(g,.2,.18,3.55,this.metalMat,-1.65,y,0);
        this.addBox(g,.2,.18,3.55,this.metalMat,1.65,y,0);
      }
      this.addBox(g,4,.22,4,this.woodMat,0,.7,0);
      this.addStuds(g,4,4,.82,this.lightMat);
      this.addBox(g,4,.2,.2,this.lightMat,0,1.8,-1.9);
      this.addBox(g,4,.2,.2,this.lightMat,0,1.8,1.9);
    } else if(type==='wall'||type==='barrier'){
      const courses=type==='wall'?5:2,courseH=p.h/courses;
      for(let row=0;row<courses;row++){
        this.addBox(g,p.w,courseH-.035,p.d,this.woodMat,0,-p.h/2+courseH*(row+.5),0);
        this.addBox(g,p.w+.015,.035,p.d+.015,this.lightMat,0,-p.h/2+courseH*(row+1),0);
      }
      this.addStuds(g,p.w,p.d,p.h/2-.08,this.lightMat);
    } else if(type==='floor'){
      this.addBox(g,p.w,p.h,p.d,this.woodMat,0,0,0);
      this.addStuds(g,p.w,p.d,p.h/2,this.lightMat);
    } else if(type==='roof'){
      this.addBox(g,p.w,p.h,p.d,this.woodMat,0,0,0);
      for(let x=-.8;x<=.8;x+=.4)this.addBox(g,.12,.12,p.d,this.lightMat,x,-.1,0);
    }
    return g;
  }

  registerColliders(type,mesh,pos,size) {
    const p=this.catalog[type],baseY=this.groundHeight(pos.x,pos.z);
    if(!p.solid)return [];
    if(type==='door'){
      // Side jambs and a high lintel leave a walkable opening.
      const colliders=[];
      for(const side of [-.76,.76]){
        const offset=new this.THREE.Vector3(side,0,0).applyAxisAngle(new this.THREE.Vector3(0,1,0),this.rotation);
        colliders.push(this.collision.addBox(pos.x+offset.x,pos.z+offset.z,.24,.2,{
          mesh,owner:mesh,rotation:this.rotation,minY:baseY,maxY:baseY+2.6
        }));
      }
      colliders.push(this.collision.addBox(pos.x,pos.z,.78,.2,{
        mesh,owner:mesh,rotation:this.rotation,minY:baseY+2.25,maxY:baseY+2.65
      }));
      return colliders;
    }
    return [this.collision.addBox(pos.x,pos.z,size.w/2,size.d/2,{
      mesh,owner:mesh,rotation:this.rotation,minY:baseY,maxY:baseY+p.h
    })];
  }

  place() {
    if(!this.active)return;
    if(!this.canPlace()){this.say('Byggdelen är låst, platsen blockerad eller du saknar material.');return;}
    const type=this.selected,p=this.catalog[type],pos=this.getPlacement(),size=this.dimensions();
    const mesh=this.createPiece(type);
    mesh.position.set(pos.x,this.groundHeight(pos.x,pos.z)+p.y,pos.z);
    mesh.rotation.y=this.rotation;this.scene.add(mesh);
    const colliders=this.registerColliders(type,mesh,pos,size);
    const item={type,mesh,colliders,health:p.hp,maxHealth:p.hp,cost:p.cost};
    this.placed.push(item);
    this.inventory.removeResources(p.cost);
    this.inventory.onChange?.();this.inventory.onBuild?.();
    this.say(p.label+' placerad!');
  }

  removePiece(item,refundFraction=0) {
    if(!item)return;
    this.scene.remove(item.mesh);
    item.colliders.forEach(box=>this.collision.remove(box));
    item.mesh.traverse(node=>{if(node.geometry)node.geometry.dispose();});
    const index=this.placed.indexOf(item);
    if(index!==-1)this.placed.splice(index,1);
    if(refundFraction){for(const [id,qty] of Object.entries(item.cost)){
      const amount=Math.floor(qty*refundFraction);if(amount>0)this.inventory.add(id,amount);
    }}
    this.inventory.onChange?.();this.inventory.onRemove?.();
  }

  damagePiece(item,amount) {
    if(!item||!this.placed.includes(item))return false;
    item.health=Math.max(0,item.health-amount);
    if(item.health===0){
      this.removePiece(item,.25);
      this.say('En byggdel har förstörts!');
      return true;
    }
    return false;
  }

  demolish() {
    let best=null,bestDistance=5.5;
    const facing=new this.THREE.Vector3(-Math.sin(this.player.yaw),0,-Math.cos(this.player.yaw));
    for(const item of this.placed){
      const offset=item.mesh.position.clone().sub(this.player.position);offset.y=0;
      const distance=offset.length();
      if(distance<bestDistance&&distance>.1&&facing.dot(offset.normalize())>.05){best=item;bestDistance=distance;}
    }
    if(!best){this.say('Ingen egen byggdel framför dig.');return;}
    this.removePiece(best,.5);
    this.say('Byggdelen revs. Resurser återvunna.');
  }

  rotate() {
    this.rotation=(this.rotation+Math.PI/2)%(Math.PI*2);
  }
}
