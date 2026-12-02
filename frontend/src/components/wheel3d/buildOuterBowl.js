import * as THREE from 'three';

/**
 * Builds the deep 3D lacquered mahogany outer bowl with:
 * - Sculpted mahogany outer drum & blonde maple inlay band
 * - Deep recessed vertical inner bowl wall for realistic bowl depth
 * - Glossy cherry-mahogany sloped ball track with 8 golden-maple pinstripe seams
 * - 8 faceted mirror-chrome diamond deflectors
 */
export function buildOuterBowl(woodTexture, tableDeckTexture) {
  const group = new THREE.Group();
  group.name = 'OuterBowl';

  // 0. Sculpted Casino Roulette Table Surround (planar-UV walnut deck + gold inlay + espresso rail)
  const deckGeo = new THREE.RingGeometry(4.84, 7.64, 128, 12);
  deckGeo.rotateX(-Math.PI / 2);
  const dPos = deckGeo.attributes.position;
  const dUv = deckGeo.attributes.uv;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const z = dPos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const t = Math.max(0, Math.min(1, (r - 4.84) / (7.64 - 4.84)));
    // Slight recessed pit bevel near r=4.84 rising smoothly to a level satin tabletop
    const y = t < 0.06 ? -0.42 + (t / 0.06) * 0.12 : -0.3;
    dPos.setY(i, y);
    dUv.setXY(i, 0.5 + x / 15.6, 0.5 - z / 15.6);
  }
  deckGeo.computeVertexNormals();

  const tableDeck = new THREE.Mesh(
    deckGeo,
    new THREE.MeshPhysicalMaterial({
      map: tableDeckTexture || woodTexture,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    })
  );
  tableDeck.receiveShadow = true;
  group.add(tableDeck);

  // Soft embedded wheel-pit contact shadow on tabletop
  const pitShadowCanvas = document.createElement('canvas');
  pitShadowCanvas.width = 512;
  pitShadowCanvas.height = 512;
  const pCtx = pitShadowCanvas.getContext('2d');
  const pGrad = pCtx.createRadialGradient(256, 256, 152, 256, 256, 250);
  pGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
  pGrad.addColorStop(0.45, 'rgba(0,0,0,0.42)');
  pGrad.addColorStop(1, 'rgba(0,0,0,0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 512, 512);
  const pitShadowTex = new THREE.CanvasTexture(pitShadowCanvas);
  const pitShadow = new THREE.Mesh(
    new THREE.RingGeometry(4.86, 6.25, 96),
    new THREE.MeshBasicMaterial({ map: pitShadowTex, transparent: true, depthWrite: false })
  );
  pitShadow.rotation.x = -Math.PI / 2;
  pitShadow.position.y = -0.292;
  group.add(pitShadow);

  // Gleaming polished gold base collar hugging the wheel bowl base
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6bf65,
    metalness: 0.94,
    roughness: 0.14,
  });

  const pitCollar = new THREE.Mesh(
    new THREE.TorusGeometry(4.94, 0.095, 20, 128),
    goldMat
  );
  pitCollar.rotation.x = Math.PI / 2;
  pitCollar.position.y = -0.27;
  group.add(pitCollar);

  // Sculpted outer curved espresso bumper rail & recessed champagne-gold inlay ring
  const railPoints = [
    new THREE.Vector2(7.6, -0.31),
    new THREE.Vector2(7.72, -0.26),
    new THREE.Vector2(7.96, -0.29),
    new THREE.Vector2(8.14, -0.45),
    new THREE.Vector2(8.18, -0.82),
    new THREE.Vector2(7.95, -1.35),
  ];
  const outerRail = new THREE.Mesh(
    new THREE.LatheGeometry(railPoints, 128),
    new THREE.MeshPhysicalMaterial({
      color: 0x170d09,
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
      side: THREE.DoubleSide,
    })
  );
  outerRail.receiveShadow = true;
  group.add(outerRail);

  const tableGoldTrim = new THREE.Mesh(
    new THREE.TorusGeometry(7.58, 0.022, 14, 128),
    new THREE.MeshStandardMaterial({
      color: 0xdab468,
      metalness: 0.92,
      roughness: 0.18,
    })
  );
  tableGoldTrim.rotation.x = Math.PI / 2;
  tableGoldTrim.position.y = -0.285;
  group.add(tableGoldTrim);

  // 1. Glossy piano-black lower bowl drum skirt
  const drumPoints = [
    new THREE.Vector2(0.0, -1.55),
    new THREE.Vector2(4.45, -1.55),
    new THREE.Vector2(4.74, -0.95),
    new THREE.Vector2(4.86, -0.52),
    new THREE.Vector2(4.92, -0.18),
    new THREE.Vector2(4.88, 0.35),
    new THREE.Vector2(4.55, 0.42),
  ];
  const drumGeo = new THREE.LatheGeometry(drumPoints, 96);
  const drumMat = new THREE.MeshPhysicalMaterial({
    color: 0x09090b,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
  });
  const drumMesh = new THREE.Mesh(drumGeo, drumMat);
  drumMesh.castShadow = true;
  drumMesh.receiveShadow = true;
  group.add(drumMesh);

  // Polished gold accent ring around the outer bowl skirt
  const goldSkirtBand = new THREE.Mesh(
    new THREE.TorusGeometry(4.91, 0.04, 16, 96),
    goldMat
  );
  goldSkirtBand.rotation.x = Math.PI / 2;
  goldSkirtBand.position.y = 0.08;
  group.add(goldSkirtBand);

  // 2. Deep rounded piano-black outer rim + vertical inner bowl wall
  const rimPoints = [
    new THREE.Vector2(4.06, 0.56), // bottom of inner recessed wall meeting track
    new THREE.Vector2(4.08, 0.86), // vertical inner bowl lip
    new THREE.Vector2(4.32, 0.96), // rounded top crest
    new THREE.Vector2(4.65, 0.94),
    new THREE.Vector2(4.90, 0.70),
    new THREE.Vector2(4.95, 0.36),
  ];
  const rimGeo = new THREE.LatheGeometry(rimPoints, 96);
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0a0d,
    roughness: 0.07,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    side: THREE.DoubleSide,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  group.add(rimMesh);

  // Thin polished gold inlay ring on the outer rim crest
  const rimCrestGold = new THREE.Mesh(
    new THREE.TorusGeometry(4.46, 0.024, 14, 128),
    goldMat
  );
  rimCrestGold.rotation.x = Math.PI / 2;
  rimCrestGold.position.y = 0.96;
  group.add(rimCrestGold);

  // Glossy black inner track-wall liner
  const innerWallLiner = new THREE.Mesh(
    new THREE.CylinderGeometry(4.07, 4.07, 0.24, 96, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0x0c0c0f,
      roughness: 0.1,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    })
  );
  innerWallLiner.position.y = 0.71;
  group.add(innerWallLiner);

  // 3. Glossy piano-black sloped ball track
  const trackPoints = [
    new THREE.Vector2(3.14, 0.18),
    new THREE.Vector2(3.55, 0.34),
    new THREE.Vector2(3.96, 0.52),
    new THREE.Vector2(4.09, 0.59),
  ];
  const trackGeo = new THREE.LatheGeometry(trackPoints, 96);
  const trackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c0c10,
    roughness: 0.09,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
  });
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.receiveShadow = true;
  group.add(trackMesh);

  // 4. Polished gold inner pocket cage lip & outer track gold trim
  const innerLip = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.048, 20, 96), goldMat);
  innerLip.rotation.x = Math.PI / 2;
  innerLip.position.y = 0.20;
  group.add(innerLip);

  const outerTrackGold = new THREE.Mesh(new THREE.TorusGeometry(4.06, 0.022, 14, 128), goldMat);
  outerTrackGold.rotation.x = Math.PI / 2;
  outerTrackGold.position.y = 0.58;
  group.add(outerTrackGold);

  // 5. 8 Faceted polished gold diamond deflectors
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const dAngle = angle + Math.PI / 8;
    const def = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), goldMat);
    def.scale.set(0.72, 0.42, 1.9);
    def.position.set(Math.sin(dAngle) * 3.64, 0.42, Math.cos(dAngle) * 3.64);
    def.rotation.y = dAngle;
    def.rotation.x = -0.38;
    def.castShadow = true;
    group.add(def);
  }

  return group;
}
