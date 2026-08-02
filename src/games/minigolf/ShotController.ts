import { DragAimController } from '../../engine/DragAimController';
import type { Ball } from './Ball';
import type { SyncActor } from '../../engine/SyncActor';
import type * as THREE from 'three';

/**
 * Minigolf shot controller — DragAim with resting+not-sinking gate.
 */
export class ShotController extends DragAimController {
  constructor(ball: Ball, camera: THREE.Camera, dom: HTMLElement) {
    super(ball as SyncActor, camera, dom, {
      maxPower: 2.8,
      canAim: () => ball.isResting && !ball.isSinking,
      hitRadiusPx: Math.max(48, 0.18 * 220),
    });
  }
}
