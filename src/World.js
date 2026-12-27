import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/**
 * Procedural toy-brick island. All geometry/materials are original primitives,
 * deliberately LEGO-inspired without using LEGO Fortnite assets.
 */
export class World {
  constructor({scene,collision,say}) {
    this.scene=scene;this.collision=collision;this.say=say;
    this.resources=[];this.food=[];
    this.materials={
      grass:new THREE.MeshStandardMaterial({color:0x68b94f,roughness:1}),
      earth:new THREE.MeshStandardMaterial({color:0x967047,roughness:1}),
      sand:new THREE.MeshStandardMaterial({color:0xe5cf83,roughness:1}),
      trunk:new THREE.MeshStandardMaterial({color:0x8c542d,roughness:1}),
      leafA:new THREE.MeshStandardMaterial({color:0x2d9149,roughness:1}),
      leafB:new THREE.MeshStandardMaterial({color:0x50ad4b,roughness:1}),
      stone:new THREE.MeshStandardMaterial({color:0x8b969c,roughness:1}),
      snow:new THREE.MeshStandardMaterial({color:0xf4f8f2,roughness:1}),
      water:new THREE.MeshStandardMaterial({color:0x279bc0,roughness:.3,transparent:true,opacity:.82})
    };
    this.buildTerrain();this.buildWater();this.buildForest();this.buildLandmarks();this.buildClouds();
  }
  heightAt(x,z){return Math.sin(x*.075)*.7+Math.cos(z*.065)*.55+Math.sin((x+z)*.035)*.6;}
  buildTerrain(){
    const geo=new THREE.PlaneGeometry(150,150,100,100);geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      pos.setY(i,this.heightAt(x,z));
    }
    geo.computeVertexNormals();
    const ground=new THREE.Mesh(geo,this.materials.grass);
    ground.receiveShadow=true;ground.name='island-ground';this.scene.add(ground);
    // Warm sandy shoreline and a low rocky island rim.
    const shore=new THREE.Mesh(new THREE.CylinderGeometry(78,83,3,64,1,true),this.materials.sand);
    shore.position.y=-1.9;shore.receiveShadow=true;this.scene.add(shore);
    for(let i=0;i<28;i++){
      const a=i/28*Math.PI*2,r=74+Math.random()*4,h=3+Math.random()*4;
      const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,0),this.materials.stone);
      rock.position.set(Math.cos(a)*r,-1.7,Math.sin(a)*r);rock.scale.set(2,h,2);this.scene.add(rock);
    }
  }
  buildWater(){
    const water=new THREE.Mesh(new THREE.CircleGeometry(260,80),this.materials.water);
    water.rotation.x=-Math.PI/2;water.position.y=-3.6;water.receiveShadow=true;this.scene.add(water);
  }
  addTree(x,z,scale=1){
    const y=this.heightAt(x,z);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28*scale,.38*scale,2.7*scale,7),this.materials.trunk);
    trunk.position.set(x,y+1.35*scale,z);trunk.castShadow=true;this.scene.add(trunk);
    const crown=new THREE.Group();
    for(let i=0;i<3;i++){
      const tier=new THREE.Mesh(new THREE.ConeGeometry((1.7-i*.28)*scale,1.8*scale,7),i%2?this.materials.leafB:this.materials.leafA);
      tier.position.y=(2.3+i*.72)*scale;tier.castShadow=true;crown.add(tier);
    }
    crown.position.set(x,y,z);this.scene.add(crown);
    // The trunk is the solid part; foliage stays decorative.
    const collider=this.collision.addBox(x,z,.58*scale,.58*scale,{mesh:trunk});
    this.resources.push({x,z,type:'wood',amount:3,meshes:[trunk,crown],collider});
  }
  addRock(x,z){
    const y=this.heightAt(x,z);
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,1),this.materials.stone);
    rock.position.set(x,y+.55,z);rock.scale.set(1.35,.9,1.1);rock.castShadow=true;rock.receiveShadow=true;this.scene.add(rock);
    const studs=new THREE.Group();
    for(let i=0;i<3;i++){
      const stud=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.12,10),this.materials.stone);
      stud.position.set((i-1)*.38,1.25,0);studs.add(stud);
    }
    studs.position.copy(rock.position);this.scene.add(studs);
    const collider=this.collision.addBox(x,z,1.05,.95,{mesh:rock});
    this.resources.push({x,z,type:'stone',amount:2,meshes:[rock,studs],collider});
  }
  buildForest(){
    for(let i=0;i<82;i++){
      const x=(Math.random()-.5)*122,z=(Math.random()-.5)*122;
      if(Math.hypot(x,z)<10||Math.hypot(x,z)>68)continue;
      this.addTree(x,z,.8+Math.random()*.55);
    }
    for(let i=0;i<34;i++){
      const x=(Math.random()-.5)*112,z=(Math.random()-.5)*112;
      if(Math.hypot(x,z)<11||Math.hypot(x,z)>66)continue;
      this.addRock(x,z);
    }
    const berryMat=new THREE.MeshStandardMaterial({color:0xd64b6a,roughness:.6});
    for(let i=0;i<26;i++){
      const x=(Math.random()-.5)*110,z=(Math.random()-.5)*110;
      if(Math.hypot(x,z)<12)continue;
      const bush=new THREE.Group();
      for(let j=0;j<4;j++){
        const leaf=new THREE.Mesh(new THREE.SphereGeometry(.42,8,7),this.materials.leafB);
        leaf.position.set(Math.cos(j*Math.PI/2)*.32,.35,Math.sin(j*Math.PI/2)*.32);bush.add(leaf);
      }
      const berry=new THREE.Mesh(new THREE.SphereGeometry(.13,8,8),berryMat);
      berry.position.set(.1,.72,.12);bush.add(berry);
      bush.position.set(x,this.heightAt(x,z),z);this.scene.add(bush);
      this.food.push({x,z,mesh:bush});
    }
  }
  buildLandmarks(){
    // A small original brick-built camp at the island's center.
    const wood=new THREE.MeshStandardMaterial({color:0x9b6036,roughness:.85});
    const stone=new THREE.MeshStandardMaterial({color:0x75838b,roughness:.9});
    const baseY=this.heightAt(0,0);
    const floor=new THREE.Mesh(new THREE.BoxGeometry(8,.35,8),wood);
    floor.position.set(0,baseY+.2,0);floor.receiveShadow=true;this.scene.add(floor);
    for(const [x,z] of [[-3.8,-3.8],[3.8,-3.8],[-3.8,3.8],[3.8,3.8]]){
      const post=new THREE.Mesh(new THREE.BoxGeometry(.55,3,.55),wood);
      post.position.set(x,baseY+1.85,z);post.castShadow=true;this.scene.add(post);
      this.collision.addBox(x,z,.35,.35,{mesh:post});
    }
    const roof=new THREE.Mesh(new THREE.BoxGeometry(8.8,.5,8.8),stone);
    roof.position.set(0,baseY+3.5,0);roof.castShadow=true;this.scene.add(roof);
    // Distinct distant peaks frame the horizon.
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2,r=66,h=15+Math.random()*15;
      const mountain=new THREE.Mesh(new THREE.ConeGeometry(8+Math.random()*5,h,7),stone);
      mountain.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);mountain.castShadow=true;this.scene.add(mountain);
      const cap=new THREE.Mesh(new THREE.ConeGeometry(3.2,h*.22,7),this.materials.snow);
      cap.position.set(mountain.position.x,h*.88,mountain.position.z);this.scene.add(cap);
      this.collision.addBox(mountain.position.x,mountain.position.z,6,6,{mesh:mountain});
    }
  }
  buildClouds(){
    const cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
    for(let i=0;i<16;i++){
      const cloud=new THREE.Group();
      for(let j=0;j<5;j++){
        const puff=new THREE.Mesh(new THREE.SphereGeometry(1.5+Math.random(),10,8),cloudMat);
        puff.position.set((j-2)*1.5,Math.random()*.5,Math.sin(j)*.8);cloud.add(puff);
      }
      cloud.position.set((Math.random()-.5)*180,22+Math.random()*16,(Math.random()-.5)*180);
      cloud.userData.speed=.3+Math.random()*.4;this.scene.add(cloud);
      this.clouds??=[];this.clouds.push(cloud);
    }
  }
  update(dt){
    for(const cloud of this.clouds??[]){
      cloud.position.x+=cloud.userData.speed*dt;
      if(cloud.position.x>100)cloud.position.x=-100;
    }
  }
}
