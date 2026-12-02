import * as THREE from 'three';

/**
 * Builds the 3D glossy ceramic/ivory roulette ball.
 */
export function buildIvoryBall() {
  const geo = new THREE.SphereGeometry(0.115, 32, 32);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const ball = new THREE.Mesh(geo, mat);
  ball.name = 'IvoryBall';
  ball.castShadow = true;
  ball.receiveShadow = true;
  return ball;
}
