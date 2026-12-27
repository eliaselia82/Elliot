import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/**
 * Procedural island with layered terrain, biome-like vertex colours,
 * varied vegetation, rock formations and moving clouds.
 */
export class World {
  constructor({scene,collision,say}) {
    this.scene=scene;this.collision=collision;this.say=say;
    this.resources=[];this.food=[];this.clouds=[];this.foliage=[];this.elapsed=0;
    this.materials={
      grass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),
      sand:new THREE.MeshStandardMaterial({color:0xd9c38b,roughness:1}),
      trunk:new THREE.MeshStandardMaterial({color:0x765034,roughness:1}),
      barkLight:new THREE.MeshStandardMaterial({color:0x9a7048,roughness:1}),
      leafA:new THREE.MeshStandardMaterial({color:0x326b3d,roughness:1}),
      leafB:new THREE.MeshStandardMaterial({color:0x568b48,roughness:1}),
      leafC:new THREE.MeshStandardMaterial({color:0x789b55,roughness:1}),
      stone:new THREE.MeshStandardMaterial({color:0x777f82,roughness:.96}),
      stoneLight:new THREE.MeshStandardMaterial({color:0xa0a39b,roughness:.95}),
      snow:new THREE.MeshStandardMaterial({color:0xf0f0e9,roughness:1}),
      water:new THREE.MeshStandardMaterial({color:0x2389a8,roughness:.24,metalness:.08,transparent:true,opacity:.88})
    };
    this.buildTerrain();this.buildWater();this.buildForest();this.buildLandmarks();this.buildClouds();
  }

  // Smooth deterministic value noise. It keeps the terrain identical for
  // the player, resource placement and the visible ground mesh.
  hash(x,z){
    const n=Math.sin(x*127.1+z*311.7)*43758.5453;
    return (n-Math.floor(n))*2-1;
  }
  noise(x,z){
    const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
    const sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
    const a=THREE.MathUtils.lerp(this.hash(ix,iz),this.hash(ix+1,iz),sx);
    const b=THREE.MathUtils.lerp(this.hash(ix,iz+1),this.hash(ix+1,iz+1),sx);
    return THREE.MathUtils.lerp(a,b,sz);
  }
  heightAt(x,z){
    const distance=Math.hypot(x,z);
    const broad=this.noise(x*.026,z*.026)*2.1;
    const medium=this.noise(x*.075+18,z*.075-9)*.72;
    const detail=this.noise(x*.19-5,z*.19+13)*.16;
    const ridges=(1-Math.abs(this.noise(x*.045+40,z*.045+20)))*.65;
    const inland=Math.max(0,Math.min(1,(73-distance)/18));
    const hills=broad+medium+detail+ridges;
    return hills*inland-1.65*(1-inland);
  }

  buildTerrain(){
    const size=150,segments=240;
    const geo=new THREE.PlaneGeometry(size,size,segments,segments);geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    const colors=[];
    const grassLow=new THREE.Color(0x456b3d),grassHigh=new THREE.Color(0x78934d);
    const dirt=new THREE.Color(0x927c5d),rock=new THREE.Color(0x777d7c),sand=new THREE.Color(0xcbb783);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),h=this.heightAt(x,z);
      pos.setY(i,h);
      const slopeX=this.heightAt(x+.35,z)-this.heightAt(x-.35,z);
      const slopeZ=this.heightAt(x,z+.35)-this.heightAt(x,z-.35);
      const slope=Math.hypot(slopeX,slopeZ);
      let color=grassLow.clone().lerp(grassHigh,THREE.MathUtils.clamp((h+1.5)/4,0,1));
      if(h<-.85)color.lerp(sand,THREE.MathUtils.clamp((-.85-h)*1.8,0,1));
      if(slope>.75)color.lerp(rock,THREE.MathUtils.clamp((slope-.75)*.8,0,.8));
      if(h>2.2)color.lerp(dirt,THREE.MathUtils.clamp((h-2.2)*.5,0,.75));
      colors.push(color.r,color.g,color.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const ground=new THREE.Mesh(geo,this.materials.grass);
    ground.receiveShadow=true;ground.name='island-ground';this.scene.add(ground);
    const shore=new THREE.Mesh(new THREE.CylinderGeometry(78,84,4,96,1,true),this.materials.sand);
    shore.position.y=-2.5;shore.receiveShadow=true;this.scene.add(shore);
    for(let i=0;i<46;i++){
      const a=i/46*Math.PI*2,r=73+Math.random()*5;
      const boulder=new THREE.Mesh(new THREE.DodecahedronGeometry(1,1),this.materials.stone);
      boulder.position.set(Math.cos(a)*r,-1.7+Math.random()*.7,Math.sin(a)*r);
      boulder.rotation.set(Math.random(),Math.random()*Math.PI,Math.random());
      const s=.8+Math.random()*2;boulder.scale.set(s,.7+s*.7,s*.85);
      boulder.castShadow=true;boulder.receiveShadow=true;this.scene.add(boulder);
    }
  }

  buildWater(){
    this.waterGeometry=new THREE.CircleGeometry(280,144);this.waterBase=this.waterGeometry.attributes.position.array.slice();
    this.water=new THREE.Mesh(this.waterGeometry,this.materials.water);
    this.water.rotation.x=-Math.PI/2;this.water.position.y=-3.75;
    this.water.receiveShadow=true;this.scene.add(this.water);
    const horizon=new THREE.Mesh(new THREE.CircleGeometry(285,112),new THREE.MeshBasicMaterial({color:0x397f91}));
    horizon.rotation.x=-Math.PI/2;horizon.position.y=-4.15;this.scene.add(horizon);
  }

  addTree(x,z,scale=1){
    const y=this.heightAt(x,z),group=new THREE.Group();
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.2*scale,.36*scale,2.8*scale,8),this.materials.trunk);
    trunk.position.y=1.4*scale;trunk.castShadow=true;trunk.receiveShadow=true;group.add(trunk);
    const branchMat=this.materials.barkLight;
    for(let b=0;b<3;b++){
      const branch=new THREE.Mesh(new THREE.CylinderGeometry(.07*scale,.13*scale,1.05*scale,6),branchMat);
      branch.position.set((b-1)*.25*scale,1.55*scale,-.12*scale);
      branch.rotation.z=(b-1)*-.48;branch.castShadow=true;group.add(branch);
    }
    const pine=Math.random()<.58;
    const leaves=pine?this.materials.leafA:this.materials.leafB;
    if(pine){
      for(let i=0;i<4;i++){
        const tier=new THREE.Mesh(new THREE.ConeGeometry((1.45-i*.22)*scale,1.65*scale,8),i%2?this.materials.leafB:leaves);
        tier.position.y=(2.0+i*.65)*scale;tier.rotation.y=i*.4;tier.castShadow=true;group.add(tier);
      }
    }else{
      for(let i=0;i<6;i++){
        const angle=i/6*Math.PI*2;
        const crown=new THREE.Mesh(new THREE.SphereGeometry((.85+Math.random()*.22)*scale,10,8),i%3===0?this.materials.leafC:leaves);
        crown.position.set(Math.cos(angle)*.72*scale,2.75*scale+(i%2)*.28*scale,Math.sin(angle)*.72*scale);
        crown.castShadow=true;group.add(crown);
      }
      const top=new THREE.Mesh(new THREE.SphereGeometry(.9*scale,10,8),this.materials.leafA);
      top.position.y=3.15*scale;top.castShadow=true;group.add(top);
    }
    group.position.set(x,y,z);this.scene.add(group);
    const collider=this.collision.addBox(x,z,.58*scale,.58*scale,{mesh:group});
    this.resources.push({x,z,type:'wood',amount:3,meshes:[group],collider});
    this.foliage.push({mesh:group,phase:Math.random()*Math.PI*2,amount:.012+Math.random()*.012});
  }

  addRock(x,z){
    const y=this.heightAt(x,z),group=new THREE.Group();
    const count=2+Math.floor(Math.random()*3);
    for(let i=0;i<count;i++){
      const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,1),i%2?this.materials.stone:this.materials.stoneLight);
      rock.position.set((Math.random()-.5)*1.05,.35+Math.random()*.28,(Math.random()-.5)*.8);
      rock.rotation.set(Math.random(),Math.random()*Math.PI,Math.random());
      rock.scale.set(.55+Math.random()*.65,.45+Math.random()*.65,.5+Math.random()*.6);
      rock.castShadow=true;rock.receiveShadow=true;group.add(rock);
    }
    group.position.set(x,y,z);this.scene.add(group);
    const collider=this.collision.addBox(x,z,1.05,.95,{mesh:group});
    this.resources.push({x,z,type:'stone',amount:2,meshes:[group],collider});
  }

  addMetal(x,z){
    const y=this.heightAt(x,z),group=new THREE.Group();
    const oreMat=new THREE.MeshStandardMaterial({color:0x697b83,metalness:.72,roughness:.32});
    const crystalMat=new THREE.MeshStandardMaterial({color:0xb5c8cb,metalness:.82,roughness:.24});
    for(let i=0;i<4;i++){
      const shard=new THREE.Mesh(new THREE.DodecahedronGeometry(.55+Math.random()*.35,0),i%2?oreMat:crystalMat);
      shard.position.set((Math.random()-.5)*.8,.35+Math.random()*.45,(Math.random()-.5)*.7);
      shard.rotation.set(Math.random(),Math.random()*Math.PI,Math.random());
      shard.scale.y=1.3;shard.castShadow=true;shard.receiveShadow=true;group.add(shard);
    }
    group.position.set(x,y,z);this.scene.add(group);
    const collider=this.collision.addBox(x,z,.85,.8,{mesh:group});
    this.resources.push({x,z,type:'metal',amount:2,meshes:[group],collider});
  }

  buildForest(){
    for(let i=0;i<118;i++){
      const x=(Math.random()-.5)*124,z=(Math.random()-.5)*124,r=Math.hypot(x,z);
      if(r<10||r>68||this.heightAt(x,z)<-1.1)continue;
      this.addTree(x,z,.78+Math.random()*.58);
    }
    for(let i=0;i<42;i++){
      const x=(Math.random()-.5)*116,z=(Math.random()-.5)*116,r=Math.hypot(x,z);
      if(r<11||r>67)continue;
      this.addRock(x,z);
    }
    // Rare metallic ore deposits are placed farther from the starting clearing.
    for(let i=0;i<10;i++){
      const a=Math.random()*Math.PI*2,r=35+Math.random()*28;
      this.addMetal(Math.cos(a)*r,Math.sin(a)*r);
    }
    const berryMat=new THREE.MeshStandardMaterial({color:0xb84d55,roughness:.72});
    for(let i=0;i<30;i++){
      const x=(Math.random()-.5)*112,z=(Math.random()-.5)*112;
      if(Math.hypot(x,z)<12||this.heightAt(x,z)<-1)continue;
      const bush=new THREE.Group();
      for(let j=0;j<5;j++){
        const leaf=new THREE.Mesh(new THREE.SphereGeometry(.36,9,7),j%2?this.materials.leafB:this.materials.leafC);
        leaf.position.set(Math.cos(j*Math.PI*2/5)*.3,.32,Math.sin(j*Math.PI*2/5)*.3);bush.add(leaf);
      }
      for(let j=0;j<3;j++){
        const berry=new THREE.Mesh(new THREE.SphereGeometry(.105,8,7),berryMat);
        berry.position.set((Math.random()-.5)*.45,.65+Math.random()*.12,(Math.random()-.5)*.45);bush.add(berry);
      }
      bush.position.set(x,this.heightAt(x,z),z);this.scene.add(bush);
      this.food.push({x,z,mesh:bush});
    }
    // Small grass clumps break up the large flat patches without heavy geometry.
    const grassMat=new THREE.MeshStandardMaterial({color:0x789b55,roughness:1});
    for(let i=0;i<260;i++){
      const x=(Math.random()-.5)*130,z=(Math.random()-.5)*130;
      if(Math.hypot(x,z)>68)continue;
      const tuft=new THREE.Group();
      for(let j=0;j<3;j++){
        const blade=new THREE.Mesh(new THREE.ConeGeometry(.055,.42,4),grassMat);
        blade.position.set((j-1)*.12,.2,0);blade.rotation.z=(j-1)*-.18;tuft.add(blade);
      }
      tuft.position.set(x,this.heightAt(x,z),z);this.scene.add(tuft);
    }

    // Small colourful flowers add scale and visual detail to clearings.
    const flowerMats=[0xf2d36b,0xe9a4a8,0xe7e6d4].map(color=>new THREE.MeshStandardMaterial({color,roughness:.8}));
    for(let i=0;i<95;i++){
      const x=(Math.random()-.5)*118,z=(Math.random()-.5)*118;
      if(Math.hypot(x,z)>65||this.heightAt(x,z)<-.7)continue;
      const flower=new THREE.Group();
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.28,5),grassMat);stem.position.y=.14;flower.add(stem);
      const bloom=new THREE.Mesh(new THREE.SphereGeometry(.11,7,6),flowerMats[i%flowerMats.length]);bloom.position.y=.31;flower.add(bloom);
      flower.position.set(x,this.heightAt(x,z),z);this.scene.add(flower);
    }
  }

  buildLandmarks(){
    const wood=new THREE.MeshStandardMaterial({color:0x8b603e,roughness:.9});
    const stone=new THREE.MeshStandardMaterial({color:0x747c7d,roughness:.96});
    const baseY=this.heightAt(0,0);
    const floor=new THREE.Mesh(new THREE.BoxGeometry(8,.35,8),wood);
    floor.position.set(0,baseY-.15,0);floor.receiveShadow=true;this.scene.add(floor);
    for(const [x,z] of [[-3.8,-3.8],[3.8,-3.8],[-3.8,3.8],[3.8,3.8]]){
      const post=new THREE.Mesh(new THREE.BoxGeometry(.55,3,.55),wood);
      post.position.set(x,baseY+1.5,z);post.castShadow=true;this.scene.add(post);
      this.collision.addBox(x,z,.35,.35,{mesh:post});
    }
    const roof=new THREE.Mesh(new THREE.BoxGeometry(8.8,.5,8.8),stone);
    roof.position.set(0,baseY+3.1,0);roof.castShadow=true;this.scene.add(roof);
    // Layered distant mountain silhouettes with snow on the highest peaks.
    for(let i=0;i<16;i++){
      const a=i/16*Math.PI*2,r=65+Math.random()*5,h=13+Math.random()*19;
      const radius=7+Math.random()*6;
      const mountain=new THREE.Mesh(new THREE.ConeGeometry(radius,h,9,3),stone);
      mountain.position.set(Math.cos(a)*r,h/2-1.2,Math.sin(a)*r);
      mountain.rotation.y=Math.random()*Math.PI;mountain.castShadow=true;mountain.receiveShadow=true;this.scene.add(mountain);
      if(h>22){
        const cap=new THREE.Mesh(new THREE.ConeGeometry(radius*.38,h*.25,9),this.materials.snow);
        cap.position.set(mountain.position.x,h*.88,mountain.position.z);
        cap.rotation.y=mountain.rotation.y;cap.castShadow=true;this.scene.add(cap);
      }
      this.collision.addBox(mountain.position.x,mountain.position.z,radius*.45,radius*.45,{mesh:mountain});
    }
  }

  buildClouds(){
    const cloudMat=new THREE.MeshStandardMaterial({color:0xf7fbf8,roughness:1});
    for(let i=0;i<18;i++){
      const cloud=new THREE.Group();
      for(let j=0;j<6;j++){
        const puff=new THREE.Mesh(new THREE.SphereGeometry(1.25+Math.random()*.75,12,9),cloudMat);
        puff.position.set((j-2.5)*1.35,Math.random()*.55,Math.sin(j*1.3)*.8);
        puff.scale.y=.55;puff.castShadow=true;cloud.add(puff);
      }
      cloud.position.set((Math.random()-.5)*190,24+Math.random()*17,(Math.random()-.5)*190);
      cloud.userData.speed=.22+Math.random()*.34;this.scene.add(cloud);this.clouds.push(cloud);
    }
  }

  update(dt){
    this.elapsed+=dt;
    this.water.position.y=-3.75+Math.sin(this.elapsed*.55)*.045;
    const wave=this.waterGeometry.attributes.position;
    for(let i=0;i<wave.count;i++){
      const x=this.waterBase[i*3],z=this.waterBase[i*3+2];
      wave.array[i*3+1]=this.waterBase[i*3+1]+Math.sin(x*.075+this.elapsed*1.2)*.055+Math.cos(z*.06-this.elapsed*.9)*.045;
    }
    wave.needsUpdate=true;
    for(const cloud of this.clouds){
      cloud.position.x+=cloud.userData.speed*dt;
      cloud.position.z+=Math.sin(this.elapsed*.12+cloud.position.x*.02)*dt*.035;
      if(cloud.position.x>105)cloud.position.x=-105;
    }
    for(const tree of this.foliage){
      tree.mesh.rotation.z=Math.sin(this.elapsed*.8+tree.phase)*tree.amount;
    }
  }
}
