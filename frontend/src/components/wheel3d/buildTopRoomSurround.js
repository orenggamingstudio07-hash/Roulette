import * as THREE from 'three';

function createNaturalFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep natural matte charcoal-slate wool carpet base
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;

  // Multi-octave organic fiber grain (seamless wrap via periodic trig + deterministic hash)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const fineNoise = (hash - Math.floor(hash) - 0.5) * 14;
      const weave =
        Math.sin((x / size) * Math.PI * 64) * Math.cos((y / size) * Math.PI * 64) * 3.5;
      const macro =
        Math.sin((x / size) * Math.PI * 4) * Math.sin((y / size) * Math.PI * 4) * 4.0;

      const v = Math.max(10, Math.min(44, Math.round(24 + fineNoise + weave + macro)));
      data[idx] = v + 2;     // slight warm stone/wool neutral
      data[idx + 1] = v;
      data[idx + 2] = v + 1;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 5);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the clean, natural textured Top View studio floor beneath the wheel
 * (no side objects).
 */
export function buildTopRoomSurround() {
  const group = new THREE.Group();
  group.name = 'TopRoomSurround';

  const floorTex = createNaturalFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 30),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -1.58, 1.0);
  floor.receiveShadow = true;
  group.add(floor);

  return group;
}
