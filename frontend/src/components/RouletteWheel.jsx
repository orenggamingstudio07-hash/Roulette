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
const BALL_RADIUS = 0.115;
const R_OUTER_GROOVE = 3.94;
const POCKET_REST_R = 1.92;
const POCKET_REST_Y = 0.147;
const DEFLECTOR_RADIUS = 3.64;
const DEFLECTOR_ANGLES = Array.from({ length: 8 }, (_, k) => k * (Math.PI / 4) + Math.PI / 8);
const ROTOR_STOP_T = 0.94;
const TOP_CAM_T = 0.44;
const ZOOM_CAM_T = 0.72;
const SIM_STEPS = 720;
const PHYS_DURATION_SEC = 8.5;

/**
 * Exact ball center Y resting tangent to the 3D bowl track, gold inner lip,
 * mid-cage ring, number ring, and pocket floor.
 */
function ballSurfaceCenterY(r) {
  let base;
  if (r >= 3.14) {
    let surfaceY;
    if (r >= 3.96) {
      surfaceY = 0.52 + ((r - 3.96) / (4.09 - 3.96)) * (0.59 - 0.52);
    } else if (r >= 3.55) {
      surfaceY = 0.34 + ((r - 3.55) / (3.96 - 3.55)) * (0.52 - 0.34);
    } else {
      surfaceY = 0.18 + ((r - 3.14) / (3.55 - 3.14)) * (0.34 - 0.18);
    }
    base = surfaceY + BALL_RADIUS * 1.083;
  } else {
    const t = Math.max(0, Math.min(1, (r - 1.52) / (3.14 - 1.52)));
    const surfaceY = t < 0.48 ? 0.02 + t * 0.05 : 0.05 + (t - 0.48) * 0.25;
    base = surfaceY + BALL_RADIUS * (t < 0.48 ? 1.0 : 1.012);
  }

  const dLip = Math.abs(r - 3.15);
  if (dLip < 0.048) {
    const lipY = 0.20 + Math.sqrt(0.048 * 0.048 - dLip * dLip) + BALL_RADIUS;
    if (lipY > base) base = lipY;
  }

  const dMid = Math.abs(r - 2.33);
  if (dMid < 0.028) {
    const midY = 0.08 + Math.sqrt(0.028 * 0.028 - dMid * dMid) + BALL_RADIUS;
    if (midY > base) base = midY;
  }

  return base;
}

function shortestAngleDiff(a, b) {
  let d = ((a - b) % TWO_PI + TWO_PI) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  return d;
}

function rotorEase(p) {
  const c = Math.max(0, Math.min(1, p));
  return 1 - Math.pow(1 - c, 2.7);
}

function rotorEaseDeriv(p) {
  const c = Math.max(0, Math.min(1, p));
  return 2.7 * Math.pow(1 - c, 1.7);
}

/**
 * Forward-time physical simulation of the roulette ball from outer-rim launch
 * through spiral drop-off, 8-diamond deflector collision, inner-lip drop,
 * fret hopping, and smooth pocket capture.
 */
