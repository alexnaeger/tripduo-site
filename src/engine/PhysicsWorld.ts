import * as CANNON from 'cannon-es';

export interface PhysicsWorldOptions {
  gravity?: CANNON.Vec3;
  allowSleep?: boolean;
}

/** Thin cannon-es world wrapper with fixed-step helper. */
export class PhysicsWorld {
  readonly world: CANNON.World;

  constructor(options: PhysicsWorldOptions = {}) {
    const gravity = options.gravity ?? new CANNON.Vec3(0, -18, 0);
    this.world = new CANNON.World({ gravity });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = options.allowSleep ?? true;
  }

  step(dt: number, maxSubSteps = 3): void {
    this.world.step(1 / 60, dt, maxSubSteps);
  }

  addBody(body: CANNON.Body): void {
    this.world.addBody(body);
  }

  removeBody(body: CANNON.Body): void {
    this.world.removeBody(body);
  }

  addContactMaterial(cm: CANNON.ContactMaterial): void {
    this.world.addContactMaterial(cm);
  }
}

export interface ContactPair {
  a: CANNON.Material;
  b: CANNON.Material;
  friction: number;
  restitution: number;
}

/** Register a list of contact pairs on a physics world. */
export function registerContactMaterials(physics: PhysicsWorld, pairs: ContactPair[]): void {
  for (const p of pairs) {
    physics.addContactMaterial(
      new CANNON.ContactMaterial(p.a, p.b, {
        friction: p.friction,
        restitution: p.restitution,
      }),
    );
  }
}
