import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../services/soundEngine';
import type { AvatarConfig, ThemeId } from '../types/ui';
import { buildArticulatedAvatar3D, type ArticulatedAvatar3D, type CharacterAnimState } from './avatar3d';
import type { ChaosEvent } from './chaosEvents';
import {
  buildCanopyTree,
  buildDetailedBuilding,
  buildRealisticPineTree,
  buildThemeShowcaseProps,
  getWorldPalette,
} from './cityThemeProps';
import {
  CITY_STATIONS,
  detectDistrict,
  DISTRICTS,
  PLAYER_SPAWN,
  resolveCityCollisions,
  type CityStationDef,
  type DistrictDef,
} from './cityLayout';

export interface WorldPeerPlayer {
  id: string;
  codename: string;
  avatar: AvatarConfig;
  outfit_tag?: string;
  isImpostor?: boolean;
  status?: 'ACTIVE' | 'DROPPED';
}

export interface CityWorld3DProps {
  mode: 'title' | 'lobby' | 'explore' | 'reveal';
  themeId: ThemeId;
  myCodename: string;
  myAvatar: AvatarConfig;
  myRole?: 'AGENT' | 'IMPOSTOR';
  peers?: WorldPeerPlayer[];
  collectedScrolls?: string[];
  activeChaos?: ChaosEvent | null;
  screenHeadline?: string;
  joystickInputRef?: React.MutableRefObject<{ x: number; y: number }>;
  jumpTriggerRef?: React.MutableRefObject<number>;
  emoteTriggerRef?: React.MutableRefObject<{ type: 'wave' | 'dance' | 'celebrate'; seq: number }>;
  teleportRef?: React.MutableRefObject<{ x: number; z: number; seq: number }>;
  onDistrictChange?: (district: DistrictDef) => void;
  onNearbyStationChange?: (station: CityStationDef | null) => void;
  onNearbyPeerChange?: (peer: WorldPeerPlayer | null) => void;
}

function drawJumbotron(ctx: CanvasRenderingContext2D, headline: string, subline: string, accent: string) {
  ctx.fillStyle = '#1C1917';
  ctx.fillRect(0, 0, 512, 256);

  // Accent frame bars
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 240, 512, 16);

  ctx.fillStyle = '#FAF3E8';
  ctx.font = '800 50px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headline.slice(0, 20), 256, 108);

  ctx.fillStyle = accent;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(subline.slice(0, 32), 256, 174);
}

