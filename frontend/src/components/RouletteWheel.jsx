import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WHEEL_ORDER } from '../utils/americanRoulette';
import { casinoAudio } from '../utils/sound';
import {
  createBurlWoodTexture,
  createMahoganyConeTexture,
  createPocketRingTexture,
  createTableDeckTexture,
} from './wheel3d/createWheelTextures';
import { buildOuterBowl } from './wheel3d/buildOuterBowl';
import { buildPocketRotor } from './wheel3d/buildPocketRotor';
import { buildCammeghTurret } from './wheel3d/buildCammeghTurret';
import { buildIvoryBall } from './wheel3d/buildIvoryBall';
import { buildCasinoStudioBg } from './wheel3d/buildCasinoStudioBg';

const SEG_ANGLE = (Math.PI * 2) / WHEEL_ORDER.length;
const TWO_PI = Math.PI * 2;
const DEFLECTOR_RADIUS = 3.64;
const DEFLECTOR_ANGLES = Array.from({ length: 8 }, (_, k) => k * (Math.PI / 4) + Math.PI / 8);

function trackSurfaceY(r) {
  if (r >= 3.14) {
    const t = Math.min(1, (r - 3.14) / (4.09 - 3.14));
    return 0.18 + t * (0.59 - 0.18) + 0.065;
  }
  const t = Math.max(0, Math.min(1, (r - 1.92) / (3.14 - 1.92)));
  return 0.125 + t * (0.245 - 0.125);
}

function shortestAngleDiff(a, b) {
  let d = ((a - b) % TWO_PI + TWO_PI) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  return d;
}

const CAM_PRESETS = {
  wide: {
    pos: new THREE.Vector3(0, 7.5, 7.6),
    look: new THREE.Vector3(0, 0.15, 0.48),
  },
  '3d': {
    pos: new THREE.Vector3(0, 8.0, 6.6),
    look: new THREE.Vector3(0, 0.15, 0.42),
  },
  top: {
    pos: new THREE.Vector3(0, 9.4, 1.55),
    look: new THREE.Vector3(0, 0.15, 0.22),
  },
  topZoom: {
    pos: new THREE.Vector3(0, 6.1, 1.15),
    look: new THREE.Vector3(0, 0.14, 0.0),
  },
};

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function createCasinoStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0807);

  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0x16100c, side: THREE.BackSide })
  );
  envScene.add(room);

  const panelSpecs = [
    { pos: [-8, 8, 7], size: [6, 3.5], color: 0xffe8c2, intensity: 4.2 },
    { pos: [8, 7, 6], size: [5, 3], color: 0xffd794, intensity: 3.4 },
    { pos: [0, 8, -9], size: [9, 3.5], color: 0xfef3c7, intensity: 3.0 },
    { pos: [0, 13, 3], size: [12, 6], color: 0xfff0d6, intensity: 1.5 },
  ];

  panelSpecs.forEach((p) => {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(p.color).multiplyScalar(p.intensity),
        side: THREE.DoubleSide,
      })
    );
    panel.position.set(p.pos[0], p.pos[1], p.pos[2]);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);
  });

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return envRT;
}

