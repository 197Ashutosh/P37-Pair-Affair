import * as THREE from 'three';
import type { ThemeId } from '../types/ui';

export type WorldModeTheme = 'tech' | 'festival' | 'club' | 'custom';

export function resolveWorldMode(themeId: ThemeId): WorldModeTheme {
  if (themeId === 'hackathon') return 'tech';
  if (themeId === 'social' || themeId === 'anime') return 'club';
  if (themeId === 'winter' || themeId === 'newyear' || themeId === 'lohri') return 'festival';
  return 'custom';
}

export interface WorldPalette {
  mode: WorldModeTheme;
  sky: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  groundColor: number;
  plazaColor: number;
  roadColor: number;
  stripeColor: number;
  lampBulb: number;
  lampLight: number;
  lampIntensity: number;
  particleColor: number;
  particleSize: number;
  particleSpeed: number;
  jumbotronAccent: string;
  jumbotronSub: string;
  ambientMood: 'hackathon' | 'christmas' | 'festival' | 'urban';
  exposure: number;
}

export function getWorldPalette(themeId: ThemeId): WorldPalette {
  const mode = resolveWorldMode(themeId);
  if (mode === 'tech') {
    return {
      mode,
      sky: 0x071322,
      fog: 0x071322,
      fogNear: 48,
      fogFar: 138,
      hemiSky: 0x38bdf8,
      hemiGround: 0x0f172a,
      hemiIntensity: 0.95,
      sunColor: 0x67e8f9,
      sunIntensity: 1.15,
      groundColor: 0x0b1626,
      plazaColor: 0x13263d,
      roadColor: 0x09111d,
      stripeColor: 0x22d3ee,
      lampBulb: 0x38f2ff,
      lampLight: 0x22d3ee,
      lampIntensity: 18,
      particleColor: 0x38f2ff,
      particleSize: 0.28,
      particleSpeed: -1.1,
      jumbotronAccent: '#22D3EE',
      jumbotronSub: 'TECH & BUILD • NEURAL GRID LIVE',
      ambientMood: 'hackathon',
      exposure: 1.15,
    };
  }
  if (mode === 'club') {
    return {
      mode,
      sky: 0x120822,
      fog: 0x150a28,
      fogNear: 44,
      fogFar: 132,
      hemiSky: 0xe879f9,
      hemiGround: 0x1a0b2e,
      hemiIntensity: 0.9,
      sunColor: 0xf472b6,
      sunIntensity: 1.0,
      groundColor: 0x120a20,
      plazaColor: 0x211138,
      roadColor: 0x0d0718,
      stripeColor: 0xf43f8e,
      lampBulb: 0xf43f8e,
      lampLight: 0xe879f9,
      lampIntensity: 20,
      particleColor: 0xfbbf24,
      particleSize: 0.34,
      particleSpeed: 1.4,
      jumbotronAccent: '#FF3D9A',
      jumbotronSub: 'SOCIAL CLUB NIGHT • LIVE BASS',
      ambientMood: 'festival',
      exposure: 1.18,
    };
  }
  if (mode === 'custom') {
    return {
      mode,
      sky: 0x14243b,
      fog: 0x1a2e47,
      fogNear: 52,
      fogFar: 148,
      hemiSky: 0x99f6e4,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.95,
      sunColor: 0xfde68a,
      sunIntensity: 1.35,
      groundColor: 0x1e2c3a,
      plazaColor: 0x2d4356,
      roadColor: 0x18222e,
      stripeColor: 0xfcd34d,
      lampBulb: 0x99f6e4,
      lampLight: 0xfde68a,
      lampIntensity: 15,
      particleColor: 0x99f6e4,
      particleSize: 0.3,
      particleSpeed: 1.2,
      jumbotronAccent: '#2DD4BF',
      jumbotronSub: 'CUSTOM UNIVERSE • LIVE MATCHING',
      ambientMood: 'urban',
      exposure: 1.12,
    };
  }
  // Festival (golden dusk lights, warm cozy streets, fairy garlands, snow/sparks)
  return {
    mode: 'festival',
    sky: themeId === 'lohri' ? 0x2d161b : 0x1e1930,
    fog: themeId === 'lohri' ? 0x3b1b1e : 0x26203b,
    fogNear: 52,
    fogFar: 145,
    hemiSky: 0xffd79e,
    hemiGround: 0x2f2536,
    hemiIntensity: 0.92,
    sunColor: 0xffb86b,
    sunIntensity: 1.55,
    groundColor: 0x2c2a35,
    plazaColor: 0x62504b,
    roadColor: 0x23242b,
    stripeColor: 0xffe49e,
    lampBulb: 0xffe08a,
    lampLight: 0xffb74d,
    lampIntensity: 20,
    particleColor: themeId === 'lohri' ? 0xffa726 : 0xfff8e7,
    particleSize: themeId === 'lohri' ? 0.32 : 0.3,
    particleSpeed: themeId === 'lohri' ? -1.4 : 1.7,
    jumbotronAccent: '#FFD166',
    jumbotronSub: 'FESTIVAL LIGHTS • LIVE AT VENUE',
    ambientMood: 'christmas',
    exposure: 1.14,
  };
}

