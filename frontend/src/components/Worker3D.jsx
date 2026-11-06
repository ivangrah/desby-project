import React, { useEffect, useRef, useState } from 'react';
import heroWorker from '../assets/worker-portrait.png';
import { prefersReducedMotion } from '../lib/motion';

/* ── Mascotte 3D « ouvrière/ouvrier de chantier » (GLB → Three.js) ─────
   Chargé en paresseux (React.lazy) pour ne pas alourdir le bundle du hero.
   - Le modèle GLB (public/worker_peao.glb) remplace progressivement la
     silhouette 2D (fallback pendant le chargement).
   - Animations d'objet uniquement : flottement doux + rotation lente
     + parallaxe souris (le GLB est un mesh statique, sans rig).
   - Ombre portée circulaire au sol pour ancrer le personnage.
   - Nettoyage mémoire complet au démontage (dispose geometries/materials),
     arrêt du raf, retrait des listeners. */
const Worker3D = () => {
  const mountRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let disposed = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let worker = null;
    let group = null;
    let raf = 0;
    let clock = null;

    const start = async () => {
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        if (disposed) return;

        const width = container.clientWidth || 300;
        const height = container.clientHeight || 400;

        // --- Scène ---
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
        camera.position.set(0, 1.2, 4);

        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        container.appendChild(renderer.domElement);

        // --- Lumières (textures bien rendues) ---
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8b1a2b, 1.2));
        const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
        dirLight.position.set(3, 5, 4);
        scene.add(dirLight);

        // --- Groupe de pilotage (flottement + parallaxe) ---
        group = new THREE.Group();
        scene.add(group);

        // --- Chargement du GLB ---
        const loader = new GLTFLoader();
        loader.load(
          '/worker_peao.glb',
          (gltf) => {
            if (disposed) return;
            worker = gltf.scene;

            // Recentrage automatique : le modèle rentre dans le cadre
            const box = new THREE.Box3().setFromObject(worker);
            const center = box.getCenter(new THREE.Vector3());
            worker.position.sub(center);

            worker.scale.setScalar(1.35);
            worker.traverse((c) => { if (c.isMesh) c.castShadow = true; });
            group.add(worker);
            setReady(true);
          },
          undefined,
          () => setFailed(true),
        );

        // --- Ombre portée au sol (ancre le personnage) ---
        renderer.shadowMap.enabled = true;
        dirLight.castShadow = true;
        const ground = new THREE.Mesh(
          new THREE.CircleGeometry(1.5, 32),
          new THREE.ShadowMaterial({ opacity: 0.2 }),
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -1.6;
        ground.receiveShadow = true;
        scene.add(ground);

        // --- Flottement + parallaxe souris (animation d'objet) ---
        clock = new THREE.Clock();
        const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
        const onMove = (e) => {
          const r = container.getBoundingClientRect();
          mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        };
        container.addEventListener('pointermove', onMove);

        const animate = () => {
          raf = requestAnimationFrame(animate);
          const t = clock.getElapsedTime();
          // Lissage parallaxe (lerp) : doux, jamais nerveux
          mouse.x += (mouse.tx - mouse.x) * 0.05;
          mouse.y += (mouse.ty - mouse.y) * 0.05;

          if (worker) {
            group.position.y = Math.sin(t * 1.2) * 0.07;             // flottement
            group.rotation.y = Math.sin(t * 0.4) * 0.12 + mouse.x * 0.18; // rotation douce + souris
            group.rotation.x = mouse.y * 0.08;                        // tilt discret
          }
          renderer.render(scene, camera);
        };
        animate();

        // --- Responsive ---
        const onResize = () => {
          const w = container.clientWidth || width;
          const h = container.clientHeight || height;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener('resize', onResize);

        // --- Nettoyage complet ---
        return () => {
          disposed = true;
          cancelAnimationFrame(raf);
          container.removeEventListener('pointermove', onMove);
          window.removeEventListener('resize', onResize);
          if (worker) worker.traverse((c) => {
            if (c.isMesh) {
              c.geometry?.dispose();
              if (Array.isArray(c.material)) c.material.forEach((m) => { m?.dispose?.(); });
              else c.material?.dispose?.();
            }
          });
          renderer?.dispose();
          renderer?.domElement?.remove();
          scene?.clear();
        };
      } catch {
        setFailed(true);
        return undefined;
      }
    };

    if (prefersReducedMotion()) {
      // Mouvement réduit : la silhouette 2D statique suffit
      return undefined;
    }
    const cleanupPromise = start();
    return () => { disposed = true; cleanupPromise.then((fn) => fn?.()); };
  }, []);

  return (
    <div ref={mountRef} className="absolute inset-0" aria-hidden="true">
      {/* Fallback : silhouette 2D visible tant que le GLB n'est pas prêt */}
      {!ready && !failed && (
        <img
          src={heroWorker}
          alt="Ouvrière du bâtiment Desby"
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
    </div>
  );
};

export default Worker3D;
