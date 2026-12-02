import * as THREE from 'three';
import { WHEEL_ORDER } from '../../utils/americanRoulette';

/**
 * Builds the 3D 38-pocket rotor with a physical mirror-chrome pocket cage
 * and deep glossy lacquered cherry-mahogany 8-sector center cone.
 */
export function buildPocketRotor(pocketRingTexture, mahoganyConeTexture) {
  const group = new THREE.Group();
  group.name = 'PocketRotor';

  // 1. Conical Pocket & Number Ring (radius 1.52 -> 3.14)
  const ringGeo = new THREE.RingGeometry(1.52, 3.14, 114, 4);
  ringGeo.rotateX(-Math.PI / 2);

  const pos = ringGeo.attributes.position;
  const uv = ringGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const t = Math.max(0, Math.min(1, (r - 1.52) / (3.14 - 1.52)));
    const y = t < 0.48 ? 0.02 + t * 0.05 : 0.05 + (t - 0.48) * 0.25;
    pos.setY(i, y);

    const uvScale = (0.24 + t * (0.485 - 0.24)) / Math.max(0.0001, r);
    uv.setXY(i, 0.5 + x * uvScale, 0.5 - z * uvScale);
  }
  ringGeo.computeVertexNormals();

  const ringMat = new THREE.MeshPhysicalMaterial({
    map: pocketRingTexture,
    emissiveMap: pocketRingTexture,
    emissive: new THREE.Color(0x404040),
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.16,
    clearcoatRoughness: 0.28,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.receiveShadow = true;
  group.add(ringMesh);

  // 2. Sculpted Polished Gold Pocket Cage (inner lip + mid ring + 38 raised gold frets)
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6bf65,
    metalness: 0.94,
    roughness: 0.14,
  });

  const innerCageRing = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.036, 16, 96), goldMat);
  innerCageRing.rotation.x = Math.PI / 2;
  innerCageRing.position.y = 0.06;
  group.add(innerCageRing);

  const midCageRing = new THREE.Mesh(new THREE.TorusGeometry(2.33, 0.028, 16, 96), goldMat);
  midCageRing.rotation.x = Math.PI / 2;
  midCageRing.position.y = 0.08;
  group.add(midCageRing);

  const count = WHEEL_ORDER.length; // 38
  const segAngle = (Math.PI * 2) / count;
  for (let i = 0; i < count; i++) {
    const boundaryAngle = (i - 0.5) * segAngle;
    const fret = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.07, 0.79), goldMat);
    const rFret = 1.93;
    fret.position.set(Math.sin(boundaryAngle) * rFret, 0.065, -Math.cos(boundaryAngle) * rFret);
    fret.rotation.y = -boundaryAngle;
    fret.castShadow = true;
    group.add(fret);
  }

  // 3. Glossy Piano-Black Center Cone with thin gold accent ring
  const coneGeo = new THREE.RingGeometry(0.02, 1.54, 96, 8);
  coneGeo.rotateX(-Math.PI / 2);
  const cPos = coneGeo.attributes.position;
  const cUv = coneGeo.attributes.uv;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const z = cPos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const t = Math.max(0, Math.min(1, r / 1.54));
    const y = 0.52 * (1 - t * t * 0.94) + 0.02;
    cPos.setY(i, y);
    cUv.setXY(i, 0.5 + x / 3.12, 0.5 - z / 3.12);
  }
  coneGeo.computeVertexNormals();

  const coneMat = new THREE.MeshPhysicalMaterial({
    map: mahoganyConeTexture,
    color: 0x0c0c0f,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.castShadow = true;
  coneMesh.receiveShadow = true;
  group.add(coneMesh);

  const coneGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 12, 64), goldMat);
  coneGoldRing.rotation.x = Math.PI / 2;
  coneGoldRing.position.y = 0.34;
  group.add(coneGoldRing);

  return group;
}
