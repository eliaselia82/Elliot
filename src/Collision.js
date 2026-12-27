/**
 * XZ-plane collision world using oriented boxes (OBB) and circle actors.
 * Movement uses substeps and axis sliding to prevent tunnelling through thin walls.
 */
export class CollisionWorld {
  constructor() {
    this.boxes = [];
  }

  addBox(x, z, halfX, halfZ, options = {}) {
    const box = {
      x, z, halfX, halfZ,
      rotation: options.rotation ?? 0,
      minY: options.minY ?? -Infinity,
      maxY: options.maxY ?? Infinity,
      mesh: options.mesh ?? null,
      owner: options.owner ?? null
    };
    this.boxes.push(box);
    return box;
  }

  remove(box) {
    const index = this.boxes.indexOf(box);
    if (index !== -1) this.boxes.splice(index, 1);
  }

  removeOwner(owner) {
    this.boxes = this.boxes.filter(box => box.owner !== owner);
  }

  /** Convert a world point into the obstacle's local, unrotated coordinates. */
  toLocal(x, z, box) {
    const dx = x - box.x;
    const dz = z - box.z;
    const c = Math.cos(box.rotation);
    const s = Math.sin(box.rotation);
    return { x: dx * c - dz * s, z: dx * s + dz * c };
  }

  overlaps(x, z, radius, ignore = null, actorY = 0, actorHeight = 2.4) {
    return this.boxes.some(box => {
      if (box === ignore || actorY + actorHeight < box.minY || actorY > box.maxY) return false;
      const local = this.toLocal(x, z, box);
      const px = Math.max(-box.halfX, Math.min(local.x, box.halfX));
      const pz = Math.max(-box.halfZ, Math.min(local.z, box.halfZ));
      return (local.x - px) ** 2 + (local.z - pz) ** 2 < radius ** 2;
    });
  }

  /** Test a rotated rectangular footprint against all registered obstacles. */
  overlapsBox(x, z, halfX, halfZ, rotation = 0, ignoreOwner = null, minY = -Infinity, maxY = Infinity) {
    const corners = (cx, cz, hx, hz, angle) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      return [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([x0,z0]) => ({
        x: cx + x0*c + z0*s,
        z: cz - x0*s + z0*c
      }));
    };
    const candidate = corners(x,z,halfX,halfZ,rotation);
    return this.boxes.some(box => {
      if ((ignoreOwner && box.owner === ignoreOwner) || maxY < box.minY || minY > box.maxY) return false;
      const obstacle = corners(box.x,box.z,box.halfX,box.halfZ,box.rotation);
      const axes = [
        {x:Math.cos(rotation),z:Math.sin(rotation)},
        {x:-Math.sin(rotation),z:Math.cos(rotation)},
        {x:Math.cos(box.rotation),z:Math.sin(box.rotation)},
        {x:-Math.sin(box.rotation),z:Math.cos(box.rotation)}
      ];
      return axes.every(axis => {
        const a = candidate.map(p => p.x*axis.x+p.z*axis.z);
        const b = obstacle.map(p => p.x*axis.x+p.z*axis.z);
        return Math.max(...a) >= Math.min(...b) && Math.max(...b) >= Math.min(...a);
      });
    });
  }

  moveCircle(position, radius, dx, dz, actors = [], actorY = 0, actorHeight = 2.4) {
    const result = position.clone();
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(.12, radius * .4)));
    const sx = dx / steps, sz = dz / steps;
    const actorBlocked = (x,z) => actors.some(actor => {
      if (!actor || actor === position || actor.dead) return false;
      const other = actor.position ?? actor;
      const otherRadius = actor.radius ?? radius;
      return (x-other.x)**2 + (z-other.z)**2 < (radius+otherRadius)**2;
    });
    for (let i=0;i<steps;i++) {
      const nextX=result.x+sx;
      if (!this.overlaps(nextX,result.z,radius,null,actorY,actorHeight) && !actorBlocked(nextX,result.z)) result.x=nextX;
      const nextZ=result.z+sz;
      if (!this.overlaps(result.x,nextZ,radius,null,actorY,actorHeight) && !actorBlocked(result.x,nextZ)) result.z=nextZ;
    }
    return result;
  }

  clipSegment(origin, destination, radius = .22, actorY = origin.y, actorHeight = .5) {
    const delta=destination.clone().sub(origin);
    const distance=delta.length();
    const steps=Math.max(1,Math.ceil(distance/.12));
    for(let i=1;i<=steps;i++){
      const point=origin.clone().addScaledVector(delta,i/steps);
      if(this.overlaps(point.x,point.z,radius,null,actorY,actorHeight)){
        return origin.clone().addScaledVector(delta,Math.max(0,(i-1)/steps));
      }
    }
    return destination.clone();
  }
}
