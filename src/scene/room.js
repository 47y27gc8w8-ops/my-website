// The room, modelled from low-poly primitives. Static meshes are merged per material
// to keep draw calls low; interactive objects stay separate.
import {
  Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, PlaneGeometry, TorusGeometry,
  ExtrudeGeometry, ShapeGeometry, Float32BufferAttribute, TubeGeometry, CatmullRomCurve3, Shape, Vector3, Color, Matrix4, Euler, Quaternion,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShaderMaterial, DoubleSide, AdditiveBlending,
  HemisphereLight, DirectionalLight, PointLight, SpotLight, RectAreaLight, Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
import { keycaps } from '../content.js';

const PINK = new Color('#ff2bd6');
const CYAN = new Color('#00e5ff');
const hdr = (c, k) => c.clone().multiplyScalar(k);

export const DESK_TOP = 0.778;

// Anchor points (world space) used for hotspots and camera targets.
export const anchors = {
  sign: new Vector3(0.36, 1.6, -2.44),
  laptop: new Vector3(0.25, 0.93, -2.19),
  keyboard: new Vector3(0.25, 0.8, -1.85),
  notebook: new Vector3(-0.44, 0.8, -2.0),
  guitar: new Vector3(-1.5, 0.62, -1.82),
  strings: new Vector3(-1.48, 0.5, -1.74),
  amp: new Vector3(-2.15, 0.36, -1.96),
  ball: new Vector3(-2.45, 0.095, -0.95),
  jersey: new Vector3(-2.95, 0.86, -0.95),
  phone: new Vector3(0.98, 0.79, -1.92),
  mountain: new Vector3(1.15, 1.72, -2.47),
  whiteboard: new Vector3(2.25, 1.45, -2.46),
};

/** Collects transformed geometries per material and merges them into one mesh each. */
class Batch {
  constructor() { this.parts = new Map(); }
  add(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
    const m = new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(...scale));
    const g = geo.clone().applyMatrix4(m);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return g;
  }
  box(w, h, d, mat, pos, rot) { return this.add(new BoxGeometry(w, h, d), mat, pos, rot); }
  cyl(rt, rb, h, mat, pos, rot, seg = 16) { return this.add(new CylinderGeometry(rt, rb, h, seg), mat, pos, rot); }
  rbox(w, h, d, r, mat, pos, rot, seg = 2) { return this.add(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)), mat, pos, rot); }
  build(parent) {
    for (const [mat, geos] of this.parts) {
      const normalized = geos.map((g) => (g.index ? g.toNonIndexed() : g));
      for (const g of normalized) { if (!g.attributes.uv) g.setAttribute('uv', g.attributes.position.clone()); }
      const merged = mergeGeometries(normalized.map((g) => { const k = g.clone(); for (const n of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(n)) k.deleteAttribute(n); return k; }));
      const mesh = new Mesh(merged, mat);
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
  }
}

