// Ruang data center 3D untuk mata kuliah Cloud Computing.
// Berisi deretan rak (compute, storage, jaringan inti, controller), pendingin,
// layar materi di dinding depan, guru yang berjalan ke rak yang sedang dibahas,
// mahasiswa virtual, dan bola cahaya yang menggambarkan lalu lintas data.
// Antarmukanya sama dengan scene.js (ruang kelas) ditambah setRacks().
import * as THREE from "../vendor/three.module.min.js";
import { mat, makeCharacter, makeNameTag, lookFromId, animateWalk, SKIN, SHIRT, HAIR, HIJAB } from "./characters.js";
import { BOARD_W, BOARD_H, parseBlocks, layoutBoard, drawBoard } from "./board.js";
import { devicesOf, defaultCables, peerMap, analyze } from "./hardware.js";
import { makeExitDoor } from "./exitdoor.js";
import { createWalker } from "./walker.js";
import { attachGestures } from "./gestures.js";

export const RACK_TYPES = {
  network: { color: 0xf59e0b, css: "#f59e0b", led: 0xfbbf24, short: "JARINGAN" },
  controller: { color: 0x8b5cf6, css: "#8b5cf6", led: 0xc084fc, short: "CONTROLLER" },
  compute: { color: 0x3b82f6, css: "#3b82f6", led: 0x60a5fa, short: "COMPUTE" },
  storage: { color: 0x10b981, css: "#10b981", led: 0x34d399, short: "STORAGE" },
  support: { color: 0x64748b, css: "#64748b", led: 0x22c55e, short: "PENDINGIN" },
};

// Susunan rak. Baris kiri (s = -1) dan kanan (s = 1) saling berhadapan di lorong dingin.
const ROW_X = 2.7;
const RACK_W = 0.7, RACK_H = 2.2, RACK_D = 1.1;
const TRAY_Y = 3.05, CROSS_Z = -4.75;
const LAYOUT = [
  { s: -1, ids: [["NET-01", "network", "Spine"], ["NET-02", "network", "Border"], ["CMP-01", "compute"], ["CMP-02", "compute"], ["CMP-03", "compute"], ["CMP-04", "compute"]] },
  { s: 1, ids: [["CTRL-01", "controller"], ["STO-01", "storage"], ["STO-02", "storage"], ["STO-03", "storage"], ["CMP-05", "compute"], ["CMP-06", "compute"]] },
];
const FRONT = -6.6, BACK = 8, HALF = 4.6;
const COOL_BACK = BACK + 4.8; // ruang mesin pendingin di belakang dinding kaca

// ---------- Tekstur muka rak ----------
// Digambar dari daftar perangkat di hardware.js: merek, model, dan port.
// Port berkabel diberi warna sesuai jenis konektor; port kosong tampak hitam.
const TEX_W = 384, TEX_H = 1200, U0 = 45, UH = (TEX_H - 75) / 42;
const PORT_CSS = { rj45: "#3b82f6", sfp10: "#f59e0b", sfp25: "#22d3ee", qsfp: "#c084fc" };

function drawRackFace(rackId, type, peers, canvas) {
  const c = canvas || document.createElement("canvas");
  c.width = TEX_W;
  c.height = TEX_H;
  const ctx = c.getContext("2d");
  const accent = RACK_TYPES[type].css;
  ctx.fillStyle = "#151a24";
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  // Rel rak dengan lubang
  ctx.fillStyle = "#2a3142";
  ctx.fillRect(15, 30, 21, TEX_H - 45);
  ctx.fillRect(TEX_W - 36, 30, 21, TEX_H - 45);
  ctx.fillStyle = "#0d1118";
  for (let y = 36; y < TEX_H - 21; y += 9) { ctx.fillRect(22, y, 6, 4); ctx.fillRect(TEX_W - 28, y, 6, 4); }
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, TEX_W, 21);
  const leds = [];
  const X0 = 39, X1 = TEX_W - 39, W = X1 - X0;
  // Panel kosong (blank) untuk unit yang tidak terisi
  ctx.fillStyle = "#10141c";
  ctx.fillRect(X0, U0, W, 42 * UH);
  const port = (x, y, w, h, key, media) => {
    const on = peers.has(key);
    ctx.fillStyle = on ? PORT_CSS[media] : "#05070b";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = on ? "#e5e7eb" : "#4b5568";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  };
  const brand = (d, x, y, color, size = 13) => {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.fillText(d.brand.toUpperCase(), x, y);
    ctx.font = `${size - 2}px system-ui, sans-serif`;
    ctx.fillText(d.model.split(" (")[0], x + ctx.measureText(d.brand.toUpperCase()).width + 30, y);
  };
  for (const d of devicesOf(rackId)) {
    const y = U0 + d.u * UH, h = d.h * UH - 3;
    const ports = d.ports;
    if (d.kind === "patch") {
      ctx.fillStyle = "#1d2330";
      ctx.fillRect(X0, y, W, h);
      ctx.fillStyle = "#3a4458";
      for (let i = 0; i < 10; i++) ctx.fillRect(X0 + 12 + i * 31, y + 4, 18, h - 8);
      continue;
    }
    if (d.kind === "switch" || d.kind === "router" || d.kind === "odf") {
      ctx.fillStyle = d.kind === "router" ? "#38414f" : d.kind === "odf" ? "#1e2e3a" : "#2b3345";
      ctx.fillRect(X0, y, W, h);
      // Dua baris port kecil di sisi kanan, label merek di kiri
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.fillText(d.brand.toUpperCase(), X0 + 4, y + 11);
      ctx.font = "9px system-ui, sans-serif";
      ctx.fillText(d.model.split(" ")[0], X0 + 4, y + 22);
      const px0 = X0 + 66, pw = W - 74;
      const perRow = Math.max(1, Math.ceil(ports.length / 2));
      const cw = Math.min(14, pw / perRow);
      ports.forEach((p, i) => {
        const r = ports.length > 4 ? i % 2 : 0, col = ports.length > 4 ? Math.floor(i / 2) : i;
        port(px0 + col * cw, y + 2 + r * (h / 2 - 1), Math.max(3, cw - 1.5), h / 2 - 3, `${d.id}:${p.id}`, p.media);
      });
      leds.push([X0 + 52, y + h / 2, "led"]);
      continue;
    }
    if (d.kind === "firewall") {
      ctx.fillStyle = "#5a2b2b";
      ctx.fillRect(X0, y, W, h);
      brand(d, X0 + 6, y + 15, "#fee2e2", 12);
      ports.forEach((p, i) => port(X0 + 6 + i * 12, y + h - 15, 10, 11, `${d.id}:${p.id}`, p.media));
      leds.push([X1 - 14, y + 10, "led"]);
      continue;
    }
    if (d.kind === "server" || d.kind === "ctrl") {
      const ctrl = d.kind === "ctrl";
      ctx.fillStyle = ctrl ? "#3b2f5c" : "#c4cad6";
      ctx.fillRect(X0, y, W, h);
      ctx.fillStyle = accent;
      ctx.fillRect(X0, y, 9, h);
      ctx.fillStyle = ctrl ? "#5b4a8a" : "#9aa2b3";
      for (let i = 0; i < 8; i++) ctx.fillRect(X0 + 16 + i * 17, y + h / 2 + 1, 13, h / 2 - 5);
      brand(d, X0 + 16, y + 13, ctrl ? "#efe9ff" : "#1f2937", 11);
      ports.forEach((p, i) => port(X1 - 76 + i * 20, y + h / 2 + 2, 16, h / 2 - 6, `${d.id}:${p.id}`, p.media));
      leds.push([X1 - 12, y + h / 4, "led"], [X1 - 26, y + h / 4, "power"]);
      continue;
    }
    if (d.kind === "disk") {
      ctx.fillStyle = "#222936";
      ctx.fillRect(X0, y, W, h);
      ctx.fillStyle = accent;
      ctx.fillRect(X0, y, W, 4);
      brand(d, X0 + 6, y + 18, "#d1fae5", 12);
      const top = y + 24, bh = (h - 30) / 2;
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 12; i++) {
          ctx.fillStyle = "#4a5466";
          ctx.fillRect(X0 + 6 + i * 20, top + r * (bh + 2), 16, bh - 2);
          if (i % 3 === r) leds.push([X0 + 13 + i * 20, top + 5 + r * (bh + 2), "led"]);
        }
      ports.forEach((p, i) => port(X1 - 58 + i * 18, top + 2, 15, 15, `${d.id}:${p.id}`, p.media));
      continue;
    }
    if (d.kind === "kvm") {
      ctx.fillStyle = "#0b0f16";
      ctx.fillRect(X0, y, W, h);
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(X0 + 60, y + 3, W - 120, h - 6);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 10px system-ui, sans-serif";
      ctx.fillText("ATEN KVM", X0 + 4, y + h / 2 + 4);
    }
  }
  return { canvas: c, leds };
}

