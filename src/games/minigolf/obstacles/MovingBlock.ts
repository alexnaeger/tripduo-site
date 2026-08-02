import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { woodMaterial } from '../materials';
import type { SyncActor } from '../../../engine/SyncActor';
import type { Obstacle } from './Obstacle';

export class MovingBlock implements Obstacle {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.Mesh;
  private readonly body: CANNON.Body;
  private t = 0;

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    private readonly center: THREE.Vector3,
    private readonly axis: THREE.Vector3,
    private readonly amplitude: number,
    private readonly speed = 1.1,
    size = new THREE.Vector3(1.2, 0.6, 0.6),
  ) {
    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshStandardMaterial({ color: 0xc9845a, roughness: 0.7 }),
    );
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.body = new CANNON.Body({
      mass: 0,
      type: CANNON.Body.KINEMATIC,
      material: woodMaterial,
    });
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2)));
    world.addBody(this.body);

    this.group.position.copy(center);
    scene.add(this.group);
  }

  update(dt: number, _actors: SyncActor[]): void {
    this.t += dt * this.speed;
    const offset = Math.sin(this.t) * this.amplitude;
    const pos = this.center.clone().addScaledVector(this.axis, offset);
    this.group.position.copy(pos);
    this.body.position.set(pos.x, pos.y, pos.z);
  }

  dispose(scene: THREE.Scene, world: CANNON.World): void {
    scene.remove(this.group);
    world.removeBody(this.body);
  }
}
