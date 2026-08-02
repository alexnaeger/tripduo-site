import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { metalMaterial } from '../materials';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Obstacle } from './Obstacle';

export class RotatingHammer implements Obstacle {
  readonly group = new THREE.Group();
  private readonly arm: THREE.Group;
  private readonly body: CANNON.Body;
  private angle = 0;

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    position: THREE.Vector3,
    private readonly speed = 1.6,
  ) {
    this.group.position.copy(position);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.35, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: 0x4a5560, roughness: 0.6 }),
    );
    base.position.y = 0.18;
    base.castShadow = true;
    this.group.add(base);

    this.arm = new THREE.Group();
    this.arm.position.y = 0.45;
    this.group.add(this.arm);

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.12, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7 }),
    );
    shaft.position.x = 1.0;
    shaft.castShadow = true;
    this.arm.add(shaft);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.35, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.55, roughness: 0.35 }),
    );
    head.position.x = 2.05;
    head.castShadow = true;
    this.arm.add(head);

    this.body = new CANNON.Body({
      mass: 0,
      type: CANNON.Body.KINEMATIC,
      material: metalMaterial,
    });
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(1.1, 0.08, 0.08)), new CANNON.Vec3(1.0, 0, 0));
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(0.18, 0.18, 0.28)), new CANNON.Vec3(2.05, 0, 0));
    world.addBody(this.body);

    scene.add(this.group);
  }

  update(dt: number, _actors: SyncActor[]): void {
    this.angle += this.speed * dt;
    this.arm.rotation.y = this.angle;
    this.body.position.set(this.group.position.x, this.group.position.y + 0.45, this.group.position.z);
    this.body.quaternion.setFromEuler(0, this.angle, 0);
  }

  dispose(scene: THREE.Scene, world: CANNON.World): void {
    scene.remove(this.group);
    world.removeBody(this.body);
  }
}
