import * as THREE from 'three';

/**
 * Generates a fast, crisp luxury crimson & gold Axminster casino carpet texture.
 */
function createCasinoCarpetTexture(maxAnisotropy = 4) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep burgundy-crimson wool carpet base
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
  grad.addColorStop(0, '#4e0d12');
  grad.addColorStop(0.6, '#3a080c');
  grad.addColorStop(1, '#270407');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle repeating gold damask medallion trellis
  const step = 128;
  ctx.strokeStyle = 'rgba(214, 168, 78, 0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= size; y += step) {
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 56, y);
      ctx.lineTo(x + 56, y);
      ctx.moveTo(x, y - 56);
      ctx.lineTo(x, y + 56);
      ctx.strokeStyle = 'rgba(214, 168, 78, 0.14)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(214, 168, 78, 0.28)';
    }
  }

  // Fine wool weave grain
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a dark Nero Marquina marble dais texture beneath the roulette table.
 */
function createMarbleDaisTexture(maxAnisotropy = 4) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#111014';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) {
    let x = ((Math.sin(i * 17.3) * 0.5 + 0.5) * size) | 0;
    let y = ((Math.cos(i * 29.1) * 0.5 + 0.5) * size) | 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += Math.sin(i * 3.1 + s * 1.4) * 52;
      y += Math.cos(i * 2.7 + s * 1.1) * 42;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(214, 174, 96, 0.18)' : 'rgba(220, 220, 230, 0.08)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Builds realistic stacked casino chips to sit on the mahogany roulette table rim.
 */
function buildTableChipStack(colorHex, rimHex, count) {
  const stack = new THREE.Group();
  const chipMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.3 });

  for (let i = 0; i < count; i++) {
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.032, 20), chipMat);
    chip.position.y = 0.016 + i * 0.034;
    chip.castShadow = true;
    stack.add(chip);

    if (i % 2 === 0) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.01, 20), rimMat);
      band.position.y = chip.position.y;
      stack.add(band);
    }
  }
  return stack;
}

/**
 * Builds a complete, lived-in 3D VIP casino betting room surrounding the roulette table:
 * - Crimson & gold Axminster carpet floor + polished marble & brass dais
 * - Polished brass VIP stanchion posts & draped crimson velvet ropes framing left/right sides
 * - Companion VIP gaming tables with glowing green/amber banker lamps & barstools
 * - Realistic dealer chip stacks resting neatly on the outer walnut roulette deck
 */
