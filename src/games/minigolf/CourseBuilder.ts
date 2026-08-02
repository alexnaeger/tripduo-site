import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LevelKit } from '../../engine/LevelKit';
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
  kit: LevelKit;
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
    const kit = new LevelKit(this.scene, this.world);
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
      kit.addStaticBox(x, y, z, w, h, d, {
        color: COLORS[kind],
        roughness: kind === 'ice' ? 0.15 : 0.85,
        material: MATERIALS[kind],
      });
    };

    const addWall = (x: number, y: number, z: number, w: number, h: number, d: number): void => {
      addBox(x, y, z, w, h, d, 'wood');
    };

    addBox(0, -0.15, 0, 6, 0.3, 6, 'fairway');
    addWall(-3.1, 0.25, 0, 0.2, 0.5, 6);
    addWall(3.1, 0.25, 0, 0.2, 0.5, 6);
    addWall(0, 0.25, 3.1, 6.4, 0.5, 0.2);

    addBox(0, -0.15, -6, 4, 0.3, 8, 'fairway');
    addWall(-2.1, 0.25, -6, 0.2, 0.5, 8);
    addWall(2.1, 0.25, -6, 0.2, 0.5, 8);

    addBox(0, -0.12, -11.5, 4, 0.24, 3, 'ice');

    addBox(-3.2, -0.12, -15, 2.5, 0.24, 3, 'sand');
    addBox(0, -0.15, -15, 5, 0.3, 4, 'fairway');
    addWall(-2.6, 0.25, -15, 0.2, 0.5, 4);
    addWall(2.6, 0.25, -15, 0.2, 0.5, 4);

    kit.addStaticBox(0, 0.35, -19, 3.2, 0.3, 4, {
      color: COLORS.fairway,
      material: fairwayMaterial,
      rotationX: -0.28,
    });

    addBox(0, 0.7, -24, 7, 0.3, 7, 'fairway');
    addWall(-3.6, 1.1, -24, 0.2, 0.5, 7);
    addWall(3.6, 1.1, -24, 0.2, 0.5, 7);
    addWall(0, 1.1, -27.6, 7.4, 0.5, 0.2);
    addWall(-2.2, 1.1, -20.5, 2.8, 0.5, 0.2);
    addWall(2.2, 1.1, -20.5, 2.8, 0.5, 0.2);

    const water = new WaterHazard(this.scene, new THREE.Vector3(5.2, -0.35, -15), new THREE.Vector3(3.5, 0.5, 5));
    obstacles.push(water);

    obstacles.push(new Windmill(this.scene, this.world, new THREE.Vector3(0, 0, -15), 1.35));
    obstacles.push(new RotatingHammer(this.scene, this.world, new THREE.Vector3(-1.8, 0.85, -24), 1.8));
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
    obstacles.push(
      new BoostPad(this.scene, new THREE.Vector3(0, 0.85, -21.5), new THREE.Vector3(0, 0, -1), 7, 0.65),
    );
    obstacles.push(
      new PortalPair(
        this.scene,
        new THREE.Vector3(2.2, 0.15, -4),
        new THREE.Vector3(-2.2, 1.0, -25.5),
      ),
    );

    const hole = new Hole(this.scene, this.world, new THREE.Vector3(1.4, 0.86, -25.4));
    kit.addGroundPlane(-8);

    return {
      name: 'Windmühlen-Parcours',
      par: 4,
      spawn: new THREE.Vector3(0, 0.4, 1.5),
      hole,
      obstacles,
      kit,
    };
  }

  dispose(course: CourseData): void {
    for (const o of course.obstacles) o.dispose(this.scene, this.world);
    this.scene.remove(course.hole.mesh);
    this.world.removeBody(course.hole.trigger);
    course.kit.dispose();
  }
}