export function buildRoom({ mobile }) {
  const off = new URLSearchParams(location.search).get('off')?.split(',') ?? [];
  const root = new Group();
  const interactive = {};
  const batch = new Batch();

  /* ---------------- materials */
  const M = {
    wall: new MeshStandardMaterial({ color: '#1b1934', roughness: 0.9 }),
    floor: new MeshStandardMaterial({ color: '#ffffff', map: T.floorTexture(), roughnessMap: mobile ? null : T.floorRoughnessTexture(), roughness: mobile ? 0.8 : 0.85, metalness: 0.05, envMapIntensity: 0.6 }),
    surface: new MeshStandardMaterial({ color: '#14121f', roughness: 0.3, metalness: 0.1 }),
    edge: new MeshStandardMaterial({ color: '#1e1b2e', roughness: 0.55 }),
    metal: new MeshStandardMaterial({ color: '#2b2940', roughness: 0.35, metalness: 0.7 }),
    dark: new MeshStandardMaterial({ color: '#0d0c16', roughness: 0.6 }),
    alu: new MeshStandardMaterial({ color: '#4a4862', roughness: 0.26, metalness: 0.9 }),
    plant: new MeshStandardMaterial({ color: '#1f4a3a', roughness: 0.8, side: DoubleSide }),
    pot: new MeshStandardMaterial({ color: '#d2cfe0', roughness: 0.7 }),
    rug: new MeshStandardMaterial({ color: '#100e1b', roughness: 1 }),
    book: new MeshStandardMaterial({ color: '#2a1f3d', roughness: 0.7 }),
    bookPink: new MeshStandardMaterial({ color: '#5a1f4f', roughness: 0.7 }),
    guitarBody: mobile || off.includes('physical')
      ? new MeshStandardMaterial({ map: T.sunburstTexture(), roughness: 0.3, metalness: 0.1 })
      : new MeshPhysicalMaterial({ map: T.sunburstTexture(), roughness: 0.35, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }),
    felt: new MeshStandardMaterial({ color: '#191626', roughness: 1 }),
    ceramic: new MeshStandardMaterial({ color: '#e7e4f2', roughness: 0.35 }),
    cushion: new MeshStandardMaterial({ color: '#1a1828', roughness: 0.85 }),
    bookCyan: new MeshStandardMaterial({ color: '#16404a', roughness: 0.7 }),
    bookGrey: new MeshStandardMaterial({ color: '#3a3850', roughness: 0.7 }),
    guard: new MeshStandardMaterial({ color: '#0d0c16', roughness: 0.4 }),
    neck: new MeshStandardMaterial({ color: '#3b2a24', roughness: 0.6 }),
    board: new MeshStandardMaterial({ color: '#1a1210', roughness: 0.7 }),
    chrome: new MeshStandardMaterial({ color: '#b9b7c9', roughness: 0.25, metalness: 0.9 }),
    neonPink: new MeshBasicMaterial({ color: hdr(PINK, mobile ? 1.2 : 3), toneMapped: false }),
    neonCyan: new MeshBasicMaterial({ color: hdr(CYAN, mobile ? 1.2 : 3), toneMapped: false }),
    signPlate: new MeshStandardMaterial({ color: '#0e0c18', roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.9 }),
  };

  /* ---------------- shell: floor, walls, ceiling */
  const W = 6, D = 5, H = 2.8;
  const floor = new Mesh(new PlaneGeometry(W, D), M.floor);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);
  batch.box(W, 0.02, D, M.dark, [0, H, 0]);
  batch.box(W, H, 0.05, M.wall, [0, H / 2, -D / 2 - 0.025]); // back
  batch.box(0.05, H, D, M.wall, [-W / 2 - 0.025, H / 2, 0]); // left
  batch.box(0.05, H, D, M.wall, [W / 2 + 0.025, H / 2, 0]); // right
  batch.box(W, 0.08, 0.02, M.edge, [0, 0.04, -D / 2 + 0.01]); // skirting
  batch.box(0.02, 0.08, D, M.edge, [-W / 2 + 0.01, 0.04, 0]);
  batch.box(2.3, 0.004, 1.7, M.rug, [0.3, 0.002, -1.55]);

  /* ---------------- desk */
  const dx = 0.2, dz = -2.075, dw = 2.8, dd = 0.75;
  batch.rbox(dw, 0.04, dd, 0.012, M.edge, [dx, DESK_TOP - 0.022, dz]);
  batch.box(dw - 0.01, 0.004, dd - 0.01, M.surface, [dx, DESK_TOP, dz]);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    batch.box(0.045, DESK_TOP - 0.04, 0.045, M.metal, [dx + sx * (dw / 2 - 0.06), (DESK_TOP - 0.04) / 2, dz + sz * (dd / 2 - 0.06)]);
  }
  batch.box(dw - 0.12, 0.05, 0.03, M.metal, [dx, DESK_TOP - 0.07, dz - dd / 2 + 0.06]);

  /* ---------------- laptop */
  const lx = 0.25, lz = -2.13;
  batch.rbox(0.34, 0.014, 0.235, 0.006, M.alu, [lx, DESK_TOP + 0.007, lz]);
  batch.box(0.29, 0.001, 0.1, M.dark, [lx, DESK_TOP + 0.0145, lz - 0.04]);
  batch.box(0.1, 0.001, 0.065, M.edge, [lx, DESK_TOP + 0.0145, lz + 0.065]);
  const lid = new Group();
  lid.position.set(lx, DESK_TOP + 0.014, lz - 0.1175);
  lid.rotation.x = -0.28;
  const lidBox = new Mesh(new RoundedBoxGeometry(0.34, 0.225, 0.007, 2, 0.0034), M.alu);
  lidBox.position.set(0, 0.1125, -0.0035);
  const screenTex = T.screenTexture();
  const screen = new Mesh(new PlaneGeometry(0.318, 0.198), new MeshBasicMaterial({ map: screenTex, color: new Color(1.15, 1.15, 1.15), toneMapped: false }));
  screen.position.set(0, 0.114, 0.0004);
  const bezel = new Mesh(new PlaneGeometry(0.332, 0.217), M.dark);
  bezel.position.set(0, 0.1125, 0.0002);
  lid.add(lidBox, bezel, screen);
  root.add(lid);

  /* ---------------- mechanical keyboard with skill keys */
  const kx = 0.25, kz = -1.845, ky = DESK_TOP + 0.016;
  batch.rbox(0.47, 0.024, 0.158, 0.008, M.edge, [kx, DESK_TOP + 0.012, kz]);
  batch.rbox(0.86, 0.003, 0.34, 0.0015, M.felt, [kx + 0.04, DESK_TOP + 0.0015, kz + 0.005]); // desk mat
  const u = 0.0295, cap = 0.0255;
  const layout = [
    [[1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1]],
    [[1.5, 'JAVA'], [1.5, 'C#'], [1.5, 'JS'], [1.5, 'PS'], [1], [1], [1], [1], [1], [1], [1], [1], [1]],
    [[1], [1], [1.5, 'SQL'], [1.5, 'WEB'], [1.5, 'AI'], [2, 'LINUX'], [1], [1], [1], [1], [1], [1], [0.5, null, true]],
    [[1.25], [1.25], [1.25], [7.5, 'SPACE'], [1.25], [1.25], [1.25]],
  ];
  const generic = [];
  interactive.keys = {};
  const keyGroup = new Group();
  const sideMat = new MeshStandardMaterial({ color: '#13232c', roughness: 0.5, emissive: CYAN, emissiveIntensity: mobile ? 0.25 : 0.35 });
  layout.forEach((row, r) => {
    let x = kx - (15 * u) / 2;
    const z = kz - 0.06 + r * u * 1.05;
    for (const [w, label, gap] of row) {
      const cx = x + (w * u) / 2;
      x += w * u;
      if (gap) continue;
      if (!label) { generic.push([cx, z, w]); continue; }
      const wide = label === 'SPACE';
      const topTex = T.keyLabelTexture(label, wide);
      const top = new MeshStandardMaterial({ color: '#0e1a24', map: topTex, emissive: CYAN, emissiveMap: topTex, emissiveIntensity: mobile ? 0.8 : 1.1, roughness: 0.5 });
      const key = new Mesh(new BoxGeometry(w * u - (u - cap), 0.012, cap), [sideMat, sideMat, top, sideMat, sideMat, sideMat]);
      key.position.set(cx, ky + 0.006, z);
      key.userData = { label, baseY: key.position.y, top, press: 0 };
      keyGroup.add(key);
      interactive.keys[label] = key;
    }
  });
  root.add(keyGroup);
  const keyMat = new MeshStandardMaterial({ color: '#1b1928', roughness: 0.45 });
  for (const [cx, z, w] of generic) batch.rbox(w * u - (u - cap), 0.011, cap, 0.0025, keyMat, [cx, ky + 0.0055, z], [0, 0, 0], 1);
  interactive.keyGroup = keyGroup;

  /* ---------------- notebook (open) + pen */
  const nb = new Group();
  nb.position.set(-0.44, DESK_TOP, -2.0);
  nb.rotation.y = 0.12;
  const nbTex = T.notebookTexture();
  const cover = new Mesh(new BoxGeometry(0.36, 0.006, 0.25), M.bookPink);
  cover.position.y = 0.003;
  const pages = new Mesh(new BoxGeometry(0.345, 0.008, 0.235), [M.pot, M.pot, new MeshStandardMaterial({ map: nbTex, roughness: 0.9, emissive: '#ffffff', emissiveMap: nbTex, emissiveIntensity: 0.32 }), M.pot, M.pot, M.pot]);
  pages.position.y = 0.01;
  nb.add(cover, pages);
  const pen = new Mesh(new CylinderGeometry(0.004, 0.004, 0.15, 8), M.dark);
  pen.rotation.set(0, 0.5, Math.PI / 2);
  pen.position.set(0.1, 0.019, 0.07);
  nb.add(pen);
  root.add(nb);
  interactive.notebookTex = nbTex;

  /* ---------------- phone */
  const phone = new Group();
  phone.position.set(0.98, DESK_TOP, -1.92);
  phone.rotation.y = -0.3;
  const pbody = new Mesh(new RoundedBoxGeometry(0.076, 0.009, 0.158, 2, 0.0044), M.alu);
  pbody.position.y = 0.0045;
  const pscreen = new Mesh(new PlaneGeometry(0.068, 0.146), new MeshBasicMaterial({ map: T.phoneTexture(), toneMapped: false }));
  pscreen.rotation.x = -Math.PI / 2;
  pscreen.position.y = 0.0092;
  phone.add(pbody, pscreen);
  root.add(phone);

  /* ---------------- desk props: pen cup, books, plant, lamp */
  batch.cyl(0.035, 0.032, 0.1, M.edge, [0.74, DESK_TOP + 0.05, -2.28]);
  for (let i = 0; i < 4; i++) batch.cyl(0.003, 0.003, 0.15, i === 1 ? M.bookPink : M.dark, [0.735 + (i % 2) * 0.012, DESK_TOP + 0.11, -2.28 + (i - 1.5) * 0.008], [0.12 * (i - 1.5), 0, 0.1 * (i % 2 ? 1 : -1)], 6);
  batch.rbox(0.24, 0.035, 0.17, 0.004, M.book, [1.12, DESK_TOP + 0.0175, -2.22], [0, 0.15, 0]);
  batch.rbox(0.22, 0.03, 0.16, 0.004, M.bookPink, [1.12, DESK_TOP + 0.05, -2.22], [0, 0.05, 0]);
  addPlant(batch, M, [-1.0, DESK_TOP, -2.3], 0.75);
  addPlant(batch, M, [2.72, 0, -1.75], 1.9);

  // lamp: base, two arm segments, shade; the bulb mixes cyan and pink
  const lampX = 1.42, lampZ = -2.3;
  batch.cyl(0.075, 0.08, 0.02, M.dark, [lampX, DESK_TOP + 0.01, lampZ]);
  batch.cyl(0.008, 0.008, 0.42, M.dark, [lampX, DESK_TOP + 0.22, lampZ + 0.02], [0.35, 0, 0]);
  batch.cyl(0.008, 0.008, 0.34, M.dark, [lampX - 0.08, DESK_TOP + 0.45, lampZ + 0.16], [0, 0, 1.0]);
  const shade = new ConeGeometry(0.07, 0.11, 20, 1, true);
  const shadeMat = new MeshStandardMaterial({ color: '#0d0c16', roughness: 0.6, side: DoubleSide });
  shadeMat.userData.noShadow = true;
  batch.add(shade, shadeMat, [lampX - 0.2, DESK_TOP + 0.5, lampZ + 0.22], [0, 0, 0.5]);
  const bulb = new Mesh(new SphereGeometry(0.03, 12, 8), new MeshBasicMaterial({ color: new Color('#b98cff').multiplyScalar(mobile ? 1.2 : 2.6), toneMapped: false }));
  bulb.position.set(lampX - 0.19, DESK_TOP + 0.46, lampZ + 0.22);
  root.add(bulb);

  /* ---------------- chair */
  const chair = new Group();
  const cb = new Batch();
  cb.rbox(0.48, 0.07, 0.46, 0.03, M.cushion, [0, 0.48, 0], [0, 0, 0], 3);
  cb.rbox(0.46, 0.55, 0.06, 0.03, M.cushion, [0, 0.82, 0.24], [-0.12, 0, 0], 3);
  cb.cyl(0.025, 0.025, 0.4, M.metal, [0, 0.26, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    cb.box(0.3, 0.025, 0.04, M.metal, [Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15], [0, -a, 0]);
  }
  cb.build(chair);
  chair.position.set(0.95, 0, -1.05);
  chair.rotation.y = -0.6;
  root.add(chair);

  /* ---------------- h0melab server: an old laptop standing under the desk */
  batch.rbox(0.34, 0.24, 0.025, 0.006, M.alu, [1.05, 0.135, -2.25], [0, 0.1, 0]);
  batch.box(0.12, 0.015, 0.08, M.dark, [1.05, 0.0075, -2.25]);
  const led = new Mesh(new SphereGeometry(0.006, 8, 6), M.neonCyan);
  led.position.set(0.9, 0.04, -2.22);
  root.add(led);

  /* ---------------- LUCA neon sign */
  const sign = buildSign(M.neonPink);
  sign.position.set(-0.25, 1.78, -2.455);
  root.add(sign);
  batch.box(1.32, 0.5, 0.012, M.signPlate, [-0.25, 1.78, -2.488]);

  /* ---------------- mountain print, faint cyan glow */
  batch.box(0.74, 0.52, 0.025, M.dark, [anchors.mountain.x, anchors.mountain.y, -2.485]);
  const print = new Mesh(new PlaneGeometry(0.7, 0.48), new MeshBasicMaterial({ map: T.mountainTexture(), color: new Color(0.55, 0.62, 0.7) }));
  print.position.set(anchors.mountain.x, anchors.mountain.y, -2.471);
  root.add(print);
  const rim = new Mesh(new PlaneGeometry(0.8, 0.58), new MeshBasicMaterial({ color: hdr(CYAN, 0.6), transparent: true, opacity: 0.18, toneMapped: false }));
  rim.position.set(anchors.mountain.x, anchors.mountain.y, -2.4895);
  root.add(rim);

  /* ---------------- guitar + amp + LED strip */
  const guitar = buildGuitar(M, mobile);
  guitar.group.position.set(-1.5, 0, -1.8);
  guitar.group.rotation.set(-0.2, 0.42, 0.06);
  root.add(guitar.group);
  interactive.guitar = guitar;

  const ampX = -2.15, ampZ = -2.1;
  batch.rbox(0.5, 0.42, 0.26, 0.018, M.dark, [ampX, 0.21, ampZ], [0, 0, 0], 3);
  batch.box(0.5, 0.06, 0.262, M.edge, [ampX, 0.39, ampZ]);
  batch.box(0.14, 0.02, 0.02, M.metal, [ampX, 0.43, ampZ]);
  const grille = new Mesh(new PlaneGeometry(0.46, 0.31), new MeshStandardMaterial({ map: T.grilleTexture(), roughness: 1 }));
  grille.position.set(ampX, 0.18, ampZ + 0.131);
  root.add(grille);
  for (let i = 0; i < 5; i++) batch.cyl(0.011, 0.011, 0.012, M.chrome, [ampX - 0.12 + i * 0.045, 0.39, ampZ + 0.135], [Math.PI / 2, 0, 0], 10);
  const ampLed = new Mesh(new SphereGeometry(0.009, 10, 8), M.neonPink);
  ampLed.position.set(ampX + 0.19, 0.39, ampZ + 0.135);
  root.add(ampLed);
  batch.box(0.006, 0.4, 0.006, M.dark, [ampX + 0.2, 0.2, ampZ + 0.14]); // cable hint

  const strip = new Mesh(new BoxGeometry(1.55, 0.014, 0.01), M.neonPink);
  strip.position.set(-2.05, 1.18, -2.49);
  root.add(strip);

  /* ---------------- handball + jersey */
  const ball = new Mesh(new SphereGeometry(0.095, 28, 20), new MeshStandardMaterial({ map: T.ballTexture(), roughness: 0.55 }));
  ball.position.copy(anchors.ball);
  ball.rotation.set(0.4, 0.8, 0.2);
  root.add(ball);
  interactive.ball = ball;

  const jersey = buildJersey();
  jersey.position.set(-2.965, 1.05, -0.95);
  jersey.rotation.y = Math.PI / 2;
  root.add(jersey);
  batch.add(new TorusGeometry(0.03, 0.004, 6, 16, Math.PI), M.metal, [-2.97, 1.41, -0.95], [0, Math.PI / 2, 0]);
  batch.box(0.01, 0.01, 0.42, M.metal, [-2.97, 1.38, -0.95]);

  /* ---------------- extra detail: mug, headphones, wall shelf */
  batch.cyl(0.038, 0.034, 0.095, M.ceramic, [-0.1, DESK_TOP + 0.0475, -2.27], [0, 0, 0], 24);
  batch.add(new TorusGeometry(0.026, 0.006, 8, 16, Math.PI), M.ceramic, [-0.138, DESK_TOP + 0.05, -2.27], [0, 0, Math.PI / 2]);
  batch.cyl(0.034, 0.034, 0.002, M.dark, [-0.1, DESK_TOP + 0.085, -2.27], [0, 0, 0], 24); // coffee
  // headphones lying flat: band + two ear cups
  batch.add(new TorusGeometry(0.085, 0.009, 8, 28, Math.PI), M.dark, [0.64, DESK_TOP + 0.012, -2.05], [-Math.PI / 2, 0, 0.4]);
  for (const sx of [-1, 1]) {
    const a = 0.4, ex = 0.64 + Math.cos(a) * 0.085 * sx, ez = -2.05 - Math.sin(a) * 0.085 * sx;
    batch.cyl(0.042, 0.042, 0.028, M.cushion, [ex, DESK_TOP + 0.014, ez], [0, 0, 0], 20);
    batch.cyl(0.03, 0.03, 0.004, M.metal, [ex, DESK_TOP + 0.03, ez], [0, 0, 0], 16);
  }
  // wall shelf above the amp with books, a small speaker and a plant
  batch.rbox(0.9, 0.025, 0.2, 0.004, M.edge, [-2.05, 1.58, -2.39]);
  const shelfBooks = [[0.03, 0.22, M.bookCyan], [0.025, 0.2, M.bookPink], [0.035, 0.24, M.book], [0.028, 0.19, M.bookGrey], [0.03, 0.21, M.bookPink]];
  let bx = -2.42;
  for (const [w, h, m] of shelfBooks) { batch.rbox(w, h, 0.15, 0.003, m, [bx, 1.5925 + h / 2, -2.4]); bx += w + 0.004; }
  batch.rbox(0.03, 0.2, 0.15, 0.003, M.bookGrey, [bx + 0.03, 1.5925 + 0.098, -2.4], [0, 0, -0.35]);
  batch.rbox(0.11, 0.16, 0.11, 0.01, M.dark, [-1.8, 1.6725, -2.39]);
  batch.cyl(0.035, 0.035, 0.004, M.metal, [-1.8, 1.69, -2.334], [Math.PI / 2, 0, 0], 20);
  addPlant(batch, M, [-1.67, 1.5925, -2.38], 0.4);

  /* ---------------- light effects: neon halo on the wall, lamp cone, under-desk LED */
  const glow = T.glowTexture();
  const halo = (w, h, color, k, pos, rot = [0, 0, 0]) => {
    if (off.includes('halo')) return null;
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: glow, color: hdr(color, k), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(...pos);
    m.rotation.set(...rot);
    root.add(m);
    return m;
  };
  halo(1.9, 0.95, PINK, mobile ? 0.25 : 0.35, [-0.25, 1.78, -2.478]);
  halo(1.9, 0.35, PINK, mobile ? 0.25 : 0.35, [-2.05, 1.18, -2.478]);
  halo(0.5, 0.5, CYAN, 0.18, [0.9, 0.006, -2.2], [-Math.PI / 2, 0, 0]);
  halo(2.9, 0.9, CYAN, 0.16, [dx, 0.005, dz + dd / 2 - 0.1], [-Math.PI / 2, 0, 0]);
  const cone = new Mesh(new CylinderGeometry(0.035, 0.32, 0.62, 24, 1, true),
    new MeshBasicMaterial({ map: T.coneTexture(), color: new Color('#9a8cff').multiplyScalar(0.22), transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false }));
  cone.position.set(lampX - 0.24, DESK_TOP + 0.18, lampZ + 0.27);
  cone.rotation.z = 0.32;

  const deskLed = new Mesh(new BoxGeometry(dw - 0.2, 0.006, 0.006), M.neonCyan);
  deskLed.position.set(dx, DESK_TOP - 0.045, dz + dd / 2 - 0.03);
  root.add(deskLed);

  /* ---------------- maths whiteboard: dark glass, neon marker, cyan edge light */
  const wb = T.whiteboardTextures();
  const board = new Mesh(new PlaneGeometry(1.0, 0.7),
    new MeshStandardMaterial({ map: wb.map, emissive: '#ffffff', emissiveMap: wb.emissiveMap, emissiveIntensity: mobile ? 0.9 : 1.15, roughness: 0.15, metalness: 0.1 }));
  board.position.set(2.25, 1.45, -2.455);
  root.add(board);
  batch.rbox(1.06, 0.76, 0.03, 0.01, M.alu, [2.25, 1.45, -2.48]);
  const boardEdge = new Mesh(new BoxGeometry(1.04, 0.006, 0.006), M.neonCyan);
  boardEdge.position.set(2.25, 1.08, -2.455);
  root.add(boardEdge);
  batch.rbox(0.6, 0.02, 0.06, 0.006, M.alu, [2.25, 1.06, -2.44]); // marker tray
  batch.cyl(0.009, 0.009, 0.12, M.neonCyan, [2.08, 1.08, -2.435], [0, 0, Math.PI / 2], 10);
  batch.cyl(0.009, 0.009, 0.12, M.neonPink, [2.24, 1.08, -2.435], [0, 0, Math.PI / 2], 10);
  batch.cyl(0.009, 0.009, 0.12, M.ceramic, [2.4, 1.08, -2.43], [0, 0.2, Math.PI / 2], 10);
  halo(1.4, 1.0, CYAN, mobile ? 0.12 : 0.16, [2.25, 1.45, -2.478]);

  /* ---------------- contact shadows (no shadow maps) */
  const blob = T.blobTexture();
  const shadow = (x, z, sx, sz, y = 0.004, o = 0.85) => {
    const m = new Mesh(new PlaneGeometry(sx, sz), new MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: o }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    root.add(m);
    return m;
  };
  interactive.ballShadow = shadow(anchors.ball.x, anchors.ball.z, 0.32, 0.32);
  shadow(-2.15, -2.1, 0.8, 0.5);
  shadow(-1.48, -1.78, 0.5, 0.4);
  shadow(dx, dz, 3.1, 1.1, 0.003, 0.7);
  shadow(0.95, -1.05, 0.8, 0.8);
  shadow(lx, lz, 0.45, 0.32, DESK_TOP + 0.003, 0.6);
  shadow(kx, kz, 0.55, 0.22, DESK_TOP + 0.003, 0.5);

  batch.build(root);

  /* ---------------- lights */
  const lights = new Group();
  lights.add(new HemisphereLight('#4a4590', '#120f22', mobile ? 3.2 : 2.4));
  const fill = new DirectionalLight('#8a86d0', mobile ? 1.2 : 0.9);
  fill.position.set(1.5, 2.5, 3);
  lights.add(fill);

  const lamp = new SpotLight('#8fb8ff', 0.8, 2.0, 0.7, 0.9, 2);
  lamp.position.copy(bulb.position);
  lamp.target.position.set(0.85, DESK_TOP, -2.0);
  lights.add(lamp, lamp.target);

  if (!mobile) {
    RectAreaLightUniformsLib.init();
    const signLight = new RectAreaLight(PINK, 7, 1.2, 0.35);
    signLight.position.set(-0.25, 1.78, -2.43);
    signLight.lookAt(-0.25, 0.6, 0);
    const stripLight = new RectAreaLight(PINK, 10, 1.5, 0.05);
    stripLight.position.set(-2.05, 1.18, -2.47);
    stripLight.lookAt(-2.05, 0.5, 0);
    const screenLight = new RectAreaLight(CYAN, 5, 0.3, 0.19);
    screenLight.position.set(lx, DESK_TOP + 0.125, lz - 0.09);
    screenLight.lookAt(lx, DESK_TOP - 0.1, 0);
    const mountainLight = new RectAreaLight(CYAN, 1.2, 0.7, 0.48);
    mountainLight.position.set(anchors.mountain.x, anchors.mountain.y, -2.46);
    mountainLight.lookAt(anchors.mountain.x, 0.8, 0);
    lights.add(signLight, stripLight, screenLight, mountainLight);
  } else {
    const p = (c, i, d, x, y, z) => { const l = new PointLight(c, i, d, 2); l.position.set(x, y, z); lights.add(l); };
    p(PINK, 2.2, 3, -0.25, 1.68, -2.2);
    p(PINK, 1.6, 2.2, -2.05, 1.1, -2.3);
    p(CYAN, 0.8, 1.4, lx, DESK_TOP + 0.15, lz + 0.1);
  }
  const ampLight = new PointLight(PINK, 0.35, 0.9, 2);
  ampLight.position.set(ampX + 0.19, 0.42, ampZ + 0.25);
  lights.add(ampLight);
  if (!mobile) {
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.0004;
    lamp.shadow.camera.near = 0.05;
    lamp.shadow.camera.far = 2.2;
  }
  const guitarLight = new PointLight('#d77bff', 0.9, 1.8, 2);
  guitarLight.position.set(-1.05, 0.85, -1.2);
  lights.add(guitarLight);
  const ballLight = new PointLight('#c9a0ff', 0.6, 1.8, 2);
  ballLight.position.set(-2.0, 0.8, -0.5);
  lights.add(ballLight);
  root.add(lights);

  return { root, interactive };
}

