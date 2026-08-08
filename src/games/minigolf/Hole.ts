import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Ball } from './Ball';

const CUP_RADIUS = 0.28;
// Must stay comfortably above the *minimum possible* shot speed, or short
// putts can never sink: ShotController's weakest registered shot is power
// ~0.05 (DragAimController only fires onShot above that), giving an impulse
// of 0.05 * maxPower(2.8) = 0.14, and Ball's mass is 0.045, so
// impulse/mass ≈ 3.1 m/s the instant the ball launches — already above the
// old threshold of 2.4, before any rolling friction/damping had a chance to
// slow it down. That made a soft, close-range tap-in effectively
// impossible (the ball was always "too fast" right out of the shot), which
// is likely why players/testers struggled to ever finish the hole.
const MAX_ENTER_SPEED = 4.5;

export class Hole {
  readonly mesh: THREE.Group;
  readonly trigger: CANNON.Body;
  private completed = false;

  onComplete: (() => void) | null = null;

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    readonly position: THREE.Vector3,
  ) {
    this.mesh = new THREE.Group();
    this.mesh.position.copy(position);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(CUP_RADIUS, 0.04, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    rim.castShadow = true;
    this.mesh.add(rim);

    const cup = new THREE.Mesh(
      new THREE.CircleGeometry(CUP_RADIUS * 0.95, 28),
      new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 1 }),
    );
    cup.rotation.x = -Math.PI / 2;
    cup.position.y = 0.01;
    this.mesh.add(cup);

    const flagPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8e8e8 }),
    );
    flagPole.position.set(CUP_RADIUS + 0.08, 0.55, 0);
    this.mesh.add(flagPole);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0xff6b2c,
        side: THREE.DoubleSide,
        roughness: 0.6,
      }),
    );
    flag.position.set(CUP_RADIUS + 0.3, 1.0, 0);
    this.mesh.add(flag);

    scene.add(this.mesh);

    this.trigger = new CANNON.Body({
      mass: 0,
      isTrigger: true,
      type: CANNON.Body.STATIC,
    });
    this.trigger.addShape(new CANNON.Cylinder(CUP_RADIUS, CUP_RADIUS, 0.35, 12));
    this.trigger.position.set(position.x, position.y + 0.1, position.z);
    world.addBody(this.trigger);
  }

  reset(): void {
    this.completed = false;
  }

  update(ball: Ball): void {
    if (this.completed || ball.isSinking) return;

    const dx = ball.body.position.x - this.position.x;
    const dz = ball.body.position.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    const near = dist < CUP_RADIUS * 0.95;
    const slow = ball.speed < MAX_ENTER_SPEED;

    if (near && slow) {
      this.completed = true;
      ball.startSink();
      this.onComplete?.();
    }
  }
}
