import * as THREE from 'three';

/**
 * Builds the classic champagne-gold / brass 4-spoke casino turret/finial
 * matching the warm metallic capstan spindle in the reference wheel.
 */
export function buildCammeghTurret() {
  const group = new THREE.Group();
  group.name = 'CammeghTurret';

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf0c96b,
    metalness: 0.94,
    roughness: 0.14,
    side: THREE.DoubleSide,
  });

  // Base collar ring
  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.12, 48), brassMat);
  baseCollar.position.y = 0.48;
  baseCollar.castShadow = true;
  group.add(baseCollar);

  const collarAccent = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.03, 14, 48), brassMat);
  collarAccent.rotation.x = Math.PI / 2;
  collarAccent.position.y = 0.54;
  group.add(collarAccent);

  // Sculpted champagne-gold spindle & finial crown
  const urnPoints = [
    new THREE.Vector2(0.42, 0.52),
    new THREE.Vector2(0.42, 0.64),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.21, 1.02),
    new THREE.Vector2(0.35, 1.18),
    new THREE.Vector2(0.36, 1.44),
    new THREE.Vector2(0.2, 1.62),
    new THREE.Vector2(0.15, 1.72),
    new THREE.Vector2(0.4, 1.8),
    new THREE.Vector2(0.4, 1.92),
    new THREE.Vector2(0.18, 1.98),
    new THREE.Vector2(0.25, 2.15),
    new THREE.Vector2(0.19, 2.28),
    new THREE.Vector2(0.0, 2.33),
  ];
  const urnGeo = new THREE.LatheGeometry(urnPoints, 64);
  const urnMesh = new THREE.Mesh(urnGeo, brassMat);
  urnMesh.castShadow = true;
  group.add(urnMesh);

  // 4 Classic horizontal capstan spokes with rounded brass tips
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const arm = new THREE.Group();
    arm.rotation.y = a;

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.88, 16), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0.66, 1.84, 0);
    rod.castShadow = true;
    arm.add(rod);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 16), brassMat);
    tip.position.set(1.1, 1.84, 0);
    tip.castShadow = true;
    arm.add(tip);

    group.add(arm);
  }

  return group;
}
