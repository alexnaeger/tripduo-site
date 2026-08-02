import * as THREE from 'three';
import { Ball, BALL_RADIUS } from './Ball';

const MAX_POWER = 2.8;
const MIN_DRAG_PX = 8;
const MAX_DRAG_PX = 180;

export class ShotController {
  private aiming = false;
  private pointerDown = false;
  private start = new THREE.Vector2();
  private current = new THREE.Vector2();
  private power = 0;
  private direction = new THREE.Vector3(0, 0, -1);
  private activePointerId: number | null = null;

  /** Thick aim indicator (more visible than a 1px line). */
  readonly aimLine: THREE.Group;
  private readonly aimShaft: THREE.Mesh;
  private readonly aimHead: THREE.Mesh;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  onShot: ((direction: THREE.Vector3, power: number) => void) | null = null;
  onAimChange: ((power: number, active: boolean) => void) | null = null;
  /** Called when aiming starts/stops so the camera can yield the gesture. */
  onAiming: ((active: boolean) => void) | null = null;

  constructor(
    private readonly ball: Ball,
    private readonly camera: THREE.Camera,
    private readonly dom: HTMLElement,
  ) {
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

  private canShoot(): boolean {
    return this.ball.isResting && !this.ball.isSinking;
  }

  private pointerNearBall(e: PointerEvent): boolean {
    const rect = this.dom.getBoundingClientRect();
    this.ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.raycaster.params.Mesh = { threshold: 0.2 };
    const hits = this.raycaster.intersectObject(this.ball.mesh, false);
    if (hits.length > 0) return true;

    // Screen-space proximity fallback for small ball / distant camera.
    const ballPos = this.ball.mesh.position.clone().project(this.camera);
    const dx = ((ballPos.x + 1) / 2) * rect.width - (e.clientX - rect.left);
    const dy = ((-ballPos.y + 1) / 2) * rect.height - (e.clientY - rect.top);
    return Math.hypot(dx, dy) < Math.max(48, BALL_RADIUS * 220);
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || e.shiftKey || !this.canShoot()) return;
    if (!this.pointerNearBall(e)) return;

    // Don't start a shot while a multi-touch pinch/orbit is active.
    if (e.pointerType === 'touch' && (e as PointerEvent & { isPrimary?: boolean }).isPrimary === false) {
      return;
    }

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
    if (drag >= MIN_DRAG_PX && this.power > 0.05) {
      this.onShot?.(this.direction.clone(), this.power * MAX_POWER);
    }

    this.aiming = false;
    this.aimLine.visible = false;
    this.power = 0;
    this.onAimChange?.(0, false);
  };

  private updateAimVisual(): void {
    const dragVec = new THREE.Vector2().subVectors(this.start, this.current);
    const drag = Math.min(MAX_DRAG_PX, dragVec.length());
    this.power = drag / MAX_DRAG_PX;

    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    camDir.y = 0;
    if (camDir.lengthSq() < 1e-6) camDir.set(0, 0, -1);
    else camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();

    const ndx = dragVec.x / MAX_DRAG_PX;
    const ndy = -dragVec.y / MAX_DRAG_PX;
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
    const origin = this.ball.mesh.position.clone();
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
