/**
 * Lightweight XZ-plane collision world.
 * Static obstacles are axis-aligned boxes; moving actors are circles.
 * Movement is resolved per axis so actors slide along walls instead of sticking.
 */
export class CollisionWorld {
  constructor() { this.boxes = []; }
  addBox(x, z, halfX, halfZ, options = {}) {
    const box = { x, z, halfX, halfZ, mesh: options.mesh ?? null, owner: options.owner ?? null };
    this.boxes.push(box);
    return box;
  }
  remove(box) { this.boxes = this.boxes.filter(item => item !== box); }
  overlaps(x, z, radius, ignore = null) {
    return this.boxes.some(box => {
      if (box === ignore) return false;
      const px = Math.max(box.x - box.halfX, Math.min(x, box.x + box.halfX));
      const pz = Math.max(box.z - box.halfZ, Math.min(z, box.z + box.halfZ));
      return (x - px) ** 2 + (z - pz) ** 2 < radius ** 2;
    });
  }
  moveCircle(position, radius, dx, dz) {
    const result = position.clone();
    // Substeps prevent fast actors from tunnelling through thin walls.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(.18, radius * .55)));
    const sx = dx / steps, sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      if (!this.overlaps(result.x + sx, result.z, radius)) result.x += sx;
      if (!this.overlaps(result.x, result.z + sz, radius)) result.z += sz;
    }
    return result;
  }
  clipSegment(origin, destination, radius = .22) {
    const delta = destination.clone().sub(origin);
    const distance = delta.length();
    const steps = Math.max(1, Math.ceil(distance / .2));
    for (let i = 1; i <= steps; i++) {
      const point = origin.clone().addScaledVector(delta, i / steps);
      if (this.overlaps(point.x, point.z, radius)) {
        return origin.clone().addScaledVector(delta, Math.max(0, (i - 1) / steps));
      }
    }
    return destination.clone();
  }
}
