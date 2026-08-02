import * as CANNON from 'cannon-es';
import { registerContactMaterials, type PhysicsWorld } from '../../engine/PhysicsWorld';

/** Shared physics materials for surfaces and the ball. */
export const ballMaterial = new CANNON.Material('ball');
export const fairwayMaterial = new CANNON.Material('fairway');
export const iceMaterial = new CANNON.Material('ice');
export const sandMaterial = new CANNON.Material('sand');
export const metalMaterial = new CANNON.Material('metal');
export const woodMaterial = new CANNON.Material('wood');

/** Register minigolf surface contacts. */
export function createContactMaterials(physics: PhysicsWorld): void {
  registerContactMaterials(physics, [
    { a: ballMaterial, b: fairwayMaterial, friction: 0.45, restitution: 0.35 },
    { a: ballMaterial, b: iceMaterial, friction: 0.02, restitution: 0.15 },
    { a: ballMaterial, b: sandMaterial, friction: 1.35, restitution: 0.05 },
    { a: ballMaterial, b: metalMaterial, friction: 0.2, restitution: 0.65 },
    { a: ballMaterial, b: woodMaterial, friction: 0.5, restitution: 0.4 },
  ]);
}
