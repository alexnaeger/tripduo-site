import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Ball } from '../Ball';

export interface Obstacle {
  readonly group: THREE.Group;
  update(dt: number, ball: Ball): void;
  dispose(scene: THREE.Scene, world: CANNON.World): void;
}
