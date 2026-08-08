import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import {
  GameRuntime,
  PhysicsWorld,
  OrbitFollowCamera,
  DragAimController,
  LevelKit,
  SyncActor,
  registerContactMaterials,
  disposeSceneResources,
  type TripDuoGame,
} from '../../engine';

const ballMat = new CANNON.Material('boule-ball');
const groundMat = new CANNON.Material('boule-ground');
const woodMat = new CANNON.Material('boule-wood');

function makeBall(
  scene: THREE.Scene,
  world: CANNON.World,
  color: number,
  radius: number,
  mass: number,
): SyncActor {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20),
    new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 }),
  );
  mesh.castShadow = true;
  const body = new CANNON.Body({
    mass,
    shape: new CANNON.Sphere(radius),
    material: ballMat,
    linearDamping: 0.35,
    angularDamping: 0.4,
    allowSleep: true,
    sleepSpeedLimit: 0.1,
    sleepTimeLimit: 0.3,
  });
  return new SyncActor({ mesh, body, scene, world, restSpeed: 0.1 });
}

/**
 * Boule — second TripDuo game on the shared engine.
 * Aim the silver boule close to the jack (cochonnet).
 */
export class Game implements TripDuoGame {
  private readonly runtime: GameRuntime;
  private readonly physics: PhysicsWorld;
  private readonly kit: LevelKit;
  private readonly jack: SyncActor;
  private readonly boule: SyncActor;
  private readonly cam: OrbitFollowCamera;
  private readonly aim: DragAimController;

  private readonly titleEl: HTMLElement;
  private readonly startBtn: HTMLButtonElement;
  private readonly overlayEl: HTMLElement;
  private readonly overlayBody: HTMLElement;
  private readonly overlayBtn: HTMLButtonElement;
  private readonly scoreEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private readonly aimPower: HTMLElement;
  private readonly powerFill: HTMLElement;
  private readonly powerLabel: HTMLElement;

  private running = false;
  private shots = 0;
  private waiting = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.titleEl = document.getElementById('boule-title')!;
    this.startBtn = document.getElementById('boule-start') as HTMLButtonElement;
    this.overlayEl = document.getElementById('boule-overlay')!;
    this.overlayBody = document.getElementById('boule-overlay-body')!;
    this.overlayBtn = document.getElementById('boule-overlay-btn') as HTMLButtonElement;
    this.scoreEl = document.getElementById('boule-score')!;
    this.hintEl = document.getElementById('boule-hint')!;
    this.aimPower = document.getElementById('boule-aim-power')!;
    this.powerFill = document.getElementById('boule-power-fill')!;
    this.powerLabel = document.getElementById('boule-power-label')!;

    this.runtime = new GameRuntime(canvas, {
      background: 0x87b8a0,
      fogNear: 20,
      fogFar: 60,
      onTick: (dt) => this.tick(dt),
    });
    this.physics = new PhysicsWorld({ gravity: new CANNON.Vec3(0, -16, 0) });
    registerContactMaterials(this.physics, [
      { a: ballMat, b: groundMat, friction: 0.55, restitution: 0.2 },
      { a: ballMat, b: woodMat, friction: 0.4, restitution: 0.35 },
      { a: ballMat, b: ballMat, friction: 0.3, restitution: 0.45 },
    ]);

    this.runtime.setupOutdoorLighting({
      groundColor: 0x3d8f5a,
      hemiGround: 0x3a6b4a,
      groundRadius: 28,
    });

    this.kit = new LevelKit(this.runtime.scene, this.physics.world);
    // Playing court
    this.kit.addStaticBox(0, -0.12, -2, 8, 0.24, 14, {
      color: 0x4caf70,
      material: groundMat,
      roughness: 0.95,
    });
    // Borders
    this.kit.addStaticBox(-4.1, 0.2, -2, 0.2, 0.4, 14, { color: 0x8b5a2b, material: woodMat });
    this.kit.addStaticBox(4.1, 0.2, -2, 0.2, 0.4, 14, { color: 0x8b5a2b, material: woodMat });
    this.kit.addStaticBox(0, 0.2, 5.1, 8.4, 0.4, 0.2, { color: 0x8b5a2b, material: woodMat });
    this.kit.addStaticBox(0, 0.2, -9.1, 8.4, 0.4, 0.2, { color: 0x8b5a2b, material: woodMat });
    this.kit.addGroundPlane(-6);

