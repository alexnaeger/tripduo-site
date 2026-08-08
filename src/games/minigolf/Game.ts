import * as THREE from 'three';
import {
  GameRuntime,
  PhysicsWorld,
  OrbitFollowCamera,
  disposeSceneResources,
  type TripDuoGame,
} from '../../engine';
import { Ball } from './Ball';
import { ShotController } from './ShotController';
import { CourseBuilder, type CourseData } from './CourseBuilder';
import { createContactMaterials } from './materials';
import { UI } from './UI';
import { WaterHazard } from './obstacles/WaterHazard';

/** Minigolf session built on the shared TripDuo engine. */
export class Game implements TripDuoGame {
  private readonly runtime: GameRuntime;
  private readonly physics: PhysicsWorld;
  private readonly ui = new UI();

  private ball!: Ball;
  private shot!: ShotController;
  private cam!: OrbitFollowCamera;
  private course!: CourseData;
  private builder!: CourseBuilder;

  private strokes = 0;
  private running = false;
  private waitingForRest = false;
  private completePending = false;
  private fallCheck = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.runtime = new GameRuntime(canvas, {
      onTick: (dt) => this.tick(dt),
    });
    this.physics = new PhysicsWorld();
    createContactMaterials(this.physics);

    this.setupEnvironment();
    this.builder = new CourseBuilder(this.runtime.scene, this.physics.world);
    this.course = this.builder.buildHole1();

    this.ball = new Ball(this.runtime.scene, this.physics.world, 0xf7fbff);
    this.ball.setSpawn(this.course.spawn.x, this.course.spawn.y, this.course.spawn.z);

    this.shot = new ShotController(this.ball, this.runtime.camera, canvas);
    this.runtime.scene.add(this.shot.aimLine);
    this.cam = new OrbitFollowCamera(this.runtime.camera, this.ball.mesh, canvas);

    this.wireEvents();
    this.ui.setHole(1, this.course.par);
    this.ui.setStrokes(0);

    window.addEventListener('keydown', this.onKey);
  }

  private setupEnvironment(): void {
    this.runtime.setupOutdoorLighting();

    const hillMat = new THREE.MeshStandardMaterial({ color: 0x2f8f5b, roughness: 1 });
    for (const [x, z, s] of [
      [-18, -10, 8],
      [20, -22, 10],
      [-14, -30, 7],
      [16, 4, 6],
      [8, -36, 9],
    ] as const) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 14), hillMat);
      hill.position.set(x, -s * 0.55, z);
      hill.scale.y = 0.45;
      hill.receiveShadow = true;
      this.runtime.scene.add(hill);
    }
  }

  private wireEvents(): void {
    this.ui.onStart = () => {
      this.running = true;
      this.cam.snap();
    };

    this.ui.onContinue = () => {
      this.resetHole();
    };

    this.shot.onShot = (dir, power) => {
      if (!this.running || this.completePending) return;
      this.ball.applyImpulse(dir, power);
      this.strokes += 1;
      this.ui.setStrokes(this.strokes);
      this.waitingForRest = true;
    };

    this.shot.onAimChange = (power, active) => {
      this.ui.setAim(power, active);
    };

    this.shot.onAiming = (active) => {
      this.cam.blockOrbit = active;
    };

    this.course.hole.onComplete = () => {
      this.completePending = true;
      window.setTimeout(() => {
        this.ui.showComplete(this.strokes, this.course.par);
      }, 600);
    };

    for (const o of this.course.obstacles) {
      if (o instanceof WaterHazard) {
        o.onSplash = () => {
          this.strokes += 1;
          this.ui.setStrokes(this.strokes);
        };
      }
    }
  }

  private resetHole(): void {
    this.strokes = 0;
    this.ui.setStrokes(0);
    this.completePending = false;
    this.waitingForRest = false;
    this.course.hole.reset();
    this.ball.setSpawn(this.course.spawn.x, this.course.spawn.y, this.course.spawn.z);
    this.cam.snap();
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === 'r' || e.key === 'R') {
      this.ball.reset();
      this.waitingForRest = false;
    }
  };

  start(): void {
    this.ui.showTitle();
    this.running = false;
    this.runtime.startLoop();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    window.removeEventListener('keydown', this.onKey);
    // Must run before anything below removes objects from the scene graph —
    // disposeSceneResources() can only find and free geometries/materials
    // that are still attached when it traverses.
    disposeSceneResources(this.runtime.scene);
    this.shot.dispose();
    this.cam.dispose();
    this.ui.dispose();
    this.builder.dispose(this.course);
    this.ball.dispose();
    this.runtime.scene.remove(this.shot.aimLine);
    this.runtime.dispose();
  }

  private tick(dt: number): void {
    if (this.disposed) return;

    if (this.running) {
      this.physics.step(dt);

      const actors = [this.ball];
      for (const o of this.course.obstacles) {
        o.update(dt, actors);
      }
      this.course.hole.update(this.ball);
      this.ball.sync(dt);

      this.fallCheck += dt;
      if (this.fallCheck > 0.2) {
        this.fallCheck = 0;
        if (this.ball.body.position.y < -4) {
          this.strokes += 1;
          this.ui.setStrokes(this.strokes);
          this.ball.respawnWithPenalty();
        }
      }

      if (this.waitingForRest && this.ball.isResting && !this.completePending) {
        this.waitingForRest = false;
      }
    }

    this.cam.update(dt);
  }
}