function simulateBallTrajectory({ startBallAngle, omega0, startRotY, rotorDelta }) {
  const dt = PHYS_DURATION_SEC / SIM_STEPS;
  const frames = new Array(SIM_STEPS + 1);
  const deflectorHits = [];
  const fretHits = [];

  let theta = startBallAngle;
  let omega = omega0;
  let r = R_OUTER_GROOVE;
  let vr = 0;
  let yOffset = 0;
  let vy = 0;
  let hitCooldown = 0;
  let fretCooldown = 0;
  let settled = false;
  let settledUnwrappedIdx = 0;
  let capturedIdx = -1;
  let settleStep = SIM_STEPS;

  for (let i = 0; i <= SIM_STEPS; i++) {
    const tNorm = i / SIM_STEPS;
    const curBaseY = ballSurfaceCenterY(r);
    frames[i] = {
      theta,
      r,
      y: curBaseY + yOffset,
      omega,
    };
    if (i === SIM_STEPS) break;

    const rProg = Math.min(1, tNorm / ROTOR_STOP_T);
    const rNextProg = Math.min(1, (i + 1) / SIM_STEPS / ROTOR_STOP_T);
    const rotNow = startRotY + rotorDelta * rotorEase(rProg);
    const rotNext = startRotY + rotorDelta * rotorEase(rNextProg);
    const omegaRotor =
      tNorm < ROTOR_STOP_T
        ? -(rotorDelta / (PHYS_DURATION_SEC * ROTOR_STOP_T)) * rotorEaseDeriv(rProg)
        : 0;

    if (settled) {
      r += (POCKET_REST_R - r) * Math.min(1, 10 * dt);
      const curRel = theta + rotNow;
      const targetAngle = settledUnwrappedIdx * SEG_ANGLE;
      const offset = shortestAngleDiff(curRel, targetAngle);
      const nextOffset = offset * Math.exp(-9.0 * dt);
      theta = targetAngle + nextOffset - rotNext;
      omega = omegaRotor;
      yOffset = 0;
      continue;
    }

    if (hitCooldown > 0) hitCooldown -= dt;
    if (fretCooldown > 0) fretCooldown -= dt;

    if (r > 3.14) {
      const drag =
        yOffset <= 0.01
          ? 0.0175 * omega * Math.abs(omega) + 1.45 * Math.sign(omega)
          : 0.008 * omega * Math.abs(omega);
      omega = Math.max(0.5, omega - drag * dt);

      // Gentle radial acceleration on outer track so ball spirals cleanly into diamond deflector bodies
      const ar = (omega * omega * r - 210.0) * 0.013;
      if (r >= R_OUTER_GROOVE && ar >= 0) {
        r = R_OUTER_GROOVE;
        vr = 0;
      } else {
        vr += ar * dt;
        vr *= Math.exp(-0.9 * dt);
        const rPrev = r;
        r += vr * dt;
        if (r >= R_OUTER_GROOVE) {
          r = R_OUTER_GROOVE;
          vr = Math.min(0, -vr * 0.25);
        }
        if (r < rPrev && r > 3.14) {
          omega *= Math.pow(rPrev / r, 0.72);
        }
      }
      theta += omega * dt;

      // Collide squarely against the 8 diamond deflector bodies (r in [3.46, 3.76])
      if (hitCooldown <= 0 && r >= 3.46 && r <= 3.76 && yOffset < 0.085) {
        for (let k = 0; k < DEFLECTOR_ANGLES.length; k++) {
          const taper = Math.max(0.15, 1 - Math.abs(r - DEFLECTOR_RADIUS) / 0.20);
          const hitArc = (0.085 * taper + BALL_RADIUS * 0.92) / r;
          if (Math.abs(shortestAngleDiff(theta, DEFLECTOR_ANGLES[k])) < hitArc) {
            hitCooldown = 0.18;
            const hitNum = deflectorHits.length;
            deflectorHits.push({
              step: i,
              t: tNorm,
              strength: hitNum === 0 ? 0.95 : 0.65,
            });
            if (hitNum === 0 && r > 3.63) {
              vr = -0.52;
              vy = 0.82;
              omega *= 0.84;
            } else {
              vr = Math.min(vr, -1.05);
              vy = Math.max(vy, 0.72);
              omega *= 0.78;
            }
            theta += 0.012;
            break;
          }
        }
      }

      if (tNorm > 0.62 && r > 3.2) {
        vr = Math.min(vr, -1.25);
      }
    } else if (r > 2.33) {
      // Number ring: gentler slope so ball arcs visibly around the numbers while bouncing
      const omegaRel = omega - omegaRotor;
      if (yOffset <= 0.01) {
        omega -= (0.36 * omegaRel + 0.010 * omega * Math.abs(omega)) * dt;
      }
      const ar = (omega * omega * r - 76.0) * 0.016;
      vr += ar * dt;
      vr *= Math.exp(-1.15 * dt);
      const rPrev = r;
      r += vr * dt;

      if (rPrev > 3.15 && r <= 3.15 && yOffset < 0.03) {
        vy = Math.max(vy, 0.45);
      }
      if (tNorm > 0.70 && r > 2.33) {
        vr = Math.min(vr, -1.15);
      }
      theta += omega * dt;
    } else {
      // Pocket well & 38 raised gold frets: scatter across multiple pockets before capture
      const ar = -(r - POCKET_REST_R) * 14.0 + (omega * omega * r - 30.0) * 0.012;
      vr += ar * dt;
      vr *= Math.exp(-2.6 * dt);
      const rPrev = r;
      r += vr * dt;

      if (rPrev > 2.33 && r <= 2.33 && yOffset < 0.03) {
        vy = Math.max(vy, 0.42);
      }
      if (r < 1.72) {
        r = 1.72;
        vr = Math.abs(vr) * 0.60 + 0.22;
      }
      if (r > 2.27 && vr > 0 && yOffset < 0.045) {
        vr = -Math.abs(vr) * 0.55 - 0.14;
      }

      const omegaRel = omega - omegaRotor;
      if (yOffset <= 0.01) {
        omega -= 0.72 * omegaRel * dt;
      }
      theta += omega * dt;

      const thetaRel = theta + rotNext;
      const pIdx = Math.round(thetaRel / SEG_ANGLE);
      const inPocket = shortestAngleDiff(thetaRel, pIdx * SEG_ANGLE);
      const fretLimit = 0.024;

      if (Math.abs(inPocket) > fretLimit) {
        const curOmegaRel = omega - omegaRotor;
        const movingIntoWall = inPocket * curOmegaRel > 0;
        if (yOffset > 0.042) {
          omega = omegaRotor + curOmegaRel * 0.96;
        } else if (Math.abs(curOmegaRel) > 1.25) {
          if (fretCooldown <= 0) {
            fretCooldown = 0.045;
            vy = Math.max(vy, 0.62 + Math.min(0.28, Math.abs(curOmegaRel) * 0.05));
            omega = omegaRotor + curOmegaRel * 0.87;
            vr += pIdx % 2 === 0 ? -0.35 : 0.32;
            fretHits.push({
              step: i,
              t: tNorm,
              kind: 'hop',
              vol: Math.max(0.45, Math.min(1.0, Math.abs(curOmegaRel) / 4.2)),
            });
          }
        } else if (movingIntoWall) {
          if (Math.abs(inPocket) <= fretLimit + 0.016) {
            const wallPos = Math.sign(inPocket) * fretLimit;
            theta = pIdx * SEG_ANGLE + wallPos - rotNext;
          }
          omega = omegaRotor - curOmegaRel * 0.58;
          if (Math.abs(curOmegaRel) > 0.18) {
            vy = Math.max(vy, Math.min(0.36, Math.abs(curOmegaRel) * 0.22));
            vr += curOmegaRel > 0 ? -0.22 : 0.22;
            if (fretCooldown <= 0) {
              fretCooldown = 0.045;
              fretHits.push({
                step: i,
                t: tNorm,
                kind: 'rattle',
                vol: Math.max(0.28, Math.min(0.8, Math.abs(curOmegaRel) / 2.2)),
              });
            }
          }
        }
      } else {
        omega -= 1.8 * inPocket * dt;
      }

      const curOmegaRel = Math.abs(omega - omegaRotor);
      if (
        Math.abs(r - POCKET_REST_R) < 0.05 &&
        Math.abs(vr) < 0.16 &&
        yOffset < 0.012 &&
        Math.abs(vy) < 0.10 &&
        curOmegaRel < 0.16
      ) {
        settled = true;
        settleStep = i;
        settledUnwrappedIdx = pIdx;
        capturedIdx = ((pIdx % 38) + 38) % 38;
      }
    }

    // Preserve world-Y continuity across lip/ring transitions while airborne
    const newBaseY = ballSurfaceCenterY(r);
    if (yOffset > 0 && newBaseY !== curBaseY) {
      yOffset = Math.max(0, yOffset + curBaseY - newBaseY);
    }

    if (yOffset > 0 || vy > 0) {
      vy -= 7.2 * dt;
      yOffset += vy * dt;
      if (yOffset <= 0) {
        yOffset = 0;
        vy = Math.abs(vy) > 0.15 ? -vy * 0.42 : 0;
      }
    }
  }

  if (capturedIdx < 0) {
    const rotEnd = startRotY + rotorDelta;
    const pIdx = Math.round((theta + rotEnd) / SEG_ANGLE);
    capturedIdx = ((pIdx % 38) + 38) % 38;
  }

  return { frames, deflectorHits, fretHits, capturedIdx, settleStep };
}

