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

/** Lightweight spinning 3D Mini-Me Avatar preview for the Character Creator during /join/:code. */
export const AvatarPreview3D: React.FC<AvatarPreview3DProps> = ({
  config,
  size = 140,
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
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30);
    camera.position.set(0, 1.45, 4.1);
    camera.lookAt(0, 1.05, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xffe0a0, 1.3));
    const dir = new THREE.DirectionalLight(0xfff5dc, 1.3);
    dir.position.set(3, 6, 4);
    scene.add(dir);

    const avatar = buildArticulatedAvatar3D(config, { isImpostor });
    scene.add(avatar.root);

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.05, 0.22, 18),
      new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.6 })
    );
    ped.position.y = -0.11;
    scene.add(ped);

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      avatar.root.rotation.y = Math.sin(t * 0.85) * 0.5;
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

  return (
    <div
      ref={hostRef}
      style={{ width: size, height: size }}
      className="shrink-0 mx-auto"
    />
  );
};
