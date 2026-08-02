import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { ballMaterial } from './materials';

export const BALL_RADIUS = 0.18;
const REST_SPEED = 0.12;

export class Ball {
  readonly mesh: THREE.Mesh;
  readonly body: CANNON.Body;
  private spawn = new THREE.Vector3();
  private sinking = false;
  private sinkT = 0;

  constructor(scene: THREE.Scene, world: CANNON.World, color = 0xf4f7fa) {
    const geo = new THREE.SphereGeometry(BALL_RADIUS, 32, 24);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.25,
      metalness: 0.05,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    scene.add(this.mesh);

    this.body = new CANNON.Body({
      mass: 0.045,
      shape: new CANNON.Sphere(BALL_RADIUS),
      material: ballMaterial,
      linearDamping: 0.28,
      angularDamping: 0.35,
      allowSleep: true,
      sleepSpeedLimit: REST_SPEED,
      sleepTimeLimit: 0.35,
    });
    world.addBody(this.body);
  }

  setSpawn(x: number, y: number, z: number): void {
    this.spawn.set(x, y, z);
    this.reset();
  }

  reset(): void {
    this.sinking = false;
    this.sinkT = 0;
    this.mesh.visible = true;
    this.mesh.scale.setScalar(1);
    this.body.wakeUp();
    this.body.velocity.set(0, 0, 0);
    this.body.angularVelocity.set(0, 0, 0);
    this.body.position.set(this.spawn.x, this.spawn.y, this.spawn.z);
    this.body.quaternion.set(0, 0, 0, 1);
    this.sync();
  }

  sync(): void {
    if (this.sinking) {
      this.sinkT += 0.016;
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

    this.mesh.position.copy(this.body.position as unknown as THREE.Vector3);
    this.mesh.quaternion.copy(this.body.quaternion as unknown as THREE.Quaternion);
  }

  get speed(): number {
    return this.body.velocity.length();
  }

  get isResting(): boolean {
    return this.speed < REST_SPEED;
  }

  get isSinking(): boolean {
    return this.sinking;
  }

  applyImpulse(dir: THREE.Vector3, strength: number): void {
    this.body.wakeUp();
    const impulse = dir.clone().normalize().multiplyScalar(strength);
    this.body.applyImpulse(
      new CANNON.Vec3(impulse.x, impulse.y, impulse.z),
      this.body.position,
    );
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
