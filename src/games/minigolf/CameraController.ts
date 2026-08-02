import * as THREE from 'three';
import { Ball } from './Ball';

/**
 * Orbit camera around the ball.
 * Desktop: Shift/right/middle drag, Q/E, wheel zoom.
 * Touch: one-finger drag orbits, pinch zooms — never scrolls the page.
 */
export class CameraController {
  private yaw = Math.PI * 0.32;
  private pitch = 0.42;
  private distance = 8.5;
  private readonly minDist = 3.5;
  private readonly maxDist = 20;
  private readonly target = new THREE.Vector3();
  private readonly desired = new THREE.Vector3();
  private rotating = false;
  private lastX = 0;
  private lastY = 0;
  private readonly keys = new Set<string>();
  private activePointerId: number | null = null;
  private pinchStartDist = 0;
  private pinchStartZoom = 0;
  private pinching = false;
  private readonly pointers = new Map<number, { x: number; y: number }>();

  /** When true, left-drag should not start orbit (shot aiming owns the gesture). */
  blockOrbit = false;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly ball: Ball,
    private readonly dom: HTMLElement,
  ) {
    this.bind();
    this.snap();
  }

  private bind(): void {
    this.dom.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.dom.addEventListener('wheel', this.onWheel, { passive: false });
    this.dom.addEventListener('contextmenu', (e) => e.preventDefault());
    this.dom.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.dom.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.dom.addEventListener('touchend', this.onTouchEnd, { passive: false });
    this.dom.addEventListener('touchcancel', this.onTouchEnd, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  dispose(): void {
    this.dom.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.dom.removeEventListener('wheel', this.onWheel);
    this.dom.removeEventListener('touchstart', this.onTouchStart);
    this.dom.removeEventListener('touchmove', this.onTouchMove);
    this.dom.removeEventListener('touchend', this.onTouchEnd);
    this.dom.removeEventListener('touchcancel', this.onTouchEnd);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  private isTouch(e: PointerEvent): boolean {
    return e.pointerType === 'touch';
  }

  private onDown = (e: PointerEvent): void => {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Pinch takes over when a second touch lands.
    if (this.isTouch(e) && this.pointers.size >= 2) {
      this.rotating = false;
      this.pinching = true;
      this.pinchStartDist = this.pointerDistance();
      this.pinchStartZoom = this.distance;
      return;
    }

    if (this.blockOrbit) return;

    // Left / touch / right / middle / Shift all orbit when not aiming at the ball.
    const orbitButton = e.button === 0 || e.button === 1 || e.button === 2;
    if (!orbitButton) return;

    this.rotating = true;
    this.activePointerId = e.pointerId;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.dom.setPointerCapture?.(e.pointerId);
  };

  private onMove = (e: PointerEvent): void => {
    if (this.pointers.has(e.pointerId)) {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (this.pinching && this.pointers.size >= 2) {
      const dist = this.pointerDistance();
      if (this.pinchStartDist > 0) {
        const scale = this.pinchStartDist / Math.max(dist, 1);
        this.distance = THREE.MathUtils.clamp(
          this.pinchStartZoom * scale,
          this.minDist,
          this.maxDist,
        );
      }
      return;
    }

    if (!this.rotating || this.activePointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.yaw -= dx * 0.0055;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045, 0.12, 1.15);
  };

  private onUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    if (this.activePointerId === e.pointerId) {
      this.rotating = false;
      this.activePointerId = null;
    }
    if (this.pointers.size < 2) {
      this.pinching = false;
      this.pinchStartDist = 0;
    }
    // Resume orbit with remaining touch if not aiming.
    if (this.isTouch(e) && this.pointers.size === 1 && !this.blockOrbit && !this.pinching) {
      const [id, pos] = [...this.pointers.entries()][0]!;
      this.rotating = true;
      this.activePointerId = id;
      this.lastX = pos.x;
      this.lastY = pos.y;
    }
  };

  private pointerDistance(): number {
    const pts = [...this.pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
  }

  private onTouchStart = (e: TouchEvent): void => {
    e.preventDefault();
  };

  private onTouchMove = (e: TouchEvent): void => {
    e.preventDefault();
  };

  private onTouchEnd = (e: TouchEvent): void => {
    e.preventDefault();
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.distance = THREE.MathUtils.clamp(
      this.distance + e.deltaY * 0.01,
      this.minDist,
      this.maxDist,
    );
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.key.toLowerCase());
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  snap(): void {
    this.target.copy(this.ball.mesh.position);
    this.apply(1);
  }

  update(dt: number): void {
    if (this.keys.has('q') || this.keys.has('arrowleft')) this.yaw += 1.4 * dt;
    if (this.keys.has('e') || this.keys.has('arrowright')) this.yaw -= 1.4 * dt;
    if (this.keys.has('arrowup')) this.pitch = THREE.MathUtils.clamp(this.pitch - 0.9 * dt, 0.12, 1.15);
    if (this.keys.has('arrowdown')) this.pitch = THREE.MathUtils.clamp(this.pitch + 0.9 * dt, 0.12, 1.15);

    this.target.lerp(this.ball.mesh.position, 1 - Math.exp(-6 * dt));
    this.apply(1 - Math.exp(-8 * dt));
  }

  private apply(follow: number): void {
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch),
    ).multiplyScalar(this.distance);

    this.desired.copy(this.target).add(offset);
    this.camera.position.lerp(this.desired, follow);
    this.camera.lookAt(this.target.x, this.target.y + 0.35, this.target.z);
  }
}
