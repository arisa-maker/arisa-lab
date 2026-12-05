// Perlengkapan 3D lab jaringan di dalam ruang kelas: rak berisi 3 router + 2 switch
// (lampu port mengikuti status simulasi) dan meja praktik berisi 4 PC + laptop.
import * as THREE from "../vendor/three.module.min.js";
import { mat } from "./characters.js";
import { INVENTORY, portKind } from "./netsim.js";
import { drawDevice, svgUrl } from "./nethw.js";

// Gambar panel perangkat sebenarnya (SVG) -> tekstur 3D
function svgTex(svg, w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const img = new Image();
  img.onload = () => { c.getContext("2d").drawImage(img, 0, 0, w, h); t.needsUpdate = true; };
  img.src = svgUrl(svg);
  return t;
}

function labelTex(text, bg = "#0f172a", fg = "#e2e8f0", w = 256, hgt = 64, font = 30) {
  const c = document.createElement("canvas");
  c.width = w; c.height = hgt;
  const ctx = c.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, hgt);
  ctx.fillStyle = fg;
  ctx.font = `bold ${font}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, hgt / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const RACK = { x: 6.25, z: 1.0 };
export const BENCH = { x: 5.95, z: 4.1 };

export function addNetworkLab(scene) {
  const hits = [];
  const leds = []; // {dev, port, mat}
  // ---------- Rak jaringan (menghadap -x, ke arah kelas) ----------
  const rack = new THREE.Group();
  rack.position.set(RACK.x, 0, RACK.z);
  rack.rotation.y = -Math.PI / 2;
  scene.add(rack);
  const frameM = mat(0x1f2937, { metalness: 0.5, roughness: 0.5 });
  const RW = 0.9, RD = 0.7, RH = 2.1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, RH, 0.05), frameM);
    post.position.set((sx * RW) / 2, RH / 2, (sz * RD) / 2);
    rack.add(post);
  }
  for (const y of [0.04, RH]) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(RW + 0.05, 0.05, RD + 0.05), frameM);
    top.position.y = y;
    rack.add(top);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), new THREE.MeshBasicMaterial({ map: labelTex("RAK JARINGAN", "#0369a1", "#fff", 384, 80, 40) }));
  sign.position.set(0, RH + 0.18, RD / 2);
  rack.add(sign);
  const order = ["R1", "R2", "R3", "SW1", "SW2"];
  const devY = { R1: 1.8, R2: 1.6, R3: 1.4, SW1: 1.08, SW2: 0.96 };
  for (const id of order) {
    const type = INVENTORY[id].type;
    const draw = drawDevice(id, type);
    const FW = RW - 0.06, FH = type === "router" ? FW * (draw.h / draw.w) : FW * (draw.h / draw.w);
    const g = new THREE.Group();
    g.position.set(0, devY[id], 0);
    rack.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(FW, FH, RD - 0.1), mat(type === "router" ? 0x3a4049 : 0x2f5d8a, { metalness: 0.4, roughness: 0.5 }));
    body.userData.netdev = id;
    g.add(body);
    hits.push(body);
    // panel dengan gambar perangkat asli (Cisco 1941 / Catalyst 2960)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshBasicMaterial({ map: svgTex(draw.svg, 1024, Math.round(1024 * draw.h / draw.w)) }));
    face.position.z = (RD - 0.1) / 2 + 0.002;
    face.userData.netdev = id;
    g.add(face);
    hits.push(face);
    // lampu link tepat di atas tiap port pada gambar
    for (const p of INVENTORY[id].ports) {
      const q = draw.ports[p];
      if (!q || portKind(p) === "console") continue;
      const lm = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.004), lm);
      led.position.set(((q.x + q.w / 2) / draw.w - 0.5) * FW, (0.5 - (q.y - 5) / draw.h) * FH, face.position.z + 0.003);
      g.add(led);
      leds.push({ dev: id, port: p, mat: lm, phase: Math.random() * 6 });
    }
  }
  // patch kabel menggantung di sisi rak
  const cableM = mat(0x2563eb);
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0), cableM);
    c.position.set(RW / 2 - 0.06 - i * 0.02, 1.3, RD / 2 - 0.02);
    rack.add(c);
  }

  // ---------- Meja praktik: 4 PC + laptop ----------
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
  const pcs = ["PC1", "PC2", "PC3", "PC4"];
  pcs.forEach((id, i) => {
    const x = -0.95 + i * 0.55;
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.03), mat(0x111827));
    mon.position.set(x, 1.05, -0.22);
    bench.add(mon);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24), new THREE.MeshBasicMaterial({ map: labelTex(id, "#1e3a8a", "#bfdbfe", 200, 120, 46) }));
    scr.position.set(x, 1.05, -0.204);
    scr.userData.netdev = id;
    bench.add(scr);
    hits.push(scr);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), mat(0x374151));
    st.position.set(x, 0.86, -0.24);
    bench.add(st);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.1), mat(0x1f2937));
    kb.position.set(x, 0.795, 0.02);
    bench.add(kb);
    const lm = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), lm);
    led.position.set(x + 0.18, 0.93, -0.204);
    bench.add(led);
    leds.push({ dev: id, port: "Fa0", mat: lm, phase: Math.random() * 6 });
  });
  // Casing PC Dell OptiPlex di bawah meja + access point TP-Link di dinding + laptop WiFi
  pcs.forEach((id, i) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.34), mat(0x1f2125, { roughness: 0.6 }));
    tower.position.set(-0.95 + i * 0.55, 0.19, -0.12);
    bench.add(tower);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.34), new THREE.MeshBasicMaterial({ map: labelTex("DELL", "#2a2d33", "#e5e7eb", 96, 192, 22) }));
    front.position.set(-0.95 + i * 0.55, 0.19, 0.051);
    bench.add(front);
  });
  const ap = new THREE.Group();
  ap.position.set(-1.25, 2.3, -0.38);
  bench.add(ap);
  const apBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 32), mat(0xf8fafc, { roughness: 0.4 }));
  apBody.rotation.x = Math.PI / 2;
  ap.add(apBody);
  const apLogo = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshBasicMaterial({ map: labelTex("tp-link", "#f8fafc", "#0f766e", 128, 128, 26) }));
  apLogo.position.z = 0.021;
  ap.add(apLogo);
  const apLed = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const apL = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), apLed);
  apL.position.set(0, -0.06, 0.022);
  ap.add(apL);
  const lap1 = new THREE.Group();
  lap1.position.set(-1.05, 0.79, 0.18);
  lap1.rotation.y = 0.25;
  bench.add(lap1);
  lap1.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.24), mat(0x1f2125)));
  const l1lid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.012), mat(0x1f2125));
  l1lid.position.set(0, 0.11, -0.12);
  l1lid.rotation.x = -0.2;
  lap1.add(l1lid);
  const l1scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), new THREE.MeshBasicMaterial({ map: labelTex("📶 LAPTOP1", "#0b3b66", "#bfdbfe", 256, 160, 28) }));
  l1scr.position.set(0, 0.11, -0.112);
  l1scr.rotation.x = -0.2;
  l1scr.userData.netdev = "LAPTOP1";
  lap1.add(l1scr);
  hits.push(l1scr);
  leds.push({ dev: "LAPTOP1", port: "Wlan0", mat: apLed, phase: 0, ap: true });

  // Laptop (membuka Simulator Jaringan)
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
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.25), new THREE.MeshBasicMaterial({ map: labelTex("🔌 Simulator Jaringan", "#0369a1", "#fff", 320, 200, 26) }));
  screen.position.set(0, 0.14, 0.009);
  lid.add(screen);
  const lapHit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
  lapHit.position.y = 0.14;
  lap.add(lapHit);
  for (const m of [screen, lapHit, base]) { m.userData.laptop = true; hits.push(m); }
  // penanda laptop yang berkedip
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  marker.rotation.x = Math.PI;
  marker.position.set(0.95, 1.35, 0.12);
  bench.add(marker);

  let practice = null;
  const COLORS = { up: 0x22c55e, down: 0xf59e0b, nolink: 0x334155, bad: 0xef4444 };
  return {
    hits,
    obstacles: [
      { x0: RACK.x - RD / 2 - 0.15, x1: 7, z0: RACK.z - RW / 2 - 0.15, z1: RACK.z + RW / 2 + 0.15 },
      { x0: BENCH.x - 0.55, x1: 7, z0: BENCH.z - 1.4, z1: BENCH.z + 1.4 },
    ],
    laptopWorld: new THREE.Vector3(BENCH.x - 0.12, 0.9, BENCH.z + 0.95),
    views: {
      laptop: { cam: [3.3, 2.3, 4.9], look: [6.0, 1.0, 2.6], yaw: 2 },
      rack: { cam: [3.9, 1.75, 1.2], look: [6.3, 1.25, 1.0], yaw: 1.5 },
    },
    setPractice(state) { practice = state; marker.visible = !!state; },
    update(t) {
      const api = practice?.$;
      for (const l of leds) {
        let st = "nolink";
        if (api) st = api.portState(l.dev, l.port);
        if (l.ap) { l.mat.color.setHex(api && st === "up" ? (Math.sin(t * 6) > 0 ? 0x22c55e : 0x86efac) : 0x22c55e); continue; }
        const c = COLORS[st] ?? 0x334155;
        // lampu hijau berkedip seperti lalu lintas data
        const blink = st === "up" && Math.sin(t * 9 + l.phase) > 0.6 ? 0x86efac : c;
        l.mat.color.setHex(api ? blink : 0x334155);
      }
      marker.position.y = 1.35 + Math.sin(t * 3) * 0.05;
      marker.rotation.y = t * 2;
    },
  };
}
