import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export interface StaticBoxResult {
  mesh: THREE.Mesh;
  body: CANNON.Body;
}

export interface LevelKitOptions {
  defaultColor?: number;
  defaultRoughness?: number;
}

/**
 * Helpers for placing static mesh+body geometry into a scene/world.
 * Games keep surface materials/colors; LevelKit only does dual placement.
 */
export class LevelKit {
  readonly meshes: THREE.Object3D[] = [];
  readonly staticBodies: CANNON.Body[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly world: CANNON.World,
    private readonly options: LevelKitOptions = {},
  ) {}

  addStaticBox(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    opts?: {
      color?: number;
      roughness?: number;
      material?: CANNON.Material;
      castShadow?: boolean;
      receiveShadow?: boolean;
      rotationX?: number;
      rotationY?: number;
      rotationZ?: number;
    },
  ): StaticBoxResult {
    const color = opts?.color ?? this.options.defaultColor ?? 0x3cb371;
    const roughness = opts?.roughness ?? this.options.defaultRoughness ?? 0.85;

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness }),
    );
    mesh.position.set(x, y, z);
    if (opts?.rotationX) mesh.rotation.x = opts.rotationX;
    if (opts?.rotationY) mesh.rotation.y = opts.rotationY;
    if (opts?.rotationZ) mesh.rotation.z = opts.rotationZ;
    mesh.receiveShadow = opts?.receiveShadow ?? true;
    mesh.castShadow = opts?.castShadow ?? true;
    this.scene.add(mesh);
    this.meshes.push(mesh);

    const body = new CANNON.Body({
      mass: 0,
      material: opts?.material,
      type: CANNON.Body.STATIC,
    });
    body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
    body.position.set(x, y, z);
    if (opts?.rotationX || opts?.rotationY || opts?.rotationZ) {
      body.quaternion.setFromEuler(opts?.rotationX ?? 0, opts?.rotationY ?? 0, opts?.rotationZ ?? 0);
    }
    this.world.addBody(body);
    this.staticBodies.push(body);

    return { mesh, body };
  }

  addGroundPlane(y = -8): CANNON.Body {
    const body = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC });
    body.addShape(new CANNON.Plane());
    body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    body.position.set(0, y, 0);
    this.world.addBody(body);
    this.staticBodies.push(body);
    return body;
  }

  dispose(): void {
    for (const m of this.meshes) this.scene.remove(m);
    for (const b of this.staticBodies) this.world.removeBody(b);
    this.meshes.length = 0;
    this.staticBodies.length = 0;
  }
}