/**
 * Finds an authentic unwarped physical trajectory + natural rotor deceleration
 * that lands inside targetIdx.
 */
function solveSpinTrajectory({ targetIdx, startRotY, startBallAngle, spinId }) {
  const baseOmega = 24.5 + (spinId % 3) * 0.65;
  let rotorDelta = TWO_PI * 4.5 + (spinId % 5) * 0.35;
  let fallback = null;

  for (let iter = 0; iter < 6; iter++) {
    const sim = simulateBallTrajectory({ startBallAngle, omega0: baseOmega, startRotY, rotorDelta });
    fallback = { sim, rotorDelta };
    if (sim.capturedIdx === targetIdx) {
      return fallback;
    }
    const dIdx = shortestAngleDiff(targetIdx * SEG_ANGLE, sim.capturedIdx * SEG_ANGLE);
    const settleProgress = Math.min(1, sim.settleStep / SIM_STEPS / ROTOR_STOP_T);
    const easeVal = Math.max(0.4, rotorEase(settleProgress));
    rotorDelta += dIdx / easeVal;
  }

  for (let s = 1; s <= 16; s++) {
    for (const sign of [1, -1]) {
      const candidateDelta = rotorDelta + sign * s * 0.22 * SEG_ANGLE;
      const sim = simulateBallTrajectory({
        startBallAngle,
        omega0: baseOmega,
        startRotY,
        rotorDelta: candidateDelta,
      });
      if (sim.capturedIdx === targetIdx) {
        return { sim, rotorDelta: candidateDelta };
      }
    }
  }

  return fallback;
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
    ballRadius: POCKET_REST_R,
    ballY: POCKET_REST_Y,
    ballVisible: false,
    activeView: activeView || 'wide',
    focusOffset: new THREE.Vector3(0, 0, 0),
    currentLook: CAM_PRESETS.wide.look.clone(),
    parallax: new THREE.Vector2(0, 0),
    isSpinning: false,
    activeSpin: null,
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
    s.ballRadius = POCKET_REST_R;
    s.ballY = POCKET_REST_Y;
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
    renderer.shadowMap.type = THREE.PCFShadowMap;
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
    const rollAxis = new THREE.Vector3();
    const deltaQuat = new THREE.Quaternion();
    let lastNow = performance.now();
    let rafId;

    const renderLoop = (now) => {
      const frameDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const s = sceneRefs.current;

      const spin = s.activeSpin;
      if (spin) {
        const elapsed = now - spin.startTime;
        const t = Math.min(1, Math.max(0, elapsed / spin.duration));

        const rProgress = Math.min(1, t / ROTOR_STOP_T);
        s.rotY = spin.startRotY + spin.rotorDelta * rotorEase(rProgress);

        if (t >= TOP_CAM_T && !spin.switchedToTop) {
          spin.switchedToTop = true;
          s.focusOffset.set(0, 0, 0);
          s.activeView = 'top';
          onViewChangeRef.current?.('top');
        }

        if (t >= ZOOM_CAM_T && !spin.switchedToZoom) {
          spin.switchedToZoom = true;
          s.focusOffset.set(spin.focusPocketX * 0.52, 0, spin.focusPocketZ * 0.52);
          s.activeView = 'topZoom';
          onViewChangeRef.current?.('topZoom');
        }

        const exactStep = t * SIM_STEPS;
        const idx0 = Math.min(SIM_STEPS, Math.floor(exactStep));
        const idx1 = Math.min(SIM_STEPS, idx0 + 1);
        const frac = exactStep - idx0;

        while (
          spin.nextDeflectorIdx < spin.deflectorHits.length &&
          idx0 >= spin.deflectorHits[spin.nextDeflectorIdx].step
        ) {
          const hit = spin.deflectorHits[spin.nextDeflectorIdx];
          casinoAudio.playDeflectorClack(hit.strength, spin.nextDeflectorIdx);
          spin.nextDeflectorIdx += 1;
        }

        while (
          spin.nextFretIdx < spin.fretHits.length &&
          idx0 >= spin.fretHits[spin.nextFretIdx].step
        ) {
          const hit = spin.fretHits[spin.nextFretIdx];
          casinoAudio.playFretBounce(hit.vol, hit.kind, spin.nextFretIdx);
          spin.nextFretIdx += 1;
        }

        const f0 = spin.frames[idx0];
        const f1 = spin.frames[idx1];
        const prevAngle = s.ballAngle;
        const prevRadius = s.ballRadius;

        s.ballAngle = f0.theta + (f1.theta - f0.theta) * frac;
        s.ballRadius = f0.r + (f1.r - f0.r) * frac;
        s.ballY = f0.y + (f1.y - f0.y) * frac;

        // Physical rolling rotation of the ivory sphere
        if (s.ballMesh) {
          const dTheta = s.ballAngle - prevAngle;
          const dR = s.ballRadius - prevRadius;
          const arcDist = Math.hypot(dTheta * s.ballRadius, dR);
          if (arcDist > 0.0001) {
            rollAxis.set(Math.sin(s.ballAngle), 0, -Math.cos(s.ballAngle)).normalize();
            deltaQuat.setFromAxisAngle(rollAxis, (dTheta * s.ballRadius) / BALL_RADIUS);
            s.ballMesh.quaternion.premultiply(deltaQuat);
          }
        }

        // Subtle track-seam ticks proportional to ball speed while on outer track
        const tickStep = Math.floor(s.ballAngle / 1.05);
        if (tickStep !== spin.lastTickStep && s.ballRadius > 3.14) {
          spin.lastTickStep = tickStep;
          const speedRatio = Math.max(0.18, Math.min(1, f0.omega / 22));
          casinoAudio.playBallTick(0.025 * speedRatio, speedRatio);
        }

        if (t >= 1) {
          const rawFinal = spin.targetIdx * SEG_ANGLE - s.rotY;
          s.ballAngle = rawFinal + Math.round((s.ballAngle - rawFinal) / TWO_PI) * TWO_PI;
          s.ballRadius = POCKET_REST_R;
          s.ballY = POCKET_REST_Y;
          s.activeSpin = null;
          s.isSpinning = false;
          s.activeView = 'topZoom';
          s.dirtyFrames = 55;
          onViewChangeRef.current?.('topZoom');
          onCompleteRef.current?.();
        }
      }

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
            const camAlpha = 1 - Math.exp(-5.5 * frameDt);
            s.camera.position.lerp(targetPos, camAlpha);
            s.currentLook.lerp(targetLook, camAlpha);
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
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            for (const val of Object.values(mat)) {
              if (val && typeof val.dispose === 'function') val.dispose();
            }
            mat.dispose();
          }
        }
      });
      burlTex.dispose();
      tableDeckTex.dispose();
      mahoganyConeTex.dispose();
      pocketTex.dispose();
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
    casinoAudio.preloadCollisionSound();
    casinoAudio.playBallLaunch();
    casinoAudio.playWheelAndBallRoll(Math.max(1.5, (duration / 1000) * 0.62));

    const startRotY = s.rotY;
    const startBallAngle = ((s.ballAngle + (spinId % 7) * 0.55) % TWO_PI + TWO_PI) % TWO_PI;

    const { sim, rotorDelta } = solveSpinTrajectory({
      targetIdx,
      startRotY,
      startBallAngle,
      spinId: spinId || 0,
    });

    const finalRotY = startRotY + rotorDelta;
    const finalPocketAngle = targetIdx * SEG_ANGLE - finalRotY;

    s.ballAngle = sim.frames[0].theta;
    s.ballRadius = sim.frames[0].r;
    s.ballY = sim.frames[0].y;
    s.activeSpin = {
      startTime: performance.now(),
      duration,
      startRotY,
      rotorDelta,
      targetIdx,
      focusPocketX: Math.sin(finalPocketAngle) * 2.35,
      focusPocketZ: -Math.cos(finalPocketAngle) * 2.35,
      frames: sim.frames,
      deflectorHits: sim.deflectorHits,
      fretHits: sim.fretHits,
      nextDeflectorIdx: 0,
      nextFretIdx: 0,
      lastTickStep: -1,
      switchedToTop: false,
      switchedToZoom: false,
    };

    return () => {
      s.activeSpin = null;
      s.isSpinning = false;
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