export const CityWorld3D: React.FC<CityWorld3DProps> = ({
  mode,
  themeId,
  myCodename,
  myAvatar,
  myRole = 'AGENT',
  peers = [],
  collectedScrolls = [],
  activeChaos = null,
  screenHeadline,
  joystickInputRef,
  jumpTriggerRef,
  emoteTriggerRef,
  teleportRef,
  onDistrictChange,
  onNearbyStationChange,
  onNearbyPeerChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const peersRef = useRef(peers);
  peersRef.current = peers;
  const scrollsRef = useRef(collectedScrolls);
  scrollsRef.current = collectedScrolls;
  const chaosRef = useRef(activeChaos);
  chaosRef.current = activeChaos;
  const screenTextRef = useRef(screenHeadline || 'PAIR AFFAIR');
  screenTextRef.current = screenHeadline || 'PAIR AFFAIR';

  const onDistrictRef = useRef(onDistrictChange);
  onDistrictRef.current = onDistrictChange;
  const onStationRef = useRef(onNearbyStationChange);
  onStationRef.current = onNearbyStationChange;
  const onPeerRef = useRef(onNearbyPeerChange);
  onPeerRef.current = onNearbyPeerChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const worldPalette = getWorldPalette(themeId);
    renderer.toneMappingExposure = worldPalette.exposure;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(worldPalette.sky);
    scene.fog = new THREE.Fog(worldPalette.fog, worldPalette.fogNear, worldPalette.fogFar);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 260);
    camera.position.set(0, 18, 52);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    // === CINEMATIC THEME-ADAPTIVE LIGHTING ===
    const hemi = new THREE.HemisphereLight(
      worldPalette.hemiSky,
      worldPalette.hemiGround,
      worldPalette.hemiIntensity
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(worldPalette.sunColor, worldPalette.sunIntensity);
    sun.position.set(36, 48, 38);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 145;
    const sd = 52;
    sun.shadow.camera.left = -sd;
    sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd;
    sun.shadow.camera.bottom = -sd;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const streetPointLights: THREE.PointLight[] = [];
    const lampBulbMats: THREE.MeshBasicMaterial[] = [];

    // === GROUND: THEME-ADAPTIVE PLAZA + AVENUES + SIDEWALKS ===
    const ground = new THREE.Mesh(
      track(new THREE.PlaneGeometry(240, 240)),
      track(new THREE.MeshStandardMaterial({ color: worldPalette.groundColor, roughness: 0.9 }))
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    const plazaMat = track(
      new THREE.MeshStandardMaterial({
        color: worldPalette.plazaColor,
        roughness: worldPalette.mode === 'tech' ? 0.45 : 0.85,
        metalness: worldPalette.mode === 'tech' ? 0.25 : 0.05,
      })
    );
    const asphaltMat = track(
      new THREE.MeshStandardMaterial({
        color: worldPalette.roadColor,
        roughness: worldPalette.mode === 'club' ? 0.35 : 0.85,
        metalness: worldPalette.mode === 'club' ? 0.3 : 0.08,
      })
    );
    const stripeMat = track(new THREE.MeshBasicMaterial({ color: worldPalette.stripeColor }));

    for (const d of DISTRICTS) {
      const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(d.radius - 1, d.radius - 0.6, 0.16, 28)), plazaMat);
      pad.position.set(d.x, 0, d.z);
      pad.receiveShadow = true;
      scene.add(pad);
    }

    // Main North-South Avenue & East-West Avenue
    const nsRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(8.5, 118)), asphaltMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.set(0, 0.02, 0);
    nsRoad.receiveShadow = true;
    scene.add(nsRoad);

    const ewRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(118, 8.5)), asphaltMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.set(0, 0.02, 2);
    ewRoad.receiveShadow = true;
    scene.add(ewRoad);

    // Outer Ring Road connecting districts
    const ring = new THREE.Mesh(track(new THREE.RingGeometry(36, 42, 48)), asphaltMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.015, 0);
    scene.add(ring);

    // White crosswalk & center dashes
    for (let z = -42; z <= 42; z += 5.5) {
      const dash = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 2.5)), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.035, z);
      scene.add(dash);
    }
    for (let x = -42; x <= 42; x += 5.5) {
      const dash = new THREE.Mesh(track(new THREE.PlaneGeometry(2.5, 0.28)), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.035, 2);
      scene.add(dash);
    }

    // Central Town Fountain Roundabout (QR Hub!)
    const fountainBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(3.2, 3.5, 0.55, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0xeae1d0, roughness: 0.7 }))
    );
    fountainBase.position.set(0, 0.28, 0);
    fountainBase.receiveShadow = true;
    scene.add(fountainBase);
    const fountainWater = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.65, 2.65, 0.35, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0x2fa6a8, roughness: 0.2, metalness: 0.12 }))
    );
    fountainWater.position.set(0, 0.42, 0);
    scene.add(fountainWater);

    // === SHARED URBAN STREETLAMPS (react to CITY BLACKOUT!) ===
    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.45, metalness: 0.5 }));
    const lampSpots: Array<[number, number]> = [
      [-6, 18], [6, 18], [-6, 32], [6, 32],
      [-20, 7], [20, 7], [-12, -20], [12, -20],
      [-24, -22], [24, -22], [-30, 12], [30, 12],
    ];
    lampSpots.forEach(([lx, lz], i) => {
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.16, 4.8, 8)), poleMat);
      pole.position.set(lx, 2.4, lz);
      pole.castShadow = true;
      scene.add(pole);

      const bMat = track(new THREE.MeshBasicMaterial({ color: worldPalette.lampBulb }));
      lampBulbMats.push(bMat);
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 10, 10)), bMat);
      bulb.position.set(lx, 4.95, lz);
      scene.add(bulb);

      if (i % 3 === 0) {
        const pt = new THREE.PointLight(worldPalette.lampLight, worldPalette.lampIntensity, 26, 1.4);
        pt.position.set(lx, 4.8, lz);
        streetPointLights.push(pt);
        scene.add(pt);
      }
    });

    // === THEME-EXCLUSIVE SHOWCASE PROPS (Tech Computers/Racks | Club DJ/Lasers | Festival Lights) ===
    const themeShowcase = buildThemeShowcaseProps(scene, worldPalette.mode, lampSpots, track);

    // === REALISTIC MULTI-TIER PINE & BOULEVARD CANOPY TREES ===
    const pineSpots: Array<[number, number, number]> = [
      [-16, 18, 1.05], [16, 18, 0.98], [-19, 28, 1.15], [19, 28, 1.1],
      [-7, 36, 0.95], [7, 36, 1.02], [-28, -16, 1.12], [28, -16, 1.08],
      [-45, 16, 1.2], [45, 16, 1.18], [-44, -22, 1.15], [44, -22, 1.22],
      [-14, -44, 1.1], [14, -44, 1.1],
    ];
    pineSpots.forEach(([tx, tz, sc]) => {
      scene.add(buildRealisticPineTree(tx, tz, sc, worldPalette.mode, track));
    });
    const canopySpots: Array<[number, number, number]> = [
      [-8, 9, 0.9], [8, 9, 0.95], [-18, -5, 1.0], [18, -5, 1.0],
      [-8, -10, 0.88], [8, -10, 0.88], [22, 20, 1.05], [-22, 20, 1.05],
    ];
    canopySpots.forEach(([tx, tz, sc]) => {
      scene.add(buildCanopyTree(tx, tz, sc, worldPalette.mode, track));
    });

    // === CYCLING TRAFFIC LIGHT AT CENTRAL INTERSECTION ===
    const tPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.14, 4.6, 8)), poleMat);
    tPost.position.set(5.2, 2.3, 6.2);
    scene.add(tPost);
    const tBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 1.55, 0.45)), poleMat);
    tBox.position.set(5.2, 4.3, 6.2);
    scene.add(tBox);
    const redL = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 8, 8)), track(new THREE.MeshBasicMaterial({ color: 0xe0534a })));
    redL.position.set(5.2, 4.72, 6.45);
    scene.add(redL);
    const ambL = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 8, 8)), track(new THREE.MeshBasicMaterial({ color: 0x554422 })));
    ambL.position.set(5.2, 4.3, 6.45);
    scene.add(ambL);
    const grnL = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 8, 8)), track(new THREE.MeshBasicMaterial({ color: 0x208b64 })));
    grnL.position.set(5.2, 3.88, 6.45);
    scene.add(grnL);

    // === DISTRICT 1: CHRISTMAS WINTER STREET ===
    // Giant decorated Christmas Tree
    const treeG = new THREE.Group();
    treeG.position.set(0, 0.08, 22);
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.8, 2.0, 8)), track(new THREE.MeshStandardMaterial({ color: 0x5b3b24 })));
    trunk.position.y = 1.0;
    treeG.add(trunk);
    const pineMat = track(new THREE.MeshStandardMaterial({ color: 0x1e6e48, flatShading: true }));
    [[3.6, 3.8, 3.2], [2.75, 3.2, 5.4], [1.85, 2.6, 7.2]].forEach(([r, h, y]) => {
      const cone = new THREE.Mesh(track(new THREE.ConeGeometry(r, h, 10)), pineMat);
      cone.position.y = y;
      cone.castShadow = true;
      treeG.add(cone);
    });
    const treeStar = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.68, 0)),
      track(new THREE.MeshBasicMaterial({ color: 0xffd166 }))
    );
    treeStar.position.y = 9.0;
    treeG.add(treeStar);
    // Warm ornaments
    [0xe0534a, 0xe8b84b, 0xfaf3e8, 0xee7b30].forEach((c, idx) => {
      const mat = track(new THREE.MeshBasicMaterial({ color: c }));
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + idx * 0.6;
        const rad = 2.6 - idx * 0.45;
        const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 8, 8)), mat);
        orb.position.set(Math.cos(a) * rad, 2.8 + idx * 1.45, Math.sin(a) * rad);
        treeG.add(orb);
      }
    });
    scene.add(treeG);

    // Wooden Christmas Market Chalets
    const chaletWallMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.85 }));
    const burgundyMat = track(new THREE.MeshStandardMaterial({ color: 0x6e2233, roughness: 0.7 }));
    const snowMat = track(new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.7 }));
    [[-11, 24], [11, 24]].forEach(([cx, cz]) => {
      const booth = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 3.2, 3.6)), chaletWallMat);
      booth.position.set(cx, 1.6, cz);
      booth.castShadow = true;
      booth.receiveShadow = true;
      scene.add(booth);
      const roof = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.55, 4.2)), burgundyMat);
      roof.position.set(cx, 3.45, cz);
      roof.rotation.x = 0.08;
      scene.add(roof);
      const dusting = new THREE.Mesh(track(new THREE.BoxGeometry(5.3, 0.16, 3.9)), snowMat);
      dusting.position.set(cx, 3.78, cz);
      scene.add(dusting);
      // Warm storefront window
      const win = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.35, 0.12)), track(new THREE.MeshBasicMaterial({ color: 0xffd78a })));
      win.position.set(cx, 1.8, cz + 1.84);
      scene.add(win);
    });

    // Outdoor Turquoise Ice Skating Rink
    const rink = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.2, 5.2, 0.14, 24)),
      track(new THREE.MeshStandardMaterial({ color: 0x8fd3dc, roughness: 0.12, metalness: 0.18 }))
    );
    rink.position.set(-10, 0.15, 33);
    scene.add(rink);

    // === DISTRICT 2: HACKATHON CAMPUS (MODERN GLASS ARCHITECTURE) ===
    const glassMat = track(new THREE.MeshStandardMaterial({ color: 0x4b7482, roughness: 0.18, metalness: 0.65 }));
    const concreteMat = track(new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.8 }));
    const hackTower = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 13.5, 8.6)), glassMat);
    hackTower.position.set(38, 6.75, -2);
    hackTower.castShadow = true;
    hackTower.receiveShadow = true;
    scene.add(hackTower);
    // Horizontal concrete slab floors
    [3.2, 6.4, 9.6, 13.5].forEach((fy) => {
      const slab = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 0.55, 9.2)), concreteMat);
      slab.position.set(38, fy, -2);
      scene.add(slab);
    });
    // Campus Emerald accent sign
    const hackSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.35, 1.4, 7.0)),
      track(new THREE.MeshBasicMaterial({ color: 0x208b64 }))
    );
    hackSign.position.set(32.9, 10.8, -2);
    scene.add(hackSign);

    // Food Truck (Mustard Yellow!)
    const truck = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.0, 3.0, 2.8)),
      track(new THREE.MeshStandardMaterial({ color: 0xe8b84b, roughness: 0.45 }))
    );
    truck.position.set(30, 1.5, 12);
    truck.castShadow = true;
    scene.add(truck);

    // === DISTRICT 3: COLLEGE FEST STREET (CONCERT STAGE & GRAFFITI WALLS) ===
    const stageDeck = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 1.2, 12)), track(new THREE.MeshStandardMaterial({ color: 0x24262b })));
    stageDeck.position.set(-39, 0.6, 0);
    stageDeck.castShadow = true;
    scene.add(stageDeck);
    const festBackdrop = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.2, 6.5, 11.2)),
      track(new THREE.MeshStandardMaterial({ color: 0xee7b30 }))
    );
    festBackdrop.position.set(-42.5, 4.0, 0);
    scene.add(festBackdrop);
    // Sweeping festival stage beams
    const stageBeamL = new THREE.Mesh(
      track(new THREE.ConeGeometry(2.8, 13, 12, 1, true)),
      track(new THREE.MeshBasicMaterial({ color: 0xff8c42, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }))
    );
    stageBeamL.position.set(-35, 5.5, -3);
    stageBeamL.rotation.z = -0.5;
    scene.add(stageBeamL);
    const stageBeamR = new THREE.Mesh(
      track(new THREE.ConeGeometry(2.8, 13, 12, 1, true)),
      track(new THREE.MeshBasicMaterial({ color: 0x2fa6a8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }))
    );
    stageBeamR.position.set(-35, 5.5, 3);
    stageBeamR.rotation.z = -0.5;
    scene.add(stageBeamR);

    // === DISTRICT 4: WINTER NIGHT MARKET (BONFIRE LOUNGE & STEAM) ===
    const nmCafe = new THREE.Mesh(
      track(new THREE.BoxGeometry(8.0, 5.6, 5.6)),
      track(new THREE.MeshStandardMaterial({ color: 0x8f4b3e, roughness: 0.8 }))
    );
    nmCafe.position.set(-31, 2.8, -34);
    nmCafe.castShadow = true;
    scene.add(nmCafe);
    const fireRing = new THREE.Mesh(track(new THREE.CylinderGeometry(1.3, 1.5, 0.5, 10)), poleMat);
    fireRing.position.set(-24, 0.25, -27);
    scene.add(fireRing);
    const nmFlame = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.85, 2.0, 7)),
      track(new THREE.MeshBasicMaterial({ color: 0xee7b30 }))
    );
    nmFlame.position.set(-24, 1.35, -27);
    scene.add(nmFlame);

    // Rising steam puffs above food truck & bonfire
    const steamMat = track(new THREE.MeshBasicMaterial({ color: 0xfff8ef, transparent: true, opacity: 0.45 }));
    const steamPuffs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 8, 8)), steamMat);
      puff.position.set(i < 3 ? 30 : -24, 3.2 + (i % 3) * 1.1, i < 3 ? 12 : -27);
      steamPuffs.push(puff);
      scene.add(puff);
    }

    // === DISTRICT 5: MYSTERY QUARTER (BRICK ALLEYS & CLUE DROP) ===
    const brickDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c363e, roughness: 0.88 }));
    const mBlockA = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 8.2, 6.0)), brickDarkMat);
    mBlockA.position.set(32, 4.1, -34);
    mBlockA.castShadow = true;
    scene.add(mBlockA);
    const mBlockB = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 6.5, 4.0)), concreteMat);
    mBlockB.position.set(18, 3.25, -36);
    mBlockB.castShadow = true;
    scene.add(mBlockB);

    const clueScrollMesh = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.75, 0)),
      track(new THREE.MeshStandardMaterial({ color: 0xe8b84b, emissive: 0xee7b30, emissiveIntensity: 0.5 }))
    );
    clueScrollMesh.position.set(24, 1.8, -28);
    scene.add(clueScrollMesh);

    // === DISTRICT 6: GRAND REVEAL PLAZA + LIVE JUMBOTRON SCREEN ===
    const jumbotronCanvas = document.createElement('canvas');
    jumbotronCanvas.width = 512;
    jumbotronCanvas.height = 256;
    const jCtx = jumbotronCanvas.getContext('2d')!;
    drawJumbotron(jCtx, 'PAIR AFFAIR', worldPalette.jumbotronSub, worldPalette.jumbotronAccent);
    const jTex = track(new THREE.CanvasTexture(jumbotronCanvas));
    jTex.colorSpace = THREE.SRGBColorSpace;
    const jFrame = new THREE.Mesh(track(new THREE.BoxGeometry(13.2, 6.6, 1.2)), poleMat);
    jFrame.position.set(0, 5.2, -33.2);
    jFrame.castShadow = true;
    scene.add(jFrame);
    const jScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(12.2, 5.7)),
      track(new THREE.MeshBasicMaterial({ map: jTex }))
    );
    jScreen.position.set(0, 5.2, -32.5);
    scene.add(jScreen);

    // === REALISTIC ARCHITECTURAL CITY BLOCKS & DISTANT SKYLINE (lit window grids, penthouses, spires!) ===
    [
      [-55, -20, 12, 24, 12], [-56, 18, 11, 20, 14],
      [56, -18, 12, 26, 12], [56, 22, 11, 18, 12],
      [-28, -56, 14, 22, 10], [28, -56, 14, 28, 10],
      [0, -60, 16, 21, 10], [-44, -46, 11, 17, 11],
      [44, -46, 11, 19, 11],
    ].forEach(([bx, bz, bw, bh, bd], i) => {
      scene.add(buildDetailedBuilding(bx, bz, bw, bh, bd, worldPalette.mode, i + 3, track));
    });

    // === MOVING STYLIZED CARS + FESTIVAL SHUTTLE BUS ===
    interface Vehicle { group: THREE.Group; angle: number; speed: number; radius: number; }
    const vehicles: Vehicle[] = [];
    const carColors = [0xe0534a, 0xe8b84b, 0x208b64, 0xfaf3e8, 0xee7b30];
    for (let i = 0; i < 5; i++) {
      const vg = new THREE.Group();
      const isBus = i === 0;
      const bodyLen = isBus ? 5.6 : 3.2;
      const bodyH = isBus ? 1.8 : 1.0;
      const hull = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.75, bodyH, bodyLen)),
        track(new THREE.MeshStandardMaterial({ color: carColors[i], roughness: 0.35, metalness: 0.2 }))
      );
      hull.position.y = isBus ? 1.15 : 0.72;
      hull.castShadow = true;
      vg.add(hull);
      if (!isBus) {
        const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.7, 1.8)), track(new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.2 })));
        cab.position.y = 1.5;
        vg.add(cab);
      }
      // Headlights
      const hlMat = track(new THREE.MeshBasicMaterial({ color: 0xfff6c2 }));
      [-0.55, 0.55].forEach((hx) => {
        const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.16, 0.08)), hlMat);
        hl.position.set(hx, 0.75, bodyLen / 2 + 0.02);
        vg.add(hl);
      });
      vehicles.push({
        group: vg,
        angle: (i / 5) * Math.PI * 2,
        speed: isBus ? 0.18 : 0.28 + (i % 2) * 0.06,
        radius: i % 2 === 0 ? 37.8 : 40.2,
      });
      scene.add(vg);
    }

    // === LIGHT FESTIVE SNOWFALL ===
    const snowCount = 150;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 110;
      snowPos[i * 3 + 1] = Math.random() * 28;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    const snowGeo = track(new THREE.BufferGeometry());
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snow = new THREE.Points(
      snowGeo,
      track(
        new THREE.PointsMaterial({
          color: worldPalette.particleColor,
          size: worldPalette.particleSize,
          transparent: true,
          opacity: 0.82,
        })
      )
    );
    scene.add(snow);

    // === FIREWORKS BURST POOL (ACTIVE DURING FESTIVAL SURPRISE / REVEAL) ===
    const fwCount = 60;
    const fwPos = new Float32Array(fwCount * 3);
    const fwVel: Array<[number, number, number]> = [];
    for (let i = 0; i < fwCount; i++) {
      fwPos[i * 3] = 0; fwPos[i * 3 + 1] = -20; fwPos[i * 3 + 2] = -26;
      const a = Math.random() * Math.PI * 2;
      const e = (Math.random() - 0.2) * Math.PI;
      const spd = 4 + Math.random() * 7;
      fwVel.push([Math.cos(a) * Math.cos(e) * spd, Math.sin(e) * spd + 5, Math.sin(a) * Math.cos(e) * spd]);
    }
    const fwGeo = track(new THREE.BufferGeometry());
    fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3));
    const fwPts = new THREE.Points(
      fwGeo,
      track(new THREE.PointsMaterial({ color: 0xffd166, size: 0.65, transparent: true, opacity: 0.9 }))
    );
    scene.add(fwPts);
    let fwAge = 10;

    // === PLAYABLE GEN-Z 3D AVATAR ===
    const myChar = buildArticulatedAvatar3D(myAvatar, {
      label: myCodename,
      isImpostor: myRole === 'IMPOSTOR',
    });
    myChar.root.position.set(PLAYER_SPAWN.x, 0, PLAYER_SPAWN.z);
    scene.add(myChar.root);

    // === REAL CONNECTED PEER PLAYERS ONLY (ZERO FAKE BOTS) ===
    const peerChars = new Map<string, { char: ArticulatedAvatar3D; data: WorldPeerPlayer }>();
    const syncPeers = () => {
      const active = peersRef.current.filter((p) => p.status !== 'DROPPED');
      const ids = new Set(active.map((p) => p.id));
      for (const [id, entry] of peerChars.entries()) {
        if (!ids.has(id)) {
          scene.remove(entry.char.root);
          entry.char.dispose();
          peerChars.delete(id);
        }
      }
      const spots: Array<[number, number]> = [
        [-4.5, 29], [4.5, 29], [24, 5], [27, 8], [-25, 4], [-28, 7],
        [-21, -24], [21, -24], [-4, -18], [4, -18], [-6, 4], [6, 4],
      ];
      active.forEach((p, idx) => {
        if (!peerChars.has(p.id)) {
          const [sx, sz] = spots[idx % spots.length];
          const ch = buildArticulatedAvatar3D(p.avatar, { label: p.codename, isImpostor: Boolean(p.isImpostor) });
          ch.root.position.set(sx, 0, sz);
          ch.root.rotation.y = Math.atan2(-sx, -sz);
          scene.add(ch.root);
          peerChars.set(p.id, { char: ch, data: p });
        }
      });
    };
    syncPeers();

    // === CONTROLS ===
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === ' ' && modeRef.current === 'explore') {
        e.preventDefault();
        triggerJump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let camYaw = 0;
    let camPitch = 0.36;
    let camDist = 11.2;
    let dragging = false;
    let lastPX = 0;
    let lastPY = 0;
    const onPtrDown = (e: PointerEvent) => { dragging = true; lastPX = e.clientX; lastPY = e.clientY; };
    const onPtrMove = (e: PointerEvent) => {
      if (!dragging || modeRef.current === 'title') return;
      camYaw -= (e.clientX - lastPX) * 0.006;
      camPitch = Math.max(0.18, Math.min(0.86, camPitch + (e.clientY - lastPY) * 0.004));
      lastPX = e.clientX;
      lastPY = e.clientY;
    };
    const onPtrUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => { camDist = Math.max(6, Math.min(24, camDist + e.deltaY * 0.01)); };
    renderer.domElement.addEventListener('pointerdown', onPtrDown);
    window.addEventListener('pointermove', onPtrMove);
    window.addEventListener('pointerup', onPtrUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    // State vars
    let px = PLAYER_SPAWN.x;
    let pz = PLAYER_SPAWN.z;
    let py = 0;
    let vy = 0;
    let onGround = true;
    let facing = Math.PI;
    let lastJumpSeq = jumpTriggerRef?.current ?? 0;
    let lastEmoteSeq = emoteTriggerRef?.current.seq ?? 0;
    let lastTeleportSeq = teleportRef?.current.seq ?? 0;
    let emoteUntil = 0;
    let activeEmote: CharacterAnimState = 'wave';
    let lastStep = 0;
    let lastDistrictId = '';
    let lastStationId: string | null = null;
    let lastPeerId: string | null = null;
    let lastScreenSig = '';
    let lastPeerSync = 0;

    const triggerJump = () => {
      if (onGround) { vy = 8.4; onGround = false; soundEngine.playJump(); }
    };

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;

      if (t - lastPeerSync > 1.2) { lastPeerSync = t; syncPeers(); }

      // Moving city vehicles around outer ring avenue
      for (const v of vehicles) {
        v.angle += v.speed * dt;
        const vx = Math.cos(v.angle) * v.radius;
        const vz = Math.sin(v.angle) * v.radius;
        v.group.position.set(vx, 0, vz);
        v.group.rotation.y = -v.angle;
      }

      // Cycling traffic light (6s cycle)
      const tlPhase = Math.floor(t / 2.2) % 3;
      (redL.material as THREE.MeshBasicMaterial).color.setHex(tlPhase === 0 ? 0xff453a : 0x3b1b1a);
      (ambL.material as THREE.MeshBasicMaterial).color.setHex(tlPhase === 1 ? 0xffc43d : 0x3b3018);
      (grnL.material as THREE.MeshBasicMaterial).color.setHex(tlPhase === 2 ? 0x30d158 : 0x163320);

      // Blackout chaos effect on streetlights
      const isBlackout = chaosRef.current?.id === 'blackout';
      streetPointLights.forEach((pt, idx) => {
        pt.intensity = isBlackout ? 2.5 + Math.sin(t * 14 + idx) * 1.8 : worldPalette.lampIntensity;
        pt.color.setHex(isBlackout ? 0xff9f1c : worldPalette.lampLight);
      });
      lampBulbMats.forEach((m) => m.color.setHex(isBlackout ? 0x6b3f16 : worldPalette.lampBulb));
      sun.intensity = isBlackout ? 0.45 : worldPalette.sunIntensity;
      hemi.intensity = isBlackout ? 0.3 : worldPalette.hemiIntensity;

      // Live theme-specific showcase animations (holograms / club equalizer & lasers / lanterns)
      themeShowcase.update(t, dt);

      // Steam puffs rising
      steamPuffs.forEach((puff, i) => {
        puff.position.y += dt * 1.1;
        if (puff.position.y > 7.5) puff.position.y = 3.2;
        puff.scale.setScalar(0.6 + (puff.position.y - 3.2) * 0.16);
        void i;
      });

      // Stage beam sweep
      stageBeamL.rotation.z = -0.5 + Math.sin(t * 1.4) * 0.28;
      stageBeamR.rotation.z = -0.5 + Math.cos(t * 1.2) * 0.28;

      // Clue drop spin
      const scrollGot = scrollsRef.current.includes('st-mystery-scroll');
      clueScrollMesh.visible = !scrollGot;
      if (!scrollGot) {
        clueScrollMesh.rotation.y = t * 1.8;
        clueScrollMesh.position.y = 1.7 + Math.sin(t * 3) * 0.25;
      }

      // Live Jumbotron Screen Canvas update
      const chaosNow = chaosRef.current;
      const headTxt = chaosNow ? chaosNow.headline : screenTextRef.current;
      const subTxt = chaosNow ? chaosNow.screenMessage : worldPalette.jumbotronSub;
      const accTxt = chaosNow ? chaosNow.accent : worldPalette.jumbotronAccent;
      const sig = `${headTxt}|${subTxt}|${accTxt}`;
      if (sig !== lastScreenSig) {
        lastScreenSig = sig;
        drawJumbotron(jCtx, headTxt, subTxt, accTxt);
        jTex.needsUpdate = true;
      }

      // Fireworks trigger during festival surprise or reveal mode
      if (chaosNow?.id === 'festival_surprise' || modeRef.current === 'reveal') {
        if (fwAge > 3.2) {
          fwAge = 0;
          const fa = fwGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < fwCount; i++) {
            fa.setXYZ(i, (Math.random() - 0.5) * 6, 12, -26);
          }
          fa.needsUpdate = true;
        }
      }
      if (fwAge < 3.0) {
        fwAge += dt;
        const fa = fwGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < fwCount; i++) {
          fa.setXYZ(
            i,
            fa.getX(i) + fwVel[i][0] * dt,
            fa.getY(i) + (fwVel[i][1] - fwAge * 7.5) * dt,
            fa.getZ(i) + fwVel[i][2] * dt
          );
        }
        fa.needsUpdate = true;
        (fwPts.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - fwAge / 3.0);
      }

      // Theme particles (snow / rising tech data / club sparks / embers)
      const sAttr = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let sy = sAttr.getY(i) - dt * worldPalette.particleSpeed;
        if (sy < 0) sy = 27;
        if (sy > 28) sy = 0.2;
        sAttr.setY(i, sy);
      }
      sAttr.needsUpdate = true;

      // External teleport / jump / emote triggers
      if (teleportRef && teleportRef.current.seq !== lastTeleportSeq) {
        lastTeleportSeq = teleportRef.current.seq;
        px = teleportRef.current.x;
        pz = teleportRef.current.z;
        py = 0; vy = 0; onGround = true;
      }
      if (jumpTriggerRef && jumpTriggerRef.current !== lastJumpSeq) {
        lastJumpSeq = jumpTriggerRef.current;
        triggerJump();
      }
      if (emoteTriggerRef && emoteTriggerRef.current.seq !== lastEmoteSeq) {
        lastEmoteSeq = emoteTriggerRef.current.seq;
        activeEmote = emoteTriggerRef.current.type;
        emoteUntil = t + 2.4;
      }

      // === PLAYER MOVEMENT ===
      let mx = 0, mz = 0, running = false;
      if (modeRef.current === 'explore') {
        if (keys.has('w') || keys.has('arrowup')) mz -= 1;
        if (keys.has('s') || keys.has('arrowdown')) mz += 1;
        if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
        if (keys.has('d') || keys.has('arrowright')) mx += 1;
        if (keys.has('q')) camYaw += dt * 1.8;
        running = keys.has('shift');

        const joy = joystickInputRef?.current;
        if (joy && (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08)) {
          mx += joy.x; mz += joy.y;
          if (Math.hypot(joy.x, joy.y) > 0.72) running = true;
        }
      }

      const mag = Math.hypot(mx, mz);
      const moving = mag > 0.08;
      if (moving) {
        const nx = mx / Math.max(1, mag);
        const nz = mz / Math.max(1, mag);
        const sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
        const dx = nx * cosY + nz * sinY;
        const dz = -nx * sinY + nz * cosY;
        const speed = running ? 11.8 : 7.2;
        const col = resolveCityCollisions(px + dx * speed * dt, pz + dz * speed * dt);
        px = col.x; pz = col.z;
        facing = Math.atan2(dx, dz);
        if (onGround && t - lastStep > (running ? 0.28 : 0.4)) {
          lastStep = t;
          soundEngine.playFootstep();
        }
      }

      vy -= 22 * dt;
      py += vy * dt;
      if (py <= 0) { py = 0; vy = 0; onGround = true; }

      myChar.root.position.set(px, py, pz);
      myChar.root.rotation.y += (facing - myChar.root.rotation.y) * 0.22;

      const anim: CharacterAnimState = !onGround
        ? 'jump'
        : t < emoteUntil && !moving
        ? activeEmote
        : modeRef.current === 'lobby'
        ? 'wave'
        : modeRef.current === 'reveal'
        ? 'celebrate'
        : moving
        ? running ? 'run' : 'walk'
        : 'idle';
      myChar.updateAnimation(t, dt, anim, moving);

      let pi = 0;
      for (const e of peerChars.values()) {
        e.char.updateAnimation(t + pi * 0.6, dt, modeRef.current === 'reveal' ? 'celebrate' : 'idle', false);
        pi++;
      }

      // District change detection
      if (modeRef.current === 'explore') {
        const dNow = detectDistrict(px, pz);
        if (dNow.id !== lastDistrictId) {
          lastDistrictId = dNow.id;
          onDistrictRef.current?.(dNow);
          soundEngine.startAmbient(dNow.musicMood);
        }

        let nearS: CityStationDef | null = null;
        let bd = Infinity;
        for (const s of CITY_STATIONS) {
          if (s.kind === 'clue_scroll' && scrollsRef.current.includes(s.id)) continue;
          const dist = Math.hypot(px - s.x, pz - s.z);
          if (dist < s.radius && dist < bd) { bd = dist; nearS = s; }
        }
        if ((nearS?.id ?? null) !== lastStationId) {
          lastStationId = nearS?.id ?? null;
          onStationRef.current?.(nearS);
        }

        let nearP: WorldPeerPlayer | null = null;
        let bp = 3.8;
        for (const e of peerChars.values()) {
          const dist = Math.hypot(px - e.char.root.position.x, pz - e.char.root.position.z);
          if (dist < bp) { bp = dist; nearP = e.data; }
        }
        if ((nearP?.id ?? null) !== lastPeerId) {
          lastPeerId = nearP?.id ?? null;
          onPeerRef.current?.(nearP);
        }
      }

      // Camera framing
      if (modeRef.current === 'title') {
        const a = t * 0.12;
        camera.position.set(Math.sin(a) * 52, 22 + Math.sin(t * 0.25) * 2, Math.cos(a) * 52);
        camera.lookAt(0, 3.5, 0);
      } else if (modeRef.current === 'lobby') {
        camera.position.lerp(new THREE.Vector3(Math.sin(t * 0.22) * 7, 5.2, 41), 0.05);
        camera.lookAt(0, 2.2, 24);
      } else if (modeRef.current === 'reveal') {
        camera.position.lerp(new THREE.Vector3(Math.sin(t * 0.3) * 12, 7.2, -12), 0.05);
        camera.lookAt(0, 4.2, -31);
      } else {
        const tp = new THREE.Vector3(
          px + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
          py + Math.sin(camPitch) * camDist + 2.2,
          pz + Math.cos(camYaw) * Math.cos(camPitch) * camDist
        );
        camera.position.lerp(tp, 0.12);
        camera.lookAt(px, py + 1.6, pz);
      }

      renderer.render(scene, camera);
    };

    loop();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPtrDown);
      window.removeEventListener('pointermove', onPtrMove);
      window.removeEventListener('pointerup', onPtrUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      myChar.dispose();
      for (const e of peerChars.values()) e.char.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [themeId, myCodename, myAvatar, myRole]);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#2D2A27] p-6 text-center text-[#FAF3E8]">
        <div className="urban-sheet rounded-3xl p-6 max-w-sm space-y-2">
          <h2 className="font-display font-bold text-xl">3D City Unavailable</h2>
          <p className="text-sm text-[#6B5E51]">
            WebGL is unavailable on this browser, so you can continue using QR codes, clues, and voting directly!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-screen h-[100dvh] z-0 touch-none cursor-grab active:cursor-grabbing"
    />
  );
};
