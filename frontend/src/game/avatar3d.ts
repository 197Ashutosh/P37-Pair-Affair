import * as THREE from 'three';
import type { AvatarConfig } from '../types/ui';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'wave'
  | 'dance'
  | 'celebrate';

export interface ArticulatedAvatar3D {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
  updateAnimation: (t: number, dt: number, state: CharacterAnimState, isMoving: boolean) => void;
  dispose: () => void;
}

/** Sleek floating world-space username label (clean urban typography, zero cartoon box borders). */
function makeUsernameSprite(label: string, isImpostor = false): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle dark pill behind crisp white text for clean outdoor readability
  const w = 220;
  const h = 36;
  const x = (canvas.width - w) / 2;
  const y = 10;
  ctx.fillStyle = isImpostor ? 'rgba(138, 28, 46, 0.9)' : 'rgba(26, 24, 22, 0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();

  ctx.strokeStyle = isImpostor ? '#FF7A8A' : 'rgba(250, 243, 232, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '700 22px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FAF3E8';
  const text = label.length > 14 ? `${label.slice(0, 13)}…` : label;
  ctx.fillText(text, canvas.width / 2, y + h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.25, 0.45, 1);
  sprite.position.set(0, 2.72, 0);
  sprite.renderOrder = 10;
  return sprite;
}

/**
 * Mature Stylized Gen-Z / Young-Adult 3D Urban Character (~1:5.5 proportions).
 * Slim shoulders, layered streetwear/outerwear jackets, tapered cargo pants,
 * chunky sneakers, modern hair silhouettes, crossbody strap/backpack & expressive face.
 */
