// Perlengkapan 3D lab Kecerdasan Buatan di dalam ruang kelas: rak klaster GPU
// (lampu berkedip saat "melatih model"), robot inspeksi kecil, dan meja praktik
// dengan 2 workstation + laptop yang membuka AI Workbench.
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
// Layar workstation: grafik loss menurun / scatter plot kecil
function chartTex(kind) {
  return canvasTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(20, h - 20); ctx.lineTo(w - 10, h - 20); ctx.stroke();
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 14px system-ui";
    ctx.fillText(kind === "loss" ? "training loss" : "k-NN", 28, 22);
    if (kind === "loss") {
      ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const x = 22 + i * 5.5, y = h - 24 - 110 * Math.exp(-i / 8) - Math.sin(i) * 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    } else {
      const cols = ["#22c55e", "#ef4444", "#f59e0b"];
      let seed = 3;
      const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      cols.forEach((c, k) => { ctx.fillStyle = c; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(50 + k * 65 + r() * 50, 40 + r() * 90, 4, 0, 7); ctx.fill(); } });
    }
  });
}

export const RACK = { x: 6.25, z: 1.0 };
export const BENCH = { x: 5.95, z: 4.1 };

export function addAiLab(scene) {
  const hits = [];
  const leds = [];
  // ---------- Rak klaster GPU (menghadap -x, ke arah kelas) ----------
  const rack = new THREE.Group();
  rack.position.set(RACK.x, 0, RACK.z);
  rack.rotation.y = -Math.PI / 2;
  scene.add(rack);
  const RW = 0.9, RD = 0.8, RH = 2.1;
  const shell = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, RD), mat(0x111827, { metalness: 0.5, roughness: 0.45 }));
  shell.position.y = RH / 2;
  shell.castShadow = true;
  rack.add(shell);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), new THREE.MeshBasicMaterial({ map: labelTex("KLASTER GPU", "#be185d", "#fff", 384, 80, 40) }));
  sign.position.set(0, RH + 0.18, RD / 2);
  rack.add(sign);
  for (let u = 0; u < 6; u++) {
    const y = 0.3 + u * 0.28;
    const node = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.08, 0.22, 0.02), mat(0x1f2937, { metalness: 0.6, roughness: 0.4 }));
    node.position.set(0, y, RD / 2 + 0.005);
    rack.add(node);
    // kisi ventilasi + 8 lampu GPU per server
    const grill = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), mat(0x0b0f16));
    grill.position.set(-0.13, y, RD / 2 + 0.017);
    rack.add(grill);
    for (let g = 0; g < 8; g++) {
      const lm = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.006), lm);
      led.position.set(0.14 + (g % 4) * 0.055, y + (g < 4 ? 0.04 : -0.04), RD / 2 + 0.02);
      rack.add(led);
      leds.push({ mat: lm, phase: Math.random() * 10, speed: 4 + Math.random() * 8 });
    }
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.05), new THREE.MeshBasicMaterial({ map: labelTex(`GPU${u + 1}`, "#0b1220", "#f9a8d4", 128, 56, 30) }));
    lab.position.set(-0.36, y + 0.07, RD / 2 + 0.018);
    rack.add(lab);
  }

  // ---------- Meja praktik: 2 workstation + laptop ----------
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
  ["loss", "knn"].forEach((kind, i) => {
    const x = -0.85 + i * 0.75;
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.03), mat(0x111827));
    mon.position.set(x, 1.1, -0.22);
    bench.add(mon);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), new THREE.MeshBasicMaterial({ map: chartTex(kind) }));
    scr.position.set(x, 1.1, -0.204);
    scr.userData.laptop = true;
    bench.add(scr);
    hits.push(scr);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.05), mat(0x374151));
    st.position.set(x, 0.86, -0.24);
    bench.add(st);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.1), mat(0x1f2937));
    kb.position.set(x, 0.795, 0.02);
    bench.add(kb);
  });
  // Laptop (membuka AI Workbench)
  const lap = new THREE.Group();
  lap.position.set(0.95, 0.79, 0.12);
  lap.rotation.y = -0.3;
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
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.25), new THREE.MeshBasicMaterial({ map: labelTex("🤖 AI Workbench", "#be185d", "#fff", 320, 200, 30) }));
  screen.position.set(0, 0.14, 0.009);
  lid.add(screen);
  const lapHit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
  lapHit.position.y = 0.14;
  lap.add(lapHit);
  for (const m of [screen, lapHit, base]) { m.userData.laptop = true; hits.push(m); }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  marker.rotation.x = Math.PI;
  marker.position.set(0.95, 1.35, 0.12);
  bench.add(marker);

  // ---------- Robot inspeksi kecil (berpatroli di depan rak) ----------
  const robot = new THREE.Group();
  const rbody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.42), mat(0xf59e0b, { roughness: 0.5 }));
  rbody.position.y = 0.2;
  robot.add(rbody);
  for (const sx of [-0.19, 0.19]) for (const sz of [-0.14, 0.14]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14), mat(0x111827));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(sx, 0.07, sz);
    robot.add(wheel);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35), mat(0x6b7280));
  mast.position.y = 0.48;
  robot.add(mast);
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), mat(0x1f2937));
  cam.position.y = 0.68;
  robot.add(cam);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), eyeM);
  eye.position.set(0, 0.68, 0.051);
  robot.add(eye);
  robot.position.set(5.1, 0, 2.2);
  scene.add(robot);

  let practice = null;
  return {
    hits,
    obstacles: [
      { x0: RACK.x - RD / 2 - 0.15, x1: 7, z0: RACK.z - RW / 2 - 0.15, z1: RACK.z + RW / 2 + 0.15 },
      { x0: BENCH.x - 0.55, x1: 7, z0: BENCH.z - 1.4, z1: BENCH.z + 1.4 },
      { x0: 4.7, x1: 5.5, z0: 0.2, z1: 2.6 }, // jalur patroli robot
    ],
    views: {
      laptop: { cam: [3.3, 2.3, 4.9], look: [6.0, 1.0, 2.6], yaw: 2 },
      rack: { cam: [2.7, 1.9, 2.1], look: [6.2, 1.2, 1.3], yaw: 1.5 },
    },
    setPractice(state) { practice = state; marker.visible = !!state; },
    update(t) {
      // GPU lebih sibuk saat sesi praktikum
      const busy = practice ? 0.35 : 0.75;
      for (const l of leds) {
        const on = Math.sin(t * l.speed + l.phase) > busy;
        l.mat.color.setHex(on ? 0xf472b6 : 0x3b1d33);
      }
      robot.position.z = 1.4 + Math.sin(t * 0.4) * 0.9;
      robot.rotation.y = Math.cos(t * 0.4) > 0 ? 0 : Math.PI;
      eyeM.color.setHex(Math.sin(t * 3) > 0 ? 0x38bdf8 : 0x0ea5e9);
      marker.position.y = 1.35 + Math.sin(t * 3) * 0.05;
      marker.rotation.y = t * 2;
    },
  };
}
