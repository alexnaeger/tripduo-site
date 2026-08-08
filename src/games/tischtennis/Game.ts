import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import {
  GameRuntime,
  PhysicsWorld,
  LevelKit,
  SyncActor,
  registerContactMaterials,
  disposeSceneResources,
  type TripDuoGame,
} from '../../engine';

const ballMat = new CANNON.Material('tt-ball');
const tableMat = new CANNON.Material('tt-table');
const paddleMat = new CANNON.Material('tt-paddle');
const netMat = new CANNON.Material('tt-net');

const TABLE_L = 5.5;
const TABLE_W = 3.0;
const TABLE_Y = 0.78;
const TABLE_T = 0.08;
const BALL_R = 0.07;
const WIN_SCORE = 5;

function makeBall(scene: THREE.Scene, world: CANNON.World): SyncActor {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 24, 18),
    new THREE.MeshStandardMaterial({
      color: 0xff9a3d,
      emissive: 0x662200,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );
  mesh.castShadow = true;
  const body = new CANNON.Body({
    mass: 0.0027,
    shape: new CANNON.Sphere(BALL_R),
    material: ballMat,
    linearDamping: 0.12,
    angularDamping: 0.18,
    allowSleep: false,
  });
  return new SyncActor({ mesh, body, scene, world, restSpeed: 0.05 });
}

function makePaddle(
  scene: THREE.Scene,
  world: CANNON.World,
  color: number,
): { mesh: THREE.Group; body: CANNON.Body } {
  const group = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.38),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55 }),
  );
  blade.castShadow = true;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.7 }),
  );
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.28;
  group.add(blade, handle);
  scene.add(group);

  const body = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    material: paddleMat,
  });
  body.addShape(new CANNON.Box(new CANNON.Vec3(0.16, 0.02, 0.19)));
  world.addBody(body);
  return { mesh: group, body };
}

/**
 * Tischtennis — 3D rally on the shared TripDuo engine.
 * Player paddle follows pointer; simple AI opponent; first to WIN_SCORE.
 */
export class Game implements TripDuoGame {
  private readonly runtime: GameRuntime;
  private readonly physics: PhysicsWorld;
  private readonly kit: LevelKit;
  private readonly ball: SyncActor;
  private readonly player: { mesh: THREE.Group; body: CANNON.Body };
  private readonly ai: { mesh: THREE.Group; body: CANNON.Body };

  private readonly titleEl: HTMLElement;
  private readonly startBtn: HTMLButtonElement;
  private readonly overlayEl: HTMLElement;
  private readonly overlayBody: HTMLElement;
  private readonly overlayBtn: HTMLButtonElement;
  private readonly scoreYouEl: HTMLElement;
  private readonly scoreAiEl: HTMLElement;
  private readonly hintEl: HTMLElement;

