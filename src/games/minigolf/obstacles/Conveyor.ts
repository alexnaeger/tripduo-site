import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { fairwayMaterial } from '../materials';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Ball } from '../Ball';
import type { Obstacle } from './Obstacle';

export class Conveyor implements Obstacle {
  readonly group = new THREE.Group();
  private readonly body: CANNON.Body;
  private readonly arrows: THREE.Mesh[] = [];
  private scroll = 0;

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    position: THREE.Vector3,
    private readonly size: THREE.Vector3,
    private readonly forceDir: THREE.Vector3,
    private readonly force = 4.5,
  ) {
    this.group.position.copy(position);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.55, metalness: 0.2 }),
    );
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.group.add(mesh);

    for (let i = -1; i <= 1; i++) {
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x664400, emissiveIntensity: 0.3 }),
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(i * 0.55, size.y / 2 + 0.02, 0);
      this.group.add(arrow);
      this.arrows.push(arrow);
    }

    // Orient arrows along force
    const yaw = Math.atan2(forceDir.x, forceDir.z);
    this.group.rotation.y = yaw;

    this.body = new CANNON.Body({
      mass: 0,
      type: CANNON.Body.STATIC,
      material: fairwayMaterial,
    });
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2)));
    this.body.position.set(position.x, position.y, position.z);
    this.body.quaternion.setFromEuler(0, yaw, 0);
    world.addBody(this.body);

    scene.add(this.group);
  }

  update(dt: number, actors: SyncActor[]): void {
    const ball = actors[0] as Ball | undefined;
    if (!ball) return;
    this.scroll += dt * 2;
    for (let i = 0; i < this.arrows.length; i++) {
      const a = this.arrows[i];
      a.position.y = this.size.y / 2 + 0.02 + Math.sin(this.scroll + i) * 0.02;
    }

    const local = new THREE.Vector3().subVectors(
      ball.mesh.position,
      this.group.position,
    );
    const half = this.size.clone().multiplyScalar(0.5);
    // Approximate AABB in world ignoring rotation for force volume (good enough for axis-aligned usage).
    if (
      Math.abs(local.x) < half.x + 0.2 &&
      Math.abs(local.z) < half.z + 0.2 &&
      ball.mesh.position.y < this.group.position.y + half.y + 0.5 &&
      ball.mesh.position.y > this.group.position.y - 0.2
    ) {
      const f = this.forceDir.clone().normalize().multiplyScalar(this.force * dt);
      ball.body.velocity.x += f.x;
      ball.body.velocity.z += f.z;
      ball.body.wakeUp();
    }
  }

  dispose(scene: THREE.Scene, world: CANNON.World): void {
    scene.remove(this.group);
    world.removeBody(this.body);
  }
}
