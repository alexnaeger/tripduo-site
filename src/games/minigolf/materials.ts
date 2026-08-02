import * as CANNON from 'cannon-es';

/** Shared physics materials for surfaces and the ball. */
export const ballMaterial = new CANNON.Material('ball');
export const fairwayMaterial = new CANNON.Material('fairway');
export const iceMaterial = new CANNON.Material('ice');
export const sandMaterial = new CANNON.Material('sand');
export const metalMaterial = new CANNON.Material('metal');
export const woodMaterial = new CANNON.Material('wood');

export function createContactMaterials(world: CANNON.World): void {
  world.addContactMaterial(
    new CANNON.ContactMaterial(ballMaterial, fairwayMaterial, {
      friction: 0.45,
      restitution: 0.35,
    }),
  );

  world.addContactMaterial(
    new CANNON.ContactMaterial(ballMaterial, iceMaterial, {
      friction: 0.02,
      restitution: 0.15,
    }),
  );

  world.addContactMaterial(
    new CANNON.ContactMaterial(ballMaterial, sandMaterial, {
      friction: 1.35,
      restitution: 0.05,
    }),
  );

  world.addContactMaterial(
    new CANNON.ContactMaterial(ballMaterial, metalMaterial, {
      friction: 0.2,
      restitution: 0.65,
    }),
  );

  world.addContactMaterial(
    new CANNON.ContactMaterial(ballMaterial, woodMaterial, {
      friction: 0.5,
      restitution: 0.4,
    }),
  );
}