  private running = false;
  private disposed = false;
  private serveToPlayer = true;
  private scoreYou = 0;
  private scoreAi = 0;
  private cooldown = 0;
  private pointer = new THREE.Vector2(0, 0);
  private readonly paddleTarget = new THREE.Vector3(0, TABLE_Y + 0.12, TABLE_L * 0.32);
  private readonly aiTarget = new THREE.Vector3(0, TABLE_Y + 0.12, -TABLE_L * 0.32);
  private readonly ndc = new THREE.Vector2();
  private readonly raycaster = new THREE.Raycaster();
  private readonly tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_Y);
  private readonly hitPoint = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.titleEl = document.getElementById('tt-title')!;
    this.startBtn = document.getElementById('tt-start') as HTMLButtonElement;
    this.overlayEl = document.getElementById('tt-overlay')!;
    this.overlayBody = document.getElementById('tt-overlay-body')!;
    this.overlayBtn = document.getElementById('tt-overlay-btn') as HTMLButtonElement;
    this.scoreYouEl = document.getElementById('tt-score-you')!;
    this.scoreAiEl = document.getElementById('tt-score-ai')!;
    this.hintEl = document.getElementById('tt-hint')!;

    this.runtime = new GameRuntime(canvas, {
      fov: 50,
      background: 0x1a2a32,
      fogNear: 14,
      fogFar: 42,
      onTick: (dt) => this.tick(dt),
    });
    this.physics = new PhysicsWorld({ gravity: new CANNON.Vec3(0, -12, 0) });
    registerContactMaterials(this.physics, [
      { a: ballMat, b: tableMat, friction: 0.35, restitution: 0.82 },
      { a: ballMat, b: paddleMat, friction: 0.55, restitution: 0.72 },
      { a: ballMat, b: netMat, friction: 0.4, restitution: 0.2 },
    ]);

    this.setupRoom();
    this.kit = new LevelKit(this.runtime.scene, this.physics.world);

    // Table top
    this.kit.addStaticBox(0, TABLE_Y, 0, TABLE_W, TABLE_T, TABLE_L, {
      color: 0x1f6b4f,
      roughness: 0.55,
      material: tableMat,
    });
    // Center line
    {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.01, TABLE_L * 0.98),
        new THREE.MeshStandardMaterial({ color: 0xf2f5f3, roughness: 0.8 }),
      );
      line.position.set(0, TABLE_Y + TABLE_T / 2 + 0.005, 0);
      this.runtime.scene.add(line);
    }
    // Side lines
    for (const x of [-TABLE_W / 2 + 0.04, TABLE_W / 2 - 0.04]) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.01, TABLE_L * 0.98),
        new THREE.MeshStandardMaterial({ color: 0xf2f5f3, roughness: 0.8 }),
      );
      line.position.set(x, TABLE_Y + TABLE_T / 2 + 0.005, 0);
      this.runtime.scene.add(line);
    }

    // Net
    this.kit.addStaticBox(0, TABLE_Y + 0.16, 0, TABLE_W + 0.25, 0.28, 0.03, {
      color: 0xdfe6ea,
      roughness: 0.7,
      material: netMat,
      castShadow: false,
    });

    // Legs (visual only via kit wood)
    for (const [x, z] of [
      [-1.1, -2.2],
      [1.1, -2.2],
      [-1.1, 2.2],
      [1.1, 2.2],
    ] as const) {
      this.kit.addStaticBox(x, TABLE_Y / 2, z, 0.12, TABLE_Y, 0.12, {
        color: 0x4a3728,
        roughness: 0.85,
      });
    }

    this.kit.addGroundPlane(-2);

    this.ball = makeBall(this.runtime.scene, this.physics.world);
    this.player = makePaddle(this.runtime.scene, this.physics.world, 0xd64545);
    this.ai = makePaddle(this.runtime.scene, this.physics.world, 0x3d7ea6);
    this.ai.mesh.rotation.y = Math.PI;

    this.placeCamera();
    this.resetRally(true);

    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('keydown', this.onKey);

    this.startBtn.onclick = () => {
      this.titleEl.hidden = true;
      this.running = true;
      this.serve();
    };
    this.overlayBtn.onclick = () => {
      this.overlayEl.hidden = true;
      this.scoreYou = 0;
      this.scoreAi = 0;
      this.updateScore();
      this.running = true;
      this.serveToPlayer = true;
      this.serve();
    };
  }

  private setupRoom(): void {
    const hemi = new THREE.HemisphereLight(0xfff2e0, 0x1a3038, 0.85);
    this.runtime.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5e6, 1.15);
    sun.position.set(4, 10, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    this.runtime.scene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 40),
      new THREE.MeshStandardMaterial({ color: 0x24343c, roughness: 0.95 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    this.runtime.scene.add(floor);
  }

  private placeCamera(): void {
    const cam = this.runtime.camera;
    cam.position.set(0, 2.35, 4.6);
    cam.lookAt(0, TABLE_Y + 0.1, 0.2);
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.runtime.canvas.getBoundingClientRect();
    this.pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.ndc.copy(this.pointer);
    this.raycaster.setFromCamera(this.ndc, this.runtime.camera);
    if (this.raycaster.ray.intersectPlane(this.tablePlane, this.hitPoint)) {
      const x = THREE.MathUtils.clamp(this.hitPoint.x, -TABLE_W * 0.42, TABLE_W * 0.42);
      const z = THREE.MathUtils.clamp(this.hitPoint.z, TABLE_L * 0.08, TABLE_L * 0.46);
      this.paddleTarget.set(x, TABLE_Y + 0.14, z);
    }
  };

  private onPointerDown = (): void => {
    if (!this.running || this.cooldown > 0) return;
    // Tap to serve if ball is waiting near player
    if (this.ball.isResting && this.serveToPlayer) this.serve();
  };

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'r' || e.key === 'R') {
      this.serve();
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (this.running) this.serve();
    }
  };

  private updateScore(): void {
    this.scoreYouEl.textContent = String(this.scoreYou);
    this.scoreAiEl.textContent = String(this.scoreAi);
  }

  private resetRally(toPlayer: boolean): void {
    this.serveToPlayer = toPlayer;
    this.ball.body.velocity.set(0, 0, 0);
    this.ball.body.angularVelocity.set(0, 0, 0);
    if (toPlayer) {
      this.ball.setSpawn(0.15, TABLE_Y + 0.35, TABLE_L * 0.28);
    } else {
      this.ball.setSpawn(-0.1, TABLE_Y + 0.35, -TABLE_L * 0.28);
    }
    this.cooldown = 0.35;
  }

  private serve(): void {
    this.resetRally(this.serveToPlayer);
    const dirZ = this.serveToPlayer ? -1 : 1;
    this.ball.body.wakeUp();
    this.ball.body.velocity.set(
      (Math.random() - 0.5) * 1.2,
      1.6,
      dirZ * (4.2 + Math.random() * 0.6),
    );
    this.cooldown = 0.2;
    this.hintEl.textContent =
      'Schläger mit Zeiger bewegen · Antippen/Leertaste Aufschlag · R Reset';
  }

  private pointTo(winner: 'you' | 'ai'): void {
    if (winner === 'you') this.scoreYou += 1;
    else this.scoreAi += 1;
    this.updateScore();
    this.serveToPlayer = winner === 'ai'; // loser serves next (simplified: winner receives)
    this.cooldown = 0.8;

    if (this.scoreYou >= WIN_SCORE || this.scoreAi >= WIN_SCORE) {
      this.running = false;
      const youWin = this.scoreYou > this.scoreAi;
      this.overlayBody.textContent = youWin
        ? `Sieg! ${this.scoreYou}:${this.scoreAi}`
        : `KI gewinnt ${this.scoreAi}:${this.scoreYou}`;
      this.overlayEl.hidden = false;
      return;
    }

    window.setTimeout(() => {
      if (!this.disposed && this.running) this.serve();
    }, 700);
  }

  start(): void {
    this.overlayEl.hidden = true;
    this.titleEl.hidden = false;
    this.running = false;
    this.scoreYou = 0;
    this.scoreAi = 0;
    this.updateScore();
    this.runtime.startLoop();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.runtime.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.runtime.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('keydown', this.onKey);
    // Must run before anything below removes objects from the scene graph —
    // disposeSceneResources() can only find and free geometries/materials
    // that are still attached when it traverses.
    disposeSceneResources(this.runtime.scene);
    this.physics.removeBody(this.player.body);
    this.physics.removeBody(this.ai.body);
    this.runtime.scene.remove(this.player.mesh);
    this.runtime.scene.remove(this.ai.mesh);
    this.ball.dispose();
    this.kit.dispose();
    this.runtime.dispose();
    this.titleEl.hidden = true;
    this.overlayEl.hidden = true;
  }

  private tick(dt: number): void {
    if (this.disposed) return;

    // Smooth player paddle
    this.player.mesh.position.lerp(this.paddleTarget, 1 - Math.exp(-18 * dt));
    this.player.body.position.set(
      this.player.mesh.position.x,
      this.player.mesh.position.y,
      this.player.mesh.position.z,
    );
    this.player.body.velocity.set(0, 0, 0);

    if (this.running) {
      this.physics.step(dt);
      this.ball.sync();

      // AI tracks ball on its half
      const bx = this.ball.mesh.position.x;
      const bz = this.ball.mesh.position.z;
      const wantX = THREE.MathUtils.clamp(bx * 0.92, -TABLE_W * 0.4, TABLE_W * 0.4);
      const wantZ = THREE.MathUtils.clamp(
        Math.min(bz, -TABLE_L * 0.12),
        -TABLE_L * 0.46,
        -TABLE_L * 0.1,
      );
      this.aiTarget.set(wantX, TABLE_Y + 0.14, wantZ);
      this.ai.mesh.position.lerp(this.aiTarget, 1 - Math.exp(-7 * dt));
      this.ai.body.position.set(
        this.ai.mesh.position.x,
        this.ai.mesh.position.y,
        this.ai.mesh.position.z,
      );

      // Extra punch when ball near paddle (feel)
      this.boostIfNearPaddle(this.player, -1);
      this.boostIfNearPaddle(this.ai, 1);

      if (this.cooldown > 0) {
        this.cooldown -= dt;
      } else {
        this.checkScore();
      }
    }
  }

  private boostIfNearPaddle(
    paddle: { mesh: THREE.Group; body: CANNON.Body },
    towardZ: number,
  ): void {
    const d = this.ball.mesh.position.distanceTo(paddle.mesh.position);
    if (d > 0.28) return;
    const relZ = this.ball.body.velocity.z * towardZ;
    if (relZ > 0.5) return; // already going away
    const push = 3.8;
    this.ball.body.velocity.z = towardZ * Math.max(3.5, Math.abs(this.ball.body.velocity.z) * 0.35 + push);
    this.ball.body.velocity.y = Math.max(1.2, this.ball.body.velocity.y * 0.5 + 1.4);
    this.ball.body.velocity.x += (this.ball.mesh.position.x - paddle.mesh.position.x) * 4;
    this.ball.body.wakeUp();
  }

  private checkScore(): void {
    const p = this.ball.body.position;
    // Past ends
    if (p.z > TABLE_L * 0.55) {
      this.pointTo('ai');
      return;
    }
    if (p.z < -TABLE_L * 0.55) {
      this.pointTo('you');
      return;
    }
    // Floor / too low beside table
    if (p.y < TABLE_Y - 0.35) {
      if (p.z > 0) this.pointTo('ai');
      else this.pointTo('you');
    }
  }
}