/** Procedural high-detail architectural window facade texture (lit offices / warm rooms / club neon). */
export function createFacadeTexture(
  mode: WorldModeTheme,
  seed: number,
  track: <T extends { dispose: () => void }>(d: T) => T
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base cladding
  if (mode === 'tech') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0f2942');
    grad.addColorStop(1, '#081829');
    ctx.fillStyle = grad;
  } else if (mode === 'club') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#2a1246');
    grad.addColorStop(1, '#140826');
    ctx.fillStyle = grad;
  } else if (mode === 'custom') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#22384d');
    grad.addColorStop(1, '#162433');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#4f3a3e');
    grad.addColorStop(1, '#312429');
    ctx.fillStyle = grad;
  }
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural horizontal floor slabs
  const cols = 6;
  const rows = 8;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  let rng = Math.abs(seed * 9301 + 49297) % 233280;
  const nextRand = () => {
    rng = (rng * 9301 + 49297) % 233280;
    return rng / 233280;
  };

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, r * cellH, 256, 4);
    for (let c = 0; c < cols; c++) {
      const lit = nextRand() > 0.28;
      if (lit) {
        if (mode === 'tech') {
          ctx.fillStyle = nextRand() > 0.35 ? '#38e8ff' : '#34d399';
        } else if (mode === 'club') {
          ctx.fillStyle = nextRand() > 0.5 ? '#ff3d9a' : nextRand() > 0.4 ? '#38e8ff' : '#c084fc';
        } else if (mode === 'custom') {
          ctx.fillStyle = nextRand() > 0.5 ? '#5eead4' : '#fde68a';
        } else {
          ctx.fillStyle = nextRand() > 0.25 ? '#ffd98a' : '#ff9f43';
        }
      } else {
        ctx.fillStyle = 'rgba(10,16,28,0.68)';
      }
      const padX = 6;
      const padY = 6;
      ctx.fillRect(c * cellW + padX, r * cellH + padY, cellW - padX * 2, cellH - padY * 2);

      // Subtle glass sheen diagonal
      if (lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(c * cellW + padX, r * cellH + padY, (cellW - padX * 2) * 0.35, cellH - padY * 2);
      }
    }
  }

  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Realistic multi-tiered evergreen pine tree with tapered bark trunk, branches, and theme accents. */
