// Perlengkapan 3D lab Struktur Data & Algoritma di dalam ruang kelas:
// patung pohon biner (BST) yang menyala mengikuti traversal inorder, menara stack,
// rak array berindeks dengan penunjuk binary search, dan meja praktik dengan laptop.
import * as THREE from "../vendor/three.module.min.js";
import { mat } from "./characters.js";

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function labelTex(text, bg, fg, w = 256, h = 64, font = 30) {
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg; ctx.font = `bold ${font}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2);
  });
}
const label = (text, w, h, bg = "#0f766e", fg = "#fff", px = [256, 64, 30]) =>
  new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: labelTex(text, bg, fg, ...px) }));

export const TREE = { x: 6.0, z: 1.6 };
export const BENCH = { x: 5.95, z: 4.1 };
const TEAL = 0x0f9b8e;

export function addDsaLab(scene) {
  const hits = [];
  // ---------- Patung pohon BST (50, 30, 70, 20, 40, 60, 80) ----------
  const tree = new THREE.Group();
  tree.position.set(TREE.x, 0, TREE.z);
  tree.rotation.y = -Math.PI / 2;
  scene.add(tree);
  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.6), mat(0x334155, { roughness: 0.6 }));
  ped.position.y = 0.25;
  ped.castShadow = true;
  tree.add(ped);
  const sign = label("BINARY SEARCH TREE", 1.4, 0.18, "#0f766e", "#fff", [512, 64, 34]);
  sign.position.set(0, 0.32, 0.31);
  tree.add(sign);
  const keys = [[50, 0, 2.15], [30, -0.42, 1.65], [70, 0.42, 1.65], [20, -0.64, 1.15], [40, -0.2, 1.15], [60, 0.2, 1.15], [80, 0.64, 1.15]];
  const nodes = {};
  const rod = (a, b) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, d.length(), 8), mat(0x94a3b8, { metalness: 0.5 }));
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    tree.add(m);
  };
  rod(new THREE.Vector3(0, 0.5, -0.12), new THREE.Vector3(0, 2.15, -0.12));
  for (const [k, x, y] of keys) {
    const m = new THREE.MeshStandardMaterial({ color: 0xccfbf1, emissive: TEAL, emissiveIntensity: 0.1, roughness: 0.35 });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), m);
    ball.position.set(x, y, 0);
    ball.castShadow = true;
    tree.add(ball);
    const tag = label(String(k), 0.17, 0.1, "#ffffff", "#0f172a", [96, 56, 40]);
    tag.position.set(x, y, 0.14);
    tree.add(tag);
    nodes[k] = { ball, m };
  }
  for (const [p, c] of [[50, 30], [50, 70], [30, 20], [30, 40], [70, 60], [70, 80]]) rod(nodes[p].ball.position, nodes[c].ball.position);
  const inorder = [20, 30, 40, 50, 60, 70, 80];

  // ---------- Menara stack (tumpukan peti) ----------
  const stack = new THREE.Group();
  stack.position.set(6.25, 0, -2.05);
  scene.add(stack);
  const crates = [];
  const crateCols = [0x14b8a6, 0x0ea5e9, 0xf59e0b, 0xef4444, 0x8b5cf6];
  crateCols.forEach((col, i) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.5), mat(col, { roughness: 0.7 }));
    c.position.y = 0.15 + i * 0.31;
    c.castShadow = true;
    stack.add(c);
    crates.push(c);
  });
  const sTag = label("STACK · LIFO", 0.6, 0.12, "#0f172a", "#5eead4", [384, 72, 36]);
  sTag.position.set(-0.3, 1.75, 0);
  sTag.rotation.y = -Math.PI / 2;
  stack.add(sTag);
  const topArrow = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  topArrow.rotation.z = Math.PI / 2;
  stack.add(topArrow);

  // ---------- Rak array berindeks di dinding kanan ----------
  const shelf = new THREE.Group();
  shelf.position.set(6.82, 0, -0.55);
  shelf.rotation.y = -Math.PI / 2;
  scene.add(shelf);
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.3), mat(0xd8c3a5));
  board.position.set(0, 0.62, 0.1);
  shelf.add(board);
  const arr = [12, 19, 23, 37, 41, 56, 68, 75];
  const cells = arr.map((v, i) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.22), m);
    const x = -1.13 + i * 0.323;
    box.position.set(x, 0.77, 0.12);
    shelf.add(box);
    const t = label(String(v), 0.2, 0.12, "#ffffff", "#0f172a", [96, 56, 40]);
    t.position.set(x, 0.79, 0.232);
    shelf.add(t);
    const idx = label(`[${i}]`, 0.16, 0.08, "#0f766e", "#fff", [96, 48, 30]);
    idx.position.set(x, 0.55, 0.252);
    shelf.add(idx);
    return m;
  });
  const arrTag = label("ARRAY a[0..7] · binary search", 1.3, 0.13, "#0f766e", "#fff", [512, 52, 28]);
  arrTag.position.set(0, 1.12, 0.02);
  shelf.add(arrTag);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 12), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  ptr.rotation.x = Math.PI;
  shelf.add(ptr);
  // urutan binary search mencari 68: mid 3 -> 5 -> 6
  const probe = [3, 5, 6];

  // ---------- Meja praktik + laptop (membuka DSA Workbench) ----------
  const bench = new THREE.Group();
  bench.position.set(BENCH.x, 0, BENCH.z);
  bench.rotation.y = -Math.PI / 2;
  scene.add(bench);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.8), mat(0xd8c3a5));
  top.position.y = 0.76;
  top.castShadow = top.receiveShadow = true;
  bench.add(top);
  for (const sx of [-1.22, 1.22]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.7), mat(0x6b7280));
    leg.position.set(sx, 0.37, 0);
    bench.add(leg);
  }
  // Monitor kiri: bar chart pengurutan
  const sortTex = canvasTex(256, 160, (ctx, w, hh) => {
    ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 14px system-ui"; ctx.fillText("quick sort", 10, 20);
    [40, 90, 60, 120, 30, 100, 75, 130, 50, 110].forEach((v, i) => { ctx.fillStyle = i < 4 ? "#22c55e" : i === 6 ? "#f59e0b" : "#38bdf8"; ctx.fillRect(14 + i * 23, hh - 10 - v, 17, v); });
  });
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.03), mat(0x111827));
  mon.position.set(-0.85, 1.1, -0.22);
  bench.add(mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), new THREE.MeshBasicMaterial({ map: sortTex }));
  scr.position.set(-0.85, 1.1, -0.204);
  scr.userData.laptop = true;
  bench.add(scr);
  hits.push(scr);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), mat(0x374151));
  st.position.set(-0.85, 0.86, -0.24);
  bench.add(st);
  // Buku referensi
  [0x0f766e, 0xb45309, 0x1d4ed8].forEach((c, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.19), mat(c));
    b.position.set(-0.2 + i * 0.06, 0.92, -0.2);
    bench.add(b);
  });
  const lap = new THREE.Group();
  lap.position.set(0.6, 0.79, 0.1);
  lap.rotation.y = -0.2;
  bench.add(lap);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.3), mat(0x9ca3af, { metalness: 0.6 }));
  lap.add(base);
  const lid = new THREE.Group();
  lid.position.set(0, 0.01, -0.15);
  lid.rotation.x = -0.25;
  lap.add(lid);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.015), mat(0x9ca3af, { metalness: 0.6 }));
  back.position.y = 0.14;
  lid.add(back);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.25), new THREE.MeshBasicMaterial({ map: labelTex("🧮 DSA Workbench", "#0f766e", "#fff", 320, 200, 30) }));
  screen.position.set(0, 0.14, 0.009);
  lid.add(screen);
  const lapHit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
  lapHit.position.y = 0.14;
  lap.add(lapHit);
  for (const m of [screen, lapHit, base]) { m.userData.laptop = true; hits.push(m); }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  marker.rotation.x = Math.PI;
  marker.position.set(0.6, 1.35, 0.1);
  bench.add(marker);

  let practice = null;
  return {
    hits,
    obstacles: [
      { x0: TREE.x - 0.45, x1: 7, z0: TREE.z - 0.9, z1: TREE.z + 0.9 },
      { x0: 5.85, x1: 7, z0: -2.45, z1: -1.65 },
      { x0: 6.55, x1: 7, z0: -1.9, z1: 0.8 },
      { x0: BENCH.x - 0.55, x1: 7, z0: BENCH.z - 1.4, z1: BENCH.z + 1.4 },
    ],
    views: {
      laptop: { cam: [3.3, 2.3, 4.9], look: [6.0, 1.0, 2.6], yaw: 2 },
      rack: { cam: [1.0, 2.0, 0.15], look: [6.4, 1.05, 0.15], yaw: 1.5 },
    },
    setPractice(state) { practice = state; marker.visible = !!state; },
    update(t) {
      // Traversal inorder berjalan di patung pohon
      const k = inorder[Math.floor(t * (practice ? 1.6 : 0.9)) % inorder.length];
      for (const [key, n] of Object.entries(nodes)) {
        const on = +key === k;
        n.m.emissiveIntensity = on ? 0.9 : 0.1;
        n.ball.scale.setScalar(on ? 1.15 : 1);
      }
      // Menara stack: peti teratas naik-turun (push/pop)
      const ph = (t * 0.5) % 2;
      const topC = crates[crates.length - 1];
      topC.visible = ph < 1.6;
      topC.position.y = 0.15 + 4 * 0.31 + (ph < 0.4 ? (0.4 - ph) * 1.2 : 0);
      topArrow.position.set(-0.38, (topC.visible ? topC.position.y : 0.15 + 3 * 0.31), 0);
      // Penunjuk binary search di rak array
      const step = Math.floor(t * 0.8) % (probe.length + 1);
      cells.forEach((m, i) => m.color.setHex(step < probe.length && i === probe[step] ? (step === probe.length - 1 ? 0x86efac : 0xfde68a) : 0xf8fafc));
      const pi = probe[Math.min(step, probe.length - 1)];
      ptr.position.set(-1.13 + pi * 0.323, 1.0 + Math.sin(t * 4) * 0.02, 0.12);
      ptr.visible = step < probe.length;
      marker.position.y = 1.35 + Math.sin(t * 3) * 0.05;
      marker.rotation.y = t * 2;
    },
  };
}