export function buildArticulatedAvatar3D(
  config: AvatarConfig,
  options?: { label?: string; isImpostor?: boolean; scale?: number }
): ArticulatedAvatar3D {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isImpostor = Boolean(options?.isImpostor);

  // Mature desaturated streetwear palette overrides if needed
  const skinMat = track(new THREE.MeshStandardMaterial({ color: config.skin, roughness: 0.65 }));
  const jacketMat = track(
    new THREE.MeshStandardMaterial({
      color: isImpostor ? '#7C1D2E' : config.outfitColor,
      roughness: 0.62,
    })
  );
  const innerShirtMat = track(new THREE.MeshStandardMaterial({ color: '#F3EDE2', roughness: 0.78 }));
  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: isImpostor ? '#E8B84B' : config.accentColor,
      roughness: 0.55,
    })
  );
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: '#272C34', roughness: 0.82 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.78 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: '#1F1B18', roughness: 0.38 }));
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: '#F4F1EC', roughness: 0.5 }));
  const soleMat = track(new THREE.MeshStandardMaterial({ color: '#33363B', roughness: 0.85 }));

  // === ATHLETIC TORSO & LAYERED OUTERWEAR ===
  const chestGeo = track(new THREE.BoxGeometry(0.58, 0.74, 0.32));
  const chest = new THREE.Mesh(chestGeo, jacketMat);
  chest.position.set(0, 1.32, 0);
  chest.castShadow = true;
  chest.receiveShadow = true;
  body.add(chest);

  // Inner tee strip visible in front (layered jacket look!)
  const tee = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.68, 0.335)), innerShirtMat);
  tee.position.set(0, 1.31, 0.005);
  body.add(tee);

  // Jacket collar / hood rim
  const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.055, 8, 16)), jacketMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.69, -0.02);
  body.add(collar);

  // Longer coat hem for trench/puffer silhouettes
  if (config.outfit === 'trench' || config.outfit === 'cape') {
    const skirt = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.36, 0.34)), jacketMat);
    skirt.position.set(0, 0.84, 0);
    skirt.castShadow = true;
    body.add(skirt);
  }

  // Stylish slim urban backpack
  const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.52, 0.18)), accentMat);
  pack.position.set(0, 1.32, -0.24);
  pack.castShadow = true;
  body.add(pack);

  // Neck
  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.11, 0.16, 10)), skinMat);
  neck.position.set(0, 1.74, 0);
  body.add(neck);

  // === HEAD (Mature sleek stylized proportions) ===
  const head = new THREE.Group();
  head.position.set(0, 2.02, 0);
  body.add(head);

  const headMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.265, 18, 16)), skinMat);
  headMesh.scale.set(0.95, 1.08, 0.96);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 8, 8)), skinMat);
  nose.position.set(0, -0.01, 0.255);
  head.add(nose);

  // Expressive stylish eyes + brows
  const eyeGeo = track(new THREE.SphereGeometry(0.036, 10, 10));
  const browGeo = track(new THREE.BoxGeometry(0.085, 0.018, 0.02));
  [-0.092, 0.092].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(ex, 0.025, 0.232);
    head.add(eye);
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(ex, 0.085, 0.235);
    brow.rotation.z = isImpostor ? (ex < 0 ? -0.18 : 0.18) : 0;
    head.add(brow);
  });

  // Subtle confident smirk/smile
  const mouth = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.095, 0.014, 0.02)),
    darkMat
  );
  mouth.position.set(0, -0.09, 0.238);
  head.add(mouth);

  // Modern eyewear / sunglasses
  if (config.glasses || isImpostor) {
    const frameMat = isImpostor ? darkMat : track(new THREE.MeshStandardMaterial({ color: '#1F1B18', roughness: 0.25 }));
    const lensMat = isImpostor
      ? track(new THREE.MeshStandardMaterial({ color: '#2B0D14', metalness: 0.6, roughness: 0.2 }))
      : track(new THREE.MeshStandardMaterial({ color: '#4A5568', transparent: true, opacity: 0.35, roughness: 0.15 }));
    [-0.095, 0.095].forEach((gx) => {
      const lens = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.068, 0.025)), lensMat);
      lens.position.set(gx, 0.026, 0.25);
      head.add(lens);
      const rim = new THREE.Mesh(track(new THREE.BoxGeometry(0.125, 0.015, 0.028)), frameMat);
      rim.position.set(gx, 0.062, 0.252);
      head.add(rim);
    });
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.014, 0.024)), frameMat);
    bridge.position.set(0, 0.032, 0.252);
    head.add(bridge);
  }

  // Modern Hairstyle silhouettes
  const hairTop = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.278, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hairTop.position.set(0, 0.045, -0.018);
  hairTop.scale.set(0.98, 1.06, 1.0);
  hairTop.castShadow = true;
  head.add(hairTop);

  // Side volume / curtain bangs
  [-0.21, 0.21].forEach((hx) => {
    const sideHair = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 0.2, 0.18)), hairMat);
    sideHair.position.set(hx, 0.02, 0.04);
    head.add(sideHair);
  });

  if (config.hairStyle === 'bun') {
    const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 10, 10)), hairMat);
    bun.position.set(0, 0.28, -0.18);
    head.add(bun);
  } else if (config.hairStyle === 'bob' || config.hairStyle === 'wavy') {
    const backHair = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.3, 0.18)), hairMat);
    backHair.position.set(0, -0.08, -0.16);
    head.add(backHair);
  } else if (config.hairStyle === 'spiky') {
    [-0.1, 0, 0.1].forEach((sx) => {
      const tuft = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.2, 6)), hairMat);
      tuft.position.set(sx, 0.31, 0.04);
      tuft.rotation.x = 0.25;
      head.add(tuft);
    });
  }

  // Streetwear Accessories
  if (config.accessory === 'beanie') {
    const beanie = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      accentMat
    );
    beanie.position.set(0, 0.1, -0.01);
    head.add(beanie);
    const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.265, 0.042, 8, 18)), accentMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.13, 0);
    head.add(cuff);
  } else if (config.accessory === 'headphones') {
    const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.295, 0.025, 8, 20, Math.PI)), accentMat);
    band.position.set(0, 0.05, 0);
    head.add(band);
    [-0.29, 0.29].forEach((cx) => {
      const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12)), darkMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(cx, 0.02, 0);
      head.add(cup);
    });
  } else if (config.accessory === 'scarf') {
    const wrap = new THREE.Mesh(track(new THREE.TorusGeometry(0.22, 0.065, 8, 16)), accentMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 1.72, 0.02);
    body.add(wrap);
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.36, 0.05)), accentMat);
    tail.position.set(0.14, 1.5, 0.2);
    tail.rotation.z = -0.14;
    body.add(tail);
  }

  // === ARMS (slim articulated jacket sleeves + hands) ===
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.37, 1.62, 0);
    const sleeve = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.6, 0.17)), jacketMat);
    sleeve.position.set(0, -0.28, 0);
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 10, 10)), skinMat);
    hand.position.set(0, -0.62, 0);
    pivot.add(hand);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // === LEGS (tapered cargo trousers + chunky white sneakers) ===
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.155, 0.94, 0);
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.78, 0.21)), pantsMat);
    leg.position.set(0, -0.38, 0);
    leg.castShadow = true;
    pivot.add(leg);
    // Chunky sneaker upper + dark tread sole
    const upper = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.14, 0.34)), shoeMat);
    upper.position.set(0, -0.82, 0.06);
    upper.castShadow = true;
    pivot.add(upper);
    const sole = new THREE.Mesh(track(new THREE.BoxGeometry(0.23, 0.05, 0.36)), soleMat);
    sole.position.set(0, -0.9, 0.06);
    pivot.add(sole);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Floating sleek username badge
  if (options?.label) {
    root.add(makeUsernameSprite(options.label, isImpostor));
  }

  if (options?.scale) root.scale.setScalar(options.scale);

  const updateAnimation = (t: number, _dt: number, state: CharacterAnimState, isMoving: boolean) => {
    body.rotation.z = 0;
    body.rotation.x = 0;
    head.rotation.z = 0;

    if (state === 'dance' || state === 'celebrate') {
      const f = state === 'celebrate' ? 8.5 : 6.2;
      body.position.y = Math.abs(Math.sin(t * f)) * 0.16;
      body.rotation.z = Math.sin(t * f * 0.5) * 0.08;
      leftArm.rotation.z = -2.2 + Math.sin(t * f) * 0.35;
      rightArm.rotation.z = 2.2 - Math.sin(t * f) * 0.35;
      leftLeg.rotation.x = Math.sin(t * f) * 0.25;
      rightLeg.rotation.x = -Math.sin(t * f) * 0.25;
      return;
    }

    if (state === 'wave') {
      body.position.y = Math.sin(t * 2.4) * 0.02;
      rightArm.rotation.z = 2.5 + Math.sin(t * 10) * 0.32;
      leftArm.rotation.z = -0.1;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      return;
    }

    if (state === 'jump') {
      leftArm.rotation.z = -1.2;
      rightArm.rotation.z = 1.2;
      leftLeg.rotation.x = -0.35;
      rightLeg.rotation.x = 0.28;
      return;
    }

    if (isMoving || state === 'walk' || state === 'run') {
      const spd = state === 'run' ? 12.5 : 8.5;
      const amp = state === 'run' ? 0.72 : 0.48;
      body.position.y = Math.abs(Math.sin(t * spd)) * (state === 'run' ? 0.09 : 0.05);
      body.rotation.x = state === 'run' ? 0.12 : 0.05;
      leftLeg.rotation.x = Math.sin(t * spd) * amp;
      rightLeg.rotation.x = -Math.sin(t * spd) * amp;
      leftArm.rotation.x = -Math.sin(t * spd) * amp * 0.78;
      rightArm.rotation.x = Math.sin(t * spd) * amp * 0.78;
      leftArm.rotation.z = -0.08;
      rightArm.rotation.z = 0.08;
      return;
    }

    // Relaxed urban idle breathing
    body.position.y = Math.sin(t * 2.1) * 0.02;
    leftArm.rotation.x = Math.sin(t * 1.4) * 0.03;
    rightArm.rotation.x = -Math.sin(t * 1.4) * 0.03;
    leftArm.rotation.z = -0.08;
    rightArm.rotation.z = 0.08;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    head.rotation.y = Math.sin(t * 0.8) * 0.12;
  };

  return {
    root,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    head,
    updateAnimation,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