export function buildRealisticPineTree(
  x: number,
  z: number,
  scale: number,
  mode: WorldModeTheme,
  track: <T extends { dispose: () => void }>(d: T) => T
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  // Tapered dark bark trunk with roots collar
  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.92 }));
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.38, 2.2, 9)), barkMat);
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  g.add(trunk);

  const rootBase = new THREE.Mesh(track(new THREE.ConeGeometry(0.55, 0.45, 7)), barkMat);
  rootBase.position.y = 0.22;
  g.add(rootBase);

  // 6 sculpted overlapping foliage tiers with subtle hue variation for realism
  const greens =
    mode === 'tech'
      ? [0x0f3d4c, 0x114d5e, 0x155d6e, 0x1a7284]
      : mode === 'club'
      ? [0x1b2442, 0x241d4d, 0x2f1d54, 0x3b2161]
      : [0x134a31, 0x175a3c, 0x1e6b46, 0x257c52];

  const tiers: Array<[number, number, number]> = [
    [1.95, 1.85, 2.25],
    [1.68, 1.75, 3.05],
    [1.42, 1.65, 3.8],
    [1.12, 1.5, 4.5],
    [0.82, 1.32, 5.15],
    [0.52, 1.1, 5.7],
  ];
  tiers.forEach(([r, h, y], idx) => {
    const mat = track(
      new THREE.MeshStandardMaterial({
        color: greens[idx % greens.length],
        roughness: 0.85,
        flatShading: true,
      })
    );
    const cone = new THREE.Mesh(track(new THREE.ConeGeometry(r, h, 9)), mat);
    cone.position.y = y;
    cone.rotation.y = idx * 0.52;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    // Subtle rim highlight / snow cap on festival trees or neon edge dots on tech/club trees
    if (mode === 'festival' && idx % 2 === 1) {
      const snow = new THREE.Mesh(
        track(new THREE.ConeGeometry(r * 0.72, h * 0.28, 9)),
        track(new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.72 }))
      );
      snow.position.y = y + h * 0.36;
      snow.rotation.y = idx * 0.52;
      g.add(snow);
    }
  });

  // Glowing micro-ornaments / LED berries
  if (mode === 'festival' || mode === 'club' || mode === 'tech') {
    const bulbColor = mode === 'tech' ? 0x22d3ee : mode === 'club' ? 0xff3d9a : 0xffd166;
    const bulbMat = track(new THREE.MeshBasicMaterial({ color: bulbColor }));
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const h = 2.4 + (i % 3) * 1.1;
      const r = 1.45 - (i % 3) * 0.35;
      const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 6, 6)), bulbMat);
      orb.position.set(Math.cos(ang) * r, h, Math.sin(ang) * r);
      g.add(orb);
    }
  }

  return g;
}

/** Realistic broad-canopy boulevard tree (organic trunk + clustered icosahedron canopy). */
export function buildCanopyTree(
  x: number,
  z: number,
  scale: number,
  mode: WorldModeTheme,
  track: <T extends { dispose: () => void }>(d: T) => T
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x523928, roughness: 0.92 }));
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.28, 2.5, 8)), barkMat);
  trunk.position.y = 1.25;
  trunk.castShadow = true;
  g.add(trunk);

  // Two angled side branches
  [-0.55, 0.55].forEach((dir) => {
    const br = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.14, 1.1, 6)), barkMat);
    br.position.set(dir * 0.55, 2.35, 0);
    br.rotation.z = dir * -0.6;
    g.add(br);
  });

  const colors =
    mode === 'tech'
      ? [0x0ea5e9, 0x14b8a6, 0x0f766e]
      : mode === 'club'
      ? [0x7e22ce, 0xbe185d, 0x4338ca]
      : [0x2d7a47, 0x3b8f4f, 0x22633a];

  const puffs: Array<[number, number, number, number]> = [
    [0, 3.6, 0, 1.35],
    [-0.9, 3.05, 0.35, 0.95],
    [0.9, 3.1, -0.3, 0.95],
    [0.15, 3.25, 0.85, 0.88],
    [-0.25, 3.2, -0.8, 0.86],
  ];
  puffs.forEach(([px, py, pz, r], idx) => {
    const leafMat = track(
      new THREE.MeshStandardMaterial({
        color: colors[idx % colors.length],
        roughness: 0.82,
        flatShading: true,
        emissive: mode === 'club' ? 0x3b0764 : mode === 'tech' ? 0x082f49 : 0x000000,
        emissiveIntensity: mode === 'festival' ? 0 : 0.35,
      })
    );
    const crown = new THREE.Mesh(track(new THREE.DodecahedronGeometry(r, 0)), leafMat);
    crown.position.set(px, py, pz);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  });

  return g;
}