function drawLabel(canvas, { id, sub, css, locked, lockText }) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = locked ? "#2a2f3a" : "#0f172a";
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 18);
  ctx.fill();
  ctx.fillStyle = locked ? "#55607a" : css;
  ctx.fillRect(0, 0, 18, h);
  ctx.fillStyle = locked ? "#9aa3b5" : "#ffffff";
  ctx.font = "bold 46px system-ui, sans-serif";
  ctx.fillText(id, 34, 56);
  ctx.font = "30px system-ui, sans-serif";
  ctx.fillStyle = locked ? "#8b93a5" : "#cbd5e1";
  ctx.fillText(locked ? lockText : sub, 34, 100);
}

function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const angleLerp = (a, b, k) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

export function createDataCenter(container, { onRackClick, onLaptopClick, onExit, onViewChange } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c2433);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x6b7280, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -9, far: 30 });
  scene.add(sun);

  // ---------- Ruangan ----------
  const depth = BACK - FRONT, zMid = (BACK + FRONT) / 2;
  const tileTex = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#c9ced6";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#a9b0bb";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, w, h);
  });
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set((HALF * 2) / 0.6, depth / 0.6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, depth), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = zMid;
  floor.receiveShadow = true;
  scene.add(floor);

  // Ubin berlubang di lorong dingin (udara dingin keluar dari bawah lantai)
  const perfTex = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#b8c9de";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#7f93ad";
    for (let y = 10; y < h; y += 14) for (let x = 10; x < w; x += 14) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#90a2ba";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, w, h);
  });
  perfTex.wrapS = perfTex.wrapT = THREE.RepeatWrapping;
  const aisleLen = 6 * RACK_W + 0.6;
  perfTex.repeat.set(1.2 / 0.6, aisleLen / 0.6);
  for (const x of [-1.2, 1.2]) {
    const perf = new THREE.Mesh(new THREE.PlaneGeometry(1.2, aisleLen), new THREE.MeshStandardMaterial({ map: perfTex, roughness: 0.6 }));
    perf.rotation.x = -Math.PI / 2;
    perf.position.set(x, 0.004, -4 + (aisleLen - 0.6) / 2 - 0.05);
    perf.receiveShadow = true;
    scene.add(perf);
  }

  const wallMat = mat(0xdfe4eb);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(depth, 4.4), wallMat);
    w.position.set(s * HALF, 2.2, zMid);
    w.rotation.y = (-s * Math.PI) / 2;
    w.receiveShadow = true;
    scene.add(w);
  }
  const front = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 4.4), mat(0x334155));
  front.position.set(0, 2.2, FRONT);
  scene.add(front);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, depth), mat(0x3a4252));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.4, zMid);
  scene.add(ceiling);
  for (let z = FRONT + 1; z < BACK; z += 2.4)
    for (const x of [-2.7, 0, 2.7]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.6), new THREE.MeshBasicMaterial({ color: 0xf4f8ff }));
      l.rotation.x = Math.PI / 2;
      l.position.set(x, 4.38, z);
      scene.add(l);
    }

  // Papan petunjuk lorong dingin
  const aisleSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.42),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(768, 134, (ctx, w, h) => {
        ctx.fillStyle = "#0e7490";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "bold 46px system-ui, sans-serif";
        ctx.fillText("❄ LORONG DINGIN · COLD AISLE", w / 2, 88);
      }),
    })
  );
  aisleSign.position.set(0, 3.95, -4.9);
  scene.add(aisleSign);
  for (const x of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.25), mat(0x94a3b8));
    rod.position.set(x, 4.3, -4.9);
    scene.add(rod);
  }

  // Pintu keluar ke lorong kantor (dinding kiri, di belakang kursi mahasiswa)
  const EXIT_Z = 4.2;
  const exitDoor = makeExitDoor({ frameColor: 0x1f2937, leafColor: 0x64748b });
  exitDoor.group.position.set(-HALF + 0.01, 0, EXIT_Z);
  exitDoor.group.rotation.y = Math.PI / 2;
  scene.add(exitDoor.group);

  // ---------- Layar materi (seperti papan tulis) ----------
  const BW = 4.6, BH = (BW * BOARD_H) / BOARD_W, BY = 1.95, BZ = FRONT + 0.07;
  const boardCanvas = document.createElement("canvas");
  boardCanvas.width = BOARD_W;
  boardCanvas.height = BOARD_H;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.16, BH + 0.16, 0.06), mat(0x0b0f16, { roughness: 0.3 }));
  bezel.position.set(0, BY, BZ - 0.035);
  scene.add(bezel);
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardMesh.position.set(0, BY, BZ);
  scene.add(boardMesh);
  let boardInfo = null;

  // ---------- Rak ----------
  const racks = []; // {id, type, sub, s, x, z, group, body, overlay, glow, edges, label, leds}
  const clickables = [];
  const ledGeo = new THREE.PlaneGeometry(0.02, 0.012);
  const ledMats = {}; // type -> [mats]
  const powerMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  for (const [type, t] of Object.entries(RACK_TYPES))
    ledMats[type] = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: t.led }));
  const faceCache = {}; // rackId -> {canvas, tex, leds, type}
  const DEFAULT_PEERS = peerMap(defaultCables());
  let cableSig = "default";
  function repaintFaces(cables) {
    const sig = cables ? JSON.stringify(cables) : "default";
    if (sig === cableSig) return;
    cableSig = sig;
    const peers = cables ? peerMap(cables) : DEFAULT_PEERS;
    for (const [rid, f] of Object.entries(faceCache)) { drawRackFace(rid, f.type, peers, f.canvas); f.tex.needsUpdate = true; }
  }
  const bodyMat = mat(0x1a1f2b, { roughness: 0.5, metalness: 0.3 });
  const sideGeo = new THREE.BoxGeometry(RACK_W, RACK_H, RACK_D);

  function addRack({ id, type, sub, s, z }) {
    const t = RACK_TYPES[type];
    const x = s * ROW_X;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = (-s * Math.PI) / 2;
    scene.add(group);

    const body = new THREE.Mesh(sideGeo, bodyMat);
    body.position.y = RACK_H / 2;
    body.castShadow = body.receiveShadow = true;
    group.add(body);

    const fc = drawRackFace(id, type, DEFAULT_PEERS);
    const ftex = new THREE.CanvasTexture(fc.canvas);
    ftex.colorSpace = THREE.SRGBColorSpace;
    ftex.anisotropy = 8;
    faceCache[id] = { ...fc, tex: ftex, type };
    const face = new THREE.Mesh(new THREE.PlaneGeometry(RACK_W - 0.04, RACK_H - 0.04), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.55, metalness: 0.2 }));
    face.position.set(0, RACK_H / 2, RACK_D / 2 + 0.003);
    group.add(face);

    // LED berkedip
    const leds = new THREE.Group();
    fc.leds.forEach(([px, py, kind], i) => {
      const m = new THREE.Mesh(ledGeo, kind === "power" ? powerMats[i % 3] : ledMats[type][(i + id.length) % 4]);
      m.position.set(((px / TEX_W) - 0.5) * (RACK_W - 0.04), RACK_H / 2 + (0.5 - py / TEX_H) * (RACK_H - 0.04), RACK_D / 2 + 0.006);
      leds.add(m);
    });
    group.add(leds);

    // Bagian atas berwarna sesuai jenis
    const cap = new THREE.Mesh(new THREE.BoxGeometry(RACK_W, 0.04, RACK_D), mat(t.color, { emissive: t.color, emissiveIntensity: 0.25 }));
    cap.position.y = RACK_H + 0.02;
    group.add(cap);

    // Lapisan gelap saat rak masih terkunci
    const overlay = new THREE.Mesh(new THREE.PlaneGeometry(RACK_W, RACK_H), new THREE.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: 0.62 }));
    overlay.position.set(0, RACK_H / 2, RACK_D / 2 + 0.01);
    overlay.visible = false;
    group.add(overlay);

    // Sorotan saat rak sedang dibahas
    const glow = new THREE.Mesh(new THREE.BoxGeometry(RACK_W + 0.06, RACK_H + 0.08, RACK_D + 0.06), new THREE.MeshBasicMaterial({ color: t.color, transparent: true, opacity: 0, depthWrite: false }));
    glow.position.y = RACK_H / 2;
    group.add(glow);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glow.geometry), new THREE.LineBasicMaterial({ color: t.color }));
    edges.position.copy(glow.position);
    edges.visible = false;
    group.add(edges);

    // Label nama di atas rak
    const lc = document.createElement("canvas");
    lc.width = 420;
    lc.height = 124;
    const ltex = new THREE.CanvasTexture(lc);
    ltex.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.2), new THREE.MeshBasicMaterial({ map: ltex, transparent: true }));
    label.position.set(0, RACK_H + 0.2, RACK_D / 2 - 0.05);
    group.add(label);

    const rack = { id, type, sub: sub || t.short, baseSub: sub || t.short, s, x, z, group, body, overlay, glow, edges, label, lc, ltex, ledGroup: leds, locked: false, lockText: "", glowUntil: 0, busy: false };
    rack.top = new THREE.Vector3(x, RACK_H + 0.05, z);
    rack.tray = new THREE.Vector3(x, TRAY_Y, z);
    body.userData.rack = rack;
    face.userData.rack = rack;
    clickables.push(body, face);
    racks.push(rack);
    paintLabel(rack);
    return rack;
  }

  function paintLabel(r) {
    drawLabel(r.lc, { id: r.id, sub: r.sub, css: RACK_TYPES[r.type].css, locked: r.locked, lockText: r.lockText });
    r.ltex.needsUpdate = true;
  }

  for (const row of LAYOUT)
    row.ids.forEach(([id, type, sub], i) => addRack({ id, type, sub, s: row.s, z: -4 + i * (RACK_W + 0.02) }));

  // ---------- Sistem pendingin ----------
  // CRAC (Computer Room Air Conditioner) meniup udara dingin ke bawah lantai
  // panggung. Udara dingin keluar dari ubin berlubang di lorong dingin, masuk
  // ke muka rak, keluar panas di belakang rak (lorong panas), naik ke plafon,
  // lalu kembali dihisap CRAC.
  function cracFace(on) {
    return canvasTexture(256, 512, (ctx, w, h) => {
      ctx.fillStyle = "#e5e9ef";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b5bdc9";
      for (let y = 170; y < h - 30; y += 14) ctx.fillRect(24, y, w - 48, 7);
      ctx.fillStyle = on ? "#0b3b4a" : "#2b2f36";
      ctx.fillRect(24, 26, w - 48, 128);
      ctx.textAlign = "center";
      ctx.fillStyle = on ? "#67e8f9" : "#8b93a5";
      ctx.font = "bold 25px system-ui, sans-serif";
      ctx.fillText(on ? "❄ CRAC AKTIF" : "CRAC MATI", w / 2, 62);
      ctx.font = "24px system-ui, sans-serif";
      ctx.fillStyle = on ? "#a5f3fc" : "#8b93a5";
      ctx.fillText(on ? "Suplai  18°C" : "Suplai  --", w / 2, 100);
      ctx.fillStyle = on ? "#fdba74" : "#8b93a5";
      ctx.fillText(on ? "Balik    32°C" : "Balik    --", w / 2, 134);
    });
  }

  // ---------- Ruang mesin pendingin (terpisah, di balik dinding kaca belakang) ----------
  // Unit CRAC, chiller, dan panel kontrol suhu ada di ruang sendiri. Udara dingin
  // dari CRAC masuk ke bawah lantai panggung ruang server lewat kisi bawah dinding;
  // udara panas kembali dari plafon ruang server lewat kisi atas dinding.
  const COOL_D = COOL_BACK - BACK, coolMid = (BACK + COOL_BACK) / 2;
  const coolFloor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, COOL_D), mat(0x9aa3ad, { roughness: 0.9 }));
  coolFloor.rotation.x = -Math.PI / 2;
  coolFloor.position.set(0, 0, coolMid);
  coolFloor.receiveShadow = true;
  scene.add(coolFloor);
  const coolCeil = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, COOL_D), mat(0x3a4252));
  coolCeil.rotation.x = Math.PI / 2;
  coolCeil.position.set(0, 4.4, coolMid);
  scene.add(coolCeil);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(COOL_D, 4.4), mat(0xcfd6df));
    w.position.set(s * HALF, 2.2, coolMid);
    w.rotation.y = (-s * Math.PI) / 2;
    scene.add(w);
  }
  const coolBackWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 4.4), mat(0xcfd6df));
  coolBackWall.position.set(0, 2.2, COOL_BACK);
  coolBackWall.rotation.y = Math.PI;
  scene.add(coolBackWall);
  for (const x of [-2.4, 2.4]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.6), new THREE.MeshBasicMaterial({ color: 0xf4f8ff }));
    l.rotation.x = Math.PI / 2;
    l.position.set(x, 4.38, coolMid);
    scene.add(l);
  }
  const coolLight = new THREE.PointLight(0xe0f2fe, 8, 9, 1.4);
  coolLight.position.set(0, 3.8, coolMid);
  scene.add(coolLight);

  // Dinding kaca pemisah dengan kisi udara balik (atas) dan suplai (bawah)
  const partGlass = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 3.0), partGlass);
  glassWall.position.set(0, 0.4 + 1.5, BACK);
  scene.add(glassWall);
  const frameMat = mat(0x1f2937, { metalness: 0.5, roughness: 0.4 });
  for (const x of [-HALF, -2.75, -0.9, 0.9, 2.75, HALF]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.4, 0.08), frameMat);
    post.position.set(x, 2.2, BACK);
    scene.add(post);
  }
  const grille = (h, color, text) => canvasTexture(1024, Math.round(1024 * h / (HALF * 2)), (ctx, w, hh) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    for (let y = 6; y < hh; y += 10) ctx.fillRect(0, y, w, 4);
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.round(hh * 0.42)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, hh / 2);
  });
  const retGrille = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 0.6), new THREE.MeshBasicMaterial({ map: grille(0.6, "#9a3412", "🔥 Udara panas kembali ke CRAC"), side: THREE.DoubleSide }));
  retGrille.position.set(0, 4.1, BACK);
  retGrille.rotation.y = Math.PI;
  scene.add(retGrille);
  const supGrille = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 0.4), new THREE.MeshBasicMaterial({ map: grille(0.4, "#0e7490", "❄ Udara dingin ke bawah lantai panggung"), side: THREE.DoubleSide }));
  supGrille.position.set(0, 0.2, BACK);
  supGrille.rotation.y = Math.PI;
  scene.add(supGrille);
  const coolSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), new THREE.MeshBasicMaterial({
    map: canvasTexture(780, 126, (ctx, w, h) => {
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#67e8f9"; ctx.font = "bold 50px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("❄ RUANG MESIN PENDINGIN", w / 2, 80);
    }),
  }));
  coolSign.position.set(0, 3.15, BACK - 0.05);
  coolSign.rotation.y = Math.PI;
  scene.add(coolSign);

  // Chiller: mendinginkan air yang dialirkan ke kumparan CRAC
  const chiller = new THREE.Group();
  chiller.position.set(0, 0, COOL_BACK - 1.0);
  scene.add(chiller);
  const chBody = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.5, 1.2), mat(0x94a3b8, { metalness: 0.4, roughness: 0.5 }));
  chBody.position.y = 0.75;
  chBody.castShadow = true;
  chiller.add(chBody);
  const chFace = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.4), new THREE.MeshStandardMaterial({
    map: canvasTexture(580, 280, (ctx, w, h) => {
      ctx.fillStyle = "#cbd5e1"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#94a3b8"; for (let y = 120; y < h - 16; y += 12) ctx.fillRect(16, y, w - 32, 6);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(16, 16, 300, 86);
      ctx.fillStyle = "#67e8f9"; ctx.font = "bold 30px system-ui, sans-serif"; ctx.fillText("CHILLER", 30, 52);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "22px system-ui, sans-serif"; ctx.fillText("Air keluar 7 °C · masuk 12 °C", 30, 88);
    }),
  }));
  chFace.position.set(0, 0.75, -0.601);
  chFace.rotation.y = Math.PI;
  chiller.add(chFace);
  const chFans = [];
  for (const fx of [-0.8, 0.8]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), mat(0x475569));
    ring.position.set(fx, 1.54, 0);
    chiller.add(ring);
    const fan = new THREE.Group();
    fan.position.set(fx, 1.6, 0);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.012, 0.12), mat(0x1f2937));
      blade.rotation.y = (b * Math.PI) / 4;
      fan.add(blade);
    }
    chiller.add(fan);
    chFans.push(fan);
  }

  // Panel kontrol suhu (BMS) di dinding kiri ruang pendingin
  const bmsCanvas = document.createElement("canvas");
  bmsCanvas.width = 640; bmsCanvas.height = 400;
  const bmsTex = new THREE.CanvasTexture(bmsCanvas);
  bmsTex.colorSpace = THREE.SRGBColorSpace;
  const bms = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: bmsTex }));
  bms.position.set(0, 2.65, COOL_BACK - 0.04);
  bms.rotation.y = Math.PI;
  scene.add(bms);
  const bmsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 0.05), frameMat);
  bmsFrame.position.set(0, 2.65, COOL_BACK - 0.01);
  scene.add(bmsFrame);
  const cracTex = { on: cracFace(true), off: cracFace(false) };
  const cracs = [];
  const pipeCold = mat(0x38bdf8, { metalness: 0.3 }), pipeHot = mat(0xf97316, { metalness: 0.3 });
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    // Di ruang mesin pendingin, menghadap dinding kaca ke ruang server
    g.position.set(s * 2.3, 0, BACK + 1.3);
    g.rotation.y = Math.PI;
    scene.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.9), mat(0xd7dce4));
    body.position.y = 1.1;
    body.castShadow = true;
    g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), new THREE.MeshStandardMaterial({ map: cracTex.on, roughness: 0.7 }));
    face.position.set(0, 1.1, 0.452);
    g.add(face);
    // Kipas hisap di atas unit (berputar saat menyala)
    const fans = [];
    for (const fx of [-0.3, 0.3]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 24), mat(0x6b7280));
      ring.position.set(fx, 2.23, 0);
      g.add(ring);
      const fan = new THREE.Group();
      fan.position.set(fx, 2.27, 0);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.01, 0.08), mat(0x1f2937));
        blade.rotation.y = (b * Math.PI) / 4;
        fan.add(blade);
      }
      g.add(fan);
      fans.push(fan);
    }
    // Pipa air dingin & panas ke chiller (lewat plafon)
    for (const [dx, m] of [[-0.45, pipeCold], [-0.25, pipeHot]]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 10), m);
      pipe.position.set(dx, 3.3, -0.3);
      g.add(pipe);
    }
    const crac = { id: s < 0 ? "CRAC-1" : "CRAC-2", type: "support", sub: "Pendingin", s, x: g.position.x, z: g.position.z, group: g, face, fans, on: true, locked: false, glowUntil: 0 };
    body.userData.rack = crac;
    face.userData.rack = crac;
    clickables.push(body, face);
    cracs.push(crac);
  }

  function drawBms() {
    const ctx = bmsCanvas.getContext("2d");
    const n = cracs.filter((c) => c.on).length;
    const room = n === 2 ? 22 : n === 1 ? 26 : 35;
    const ok = n === 2, warn = n === 1;
    ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, 640, 400);
    ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 0, 640, 56);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 30px system-ui, sans-serif"; ctx.fillText("Panel Kontrol Suhu (BMS)", 22, 38);
    ctx.font = "26px system-ui, sans-serif";
    ctx.fillStyle = "#94a3b8"; ctx.fillText("Setpoint suplai", 22, 104);
    ctx.fillStyle = "#67e8f9"; ctx.fillText("18 °C", 300, 104);
    ctx.fillStyle = "#94a3b8"; ctx.fillText("Suhu ruang server", 22, 148);
    ctx.fillStyle = ok ? "#4ade80" : warn ? "#fbbf24" : "#f87171"; ctx.font = "bold 26px system-ui, sans-serif";
    ctx.fillText(`${room} °C ${ok ? "· normal" : warn ? "· naik" : "· BAHAYA"}`, 300, 148);
    ctx.font = "26px system-ui, sans-serif";
    cracs.forEach((c, i) => {
      const y = 200 + i * 44;
      ctx.fillStyle = "#94a3b8"; ctx.fillText(c.id, 22, y);
      ctx.fillStyle = c.on ? "#4ade80" : "#f87171"; ctx.fillText(c.on ? "● AKTIF" : "● MATI", 300, y);
    });
    ctx.fillStyle = "#94a3b8"; ctx.fillText("Chiller", 22, 288);
    ctx.fillStyle = "#4ade80"; ctx.fillText("● AKTIF · air 7 °C", 300, 288);
    ctx.fillStyle = "#64748b"; ctx.font = "21px system-ui, sans-serif";
    ctx.fillText("Nyalakan/matikan CRAC lewat laptop di rak CTRL-01,", 22, 344);
    ctx.fillText("menu Data Center (sesi Praktikum).", 22, 372);
    bmsTex.needsUpdate = true;
  }
  drawBms();

  // Lorong panas di belakang rak: lantai bernuansa jingga dan papan petunjuk
  const hotRowLen = 6 * (RACK_W + 0.02);
  for (const s of [-1, 1]) {
    const hot = new THREE.Mesh(new THREE.PlaneGeometry(1.25, hotRowLen + 0.4), new THREE.MeshStandardMaterial({ color: 0xf2c7a5, roughness: 0.8, transparent: true, opacity: 0.55 }));
    hot.rotation.x = -Math.PI / 2;
    hot.position.set(s * 3.92, 0.004, -4 + hotRowLen / 2 - 0.36);
    scene.add(hot);
  }

  // ---------- Lorong panas tertutup (hot aisle containment) ----------
  // Lorong di belakang rak ditutup atap dan pintu geser bening, sehingga udara
  // panas tidak bercampur dengan udara dingin. Udara panas naik lewat cerobong
  // (chimney) ke saluran balik di plafon, lalu dialirkan ke ruang pendingin.
  const HA_X0 = ROW_X + RACK_D / 2, HA_X1 = HALF;
  const HA_Z0 = -4 - RACK_W / 2 - 0.03, HA_Z1 = -4 + 5 * (RACK_W + 0.02) + RACK_W / 2 + 0.03;
  const HA_W = HA_X1 - HA_X0, HA_L = HA_Z1 - HA_Z0, ROOF_Y = RACK_H + 0.06;
  const CHIMNEY_Z = [HA_Z0 + HA_L * 0.25, HA_Z0 + HA_L * 0.75];
  const DUCT_X = HA_X0 + HA_W / 2, DUCT_Y0 = 3.75, DUCT_Y1 = 4.38, DUCT_W = 0.9;
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xffa060, transparent: true, opacity: 0.3, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const ductMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.42, roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const frameMat2 = mat(0x334155, { metalness: 0.6, roughness: 0.4 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x64748b });
  const doorSign = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 44px system-ui, sans-serif";
    ctx.fillText("🔥 LORONG PANAS", w / 2, 60);
    ctx.font = "26px system-ui, sans-serif";
    ctx.fillText("HOT AISLE · pintu selalu ditutup", w / 2, 104);
  });
  function boxWithEdges(w, h, d, material, x, y, z) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.renderOrder = 2;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
    e.position.copy(m.position);
    scene.add(m, e);
    return m;
  }
  for (const s of [-1, 1]) {
    const cx = s * (HA_X0 + HA_W / 2), zc = (HA_Z0 + HA_Z1) / 2;
    // Atap bening di atas lorong panas
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(HA_W, HA_L), panelMat);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(cx, ROOF_Y, zc);
    roof.renderOrder = 2;
    scene.add(roof);
    for (const z of [HA_Z0, HA_Z1]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(HA_W, 0.06, 0.06), frameMat2);
      beam.position.set(cx, ROOF_Y, z);
      scene.add(beam);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, HA_L), frameMat2);
    rail.position.set(s * (HA_X0 + 0.03), ROOF_Y, zc);
    scene.add(rail);
    // Pintu geser di kedua ujung lorong
    for (const [z, face] of [[HA_Z0, -1], [HA_Z1, 1]]) {
      const door = new THREE.Mesh(new THREE.PlaneGeometry(HA_W, ROOF_Y), panelMat);
      door.position.set(cx, ROOF_Y / 2, z);
      door.renderOrder = 2;
      scene.add(door);
      for (const x of [HA_X0 + 0.03, HA_X0 + HA_W / 2, HA_X1 - 0.03]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, ROOF_Y, 0.05), frameMat2);
        post.position.set(s * x, ROOF_Y / 2, z);
        scene.add(post);
      }
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), mat(0xe2e8f0, { metalness: 0.8 }));
      handle.position.set(s * (HA_X0 + HA_W / 2 - 0.12), 1.05, z + face * 0.04);
      scene.add(handle);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.27), new THREE.MeshBasicMaterial({ map: doorSign, side: THREE.DoubleSide }));
      sign.position.set(cx, ROOF_Y - 0.3, z + face * 0.03);
      if (face < 0) sign.rotation.y = Math.PI;
      scene.add(sign);
    }
    // Cerobong dari atap ke saluran balik di plafon
    for (const z of CHIMNEY_Z) boxWithEdges(DUCT_W, DUCT_Y0 - ROOF_Y, 1.0, ductMat, s * DUCT_X, (ROOF_Y + DUCT_Y0) / 2, z);
    // Saluran balik di plafon: dari atas lorong panas sampai dinding kaca ruang pendingin
    const dz0 = CHIMNEY_Z[0] - 0.5, dz1 = BACK - 0.02;
    boxWithEdges(DUCT_W, DUCT_Y1 - DUCT_Y0, dz1 - dz0, ductMat, s * DUCT_X, (DUCT_Y0 + DUCT_Y1) / 2, (dz0 + dz1) / 2);
  }

  // Partikel aliran udara
  const AIR = 260;
  function airPoints(color, size) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(AIR * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.75, depthWrite: false, sizeAttenuation: true }));
    pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  }
  const coldPts = airPoints(0x7dd3fc, 0.045), hotPts = airPoints(0xfb923c, 0.045);
  const AISLE_Z0 = -4.35, AISLE_Z1 = 0.65;
  const cold = [], hotAir = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const spawnCold = (p = {}) => Object.assign(p, { x: rnd(-1.75, 1.75), y: 0.02, z: rnd(AISLE_Z0, AISLE_Z1), vy: rnd(0.5, 0.9), life: rnd(0, 1) });
  // Udara panas keluar dari belakang rak ke dalam lorong panas tertutup
  const spawnHot = (p = {}) => {
    const s = Math.random() < 0.5 ? -1 : 1;
    const z = rnd(HA_Z0 + 0.1, HA_Z1 - 0.1);
    const cz = Math.abs(z - CHIMNEY_Z[0]) < Math.abs(z - CHIMNEY_Z[1]) ? CHIMNEY_Z[0] : CHIMNEY_Z[1];
    return Object.assign(p, { s, x: s * (HA_X0 + 0.05), y: rnd(0.2, 2.1), z, cz, stage: 0, phase: 0 });
  };
  for (let i = 0; i < AIR; i++) {
    cold.push(spawnCold());
    const h = spawnHot();
    // sebar awal di sepanjang jalur
    const r = Math.random();
    if (r < 0.5) { h.x = h.s * rnd(HA_X0 + 0.1, HA_X1 - 0.1); }
    else if (r < 0.7) { h.stage = 1; h.x = h.s * rnd(DUCT_X - 0.35, DUCT_X + 0.35); h.z = h.cz + rnd(-0.4, 0.4); h.y = rnd(ROOF_Y, DUCT_Y0); }
    else { h.stage = 2; h.x = h.s * rnd(DUCT_X - 0.35, DUCT_X + 0.35); h.y = rnd(DUCT_Y0 + 0.08, DUCT_Y1 - 0.08); h.z = rnd(h.cz, BACK - 0.1); }
    hotAir.push(h);
  }
  let airLevel = 1; // 0 = mati, 1 = normal, 2 = disorot

  // Rak kabel di atas rak (cable tray)
  const trayMat = mat(0xd4a72c, { metalness: 0.4, roughness: 0.5 });
  const rowLen = 6 * (RACK_W + 0.02);
  for (const s of [-1, 1]) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, rowLen + 0.9), trayMat);
    tray.position.set(s * ROW_X, TRAY_Y, -4 + rowLen / 2 - 0.36 - 0.45);
    scene.add(tray);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(ROW_X * 2 + 0.35, 0.06, 0.35), trayMat);
  cross.position.set(0, TRAY_Y, CROSS_Z);
  scene.add(cross);
  // Jalur ke internet dari rak border
  const byId = Object.fromEntries(racks.map((r) => [r.id, r]));
  const up = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.4 - TRAY_Y, 0.12), trayMat);
  up.position.set(byId["NET-02"].x, (4.4 + TRAY_Y) / 2, byId["NET-02"].z);
  scene.add(up);

  // ---------- Lalu lintas data (bola cahaya) ----------
  function route(a, b) {
    const pts = [a.top, a.tray];
    if (a.s !== b.s) pts.push(new THREE.Vector3(a.x, TRAY_Y, CROSS_Z), new THREE.Vector3(b.x, TRAY_Y, CROSS_Z));
    pts.push(b.tray, b.top);
    return pts;
  }
  function makePath(points) {
    const lens = [0];
    for (let i = 1; i < points.length; i++) lens.push(lens[i - 1] + points[i].distanceTo(points[i - 1]));
    return { points, lens, total: lens[lens.length - 1] };
  }
  function pointAt(path, d, out) {
    const { points, lens } = path;
    d = Math.max(0, Math.min(d, path.total));
    let i = 1;
    while (i < lens.length - 1 && lens[i] < d) i++;
    const seg = lens[i] - lens[i - 1] || 1;
    return out.copy(points[i - 1]).lerp(points[i], (d - lens[i - 1]) / seg);
  }
  const pulseGeo = new THREE.SphereGeometry(0.045, 10, 8);
  const pulses = [];
  function addPulse(points, color, tags, speed = 1.4, src = []) {
    const mesh = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color }));
    mesh.visible = false;
    scene.add(mesh);
    const path = makePath(points);
    pulses.push({ mesh, path, tags, speed, src, d: Math.random() * path.total, reverse: Math.random() < 0.5 });
  }
  const spine = byId["NET-01"], border = byId["NET-02"], ctrl = byId["CTRL-01"];
  for (const r of racks) {
    if (r.type === "network") continue;
    addPulse(route(r, spine), 0x38bdf8, ["data", r.type, "network"], 1.4, [r.id, "NET-01"]);
    if (r !== ctrl) addPulse(route(ctrl, r), 0xc084fc, ["controller"], 1.1, ["CTRL-01", r.id, "NET-01"]);
  }
  addPulse(route(border, spine), 0xfbbf24, ["network", "data"], 1.4, ["NET-01", "NET-02"]);
  for (let i = 0; i < 3; i++) addPulse([border.top, border.tray, new THREE.Vector3(border.x, 4.4, border.z)], 0xfbbf24, ["network"], 0.9, ["NET-02"]);

  // Alur "membuat VM": pengguna → border → spine → controller → compute → storage
  const startPt = new THREE.Vector3(0, 1.4, 1.6);
  // Jalur bola cahaya dari titik awal melewati daftar rak berurutan
  function buildFlow(list, start) {
    const first = list[0];
    const pts = [start, new THREE.Vector3(start.x, TRAY_Y, start.z)];
    if (Math.abs(start.z - first.z) > 0.01 || Math.abs(start.x - first.x) > 0.01) {
      pts.push(new THREE.Vector3(start.x, TRAY_Y, CROSS_Z), new THREE.Vector3(first.x, TRAY_Y, CROSS_Z));
    }
    pts.push(first.tray, first.top);
    for (let i = 1; i < list.length; i++) pts.push(...route(list[i - 1], list[i]).slice(1));
    const path = makePath(pts);
    const marks = [];
    let k = 0;
    for (let i = 0; i < pts.length; i++) if (pts[i] === list[k]?.top) { marks.push({ d: path.lens[i], rack: list[k] }); k++; }
    return { path, marks };
  }
  const defaultFlow = buildFlow([border, spine, ctrl, byId["CMP-03"], byId["STO-02"]], startPt);
  const flowPath = defaultFlow.path, flowMarks = defaultFlow.marks;
  let oneShot = null; // alur sekali jalan dari aksi praktikum
  const flowBall = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const flowHalo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.3, depthWrite: false }));
  flowBall.add(flowHalo);
  flowBall.visible = false;
  scene.add(flowBall);
  let flowD = 0;

  // ---------- Laptop teknisi di rak (untuk praktikum) ----------
  let power = null; // null = semua menyala (sesi materi); objek {id: bool} = sesi praktikum
  // Laptop di rak laptop geser (sliding shelf 1U) yang terpasang di muka rak CTRL-01,
  // seperti teknisi data center yang menyambungkan laptop ke rak lewat kabel konsol.
  const host = byId["CTRL-01"];
  const SHELF_Y = 1.08, SHELF_OUT = 0.42;
  const DESK = new THREE.Vector3(host.x - host.s * (RACK_D / 2 + SHELF_OUT / 2), 0, host.z);
  const desk = new THREE.Group();
  desk.position.copy(DESK);
  desk.rotation.y = host.s > 0 ? -Math.PI / 2 : Math.PI / 2; // muka laptop menghadap lorong dingin
  scene.add(desk);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(RACK_W - 0.06, 0.025, SHELF_OUT + 0.05), mat(0x1f2937, { metalness: 0.6, roughness: 0.4 }));
  shelf.position.set(0, SHELF_Y, 0.02);
  shelf.castShadow = shelf.receiveShadow = true;
  desk.add(shelf);
  // Rel geser di kiri-kanan rak laptop
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, SHELF_OUT + 0.1), mat(0x9ca3af, { metalness: 0.7 }));
    rail.position.set(sx * (RACK_W / 2 - 0.04), SHELF_Y - 0.01, -0.03);
    desk.add(rail);
  }
  // Bibir depan rak laptop
  const lip = new THREE.Mesh(new THREE.BoxGeometry(RACK_W - 0.06, 0.05, 0.015), mat(0x111827));
  lip.position.set(0, SHELF_Y + 0.012, SHELF_OUT / 2 + 0.045);
  desk.add(lip);
  // Kabel konsol (biru) dari laptop ke switch di rak
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, SHELF_Y + 0.03, 0.0),
    new THREE.Vector3(0.3, SHELF_Y - 0.08, -0.12),
    new THREE.Vector3(0.26, SHELF_Y + 0.25, -0.2),
    new THREE.Vector3(0.22, RACK_H - 0.12, -SHELF_OUT / 2 - 0.02),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 24, 0.006, 6), mat(0x38bdf8));
  desk.add(cable);
  const laptop = new THREE.Group();
  laptop.position.set(0, SHELF_Y + 0.023, 0.04);
  laptop.scale.setScalar(0.92);
  desk.add(laptop);
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.32), mat(0x374151, { metalness: 0.5 }));
  laptop.add(lapBase);
  const lapLid = new THREE.Group();
  lapLid.position.set(0, 0.01, -0.16);
  lapLid.rotation.x = -0.25;
  laptop.add(lapLid);
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.012), mat(0x374151, { metalness: 0.5 }));
  lidBack.position.y = 0.15;
  lapLid.add(lidBack);
  const scrCanvas = document.createElement("canvas");
  scrCanvas.width = 512;
  scrCanvas.height = 320;
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.27), new THREE.MeshBasicMaterial({ map: scrTex }));
  screen.position.set(0, 0.15, 0.007);
  lapLid.add(screen);
  function drawScreen(lines = []) {
    const c = scrCanvas.getContext("2d");
    c.fillStyle = "#0f172a";
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = "#0891b2";
    c.fillRect(0, 0, 512, 40);
    c.fillStyle = "#fff";
    c.font = "bold 22px system-ui, sans-serif";
    c.fillText("☁ Konsol Cloud Simulasi", 14, 28);
    c.font = "18px ui-monospace, monospace";
    (lines.length ? lines : ["Klik laptop untuk", "mulai praktikum."]).slice(0, 9).forEach((l, i) => {
      c.fillStyle = i === 0 ? "#67e8f9" : "#cbd5e1";
      c.fillText(String(l).slice(0, 40), 16, 76 + i * 27);
    });
    scrTex.needsUpdate = true;
  }
  drawScreen();
  const lapHit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
  lapHit.position.set(0, 0.15, -0.05);
  laptop.add(lapHit);
  const LAPTOP = { id: "LAPTOP", laptop: true };
  lapHit.userData.rack = LAPTOP;
  screen.userData.rack = LAPTOP;
  clickables.push(lapHit, screen);
  // Penanda melayang di atas laptop saat sesi praktikum
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  marker.rotation.x = Math.PI;
  marker.position.set(DESK.x, 1.7, DESK.z);
  marker.visible = false;
  scene.add(marker);
  const lapTag = makeNameTag("💻 Klik laptop untuk praktikum", { bg: "rgba(8,145,178,.92)" });
  lapTag.scale.multiplyScalar(0.75);
  lapTag.position.set(DESK.x - host.s * 0.1, 2.0, DESK.z);
  lapTag.visible = false;
  scene.add(lapTag);

  // ---------- Guru & mahasiswa ----------
  const teacher = makeCharacter({ skin: SKIN[0], shirt: 0x2f6fde, hair: 0x3a3f58, pants: 0x222831, hijab: true, outfit: "blazer", glasses: true, scale: 1.08 });
  const HOME = { pos: new THREE.Vector3(-3.1, 0, -5.5), rot: 0.5 };
  teacher.position.copy(HOME.pos);
  teacher.rotation.y = HOME.rot;
  scene.add(teacher);
  let tTarget = { pos: HOME.pos.clone(), rot: HOME.rot, point: null };

  const seats = [];
  let k = 0;
  for (const z of [1.2, 2.5])
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      const hijab = k % 3 === 1;
      const npc = makeCharacter({ skin: SKIN[k % SKIN.length], shirt: SHIRT[k % SHIRT.length], hair: hijab ? HIJAB[k % HIJAB.length] : HAIR[k % HAIR.length], hijab, scale: 0.82 });
      const pos = new THREE.Vector3(x + (z > 2 ? 0.25 : 0), 0, z);
      npc.position.copy(pos);
      npc.rotation.y = Math.PI;
      // Kursi kosong: mahasiswa contoh disembunyikan, yang tampil hanya orang yang login
      npc.visible = false;
      scene.add(npc);
      seats.push({ pos, npc, person: null });
      k++;
    }
  const SEAT_ORDER = [5, 6, 4, 7, 1, 2, 0, 3];
  const people = new Map();

  // Avatar sendiri bisa berjalan di ruang server (rak & lorong panas tidak bisa dilewati)
  const rackZ1 = -4 + 5 * (RACK_W + 0.02) + RACK_W / 2 + 0.15;
  const walker = createWalker({
    bounds: { x0: -HALF + 0.3, x1: HALF - 0.3, z0: FRONT + 0.4, z1: BACK - 0.35 },
    obstacles: [
      { x0: ROW_X - RACK_D / 2 - 0.15, x1: HALF, z0: -4 - RACK_W / 2 - 0.15, z1: rackZ1 },
      { x0: -HALF, x1: -ROW_X + RACK_D / 2 + 0.15, z0: -4 - RACK_W / 2 - 0.15, z1: rackZ1 },
      { x0: DESK.x - 0.35, x1: DESK.x + 0.35, z0: DESK.z - 0.5, z1: DESK.z + 0.5 },
    ],
    door: { pos: new THREE.Vector3(-HALF, 0, EXIT_Z), normal: new THREE.Vector3(1, 0, 0) },
    onExit: () => onExit?.(),
  });
  function tagFor(p, text) {
    if (p.tag) { p.char.remove(p.tag); p.tag.material.map.dispose(); p.tag.material.dispose(); }
    p.tag = makeNameTag(text, p.self ? { bg: "rgba(47,111,222,.92)" } : { accent: "#5fe0a0" });
    p.tag.position.y = 2.3;
    p.char.add(p.tag);
  }

  // ---------- Kamera & interaksi ----------
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, drag = null;
  const el = renderer.domElement;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([...clickables, ...exitDoor.hits, floor], false)[0];
    if (hit?.object.userData.exit) return { exit: true };
    if (hit?.object === floor) return { floor: hit.point };
    return hit?.object.userData.rack || null;
  }
  // Mouse & touchpad: roda/cubit untuk zoom, geser dua jari kiri-kanan untuk memutar
  const gest = attachGestures(el, {
    onTurn(dx) {
      if (view === "walk" && walker.active) walker.turn(-dx * 0.006);
      else tYaw = view === "orbit" ? tYaw - dx * 0.004 : THREE.MathUtils.clamp(tYaw - dx * 0.003, -0.7, 0.7);
    },
  });
  let baseFov = 50;
  el.addEventListener("pointerdown", (e) => (drag = { x: e.clientX, y: e.clientY, lastX: e.clientX, yaw: tYaw, pitch: tPitch, moved: false }));
  el.addEventListener("pointerup", (e) => {
    if (drag && !drag.moved) {
      const r = pick(e);
      if (r?.exit) {
        if (walker.canWalk) { walker.walkToDoor(); goWalk(); } else onExit?.();
      } else if (r?.floor) {
        if (walker.canWalk) { walker.walkTo(r.floor); goWalk(); }
      } else if (r?.laptop) onLaptopClick?.();
      else if (r) { r.glowUntil = performance.now() + 900; onRackClick?.(r); }
    }
  });
  window.addEventListener("pointerup", () => (drag = null));
  function goWalk() {
    if (view !== "walk") { view = "walk"; tYaw = tPitch = 0; onViewChange?.(); }
  }
  const isShown = () => running && container.offsetParent !== null;
  window.addEventListener("keydown", (e) => {
    if (!isShown()) return;
    if (walker.key(e, true, true)) { e.preventDefault(); goWalk(); }
  });
  window.addEventListener("keyup", (e) => walker.key(e, false));
  window.addEventListener("pointermove", (e) => {
    if (!running) return;
    if (!drag) {
      if (e.target === el) {
        const r = pick(e);
        exitDoor.setHover(!!r?.exit);
        el.style.cursor = r && !r.floor ? "pointer" : "grab";
      }
      return;
    }
    if (gest.pinching) { drag.moved = true; return; }
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
    if (view === "walk" && walker.active) {
      // Seret ke kiri/kanan memutar badan avatar
      walker.turn(-(e.clientX - drag.lastX) * 0.008);
      drag.lastX = e.clientX;
      return;
    }
    tYaw = view === "orbit" ? drag.yaw - (e.clientX - drag.x) * 0.006 : THREE.MathUtils.clamp(drag.yaw - (e.clientX - drag.x) * 0.004, -0.7, 0.7);
    tPitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * 0.003, -0.25, 0.35);
  });

  let spin = 0; // -1/0/1 saat tombol putar ditahan
  let talkingUntil = 0, handUp = -1, cheerUntil = 0, running = true;
  let view = "board"; // "board" | "class" (seluruh ruangan) | "rack" (rak yang dibahas)
  let focus = null; // jenis rak yang sedang dibahas, "overview", "flow", atau null
  const rackCam = { pos: new THREE.Vector3(0, 3, 4), look: new THREE.Vector3(0, 1.2, -2) };

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    baseFov = w / h < 1 ? 62 : 50;
    camera.fov = baseFov / gest.zoom;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function focusRacks() {
    if (!focus || focus === "overview" || focus === "flow") return [];
    return racks.filter((r) => r.type === focus);
  }
  // Kamera fokus ke deretan yang paling banyak berisi rak jenis ini
  function mainSide(list) {
    const left = list.filter((r) => r.s < 0).length;
    return left >= list.length - left ? -1 : 1;
  }

  let practice = false;
  function updateFocusTargets() {
    if (practice) {
      tTarget = { pos: new THREE.Vector3(2.75, 0, -5.05), rot: -1.25, point: null };
      return;
    }
    if (focus === "support") {
      // Kamera di belakang ruang server, memandang ruang pendingin lewat dinding kaca
      tTarget = { pos: new THREE.Vector3(-1.4, 0, BACK - 1.0), rot: 0.5, point: null };
      rackCam.pos.set(0.5, 2.6, BACK - 4.4);
      rackCam.look.set(0, 1.5, BACK + 2.4);
      return;
    }
    const list = focusRacks();
    if (!list.length) {
      tTarget = { pos: HOME.pos.clone(), rot: HOME.rot, point: null };
      rackCam.pos.set(0, 4.2, 6.4);
      rackCam.look.set(0, 1.0, -2.4);
      return;
    }
    const s = mainSide(list);
    const row = list.filter((r) => r.s === s);
    const zc = row.reduce((a, r) => a + r.z, 0) / row.length;
    const zMin = Math.min(...row.map((r) => r.z));
    // Guru berdiri di ujung depan deretan rak (di luar pandangan kamera ke rak)
    tTarget = { pos: new THREE.Vector3(s * 1.9, 0, zMin - 1.2), rot: s * 0.6, point: s };
    const span = row.length * RACK_W;
    rackCam.pos.set(-s * 1.3, 2.2, Math.min(zc + 2.4 + span * 0.35, 0.6));
    rackCam.look.set(s * 2.1, 1.15, zc - 0.3);
  }
  updateFocusTargets();

  const camTarget = new THREE.Vector3(), lookTarget = new THREE.Vector3(), curLook = new THREE.Vector3(0, BY, BZ);
  camera.position.set(0, 4, 6);
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();

  function tick() {
    requestAnimationFrame(tick);
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const now = performance.now();

    if (spin) tYaw += spin * dt * 1.3;
    yaw += (tYaw - yaw) * 0.08;
    pitch += (tPitch - pitch) * 0.08;
    const selfWalking = walker.update(dt, t);
    if (view === "walk" && selfWalking) {
      walker.camera(camTarget, lookTarget);
    } else if (view === "board") {
      const tanV = Math.tan(THREE.MathUtils.degToRad(baseFov / 2));
      const dist = Math.max((BH + 0.4) / 2 / tanV, (BW + 0.4) / 2 / (tanV * camera.aspect));
      camTarget.set(yaw * 1.1, BY + pitch * 1.5, Math.min(BZ + dist, 3));
      lookTarget.set(yaw * 4.6, BY + pitch * 1.5, BZ);
    } else if (view === "laptop") {
      camTarget.set(0.5 + yaw * 3, 1.8 + pitch * 2, -2.75);
      lookTarget.set(DESK.x, 1.15, DESK.z - 0.35);
    } else if (view === "orbit") {
      // Kamera mengelilingi kedua ruangan (ruang server + ruang pendingin) 360°
      const cz = (FRONT + COOL_BACK) / 2;
      camTarget.set(Math.sin(yaw) * (HALF - 0.5), 3.8 + pitch * 2, cz + Math.cos(yaw) * ((COOL_BACK - FRONT) / 2 - 0.5));
      lookTarget.set(0, 1.0, cz);
    } else if (view === "hotaisle") {
      // Memandang lorong panas tertutup kanan dari ujung belakangnya: pintu, atap, cerobong, saluran plafon
      camTarget.set(0.6 + yaw * 2.5, 3.1 + pitch * 2, 3.6);
      lookTarget.set(HA_X0 + HA_W / 2 + yaw * 1.5, 2.2, -1.6);
    } else if (view === "cooling") {
      camTarget.set(0.5 + yaw * 3, 2.6 + pitch * 2, BACK - 4.4);
      lookTarget.set(yaw * 2, 1.5, BACK + 2.4);
    } else if (view === "rack") {
      camTarget.copy(rackCam.pos).add(tmp.set(yaw * 2, pitch * 2, 0));
      lookTarget.copy(rackCam.look);
    } else {
      camTarget.set(Math.sin(yaw) * 3.4, 4.2 + pitch * 3, 7.3 - Math.abs(Math.sin(yaw)) * 0.8);
      lookTarget.set(0, 1.0, -2.2);
    }
    camera.position.lerp(camTarget, 0.08);
    curLook.lerp(lookTarget, 0.08);
    camera.lookAt(curLook);
    exitDoor.update(t);

    // LED berkedip
    for (const list of Object.values(ledMats))
      list.forEach((m, i) => {
        const on = Math.sin(t * (3 + i * 1.7) + i * 2.1) + Math.sin(t * (7.3 + i)) * 0.6 > -0.2;
        m.color.setHex(m.userData.base ?? (m.userData.base = m.color.getHex()));
        if (!on) m.color.multiplyScalar(0.2);
      });

    // Sorotan rak
    const pulse = 0.12 + Math.sin(t * 3) * 0.06;
    for (const r of racks) {
      const focused = focus === r.type;
      const flash = now < r.glowUntil;
      r.glow.material.opacity = flash ? 0.35 : focused ? pulse : focus === "overview" ? 0.05 : 0;
      r.edges.visible = focused || flash || (practice && r.busy);
    }

    for (const c of cracs) c.face.material.emissive?.setHex(focus === "support" || now < c.glowUntil ? 0x0e3a4a : 0x000000);

    // Bola cahaya
    for (const p of pulses) {
      let vis = focus === "flow" ? false : !focus || focus === "overview" ? p.tags[0] === "data" : p.tags.includes(focus);
      if (power) vis = p.src.every((id) => power[id]);
      p.mesh.visible = vis;
      if (!vis) continue;
      p.d = (p.d + dt * p.speed) % p.path.total;
      pointAt(p.path, p.reverse ? p.path.total - p.d : p.d, p.mesh.position);
    }
    flowBall.visible = focus === "flow" || !!oneShot;
    if (oneShot) {
      const before = oneShot.d;
      oneShot.d += dt * 2.2;
      for (const m of oneShot.marks) if (before < m.d && oneShot.d >= m.d) m.rack.glowUntil = now + 1800;
      pointAt(oneShot.path, oneShot.d, flowBall.position);
      if (oneShot.d > oneShot.path.total + 0.3) oneShot = oneShot.next || null;
    } else if (flowBall.visible) {
      const before = flowD;
      flowD += dt * 1.3;
      if (flowD > flowPath.total + 2) flowD = 0;
      for (const m of flowMarks) if (before < m.d && flowD >= m.d) m.rack.glowUntil = now + 1800;
      pointAt(flowPath, flowD, flowBall.position);
      flowHalo.scale.setScalar(1 + Math.sin(t * 8) * 0.2);
    }

    marker.position.y = 1.72 + Math.sin(t * 3) * 0.06;
    marker.rotation.y = t * 2;

    // Aliran udara pendingin
    const anyCrac = cracs.some((c) => c.on);
    const airOn = anyCrac && airLevel > 0;
    coldPts.visible = hotPts.visible = airOn;
    for (const c of cracs) for (const f of c.fans) f.rotation.y += c.on ? dt * 14 : 0;
    for (const f of chFans) f.rotation.y += dt * 10;
    if (airOn) {
      const show = focus === "support" || view === "hotaisle" || view === "cooling";
      const k = show ? 1 : 0.75;
      coldPts.material.opacity = hotPts.material.opacity = show ? 0.95 : 0.55;
      hotPts.material.size = view === "hotaisle" ? 0.07 : 0.045;
      const cp = coldPts.geometry.attributes.position.array;
      cold.forEach((p, i) => {
        p.y += p.vy * dt * k;
        // makin tinggi makin terhisap ke muka rak
        const side = p.x < 0 ? -1 : 1;
        if (p.y > 0.35) p.x += side * dt * k * (0.4 + p.y * 0.5);
        if (Math.abs(p.x) > 2.12 || p.y > 2.3) spawnCold(p);
        cp[i * 3] = p.x; cp[i * 3 + 1] = p.y; cp[i * 3 + 2] = p.z;
      });
      coldPts.geometry.attributes.position.needsUpdate = true;
      const hp = hotPts.geometry.attributes.position.array;
      hotAir.forEach((p, i) => {
        const ax = Math.abs(p.x);
        if (p.stage === 0) {
          // di dalam lorong panas tertutup: menjauh dari rak, naik ke atap, menuju cerobong
          p.x = p.s * Math.min(ax + dt * k * 0.45, HA_X1 - 0.08);
          p.y = Math.min(p.y + dt * k * 0.45, ROOF_Y - 0.06);
          p.z += (p.cz - p.z) * dt * k * (p.y > 1.6 ? 1.2 : 0.3);
          if (p.y > ROOF_Y - 0.25 && Math.abs(p.z - p.cz) < 0.4) p.stage = 1;
        } else if (p.stage === 1) {
          // naik lewat cerobong
          p.x = p.s * (ax + (DUCT_X - ax) * dt * 2);
          p.y += dt * k * 1.1;
          if (p.y > DUCT_Y0 + 0.2) p.stage = 2;
        } else {
          // saluran balik di plafon: mengalir ke ruang pendingin
          p.y += ((DUCT_Y0 + DUCT_Y1) / 2 + Math.sin(p.z * 3 + ax * 5) * 0.12 - p.y) * dt * 2;
          p.z += dt * k * 1.5;
        }
        if (p.z > BACK - 0.1) spawnHot(p);
        hp[i * 3] = p.x; hp[i * 3 + 1] = p.y; hp[i * 3 + 2] = p.z;
      });
      hotPts.geometry.attributes.position.needsUpdate = true;
    }

    // Guru berjalan ke rak yang dibahas
    const tu = teacher.userData;
    tmp.copy(tTarget.pos).sub(teacher.position);
    tmp.y = 0;
    const dist = tmp.length();
    const walking = dist > 0.06;
    if (walking) {
      tmp.normalize();
      teacher.position.addScaledVector(tmp, Math.min(dist, dt * 1.7));
      teacher.rotation.y = angleLerp(teacher.rotation.y, Math.atan2(tmp.x, tmp.z), 0.15);
      animateWalk(teacher, t, 1);
      tu.mouth.scale.y = 1;
    } else {
      animateWalk(teacher, t, 0);
      const talking = now < talkingUntil;
      teacher.rotation.y = angleLerp(teacher.rotation.y, tTarget.rot + (talking ? Math.sin(t * 0.5) * 0.25 : 0), 0.08);
      tu.body.position.y = Math.sin(t * 2) * 0.015;
      tu.head.rotation.y = Math.sin(t * 0.7) * 0.35;
      tu.head.rotation.x = talking ? Math.sin(t * 6) * 0.06 : 0;
      tu.mouth.scale.y = talking ? 1 + Math.abs(Math.sin(t * 14)) * 4 : 1;
      if (tTarget.point != null && focus !== "flow") {
        // Menunjuk ke rak
        tu.arms[1].rotation.x = -1.35 + Math.sin(t * 2) * 0.08;
        tu.arms[1].rotation.z = 0.25;
      } else {
        tu.arms[1].rotation.x = talking ? -0.6 + Math.sin(t * 3) * 0.5 : -0.1;
        tu.arms[1].rotation.z = talking ? 0.4 : 0.12;
      }
      tu.arms[0].rotation.x = talking ? Math.sin(t * 2.3) * 0.25 : 0;
    }

    // Mahasiswa menghadap guru
    const cheering = now < cheerUntil;
    seats.forEach((seat, i) => {
      if (seat.person?.free) return;
      const s = seat.person ? seat.person.char : seat.npc;
      const u = s.userData;
      const waving = seat.person && now < seat.person.waveUntil;
      const face = Math.atan2(teacher.position.x - seat.pos.x, teacher.position.z - seat.pos.z);
      s.rotation.y = angleLerp(s.rotation.y, face, 0.05);
      u.body.position.y = cheering ? Math.abs(Math.sin(t * 8 + i)) * 0.25 : Math.sin(t * 1.5 + u.phase) * 0.01;
      u.head.rotation.y = Math.sin(t * 0.6 + u.phase) * 0.25;
      u.head.rotation.x = Math.sin(t * 0.9 + u.phase) * 0.08;
      const raise = (i === handUp && !seat.person) || cheering || waving;
      u.arms[1].rotation.z += ((raise ? 2.75 : 0.12) - u.arms[1].rotation.z) * 0.15;
      const wiggle = waving ? Math.sin(t * 10) * 0.35 : i === handUp ? Math.sin(t * 6) * 0.15 : 0;
      u.arms[1].rotation.x += (wiggle - u.arms[1].rotation.x) * 0.3;
      u.arms[0].rotation.z += ((cheering ? -2.75 : -0.12) - u.arms[0].rotation.z) * 0.15;
    });

    gest.apply(camera, baseFov);
    renderer.render(scene, camera);
  }
  tick();

  return {
    kind: "datacenter",
    pause() { running = false; },
    resume() { running = true; resize(); },
    setBoardContent({ title, label, color, html }) {
      const blocks = parseBlocks(html);
      boardInfo = { title, label, color, layout: layoutBoard(blocks), page: 0, theme: "screen" };
      drawBoard(boardCanvas, boardInfo);
      boardTex.needsUpdate = true;
      return boardInfo.layout.pages.length;
    },
    setBoardPage(i) {
      if (!boardInfo) return;
      boardInfo.page = i;
      drawBoard(boardCanvas, boardInfo);
      boardTex.needsUpdate = true;
    },
    getBoardImage() { return boardCanvas.toDataURL("image/png"); },
    setView(v) { view = v; tYaw = tPitch = 0; gest.reset(); if (v === "orbit") yaw = tYaw = Math.PI - 0.5; },
    spin(d) { spin = d; },
    hold(k, on) { walker.hold(k, on); if (on && walker.canWalk) goWalk(); },
    sit() { walker.sit(); if (view === "walk") view = "board"; },
    getView() { return view; },
    talk(ms) { talkingUntil = performance.now() + ms; },
    stopTalk() { talkingUntil = 0; },
    raiseHand(on) {
      const free = seats.map((s, i) => (s.person ? -1 : i)).filter((i) => i >= 0);
      handUp = on && free.length ? free[Math.floor(Math.random() * free.length)] : -1;
    },
    cheer() { handUp = -1; cheerUntil = performance.now() + 2200; },

    // focus: jenis rak yang dibahas materi ini ("compute", "storage", "network",
    // "controller"), "overview", "flow", atau null.
    // locks: {jenis: "Materi N"} untuk rak yang belum boleh dibuka.
    // Sesi praktikum: rak mengikuti kondisi simulasi cloud (menyala/mati, jumlah instans).
    setPractice(st) {
      practice = !!st;
      marker.visible = lapTag.visible = practice;
      if (!st) {
        power = null;
        repaintFaces(null);
        for (const c of cracs) if (!c.on) { c.on = true; c.face.material.map = cracTex.on; }
        drawBms();
        for (const r of racks) { r.ledGroup.visible = true; r.busy = false; if (r.sub !== r.baseSub) { r.sub = r.baseSub; paintLabel(r); } }
        updateFocusTargets();
        return;
      }
      focus = null;
      power = st.dc;
      repaintFaces(st.cables || null);
      const netState = analyze(st.cables || defaultCables(), st.dc);
      for (const c of cracs) {
        const on = !!power[c.id];
        if (on !== c.on) { c.on = on; c.face.material.map = on ? cracTex.on : cracTex.off; }
      }
      drawBms();
      for (const r of racks) {
        const off = !power[r.id];
        let sub = r.baseSub;
        if (r.type === "compute") {
          const n = st.instances.filter((i) => i.host === r.id && (i.state === "running" || i.state === "pending")).length;
          r.busy = n > 0;
          if (n) sub = `${n} instans EC2`;
        } else if (r.type === "storage") {
          const n = st.volumes.filter((v) => v.node === r.id).length;
          r.busy = n > 0;
          if (n) sub = `${n} volume EBS`;
        }
        const link = netState.racks[r.id];
        if (!off && link && !link.fabric) { sub = "⚠ Terputus"; r.busy = false; }
        r.overlay.visible = off;
        r.ledGroup.visible = !off;
        const lockText = off ? "⏻ MATI" : "";
        if (off !== r.locked || lockText !== r.lockText || sub !== r.sub) {
          r.locked = off;
          r.lockText = lockText;
          r.sub = sub;
          paintLabel(r);
        }
      }
      drawScreen(st.log.slice(0, 8).map((l) => l.text));
      updateFocusTargets();
    },
    // Bola cahaya sekali jalan dari laptop melewati rak-rak (aksi di konsol).
    flowOnce(ids) {
      const list = ids.map((id) => byId[id]).filter(Boolean);
      if (!list.length) return;
      const f = buildFlow(list, new THREE.Vector3(DESK.x, SHELF_Y + 0.1, DESK.z));
      const shot = { ...f, d: 0 };
      if (oneShot) { let q = oneShot; while (q.next) q = q.next; q.next = shot; } else oneShot = shot;
    },
    setRacks({ focus: f = null, locks = {} } = {}) {
      focus = f;
      for (const r of racks) {
        const lockText = locks[r.type] || "";
        const locked = !!lockText;
        r.overlay.visible = locked;
        if (locked !== r.locked || lockText !== r.lockText) {
          r.locked = locked;
          r.lockText = lockText;
          paintLabel(r);
        }
      }
      flowD = 0;
      updateFocusTargets();
    },
    hasFocusRacks() { return focusRacks().length > 0 || focus === "flow" || focus === "support"; },

    setPeople(list) {
      const ids = new Set(list.slice(0, SEAT_ORDER.length).map((p) => p.id));
      for (const [id, p] of people) {
        if (!ids.has(id)) {
          scene.remove(p.char);
          if (p.self) walker.attach(null);
          p.seat.person = null;
          p.seat.npc.visible = false;
          people.delete(id);
        }
      }
      for (const info of list.slice(0, SEAT_ORDER.length)) {
        let p = people.get(info.id);
        if (!p) {
          const seat = SEAT_ORDER.map((i) => seats[i]).find((s) => !s.person);
          if (!seat) break;
          const char = makeCharacter({ ...lookFromId(info.look || info.id), scale: 0.82 });
          char.position.copy(seat.pos);
          char.rotation.y = seat.npc.rotation.y;
          scene.add(char);
          seat.npc.visible = false;
          p = { char, seat, name: "", self: !!info.self, waveUntil: 0, sayTimer: 0 };
          seat.person = p;
          people.set(info.id, p);
          if (p.self) walker.attach(p);
        }
        if (p.name !== info.name) {
          p.name = info.name;
          tagFor(p, info.self ? `${info.name} (kamu)` : info.name);
        }
      }
      if (handUp >= 0 && seats[handUp].person) handUp = -1;
    },
    wave(id) {
      const p = people.get(id);
      if (p) p.waveUntil = performance.now() + 2500;
    },
    say(id, text) {
      const p = people.get(id);
      if (!p) return;
      const short = text.length > 40 ? text.slice(0, 38) + "…" : text;
      tagFor(p, `${p.name}: ${short}`);
      clearTimeout(p.sayTimer);
      p.sayTimer = setTimeout(() => tagFor(p, p.self ? `${p.name} (kamu)` : p.name), 5000);
    },
  };
}
