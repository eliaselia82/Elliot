/** Additional exploration landmarks and life for Blockvärlden. */
export class ExpansionWorld {
  constructor({THREE,scene,groundHeight}) {
    this.THREE=THREE;this.scene=scene;this.groundHeight=groundHeight;this.elapsed=0;this.animals=[];
    this.buildCaves();this.buildOuterIslets();this.buildFarmstead();this.buildBoat();
    this.buildWildlife();
  }
  mat(color,roughness=1){return new this.THREE.MeshStandardMaterial({color,roughness});}
  add(mesh,x,y,z){mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;this.scene.add(mesh);return mesh;}
  buildCaves(){
    const stone=this.mat(0x687579),dark=this.mat(0x18272c),crystal=this.mat(0x69d8dc,.28);
    // Two cave mouths built from chunky rocks, with a dark recess behind them.
    for(const [x,z,scale] of [[-43,27,1.35],[48,-32,1.05]]){
      const y=this.groundHeight(x,z);
      const back=this.add(new this.THREE.Mesh(new this.THREE.BoxGeometry(5.2*scale,3.8*scale,.8*scale),dark),x,y+1.6*scale,z);
      for(let i=0;i<9;i++){
        const a=Math.PI+(i/8)*Math.PI;
        const rock=this.add(new this.THREE.Mesh(new this.THREE.DodecahedronGeometry(.95*scale,1),stone),
          x+Math.cos(a)*2.1*scale,y+Math.sin(a)*1.45*scale+1.55*scale,z);
        rock.scale.set(1.05,1.25,.95);
      }
      for(let i=0;i<4;i++){
        const shard=this.add(new this.THREE.Mesh(new this.THREE.OctahedronGeometry(.28*scale),crystal),
          x+(i-1.5)*.62*scale,y+.5*scale+(i%2)*.38*scale,z-.65*scale);
        shard.rotation.z=.35;
      }
    }
  }
  buildOuterIslets(){
    const grass=this.mat(0x63894b),sand=this.mat(0xcbb783),rock=this.mat(0x777f82);
    for(const [x,z,rise,radius] of [[-108,42,1.1,13],[112,-58,.7,16],[22,125,1.4,12]]){
      const base=this.add(new this.THREE.Mesh(new this.THREE.CylinderGeometry(radius*.82,radius,3,9),sand),x,-2.3,z);
      base.rotation.y=.2;
      const top=this.add(new this.THREE.Mesh(new this.THREE.CylinderGeometry(radius*.72,radius*.82,1.2,9),grass),x,-.15+rise,z);
      const peak=this.add(new this.THREE.Mesh(new this.THREE.ConeGeometry(radius*.35,rise+3,7),rock),x,1.4+rise,z);
      for(let i=0;i<3;i++){
        const tree=this.add(new this.THREE.Mesh(new this.THREE.ConeGeometry(1.5-i*.25,3.2-i*.45,7),this.mat(i%2?0x477b43:0x326b3d)),
          x+(i-1)*3,2.4+rise,z+2);
      }
    }
  }
  buildFarmstead(){
    const soil=this.mat(0x725236),wood=this.mat(0x9b7048),leaf=this.mat(0x6da64d),crop=this.mat(0xd7b64f);
    const x=13,z=-12,y=this.groundHeight(x,z)+.08;
    const plot=this.add(new this.THREE.Mesh(new this.THREE.BoxGeometry(8,.16,6),soil),x,y,z);
    for(let row=0;row<3;row++)for(let col=0;col<6;col++){
      const stem=this.add(new this.THREE.Mesh(new this.THREE.CylinderGeometry(.055,.08,.65,6),leaf),
        x-3+col*1.2,y+.42,z-1.8+row*1.7);
      const top=this.add(new this.THREE.Mesh(new this.THREE.SphereGeometry(.19,7,6),crop),
        stem.position.x,y+.82,stem.position.z);
    }
    for(let i=0;i<4;i++){
      const post=this.add(new this.THREE.Mesh(new this.THREE.BoxGeometry(.16,1.2,.16),wood),
        x+(i<2?-4.3:4.3),y+.6,z+(i%2?-3.3:3.3));
    }
  }
  buildBoat(){
    const wood=this.mat(0x8a5b35),light=this.mat(0xb77b42),sail=this.mat(0xe9e1c8);
    const g=new this.THREE.Group();this.scene.add(g);g.position.set(6,-3.05,83);
    const hull=new this.THREE.Mesh(new this.THREE.BoxGeometry(5,.65,2.1),wood);hull.castShadow=true;g.add(hull);
    const deck=new this.THREE.Mesh(new this.THREE.BoxGeometry(4.5,.18,1.8),light);deck.position.y=.38;g.add(deck);
    const mast=new this.THREE.Mesh(new this.THREE.CylinderGeometry(.09,.13,4.4,8),wood);mast.position.y=2.6;g.add(mast);
    const sailMesh=new this.THREE.Mesh(new this.THREE.PlaneGeometry(2.4,3.2),sail);sailMesh.position.set(.9,2.65,0);g.add(sailMesh);
  }
  buildWildlife(){
    const fur=[0xb68b57,0x8e9b91,0xd4d0b8];
    for(let i=0;i<9;i++){
      const group=new this.THREE.Group(),color=this.mat(fur[i%fur.length]);
      const body=new this.THREE.Mesh(new this.THREE.BoxGeometry(.85,.65,1.25),color);body.position.y=.72;body.castShadow=true;group.add(body);
      const head=new this.THREE.Mesh(new this.THREE.BoxGeometry(.58,.58,.58),color);head.position.set(0,1.03,-.72);head.castShadow=true;group.add(head);
      for(const sx of [-.2,.2]){
        const ear=new this.THREE.Mesh(new this.THREE.ConeGeometry(.12,.42,5),color);ear.position.set(sx,1.48,-.72);group.add(ear);
      }
      for(const sx of [-.25,.25])for(const sz of [-.38,.38]){
        const leg=new this.THREE.Mesh(new this.THREE.BoxGeometry(.16,.55,.16),color);leg.position.set(sx,.28,sz);group.add(leg);
      }
      const a=i/9*Math.PI*2,r=25+(i%3)*8,x=Math.cos(a)*r,z=Math.sin(a)*r;
      group.position.set(x,this.groundHeight(x,z),z);this.scene.add(group);
      this.animals.push({group,home:new this.THREE.Vector3(x,0,z),phase:i*1.7,speed:.45+(i%3)*.12});
    }
  }
  update(dt){
    this.elapsed+=dt;
    for(const animal of this.animals){
      const a=this.elapsed*.22+animal.phase;
      animal.group.position.x=animal.home.x+Math.cos(a)*2.4;
      animal.group.position.z=animal.home.z+Math.sin(a)*2.4;
      animal.group.position.y=this.groundHeight(animal.group.position.x,animal.group.position.z)+Math.abs(Math.sin(this.elapsed*2+animal.phase))*.035;
      animal.group.rotation.y=-a;
    }
  }
}
