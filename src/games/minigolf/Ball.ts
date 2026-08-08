import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { SyncActor } from '../../engine/SyncActor';
import { ballMaterial } from './materials';

export const BALL_RADIUS = 0.18;
const REST_SPEED = 0.12;

/** Minigolf ball — SyncActor with cup-sink animation. */
export class Ball extends SyncActor {
  private sinking = false;
  private sinkT = 0;

  constructor(scene: THREE.Scene, world: CANNON.World, color = 0xf4f7fa) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS, 32, 24),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.25,
        metalness: 0.05,
      }),
    );
    mesh.castShadow = true;

    const body = new CANNON.Body({
      mass: 0.045,
      shape: new CANNON.Sphere(BALL_RADIUS),
      material: ballMaterial,
      linearDamping: 0.28,
      angularDamping: 0.35,
      allowSleep: true,
      sleepSpeedLimit: REST_SPEED,
      sleepTimeLimit: 0.35,
    });

    super({ mesh, body, scene, world, restSpeed: REST_SPEED });
  }

  override reset(): void {
    this.sinking = false;
    this.sinkT = 0;
    super.reset();
  }

  override sync(dt: number = 0): void {
    if (this.sinking) {
      // Fall back to an assumed 60fps step only if no real dt was passed in
      // (e.g. a call site that doesn't have one), so the sink animation
      // still runs at the same real-world speed regardless of frame rate.
      this.sinkT += dt || 0.016;
      const t = Math.min(1, this.sinkT / 0.55);
      this.mesh.position.set(
        this.body.position.x,
        this.body.position.y - t * 0.45,
        this.body.position.z,
      );
      this.mesh.scale.setScalar(1 - t * 0.85);
      if (t >= 1) this.mesh.visible = false;
      return;
    }
    super.sync();
  }

  get isSinking(): boolean {
    return this.sinking;
  }

  startSink(): void {
    this.sinking = true;
    this.sinkT = 0;
    this.body.velocity.set(0, 0, 0);
    this.body.angularVelocity.set(0, 0, 0);
    this.body.sleep();
  }

  respawnWithPenalty(): void {
    this.reset();
  }
}
