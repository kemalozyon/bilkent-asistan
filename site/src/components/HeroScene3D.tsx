import { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroScene3DProps {
  isDark: boolean;
}

interface ThemePalette {
  core: number;
  coreEmissive: number;
  wire: number;
  inner: number;
  ring1: number;
  ring2: number;
  ring3: number;
  sat1: number;
  sat2: number;
  sat3: number;
  particles: number;
  particleOpacity: number;
  ringOpacity: number;
  wireOpacity: number;
}

const LIGHT_PALETTE: ThemePalette = {
  core: 0x0f766e,
  coreEmissive: 0x0b4f4a,
  wire: 0x0f766e,
  inner: 0xb45309,
  ring1: 0x0f766e,
  ring2: 0xb45309,
  ring3: 0x3b6e65,
  sat1: 0x0f766e,
  sat2: 0xb45309,
  sat3: 0x15803d,
  particles: 0x0f766e,
  particleOpacity: 0.24,
  ringOpacity: 0.22,
  wireOpacity: 0.34,
};

const DARK_PALETTE: ThemePalette = {
  core: 0x14b8a6,
  coreEmissive: 0x0f766e,
  wire: 0x5eead4,
  inner: 0xf59e0b,
  ring1: 0x2dd4bf,
  ring2: 0xf59e0b,
  ring3: 0x6ee7b7,
  sat1: 0x2dd4bf,
  sat2: 0xf59e0b,
  sat3: 0x34d399,
  particles: 0x5eead4,
  particleOpacity: 0.32,
  ringOpacity: 0.28,
  wireOpacity: 0.42,
};

export function HeroScene3D({ isDark }: HeroScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const materialsRef = useRef<{
    coreMat: THREE.MeshPhysicalMaterial;
    wireMat: THREE.LineBasicMaterial;
    innerMat: THREE.MeshStandardMaterial;
    ringMats: THREE.MeshBasicMaterial[];
    satMats: THREE.MeshStandardMaterial[];
    haloMats: THREE.MeshBasicMaterial[];
    particleMat: THREE.PointsMaterial;
  } | null>(null);

  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats) return;
    const p = isDark ? DARK_PALETTE : LIGHT_PALETTE;
    mats.coreMat.color.setHex(p.core);
    mats.coreMat.emissive.setHex(p.coreEmissive);
    mats.wireMat.color.setHex(p.wire);
    mats.wireMat.opacity = p.wireOpacity;
    mats.innerMat.color.setHex(p.inner);
    mats.innerMat.emissive.setHex(p.inner);

    const ringColors = [p.ring1, p.ring2, p.ring3];
    const satColors = [p.sat1, p.sat2, p.sat3];
    mats.ringMats.forEach((m, i) => {
      m.color.setHex(ringColors[i]);
      m.opacity = p.ringOpacity;
    });
    mats.satMats.forEach((m, i) => {
      m.color.setHex(satColors[i]);
      m.emissive.setHex(satColors[i]);
    });
    mats.haloMats.forEach((m, i) => {
      m.color.setHex(satColors[i]);
    });
    mats.particleMat.color.setHex(p.particles);
    mats.particleMat.opacity = p.particleOpacity;
  }, [isDark]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const p = isDark ? DARK_PALETTE : LIGHT_PALETTE;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "hero-canvas-el";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0.15, 8.6);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x99f6e4, 1.8);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const warmLight = new THREE.PointLight(0xf59e0b, 2.2, 18);
    warmLight.position.set(-4.5, -2.5, 4);
    scene.add(warmLight);

    const rimLight = new THREE.PointLight(0x2dd4bf, 1.8, 16);
    rimLight.position.set(4, -3, -3);
    scene.add(rimLight);

    // Master rig positioned gracefully to frame the hero content
    const rig = new THREE.Group();
    scene.add(rig);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Sculpted local core (translucent faceted icosahedron + crisp wireframe + glowing inner octahedron)
    const coreGroup = new THREE.Group();
    rig.add(coreGroup);

    const coreGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: p.core,
      emissive: p.coreEmissive,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.18,
      transmission: 0.45,
      transparent: true,
      opacity: 0.34,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreGroup.add(coreMesh);

    const wireGeo = new THREE.EdgesGeometry(coreGeo);
    const wireMat = new THREE.LineBasicMaterial({
      color: p.wire,
      transparent: true,
      opacity: p.wireOpacity,
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    wireMesh.scale.setScalar(1.015);
    coreGroup.add(wireMesh);

    const innerGeo = new THREE.OctahedronGeometry(0.46, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: p.inner,
      emissive: p.inner,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.4,
      flatShading: true,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerMesh);

    disposables.push(coreGeo, coreMat, wireGeo, wireMat, innerGeo, innerMat);

    // 2. Three orbital systems: Moodle (teal), STARS (amber), Mail (emerald)
    const orbitConfigs = [
      { radius: 2.15, tiltX: 0.62, tiltZ: 0.28, speed: 0.52, phase: 0.4, satSize: 0.16 },
      { radius: 2.75, tiltX: -0.54, tiltZ: 0.72, speed: -0.38, phase: 2.3, satSize: 0.19 },
      { radius: 3.35, tiltX: 0.32, tiltZ: -0.68, speed: 0.29, phase: 4.1, satSize: 0.15 },
    ];
    const ringColors = [p.ring1, p.ring2, p.ring3];
    const satColors = [p.sat1, p.sat2, p.sat3];

    const ringMats: THREE.MeshBasicMaterial[] = [];
    const satMats: THREE.MeshStandardMaterial[] = [];
    const haloMats: THREE.MeshBasicMaterial[] = [];
    const orbitNodes: Array<{
      pivot: THREE.Group;
      sat: THREE.Group;
      radius: number;
      speed: number;
      phase: number;
    }> = [];

    orbitConfigs.forEach((cfg, idx) => {
      const pivot = new THREE.Group();
      pivot.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
      rig.add(pivot);

      const ringGeo = new THREE.TorusGeometry(cfg.radius, 0.012, 12, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColors[idx],
        transparent: true,
        opacity: p.ringOpacity,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      pivot.add(ring);

      const satGroup = new THREE.Group();
      const satGeo = new THREE.IcosahedronGeometry(cfg.satSize, 1);
      const satMat = new THREE.MeshStandardMaterial({
        color: satColors[idx],
        emissive: satColors[idx],
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.3,
        flatShading: true,
      });
      const satMesh = new THREE.Mesh(satGeo, satMat);
      satGroup.add(satMesh);

      const haloGeo = new THREE.RingGeometry(cfg.satSize * 1.45, cfg.satSize * 1.72, 32);
      const haloMat = new THREE.MeshBasicMaterial({
        color: satColors[idx],
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      satGroup.add(halo);

      pivot.add(satGroup);
      ringMats.push(ringMat);
      satMats.push(satMat);
      haloMats.push(haloMat);
      orbitNodes.push({
        pivot,
        sat: satGroup,
        radius: cfg.radius,
        speed: cfg.speed,
        phase: cfg.phase,
      });
      disposables.push(ringGeo, ringMat, satGeo, satMat, haloGeo, haloMat);
    });

    // 3. Ambient 3D floating data constellation particles
    const particleCount = 170;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.2 + Math.random() * 6.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = r * Math.cos(phi) * 0.8 - 1.0;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: p.particles,
      size: 0.055,
      transparent: true,
      opacity: p.particleOpacity,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);
    disposables.push(particleGeo, particleMat);

    materialsRef.current = {
      coreMat,
      wireMat,
      innerMat,
      ringMats,
      satMats,
      haloMats,
      particleMat,
    };

    // Responsive sizing & rig alignment
    const updateSize = () => {
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || 640;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      // Frame the 3D sculpture around the hero composition
      if (width > 920) {
        rig.position.set(1.45, 0.2, -0.5);
        rig.scale.setScalar(1.12);
      } else {
        rig.position.set(0.6, 0.45, -1.6);
        rig.scale.setScalar(0.8);
      }
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(host);

    // Smooth pointer parallax
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // Pause animation when hero scrolls out of view
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(host);

    let rafId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const t = (now - startTime) * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      const scrollShift = Math.min(window.scrollY / 900, 1);

      coreGroup.rotation.y = t * 0.28 + pointer.x * 0.35;
      coreGroup.rotation.x = Math.sin(t * 0.45) * 0.18 + pointer.y * 0.22;
      innerMesh.rotation.y = -t * 0.85;
      innerMesh.rotation.x = t * 0.55;
      const pulse = 1 + Math.sin(t * 2.1) * 0.06;
      innerMesh.scale.setScalar(pulse);

      rig.rotation.y = pointer.x * 0.24;
      rig.rotation.x = pointer.y * 0.16 + scrollShift * 0.3;
      rig.position.y = 0.05 + Math.sin(t * 0.9) * 0.14 - scrollShift * 0.8;

      orbitNodes.forEach((node) => {
        const angle = t * node.speed + node.phase;
        node.sat.position.set(
          Math.cos(angle) * node.radius,
          0,
          Math.sin(angle) * node.radius
        );
        node.sat.lookAt(camera.position);
      });

      particles.rotation.y = t * 0.045 + pointer.x * 0.08;
      particles.rotation.x = pointer.y * 0.05;

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderFrame(startTime + 4000);
    } else {
      const loop = (now: number) => {
        rafId = window.requestAnimationFrame(loop);
        if (!isVisible) return;
        renderFrame(now);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      io.disconnect();
      materialsRef.current = null;
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="hero-scene-3d" ref={hostRef} aria-hidden="true" />;
}
