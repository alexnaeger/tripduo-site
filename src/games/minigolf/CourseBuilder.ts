import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import {
  fairwayMaterial,
  iceMaterial,
  sandMaterial,
  woodMaterial,
} from './materials';
import { Hole } from './Hole';
import type { Obstacle } from './obstacles/Obstacle';
import { Windmill } from './obstacles/Windmill';
import { RotatingHammer } from './obstacles/RotatingHammer';
import { MovingBlock } from './obstacles/MovingBlock';
import { Conveyor } from './obstacles/Conveyor';
import { BoostPad } from './obstacles/BoostPad';
import { WaterHazard } from './obstacles/WaterHazard';
import { PortalPair } from './obstacles/Portal';

export interface CourseData {
  name: string;
  par: number;
  spawn: THREE.Vector3;
  hole: Hole;
  obstacles: Obstacle[];
  staticBodies: CANNON.Body[];
  meshes: THREE.Object3D[];
}

type SurfaceKind = 'fairway' | 'ice' | 'sand' | 'wood';

const COLORS: Record<SurfaceKind, number> = {
  fairway: 0x3cb371,
  ice: 0xa8e0f0,
  sand: 0xd4b483,
  wood: 0x8b5a2b,
};

const MATERIALS: Record<SurfaceKind, CANNON.Material> = {
  fairway: fairwayMaterial,
  ice: iceMaterial,
  sand: sandMaterial,
  wood: woodMaterial,
};

export class CourseBuilder {
  constructor(
    private readonly scene: THREE.Scene,
    private readonly world: CANNON.World,
  ) {}

  buildHole1(): CourseData {
    const meshes: THREE.Object3D[] = [];
    const staticBodies: CANNON.Body[] = [];
    const obstacles: Obstacle[] = [];

    const addBox = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      kind: SurfaceKind = 'fairway',
    ): void => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: COLORS[kind], roughness: kind === 'ice' ? 0.15 : 0.85 }),
      );
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.scene.add(mesh);
      meshes.push(mesh);

      const body = new CANNON.Body({
        mass: 0,
        material: MATERIALS[kind],
        type: CANNON.Body.STATIC,
      });
      body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
      body.position.set(x, y, z);
      this.world.addBody(body);
      staticBodies.push(body);
    };

    const addWall = (x: number, y: number, z: number, w: number, h: number, d: number): void => {
      addBox(x, y, z, w, h, d, 'wood');
    };

    // Start green
    addBox(0, -0.15, 0, 6, 0.3, 6, 'fairway');
    addWall(-3.1, 0.25, 0, 0.2, 0.5, 6);
    addWall(3.1, 0.25, 0, 0.2, 0.5, 6);
    addWall(0, 0.25, 3.1, 6.4, 0.5, 0.2);

    // Corridor
    addBox(0, -0.15, -6, 4, 0.3, 8, 'fairway');
    addWall(-2.1, 0.25, -6, 0.2, 0.5, 8);
    addWall(2.1, 0.25, -6, 0.2, 0.5, 8);

    // Ice patch
    addBox(0, -0.12, -11.5, 4, 0.24, 3, 'ice');

    // Sand bunker left
    addBox(-3.2, -0.12, -15, 2.5, 0.24, 3, 'sand');
    addBox(0, -0.15, -15, 5, 0.3, 4, 'fairway');
    addWall(-2.6, 0.25, -15, 0.2, 0.5, 4);
    addWall(2.6, 0.25, -15, 0.2, 0.5, 4);

    // Ramp up
    {
      const w = 3.2;
      const h = 0.3;
      const d = 4;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: COLORS.fairway, roughness: 0.85 }),
      );
      mesh.position.set(0, 0.35, -19);
      mesh.rotation.x = -0.28;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.scene.add(mesh);
      meshes.push(mesh);

      const body = new CANNON.Body({
        mass: 0,
        material: fairwayMaterial,
        type: CANNON.Body.STATIC,
      });
      body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
      body.position.set(0, 0.35, -19);
      body.quaternion.setFromEuler(-0.28, 0, 0);
      this.world.addBody(body);
      staticBodies.push(body);
    }

    // Elevated platform with hole approach
    addBox(0, 0.7, -24, 7, 0.3, 7, 'fairway');
    addWall(-3.6, 1.1, -24, 0.2, 0.5, 7);
    addWall(3.6, 1.1, -24, 0.2, 0.5, 7);
    addWall(0, 1.1, -27.6, 7.4, 0.5, 0.2);
    addWall(-2.2, 1.1, -20.5, 2.8, 0.5, 0.2);
    addWall(2.2, 1.1, -20.5, 2.8, 0.5, 0.2);

    // Water beside course
    const water = new WaterHazard(this.scene, new THREE.Vector3(5.2, -0.35, -15), new THREE.Vector3(3.5, 0.5, 5));
    obstacles.push(water);

    // Windmill
    obstacles.push(new Windmill(this.scene, this.world, new THREE.Vector3(0, 0, -15), 1.35));

    // Hammer on platform
    obstacles.push(new RotatingHammer(this.scene, this.world, new THREE.Vector3(-1.8, 0.85, -24), 1.8));

    // Moving block
    obstacles.push(
      new MovingBlock(
        this.scene,
        this.world,
        new THREE.Vector3(0, 0.55, -8.5),
        new THREE.Vector3(1, 0, 0),
        1.4,
        1.3,
        new THREE.Vector3(1.0, 0.7, 0.5),
      ),
    );

    // Conveyor
    obstacles.push(
      new Conveyor(
        this.scene,
        this.world,
        new THREE.Vector3(0, 0.05, -12.8),
        new THREE.Vector3(2.2, 0.2, 1.4),
        new THREE.Vector3(0, 0, -1),
        5,
      ),
    );

    // Boost
    obstacles.push(
      new BoostPad(this.scene, new THREE.Vector3(0, 0.85, -21.5), new THREE.Vector3(0, 0, -1), 7, 0.65),
    );

    // Portals shortcut / hazard routing
    obstacles.push(
      new PortalPair(
        this.scene,
        new THREE.Vector3(2.2, 0.15, -4),
        new THREE.Vector3(-2.2, 1.0, -25.5),
      ),
    );

    const hole = new Hole(this.scene, this.world, new THREE.Vector3(1.4, 0.86, -25.4));

    // Soft ground plane far below for fall recovery
    {
      const body = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC });
      body.addShape(new CANNON.Plane());
      body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
      body.position.set(0, -8, 0);
      this.world.addBody(body);
      staticBodies.push(body);
    }

    return {
      name: 'Windmühlen-Parcours',
      par: 4,
      spawn: new THREE.Vector3(0, 0.4, 1.5),
      hole,
      obstacles,
      staticBodies,
      meshes,
    };
  }

  dispose(course: CourseData): void {
    for (const m of course.meshes) this.scene.remove(m);
    for (const b of course.staticBodies) this.world.removeBody(b);
    for (const o of course.obstacles) o.dispose(this.scene, this.world);
    this.scene.remove(course.hole.mesh);
    this.world.removeBody(course.hole.trigger);
  }
}
