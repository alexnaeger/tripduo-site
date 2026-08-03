import * as THREE from 'three';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Ball } from '../Ball';
import type { Obstacle } from './Obstacle';
import type * as CANNON from 'cannon-es';

export class BoostPad implements Obstacle {
  readonly group = new THREE.Group();
  private pulse = 0;

  constructor(
    scene: THREE.Scene,
    position: THREE.Vector3,
    private readonly dir: THREE.Vector3,
    private readonly strength = 6,
    private readonly radius = 0.7,
  ) {
    this.group.position.copy(position);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 0.08, 24),
      new THREE.MeshStandardMaterial({
        color: 0x2ec4b6,
        emissive: 0x0a5c55,
        emissiveIntensity: 0.5,
        roughness: 0.4,
      }),
    );
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    this.group.add(pad);

    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.4, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x224433, emissiveIntensity: 0.2 }),
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.y = 0.12;
    const yaw = Math.atan2(dir.x, dir.z);
    arrow.rotation.z = -yaw;
    this.group.rotation.y = yaw;
    this.group.add(arrow);

    scene.add(this.group);
  }

  update(dt: number, actors: SyncActor[]): void {
    const ball = actors[0] as Ball | undefined;
    if (!ball) return;
    this.pulse += dt * 4;
    this.group.scale.setScalar(1 + Math.sin(this.pulse) * 0.03);

    const d = ball.mesh.position.distanceTo(this.group.position);
    if (d < this.radius + 0.15 && ball.mesh.position.y < this.group.position.y + 0.6) {
      const f = this.dir.clone().normalize().multiplyScalar(this.strength * dt);
      ball.body.velocity.x += f.x;
      ball.body.velocity.z += f.z;
      ball.body.wakeUp();
    }
  }

  dispose(scene: THREE.Scene, _world: CANNON.World): void {
    scene.remove(this.group);
  }
}