export default function RouletteWheel({
  spinning,
  targetPocket,
  restingPocket,
  spinId,
  spinDurationMs = 8500,
  activeView = 'wide',
  onActiveViewChange,
  onSpinComplete,
}) {
  const mountRef = useRef(null);

  const sceneRefs = useRef({
    rotorGroup: null,
    ballMesh: null,
    camera: null,
    rotY: 0,
    ballAngle: 0,
    ballRadius: 1.92,
    ballY: 0.125,
    ballVisible: false,
    activeView: activeView || 'wide',
    focusOffset: new THREE.Vector3(0, 0, 0),
    currentLook: CAM_PRESETS.wide.look.clone(),
    parallax: new THREE.Vector2(0, 0),
    isSpinning: false,
    dirtyFrames: 24,
  });

  const onCompleteRef = useRef(onSpinComplete);
  onCompleteRef.current = onSpinComplete;
  const onViewChangeRef = useRef(onActiveViewChange);
  onViewChangeRef.current = onActiveViewChange;

  useEffect(() => {
    sceneRefs.current.activeView = activeView || 'wide';
    if (activeView === 'wide' || activeView === '3d') {
      sceneRefs.current.focusOffset.set(0, 0, 0);
    }
    sceneRefs.current.dirtyFrames = 55;
  }, [activeView]);

  // Show ball resting inside last winning pocket even before next spin
  useEffect(() => {
    if (spinning) return;
    const pocket = targetPocket || restingPocket;
    if (!pocket) return;
    const idx = WHEEL_ORDER.indexOf(pocket);
    if (idx === -1) return;
    const s = sceneRefs.current;
    s.ballAngle = idx * SEG_ANGLE - s.rotY;
    s.ballRadius = 1.92;
    s.ballY = 0.125;
    s.ballVisible = true;
    s.dirtyFrames = 10;
  }, [spinning, targetPocket, restingPocket]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 420;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070605);
    scene.fog = new THREE.FogExp2(0x080605, 0.024);

    const envRT = createCasinoStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.92;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.copy(CAM_PRESETS.wide.pos);
    camera.lookAt(CAM_PRESETS.wide.look);

    const ambient = new THREE.AmbientLight(0xffe9d0, 0.7);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
    keyLight.position.set(-5.0, 11.0, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    const d = 8.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    scene.add(keyLight);

    const rimLight = new THREE.SpotLight(0xfde68a, 38, 32, Math.PI / 3.5, 0.55);
    rimLight.position.set(6.5, 9.5, -5.0);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfff4e0, 0.85);
    fillLight.position.set(2.5, 13.0, 4.5);
    scene.add(fillLight);

    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const burlTex = createBurlWoodTexture(maxAniso);
    const tableDeckTex = createTableDeckTexture(maxAniso);
    const mahoganyConeTex = createMahoganyConeTexture(maxAniso);
    const pocketTex = createPocketRingTexture(maxAniso);

    const studioBg = buildCasinoStudioBg(maxAniso);
    scene.add(studioBg);

    const outerBowl = buildOuterBowl(burlTex, tableDeckTex);
    scene.add(outerBowl);

    const rotorGroup = new THREE.Group();
    const pocketRotor = buildPocketRotor(pocketTex, mahoganyConeTex);
    const cammeghTurret = buildCammeghTurret();
    rotorGroup.add(pocketRotor);
    rotorGroup.add(cammeghTurret);
    scene.add(rotorGroup);

    const ballMesh = buildIvoryBall();
    ballMesh.visible = sceneRefs.current.ballVisible;
    scene.add(ballMesh);

    sceneRefs.current.rotorGroup = rotorGroup;
    sceneRefs.current.ballMesh = ballMesh;
    sceneRefs.current.camera = camera;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      sceneRefs.current.dirtyFrames = 10;
    };

    const handlePointerMove = (e) => {
      const s = sceneRefs.current;
      if (s.isSpinning || s.activeView !== 'wide') return;
      const nx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
      const ny = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      s.parallax.set(nx * 0.65, -ny * 0.24);
      s.dirtyFrames = Math.max(s.dirtyFrames, 30);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    let rafId;
    const renderLoop = () => {
      const s = sceneRefs.current;
      const preset = CAM_PRESETS[s.activeView] || CAM_PRESETS.wide;
      targetPos.copy(preset.pos).add(s.focusOffset);
      if (!s.isSpinning && s.activeView === 'wide') {
        targetPos.x += s.parallax.x;
        targetPos.y += s.parallax.y;
      }
      targetLook.copy(preset.look).add(s.focusOffset);
      const camMoving =
        s.camera &&
        (s.camera.position.distanceToSquared(targetPos) > 0.00004 ||
          s.currentLook.distanceToSquared(targetLook) > 0.00004);

      if (!document.hidden && (s.isSpinning || s.dirtyFrames > 0 || camMoving)) {
        if (s.rotorGroup) {
          s.rotorGroup.rotation.y = s.rotY;
        }
        if (s.ballMesh) {
          s.ballMesh.visible = s.ballVisible;
          s.ballMesh.position.set(
            Math.sin(s.ballAngle) * s.ballRadius,
            s.ballY,
            -Math.cos(s.ballAngle) * s.ballRadius
          );
        }
        if (s.camera) {
          if (camMoving) {
            s.camera.position.lerp(targetPos, 0.09);
            s.currentLook.lerp(targetLook, 0.09);
          } else {
            s.camera.position.copy(targetPos);
            s.currentLook.copy(targetLook);
          }
          s.camera.lookAt(s.currentLook);
        }
        renderer.render(scene, camera);
        if (s.dirtyFrames > 0) s.dirtyFrames -= 1;
      }
      rafId = requestAnimationFrame(renderLoop);
    };
    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Natural physical spin animation inside the upper casino wheel stage
  useEffect(() => {
    if (!spinning || !targetPocket) return;

    const targetIdx = WHEEL_ORDER.indexOf(targetPocket);
    if (targetIdx === -1) return;

    const s = sceneRefs.current;
    s.ballVisible = true;
    s.isSpinning = true;
    s.activeView = '3d';
    s.dirtyFrames = 45;
    onViewChangeRef.current?.('3d');

    const duration = Math.max(2000, Math.min(11500, spinDurationMs || 8500));
    casinoAudio.playWheelAndBallRoll(Math.max(1.5, duration / 1000 - 2.0));

    const startRotY = s.rotY;
    const startBallAngle = ((s.ballAngle % TWO_PI) + TWO_PI) % TWO_PI;

    const ROTOR_STOP_T = 0.94;
    const TOP_CAM_T = 0.48;
    const ZOOM_CAM_T = 0.72;

    const rotorDelta = TWO_PI * 4.5 + 2.1 + (spinId % 5) * 0.45;
    const rotorEase = (p) => 1 - Math.pow(1 - p, 2.8);

    const finalRotY = startRotY + rotorDelta;
    const finalPocketAngle = targetIdx * SEG_ANGLE - finalRotY;
    const focusPocketX = Math.sin(finalPocketAngle) * 2.35;
    const focusPocketZ = -Math.cos(finalPocketAngle) * 2.35;

    // Pre-simulate physical ball trajectory with real 8-deflector obstacle collisions
    const simSteps = 420;
    const dt = duration / 1000 / simSteps;
    const simFrames = new Array(simSteps + 1);
    const deflectorHitSteps = [];

    let theta = startBallAngle;
    let omega = 12.2 + (spinId % 3) * 0.65; // initial angular speed (rad/s)
    let r = 3.88;
    let vr = 0;
    let yOffset = 0;
    let vy = 0;
    let hitCooldown = 0;
    let hitCount = 0;
    let captureStep = simSteps;
    let captured = false;

    for (let i = 0; i <= simSteps; i++) {
      const t = i / simSteps;
      simFrames[i] = { theta, r, y: trackSurfaceY(r) + yOffset, captured };

      if (!captured) {
        // Track & air friction decelerate angular velocity
        omega *= Math.exp(-0.34 * dt);
        theta += omega * dt;

        // Gravity pulls ball inward once centrifugal force drops below track slope threshold
        const centrifugal = (omega * omega * r) / 140;
        const slopePull = 1.85;
        if (centrifugal < slopePull || t > 0.46) {
          const inwardAccel = Math.max(0.45, (slopePull - centrifugal) * 1.15);
          vr -= inwardAccel * dt;
        }
        r += vr * dt;

        // Check collision against the 8 physical diamond deflectors at r = 3.64
        if (hitCooldown > 0) hitCooldown -= dt;
        if (hitCooldown <= 0 && r <= DEFLECTOR_RADIUS + 0.14 && r >= DEFLECTOR_RADIUS - 0.14) {
          for (let k = 0; k < DEFLECTOR_ANGLES.length; k++) {
            if (Math.abs(shortestAngleDiff(theta, DEFLECTOR_ANGLES[k])) < 0.095) {
              hitCount += 1;
              hitCooldown = 0.28;
              deflectorHitSteps.push({ step: i, strength: hitCount === 1 ? 0.95 : 0.6 });
              // Deflector obstacle knocks ball inward & bounces it off the sloped diamond
              vr = Math.min(vr, -1.65 - (hitCount === 1 ? 0.35 : 0.15));
              omega *= 0.64;
              vy = hitCount === 1 ? 0.48 : 0.28;
              break;
            }
          }
        }

        // Fallback inward nudge if ball has not crossed a deflector by t = 0.66
        if (t > 0.66 && r > 3.2) {
          vr = Math.min(vr, -1.4);
        }

        // Vertical bounce physics above the sloped track
        if (yOffset > 0 || vy > 0) {
          vy -= 4.2 * dt;
          yOffset += vy * dt;
          if (yOffset <= 0) {
            yOffset = 0;
            vy = Math.abs(vy) > 0.12 ? -vy * 0.32 : 0;
          }
        }

        // Pocket entry at r <= 1.92
        if (r <= 1.92) {
          r = 1.92;
          vr = 0;
          captured = true;
          captureStep = i;
        }
      }
    }

    // Align the trajectory seamlessly to the exact target pocket at captureStep
    const captureT = captureStep / simSteps;
    const rotAtCapture = startRotY + rotorDelta * rotorEase(Math.min(1, captureT / ROTOR_STOP_T));
    const pocketAtCapture = targetIdx * SEG_ANGLE - rotAtCapture;
    const alignOffset = shortestAngleDiff(pocketAtCapture, simFrames[captureStep].theta);

    // Apply smooth phase correction before capture so deflector collision & pocket entry stay exact
    for (let i = 0; i <= simSteps; i++) {
      const p = Math.min(1, i / Math.max(1, captureStep));
      simFrames[i].theta += alignOffset * smoothstep(p);
    }

    const startTime = performance.now();
    let lastTickStep = -1;
    let switchedToTop = false;
    let switchedToZoom = false;
    let nextDeflectorIdx = 0;
    let playedPocketCollision = false;
    let animId;

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);

      const rProgress = Math.min(1, t / ROTOR_STOP_T);
      s.rotY = startRotY + rotorDelta * rotorEase(rProgress);

      if (t >= TOP_CAM_T && !switchedToTop) {
        switchedToTop = true;
        s.focusOffset.set(0, 0, 0);
        s.activeView = 'top';
        onViewChangeRef.current?.('top');
      }

      if (t >= ZOOM_CAM_T && !switchedToZoom) {
        switchedToZoom = true;
        s.focusOffset.set(focusPocketX * 0.52, 0, focusPocketZ * 0.52);
        s.activeView = 'topZoom';
        onViewChangeRef.current?.('topZoom');
      }

      const exactStep = t * simSteps;
      const idx0 = Math.min(simSteps, Math.floor(exactStep));
      const idx1 = Math.min(simSteps, idx0 + 1);
      const frac = exactStep - idx0;

      // Fire deflector clack sound at the exact frame the ball hits a 3D diamond obstacle
      while (
        nextDeflectorIdx < deflectorHitSteps.length &&
        idx0 >= deflectorHitSteps[nextDeflectorIdx].step
      ) {
        casinoAudio.playDeflectorClack(deflectorHitSteps[nextDeflectorIdx].strength);
        nextDeflectorIdx += 1;
      }

      const f0 = simFrames[idx0];
      const f1 = simFrames[idx1];

      const rawPocketAngle = targetIdx * SEG_ANGLE - s.rotY;
      const pocketNearest =
        rawPocketAngle +
        Math.round((simFrames[captureStep].theta - rawPocketAngle) / TWO_PI) * TWO_PI;

      if (idx0 < captureStep) {
        const interpTheta = f0.theta + (f1.theta - f0.theta) * frac;
        const interpR = f0.r + (f1.r - f0.r) * frac;
        const interpY = f0.y + (f1.y - f0.y) * frac;

        // Smoothly blend angular frame into the rotating pocket during final 15% of pocket drop
        const dropBlend =
          interpR < 2.65 ? smoothstep((2.65 - interpR) / (2.65 - 1.92)) : 0;
        s.ballAngle = interpTheta * (1 - dropBlend) + pocketNearest * dropBlend;
        s.ballRadius = interpR;
        s.ballY = interpY;
      } else {
        if (!playedPocketCollision) {
          playedPocketCollision = true;
          casinoAudio.playPocketCollision();
        }
        const c = (t - captureT) / Math.max(0.01, 1 - captureT);
        const damping = Math.pow(1 - c, 2.8);
        const fretRattle = Math.sin(c * Math.PI * 3.5) * 0.015 * damping;
        const bounceY = Math.abs(Math.sin(c * Math.PI * 2)) * 0.024 * damping;

        s.ballAngle = pocketNearest + fretRattle;
        s.ballRadius = 1.92 + Math.sin(c * Math.PI * 2) * 0.012 * damping;
        s.ballY = 0.125 + bounceY;
      }

      const tickStep = Math.floor(s.ballAngle / 0.9);
      if (tickStep !== lastTickStep && t < 0.72) {
        lastTickStep = tickStep;
        const speedRatio = Math.max(0.18, 1 - t / 0.72);
        casinoAudio.playBallTick(0.026 * speedRatio, speedRatio);
      }

      if (t < 1) {
        animId = requestAnimationFrame(tick);
      } else {
        s.ballAngle = targetIdx * SEG_ANGLE - s.rotY;
        s.ballRadius = 1.92;
        s.ballY = 0.125;
        s.isSpinning = false;
        s.activeView = 'topZoom';
        s.dirtyFrames = 55;
        onViewChangeRef.current?.('topZoom');
        onCompleteRef.current?.();
      }
    };

    animId = requestAnimationFrame(tick);
    return () => {
      s.isSpinning = false;
      cancelAnimationFrame(animId);
    };
  }, [spinning, targetPocket, spinId]);

  return (
    <div className="relative w-full h-full bg-[#070605] overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            'radial-gradient(ellipse 84% 92% at 50% 48%, transparent 58%, rgba(0,0,0,0.42) 100%), linear-gradient(to bottom, transparent 82%, rgba(12, 6, 3, 0.55) 100%)',
        }}
      />
      <div ref={mountRef} className="relative z-10 w-full h-full" />
    </div>
  );
}
