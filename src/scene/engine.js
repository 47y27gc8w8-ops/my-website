import {
  WebGLRenderer, Scene, PerspectiveCamera, Vector3, Color, ACESFilmicToneMapping, SRGBColorSpace,
  Raycaster, Vector2, WebGLRenderTarget, HalfFloatType, Fog, PMREMGenerator, Mesh, BoxGeometry, PlaneGeometry,
  MeshBasicMaterial, BackSide, PCFSoftShadowMap,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildRoom, anchors } from './room.js';

const v = (x, y, z) => new Vector3(x, y, z);

// Camera poses per stop. `shift` moves the framed object on screen (fraction of the
// viewport, x right / y up) so it sits beside the overlay panel, not under it.
const POSES = {
  desktop: [
    { pos: v(0.55, 1.62, 3.0), tgt: v(-0.25, 1.05, -1.8), fov: 52, shift: [0, 0.06] },
    { pos: v(0.42, 1.14, -1.42), tgt: anchors.laptop, fov: 38, shift: [0.2, 0] },
    { pos: v(0.31, 1.45, -1.36), tgt: v(0.25, 0.79, -1.86), fov: 38, shift: [0.19, 0] },
    { pos: v(1.6, 1.42, -0.75), tgt: v(2.25, 1.4, -2.47), fov: 40, shift: [0.2, 0] },
    { pos: v(-0.33, 1.38, -1.62), tgt: v(-0.44, 0.78, -2.0), fov: 40, shift: [-0.2, 0] },
    { pos: v(-0.2, 1.4, 1.0), tgt: v(-1.95, 0.5, -1.35), fov: 46, shift: [0.17, 0] },
    { pos: v(-0.55, 1.05, -0.3), tgt: v(-1.78, 0.55, -1.92), fov: 42, shift: [-0.2, 0] },
    { pos: v(-0.55, 0.8, 0.7), tgt: v(-2.75, 0.6, -0.95), fov: 46, shift: [0.17, 0] },
    { pos: v(0.86, 1.14, -1.6), tgt: v(0.98, 0.79, -1.94), fov: 38, shift: [-0.2, 0] },
  ],
  // portrait framing: further back, wider lens, object in the upper part of the screen
  mobile: [
    { pos: v(0.3, 1.75, 3.6), tgt: v(-0.35, 1.15, -1.9), fov: 72, shift: [0, 0.2] },
    { pos: v(0.3, 1.2, -1.25), tgt: v(0.25, 0.88, -2.15), fov: 62, shift: [0, 0.22] },
    { pos: v(0.27, 1.58, -1.3), tgt: v(0.25, 0.79, -1.86), fov: 62, shift: [0, 0.24] },
    { pos: v(2.1, 1.5, -0.35), tgt: v(2.25, 1.35, -2.47), fov: 62, shift: [0, 0.22] },
    { pos: v(-0.42, 1.45, -1.48), tgt: v(-0.44, 0.78, -2.0), fov: 60, shift: [0, 0.24] },
    { pos: v(-0.7, 1.45, 1.35), tgt: v(-2.0, 0.45, -1.4), fov: 68, shift: [0, 0.22] },
    { pos: v(-0.7, 1.2, 0.15), tgt: v(-1.75, 0.62, -1.9), fov: 66, shift: [0, 0.2] },
    { pos: v(-0.6, 0.9, 0.7), tgt: v(-2.75, 0.62, -0.95), fov: 72, shift: [0, 0.24] },
    { pos: v(0.95, 1.32, -1.45), tgt: v(0.98, 0.79, -1.94), fov: 60, shift: [0, 0.24] },
  ],
};

const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);

