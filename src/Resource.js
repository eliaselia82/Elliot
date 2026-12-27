import {JAEGER_PARTS} from './JaegerParts.js';

/** Rare, glowing Jaeger component pickups placed around the island. */
export class JaegerResourceSystem {
  constructor({THREE,scene,groundHeight,say}){
    this.THREE=THREE;this.scene=scene;this.groundHeight=groundHeight;this.say=say;
    this.pickups=[];
    // One of each unique component; left/right sides must both be found.
    const locations=[
      [-39,-24], [43,18], [-56,37], [55,-43], [-18,56], [29,-57]
    ];
    JAEGER_PARTS.forEach((part,index)=>this.spawn(part,locations[index][0],locations[index][1]));
  }

  spawn(part,x,z){
    const T=this.THREE,group=new T.Group();
    const glow=new T.MeshBasicMaterial({color:0x42eaff,transparent:true,opacity:.22,side:T.DoubleSide});
    const metal=new T.MeshStandardMaterial({color:0x9aaeb8,metalness:.78,roughness:.25,emissive:0x07516a,emissiveIntensity:.75});
    const accent=new T.MeshStandardMaterial({color:0xff784d,metalness:.45,roughness:.3,emissive:0x5b1708,emissiveIntensity:.35});
    const ring=new T.Mesh(new T.TorusGeometry(.78,.055,8,28),glow);
    ring.rotation.x=Math.PI/2;ring.position.y=.2;group.add(ring);
    const core=new T.Mesh(new T.OctahedronGeometry(.42,1),metal);core.position.y=1.05;core.castShadow=true;group.add(core);
    const beam=new T.Mesh(new T.CylinderGeometry(.035,.035,.8,8),accent);beam.position.y=1.05;group.add(beam);
    const label=part.group==='arm'?'ARM':part.group==='leg'?'LEG':part.group==='torso'?'CORE':'HEAD';
    const badge=new T.Mesh(new T.BoxGeometry(.52,.22,.12),accent);badge.position.set(0,1.58,0);group.add(badge);
    const y=this.groundHeight(x,z);
    group.position.set(x,y,z);this.scene.add(group);
    this.pickups.push({part,group,x,z,phase:index*.9,claimed:false});
  }

  update(dt,elapsed){
    for(const pickup of this.pickups){
      if(pickup.claimed)continue;
      pickup.group.position.y=this.groundHeight(pickup.x,pickup.z)+.16+Math.sin(elapsed*2.2+pickup.phase)*.13;
      pickup.group.rotation.y+=dt*.65;
    }
  }

  collectNearest(player,inventory){
    let best=null,distance=4.2;
    for(const pickup of this.pickups){
      if(pickup.claimed)continue;
      const d=Math.hypot(player.position.x-pickup.x,player.position.z-pickup.z);
      if(d<distance){best=pickup;distance=d;}
    }
    if(!best)return false;
    if(!inventory.add(best.part.id,1)){this.say('Ryggsäcken är full!');return true;}
    best.claimed=true;this.scene.remove(best.group);
    this.say('Sällsynt Jaeger-del hittad: '+best.part.label+' ✨');
    return true;
  }
}