    this.jack = makeBall(this.runtime.scene, this.physics.world, 0xf0e6c8, 0.12, 0.02);
    this.jack.setSpawn(0.4, 0.25, -6.5);

    this.boule = makeBall(this.runtime.scene, this.physics.world, 0xc0c8d0, 0.22, 0.08);
    this.boule.setSpawn(0, 0.35, 3.2);

    this.cam = new OrbitFollowCamera(this.runtime.camera, this.boule.mesh, canvas, {
      yaw: Math.PI * 0.08,
      pitch: 0.48,
      distance: 9,
    });

    this.aim = new DragAimController(this.boule, this.runtime.camera, canvas, {
      maxPower: 3.2,
      canAim: () => this.running && this.boule.isResting && this.jack.isResting,
    });
    this.runtime.scene.add(this.aim.aimLine);

    this.aim.onAiming = (active) => {
      this.cam.blockOrbit = active;
    };
    this.aim.onAimChange = (power, active) => {
      this.aimPower.hidden = !active;
      const pct = Math.round(power * 100);
      this.powerFill.style.width = `${pct}%`;
      this.powerLabel.textContent = `${pct}%`;
    };
    this.aim.onShot = (dir, power) => {
      this.boule.applyImpulse(dir, power);
      this.shots += 1;
      this.scoreEl.textContent = String(this.shots);
      this.waiting = true;
    };

    this.startBtn.onclick = () => {
      this.titleEl.hidden = true;
      this.running = true;
      this.cam.snap();
    };
    this.overlayBtn.onclick = () => {
      this.overlayEl.hidden = true;
      this.resetRound();
    };

    window.addEventListener('keydown', this.onKey);
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'r' || e.key === 'R') this.resetRound();
  };

  private resetRound(): void {
    this.shots = 0;
    this.scoreEl.textContent = '0';
    this.waiting = false;
    this.jack.setSpawn(0.4, 0.25, -6.5);
    this.boule.setSpawn(0, 0.35, 3.2);
    this.cam.setFollowTarget(this.boule.mesh);
    this.cam.snap();
    this.hintEl.textContent =
      'Boule zum Jack ziehen · Ziehen dreht die 3D-Kamera · Pinch/Scroll zoomen · R Reset';
  }

  private finishRound(): void {
    const dist = this.boule.mesh.position.distanceTo(this.jack.mesh.position);
    this.overlayBody.textContent = `Abstand zum Jack: ${dist.toFixed(2)} m · ${this.shots} Wurf${this.shots === 1 ? '' : 'e'}`;
    this.overlayEl.hidden = false;
    this.waiting = false;
  }

  start(): void {
    this.overlayEl.hidden = true;
    this.aimPower.hidden = true;
    this.titleEl.hidden = false;
    this.running = false;
    this.scoreEl.textContent = '0';
    this.runtime.startLoop();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('keydown', this.onKey);
    // Must run before anything below removes objects from the scene graph —
    // disposeSceneResources() can only find and free geometries/materials
    // that are still attached when it traverses.
    disposeSceneResources(this.runtime.scene);
    this.aim.dispose();
    this.cam.dispose();
    this.boule.dispose();
    this.jack.dispose();
    this.kit.dispose();
    this.runtime.scene.remove(this.aim.aimLine);
    this.runtime.dispose();
    this.titleEl.hidden = true;
    this.overlayEl.hidden = true;
    this.aimPower.hidden = true;
  }

  private tick(dt: number): void {
    if (this.disposed) return;
    if (this.running) {
      this.physics.step(dt);
      this.jack.sync();
      this.boule.sync();

      if (this.waiting && this.boule.isResting && this.jack.isResting) {
        this.waiting = false;
        this.finishRound();
      }
    }
    this.cam.update(dt);
  }
}
