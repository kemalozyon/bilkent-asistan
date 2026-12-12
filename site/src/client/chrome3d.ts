// Interactive Blender-sculpted 3D liquid-chrome "B" monogram + 4-chapter hero scroll choreography.
// Dynamically imports Three.js + GLTFLoader so the initial JS entry bundle stays lean while loading
// /media/bilkent-chrome.glb into a single WebGL context with procedural high-contrast studio lighting.

import type * as ThreeNS from "three";

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Build a procedural studio softbox environment map matching aerukart.com's razor-sharp chrome bands:
 *  pure obsidian walls, stark white overhead strip, electric cyan left key light, deep cobalt right rim. */
function buildStudioEnv(THREE: typeof ThreeNS, renderer: ThreeNS.WebGLRenderer): ThreeNS.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x010307);

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    look: [number, number, number],
    colorHex: number,
    intensity: number,
  ) => {
    const geom = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(look[0], look[1], look[2]);
    envScene.add(mesh);
  };

  // Sharp white top overhead reflection strip
  addPanel(14, 2.8, [0, 7.5, 4.5], [0, 0, 0], 0xffffff, 3.8);
  // Crisp electric-cyan front-left softbox
  addPanel(9.5, 11.5, [-8.5, 0.8, 5.2], [0, 0, 0], 0x17c1fe, 2.8);
  // Broad icy-cyan lower front highlight
  addPanel(11, 3.2, [1.2, -1.6, 8.2], [0, 0, 0], 0x45d1ff, 2.0);
  // Deep cobalt right studio wall
  addPanel(9.5, 11, [8.8, 0.4, 4.2], [0, 0, 0], 0x0c477f, 2.9);
  // Luminous back rim panels for manual 360-degree user drags
  addPanel(10, 4.0, [4.5, 5.0, -8.0], [0, 0, 0], 0xd9f4ff, 2.6);
  addPanel(10, 5.0, [-6.0, -2.5, -7.5], [0, 0, 0], 0x17c1fe, 2.2);
  // Subtle lower bounce strip
  addPanel(10, 2.2, [0, -7.5, 3.5], [0, 0, 0], 0x7adfff, 1.5);
  // Pure obsidian mid-horizon band for high-contrast mirror chrome cut
  addPanel(18, 2.2, [0, 2.0, 6.2], [0, 0, 0], 0x000000, 1.0);

  const rt = pmrem.fromScene(envScene, 0.015);
  pmrem.dispose();
  return rt.texture;
}

