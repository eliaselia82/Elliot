/** Modular snap-grid toy-brick building system with preview, placement and demolition. */
export class BuildingSystem {
  constructor({THREE,scene,collision,player,inventory,say,groundHeight=()=>0}){
    this.THREE=THREE;this.scene=scene;this.collision=collision;this.player=player;
    this.inventory=inventory;this.say=say;this.groundHeight=groundHeight;this.grid=2;this.rotation=0;this.active=false;
    this.selected='wall';this.preview=null;this.placed=[];
    this.catalog={
      wall:{label:'Tegelvägg',cost:5,w:2,h:2.6,d:.32,y:1.3,solid:true},
      floor:{label:'Golvplatta',cost:4,w:2,h:.22,d:2,y:.02,solid:false},
      roof:{label:'Takplatta',cost:5,w:2.2,h:.22,d:2.2,y:2.8,solid:false},
      stairs:{label:'Trappa',cost:6,w:2,h:1.3,d:2,y:.05,solid:false},
      barrier:{label:'Barriär',cost:3,w:2,h:1,d:.32,y:.5,solid:true},
      door:{label:'Dörr',cost:6,w:2,h:2.6,d:.32,y:1.3,solid:true},
      window:{label:'Fönstervägg',cost:6,w:2,h:2.6,d:.32,y:1.3,solid:true}
    };
    this.woodMat=new THREE.MeshStandardMaterial({color:0xb9783e,roughness:.8});
    this.lightMat=new THREE.MeshStandardMaterial({color:0xe6b66e,roughness:.8});
    this.darkMat=new THREE.MeshStandardMaterial({color:0x68452f,roughness:.9});
    this.glassMat=new THREE.MeshStandardMaterial({color:0x77d8ee,metalness:.15,roughness:.2});
    this.ghostValid=new THREE.MeshBasicMaterial({color:0x5dffc0,transparent:true,opacity:.35,depthWrite:false});
    this.ghostInvalid=new THREE.MeshBasicMaterial({color:0xff5d5d,transparent:true,opacity:.35,depthWrite:false});
  }
  select(type){if(!this.catalog[type])return;this.selected=type;this.refreshPreview();}
  toggle(){
    this.active=!this.active;
    if(this.active){this.refreshPreview();this.say('Byggläge: 1–7 väljer del · R roterar · vänsterklick bygger.');}
    else{this.clearPreview();this.say('Byggläge avslutat.');}
  }
  clearPreview(){if(this.preview){this.scene.remove(this.preview);this.preview.geometry.dispose();this.preview=null;}}
  refreshPreview(){
    this.clearPreview();if(!this.active)return;
    const p=this.catalog[this.selected];
    this.preview=new this.THREE.Mesh(new this.THREE.BoxGeometry(p.w,p.h,p.d),this.ghostValid);
    this.scene.add(this.preview);
  }
  getPlacement(){
    const dir=new this.THREE.Vector3(-Math.sin(this.player.yaw),0,-Math.cos(this.player.yaw));
    return {x:Math.round((this.player.position.x+dir.x*3)/this.grid)*this.grid,
      z:Math.round((this.player.position.z+dir.z*3)/this.grid)*this.grid};
  }
  dimensions(){
    const p=this.catalog[this.selected],quarter=Math.round(this.rotation/(Math.PI/2))%2===1;
    return {w:quarter?p.d:p.w,d:quarter?p.w:p.d};
  }
  canPlace(){
    const p=this.catalog[this.selected],pos=this.getPlacement(),size=this.dimensions();
    if(this.inventory.wood<p.cost)return false;
    if(Math.hypot(pos.x-this.player.position.x,pos.z-this.player.position.z)<1.65)return false;
    return !this.collision.overlaps(pos.x,pos.z,Math.hypot(size.w,size.d)*.5);
  }
  update(){
    if(!this.active||!this.preview)return;
    const p=this.catalog[this.selected],pos=this.getPlacement();
    this.preview.position.set(pos.x,this.groundHeight(pos.x,pos.z)+p.y,pos.z);this.preview.rotation.y=this.rotation;
    this.preview.material=this.canPlace()?this.ghostValid:this.ghostInvalid;
  }
  addBox(group,w,h,d,material,x,y,z){
    const mesh=new this.THREE.Mesh(new this.THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  addStuds(group,w,d,y,material){
    for(let x=-w/2+.25;x<w/2;x+=.5)for(let z=-d/2+.25;z<d/2;z+=.5){
      const stud=new this.THREE.Mesh(new this.THREE.CylinderGeometry(.105,.105,.09,10),material);
      stud.position.set(x,y+.045,z);stud.castShadow=true;group.add(stud);
    }
  }
  createPiece(type){
    const p=this.catalog[type],g=new this.THREE.Group();
    if(type==='stairs'){
      for(let i=0;i<5;i++){
        const h=(i+1)*.25;
        this.addBox(g,p.w,h,p.d/5,this.woodMat,0,h/2,p.d/2-p.d/10-i*p.d/5);
      }
    }else if(type==='door'){
      this.addBox(g,.48,p.h,.32,this.woodMat,-.76,0,0);
      this.addBox(g,.48,p.h,.32,this.woodMat,.76,0,0);
      this.addBox(g,1.52,.35,.32,this.woodMat,0,p.h/2-.17,0);
      this.addBox(g,1.45,.12,.12,this.lightMat,0,-.8,-.19);
    }else if(type==='window'){
      this.addBox(g,p.w,p.h,p.d,this.woodMat,0,0,0);
      this.addBox(g,1.1,1.05,.08,this.glassMat,0,.12,-.2);
      this.addBox(g,1.25,.12,.12,this.lightMat,0,.12,-.25);
      this.addBox(g,.12,1.2,.12,this.lightMat,0,.12,-.25);
    }else if(type==='wall'||type==='barrier'){
      const courses=type==='wall'?5:2,courseH=p.h/courses;
      for(let row=0;row<courses;row++){
        this.addBox(g,p.w,courseH-.035,p.d,this.woodMat,0,-p.h/2+courseH*(row+.5),0);
        // Contrasting seams make the wall read as oversized toy bricks.
        this.addBox(g,p.w+.015,.035,p.d+.015,this.lightMat,0,-p.h/2+courseH*(row+1),0);
      }
      this.addStuds(g,p.w,p.d,p.h/2-.08,this.lightMat);
    }else if(type==='floor'){
      this.addBox(g,p.w,p.h,p.d,this.woodMat,0,0,0);
      this.addStuds(g,p.w,p.d,p.h/2,this.lightMat);
    }else if(type==='roof'){
      this.addBox(g,p.w,p.h,p.d,this.woodMat,0,0,0);
      for(let x=-.8;x<=.8;x+=.4)this.addBox(g,.12,.12,p.d,this.lightMat,x,-.1,0);
    }
    return g;
  }
  place(){
    if(!this.active)return;
    if(!this.canPlace()){this.say('Platsen är blockerad eller du saknar trä.');return;}
    const p=this.catalog[this.selected],pos=this.getPlacement(),size=this.dimensions();
    const mesh=this.createPiece(this.selected);
    mesh.position.set(pos.x,this.groundHeight(pos.x,pos.z)+p.y,pos.z);mesh.rotation.y=this.rotation;this.scene.add(mesh);
    let collider=null;
    if(p.solid&&this.selected==='door'){
      // Leave the doorway clear at ground level; only the two jambs block movement.
      const offset=this.rotation%(Math.PI*2);
      const sideA=new this.THREE.Vector3(-.76,0,0).applyAxisAngle(new this.THREE.Vector3(0,1,0),offset);
      const sideB=new this.THREE.Vector3(.76,0,0).applyAxisAngle(new this.THREE.Vector3(0,1,0),offset);
      collider=[
        this.collision.addBox(pos.x+sideA.x,pos.z+sideA.z,.25,.22,{mesh,owner:mesh}),
        this.collision.addBox(pos.x+sideB.x,pos.z+sideB.z,.25,.22,{mesh,owner:mesh})
      ];
    }else if(p.solid){
      collider=[this.collision.addBox(pos.x,pos.z,size.w/2+.12,size.d/2+.12,{mesh,owner:mesh})];
    }
    this.inventory.wood-=p.cost;this.placed.push({mesh,collider});
    this.inventory.onChange?.();this.inventory.onBuild?.();this.say(p.label+' placerad!');
  }
  demolish(){
    let best=null,bestDistance=5.5;
    const facing=new this.THREE.Vector3(-Math.sin(this.player.yaw),0,-Math.cos(this.player.yaw));
    for(const item of this.placed){
      const offset=item.mesh.position.clone().sub(this.player.position);offset.y=0;
      const distance=offset.length();
      if(distance<bestDistance&&distance>.1&&facing.dot(offset.normalize())>.05){best=item;bestDistance=distance;}
    }
    if(!best){this.say('Ingen egen byggdel framför dig.');return;}
    this.scene.remove(best.mesh);if(best.collider)best.collider.forEach(box=>this.collision.remove(box));
    this.placed.splice(this.placed.indexOf(best),1);
    this.inventory.wood+=1;this.inventory.onChange?.();this.inventory.onRemove?.();this.say('Byggdelen revs. +1 trä');
  }
  rotate(){this.rotation=(this.rotation+Math.PI/2)%(Math.PI*2);}
}
