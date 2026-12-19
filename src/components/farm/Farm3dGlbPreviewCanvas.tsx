import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

interface Farm3dGlbPreviewCanvasProps {
  blob: Blob | null;
  className?: string;
  autoRotate?: boolean;
}

export const Farm3dGlbPreviewCanvas: React.FC<Farm3dGlbPreviewCanvasProps> = ({
  blob,
  className = '',
  autoRotate = true,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !blob) return;

    let disposed = false;
    let animationId = 0;
    let objectUrl = '';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1018);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.2;

    const ambient = new THREE.AmbientLight(0x93c5fd, 0.45);
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(2, 4, 3);
    scene.add(ambient, key);

    const resize = () => {
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    objectUrl = URL.createObjectURL(blob);

    loader.load(
      objectUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        scene.add(root);

        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        root.position.sub(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const distance = maxDim / (2 * Math.tan((camera.fov * Math.PI) / 360)) * 1.35;
        camera.position.set(distance * 0.65, distance * 0.45, distance * 0.85);
        camera.lookAt(0, 0, 0);
        controls.target.set(0, 0, 0);
        controls.update();
      },
      undefined,
      (err) => console.error('Farm3dGlbPreviewCanvas load failed:', err)
    );

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      scene.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of materials) mat?.dispose();
      });
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [autoRotate, blob]);

  return (
    <div
      ref={hostRef}
      className={`mcm-farm-glb-preview${className ? ` ${className}` : ''}`}
      aria-hidden={!blob}
    />
  );
};