/* ---------------------------------------------------------------- builders */

function addPlant(batch, M, [x, y, z], h) {
  const s = h / 0.75;
  batch.cyl(0.06 * s, 0.05 * s, 0.11 * s, M.pot, [x, y + 0.055 * s, z]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const len = (0.18 + (i % 3) * 0.06) * s;
    const leaf = new ConeGeometry(0.018 * s, len, 4);
    batch.add(leaf, M.plant, [x + Math.cos(a) * 0.04 * s, y + 0.11 * s + len / 2, z + Math.sin(a) * 0.04 * s], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
  }
}

function buildSign(mat) {
  // Each letter is a polyline of [x, y] points (meters), drawn as one neon tube.
  const h = 0.3, w = 0.2, gap = 0.08;
  const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const L = [[0, h], [0, 0], [w * 0.85, 0]];
  const U = [[0, h], [0, w / 2], ...arc(w / 2, w / 2, w / 2, Math.PI, 2 * Math.PI, 10).slice(1), [w, h]];
  const Cc = arc(w / 2 + 0.02, h / 2, h / 2, Math.PI * 0.28, Math.PI * 1.72, 16);
  const A1 = [[0, 0], [w / 2, h], [w, 0]];
  const A2 = [[w * 0.22, h * 0.36], [w * 0.78, h * 0.36]];
  const letters = [L, U, Cc, [A1, A2]];
  const g = new Group();
  const geos = [];
  let x = 0;
  letters.forEach((letter) => {
    const strokes = Array.isArray(letter[0][0]) ? letter : [letter];
    for (const s of strokes) {
      const pts = s.map(([px, py]) => new Vector3(px + x, py, 0));
      const curve = new CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
      geos.push(new TubeGeometry(curve, pts.length * 6, 0.011, 6, false));
    }
    x += w + gap;
  });
  const merged = mergeGeometries(geos);
  merged.translate(-(x - gap) / 2, -h / 2, 0);
  g.add(new Mesh(merged, mat));
  return g;
}

function buildGuitar(M, mobile) {
  const group = new Group();
  // offset double-cutaway body, local XY plane, bottom at y = 0
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.12, 0, 0.17, 0.06, 0.165, 0.13);
  s.bezierCurveTo(0.16, 0.19, 0.11, 0.2, 0.12, 0.26);
  s.bezierCurveTo(0.13, 0.32, 0.17, 0.36, 0.15, 0.43);
  s.bezierCurveTo(0.12, 0.45, 0.09, 0.4, 0.05, 0.36);
  s.lineTo(-0.05, 0.36);
  s.bezierCurveTo(-0.09, 0.39, -0.11, 0.41, -0.13, 0.39);
  s.bezierCurveTo(-0.15, 0.34, -0.12, 0.3, -0.12, 0.25);
  s.bezierCurveTo(-0.12, 0.2, -0.17, 0.18, -0.165, 0.12);
  s.bezierCurveTo(-0.16, 0.05, -0.11, 0, 0, 0);
  M.guitarBody.map.repeat.set(2.2, 2.2);
  M.guitarBody.map.offset.set(0.5, 0);
  const body = new Mesh(new ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 }), M.guitarBody);
  body.position.z = -0.02;
  group.add(body);
  const gb = new Batch();
  gb.add(new ShapeGeometry(s, 10), M.guard, [0.012, 0.03, 0.027], [0, 0, 0], [0.62, 0.62, 1]);
  gb.box(0.046, 0.62, 0.022, M.neck, [0, 0.36 + 0.31, 0.006]);
  gb.box(0.05, 0.6, 0.006, M.board, [0, 0.36 + 0.31, 0.02]);
  const head = new Shape();
  head.moveTo(-0.024, 0); head.lineTo(0.024, 0); head.bezierCurveTo(0.05, 0.05, 0.03, 0.1, 0.045, 0.17);
  head.bezierCurveTo(0.03, 0.2, 0.0, 0.19, -0.02, 0.17); head.bezierCurveTo(-0.03, 0.1, -0.026, 0.04, -0.024, 0);
  gb.add(new ExtrudeGeometry(head, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 8 }), M.neck, [0, 0.98, -0.004]);
  for (let f = 0; f < 21; f++) { const y = 0.98 - 0.6 * (1 - Math.pow(2, -f / 12)) * 1.35; if (y > 0.4) gb.box(0.05, 0.0015, 0.002, M.chrome, [0, y, 0.0235]); }
  gb.box(0.07, 0.012, 0.012, M.chrome, [0, 0.082, 0.03]); // bridge
  for (let i = 0; i < 6; i++) gb.cyl(0.006, 0.006, 0.02, M.chrome, [-0.02 + (i % 3) * 0.022 + 0.01, 1.0 + Math.floor(i / 3) * 0.0 + (i % 3) * 0.045, 0.016], [Math.PI / 2, 0, 0], 8);
  gb.box(0.075, 0.018, 0.008, M.chrome, [0, 0.235, 0.03]);
  gb.box(0.075, 0.018, 0.008, M.chrome, [0, 0.16, 0.03]);
  gb.box(0.085, 0.022, 0.01, M.chrome, [0, 0.085, 0.03]);
  for (let i = 0; i < 3; i++) gb.cyl(0.011, 0.011, 0.012, M.chrome, [0.08, 0.06 + i * 0.04, 0.03], [Math.PI / 2, 0, 0], 10);
  gb.build(group);

  // strings: thin boxes with a shimmer shader (traveling highlight + tiny vibration)
  const strings = [];
  const mat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmp: { value: 0 } },
    vertexShader: `
      uniform float uTime; uniform float uAmp; varying float vAlong;
      void main() {
        vAlong = uv.y;
        vec3 p = position;
        p.x += sin(uv.y * 3.14159) * sin(uTime * 55.0) * uAmp * 0.0018;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uAmp; varying float vAlong;
      void main() {
        vec3 base = vec3(0.42, 0.41, 0.48);
        float band = smoothstep(0.85, 1.0, sin(vAlong * 18.0 - uTime * 9.0));
        vec3 glow = mix(vec3(1.0, 0.17, 0.84), vec3(0.0, 0.9, 1.0), 0.5 + 0.5 * sin(vAlong * 6.0 + uTime * 3.0));
        gl_FragColor = vec4(base + glow * band * uAmp * 2.2 + glow * uAmp * 0.35, 1.0);
      }`,
    toneMapped: false,
  });
  const sg = [];
  for (let i = 0; i < 6; i++) {
    const g = new BoxGeometry(0.0016 + i * 0.0002, 0.9, 0.0016);
    g.translate(-0.0175 + i * 0.007, 0.085 + 0.45, 0.035);
    sg.push(g);
  }
  const stringMesh = new Mesh(mergeGeometries(sg), mat);
  group.add(stringMesh);
  strings.push(stringMesh);
  return { group, body, stringMat: mat };
}

function buildJersey() {
  const s = new Shape();
  const P = [[-0.16, -0.32], [0.16, -0.32], [0.16, 0.12], [0.27, 0.05], [0.33, 0.15], [0.2, 0.3], [0.07, 0.32], [0, 0.28], [-0.07, 0.32], [-0.2, 0.3], [-0.33, 0.15], [-0.27, 0.05], [-0.16, 0.12]];
  P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const geo = new ShapeGeometry(s);
  const pos = geo.attributes.position;
  const uv = [];
  for (let i = 0; i < pos.count; i++) uv.push((pos.getX(i) + 0.33) / 0.66, (pos.getY(i) + 0.32) / 0.64);
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const { map, emissiveMap } = T.jerseyTextures(P);
  const mat = new MeshStandardMaterial({ map, emissive: PINK, emissiveMap, emissiveIntensity: 1.6, roughness: 0.9, side: DoubleSide });
  return new Mesh(geo, mat);
}
