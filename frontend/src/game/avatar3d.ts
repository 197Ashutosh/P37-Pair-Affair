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

function makeNameBadgeSprite(label: string, accentHex = '#FFF6E0', isImpostor = false): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded pill
  const padX = 18;
  const w = 220;
  const h = 44;
  const r = 22;
  const x = padX;
  const y = 10;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = isImpostor ? '#D9384F' : 'rgba(255, 252, 244, 0.96)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = isImpostor ? '#4A1019' : '#4A2C18';
  ctx.stroke();

  ctx.font = 'bold 26px "Fredoka", "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isImpostor ? '#FFFFFF' : '#2D241E';
  const text = label.length > 13 ? `${label.slice(0, 12)}…` : label;
  ctx.fillText(text, canvas.width / 2, y + h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.35, 0.58, 1);
  sprite.position.set(0, 2.75, 0);
  sprite.renderOrder = 10;
  // silence unused
  void accentHex;
  return sprite;
}

/**
 * Builds an adorable, plump, expressive 3D mini-me bean RPG character inspired by Reference Image 3.
 * Lightweight procedural geometry + smooth articulated limbs + crisp shadows.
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
  const skinMat = track(new THREE.MeshStandardMaterial({ color: config.skin, roughness: 0.62 }));
  const outfitMat = track(
    new THREE.MeshStandardMaterial({
      color: isImpostor ? '#C93246' : config.outfitColor,
      roughness: 0.55,
    })
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: isImpostor ? '#FFD166' : config.accentColor,
      roughness: 0.48,
    })
  );
  const hairMat = track(new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.72 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x261e1c, roughness: 0.3 }));
  const whiteMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const blushMat = track(
    new THREE.MeshBasicMaterial({ color: 0xff8b8b, transparent: true, opacity: 0.55 })
  );
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));

  // Plump capsule torso (Reference Image 3 bean-character proportions!)
  const torsoGeo = track(new THREE.CapsuleGeometry(0.46, 0.46, 8, 16));
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.set(0, 0.88, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Cute backpack on the back (gives rich RPG silhouette from behind!)
  const packGeo = track(new THREE.BoxGeometry(0.54, 0.52, 0.28));
  const pack = new THREE.Mesh(packGeo, accentMat);
  pack.position.set(0, 0.94, -0.44);
  pack.castShadow = true;
  body.add(pack);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  body.add(head);

  const headGeo = track(new THREE.SphereGeometry(0.46, 18, 16));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(1.06, 0.96, 1.0);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Big glossy expressive eyes
  const eyeGeo = track(new THREE.SphereGeometry(0.068, 10, 10));
  const glintGeo = track(new THREE.SphereGeometry(0.025, 8, 8));
  [-0.17, 0.17].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(ex, 0.04, 0.42);
    head.add(eye);
    const glint = new THREE.Mesh(glintGeo, whiteMat);
    glint.position.set(ex + 0.025, 0.07, 0.475);
    head.add(glint);
  });

  // Rosy blush cheeks
  const cheekGeo = track(new THREE.SphereGeometry(0.065, 8, 8));
  [-0.29, 0.29].forEach((cx) => {
    const cheek = new THREE.Mesh(cheekGeo, blushMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(cx, -0.06, 0.37);
    head.add(cheek);
  });

  // Smile
  const smileGeo = track(new THREE.TorusGeometry(0.095, 0.02, 8, 12, Math.PI));
  const smile = new THREE.Mesh(smileGeo, darkMat);
  smile.position.set(0, -0.06, 0.43);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Glasses
  if (config.glasses) {
    const rimGeo = track(new THREE.TorusGeometry(0.115, 0.018, 6, 16));
    [-0.17, 0.17].forEach((gx) => {
      const rim = new THREE.Mesh(rimGeo, darkMat);
      rim.position.set(gx, 0.04, 0.45);
      head.add(rim);
    });
  }

  // Optional masquerade mask (authorized Impostor indicator only!)
  if (isImpostor) {
    const maskGeo = track(new THREE.BoxGeometry(0.72, 0.2, 0.12));
    const maskMat = track(new THREE.MeshStandardMaterial({ color: 0x3b0b18, roughness: 0.35 }));
    const mask = new THREE.Mesh(maskGeo, maskMat);
    mask.position.set(0, 0.04, 0.43);
    head.add(mask);
  }

  // Hair cap
  const hairGeo = track(new THREE.SphereGeometry(0.475, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 0.06, -0.03);
  hair.castShadow = true;
  head.add(hair);

  if (config.hairStyle === 'bun') {
    const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 10, 10)), hairMat);
    bun.position.set(0, 0.48, -0.22);
    head.add(bun);
  } else if (config.hairStyle === 'spiky') {
    [-0.18, 0, 0.18].forEach((sx, i) => {
      const spike = new THREE.Mesh(track(new THREE.ConeGeometry(0.13, 0.32, 6)), hairMat);
      spike.position.set(sx, 0.48, i === 1 ? 0.08 : -0.06);
      spike.rotation.z = -sx * 1.4;
      head.add(spike);
    });
  }

  // Hats & Cozy Winter Accessories
  if (config.accessory === 'beanie') {
    const brim = new THREE.Mesh(track(new THREE.TorusGeometry(0.45, 0.085, 8, 20)), accentMat);
    brim.rotation.x = Math.PI / 2;
    brim.position.set(0, 0.22, 0);
    head.add(brim);
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), accentMat);
    dome.position.set(0, 0.2, 0);
    dome.castShadow = true;
    head.add(dome);
    const pom = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 10, 10)), shoeMat);
    pom.position.set(0, 0.68, 0);
    head.add(pom);
  } else if (config.accessory === 'beret') {
    const beret = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.38, 0.16, 16)), accentMat);
    beret.position.set(0.06, 0.44, -0.02);
    beret.rotation.z = -0.18;
    head.add(beret);
  } else if (config.accessory === 'headphones') {
    const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.5, 0.045, 8, 20, Math.PI)), accentMat);
    band.position.set(0, 0.08, 0);
    head.add(band);
    const cupGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12));
    [-0.5, 0.5].forEach((cx) => {
      const cup = new THREE.Mesh(cupGeo, accentMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(cx, 0.05, 0);
      head.add(cup);
    });
  } else if (config.accessory === 'scarf') {
    const scarfRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.44, 0.1, 8, 18)), accentMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, 1.24, 0);
    body.add(scarfRing);
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.42, 0.08)), accentMat);
    tail.position.set(0.28, 1.02, 0.38);
    tail.rotation.z = -0.25;
    body.add(tail);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.5, 1.08, 0);
    const arm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.13, 0.34, 6, 10)), outfitMat);
    arm.position.set(side * 0.04, -0.2, 0);
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 10, 10)), skinMat);
    hand.position.set(side * 0.04, -0.42, 0);
    pivot.add(hand);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs & cute white sneakers
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 0.42, 0);
    const leg = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.14, 0.2, 6, 10)), darkMat);
    leg.position.set(0, -0.14, 0);
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.16, 0.38)), shoeMat);
    shoe.position.set(0, -0.32, 0.08);
    shoe.castShadow = true;
    pivot.add(shoe);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Nameplate badge
  if (options?.label) {
    const badge = makeNameBadgeSprite(options.label, config.accentColor, isImpostor);
    root.add(badge);
  }

  if (options?.scale) {
    root.scale.setScalar(options.scale);
  }

  const updateAnimation = (t: number, _dt: number, state: CharacterAnimState, isMoving: boolean) => {
    // Reset gentle defaults
    body.rotation.z = 0;
    body.rotation.x = 0;
    head.rotation.z = 0;

    if (state === 'dance' || state === 'celebrate') {
      const freq = state === 'celebrate' ? 9 : 6.5;
      body.position.y = Math.abs(Math.sin(t * freq)) * 0.24;
      body.rotation.z = Math.sin(t * freq * 0.5) * 0.14;
      leftArm.rotation.z = -2.4 + Math.sin(t * freq) * 0.35;
      rightArm.rotation.z = 2.4 - Math.sin(t * freq) * 0.35;
      leftLeg.rotation.x = Math.sin(t * freq) * 0.35;
      rightLeg.rotation.x = -Math.sin(t * freq) * 0.35;
      head.rotation.z = Math.sin(t * freq * 0.5) * 0.16;
      return;
    }

    if (state === 'wave') {
      body.position.y = Math.sin(t * 3) * 0.03;
      rightArm.rotation.z = 2.45 + Math.sin(t * 11) * 0.35;
      leftArm.rotation.z = -0.15;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      head.rotation.z = Math.sin(t * 4) * 0.08;
      return;
    }

    if (state === 'jump') {
      body.position.y = 0;
      leftArm.rotation.z = -1.6;
      rightArm.rotation.z = 1.6;
      leftLeg.rotation.x = -0.45;
      rightLeg.rotation.x = 0.35;
      return;
    }

    if (isMoving || state === 'walk' || state === 'run') {
      const speed = state === 'run' ? 14 : 9.5;
      const amp = state === 'run' ? 0.85 : 0.62;
      body.position.y = Math.abs(Math.sin(t * speed)) * (state === 'run' ? 0.16 : 0.1);
      body.rotation.x = state === 'run' ? 0.16 : 0.08;
      leftLeg.rotation.x = Math.sin(t * speed) * amp;
      rightLeg.rotation.x = -Math.sin(t * speed) * amp;
      leftArm.rotation.x = -Math.sin(t * speed) * amp * 0.9;
      rightArm.rotation.x = Math.sin(t * speed) * amp * 0.9;
      leftArm.rotation.z = -0.18;
      rightArm.rotation.z = 0.18;
      return;
    }

    // Idle breathing
    body.position.y = Math.sin(t * 2.6) * 0.035;
    leftArm.rotation.x = Math.sin(t * 1.8) * 0.06;
    rightArm.rotation.x = -Math.sin(t * 1.8) * 0.06;
    leftArm.rotation.z = -0.14;
    rightArm.rotation.z = 0.14;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
    head.rotation.z = Math.sin(t * 1.4) * 0.035;
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, head, updateAnimation, dispose };
}
