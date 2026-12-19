import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../services/soundEngine';
import type { AvatarConfig, ThemeId } from '../types/ui';
import { buildArticulatedAvatar3D, type ArticulatedAvatar3D, type CharacterAnimState } from './avatar3d';
import {
  BRIDGES,
  getGroundHeight,
  ISLANDS,
  PLAYER_SPAWN,
  QUEST_STATIONS,
  resolveObstacles,
  WATER_Y,
  type QuestStationDef,
} from './worldLayout';

export interface WorldPeerPlayer {
  id: string;
  codename: string;
  avatar: AvatarConfig;
  outfit_tag?: string;
  isImpostor?: boolean;
  status?: 'ACTIVE' | 'DROPPED';
}

export interface IslandWorld3DProps {
  mode: 'title' | 'lobby' | 'explore' | 'reveal';
  themeId: ThemeId;
  myCodename: string;
  myAvatar: AvatarConfig;
  myRole?: 'AGENT' | 'IMPOSTOR';
  peers?: WorldPeerPlayer[];
  collectedScrolls?: string[];
  joystickInputRef?: React.MutableRefObject<{ x: number; y: number }>;
  jumpTriggerRef?: React.MutableRefObject<number>;
  emoteTriggerRef?: React.MutableRefObject<{ type: 'wave' | 'dance' | 'celebrate'; seq: number }>;
  onNearbyStationChange?: (station: QuestStationDef | null) => void;
  onNearbyPeerChange?: (peer: WorldPeerPlayer | null) => void;
}

const SKY_COLORS: Record<ThemeId, { top: number; fog: number; sun: number; water: number }> = {
  winter: { top: 0x8de0f2, fog: 0xbfeef7, sun: 0xfff5dc, water: 0x2ec4c6 },
  newyear: { top: 0xffd18a, fog: 0xffe4b8, sun: 0xffe6b0, water: 0x2ab7ca },
  lohri: { top: 0xffb36b, fog: 0xffd7a3, sun: 0xffd085, water: 0x2ca6a4 },
  hackathon: { top: 0x9be7dc, fog: 0xd0f5ef, sun: 0xfffbe8, water: 0x22b8cf },
  anime: { top: 0xffc6b8, fog: 0xffe2d6, sun: 0xfff1d6, water: 0x3ec5d6 },
  social: { top: 0xffe099, fog: 0xfff0cc, sun: 0xfff6dc, water: 0x2ec4c6 },
  custom: { top: 0xa3e7e0, fog: 0xd4f4ee, sun: 0xfff6e0, water: 0x2ec4c6 },
};

