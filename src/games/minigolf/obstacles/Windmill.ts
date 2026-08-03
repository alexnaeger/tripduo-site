import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { metalMaterial } from '../materials';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Obstacle } from './Obstacle';

export class Windmill implements Obstacle {
  readonly group = new THREE.Group();
  private readonly rotorVisual: THREE.Group;
  private readonly bladeBodies: CANNON.Body[] = [];
  private angle = 0;

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    position: THREE.Vector3,
    private readonly speed = 1.2,
  ) {
    this.group.position.copy(position);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 2.4, 10),
      new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7 }),
    );
    pole.position.y = 1.2;
    pole.castShadow = true;
    this.group.add(pole);

    const house = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.7, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xe85d4c, roughness: 0.65 }),
    );
    house.position.y = 2.4;
    house.castShadow = true;
    this.group.add(house);

    this.rotorVisual = new THREE.Group();
    this.rotorVisual.position.set(0, 2.35, 0.55);
    this.group.add(this.rotorVisual);

    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.5, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.55 }),
      );
      blade.position.y = 0.75;
      blade.castShadow = true;
      const pivot = new THREE.Group();
      pivot.rotation.z = (i * Math.PI) / 2;
      pivot.add(blade);
      this.rotorVisual.add(pivot);

      const body = new CANNON.Body({
        mass: 0,
        type: CANNON.Body.KINEMATIC,
        material: metalMaterial,
      });
      body.addShape(new CANNON.Box(new CANNON.Vec3(0.09, 0.75, 0.04)));
      world.addBody(body);
      this.bladeBodies.push(body);
    }

    scene.add(this.group);
  }

  update(dt: number, _actors: SyncActor[]): void {
    this.angle += this.speed * dt;
    this.rotorVisual.rotation.z = this.angle;

    const base = this.group.position;
    for (let i = 0; i < this.bladeBodies.length; i++) {
      const a = this.angle + (i * Math.PI) / 2;
      const localY = Math.cos(a) * 0.75;
      const localX = Math.sin(a) * 0.75;
      const body = this.bladeBodies[i];
      body.position.set(base.x + localX, base.y + 2.35 + localY, base.z + 0.55);
      body.quaternion.setFromEuler(0, 0, a);
    }
  }

  dispose(scene: THREE.Scene, world: CANNON.World): void {
    scene.remove(this.group);
    for (const b of this.bladeBodies) world.removeBody(b);
  }
}
