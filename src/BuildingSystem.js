/** Grid-snapped building with ghost preview, placement costs and demolition. */
export class BuildingSystem {
  constructor({THREE,scene,collision,player,inventory,say}) {
    this.THREE=THREE;this.scene=scene;this.collision=collision;this.player=player;
    this.inventory=inventory;this.say=say;this.grid=2;this.rotation=0;this.active=false;
    this.selected='wall';this.preview=null;this.placed=[];
    this.catalog={
      wall:{label:'Vägg',cost:4,w:2,h:2.6,d:.32,y:1.3,solid:true},
      floor:{label:'Golv',cost:3,w:2,h:.18,d:2,y:.02,solid:false},
      roof:{label:'Tak',cost:4,w:2.2,h:.2,d:2.2,y:2.75,solid:false},
      stairs:{label:'Trappa',cost:5,w:2,h:1.2,d:2,y:0,solid:true},
      barrier:{label:'Barriär',cost:2,w:2,h:1,d:.28,y:.5,solid:true}
    };
    this.material=new THREE.MeshStandardMaterial({color:0x9b6236,roughness:.85});
    this.ghostMaterial=new THREE.MeshBasicMaterial({color:0x8be4ff,transparent:true,opacity:.38,depthWrite:false});
  }
  select(type){if(!this.catalog[type])return;this.selected=type;this.refreshPreview();}
  toggle(){
    this.active=!this.active;
    if(this.active){this.refreshPreview();this.say('Byggläge: 1–5 väljer del, R roterar, klick bygger.');}
    else{this.clearPreview();this.say('Byggläge avslutat.');}
  }
  refreshPreview(){
    this.clearPreview();if(!this.active)return;
    const p=this.catalog[this.selected];
    this.preview=new this.THREE.Mesh(new this.THREE.BoxGeometry(p.w,p.h,p.d),this.ghostMaterial);
    this.scene.add(this.preview);
  }
  clearPreview(){if(this.preview){this.scene.remove(this.preview);this.preview.geometry.dispose();this.preview=null;}}
  getPlacement(){
    const dir=new this.THREE.Vector3(-Math.sin(this.player.yaw),0,-Math.cos(this.player.yaw));
    const x=Math.round((this.player.position.x+dir.x*3)/this.grid)*this.grid;
    const z=Math.round((this.player.position.z+dir.z*3)/this.grid)*this.grid;
    return {x,z};
  }
  update(){
    if(!this.active||!this.preview)return;
    const p=this.catalog[this.selected],pos=this.getPlacement();
    this.preview.position.set(pos.x,p.y,pos.z);this.preview.rotation.y=this.rotation;
    const cost=this.selected==='wall'||this.selected==='roof'?4:p.cost;
    const enough=this.inventory.wood>=cost;
    this.preview.material=this.ghostMaterial;
    this.preview.material.color.setHex(enough?0x8be4ff:0xff7777);
  }
  place(){
    if(!this.active)return;
    const p=this.catalog[this.selected],pos=this.getPlacement();
    if(this.inventory.wood<p.cost){this.say(`Du behöver ${p.cost} trä för ${p.label.toLowerCase()}.`);return;}
    const w=this.rotation%Math.PI===0?p.w:p.d,d=this.rotation%Math.PI===0?p.d:p.w;
    if(Math.hypot(pos.x-this.player.position.x,pos.z-this.player.position.z)<1.7){this.say('Placera lite längre bort.');return;}
    if(this.collision.overlaps(pos.x,pos.z,Math.max(w,d)*.48)){this.say('Platsen är blockerad.');return;}
    let mesh;
    if(this.selected==='stairs'){
      // Four overlapping risers create a simple stepped profile.
      mesh=new this.THREE.Group();
      const stepDepth=p.d/4,stepHeight=p.h/4;
      for(let i=0;i<4;i++){
        const height=stepHeight*(i+1);
        const step=new this.THREE.Mesh(new this.THREE.BoxGeometry(p.w,height,stepDepth),this.material);
        step.position.set(0,height/2,p.d/2-stepDepth/2-i*stepDepth);
        step.castShadow=true;step.receiveShadow=true;mesh.add(step);
      }
    }else{
      mesh=new this.THREE.Mesh(new this.THREE.BoxGeometry(p.w,p.h,p.d),this.material);
      mesh.castShadow=true;mesh.receiveShadow=true;
    }
    mesh.position.set(pos.x,p.y,pos.z);mesh.rotation.y=this.rotation;this.scene.add(mesh);
    let collider=null;
    if(p.solid)collider=this.collision.addBox(pos.x,pos.z,w/2+.12,d/2+.12,{mesh,owner:mesh});
    this.inventory.wood-=p.cost;this.placed.push({mesh,collider});
    this.inventory.onChange?.();this.inventory.onBuild?.();this.say(`${p.label} byggd!`);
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
    this.scene.remove(best.mesh);if(best.collider)this.collision.remove(best.collider);
    this.placed.splice(this.placed.indexOf(best),1);this.inventory.wood+=1;this.inventory.onChange?.();this.say('Byggdelen revs. +1 trä');
  }
  rotate(){this.rotation=(this.rotation+Math.PI/2)%(Math.PI*2);}
}
