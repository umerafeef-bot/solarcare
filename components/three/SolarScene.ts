import * as THREE from 'three';

export type SceneVariant = 'hero' | 'panel';

export type SceneHandle = {
  setClean: (clean: boolean) => void;
  setProgress: (value: number) => void;
  dispose: () => void;
};

type Options = {
  variant: SceneVariant;
};

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function buildPanelRow(): THREE.Group {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x1b3b57,
    metalness: 0.35,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const frame = new THREE.MeshStandardMaterial({ color: 0xd7e3dc, metalness: 0.5, roughness: 0.5 });
  const cols = 3;
  const rows = 1;
  const w = 2.4;
  const d = 1.5;
  for (let r = 0; r < rows; r++) {
    for (let c2 = 0; c2 < cols; c2++) {
      const panel = new THREE.Group();
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), glass);
      pane.position.y = 0.04;
      panel.add(pane);
      const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.05, d + 0.08), frame);
      border.position.y = 0;
      panel.add(border);
      panel.position.set(c2 * (w + 0.12), r * 0.3, 0);
      group.add(panel);
    }
  }
  return group;
}

function buildSkyline(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x0f4c2e, roughness: 0.9 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0x7fd1a0, roughness: 1 });
  let x = -13;
  const heights = [2.4, 3.6, 1.7, 4.4, 2.9, 1.4, 3.2, 2.1, 4.9, 1.9, 3.4, 2.7];
  for (const h of heights) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5 + Math.random() * 0.7, h, 1.6), mat);
    box.position.set(x, h / 2 - 1.4, -6 + Math.random() * 1.6);
    group.add(box);
    if (Math.random() > 0.55) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), lightMat);
      cap.position.set(x, h - 1.4 + 0.08, -6);
      group.add(cap);
    }
    x += 1.9 + Math.random() * 0.5;
  }
  return group;
}

export function createSolarScene(host: HTMLElement, options: Options): SceneHandle {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf3f6f4, 9, 26);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 3.2, 7.4);
  camera.lookAt(0, 1.1, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearAlpha(0);
  host.appendChild(renderer.domElement);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';

  const ambient = new THREE.HemisphereLight(0xffffff, 0x0f4c2e, 1.1);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff3d6, 2.2);
  sun.position.set(5, 8, 6);
  scene.add(sun);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.25, 9),
    new THREE.MeshStandardMaterial({ color: 0xe8eeea, roughness: 0.95 }),
  );
  roof.position.set(0, -0.15, 0);
  scene.add(roof);

  const rig = new THREE.Group();
  const panels = buildPanelRow();
  panels.position.set(-0.6, 0.42, 0.4);
  panels.rotation.x = -0.32;
  panels.scale.setScalar(1.35);
  rig.add(panels);
  rig.add(buildSkyline());
  scene.add(rig);

  // Dust motes drift down onto the glass; the clean moment fades them and sheens the panels.
  const moteCount = options.variant === 'hero' ? 220 : 120;
  const positions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 1] = Math.random() * 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
  }
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const motes = new THREE.Points(
    moteGeometry,
    new THREE.PointsMaterial({ color: 0xc9a876, size: 0.055, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  scene.add(motes);

  let cleanTarget = 0;
  let cleanAmount = 0;
  let progress = 0;
  let frame = 0;
  let disposed = false;
  const still = reduceMotion();
  const clock = new THREE.Clock();

  const resize = () => {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  const render = () => {
    if (disposed) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    const ease = 1 - Math.pow(0.001, delta);
    cleanAmount += (cleanTarget - cleanAmount) * ease;

    if (!still) {
      const t = clock.elapsedTime;
      // Slow camera drift so the scene feels alive without motion sickness.
      camera.position.x = Math.sin(t * 0.16) * 1.05;
      camera.position.y = 3.15 + Math.sin(t * 0.21) * 0.14;
      camera.lookAt(Math.sin(t * 0.12) * 0.25, 1.05, 0);
      const pos = moteGeometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let y = pos.getY(i) - delta * (0.35 + (i % 7) * 0.03);
        if (y < -0.1) y = 6;
        pos.setY(i, y);
        pos.setX(i, pos.getX(i) + Math.sin(t + i) * 0.0008);
      }
      pos.needsUpdate = true;
    }

    (motes.material as THREE.PointsMaterial).opacity = 0.85 * (1 - cleanAmount * 0.92);
    rig.position.y = progress * 0.35;
    renderer.render(scene, camera);
    frame = window.requestAnimationFrame(render);
  };
  frame = window.requestAnimationFrame(render);

  const onVisibility = () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frame);
    } else if (!disposed) {
      frame = window.requestAnimationFrame(render);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    setClean(clean: boolean) {
      cleanTarget = clean ? 1 : 0;
    },
    setProgress(value: number) {
      progress = Math.max(0, Math.min(1, value));
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
