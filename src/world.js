import * as THREE from 'three';
import { BLOCKS, byId } from './blocks.js';

const WIDTH = 40;
const DEPTH = 40;
const HEIGHT = 24;
const worldKey = (x, y, z) => `${x},${y},${z}`;

function noise(x, z, seed) {
  const value = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

export class World {
  constructor(scene) {
    this.data = new Map();
    this.group = new THREE.Group();
    this.cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    this.materials = new Map();
    this.seed = 1;
    scene.add(this.group);
  }

  get(x, y, z) { return this.data.get(worldKey(x, y, z)) || 0; }
  set(x, y, z, blockId) {
    if (y < 0 || y >= HEIGHT || x < -20 || x >= 20 || z < -20 || z >= 20) return;
    const key = worldKey(x, y, z);
    if (blockId) this.data.set(key, blockId); else this.data.delete(key);
  }

  terrainHeight(x, z) {
    return Math.floor(7 + Math.sin(x * 0.19) * 2 + Math.cos(z * 0.15) * 2 + (noise(x, z, this.seed) - 0.5) * 2);
  }

  generate(seed = Math.floor(Math.random() * 99999)) {
    this.seed = seed;
    this.data.clear();
    for (let x = -WIDTH / 2; x < WIDTH / 2; x += 1) {
      for (let z = -DEPTH / 2; z < DEPTH / 2; z += 1) {
        const lake = (x + 8) ** 2 + (z - 5) ** 2 < 22 || (x - 13) ** 2 + (z + 13) ** 2 < 15;
        let top = this.terrainHeight(x, z);
        if (lake) top = Math.min(top, 6);
        for (let y = 0; y <= top; y += 1) {
          let type = y === top ? (lake ? 'sand' : 'grass') : (y > top - 3 ? 'dirt' : 'stone');
          if (y < top - 2 && y > 2 && noise(x * 3 + y, z * 5 - y, this.seed) > 0.94) type = null;
          if (type) this.set(x, y, z, BLOCKS[type].id);
        }
        if (lake) for (let y = top + 1; y <= 6; y += 1) this.set(x, y, z, BLOCKS.water.id);
      }
    }
    this.addTrees();
    this.rebuild();
  }

  addTrees() {
    for (let x = -18; x < 18; x += 1) for (let z = -18; z < 18; z += 1) {
      if (noise(x, z, this.seed) <= 0.915 || Math.abs(x) <= 3) continue;
      const y = this.terrainHeight(x, z) + 1;
      if (this.get(x, y, z)) continue;
      for (let h = 0; h < 4; h += 1) this.set(x, y + h, z, BLOCKS.wood.id);
      for (let dx = -2; dx <= 2; dx += 1) for (let dz = -2; dz <= 2; dz += 1) for (let dy = 2; dy <= 4; dy += 1) {
        if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy - 3) < 4) this.set(x + dx, y + dy, z + dz, BLOCKS.leaves.id);
      }
    }
  }

  material(type) {
    if (this.materials.has(type)) return this.materials.get(type);
    const block = BLOCKS[type];
    const material = new THREE.MeshLambertMaterial({ color: block.color, transparent: !!block.transparent, opacity: type === 'water' ? 0.65 : type === 'glass' ? 0.43 : 0.92, depthWrite: type !== 'water' });
    this.materials.set(type, material);
    return material;
  }

  rebuild() {
    this.group.clear();
    const blocksByType = {};
    for (const [key, id] of this.data) {
      const type = byId[id];
      (blocksByType[type] ??= []).push(key.split(',').map(Number));
    }
    for (const [type, positions] of Object.entries(blocksByType)) {
      const mesh = new THREE.InstancedMesh(this.cubeGeometry, this.material(type), positions.length);
      const matrix = new THREE.Matrix4();
      positions.forEach(([x, y, z], index) => { matrix.makeTranslation(x, y, z); mesh.setMatrixAt(index, matrix); });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }
  }

  raycast(raycaster) { return raycaster.intersectObjects(this.group.children, false)[0]; }
  blockFromHit(hit) { const point = hit.point.clone().add(hit.face.normal.clone().multiplyScalar(-0.01)).floor(); return { x: point.x, y: point.y, z: point.z }; }
  save() { return JSON.stringify({ seed: this.seed, blocks: [...this.data] }); }
  load(serialized) { const saved = JSON.parse(serialized); this.seed = saved.seed; this.data = new Map(saved.blocks); this.rebuild(); }
  solidAt(x, y, z) { const id = this.get(x, y, z); return Boolean(id && BLOCKS[byId[id]].solid); }
}
