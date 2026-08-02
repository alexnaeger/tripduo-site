import * as THREE from 'three';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Ball } from '../Ball';
import type { Obstacle } from './Obstacle';
import type * as CANNON from 'cannon-es';

export class WaterHazard implements Obstacle {
  readonly group = new THREE.Group();
  private cooldown = 0;
  private wave = 0;
  onSplash: (() => void) | null = null;

  constructor(
    scene: THREE.Scene,
    position: THREE.Vector3,
    private readonly size: THREE.Vector3,
  ) {
    this.group.position.copy(position);

    const water = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshStandardMaterial({
        color: 0x2a9df4,
        transparent: true,
        opacity: 0.72,
        roughness: 0.15,
        metalness: 0.1,
      }),
    );
    water.receiveShadow = true;
    this.group.add(water);

    scene.add(this.group);
  }

  update(dt: number, actors: SyncActor[]): void {
    const ball = actors[0] as Ball | undefined;
    if (!ball) return;
    this.wave += dt * 2;
    this.group.children[0].position.y = Math.sin(this.wave) * 0.02;
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      return;
    }

    const local = new THREE.Vector3().subVectors(ball.mesh.position, this.group.position);
    const half = this.size.clone().multiplyScalar(0.5);
    if (
      Math.abs(local.x) < half.x &&
      Math.abs(local.z) < half.z &&
      ball.mesh.position.y < this.group.position.y + half.y + 0.2
    ) {
      this.cooldown = 1.2;
      this.onSplash?.();
      ball.respawnWithPenalty();
    }
  }

  dispose(scene: THREE.Scene, _world: CANNON.World): void {
    scene.remove(this.group);
  }
}
