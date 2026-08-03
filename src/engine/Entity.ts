import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { SyncActor } from './SyncActor';

/** Shared entity contract for obstacles, hazards, movers. */
export interface Entity {
  readonly group: THREE.Group;
  update(dt: number, actors: SyncActor[]): void;
  dispose(scene: THREE.Scene, world: CANNON.World): void;
}
