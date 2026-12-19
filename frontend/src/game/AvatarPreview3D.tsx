import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { AvatarConfig } from '../types/ui';
import { buildArticulatedAvatar3D } from './avatar3d';

interface AvatarPreview3DProps {
  config: AvatarConfig;
  size?: number;
  isImpostor?: boolean;
  anim?: 'idle' | 'wave' | 'dance' | 'celebrate';
}

/** Smooth rotating 3D Gen-Z character preview for /join/:code & Role Reveal. */
export const AvatarPreview3D: React.FC<AvatarPreview3DProps> = ({
  config,
  size = 152,
  isImpostor = false,
  anim = 'wave',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 1.55, 4.6);
    camera.lookAt(0, 1.18, 0);

    scene.add(new THREE.HemisphereLight(0xfff2dc, 0x5c534a, 1.25));
    const dir = new THREE.DirectionalLight(0xffebd0, 1.45);
    dir.position.set(3, 6, 4);
    scene.add(dir);

    const avatar = buildArticulatedAvatar3D(config, { isImpostor });
    scene.add(avatar.root);

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.96, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0xe8b84b, roughness: 0.5 })
    );
    ped.position.y = -0.07;
    scene.add(ped);

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      avatar.root.rotation.y = Math.sin(t * 0.75) * 0.48;
      avatar.updateAnimation(t, 0.016, anim, false);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      avatar.dispose();
      ped.geometry.dispose();
      (ped.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [config, size, isImpostor, anim]);

  return <div ref={hostRef} style={{ width: size, height: size }} className="shrink-0 mx-auto" />;
};
