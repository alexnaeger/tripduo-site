import * as THREE from 'three';
import type { SyncActor } from './SyncActor';

export interface DragAimOptions {
  maxPower?: number;
  minDragPx?: number;
  maxDragPx?: number;
  hitRadiusPx?: number;
  canAim?: () => boolean;
}

/**
 * Drag-to-aim controller for SyncActor spheres/pucks.
 * Games wire onShot / onAiming to scoring and camera.blockOrbit.
 */
export class DragAimController {
  private aiming = false;
  private pointerDown = false;
  private start = new THREE.Vector2();
  private current = new THREE.Vector2();
  private power = 0;
  private direction = new THREE.Vector3(0, 0, -1);
  private activePointerId: number | null = null;

  readonly aimLine: THREE.Group;
  private readonly aimShaft: THREE.Mesh;
  private readonly aimHead: THREE.Mesh;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  private readonly maxPower: number;
  private readonly minDragPx: number;
  private readonly maxDragPx: number;
  private readonly hitRadiusPx: number;
  private readonly canAimFn: () => boolean;

  onShot: ((direction: THREE.Vector3, power: number) => void) | null = null;
  onAimChange: ((power: number, active: boolean) => void) | null = null;
  onAiming: ((active: boolean) => void) | null = null;

  constructor(
    private readonly actor: SyncActor,
    private readonly camera: THREE.Camera,
    private readonly dom: HTMLElement,
    options: DragAimOptions = {},
  ) {
    this.maxPower = options.maxPower ?? 2.8;
    this.minDragPx = options.minDragPx ?? 8;
    this.maxDragPx = options.maxDragPx ?? 180;
    this.hitRadiusPx = options.hitRadiusPx ?? 48;
    this.canAimFn = options.canAim ?? (() => this.actor.isResting);

    this.aimLine = new THREE.Group();
    this.aimLine.visible = false;
    this.aimLine.renderOrder = 10;

    this.aimShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xaa6600,
        emissiveIntensity: 0.55,
        depthTest: false,
        transparent: true,
        opacity: 0.95,
      }),
    );
    this.aimShaft.renderOrder = 10;

    this.aimHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.28, 12),
      new THREE.MeshStandardMaterial({
        color: 0xff6b2c,
        emissive: 0x882200,
        emissiveIntensity: 0.45,
        depthTest: false,
      }),
    );
    this.aimHead.renderOrder = 10;

    this.aimLine.add(this.aimShaft, this.aimHead);
    this.bind();
  }

  private bind(): void {
    this.dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  dispose(): void {
    this.dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }

  get isAiming(): boolean {
    return this.aiming;
  }

  private pointerNearActor(e: PointerEvent): boolean {
    const rect = this.dom.getBoundingClientRect();
    this.ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.raycaster.params.Mesh = { threshold: 0.2 };
    const hits = this.raycaster.intersectObject(this.actor.mesh, false);
    if (hits.length > 0) return true;

    const pos = this.actor.mesh.position.clone().project(this.camera);
    const dx = ((pos.x + 1) / 2) * rect.width - (e.clientX - rect.left);
    const dy = ((-pos.y + 1) / 2) * rect.height - (e.clientY - rect.top);
    return Math.hypot(dx, dy) < this.hitRadiusPx;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || e.shiftKey || !this.canAimFn()) return;
    if (!this.pointerNearActor(e)) return;
    if (e.pointerType === 'touch' && e.isPrimary === false) return;

    this.pointerDown = true;
    this.aiming = true;
    this.activePointerId = e.pointerId;
    this.start.set(e.clientX, e.clientY);
    this.current.copy(this.start);
    this.dom.classList.add('aiming');
    this.dom.setPointerCapture?.(e.pointerId);
    this.onAiming?.(true);
    this.updateAimVisual();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.pointerDown) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.current.set(e.clientX, e.clientY);
    this.updateAimVisual();
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.pointerDown) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

    this.pointerDown = false;
    this.activePointerId = null;
    this.dom.classList.remove('aiming');
    this.onAiming?.(false);

    const drag = this.start.distanceTo(this.current);
    if (drag >= this.minDragPx && this.power > 0.05) {
      this.onShot?.(this.direction.clone(), this.power * this.maxPower);
    }

    this.aiming = false;
    this.aimLine.visible = false;
    this.power = 0;
    this.onAimChange?.(0, false);
  };

  private updateAimVisual(): void {
    const dragVec = new THREE.Vector2().subVectors(this.start, this.current);
    const drag = Math.min(this.maxDragPx, dragVec.length());
    this.power = drag / this.maxDragPx;

    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    camDir.y = 0;
    if (camDir.lengthSq() < 1e-6) camDir.set(0, 0, -1);
    else camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();

    const ndx = dragVec.x / this.maxDragPx;
    const ndy = -dragVec.y / this.maxDragPx;
    this.direction
      .copy(camRight)
      .multiplyScalar(ndx)
      .addScaledVector(camDir, ndy);

    if (this.direction.lengthSq() < 0.0001) {
      this.direction.copy(camDir);
    } else {
      this.direction.normalize();
    }

    const len = 0.55 + this.power * 3.6;
    const origin = this.actor.mesh.position.clone();
    origin.y += 0.05;
    const tip = origin.clone().addScaledVector(this.direction, len);
    const mid = origin.clone().lerp(tip, 0.45);
    const shaftLen = Math.max(0.2, len - 0.28);

    this.aimShaft.position.copy(mid);
    this.aimShaft.scale.set(1, shaftLen, 1);
    this.aimShaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.direction);

    this.aimHead.position.copy(tip);
    this.aimHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.direction);

    this.aimLine.visible = this.power > 0.02;
    this.onAimChange?.(this.power, true);
  }
}