/** Multi-tier realistic architectural building with lit window texture, cornice, rooftop penthouse, and accent strip. */
export function buildDetailedBuilding(
  bx: number,
  bz: number,
  bw: number,
  bh: number,
  bd: number,
  mode: WorldModeTheme,
  seed: number,
  track: <T extends { dispose: () => void }>(d: T) => T
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(bx, 0, bz);

  const facadeTex = createFacadeTexture(mode, seed, track);
  facadeTex.repeat.set(Math.max(1, Math.round(bw / 6)), Math.max(1, Math.round(bh / 8)));

  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: mode === 'tech' ? 0.25 : 0.65,
      metalness: mode === 'tech' ? 0.62 : 0.15,
    })
  );
  const trimColor =
    mode === 'tech' ? 0x164e63 : mode === 'club' ? 0x3b0764 : mode === 'custom' ? 0x334155 : 0x45353a;
  const trimMat = track(new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.55, metalness: 0.35 }));
  const accentColor =
    mode === 'tech' ? 0x22d3ee : mode === 'club' ? 0xff3d9a : mode === 'custom' ? 0x2dd4bf : 0xffd166;
  const accentMat = track(new THREE.MeshBasicMaterial({ color: accentColor }));

  // Ground podium / lobby base
  const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(bw + 0.8, 1.4, bd + 0.8)), trimMat);
  plinth.position.y = 0.7;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main tower shaft
  const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(bw, bh, bd)), wallMat);
  shaft.position.y = bh / 2 + 1.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Upper setback / penthouse tier for silhouette realism
  const topH = Math.max(1.8, bh * 0.18);
  const penthouse = new THREE.Mesh(track(new THREE.BoxGeometry(bw * 0.68, topH, bd * 0.68)), trimMat);
  penthouse.position.y = bh + 1.0 + topH / 2;
  penthouse.castShadow = true;
  g.add(penthouse);

  // Glowing roofline cornice strip
  const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(bw + 0.4, 0.28, bd + 0.4)), accentMat);
  cornice.position.y = bh + 1.0;
  g.add(cornice);

  // Rooftop antenna / spire on tech & club skyscrapers
  if (mode === 'tech' || mode === 'club' || seed % 2 === 0) {
    const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.14, 4.2, 6)), trimMat);
    mast.position.set(0, bh + 1.0 + topH + 2.1, 0);
    g.add(mast);
    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 8, 8)), accentMat);
    beacon.position.set(0, bh + 1.0 + topH + 4.3, 0);
    g.add(beacon);
  }

  return g;
}

/** Add theme-exclusive animated showcase props around the central plaza & districts. */
export interface ThemeAnimatedHandles {
  update: (t: number, dt: number) => void;
}

