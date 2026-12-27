/** Smooth third-person camera with wheel zoom and obstacle clipping. */
export class CameraController {
  constructor({ camera, collision, domElement }) {
    this.camera=camera; this.collision=collision; this.distance=9;
    this.minDistance=4; this.maxDistance=15; this.pitch=.22;
    domElement.addEventListener('wheel',event=>{
      this.distance=Math.max(this.minDistance,Math.min(this.maxDistance,this.distance+event.deltaY*.008));
    },{passive:true});
  }
  look(deltaX,deltaY) {
    this.yaw -= deltaX*.0025;
    this.pitch=Math.max(-.12,Math.min(.78,this.pitch+deltaY*.0018));
  }
  update(dt, player) {
    const target=new this.camera.position.constructor(player.x,player.y+1.6,player.z);
    const desired=target.clone().add(new this.camera.position.constructor(
      Math.sin(this.yaw)*this.distance,
      3.8+this.pitch*5,
      Math.cos(this.yaw)*this.distance
    ));
    const safe=this.collision.clipSegment(target,desired,.28,target.y,.5);
    this.camera.position.lerp(safe,1-Math.pow(.001,dt));
    this.camera.lookAt(target);
  }
  get yaw(){return this._yaw??0;} set yaw(value){this._yaw=value;}
}
