import React, { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/* ── Sticker 3D (GLB → petit canvas Three.js) ─────────────────────────
   Petits modèles 3D posés sur la page comme des autocollants.
   - Cadrage automatique via la bounding sphere : le modèle est toujours
     entièrement visible dans le cadre, peu importe sa vraie taille.
   - Canvas transparent (alpha), flottement doux + rotation lente.
   - three/GLTFLoader importés dynamiquement (chunk séparé, cache partagé
     entre les stickers).
   - Fallback invisible si échec : la page ne casse jamais. */
function GLBSticker({ src, className = '', rotate = 0, floatSpeed = 1.2, interactive = true }) {
  const mountRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || prefersReducedMotion()) return undefined;

    let disposed = false;
    let cleanup = null;

    start();

    async function start() {
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        if (disposed) return;

        const size = () => ({
          w: container.clientWidth || 128,
          h: container.clientHeight || 128,
        });

        const { w, h } = size();
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 2000);
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        container.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x8b1a2b, 1.5));
        const dirLight = new THREE.DirectionalLight(0xffffff, 2);
        dirLight.position.set(2, 3, 4);
        scene.add(dirLight);

        const group = new THREE.Group();
        scene.add(group);

        let raf = 0;
        const clock = new THREE.Clock();
        const spin = { v: 0 };

        new GLTFLoader().load(
          src,
          (gltf) => {
            if (disposed) return;
            const model = gltf.scene;

            // Cadrage automatique : la bounding sphere pilote la caméra
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const sphere = box.getBoundingSphere(new THREE.Sphere());
            model.position.sub(center);
            group.add(model);

            const fitDist = sphere.radius / Math.sin((camera.fov / 2) * Math.PI / 180);
            camera.position.set(0, 0, fitDist * 1.12);
            camera.lookAt(0, 0, 0);

            const animate = () => {
              raf = requestAnimationFrame(animate);
              const t = clock.getElapsedTime();
              group.position.y = Math.sin(t * floatSpeed) * 0.04 * sphere.radius;
              group.rotation.y = Math.sin(t * 0.5) * 0.25 + spin.v;
              renderer.render(scene, camera);
            };
            animate();
          },
          undefined,
          () => setFailed(true),
        );

        // Rotation à la souris (sensibilité douce, style autocollant jouable)
        const onMove = (e) => {
          if (!interactive) return;
          const r = container.getBoundingClientRect();
          spin.v = (((e.clientX - r.left) / r.width) - 0.5) * 1.2;
        };
        container.addEventListener('pointermove', onMove);

        const onResize = () => {
          const s = size();
          camera.aspect = s.w / s.h;
          camera.updateProjectionMatrix();
          renderer.setSize(s.w, s.h);
        };
        window.addEventListener('resize', onResize);

        cleanup = () => {
          disposed = true;
          cancelAnimationFrame(raf);
          container.removeEventListener('pointermove', onMove);
          window.removeEventListener('resize', onResize);
          group.traverse((c) => {
            if (c.isMesh) {
              c.geometry?.dispose();
              if (Array.isArray(c.material)) c.material.forEach((m) => m?.dispose?.());
              else c.material?.dispose?.();
            }
          });
          renderer.dispose();
          renderer.domElement?.remove();
          scene.clear();
        };
      } catch {
        setFailed(true);
      }
    }

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [src, rotate, floatSpeed, interactive]);

  if (failed) return null;
  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`pointer-events-auto drop-shadow-2xl ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    />
  );
}

export default GLBSticker;
