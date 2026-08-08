import * as THREE from 'three';

/**
 * Frees GPU-side resources (geometry buffers, shader programs, shadow-map
 * render targets) for every object under `root`. three.js does not do this
 * automatically when a WebGLRenderer is disposed — geometries, materials
 * and render targets are the app's responsibility to dispose of
 * (see https://threejs.org/manual/en/cleanup.html) — so without walking the
 * scene like this, every hub session that opens/closes/reopens a game leaks
 * a whole hole/table/room's worth of GPU memory each time.
 *
 * Must run *before* `renderer.dispose()`: geometry/material `dispose()`
 * fires a `dispose` event the renderer listens for to release its own
 * WebGL buffer/program bindings, and that listener is only guaranteed to
 * still be attached while the renderer itself is alive.
 */
export function disposeSceneResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as Partial<THREE.Mesh>;
    mesh.geometry?.dispose();

    const material = mesh.material;
    if (material) {
      for (const m of Array.isArray(material) ? material : [material]) m.dispose();
    }

    const light = obj as Partial<THREE.Light>;
    light.shadow?.map?.dispose();
  });
}