export function buildCasinoStudioBg(maxAnisotropy = 4) {
  const group = new THREE.Group();
  group.name = 'CasinoStudioBg';

  // 1. Crimson-Gold Patterned VIP Casino Carpet Floor
  const carpetTex = createCasinoCarpetTexture(maxAnisotropy);
  const carpetFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 38),
    new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  carpetFloor.rotation.x = -Math.PI / 2;
  carpetFloor.position.set(0, -1.37, -3.5);
  carpetFloor.receiveShadow = true;
  group.add(carpetFloor);

  // Polished Marble Circular Dais under the roulette table
  const marbleTex = createMarbleDaisTexture(maxAnisotropy);
  const marbleDais = new THREE.Mesh(
    new THREE.CylinderGeometry(9.35, 9.5, 0.04, 96),
    new THREE.MeshPhysicalMaterial({
      map: marbleTex,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.7,
    })
  );
  marbleDais.position.set(0, -1.35, 0);
  marbleDais.receiveShadow = true;
  group.add(marbleDais);

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8c36b,
    metalness: 0.95,
    roughness: 0.12,
    clearcoat: 0.35,
    clearcoatRoughness: 0.1,
  });

  const brassDaisTrim = new THREE.Mesh(new THREE.TorusGeometry(9.38, 0.055, 14, 128), brassMat);
  brassDaisTrim.rotation.x = Math.PI / 2;
  brassDaisTrim.position.y = -1.33;
  group.add(brassDaisTrim);

  // Soft contact shadow directly under the roulette table skirt
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(128, 128, 65, 128, 128, 126);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
  sGrad.addColorStop(0.65, 'rgba(0,0,0,0.65)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const tableShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(21.0, 21.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  tableShadow.rotation.x = -Math.PI / 2;
  tableShadow.position.set(0, -1.328, 0);
  group.add(tableShadow);

  // 2. Dealer Chip Stacks resting on the back-left & back-right walnut roulette deck corners
  const deckChips = [
    { x: -5.85, z: -3.25, color: 0xb91c1c, rim: 0xf8fafc, count: 9 },
    { x: -5.52, z: -3.45, color: 0x111827, rim: 0xfbbf24, count: 7 },
    { x: -6.12, z: -2.95, color: 0x1d4ed8, rim: 0xe2e8f0, count: 6 },
    { x: 5.85, z: -3.25, color: 0x15803d, rim: 0xf8fafc, count: 8 },
    { x: 5.52, z: -3.45, color: 0x6d28d9, rim: 0xfde68a, count: 6 },
  ];
  deckChips.forEach((spec) => {
    const st = buildTableChipStack(spec.color, spec.rim, spec.count);
    st.position.set(spec.x, -0.3, spec.z);
    group.add(st);
  });

  // 3. Sculpted Brass VIP Stanchion Posts & Draped Crimson Velvet Ropes
  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x99111d,
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.9,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xff4d5e),
  });

  // Shared sculpted Lathe profile for a luxury weighted-base casino stanchion
  const stanchionProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.40, 0.0),
    new THREE.Vector2(0.40, 0.045),
    new THREE.Vector2(0.35, 0.075),
    new THREE.Vector2(0.31, 0.11),
    new THREE.Vector2(0.20, 0.155),
    new THREE.Vector2(0.11, 0.19),
    new THREE.Vector2(0.075, 0.24),
    new THREE.Vector2(0.068, 0.80),
    new THREE.Vector2(0.092, 0.83), // decorative mid-ring
    new THREE.Vector2(0.066, 0.86),
    new THREE.Vector2(0.062, 1.24),
    new THREE.Vector2(0.095, 1.27), // rope hook collar
    new THREE.Vector2(0.095, 1.32),
    new THREE.Vector2(0.056, 1.35), // finial neck
    new THREE.Vector2(0.115, 1.44), // sculpted ball crown
    new THREE.Vector2(0.115, 1.50),
    new THREE.Vector2(0.055, 1.57),
    new THREE.Vector2(0.032, 1.61), // top nib
    new THREE.Vector2(0.0, 1.625),
  ];
  const stanchionGeo = new THREE.LatheGeometry(stanchionProfile, 36);
  const hookRingGeo = new THREE.TorusGeometry(0.105, 0.016, 12, 32);
  const ferruleGeo = new THREE.CylinderGeometry(0.058, 0.052, 0.12, 16);

  const buildStanchionSide = (sign) => {
    const postPositions = [
      new THREE.Vector3(sign * 9.85, -1.36, 1.4),
      new THREE.Vector3(sign * 9.65, -1.36, -1.8),
      new THREE.Vector3(sign * 8.95, -1.36, -4.9),
    ];

    postPositions.forEach((p) => {
      const post = new THREE.Group();
      post.position.copy(p);

      const body = new THREE.Mesh(stanchionGeo, brassMat);
      body.castShadow = true;
      body.receiveShadow = true;
      post.add(body);

      // Rope-attachment brass ring collar
      const hookRing = new THREE.Mesh(hookRingGeo, brassMat);
      hookRing.rotation.x = Math.PI / 2;
      hookRing.position.y = 1.295;
      post.add(hookRing);

      group.add(post);
    });

    const ropeAttachY = -1.36 + 1.295; // exact collar height (-0.065)
    for (let i = 0; i < postPositions.length - 1; i++) {
      const pA = postPositions[i];
      const pB = postPositions[i + 1];
      const dir = new THREE.Vector3().subVectors(pB, pA).normalize();

      const start = new THREE.Vector3(pA.x + dir.x * 0.12, ropeAttachY, pA.z + dir.z * 0.12);
      const end = new THREE.Vector3(pB.x - dir.x * 0.12, ropeAttachY, pB.z - dir.z * 0.12);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.y = ropeAttachY - 0.44;

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.048, 12, false), velvetMat);
      rope.castShadow = true;
      group.add(rope);

      // Brass end-ferrules & snap-cap sleeves where rope meets each stanchion
      [
        { pt: start, tangent: curve.getTangent(0.02) },
        { pt: end, tangent: curve.getTangent(0.98).negate() },
      ].forEach(({ pt, tangent }) => {
        const ferrule = new THREE.Mesh(ferruleGeo, brassMat);
        ferrule.position.copy(pt);
        ferrule.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent.normalize());
        ferrule.castShadow = true;
        group.add(ferrule);
      });
    }
  };
  buildStanchionSide(-1);
  buildStanchionSide(1);

  // Warm golden ambient light radiating softly onto the crimson carpet & brass stanchions
  [-1, 1].forEach((sign) => {
    const wingLight = new THREE.PointLight(0xffbe66, 24, 18, 1.5);
    wingLight.position.set(sign * 11.8, 1.2, -3.0);
    group.add(wingLight);
  });

  return group;
}
