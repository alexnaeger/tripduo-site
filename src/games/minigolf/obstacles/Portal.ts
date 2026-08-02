import * as THREE from 'three';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Ball } from '../Ball';
import type { Obstacle } from './Obstacle';
import type * as CANNON from 'cannon-es';

export class PortalPair implements Obstacle {
  readonly group = new THREE.Group();
  private cooldown = 0;
  private spin = 0;

  constructor(
    scene: THREE.Scene,
    private readonly a: THREE.Vector3,
    private readonly b: THREE.Vector3,
    private readonly radius = 0.55,
  ) {
    this.group.add(this.makePortal(a, 0x7b2cbf));
    this.group.add(this.makePortal(b, 0xff6b2c));
    scene.add(this.group);
  }

  private makePortal(pos: THREE.Vector3, color: number): THREE.Group {
    const g = new THREE.Group();
    g.position.copy(pos);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius, 0.08, 10, 28),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    g.add(ring);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(this.radius * 0.9, 28),
      new THREE.MeshStandardMaterial({
        color,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        emissive: color,
        emissiveIntensity: 0.25,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.05;
    g.add(disc);
    return g;
  }

  update(dt: number, actors: SyncActor[]): void {
    const ball = actors[0] as Ball | undefined;
    if (!ball) return;
    this.spin += dt;
    for (const child of this.group.children) {
      child.rotation.y = this.spin;
      child.scale.setScalar(1 + Math.sin(this.spin * 3) * 0.04);
    }

    if (this.cooldown > 0) {
      this.cooldown -= dt;
      return;
    }

    const p = ball.mesh.position;
    const da = p.distanceTo(this.a);
    const db = p.distanceTo(this.b);
    if (da < this.radius) {
      this.teleport(ball, this.b);
    } else if (db < this.radius) {
      this.teleport(ball, this.a);
    }
  }

  private teleport(ball: Ball, target: THREE.Vector3): void {
    this.cooldown = 0.8;
    ball.body.position.set(target.x, target.y + 0.3, target.z);
    ball.body.velocity.scale(0.85);
    ball.body.wakeUp();
    ball.sync();
  }

  dispose(scene: THREE.Scene, _world: CANNON.World): void {
    scene.remove(this.group);
  }
}
