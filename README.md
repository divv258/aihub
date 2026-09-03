# Verdant Blocks

A lightweight, original browser voxel sandbox made with HTML, CSS, JavaScript, and Three.js. It uses procedural colors and geometry only—no third-party game assets, sounds, textures, or code.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite. Vite bundles the installed Three.js dependency for local development and production builds.

## Controls

- **Click**: lock pointer / mine a block
- **Right click**: place selected block
- **WASD**: move
- **Mouse**: look
- **Space**: jump
- **1–8**: choose hotbar block
- **Escape**: pause menu

The pause menu includes New World, Save World, and Load World. Saves are stored only in the browser's `localStorage` under `verdant-blocks-save`.

## Performance notes

The initial map is deliberately compact (40 × 40 blocks). Instead of one render mesh per voxel, the renderer makes one `THREE.InstancedMesh` for each block type when the world changes, keeping draw calls low for modest laptops.
