import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type SpyArtifactVariant = 'dual' | 'agent' | 'impostor' | 'shatter';

interface SpyArtifact3DProps {
  variant?: SpyArtifactVariant;
  shattered?: boolean;
  className?: string;
  size?: number;
}


function buildMaskHalfGeometry(side: -1 | 1): THREE.BufferGeometry {

  const pts: Array<[number, number, number]> = [
    [0.0, 1.32, 0.25],
    [0.42 * side, 1.24, 0.16],
    [0.82 * side, 0.88, -0.08],
    [0.0, 0.62, 0.48],
    [0.46 * side, 0.58, 0.36],
    [0.92 * side, 0.28, -0.06],
    [0.64 * side, 0.08, 0.28],
    [0.0, 0.12, 0.64],
    [0.2 * side, -0.18, 0.58],
    [0.0, -0.34, 0.6],
    [0.78 * side, -0.46, -0.04],
    [0.48 * side, -0.78, 0.24],
    [0.0, -1.24, 0.34],
    [0.28 * side, -1.04, 0.32],
    [0.22 * side, 0.34, 0.44],
  ];


  const tris: Array<[number, number, number]> = [
    [0, 1, 4],
    [0, 4, 3],
    [1, 2, 4],
    [2, 5, 4],
    [3, 4, 14],
    [3, 14, 7],
    [4, 5, 6],
    [4, 6, 14],
    [14, 6, 8],
    [14, 8, 7],
    [7, 8, 9],
    [5, 10, 6],
    [6, 10, 11],
    [6, 11, 8],
    [8, 11, 13],
    [8, 13, 9],
    [9, 13, 12],
    [10, 11, 13],
  ];

  const positions: number[] = [];
  for (const [a, b, c] of tris) {
    const order = side === 1 ? [a, b, c] : [a, c, b];
    for (const idx of order) {
      positions.push(pts[idx][0], pts[idx][1], pts[idx][2]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export const SpyArtifact3D: React.FC<SpyArtifact3DProps> = ({
  variant = 'dual',
  shattered = false,
  className = '',
  size = 190,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const shatteredRef = useRef(shattered);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    shatteredRef.current = shattered;
  }, [shattered]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || size;
    const height = container.clientHeight || size;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.05, 4.3);


    const leftColor = variant === 'agent' ? 0x00f0ff : variant === 'impostor' ? 0xff2a5f : 0x00f0ff;
    const rightColor = variant === 'agent' ? 0x00d4e5 : variant === 'impostor' ? 0xff2a5f : 0xff2a5f;
    const coreColor = variant === 'agent' ? 0x00f0ff : variant === 'impostor' ? 0xff2a5f : 0xf59e0b;

    const root = new THREE.Group();
    scene.add(root);


    const disposables: Array<{ dispose: () => void }> = [];


    const createMaskHalf = (side: -1 | 1, colorHex: number) => {
      const group = new THREE.Group();
      const geo = buildMaskHalfGeometry(side);
      const edgesGeo = new THREE.EdgesGeometry(geo);
      disposables.push(geo, edgesGeo);

      const glassMat = new THREE.MeshBasicMaterial({
        color: 0x0b1222,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
      });
      const wireMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.96,
      });
      const innerWireMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        wireframe: true,
        transparent: true,
        opacity: 0.28,
      });
      disposables.push(glassMat, wireMat, innerWireMat);

      group.add(new THREE.Mesh(geo, glassMat));
      group.add(new THREE.Mesh(geo, innerWireMat));
      group.add(new THREE.LineSegments(edgesGeo, wireMat));


      const eyeGeo = new THREE.BoxGeometry(0.38, 0.06, 0.06);
      const eyeMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
      });
      disposables.push(eyeGeo, eyeMat);
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0.38 * side, 0.34, 0.44);
      eye.rotation.z = side * 0.22;
      group.add(eye);

      return group;
    };

    const leftHalf = createMaskHalf(-1, leftColor);
    const rightHalf = createMaskHalf(1, rightColor);
    root.add(leftHalf);
    root.add(rightHalf);


    const coreGroup = new THREE.Group();
    const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: coreColor,
      wireframe: true,
      transparent: true,
      opacity: 0.95,
    });
    const coreInnerGeo = new THREE.IcosahedronGeometry(0.24, 0);
    const coreInnerMat = new THREE.MeshBasicMaterial({
      color: variant === 'impostor' ? 0xff2a5f : 0x00f0ff,
      transparent: true,
      opacity: 0.85,
    });
    disposables.push(coreGeo, coreMat, coreInnerGeo, coreInnerMat);
    coreGroup.add(new THREE.Mesh(coreGeo, coreMat));
    coreGroup.add(new THREE.Mesh(coreInnerGeo, coreInnerMat));
    coreGroup.position.set(0, 0.08, -0.05);
    root.add(coreGroup);


    const ring1Geo = new THREE.TorusGeometry(1.56, 0.015, 8, 72);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: leftColor,
      transparent: true,
      opacity: 0.52,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI * 0.38;
    ring1.rotation.y = Math.PI * 0.12;
    root.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(1.76, 0.012, 8, 72);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: rightColor,
      transparent: true,
      opacity: 0.36,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI * 0.32;
    ring2.rotation.y = Math.PI * 0.28;
    root.add(ring2);
    disposables.push(ring1Geo, ring1Mat, ring2Geo, ring2Mat);


    const shards: Array<{
      mesh: THREE.Mesh;
      dir: THREE.Vector3;
      rot: THREE.Vector3;
    }> = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.16, 0);
    disposables.push(shardGeo);
    for (let i = 0; i < 16; i++) {
      const shardMat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xf59e0b : i % 2 === 0 ? 0xff2a5f : 0x00f0ff,
        wireframe: i % 2 === 1,
        transparent: true,
        opacity: 0,
      });
      disposables.push(shardMat);
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      const angle = (i / 16) * Math.PI * 2;
      const elevation = ((i % 5) - 2) * 0.38;
      mesh.position.set(Math.cos(angle) * 0.25, elevation * 0.6, Math.sin(angle) * 0.2);
      const dir = new THREE.Vector3(
        Math.cos(angle) * (1.2 + (i % 3) * 0.4),
        elevation * 1.1 + 0.2,
        Math.sin(angle) * 0.9 + 0.5
      );
      const rot = new THREE.Vector3(0.05 + (i % 3) * 0.02, 0.06, 0.04);
      shards.push({ mesh, dir, rot });
      root.add(mesh);
    }


    const particleCount = 44;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.6 + Math.random() * 1.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      pPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      pPositions[i * 3 + 1] = Math.sin(phi) * r * 0.85;
      pPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: variant === 'impostor' ? 0xff2a5f : 0x00f0ff,
      size: 0.055,
      transparent: true,
      opacity: 0.68,
    });
    const points = new THREE.Points(pGeo, pMat);
    root.add(points);
    disposables.push(pGeo, pMat);


    let targetRotX = 0;
    let targetRotY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = nx * 0.95;
      targetRotX = ny * 0.55;
    };
    const onPointerLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);


    const observer = new ResizeObserver(() => {
      const w = container.clientWidth || size;
      const h = container.clientHeight || size;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    observer.observe(container);


    let rafId = 0;
    let shatterProgress = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();


      root.rotation.y += (Math.sin(t * 0.55) * 0.3 + targetRotY - root.rotation.y) * 0.06;
      root.rotation.x += (Math.cos(t * 0.42) * 0.09 + targetRotX - root.rotation.x) * 0.06;
      root.position.y = Math.sin(t * 1.4) * 0.06;


      coreGroup.rotation.y = t * 1.35;
      coreGroup.rotation.x = t * 0.72;
      const corePulse = 1 + Math.sin(t * 3.1) * 0.08;
      coreGroup.scale.setScalar(corePulse);


      ring1.rotation.z = t * 0.32;
      ring2.rotation.z = -t * 0.24;
      points.rotation.y = t * 0.14;


      const wantShatter = shatteredRef.current;
      shatterProgress += ((wantShatter ? 1 : 0) - shatterProgress) * 0.055;

      if (shatterProgress > 0.005) {
        leftHalf.position.set(-shatterProgress * 1.15, shatterProgress * 0.22, -shatterProgress * 0.35);
        leftHalf.rotation.set(shatterProgress * 0.2, -shatterProgress * 0.45, shatterProgress * 0.38);

        rightHalf.position.set(shatterProgress * 1.15, -shatterProgress * 0.18, shatterProgress * 0.25);
        rightHalf.rotation.set(-shatterProgress * 0.18, shatterProgress * 0.48, -shatterProgress * 0.4);

        for (const s of shards) {
          s.mesh.position.copy(s.dir).multiplyScalar(0.2 + shatterProgress * 1.25);
          s.mesh.rotation.x += s.rot.x;
          s.mesh.rotation.y += s.rot.y;
          const mat = s.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.min(0.95, shatterProgress * 1.3) * (1 - shatterProgress * 0.35);
        }
      } else {
        leftHalf.position.set(0, 0, 0);
        leftHalf.rotation.set(0, 0, 0);
        rightHalf.position.set(0, 0, 0);
        rightHalf.rotation.set(0, 0, 0);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant, size]);

  if (webglFailed) {

    const stroke = variant === 'impostor' ? '#FF2A5F' : '#00F0FF';
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <polygon
            points="60,12 96,36 86,88 60,108 34,88 24,36"
            fill="rgba(15,23,42,0.8)"
            stroke={stroke}
            strokeWidth="2"
          />
          <polygon points="60,34 78,60 60,86 42,60" fill="none" stroke="#FF2A5F" strokeWidth="1.5" />
          <line x1="36" y1="48" x2="54" y2="52" stroke="#00F0FF" strokeWidth="3" />
          <line x1="84" y1="48" x2="66" y2="52" stroke="#FF2A5F" strokeWidth="3" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="Interactive 3D Cipher Mask centerpiece"
      className={`relative cursor-grab active:cursor-grabbing select-none touch-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
