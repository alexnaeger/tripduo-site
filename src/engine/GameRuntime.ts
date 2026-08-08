import * as THREE from 'three';
import { disposeSceneResources } from './dispose';

export interface GameRuntimeOptions {
  fov?: number;
  near?: number;
  far?: number;
  exposure?: number;
  background?: number;
  fogNear?: number;
  fogFar?: number;
  /** Called each frame after dt is computed. Return false to skip rendering. */
  onTick?: (dt: number) => void;
}

/**
 * Shared Three.js session: renderer, scene, camera, clock, resize, loop.
 * Games add content to `scene` and drive logic via `onTick` or subclass hooks.
 */
export class GameRuntime {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly clock = new THREE.Clock();

  private disposed = false;
  private readonly onTick: ((dt: number) => void) | null;
  private readonly preventScroll = (e: Event): void => {
    e.preventDefault();
  };

  constructor(
    readonly canvas: HTMLCanvasElement,
    options: GameRuntimeOptions = {},
  ) {
    const {
      fov = 60,
      near = 0.08,
      far = 220,
      exposure = 1.08,
      background = 0x6eb4c8,
      fogNear = 28,
      fogFar = 85,
      onTick = null,
    } = options;

    this.onTick = onTick;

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
    this.renderer.toneMappingExposure = exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(
      fov,
      window.innerWidth / Math.max(window.innerHeight, 1),
      near,
      far,
    );

    this.scene.background = new THREE.Color(background);
    this.scene.fog = new THREE.Fog(background, fogNear, fogFar);

    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('wheel', this.preventScroll, { passive: false });
    canvas.addEventListener('touchmove', this.preventScroll, { passive: false });
  }

  /** Default outdoor lighting + optional ground disc used by outdoor minigames. */
  setupOutdoorLighting(opts?: {
    hemiSky?: number;
    hemiGround?: number;
    sunColor?: number;
    groundColor?: number;
    groundY?: number;
    groundRadius?: number;
  }): void {
    const {
      hemiSky = 0xfff2d6,
      hemiGround = 0x2f6b4f,
      sunColor = 0xfff1d6,
      groundColor = 0x2a7a4a,
      groundY = -0.45,
      groundRadius = 48,
    } = opts ?? {};

    const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(sunColor, 1.4);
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

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(groundRadius, 48),
      new THREE.MeshStandardMaterial({ color: groundColor, roughness: 1, metalness: 0 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = groundY;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  startLoop(): void {
    this.clock.start();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  stopLoop(): void {
    this.renderer.setAnimationLoop(null);
  }

  private frame = (): void => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.onTick?.(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('wheel', this.preventScroll);
    this.canvas.removeEventListener('touchmove', this.preventScroll);
    // Free every geometry/material this game's scene graph created (see
    // disposeSceneResources docs) before tearing down the renderer itself —
    // without this, GPU memory for a whole hole/table/room leaks on every
    // game session.
    disposeSceneResources(this.scene);

    // `forceContextLoss()` puts the canvas's WebGL context into a "lost"
    // state that only becomes usable again once the browser fires
    // `webglcontextrestored` — which is not guaranteed to happen before the
    // next game's `new THREE.WebGLRenderer({ canvas })` on the *same*
    // canvas (each game hub tile reuses one fixed canvas across sessions).
    // That race causes `getContext()` to hand back a still-lost context,
    // and three.js then throws reading `.precision` off a null WebGL
    // parameter. `renderer.dispose()` already frees all GPU-side resources
    // (buffers, textures, programs) the renderer owned, so the context
    // itself can safely stay alive and be reused by the next renderer.
    this.renderer.dispose();
    this.canvas.classList.remove('aiming');
  }
}
