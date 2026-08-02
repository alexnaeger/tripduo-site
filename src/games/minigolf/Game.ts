import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Ball } from './Ball';
import { ShotController } from './ShotController';
import { CameraController } from './CameraController';
import { CourseBuilder, type CourseData } from './CourseBuilder';
import { createContactMaterials } from './materials';
import { UI } from './UI';
import { WaterHazard } from './obstacles/WaterHazard';

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  private readonly clock = new THREE.Clock();
  private readonly ui = new UI();

  private ball!: Ball;
  private shot!: ShotController;
  private cam!: CameraController;
  private course!: CourseData;
  private builder!: CourseBuilder;

  private strokes = 0;
  private running = false;
  private waitingForRest = false;
  private completePending = false;
  private fallCheck = 0;
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Wider FOV + slightly lower near plane for a clearer 3D read.
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.08, 220);

    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;
    createContactMaterials(this.world);

    this.setupEnvironment();
    this.builder = new CourseBuilder(this.scene, this.world);
    this.course = this.builder.buildHole1();

    this.ball = new Ball(this.scene, this.world, 0xf7fbff);
    this.ball.setSpawn(this.course.spawn.x, this.course.spawn.y, this.course.spawn.z);

    this.shot = new ShotController(this.ball, this.camera, canvas);
    this.scene.add(this.shot.aimLine);
    this.cam = new CameraController(this.camera, this.ball, canvas);

    this.wireEvents();
    this.ui.setHole(1, this.course.par);
    this.ui.setStrokes(0);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKey);
    // Stop the browser from scrolling/zooming the page over the WebGL canvas.
    canvas.addEventListener('wheel', this.preventScroll, { passive: false });
    canvas.addEventListener('touchmove', this.preventScroll, { passive: false });
  }

  private preventScroll = (e: Event): void => {
    e.preventDefault();
  };

  private setupEnvironment(): void {
    this.scene.background = new THREE.Color(0x6eb4c8);
    this.scene.fog = new THREE.Fog(0x6eb4c8, 28, 85);

    const hemi = new THREE.HemisphereLight(0xfff2d6, 0x2f6b4f, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.4);
    sun.position.set(14, 24, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    sun.shadow.bias = -0.0002;
    this.scene.add(sun);

    // Ground plane under the course — gives depth cues vs. flat sky.
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(48, 48),
      new THREE.MeshStandardMaterial({ color: 0x2a7a4a, roughness: 1, metalness: 0 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.45;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Distant decorative hills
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
      this.scene.add(hill);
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

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(h, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  start(): void {
    this.ui.showTitle();
    this.running = false;
    this.clock.start();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKey);
    this.canvas.removeEventListener('wheel', this.preventScroll);
    this.canvas.removeEventListener('touchmove', this.preventScroll);
    this.shot.dispose();
    this.cam.dispose();
    this.ui.dispose();
    this.builder.dispose(this.course);
    this.world.removeBody(this.ball.body);
    this.scene.remove(this.ball.mesh);
    this.scene.remove(this.shot.aimLine);
    this.renderer.dispose();
    this.canvas.classList.remove('aiming');
  }

  private tick(): void {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.running) {
      this.world.step(1 / 60, dt, 3);

      for (const o of this.course.obstacles) {
        o.update(dt, this.ball);
      }
      this.course.hole.update(this.ball);
      this.ball.sync();

      // Fell off world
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
    this.renderer.render(this.scene, this.camera);
  }
}
