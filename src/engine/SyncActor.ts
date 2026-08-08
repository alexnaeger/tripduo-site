import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export interface SyncActorOptions {
  mesh: THREE.Mesh;
  body: CANNON.Body;
  scene: THREE.Scene;
  world: CANNON.World;
  restSpeed?: number;
}

/**
 * Dual mesh+body actor with sync, impulse, spawn/reset and resting detection.
 * Games subclass or compose this for balls, pucks, etc.
 */
export class SyncActor {
  readonly mesh: THREE.Mesh;
  readonly body: CANNON.Body;
  readonly restSpeed: number;
  protected spawn = new THREE.Vector3();
  private readonly scene: THREE.Scene;
  private readonly world: CANNON.World;

  constructor(opts: SyncActorOptions) {
    this.mesh = opts.mesh;
    this.body = opts.body;
    this.restSpeed = opts.restSpeed ?? 0.12;
    this.scene = opts.scene;
    this.world = opts.world;
    this.scene.add(this.mesh);
    this.world.addBody(this.body);
  }

  setSpawn(x: number, y: number, z: number): void {
    this.spawn.set(x, y, z);
    this.reset();
  }

  reset(): void {
    this.mesh.visible = true;
    this.mesh.scale.setScalar(1);
    this.body.wakeUp();
    this.body.velocity.set(0, 0, 0);
    this.body.angularVelocity.set(0, 0, 0);
    this.body.position.set(this.spawn.x, this.spawn.y, this.spawn.z);
    this.body.quaternion.set(0, 0, 0, 1);
    this.sync();
  }

  /** Copies the physics body's transform onto the mesh. `dt` is unused here
   * but threaded through so subclasses (e.g. Ball's sink animation) can
   * drive their own time-based effects off the real frame delta instead of
   * an assumed fixed step. */
  sync(dt: number = 0): void {
    void dt;
    this.mesh.position.copy(this.body.position as unknown as THREE.Vector3);
    this.mesh.quaternion.copy(this.body.quaternion as unknown as THREE.Quaternion);
  }

  get speed(): number {
    return this.body.velocity.length();
  }

  get isResting(): boolean {
    return this.speed < this.restSpeed;
  }

  applyImpulse(dir: THREE.Vector3, strength: number): void {
    this.body.wakeUp();
    const impulse = dir.clone().normalize().multiplyScalar(strength);
    this.body.applyImpulse(
      new CANNON.Vec3(impulse.x, impulse.y, impulse.z),
      this.body.position,
    );
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    this.world.removeBody(this.body);
  }
}