export function buildThemeShowcaseProps(
  scene: THREE.Scene,
  mode: WorldModeTheme,
  lampSpots: Array<[number, number]>,
  track: <T extends { dispose: () => void }>(d: T) => T
): ThemeAnimatedHandles {
  const animatedSpinners: Array<{ obj: THREE.Object3D; speed: number; bob?: number }> = [];
  const eqBars: THREE.Mesh[] = [];
  const ledMeshes: Array<{ mat: THREE.MeshBasicMaterial; phase: number }> = [];
  const clubDanceTiles: Array<{ mat: THREE.MeshBasicMaterial; phase: number }> = [];
  const laserBeams: THREE.Mesh[] = [];
  let discoBall: THREE.Group | null = null;

  if (mode === 'tech') {
    // Cyber ground grid overlay
    const grid = new THREE.GridHelper(120, 48, 0x22d3ee, 0x0ea5e9);
    grid.position.y = 0.05;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.35;
    scene.add(grid);

    // Floating holographic neural-core monument above central plaza
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 6.2, 0);
    const outer = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.6, 1)),
      track(new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.72 }))
    );
    const inner = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(1.15, 0)),
      track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x22d3ee, emissiveIntensity: 1.4 }))
    );
    coreGroup.add(outer, inner);
    scene.add(coreGroup);
    animatedSpinners.push({ obj: coreGroup, speed: 0.55, bob: 0.35 });

    // Glowing server racks + holographic computer workstations near plaza & Hackathon Campus
    const rackSpots: Array<[number, number, number]> = [
      [-14, 10, 0.2], [14, 10, -0.2], [19, 14, -0.5], [22, -4, -0.8],
      [-14, -10, 0.4], [14, -10, -0.4], [-9, 14, 0.0], [9, 14, 0.0],
    ];
    rackSpots.forEach(([rx, rz, rot], idx) => {
      const wg = new THREE.Group();
      wg.position.set(rx, 0, rz);
      wg.rotation.y = rot;

      // Desk / Server chassis
      const chassis = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.4, idx % 2 === 0 ? 3.8 : 1.1, 1.2)),
        track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.75 }))
      );
      chassis.position.y = idx % 2 === 0 ? 1.9 : 0.55;
      chassis.castShadow = true;
      wg.add(chassis);

      if (idx % 2 === 0) {
        // Server rack blinking LED strips
        for (let l = 0; l < 4; l++) {
          const lm = track(new THREE.MeshBasicMaterial({ color: l % 2 === 0 ? 0x22d3ee : 0x34d399 }));
          ledMeshes.push({ mat: lm, phase: idx * 1.1 + l * 0.8 });
          const strip = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.14, 0.08)), lm);
          strip.position.set(0, 1.0 + l * 0.72, 0.62);
          wg.add(strip);
        }
      } else {
        // Triple glowing holographic computer monitors / laptops!
        [-0.78, 0, 0.78].forEach((mx, mIdx) => {
          const holoCanvas = document.createElement('canvas');
          holoCanvas.width = 128;
          holoCanvas.height = 80;
          const hCtx = holoCanvas.getContext('2d')!;
          hCtx.fillStyle = '#041c2c';
          hCtx.fillRect(0, 0, 128, 80);
          hCtx.strokeStyle = '#22d3ee';
          hCtx.lineWidth = 4;
          hCtx.strokeRect(2, 2, 124, 76);
          hCtx.fillStyle = '#38f2ff';
          for (let r = 0; r < 5; r++) {
            hCtx.fillRect(10, 14 + r * 12, 36 + ((r * 19 + mIdx * 23) % 64), 5);
          }
          const hTex = track(new THREE.CanvasTexture(holoCanvas));
          hTex.colorSpace = THREE.SRGBColorSpace;
          const screen = new THREE.Mesh(
            track(new THREE.PlaneGeometry(0.7, 0.45)),
            track(new THREE.MeshBasicMaterial({ map: hTex, side: THREE.DoubleSide }))
          );
          screen.position.set(mx, 1.68, -0.1);
          screen.rotation.y = mIdx === 0 ? 0.35 : mIdx === 2 ? -0.35 : 0;
          wg.add(screen);
        });
        // Keyboard base glow
        const kb = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.6, 0.06, 0.45)),
          track(new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }))
        );
        kb.position.set(0, 1.13, 0.28);
        wg.add(kb);
      }

      scene.add(wg);
    });

    // Floating holographic data cubes above campus
    for (let i = 0; i < 8; i++) {
      const cube = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.75, 0.75, 0.75)),
        track(new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22d3ee : 0x34d399, wireframe: true }))
      );
      const ang = (i / 8) * Math.PI * 2;
      cube.position.set(Math.cos(ang) * 18, 8.5 + (i % 3) * 1.6, Math.sin(ang) * 18);
      scene.add(cube);
      animatedSpinners.push({ obj: cube, speed: 0.9 + (i % 3) * 0.2, bob: 0.5 });
    }
  } else if (mode === 'club') {
    // Pulsing LED dancefloor tiles across central & fest avenue!
    const tileColors = [0xff3d9a, 0x22d3ee, 0xa855f7, 0xfbbf24];
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -3; gz <= 3; gz++) {
        if (Math.hypot(gx, gz) < 1.2) continue;
        const tm = track(new THREE.MeshBasicMaterial({ color: tileColors[(Math.abs(gx) + Math.abs(gz)) % 4] }));
        clubDanceTiles.push({ mat: tm, phase: gx * 0.7 + gz * 0.9 });
        const tile = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 2.6)), tm);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(gx * 3.1, 0.11, gz * 3.1 + 14);
        scene.add(tile);
      }
    }

    // Giant rotating mirrored disco ball above central club plaza
    discoBall = new THREE.Group();
    discoBall.position.set(0, 10.5, 0);
    const sphere = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.2, 2)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          metalness: 0.85,
          roughness: 0.14,
          emissive: 0xe879f9,
          emissiveIntensity: 0.5,
          flatShading: true,
        })
      )
    );
    const haloRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.9, 0.08, 8, 36)),
      track(new THREE.MeshBasicMaterial({ color: 0x22d3ee }))
    );
    haloRing.rotation.x = Math.PI / 2.2;
    discoBall.add(sphere, haloRing);
    scene.add(discoBall);

    // Animated 3D Equalizer Bars framing the club stage & reveal plaza
    const eqColors = [0xff3d9a, 0x22d3ee, 0xa855f7, 0xfbbf24];
    for (let i = 0; i < 12; i++) {
      const bar = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.1, 6.0, 0.9)),
        track(new THREE.MeshBasicMaterial({ color: eqColors[i % eqColors.length] }))
      );
      bar.position.set(-10 + i * 1.82, 3.0, -28);
      scene.add(bar);
      eqBars.push(bar);
    }

    // Sweeping club laser spotlight cones into the night sky
    const laserColors = [0xff3d9a, 0x22d3ee, 0xc084fc, 0xfbbf24];
    [[-12, 8], [12, 8], [-12, -14], [12, -14]].forEach(([lx, lz], i) => {
      const beam = new THREE.Mesh(
        track(new THREE.ConeGeometry(3.2, 28, 12, 1, true)),
        track(
          new THREE.MeshBasicMaterial({
            color: laserColors[i],
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      beam.position.set(lx, 13, lz);
      scene.add(beam);
      laserBeams.push(beam);
    });
  } else {
    // Festival & Custom: Draped catenary fairy-light garlands between streetlamps + glowing floating lanterns
    const wireMat = track(new THREE.LineBasicMaterial({ color: 0x3b2f2f }));
    const bulbWarm = track(new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    const bulbAlt = track(new THREE.MeshBasicMaterial({ color: mode === 'custom' ? 0x2dd4bf : 0xff6b5a }));
    for (let i = 0; i < lampSpots.length; i += 2) {
      const a = lampSpots[i];
      const b = lampSpots[(i + 1) % lampSpots.length];
      const pts: THREE.Vector3[] = [];
      const steps = 10;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const px = a[0] + (b[0] - a[0]) * u;
        const pz = a[1] + (b[1] - a[1]) * u;
        const sag = Math.sin(u * Math.PI) * 1.4;
        const py = 4.9 - sag;
        pts.push(new THREE.Vector3(px, py, pz));
        if (s > 0 && s < steps) {
          const bulb = new THREE.Mesh(
            track(new THREE.SphereGeometry(0.16, 6, 6)),
            s % 2 === 0 ? bulbWarm : bulbAlt
          );
          bulb.position.set(px, py - 0.1, pz);
          scene.add(bulb);
        }
      }
      const lineGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
      scene.add(new THREE.Line(lineGeo, wireMat));
    }

    // Floating warm sky lanterns rising gently around the plaza
    for (let i = 0; i < 14; i++) {
      const lan = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.32, 0.24, 0.65, 8)),
        track(
          new THREE.MeshBasicMaterial({
            color: mode === 'custom' ? (i % 2 === 0 ? 0x2dd4bf : 0xfde68a) : 0xffb74d,
          })
        )
      );
      const ang = (i / 14) * Math.PI * 2;
      const rad = 14 + (i % 4) * 6;
      lan.position.set(Math.cos(ang) * rad, 6.5 + (i % 5) * 2.2, Math.sin(ang) * rad);
      scene.add(lan);
      animatedSpinners.push({ obj: lan, speed: 0.25, bob: 0.6 });
    }
  }

  return {
    update: (t: number) => {
      for (const s of animatedSpinners) {
        s.obj.rotation.y += 0.008 * s.speed * 2;
        if (s.bob) s.obj.position.y += Math.sin(t * 1.8 + s.obj.position.x) * 0.006 * s.bob;
      }
      if (discoBall) discoBall.rotation.y = t * 0.6;
      for (let i = 0; i < eqBars.length; i++) {
        const s = 0.25 + Math.abs(Math.sin(t * 5.2 + i * 0.65)) * 1.35;
        eqBars[i].scale.y = s;
        eqBars[i].position.y = s * 3.0;
      }
      for (const led of ledMeshes) {
        const on = Math.sin(t * 4.5 + led.phase) > -0.15;
        led.mat.color.setHex(on ? 0x22d3ee : 0x083344);
      }
      const palette = [0xff3d9a, 0x22d3ee, 0xa855f7, 0xfbbf24];
      for (const tile of clubDanceTiles) {
        const idx = Math.floor(t * 2.4 + tile.phase) & 3;
        tile.mat.color.setHex(palette[idx]);
      }
      laserBeams.forEach((beam, i) => {
        beam.rotation.z = Math.sin(t * 1.3 + i * 1.5) * 0.52;
        beam.rotation.x = Math.cos(t * 1.1 + i * 1.1) * 0.35;
      });
    },
  };
}