export function initHeroChrome() {
  const hero = document.querySelector<HTMLElement>("[data-hero-root]");
  if (!hero) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const copyAnchor = hero.querySelector<HTMLElement>("[data-hero-copy]");
  const marquee = hero.querySelector<HTMLElement>("[data-hero-marquee]");
  const homeGlow = hero.querySelector<HTMLElement>("[data-home-glow]");
  const storyLight = hero.querySelector<HTMLElement>("[data-story-light]");
  const chromeWrap = hero.querySelector<HTMLElement>("[data-chrome-wrap]");
  const chromeMount = hero.querySelector<HTMLElement>("[data-chrome-mount]");
  const orbitBtn = hero.querySelector<HTMLButtonElement>("[data-chrome-orbit]");
  const chapters = [...hero.querySelectorAll<HTMLElement>("[data-story-chapter]")];

  if (reduce) {
    hero.classList.add("is-reduced");
    return;
  }

  let targetP = 0;
  let currentP = 0;
  let inViewport = true;

  let dragYaw = 0;
  let dragPitch = 0;
  let curDragYaw = 0;
  let curDragPitch = 0;
  let pointerTiltX = 0;
  let pointerTiltY = 0;
  let curTiltX = 0;
  let curTiltY = 0;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  let renderer: ThreeNS.WebGLRenderer | null = null;
  let scene: ThreeNS.Scene | null = null;
  let camera: ThreeNS.PerspectiveCamera | null = null;
  let pivot: ThreeNS.Group | null = null;
  let modelReady = false;

  const updateScrollTarget = () => {
    const rect = hero.getBoundingClientRect();
    const travel = Math.max(hero.offsetHeight - window.innerHeight, 1);
    targetP = clamp01(-rect.top / travel);
  };

  /** Choreograph the 4 story chapters and forward-facing 3/4 sculptural angles of the chrome B. */
  const applyChoreography = (p: number) => {
    const mobile = window.innerWidth <= 800;

    // 1. Opening lockup & marquee clear smoothly between p = 0.03 and p = 0.17
    const introFade = 1 - smoothstep(0.03, 0.17, p);
    if (copyAnchor) {
      copyAnchor.style.opacity = introFade.toFixed(3);
      copyAnchor.style.transform = `translate3d(0, ${(-38 * (1 - introFade)).toFixed(1)}px, 0)`;
      if (introFade < 0.08) copyAnchor.setAttribute("inert", "");
      else copyAnchor.removeAttribute("inert");
    }
    if (marquee) {
      const mFade = 1 - smoothstep(0.02, 0.13, p);
      marquee.style.opacity = mFade.toFixed(3);
      marquee.style.transform = `translate3d(0, ${(18 * (1 - mFade)).toFixed(1)}px, 0)`;
      if (mFade < 0.08) marquee.setAttribute("inert", "");
      else marquee.removeAttribute("inert");
    }
    if (homeGlow) {
      homeGlow.style.opacity = lerp(1, 0.12, smoothstep(0.05, 0.26, p)).toFixed(3);
    }

    // 2. Centered radial cobalt-cyan spotlight behind the 3D chrome B
    const lightIn = smoothstep(0.10, 0.23, p);
    const lightOut = 1 - smoothstep(0.93, 1.0, p) * 0.3;
    if (storyLight) {
      storyLight.style.opacity = (lightIn * lightOut).toFixed(3);
    }

    // 3. 3D Chrome container path across 4 stations
    const chromeIn = smoothstep(0.11, 0.22, p);
    const toLeft = smoothstep(0.34, 0.46, p);
    const toRight = smoothstep(0.58, 0.70, p);
    const toCenterTop = smoothstep(0.80, 0.91, p);

    let txVw = 0;
    let tyVh = 10;
    let sc = 0.85;

    if (mobile) {
      txVw = 0;
      tyVh = lerp(15, 13, smoothstep(0.18, 0.45, p));
      tyVh = lerp(tyVh, -13, toCenterTop);
      sc = lerp(0.84, 0.96, chromeIn);
    } else {
      txVw = lerp(0, -20.5, toLeft);
      txVw = lerp(txVw, 20.5, toRight);
      txVw = lerp(txVw, 0, toCenterTop);

      tyVh = lerp(18.5, 1.0, toLeft);
      tyVh = lerp(tyVh, 1.0, toRight);
      tyVh = lerp(tyVh, -14.5, toCenterTop);

      sc = lerp(0.74, 0.88, chromeIn);
      sc = lerp(sc, 1.04, toLeft * (1 - toCenterTop));
      sc = lerp(sc, 0.88, toCenterTop);
    }

    if (chromeWrap) {
      chromeWrap.style.opacity = chromeIn.toFixed(3);
      chromeWrap.style.transform = `translate3d(calc(-50% + ${txVw.toFixed(2)}vw), calc(-50% + ${tyVh.toFixed(2)}vh), 0) scale(${sc.toFixed(3)})`;
      if (orbitBtn) {
        if (chromeIn < 0.25) orbitBtn.setAttribute("inert", "");
        else orbitBtn.removeAttribute("inert");
      }
    }

    // 4. Four Editorial Story Chapters
    const windows: Array<[number, number, number, number]> = [
      [0.16, 0.24, 0.34, 0.41], // Ch 1: top-center
      [0.40, 0.48, 0.58, 0.65], // Ch 2: right 5 cols
      [0.64, 0.72, 0.81, 0.87], // Ch 3: left 5 cols
      [0.86, 0.92, 1.02, 1.08], // Ch 4: bottom-center (holds)
    ];

    chapters.forEach((ch, idx) => {
      const [a, b, c, d] = windows[idx] ?? [0, 0.1, 0.9, 1];
      const enter = smoothstep(a, b, p);
      const exit = idx === chapters.length - 1 ? 0 : smoothstep(c, d, p);
      const vis = enter * (1 - exit);
      const yShift = (1 - enter) * 26 - exit * 18;
      const blur = (1 - vis) * 7;
      ch.style.opacity = vis.toFixed(3);
      ch.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
      ch.style.filter = blur > 0.25 ? `blur(${blur.toFixed(1)}px)` : "none";
      ch.style.visibility = vis > 0.01 ? "visible" : "hidden";
    });

    // 5. Sculptural front-facing 3/4 angles of the B at every chapter (reads forward as "B",
    //    sweeping gracefully from left-facing to right-facing as it crosses the grid; drag spins 360 deg!)
    if (pivot) {
      let baseYaw = lerp(-0.42, 0.46, toLeft);
      baseYaw = lerp(baseYaw, -0.48, toRight);
      baseYaw = lerp(baseYaw, 0.24, toCenterTop);

      let basePitch = lerp(-0.08, 0.07, toLeft);
      basePitch = lerp(basePitch, -0.05, toRight);
      basePitch = lerp(basePitch, 0.09, toCenterTop);

      const baseRoll = Math.sin(p * Math.PI * 2.0) * 0.04;
      pivot.rotation.y = baseYaw + curDragYaw + curTiltX * 0.22;
      pivot.rotation.x = basePitch + curDragPitch + curTiltY * 0.14;
      pivot.rotation.z = baseRoll;
      pivot.position.y = Math.sin(performance.now() * 0.0011) * 0.04;
    }
  };

  if (orbitBtn) {
    orbitBtn.addEventListener("pointerdown", (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      orbitBtn.classList.add("is-dragging");
      orbitBtn.setPointerCapture(e.pointerId);
    });
    orbitBtn.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragYaw += dx * 0.011;
      dragPitch = Math.max(-0.9, Math.min(0.9, dragPitch + dy * 0.008));
    });
    const endDrag = () => {
      isDragging = false;
      orbitBtn.classList.remove("is-dragging");
    };
    orbitBtn.addEventListener("pointerup", endDrag);
    orbitBtn.addEventListener("pointercancel", endDrag);
    orbitBtn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); dragYaw += 0.35; }
      else if (e.key === "ArrowLeft") { e.preventDefault(); dragYaw -= 0.35; }
      else if (e.key === "ArrowUp") { e.preventDefault(); dragPitch = Math.max(-0.9, dragPitch - 0.24); }
      else if (e.key === "ArrowDown") { e.preventDefault(); dragPitch = Math.min(0.9, dragPitch + 0.24); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dragYaw = 0; dragPitch = 0; }
    });
  }

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      (e) => {
        if (!inViewport) return;
        pointerTiltX = (e.clientX / window.innerWidth - 0.5) * 2;
        pointerTiltY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true },
    );
  }

  // Lazy-load Three.js + GLTFLoader asynchronously so main JS entry stays small
  if (chromeMount) {
    const testCanvas = document.createElement("canvas");
    const hasGl = Boolean(testCanvas.getContext("webgl2") || testCanvas.getContext("webgl"));
    if (hasGl) {
      Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js")])
        .then(([THREE, { GLTFLoader }]) => {
          renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.2;
          renderer.outputColorSpace = THREE.SRGBColorSpace;
          chromeMount.appendChild(renderer.domElement);

          scene = new THREE.Scene();
          camera = new THREE.PerspectiveCamera(31, 1, 0.1, 50);
          camera.position.set(0, 0, 5.55);

          scene.environment = buildStudioEnv(THREE, renderer);

          const keyLight = new THREE.DirectionalLight(0x17c1fe, 2.3);
          keyLight.position.set(-4, 2.5, 4);
          scene.add(keyLight);

          const topLight = new THREE.DirectionalLight(0xffffff, 2.7);
          topLight.position.set(0.5, 5, 3);
          scene.add(topLight);

          const rimLight = new THREE.DirectionalLight(0x0c477f, 2.0);
          rimLight.position.set(4.5, -1.5, -2.5);
          scene.add(rimLight);

          pivot = new THREE.Group();
          scene.add(pivot);

          const resize = () => {
            if (!renderer || !camera || !chromeMount) return;
            const w = Math.max(chromeMount.clientWidth, 1);
            const h = Math.max(chromeMount.clientHeight, 1);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          };
          resize();
          const ro = new ResizeObserver(resize);
          ro.observe(chromeMount);

          const loader = new GLTFLoader();
          loader.load(
            "/media/bilkent-chrome.glb",
            (gltf) => {
              if (!pivot) return;
              const root = gltf.scene;
              root.traverse((obj) => {
                if ((obj as ThreeNS.Mesh).isMesh) {
                  const mesh = obj as ThreeNS.Mesh;
                  const mat = mesh.material as ThreeNS.MeshStandardMaterial;
                  if (mat && mat.name === "ChromeMirror") {
                    mat.metalness = 1.0;
                    mat.roughness = 0.042;
                    mat.envMapIntensity = 1.5;
                    mat.needsUpdate = true;
                  } else if (mat && mat.name === "CobaltChrome") {
                    mat.metalness = 0.96;
                    mat.roughness = 0.12;
                    mat.color.setHex(0x17c1fe);
                    mat.emissive.setHex(0x062d4a);
                    mat.emissiveIntensity = 0.5;
                    mat.envMapIntensity = 1.4;
                    mat.needsUpdate = true;
                  } else if (mat) {
                    mat.metalness = 0.98;
                    mat.roughness = 0.08;
                    mat.envMapIntensity = 1.3;
                    mat.needsUpdate = true;
                  }
                }
              });

              const box = new THREE.Box3().setFromObject(root);
              const size = box.getSize(new THREE.Vector3());
              const center = box.getCenter(new THREE.Vector3());
              const maxDim = Math.max(size.x, size.y, size.z) || 1;
              root.position.sub(center);
              root.scale.setScalar(2.35 / maxDim);
              pivot.add(root);
              modelReady = true;
              chromeMount.classList.add("is-ready");
              hero.classList.add("has-webgl");
            },
            undefined,
            () => {
              /* Cycles PNG fallback remains visible */
            },
          );
        })
        .catch(() => {
          /* Static Cycles PNG fallback remains visible */
        });
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      inViewport = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: "200px 0px 200px 0px" },
  );
  io.observe(hero);

  updateScrollTarget();
  currentP = targetP;
  applyChoreography(currentP);

  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  window.addEventListener("resize", updateScrollTarget, { passive: true });

  const tick = () => {
    if (inViewport) {
      const diff = targetP - currentP;
      // Snappier catch-up on large programmatic/anchor scroll jumps while staying silky on wheel scroll
      const factor = Math.abs(diff) > 0.2 ? 0.34 : 0.16;
      currentP += diff * factor;
      if (Math.abs(targetP - currentP) < 0.0005) currentP = targetP;

      curDragYaw += (dragYaw - curDragYaw) * 0.14;
      curDragPitch += (dragPitch - curDragPitch) * 0.14;
      curTiltX += (pointerTiltX - curTiltX) * 0.08;
      curTiltY += (pointerTiltY - curTiltY) * 0.08;

      applyChoreography(currentP);
      if (renderer && scene && camera && modelReady) {
        renderer.render(scene, camera);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