export const IslandWorld3D: React.FC<IslandWorld3DProps> = ({
  mode,
  themeId,
  myCodename,
  myAvatar,
  myRole = 'AGENT',
  peers = [],
  collectedScrolls = [],
  joystickInputRef,
  jumpTriggerRef,
  emoteTriggerRef,
  onNearbyStationChange,
  onNearbyPeerChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  // Refs for fresh props without recreating the entire WebGL world
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const peersRef = useRef(peers);
  peersRef.current = peers;
  const scrollsRef = useRef(collectedScrolls);
  scrollsRef.current = collectedScrolls;
  const onStationRef = useRef(onNearbyStationChange);
  onStationRef.current = onNearbyStationChange;
  const onPeerRef = useRef(onNearbyPeerChange);
  onPeerRef.current = onNearbyPeerChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const palette = SKY_COLORS[themeId] || SKY_COLORS.winter;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.top);
    scene.fog = new THREE.Fog(palette.fog, 42, 132);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 220);
    camera.position.set(0, 18, 42);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    // === SUNLIT MAGICAL LIGHTING ===
    const hemi = new THREE.HemisphereLight(0xdff8ff, 0x62b856, 1.05);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(palette.sun, 1.85);
    sun.position.set(28, 44, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 120;
    const d = 42;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    // Warm rim fill from bonfire side
    const bonfireLight = new THREE.PointLight(0xff9a3c, 22, 22, 1.4);
    bonfireLight.position.set(-24, 3.2, 4);
    scene.add(bonfireLight);

    // Stage spotlight
    const stageLight = new THREE.PointLight(0xffe066, 18, 22, 1.3);
    stageLight.position.set(-14, 7, -24);
    scene.add(stageLight);

    // === ANIMATED TURQUOISE OCEAN ===
    const waterGeo = track(new THREE.PlaneGeometry(240, 240, 30, 30));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = track(
      new THREE.MeshStandardMaterial({
        color: palette.water,
        roughness: 0.24,
        metalness: 0.08,
        flatShading: true,
      })
    );
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = WATER_Y;
    water.receiveShadow = true;
    scene.add(water);
    const waterBaseY = Float32Array.from(
      (waterGeo.attributes.position as THREE.BufferAttribute).array
    );

    // === BUILD 6 COLOURFUL INTERCONNECTED ISLANDS ===
    const foamMat = track(new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.72 }));

    for (const isl of ISLANDS) {
      const grp = new THREE.Group();
      grp.position.set(isl.x, 0, isl.z);

      // Rocky warm cliff base dipping into ocean
      const cliffGeo = track(new THREE.CylinderGeometry(isl.radius, isl.radius + 1.35, 3.2, 18));
      const cliffMat = track(new THREE.MeshStandardMaterial({ color: isl.cliffColor, flatShading: true, roughness: 0.9 }));
      const cliff = new THREE.Mesh(cliffGeo, cliffMat);
      cliff.position.y = isl.topY - 1.68;
      cliff.receiveShadow = true;
      grp.add(cliff);

      // Sandy buttercream shoreline rim
      const sandGeo = track(new THREE.CylinderGeometry(isl.radius + 0.18, isl.radius + 0.35, 0.38, 18));
      const sandMat = track(new THREE.MeshStandardMaterial({ color: isl.sandColor, flatShading: true, roughness: 0.85 }));
      const sand = new THREE.Mesh(sandGeo, sandMat);
      sand.position.y = isl.topY - 0.19;
      sand.receiveShadow = true;
      grp.add(sand);

      // Lush grassy domed meadow top
      const grassGeo = track(new THREE.CylinderGeometry(isl.radius - 0.7, isl.radius + 0.05, 0.38, 18));
      const grassMat = track(new THREE.MeshStandardMaterial({ color: isl.grassColor, flatShading: true, roughness: 0.78 }));
      const grass = new THREE.Mesh(grassGeo, grassMat);
      grass.position.y = isl.topY - 0.02;
      grass.receiveShadow = true;
      grp.add(grass);

      // Subtle foam ring where island meets water
      const foamGeo = track(new THREE.RingGeometry(isl.radius + 0.55, isl.radius + 1.45, 24));
      foamGeo.rotateX(-Math.PI / 2);
      const foam = new THREE.Mesh(foamGeo, foamMat);
      foam.position.y = WATER_Y + 0.05;
      grp.add(foam);

      scene.add(grp);
    }

    // === WOODEN ARCHED BRIDGES ===
    const woodMat = track(new THREE.MeshStandardMaterial({ color: 0xa46c3c, roughness: 0.8, flatShading: true }));
    const railMat = track(new THREE.MeshStandardMaterial({ color: 0x6f4526, roughness: 0.85 }));
    for (const b of BRIDGES) {
      const dx = b.x2 - b.x1;
      const dz = b.z2 - b.z1;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const steps = Math.max(6, Math.round(len * 1.4));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = b.x1 + dx * t;
        const pz = b.z1 + dz * t;
        const py = b.y1 + (b.y2 - b.y1) * t + Math.sin(t * Math.PI) * b.archHeight;
        const plank = new THREE.Mesh(track(new THREE.BoxGeometry(b.width, 0.24, 0.82)), woodMat);
        plank.position.set(px, py - 0.1, pz);
        plank.rotation.y = angle;
        plank.castShadow = true;
        plank.receiveShadow = true;
        scene.add(plank);

        if (i % 3 === 0) {
          [-1, 1].forEach((side) => {
            const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.9, 0.22)), railMat);
            const perpX = Math.cos(angle) * (b.width * 0.48) * side;
            const perpZ = -Math.sin(angle) * (b.width * 0.48) * side;
            post.position.set(px + perpX, py + 0.35, pz + perpZ);
            post.castShadow = true;
            scene.add(post);
          });
        }
      }
    }

    // === HELPER: COLOURFUL COZY COTTAGE WITH SNOW-DUSTED ROOF ===
    const snowMat = track(new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.65, flatShading: true }));
    const windowMat = track(new THREE.MeshBasicMaterial({ color: 0xffe58f }));
    const addCottage = (x: number, y: number, z: number, wallColor: number, roofColor: number, rotY = 0, scale = 1) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY;
      g.scale.setScalar(scale);

      const wall = new THREE.Mesh(
        track(new THREE.BoxGeometry(3.2, 2.5, 2.8)),
        track(new THREE.MeshStandardMaterial({ color: wallColor, flatShading: true, roughness: 0.72 }))
      );
      wall.position.y = 1.25;
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(wall);

      const roof = new THREE.Mesh(
        track(new THREE.ConeGeometry(2.65, 1.9, 4)),
        track(new THREE.MeshStandardMaterial({ color: roofColor, flatShading: true, roughness: 0.6 }))
      );
      roof.position.y = 3.35;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);

      // Light snow frosting on the peak!
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(1.15, 0.72, 4)), snowMat);
      cap.position.y = 3.98;
      cap.rotation.y = Math.PI / 4;
      g.add(cap);

      // Cozy glowing door & windows
      const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 1.2, 0.12)), railMat);
      door.position.set(0, 0.6, 1.42);
      g.add(door);

      [-0.95, 0.95].forEach((wx) => {
        const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.55, 0.1)), windowMat);
        win.position.set(wx, 1.45, 1.42);
        g.add(win);
      });

      scene.add(g);
    };

    // Festival Town Cottages (bright cheerful coral, buttercream, strawberry, aqua!)
    addCottage(-6.5, 0.85, -5.5, 0xfff3d4, 0xf04e5e, 0.35, 1.05);
    addCottage(6.5, 0.85, -5.0, 0xffd6b0, 0x2ec4c6, -0.45, 1.0);
    addCottage(-6.5, 0.85, 6.2, 0xd4f5e9, 0xff9a3c, 0.6, 0.95);
    addCottage(6.8, 0.85, 6.0, 0xfff8e1, 0xff6b5a, -0.7, 0.95);

    // === SPINNING WINDMILL (Town landmark) ===
    const windmillGroup = new THREE.Group();
    windmillGroup.position.set(0, 0.85, -7.5);
    const millBody = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.95, 1.45, 5.2, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xfff5de, flatShading: true }))
    );
    millBody.position.y = 2.6;
    millBody.castShadow = true;
    windmillGroup.add(millBody);
    const millRoof = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.25, 1.3, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xf04e5e, flatShading: true }))
    );
    millRoof.position.y = 5.65;
    windmillGroup.add(millRoof);
    const blades = new THREE.Group();
    blades.position.set(0, 4.4, 1.2);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.36, 2.8, 0.1)),
        track(new THREE.MeshStandardMaterial({ color: 0xffd166 }))
      );
      blade.rotation.z = (i * Math.PI) / 2;
      blade.position.set(Math.sin((i * Math.PI) / 2) * 1.4, Math.cos((i * Math.PI) / 2) * 1.4, 0);
      blades.add(blade);
    }
    windmillGroup.add(blades);
    scene.add(windmillGroup);

    // === ARRIVAL HARBOUR: WELCOME ARCH, DOCK & BOBBING BOAT ===
    const dock = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.35, 5.2)), woodMat);
    dock.position.set(0, 0.45, 38.2);
    dock.receiveShadow = true;
    scene.add(dock);

    // Welcome Portal Arch
    [-2.4, 2.4].forEach((ax) => {
      const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 4.2, 8)), railMat);
      pillar.position.set(ax, 2.6, 24);
      pillar.castShadow = true;
      scene.add(pillar);
    });
    const archBeam = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 0.65, 0.55)),
      track(new THREE.MeshStandardMaterial({ color: 0xff6b5a }))
    );
    archBeam.position.set(0, 4.6, 24);
    archBeam.castShadow = true;
    scene.add(archBeam);

    // Cute bobbing red & ivory sailboat
    const boat = new THREE.Group();
    boat.position.set(9.5, WATER_Y + 0.35, 34);
    const hull = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 0.9, 5.0)),
      track(new THREE.MeshStandardMaterial({ color: 0xf04e5e, flatShading: true }))
    );
    hull.castShadow = true;
    boat.add(hull);
    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.9, 1.9)), snowMat);
    cabin.position.set(0, 0.85, -0.4);
    boat.add(cabin);
    const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6)), railMat);
    mast.position.set(0, 2.2, 0.8);
    boat.add(mast);
    const sail = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.3, 2.8, 3)),
      track(new THREE.MeshStandardMaterial({ color: 0xffd166, side: THREE.DoubleSide }))
    );
    sail.position.set(0.3, 2.6, 0.8);
    sail.rotation.y = Math.PI / 2;
    boat.add(sail);
    scene.add(boat);

    // === BONFIRE PLAZA: CRACKLING FIRE & LOG BENCHES ===
    const firePit = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.5, 1.75, 0.45, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0x807268, flatShading: true }))
    );
    firePit.position.set(-24, 0.95, 4);
    scene.add(firePit);
    const flameOuter = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.05, 2.2, 7)),
      track(new THREE.MeshBasicMaterial({ color: 0xff7b29 }))
    );
    flameOuter.position.set(-24, 2.15, 4);
    scene.add(flameOuter);
    const flameInner = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.58, 1.4, 7)),
      track(new THREE.MeshBasicMaterial({ color: 0xffe066 }))
    );
    flameInner.position.set(-24, 1.9, 4);
    scene.add(flameInner);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.3;
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.55, 0.72)), woodMat);
      bench.position.set(-24 + Math.cos(a) * 4.4, 1.05, 4 + Math.sin(a) * 4.4);
      bench.rotation.y = -a + Math.PI / 2;
      bench.castShadow = true;
      scene.add(bench);
    }

    // === MATCHMAKING LIGHTHOUSE (Red & Ivory Striped + Rotating Golden Beam!) ===
    const lhGroup = new THREE.Group();
    lhGroup.position.set(18, 1.05, -24);
    for (let s = 0; s < 5; s++) {
      const rBot = 2.0 - s * 0.19;
      const rTop = 2.0 - (s + 1) * 0.19;
      const band = new THREE.Mesh(
        track(new THREE.CylinderGeometry(rTop, rBot, 1.85, 12)),
        track(
          new THREE.MeshStandardMaterial({
            color: s % 2 === 0 ? 0xfff8eb : 0xf04e5e,
            flatShading: true,
          })
        )
      );
      band.position.y = 0.92 + s * 1.82;
      band.castShadow = true;
      lhGroup.add(band);
    }
    const lanternGlass = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.95, 0.95, 1.25, 10)),
      track(new THREE.MeshBasicMaterial({ color: 0xffe680 }))
    );
    lanternGlass.position.y = 10.2;
    lhGroup.add(lanternGlass);
    const lhCap = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.4, 1.5, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xf04e5e, flatShading: true }))
    );
    lhCap.position.y = 11.45;
    lhGroup.add(lhCap);

    // Sweeping golden lighthouse beam
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 10.2;
    const beamCone = new THREE.Mesh(
      track(new THREE.ConeGeometry(2.6, 16, 14, 1, true)),
      track(new THREE.MeshBasicMaterial({ color: 0xffe680, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))
    );
    beamCone.rotation.z = Math.PI / 2;
    beamCone.position.x = 8;
    beamPivot.add(beamCone);
    lhGroup.add(beamPivot);
    scene.add(lhGroup);

    // === GRAND REVEAL STAGE (Circular Celebration Platform + Floating Masks!) ===
    const stageDeck = new THREE.Mesh(
      track(new THREE.CylinderGeometry(6.2, 6.6, 0.7, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0xfff2d0, roughness: 0.45 }))
    );
    stageDeck.position.set(-14, 1.1, -24);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    const stageTrim = new THREE.Mesh(
      track(new THREE.TorusGeometry(6.25, 0.16, 8, 28)),
      track(new THREE.MeshStandardMaterial({ color: 0xff9a3c }))
    );
    stageTrim.rotation.x = Math.PI / 2;
    stageTrim.position.set(-14, 1.44, -24);
    scene.add(stageTrim);

    const stageMaskLeft = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.95, 0)),
      track(new THREE.MeshStandardMaterial({ color: 0x2ec4c6, roughness: 0.25 }))
    );
    stageMaskLeft.position.set(-15.1, 4.1, -25.8);
    scene.add(stageMaskLeft);
    const stageMaskRight = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.95, 0)),
      track(new THREE.MeshStandardMaterial({ color: 0xf04e5e, roughness: 0.25 }))
    );
    stageMaskRight.position.set(-12.9, 4.1, -25.8);
    scene.add(stageMaskRight);

    // === TOWN QR FOUNTAIN + MARKET STALL ===
    const fountain = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.9, 2.1, 0.65, 14)),
      track(new THREE.MeshStandardMaterial({ color: 0xe6e0d4, flatShading: true }))
    );
    fountain.position.set(0, 1.1, 2.2);
    scene.add(fountain);
    const fountainWater = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.55, 1.55, 0.42, 14)),
      track(new THREE.MeshBasicMaterial({ color: 0x45d3e3 }))
    );
    fountainWater.position.set(0, 1.28, 2.2);
    scene.add(fountainWater);

    // Striped festive cocoa stall
    const stallCounter = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 1.1, 1.2)), woodMat);
    stallCounter.position.set(4.6, 1.35, 1.2);
    stallCounter.castShadow = true;
    scene.add(stallCounter);
    const stallRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.0, 0.35, 1.8)),
      track(new THREE.MeshStandardMaterial({ color: 0xff6b5a }))
    );
    stallRoof.position.set(4.6, 2.95, 1.2);
    stallRoof.rotation.x = 0.14;
    stallRoof.castShadow = true;
    scene.add(stallRoof);

    // === MYSTERY ISLAND: CHEST & ROTATING COLLECTIBLE CLUE SCROLL ===
    const chest = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.7, 1.1, 1.2)),
      track(new THREE.MeshStandardMaterial({ color: 0x8b5228, flatShading: true }))
    );
    chest.position.set(28, 1.4, -1.2);
    chest.castShadow = true;
    scene.add(chest);
    const chestBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.76, 0.25, 1.26)),
      track(new THREE.MeshStandardMaterial({ color: 0xffd166 }))
    );
    chestBand.position.set(28, 1.55, -1.2);
    scene.add(chestBand);

    const clueScrollMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 0.28, 1.15, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xff9a3c, emissiveIntensity: 0.45 }))
    );
    clueScrollMesh.position.set(24, 2.2, 5.5);
    clueScrollMesh.rotation.z = Math.PI / 4;
    scene.add(clueScrollMesh);

    // === SNOW-DUSTED LOW-POLY PINE TREES ACROSS ISLANDS ===
    const treePositions: Array<[number, number, number, number]> = [
      [-5.5, 0.65, 29, 1.0], [5.8, 0.65, 28, 0.9], [-6.8, 0.65, 23, 0.85], [6.2, 0.65, 22.5, 0.95],
      [-9.5, 0.85, -1.5, 1.15], [9.8, 0.85, -0.5, 1.05], [-10, 0.85, 7, 0.9], [9.5, 0.85, 7.5, 0.95],
      [-29, 0.8, 7, 1.2], [-27.5, 0.8, -1.5, 1.0], [-19.5, 0.8, 10, 0.9],
      [20.5, 0.9, -2.5, 1.1], [29.5, 0.9, 6.5, 1.15], [22, 0.9, 10.5, 0.95],
      [13.5, 1.05, -27.5, 1.05], [23.5, 1.05, -26.5, 0.95],
      [-20.5, 0.95, -21, 1.05], [-8.5, 0.95, -28.5, 0.95],
    ];
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x7b4c2d, flatShading: true }));
    const foliageMat1 = track(new THREE.MeshStandardMaterial({ color: 0x2ca861, flatShading: true }));
    const foliageMat2 = track(new THREE.MeshStandardMaterial({ color: 0x3ec662, flatShading: true }));
    const trunkGeo = track(new THREE.CylinderGeometry(0.24, 0.34, 1.2, 6));
    const coneGeo1 = track(new THREE.ConeGeometry(1.35, 2.2, 7));
    const coneGeo2 = track(new THREE.ConeGeometry(0.95, 1.6, 7));
    const snowTipGeo = track(new THREE.ConeGeometry(0.55, 0.72, 7));

    treePositions.forEach(([tx, ty, tz, sc], idx) => {
      const t = new THREE.Group();
      t.position.set(tx, ty, tz);
      t.scale.setScalar(sc);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.6;
      trunk.castShadow = true;
      t.add(trunk);
      const c1 = new THREE.Mesh(coneGeo1, idx % 2 === 0 ? foliageMat1 : foliageMat2);
      c1.position.y = 1.9;
      c1.castShadow = true;
      t.add(c1);
      const c2 = new THREE.Mesh(coneGeo2, idx % 2 === 0 ? foliageMat2 : foliageMat1);
      c2.position.y = 3.05;
      c2.castShadow = true;
      t.add(c2);
      const tip = new THREE.Mesh(snowTipGeo, snowMat);
      tip.position.y = 3.65;
      t.add(tip);
      scene.add(t);
    });

    // === PUFFY DRIFTING LOW-POLY CLOUDS ===
    const clouds: THREE.Group[] = [];
    const cloudMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }));
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(track(new THREE.SphereGeometry(2.2 + (p === 1 ? 0.9 : 0), 10, 8)), cloudMat);
        puff.position.set((p - 1) * 2.2, p === 1 ? 0.5 : 0, 0);
        puff.scale.set(1.2, 0.72, 0.9);
        cg.add(puff);
      }
      cg.position.set(-55 + i * 16, 22 + (i % 3) * 4, -36 + (i % 4) * 18);
      clouds.push(cg);
      scene.add(cg);
    }

    // === LIGHT FESTIVE WINTER SNOWFALL ===
    const snowCount = 160;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 90;
      snowPos[i * 3 + 1] = Math.random() * 28;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const snowGeo = track(new THREE.BufferGeometry());
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowPoints = new THREE.Points(
      snowGeo,
      track(new THREE.PointsMaterial({ color: 0xffffff, size: 0.34, transparent: true, opacity: 0.82 }))
    );
    scene.add(snowPoints);

    // === PLAYABLE PLAYER 3D AVATAR ===
    const myChar = buildArticulatedAvatar3D(myAvatar, {
      label: myCodename,
      isImpostor: myRole === 'IMPOSTOR',
    });
    myChar.root.position.set(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z);
    scene.add(myChar.root);

    // === REAL CONNECTED PEER PLAYERS (NO FAKE BOTS!) ===
    const peerChars = new Map<string, { char: ArticulatedAvatar3D; data: WorldPeerPlayer }>();
    const syncPeers = () => {
      const incoming = peersRef.current.filter((p) => p.status !== 'DROPPED');
      const incomingIds = new Set(incoming.map((p) => p.id));

      for (const [id, entry] of peerChars.entries()) {
        if (!incomingIds.has(id)) {
          scene.remove(entry.char.root);
          entry.char.dispose();
          peerChars.delete(id);
        }
      }

      const spots: Array<[number, number]> = [
        [-4.2, 2.5], [3.5, 4.2], [-2.5, -2.5], [2.2, -3.5],
        [-21.5, 7.2], [-26.5, 1.5], [21.5, 4.5], [26.2, 2.2],
        [16.2, -20.5], [-12.5, -21.5], [-3.8, 25.5], [4.2, 25.5],
      ];

      incoming.forEach((p, idx) => {
        if (!peerChars.has(p.id)) {
          const [sx, sz] = spots[idx % spots.length];
          const sy = getGroundHeight(sx, sz) ?? 0.85;
          const char = buildArticulatedAvatar3D(p.avatar, {
            label: p.codename,
            isImpostor: Boolean(p.isImpostor),
          });
          char.root.position.set(sx, sy, sz);
          char.root.rotation.y = Math.atan2(-sx, -sz);
          scene.add(char.root);
          peerChars.set(p.id, { char, data: p });
        }
      });
    };
    syncPeers();

    // === INPUT STATE (KEYBOARD + TOUCH ORBIT) ===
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
    let camPitch = 0.42;
    let camDist = 11.5;
    let dragging = false;
    let lastPX = 0;
    let lastPY = 0;
    const onPtrDown = (e: PointerEvent) => {
      dragging = true;
      lastPX = e.clientX;
      lastPY = e.clientY;
    };
    const onPtrMove = (e: PointerEvent) => {
      if (!dragging || modeRef.current === 'title') return;
      camYaw -= (e.clientX - lastPX) * 0.0065;
      camPitch = Math.max(0.22, Math.min(0.92, camPitch + (e.clientY - lastPY) * 0.0045));
      lastPX = e.clientX;
      lastPY = e.clientY;
    };
    const onPtrUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => {
      camDist = Math.max(6.5, Math.min(24, camDist + e.deltaY * 0.01));
    };

    renderer.domElement.addEventListener('pointerdown', onPtrDown);
    window.addEventListener('pointermove', onPtrMove);
    window.addEventListener('pointerup', onPtrUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    // Physics state
    let px = PLAYER_SPAWN.x;
    let pz = PLAYER_SPAWN.z;
    let py = PLAYER_SPAWN.y;
    let vy = 0;
    let onGround = true;
    let facing = Math.PI;
    let animState: CharacterAnimState = 'idle';
    let lastJumpSeq = jumpTriggerRef?.current ?? 0;
    let lastEmoteSeq = emoteTriggerRef?.current.seq ?? 0;
    let emoteUntil = 0;
    let activeEmote: CharacterAnimState = 'wave';
    let lastStepAt = 0;
    let lastStationId: string | null = null;
    let lastPeerId: string | null = null;
    let lastPeerSync = 0;

    const triggerJump = () => {
      if (onGround) {
        vy = 8.4;
        onGround = false;
        soundEngine.playJump();
      }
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

      // Refresh real peers periodically without restarting scene
      if (t - lastPeerSync > 1.2) {
        lastPeerSync = t;
        syncPeers();
      }

      // Animate world props
      blades.rotation.z = t * 1.15;
      beamPivot.rotation.y = t * 0.7;
      boat.position.y = WATER_Y + 0.35 + Math.sin(t * 1.8) * 0.14;
      boat.rotation.z = Math.sin(t * 1.4) * 0.06;
      flameOuter.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.cos(t * 7) * 0.12, 1);
      flameInner.scale.set(1, 1 + Math.sin(t * 11) * 0.16, 1);
      bonfireLight.intensity = 20 + Math.sin(t * 8) * 4;
      stageMaskLeft.position.y = 4.1 + Math.sin(t * 2.1) * 0.25;
      stageMaskLeft.rotation.y = t * 0.9;
      stageMaskRight.position.y = 4.1 + Math.cos(t * 2.1) * 0.25;
      stageMaskRight.rotation.y = -t * 0.9;

      // Clue scroll visibility & bobbing
      const scrollCollected = scrollsRef.current.includes('st-scroll-1');
      clueScrollMesh.visible = !scrollCollected;
      if (!scrollCollected) {
        clueScrollMesh.position.y = 2.15 + Math.sin(t * 3.1) * 0.28;
        clueScrollMesh.rotation.y = t * 1.8;
      }

      // Gentle ocean waves
      const wAttr = waterGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wAttr.count; i++) {
        const ix = i * 3;
        wAttr.array[ix + 1] =
          waterBaseY[ix + 1] +
          Math.sin(t * 1.4 + waterBaseY[ix] * 0.12) * 0.16 +
          Math.cos(t * 1.1 + waterBaseY[ix + 2] * 0.14) * 0.14;
      }
      wAttr.needsUpdate = true;

      // Drift clouds
      for (const c of clouds) {
        c.position.x += dt * 0.55;
        if (c.position.x > 64) c.position.x = -64;
      }

      // Fall snow
      const sAttr = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let sy = sAttr.getY(i) - dt * 1.8;
        if (sy < 0) sy = 26;
        sAttr.setY(i, sy);
      }
      sAttr.needsUpdate = true;

      // Handle external jump / emote triggers from mobile HUD
      if (jumpTriggerRef && jumpTriggerRef.current !== lastJumpSeq) {
        lastJumpSeq = jumpTriggerRef.current;
        triggerJump();
      }
      if (emoteTriggerRef && emoteTriggerRef.current.seq !== lastEmoteSeq) {
        lastEmoteSeq = emoteTriggerRef.current.seq;
        activeEmote = emoteTriggerRef.current.type;
        emoteUntil = t + 2.4;
      }

      // === PLAYER MOVEMENT (ACTIVE IN EXPLORE MODE) ===
      let moveX = 0;
      let moveZ = 0;
      let isRunning = false;

      if (modeRef.current === 'explore') {
        if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
        if (keys.has('q')) camYaw += dt * 1.8;
        if (keys.has('e') && !lastStationId) camYaw -= dt * 1.8;
        isRunning = keys.has('shift');

        // Add mobile virtual joystick vector
        const joy = joystickInputRef?.current;
        if (joy && (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08)) {
          moveX += joy.x;
          moveZ += joy.y;
          if (Math.hypot(joy.x, joy.y) > 0.72) isRunning = true;
        }
      }

      const inputMag = Math.hypot(moveX, moveZ);
      const isMoving = inputMag > 0.08;

      if (isMoving) {
        const nx = moveX / Math.max(1, inputMag);
        const nz = moveZ / Math.max(1, inputMag);
        // Move relative to camera yaw
        const sinY = Math.sin(camYaw);
        const cosY = Math.cos(camYaw);
        const worldDX = nx * cosY + nz * sinY;
        const worldDZ = -nx * sinY + nz * cosY;

        const speed = isRunning ? 10.5 : 6.6;
        const nextX = px + worldDX * speed * dt;
        const nextZ = pz + worldDZ * speed * dt;
        const resolved = resolveObstacles(nextX, nextZ);

        // Keep player strictly on walkable islands & bridges (never fall into deep sea!)
        const ground = getGroundHeight(resolved.x, resolved.z);
        if (ground !== null) {
          px = resolved.x;
          pz = resolved.z;
          if (onGround) py += (ground - py) * 0.25;
        } else {
          // Try sliding along X or Z independently so bridges feel buttery smooth!
          const gx = getGroundHeight(resolved.x, pz);
          const gz = getGroundHeight(px, resolved.z);
          if (gx !== null) px = resolved.x;
          else if (gz !== null) pz = resolved.z;
        }

        facing = Math.atan2(worldDX, worldDZ);
        if (onGround && t - lastStepAt > (isRunning ? 0.26 : 0.38)) {
          lastStepAt = t;
          soundEngine.playFootstep();
        }
      }

      // Gravity & jump
      const curGround = getGroundHeight(px, pz) ?? PLAYER_SPAWN.y;
      vy -= 22 * dt;
      py += vy * dt;
      if (py <= curGround) {
        py = curGround;
        vy = 0;
        onGround = true;
      }

      myChar.root.position.set(px, py, pz);
      myChar.root.rotation.y += (facing - myChar.root.rotation.y) * 0.2;

      if (!onGround) animState = 'jump';
      else if (t < emoteUntil && !isMoving) animState = activeEmote;
      else if (modeRef.current === 'lobby') animState = 'wave';
      else if (modeRef.current === 'reveal') animState = 'celebrate';
      else if (isMoving) animState = isRunning ? 'run' : 'walk';
      else animState = 'idle';

      myChar.updateAnimation(t, dt, animState, isMoving);

      // Idle/cheer animations for real peers
      let pIdx = 0;
      for (const entry of peerChars.values()) {
        entry.char.updateAnimation(
          t + pIdx * 0.7,
          dt,
          modeRef.current === 'reveal' ? 'celebrate' : pIdx % 4 === 0 ? 'wave' : 'idle',
          false
        );
        pIdx++;
      }

      // === PROXIMITY CHECKS (STATIONS & REAL PEERS) ===
      if (modeRef.current === 'explore') {
        let nearStation: QuestStationDef | null = null;
        let bestDist = Infinity;
        for (const st of QUEST_STATIONS) {
          if (st.kind === 'clue_scroll' && scrollsRef.current.includes(st.id)) continue;
          const dist = Math.hypot(px - st.x, pz - st.z);
          if (dist < st.radius && dist < bestDist) {
            bestDist = dist;
            nearStation = st;
          }
        }
        const nextStId = nearStation?.id ?? null;
        if (nextStId !== lastStationId) {
          lastStationId = nextStId;
          onStationRef.current?.(nearStation);
        }

        let nearPeer: WorldPeerPlayer | null = null;
        let bestPeerD = 3.6;
        for (const entry of peerChars.values()) {
          const dist = Math.hypot(px - entry.char.root.position.x, pz - entry.char.root.position.z);
          if (dist < bestPeerD) {
            bestPeerD = dist;
            nearPeer = entry.data;
          }
        }
        const nextPeerId = nearPeer?.id ?? null;
        if (nextPeerId !== lastPeerId) {
          lastPeerId = nextPeerId;
          onPeerRef.current?.(nearPeer);
        }
      }

      // === CINEMATIC CAMERA MODES ===
      if (modeRef.current === 'title') {
        const orbitA = t * 0.14;
        camera.position.set(Math.sin(orbitA) * 44, 21 + Math.sin(t * 0.3) * 2, Math.cos(orbitA) * 44);
        camera.lookAt(0, 2.5, 0);
      } else if (modeRef.current === 'lobby') {
        camera.position.lerp(new THREE.Vector3(Math.sin(t * 0.25) * 6.5, 6.2, 37.5), 0.05);
        camera.lookAt(0, 2.2, 26);
      } else if (modeRef.current === 'reveal') {
        camera.position.lerp(new THREE.Vector3(-14 + Math.sin(t * 0.35) * 10, 7.5, -11.5), 0.05);
        camera.lookAt(-14, 3.2, -24.5);
      } else {
        const targetPos = new THREE.Vector3(
          px + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
          py + Math.sin(camPitch) * camDist + 1.8,
          pz + Math.cos(camYaw) * Math.cos(camPitch) * camDist
        );
        camera.position.lerp(targetPos, 0.12);
        camera.lookAt(px, py + 1.5, pz);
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
      for (const entry of peerChars.values()) entry.char.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [themeId, myCodename, myAvatar, myRole]);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#5EC8D8] p-6 text-center">
        <div className="game-panel rounded-3xl p-6 max-w-sm space-y-2">
          <h2 className="font-display font-bold text-xl">3D View Unavailable</h2>
          <p className="text-sm text-[#6E5542]">
            Your browser doesn&apos;t have WebGL enabled — you can still scan QR codes, collect clues, and play every round!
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