export async function createEngine(canvas, { reducedMotion, onFirstFrame, onFrame, onContextLost }) {
  const mobile = matchMedia('(max-width: 767.98px)').matches;
  const off = new URLSearchParams(location.search).get('off')?.split(',') ?? []; // dev: ?off=env,shadow,vignette
  const dprCap = mobile ? 1.5 : 2;

  // canvas textures use the web fonts; wait for them (but never longer than 1.5 s)
  await Promise.race([
    Promise.all([document.fonts.load('700 40px "Space Grotesk"'), document.fonts.load('600 26px Inter')]),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = SRGBColorSpace;

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onContextLost?.(); });

  const scene = new Scene();
  scene.background = new Color('#0b0a14');
  scene.fog = new Fog('#0b0a14', 6, 11);
  const { root, interactive } = buildRoom({ mobile });
  scene.add(root);

  // Reflections: a tiny stand-in of the room (dark box + its neon panels), prefiltered once.
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new Scene();
  envScene.add(new Mesh(new BoxGeometry(6, 2.8, 5), new MeshBasicMaterial({ color: '#0d0b18', side: BackSide })));
  const panel = (w, h, color, k, x, y, z, ry = 0) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k) }));
    m.position.set(x, y, z); m.rotation.y = ry; envScene.add(m);
  };
  panel(1.2, 0.35, '#ff2bd6', 2.5, -0.25, 0.4, -2.45);      // LUCA sign
  panel(1.5, 0.08, '#ff2bd6', 3, -2.05, -0.2, -2.45);      // LED strip
  panel(0.4, 0.25, '#00e5ff', 1.6, 0.25, -0.5, -2.2);      // laptop screen
  panel(0.7, 0.48, '#2a6c88', 0.8, 1.15, 0.35, -2.45);     // mountain print
  panel(2.6, 0.6, '#5a4ab0', 0.35, 0, 1.2, 2.45, Math.PI); // soft fill from the open side
  // phones: no reflections (and no env map cost)
  if (!mobile && !off.includes('env')) scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = mobile ? 0.5 : 0.7;
  pmrem.dispose();

  // Soft shadows (desktop): rendered once, and again only while something moves.
  if (!mobile && !off.includes('shadow')) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    root.traverse((o) => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.isMeshBasicMaterial || m.isShaderMaterial || m.transparent || m.userData.noShadow) return;
      o.castShadow = true;
      o.receiveShadow = true;
    });
  }
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) for (const k of ['map', 'roughnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = Math.min(8, maxAniso);
  });

  const camera = new PerspectiveCamera(50, 1, 0.03, 30);
  const poses = mobile ? POSES.mobile : POSES.desktop;

  /* ---------------- post-processing (desktop only): one cheap half-resolution bloom */
  let composer = null;
  if (!mobile) {
    const rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.55, 0.45, 0.92);
    const setBloomSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => setBloomSize(Math.max(1, w / 2), Math.max(1, h / 2));
    composer.addPass(bloom);

    composer.addPass(new OutputPass());
  }

  /* ---------------- state */
  let progress = 0;
  let width = 1, height = 1;
  let frameQueued = false;
  let firstFrame = true;
  const anims = new Set(); // functions (t) => boolean (true = keep running)

  function resize() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(renderer.getPixelRatio());
    composer?.setSize(width, height);
    camera.aspect = width / height;
    invalidate();
  }

  const tmpPos = new Vector3(), tmpTgt = new Vector3(), lift = new Vector3();
  function applyCamera() {
    let p = Math.max(0, Math.min(poses.length - 1, progress));
    if (reducedMotion()) p = Math.round(p);
    const i = Math.min(Math.floor(p), poses.length - 2);
    const t = smootherstep(Math.min(1, p - i));
    const a = poses[i], b = poses[i + 1];
    tmpPos.lerpVectors(a.pos, b.pos, t);
    tmpTgt.lerpVectors(a.tgt, b.tgt, t);
    // arc up and back between stops so the camera never cuts through furniture
    const dist = a.pos.distanceTo(b.pos);
    lift.set(0, 0.35, 0.45).multiplyScalar(Math.sin(Math.PI * t) * Math.min(1, dist / 1.5));
    tmpPos.add(lift);
    camera.position.copy(tmpPos);
    camera.lookAt(tmpTgt);
    camera.fov = a.fov + (b.fov - a.fov) * t;
    const sx = a.shift[0] + (b.shift[0] - a.shift[0]) * t;
    const sy = a.shift[1] + (b.shift[1] - a.shift[1]) * t;
    camera.setViewOffset(width, height, -sx * width, sy * height, width, height);
    camera.updateProjectionMatrix();
  }

  // Adaptive quality: if frames during continuous motion are slow (median > 26 ms over
  // 12 frames, i.e. well under 40 fps), drop shadows, reflections and bloom and lower the DPR.
  let lastT = 0, samples = [], degraded = false, busyNext = false, prevBusy = false;
  function degrade() {
    degraded = true;
    renderer.shadowMap.enabled = false;
    scene.environment = null;
    composer = null;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
    scene.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    resize();
    console.info('[room] slow frames detected: switched to lighter rendering');
  }
  function track(now) {
    if (degraded || off.includes('adaptive')) return;
    // only gaps between two consecutive busy frames (scrolling or animating) count
    const busy = busyNext;
    busyNext = false;
    if (busy && prevBusy && now - lastT < 1500) samples.push(now - lastT);
    prevBusy = busy;
    lastT = now;
    if (samples.length >= 12) {
      const med = samples.sort((a, b) => a - b)[6];
      samples = [];
      if (med > 26) degrade();
    }
  }

  function render(now) {
    frameQueued = false;
    track(now);
    let running = false;
    for (const a of anims) { if (a(now)) running = true; else anims.delete(a); }
    if (anims.size || running) renderer.shadowMap.needsUpdate = true;
    applyCamera();
    if (composer) composer.render(); else renderer.render(scene, camera);
    onFrame?.();
    if (firstFrame) { firstFrame = false; onFirstFrame?.(); }
    if (running) { busyNext = true; invalidate(); }
  }

  function invalidate() {
    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(render);
  }

  /* ---------------- projection for HTML hotspots */
  const proj = new Vector3();
  function project(name) {
    const p = anchors[name] || (name === 'ball' ? interactive.ball.position : null);
    if (!p) return null;
    proj.copy(name === 'ball' ? interactive.ball.position : p).project(camera);
    if (proj.z > 1) return null;
    return { x: (proj.x * 0.5 + 0.5) * width, y: (-proj.y * 0.5 + 0.5) * height };
  }

  /* ---------------- interactions */
  function pressKey(label) {
    const keys = interactive.keys;
    for (const k of Object.values(keys)) k.userData.top.emissiveIntensity = mobile ? 0.8 : 1.1;
    const key = keys[label];
    if (!key) return invalidate();
    key.userData.top.emissiveIntensity = mobile ? 2 : 3.2;
    if (reducedMotion()) return invalidate();
    const t0 = performance.now();
    anims.add((now) => {
      const t = (now - t0) / 220;
      key.position.y = key.userData.baseY - Math.sin(Math.min(1, t) * Math.PI) * 0.004;
      return t < 1;
    });
    invalidate();
  }

  let shimmerUntil = 0;
  function shimmer() {
    if (reducedMotion()) return;
    const mat = interactive.guitar.stringMat;
    const start = performance.now();
    const already = shimmerUntil > start;
    shimmerUntil = start + 1600;
    if (already) return;
    anims.add((now) => {
      const left = shimmerUntil - now;
      mat.uniforms.uTime.value = (now - start) / 1000;
      mat.uniforms.uAmp.value = Math.max(0, Math.min(1, left / 600));
      return left > 0;
    });
    invalidate();
  }

  let bouncing = false;
  function bounce() {
    if (reducedMotion() || bouncing) return;
    bouncing = true;
    const ball = interactive.ball, sh = interactive.ballShadow;
    const y0 = anchors.ball.y, t0 = performance.now(), dur = 950;
    anims.add((now) => {
      const t = Math.min(1, (now - t0) / dur);
      // one big hop, then a small settle hop
      const h = t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 0.32 : Math.sin(((t - 0.7) / 0.3) * Math.PI) * 0.05;
      ball.position.y = y0 + h;
      const squash = h < 0.01 && t > 0.02 && t < 0.98 ? 0.9 : 1;
      ball.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      ball.rotation.z -= 0.05;
      const k = 1 - h * 1.6;
      sh.scale.set(k, k, 1);
      sh.material.opacity = 0.85 * k;
      if (t >= 1) { ball.position.y = y0; ball.scale.set(1, 1, 1); sh.scale.set(1, 1, 1); sh.material.opacity = 0.85; bouncing = false; }
      return t < 1;
    });
    invalidate();
  }

  function showProject(project) {
    interactive.notebookTex.userData.draw(project);
    invalidate();
  }

  /* ---------------- pointer picking on the 3D objects */
  const ray = new Raycaster();
  const ndc = new Vector2();
  // Invisible pick boxes for objects that are merged into bigger meshes (never rendered).
  const proxy = (id, [x, y, z], [w, h, d]) => {
    const m = new Mesh(new BoxGeometry(w, h, d));
    m.position.set(x, y, z);
    m.updateMatrixWorld();
    m.userData.pickId = id;
    return m;
  };
  const proxies = [
    proxy('sign', [-0.25, 1.78, -2.45], [1.3, 0.5, 0.06]),
    proxy('laptop', [0.25, 0.9, -2.2], [0.36, 0.26, 0.26]),
    proxy('keyboard', [0.25, 0.795, -1.845], [0.48, 0.04, 0.17]),
    proxy('notebook', [-0.44, 0.79, -2.0], [0.38, 0.03, 0.27]),
    proxy('phone', [0.98, 0.79, -1.92], [0.11, 0.03, 0.18]),
    proxy('whiteboard', [2.25, 1.45, -2.46], [1.08, 0.76, 0.06]),
    proxy('amp', [-2.15, 0.22, -2.1], [0.5, 0.44, 0.27]),
    proxy('jersey', [-2.96, 1.05, -0.95], [0.06, 0.66, 0.68]),
  ];
  interactive.guitar.group.userData.pickId = 'guitar';
  interactive.ball.userData.pickId = 'ball';
  const keyMeshes = Object.values(interactive.keys);
  keyMeshes.forEach((k) => (k.userData.pickId = `key:${k.userData.label}`));

  /** Nearest object under the pointer: 'key:JAVA', 'guitar', 'laptop', … or null. */
  function pick(clientX, clientY, { keys = false } = {}) {
    ndc.set((clientX / width) * 2 - 1, -(clientY / height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (keys) {
      const k = ray.intersectObjects(keyMeshes, false)[0];
      if (k) return k.object.userData.pickId;
    }
    const hits = ray.intersectObjects([...proxies, interactive.guitar.group, interactive.ball], true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.pickId) o = o.parent;
      if (o) return o.userData.pickId;
    }
    return null;
  }

  // keep the camera stable on load
  resize();
  addEventListener('resize', resize);

  return {
    mobile,
    setProgress(p) { if (p !== progress) { progress = p; busyNext = true; invalidate(); } },
    invalidate,
    project,
    pressKey,
    shimmer,
    bounce,
    showProject,
    pick,
    info: () => renderer.info.render,
    quality: () => (degraded ? 'light' : 'full'),
    _samples: () => samples.length,
    // dev: average GPU+CPU time per frame (forces a sync after each frame)
    bench(n = 30) {
      const gl = renderer.getContext();
      const px = new Uint8Array(4);
      const t0 = performance.now();
      for (let k = 0; k < n; k++) {
        applyCamera();
        if (composer) composer.render(); else renderer.render(scene, camera);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      }
      renderer.info.reset();
      renderer.info.autoReset = false;
      renderer.render(scene, camera);
      const calls = renderer.info.render.calls, tris = renderer.info.render.triangles;
      renderer.info.autoReset = true;
      invalidate();
      return { msPerFrame: +((performance.now() - t0) / n).toFixed(1), calls, tris };
    },
  };
}
