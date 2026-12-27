import {GIPSY_AVENGER,hasJaegerParts,missingJaegerParts,consumeJaegerParts} from './JaegerParts.js';

/** Dedicated construction platform. Separate from the normal building system. */
export class JaegerAssembly {
  constructor({THREE,scene,collision,inventory,player,groundHeight,say}){
    this.THREE=THREE;this.scene=scene;this.collision=collision;this.inventory=inventory;
    this.player=player;this.groundHeight=groundHeight;this.say=say;
    this.position={x:-10,z:-10};this.built=false;this.robot=null;this.collider=null;
    this.createPlatform();
  }

  createPlatform(){
    const T=this.THREE,{x,z}=this.position,y=this.groundHeight(x,z);
    const baseMat=new T.MeshStandardMaterial({color:0x344c59,metalness:.72,roughness:.38});
    const trimMat=new T.MeshStandardMaterial({color:0x39d9ed,metalness:.45,roughness:.25,emissive:0x07546a,emissiveIntensity:.65});
    const deck=new T.Mesh(new T.CylinderGeometry(5.2,5.5,.65,12),baseMat);
    deck.position.set(x,y+.32,z);deck.castShadow=true;deck.receiveShadow=true;this.scene.add(deck);
    const inner=new T.Mesh(new T.CylinderGeometry(4.5,4.5,.08,12),trimMat);
    inner.position.set(x,y+.69,z);this.scene.add(inner);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const pylon=new T.Mesh(new T.BoxGeometry(.38,1.25,.38),trimMat);
      pylon.position.set(x+Math.cos(a)*4.65,y+.95,z+Math.sin(a)*4.65);pylon.castShadow=true;this.scene.add(pylon);
    }
    this.collision.addBox(x,z,5.15,5.15,{mesh:deck,minY:y-.1,maxY:y+1.3});
    this.platformY=y+.75;
  }

  near(){
    return Math.hypot(this.player.position.x-this.position.x,this.player.position.z-this.position.z)<7.2;
  }

  interact(){
    if(!this.near())return false;
    if(this.built){this.say('Gipsy Avenger är redan monterad. Styrsystemet läggs till i nästa steg.');return true;}
    if(!hasJaegerParts(this.inventory)){
      const missing=missingJaegerParts(this.inventory).map(part=>part.label).join(', ');
      this.say('Assembly Platform: saknar '+missing+'.');return true;
    }
    if(!consumeJaegerParts(this.inventory)){this.say('Monteringen kunde inte slutföras.');return true;}
    this.built=true;this.createJaeger();
    this.inventory.onChange?.();
    this.say('GIPSY AVENGER ÄR FÄRDIGBYGGD! 🤖');
    return true;
  }

  createJaeger(){
    const T=this.THREE,g=new T.Group(),{x,z}=this.position,y=this.platformY;
    const blue=new T.MeshStandardMaterial({color:0x176b9b,metalness:.58,roughness:.32});
    const navy=new T.MeshStandardMaterial({color:0x153b55,metalness:.7,roughness:.3});
    const red=new T.MeshStandardMaterial({color:0xc34c38,metalness:.48,roughness:.34});
    const gold=new T.MeshStandardMaterial({color:0xf0b84c,metalness:.55,roughness:.28,emissive:0x53300a,emissiveIntensity:.3});
    const glow=new T.MeshStandardMaterial({color:0x7ceeff,emissive:0x23c9ed,emissiveIntensity:1.6,metalness:.25});
    const add=(geo,mat,px,py,pz)=>{const m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
    // Stylized, original toy-brick Jaeger silhouette.
    add(new T.BoxGeometry(3.2,4.2,1.7),blue,0,7.2,0);
    add(new T.BoxGeometry(2.35,.8,1.8),navy,0,9.45,0);
    add(new T.BoxGeometry(1.8,1.15,1.35),red,0,10.45,-.08);
    add(new T.BoxGeometry(.95,.28,.12),glow,0,10.5,-.77);
    add(new T.BoxGeometry(3.8,1.2,1.8),navy,0,8.85,0);
    for(const side of [-1,1]){
      add(new T.BoxGeometry(1.45,3.8,1.45),blue,side*2.45,7.25,0);
      add(new T.BoxGeometry(1.5,1.15,1.5),red,side*2.45,5.05,0);
      add(new T.BoxGeometry(1.15,3.4,1.3),navy,side*.95,2.55,0);
      add(new T.BoxGeometry(1.45,.75,1.55),blue,side*.95,.95,-.05);
      add(new T.BoxGeometry(.55,.38,1.62),gold,side*2.45,7.15,-.82);
      add(new T.BoxGeometry(.62,.42,1.5),gold,side*.95,2.35,-.72);
    }
    add(new T.BoxGeometry(1.2,.3,1.2),gold,0,5.25,-.9);
    g.position.set(x,y,z);this.scene.add(g);this.robot=g;this.collider=this.collision.addBox(x,z,3.3,2.2,{mesh:g,minY:y,maxY:y+11.5});
  }
}
