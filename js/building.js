// Gedung 3D bergaya kantor perusahaan IT: lobi dengan resepsionis dan papan
// direktori, lalu lorong dengan ruang divisi berdinding kaca. Setiap mata kuliah
// adalah satu divisi; isi ruangannya terlihat dari lorong (rak server, meja
// programmer, ruang NOC, dsb.). Pengunjung menggerakkan avatarnya (klik/ketuk
// lantai, tombol panah, atau WASD) menuju pintu divisi.
import * as THREE from "../vendor/three.module.min.js";
import { mat, makeCharacter, makeNameTag, lookFromId, animateWalk, wrapText, SKIN, SHIRT, HAIR, HIJAB } from "./characters.js";

const HALF_W = 2.4; // setengah lebar lorong
const ROOM_W = 6; // lebar ruang divisi (sepanjang lorong)
const ROOM_D = 4.6; // kedalaman ruang divisi
const ROOM_GAP = 6.4; // jarak antarruang di satu sisi
const WALL_H = 3.6;
const LOBBY = 7; // panjang lobi

// Divisi bawaan untuk setiap mata kuliah. Bisa diganti lewat kolom
// `office: { division, kind }` di js/courses.js.
// kind: datacenter | programming | database | network | ai
const DIVISIONS = {
  "cloud-computing": { division: "Divisi Cloud & Data Center", kind: "datacenter" },
  "dasar-pemrograman": { division: "Divisi Software Development", kind: "programming" },
  "struktur-data": { division: "Divisi Software Engineering", kind: "programming" },
  "basis-data": { division: "Divisi Database (DBA)", kind: "database" },
  "pemrograman-web": { division: "Divisi Web Development", kind: "programming" },
  "jaringan-komputer": { division: "Network Operation Center", kind: "network" },
  "kecerdasan-buatan": { division: "Divisi AI & Data Science", kind: "ai" },
};
export const divisionOf = (c) => c.office || DIVISIONS[c.id] || { division: `Divisi ${c.title}`, kind: "programming" };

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
const box = (w, h, d, m) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = x.receiveShadow = true; return x; };

// Layar monitor dengan tampilan sesuai jenis ruangan
const SCREEN_CACHE = {};
function screenTex(kind, seed = 0) {
  const key = `${kind}-${seed % 3}`;
  if (SCREEN_CACHE[key]) return SCREEN_CACHE[key];
  const t = canvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = kind === "network" ? "#04121f" : "#0f172a";
    ctx.fillRect(0, 0, w, h);
    const col = ["#7dd3fc", "#86efac", "#fca5a5", "#fde68a", "#c4b5fd", "#f9a8d4"];
    if (kind === "programming" || kind === "database") {
      for (let i = 0; i < 11; i++) {
        let x = 10 + ((i * 7 + seed * 3) % 4) * 14;
        for (let j = 0; j < 3; j++) {
          const len = 18 + ((i * 13 + j * 29 + seed * 11) % 50);
          ctx.fillStyle = col[(i + j + seed) % col.length];
          ctx.fillRect(x, 10 + i * 13, len, 6);
          x += len + 8;
        }
      }
    } else if (kind === "network") {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, 90 + Math.sin(x / 18 + seed) * 30 + Math.sin(x / 5) * 6);
      ctx.stroke();
      ctx.fillStyle = "#22c55e";
      for (let i = 0; i < 6; i++) ctx.fillRect(14 + i * 40, 18, 28, 14);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(14 + (seed % 6) * 40, 18, 28, 14);
    } else if (kind === "ai") {
      const layers = [3, 5, 5, 2];
      const pts = layers.map((n, li) => Array.from({ length: n }, (_, k) => [30 + li * 65, 20 + ((k + 0.5) * (h - 40)) / n]));
      ctx.strokeStyle = "rgba(196,181,253,.5)";
      ctx.lineWidth = 1;
      for (let li = 0; li < pts.length - 1; li++) for (const a of pts[li]) for (const b of pts[li + 1]) { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
      ctx.fillStyle = "#f0abfc";
      for (const l of pts) for (const [x, y] of l) { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }
    } else {
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.fillText("● Semua rak normal", 14, 40);
      ctx.fillStyle = "#7dd3fc";
      for (let i = 0; i < 8; i++) ctx.fillRect(14 + i * 29, 150 - (30 + ((i * 37 + seed * 7) % 80)), 20, 30 + ((i * 37 + seed * 7) % 80));
    }
  });
  SCREEN_CACHE[key] = t;
  return t;
}

export function createBuilding(container, courses, { onNearDoor, onNearSpot, onEnter } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const rows = Math.ceil(courses.length / 2);
  const zStart = 7; // titik awal avatar (di lobi)
  const zCorr = zStart - LOBBY; // awal lorong
  const zEnd = zCorr - rows * ROOM_GAP - 1.5;
  const zBack = zStart + 3.5;
  const length = zBack - zEnd;
  const zMid = (zBack + zEnd) / 2;
  const LOBBY_W = HALF_W + 3.2; // lobi lebih lebar dari lorong

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe7ecf2);
  scene.fog = new THREE.Fog(0xe7ecf2, 20, 46);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8bfca, 1.55));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(3, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 40 });
  scene.add(sun);
  scene.add(sun.target);

  // ---------- Lantai, dinding, plafon ----------
  const floorTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#e4e2dd";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#cfccc5";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  const FW = LOBBY_W * 2 + 0.2;
  floorTex.repeat.set(FW / 1.2, length / 1.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FW, length), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = zMid;
  floor.receiveShadow = true;
  scene.add(floor);
  // Karpet lorong
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.6, zCorr - zEnd - 1), mat(0x334155));
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.005, (zCorr + zEnd) / 2);
  runner.receiveShadow = true;
  scene.add(runner);

  const wallMat = mat(0xf4f5f7);
  const ceilMat = mat(0xfafafa);
  // Plafon lorong + lobi
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(FW, length), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, WALL_H, zMid);
  scene.add(ceiling);
  for (let z = zBack - 1.5; z > zEnd + 1; z -= 3) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, WALL_H - 0.01, z);
    scene.add(lamp);
  }
  // Dinding samping lobi
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(zBack - zCorr, WALL_H), wallMat);
    w.position.set(s * LOBBY_W, WALL_H / 2, (zBack + zCorr) / 2);
    w.rotation.y = (-s * Math.PI) / 2;
    scene.add(w);
    // Dinding penutup antara lobi dan deretan ruang
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(LOBBY_W - HALF_W, WALL_H), wallMat);
    cap.position.set(s * (HALF_W + LOBBY_W) / 2, WALL_H / 2, zCorr);
    scene.add(cap);
  }
  // Dinding belakang lobi (pintu masuk kaca) dan dinding ujung lorong
  const entrance = new THREE.Mesh(new THREE.PlaneGeometry(LOBBY_W * 2, WALL_H), mat(0xdfe7ef));
  entrance.position.set(0, WALL_H / 2, zBack);
  entrance.rotation.y = Math.PI;
  scene.add(entrance);
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, WALL_H), mat(0x1e293b));
  endWall.position.set(0, WALL_H / 2, zEnd);
  scene.add(endWall);
  const endSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.05),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(1024, 256, (ctx, w, h) => {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "bold 84px system-ui, sans-serif";
        ctx.fillText("LANTAI TEKNOLOGI", w / 2, 120);
        ctx.fillStyle = "#93c5fd";
        ctx.font = "40px system-ui, sans-serif";
        ctx.fillText("Pilih divisi untuk mulai magang belajar", w / 2, 196);
      }),
    })
  );
  endSign.position.set(0, 2.1, zEnd + 0.02);
  scene.add(endSign);

  // ---------- Lobi ----------
  // Dinding logo di atas jalan masuk lorong
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_W * 2, 0.9),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(1024, 192, (ctx, w, h) => {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(0, h - 10, w, 10);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "bold 78px system-ui, sans-serif";
        ctx.fillText("🧪 VIRTUAL LAB · KANTOR TI", w / 2, 112);
        ctx.font = "34px system-ui, sans-serif";
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText("Belajar sambil magang di setiap divisi", w / 2, 164);
      }),
    })
  );
  logo.position.set(0, WALL_H - 0.45, zCorr + 0.01);
  scene.add(logo);
  // Ambang lorong (bingkai)
  const lintel = box(HALF_W * 2, 0.06, 0.2, mat(0x0f172a));
  lintel.position.set(0, WALL_H - 0.92, zCorr);
  scene.add(lintel);

  // ---------- Resepsionis (gaya beton + kayu, plafon bilah hitam) ----------
  const woodTex = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#b9824f";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y = Math.random() * h;
      ctx.strokeStyle = `rgba(${90 + Math.random() * 40},${50 + Math.random() * 25},20,${0.12 + Math.random() * 0.18})`;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 70 + i) * 4);
      ctx.stroke();
    }
  });
  const concreteTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#b9bcbf";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = 150 + Math.random() * 60;
      ctx.fillStyle = `rgba(${v},${v},${v + 4},0.35)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 });
  const concMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.9 });
  const blackMat = mat(0x111111, { roughness: 0.6 });

  // Dinding kiri lobi: panel beton + panel kayu tinggi dengan papan arah
  const RZ = zStart - 2.4; // pusat area resepsionis (sepanjang z)
  const concWall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, WALL_H), concMat);
  concWall.position.set(-LOBBY_W + 0.01, WALL_H / 2, RZ - 2.2);
  concWall.rotation.y = Math.PI / 2;
  scene.add(concWall);
  const woodWall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, WALL_H), woodMat);
  woodWall.position.set(-LOBBY_W + 0.01, WALL_H / 2, RZ + 0.2);
  woodWall.rotation.y = Math.PI / 2;
  scene.add(woodWall);
  const signTex = (text, arrow) => canvasTexture(128, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#1f1a17";
    ctx.save();
    ctx.translate(w / 2 + 14, h - 20);
    ctx.rotate(-Math.PI / 2);
    ctx.font = "bold 58px system-ui, sans-serif";
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.beginPath();
    if (arrow === "up") { ctx.moveTo(w / 2 - 22, 60); ctx.lineTo(w / 2 + 22, 60); ctx.lineTo(w / 2, 20); }
    else { ctx.moveTo(w / 2 - 22, 20); ctx.lineTo(w / 2 + 22, 20); ctx.lineTo(w / 2, 60); }
    ctx.fill();
  });
  const wallSign = (text, arrow, z, tex = signTex(text, arrow)) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.set(-LOBBY_W + 0.03, 2.25, z);
    m.rotation.y = Math.PI / 2;
    scene.add(m);
  };
  wallSign("divisi", "up", RZ - 0.6); // panah ke arah lorong
  wallSign("lift", "down", RZ + 1.0);

  // Meja: blok beton tinggi + blok kayu berlogo di atas alas hitam
  const recep = new THREE.Group();
  recep.position.set(-LOBBY_W + 2.1, 0, RZ);
  recep.rotation.y = Math.PI / 2; // muka meja menghadap ke tengah lobi (+x)
  scene.add(recep);
  const plinth = box(3.0, 0.1, 0.62, blackMat);
  plinth.position.set(0, 0.05, -0.02);
  recep.add(plinth);
  const conc = box(1.45, 1.18, 0.7, concMat);
  conc.position.set(-0.8, 0.69, 0);
  recep.add(conc);
  const concTop = box(1.45, 0.1, 0.35, concMat); // bibir meja tinggi
  concTop.position.set(-0.8, 1.32, 0.18);
  recep.add(concTop);
  const wood = box(1.55, 1.0, 0.78, woodMat);
  wood.position.set(0.72, 0.6, 0.04);
  recep.add(wood);
  const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.5), new THREE.MeshBasicMaterial({
    transparent: true,
    map: canvasTexture(300, 200, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ctx.fillStyle = "#2a1c12";
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(w / 2, 52, 38, 0, 7); ctx.stroke();
      ctx.font = "bold 44px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("VL", w / 2, 68);
      ctx.font = "bold 46px system-ui, sans-serif";
      ctx.fillText("Virtual Lab", w / 2, 160);
    }),
  }));
  logoMesh.position.set(0.72, 0.62, 0.435);
  recep.add(logoMesh);
  // Papan kecil kontak dosen di atas meja kayu
  const contactPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({
    map: canvasTexture(420, 136, (ctx, w, h) => {
      ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fbbf24"; ctx.font = "bold 30px system-ui, sans-serif"; ctx.fillText("Kontak & janji temu", 16, 48);
      ctx.fillStyle = "#fff"; ctx.font = "26px system-ui, sans-serif"; ctx.fillText("Bu Arisa · arisa@jgu.ac.id", 16, 98);
    }),
  }));
  contactPlate.position.set(0.72, 1.18, 0.2);
  contactPlate.rotation.x = -0.5;
  recep.add(contactPlate);
  const plateStand = box(0.6, 0.12, 0.08, blackMat);
  plateStand.position.set(0.72, 1.12, 0.17);
  recep.add(plateStand);
  // Dua monitor di atas meja beton
  for (const mx of [-1.15, -0.5]) {
    const mon = box(0.5, 0.32, 0.03, blackMat);
    mon.position.set(mx, 1.52, -0.22);
    mon.rotation.y = Math.PI;
    recep.add(mon);
    const st = box(0.05, 0.2, 0.05, blackMat);
    st.position.set(mx, 1.32, -0.22);
    recep.add(st);
  }
  const chairR = box(0.5, 0.5, 0.5, blackMat);
  chairR.position.set(-0.6, 0.25, -0.9);
  recep.add(chairR);
  const receptionist = makeCharacter({ skin: SKIN[1], shirt: 0x0f766e, hair: HIJAB[3], hijab: true, scale: 1 });
  receptionist.position.set(0.2, 0, -0.85);
  recep.add(receptionist);
  const recepTag = makeNameTag("Resepsionis · klik untuk kontak", { bg: "rgba(17,24,39,.88)" });
  recepTag.position.set(0.2, 2.25, -0.85);
  recepTag.scale.multiplyScalar(0.8);
  recep.add(recepTag);
  // Plafon bilah hitam + lampu gantung di atas meja
  for (let k = 0; k < 9; k++) {
    const slat = box(3.6, 0.32, 0.07, blackMat);
    slat.castShadow = false;
    slat.position.set(-LOBBY_W + 1.8, WALL_H - 0.18, RZ - 2.0 + k * 0.45);
    slat.geometry = new THREE.BoxGeometry(3.4, 0.32, 0.07);
    scene.add(slat);
  }
  for (const dz of [-0.9, 0, 0.9]) {
    const cord = box(0.01, 0.9, 0.01, blackMat);
    cord.position.set(-LOBBY_W + 2.1, WALL_H - 0.6, RZ + dz);
    scene.add(cord);
    const pend = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 16), blackMat);
    pend.position.set(-LOBBY_W + 2.1, WALL_H - 1.2, RZ + dz);
    scene.add(pend);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(-LOBBY_W + 2.1, WALL_H - 1.405, RZ + dz);
    scene.add(bulb);
  }
  const warm = new THREE.PointLight(0xffd8a0, 6, 5, 1.6);
  warm.position.set(-LOBBY_W + 2.6, WALL_H - 1.5, RZ);
  scene.add(warm);
  const recepParts = [conc, concTop, wood, logoMesh, contactPlate, receptionist];
  const RECEP_FRONT = new THREE.Vector3(-LOBBY_W + 3.25, 0, RZ + 0.7);

  // ---------- Lift (dinding kanan lobi) ----------
  const steelMat = mat(0xc7ccd3, { metalness: 0.85, roughness: 0.25 });
  const liftParts = [];
  const LIFT_ZS = [zStart - 0.2, zStart + 1.6];
  LIFT_ZS.forEach((lz, li) => {
    const g = new THREE.Group();
    g.position.set(LOBBY_W, 0, lz);
    g.rotation.y = -Math.PI / 2; // menghadap ke tengah lobi (-x)
    scene.add(g);
    const surround = box(1.5, 2.55, 0.08, mat(0x2b2f36, { metalness: 0.4 }));
    surround.position.set(0, 1.275, 0.02);
    g.add(surround);
    for (const dx of [-0.29, 0.29]) {
      const leaf = box(0.56, 2.25, 0.04, steelMat);
      leaf.position.set(dx, 1.125, 0.08);
      g.add(leaf);
      liftParts.push(leaf);
    }
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), new THREE.MeshBasicMaterial({
      map: canvasTexture(200, 72, (ctx, w, h) => { ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#f87171"; ctx.font = "bold 50px ui-monospace, monospace"; ctx.fillText(li ? "▼ 2" : "▲ 1", 40, 54); }),
    }));
    disp.position.set(0, 2.4, 0.07);
    g.add(disp);
    const panel = box(0.12, 0.3, 0.03, steelMat);
    panel.position.set(0.9, 1.15, 0.05);
    g.add(panel);
    for (const by of [1.22, 1.08]) {
      const btn = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: by > 1.15 ? 0xfbbf24 : 0xe5e7eb }));
      btn.position.set(0.9, by, 0.07);
      g.add(btn);
    }
    liftParts.push(surround, disp);
  });
  const liftSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.36), new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 116, (ctx, w, h) => { ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fff"; ctx.font = "bold 52px system-ui, sans-serif"; ctx.fillText("⇅ LIFT", 24, 76); ctx.fillStyle = "#94a3b8"; ctx.font = "30px system-ui, sans-serif"; ctx.fillText("Lantai 1–2", 260, 74); }),
  }));
  liftSign.position.set(LOBBY_W - 0.02, 3.05, (LIFT_ZS[0] + LIFT_ZS[1]) / 2);
  liftSign.rotation.y = -Math.PI / 2;
  scene.add(liftSign);
  liftParts.push(liftSign);
  const LIFT_FRONT = new THREE.Vector3(LOBBY_W - 1.4, 0, (LIFT_ZS[0] + LIFT_ZS[1]) / 2);

  // Papan direktori divisi (kanan lobi, menghadap ke dalam)
  const dirBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.0),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(640, 580, (ctx, w, h) => {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 40px system-ui, sans-serif";
        ctx.fillText("DIREKTORI DIVISI", 28, 58);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(28, 74, 200, 5);
        courses.forEach((c, i) => {
          const y = 124 + i * 64;
          const side = i % 2 === 0 ? "◀ Kiri" : "Kanan ▶";
          ctx.fillStyle = c.comingSoon ? "#64748b" : c.color;
          ctx.fillRect(28, y - 30, 12, 44);
          ctx.fillStyle = c.comingSoon ? "#94a3b8" : "#fff";
          ctx.font = "600 27px system-ui, sans-serif";
          ctx.fillText(divisionOf(c).division, 52, y - 4);
          ctx.font = "21px system-ui, sans-serif";
          ctx.fillStyle = "#94a3b8";
          ctx.fillText(`${c.code} · ${c.title}${c.comingSoon ? " (segera)" : ""}  ·  ${side}`, 52, y + 22);
        });
      }),
    })
  );
  dirBoard.position.set(LOBBY_W - 0.02, 1.75, zStart - 2.8);
  dirBoard.rotation.y = -Math.PI / 2;
  scene.add(dirBoard);

  // Dekorasi: tanaman dan sofa tamu
  function plant(x, z, s = 1) {
    const g = new THREE.Group();
    const pot = box(0.42, 0.5, 0.42, mat(0x334155));
    pot.position.y = 0.25;
    g.add(pot);
    for (const [dx, dy, r] of [[0, 0.85, 0.36], [0.16, 1.15, 0.26], [-0.14, 1.08, 0.25]]) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(0x3e8e57, { flatShading: true }));
      leaf.position.set(dx, dy, 0);
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
  }
  function sofa(x, z, rot) {
    const g = new THREE.Group();
    const seat = box(1.8, 0.42, 0.8, mat(0x475569));
    seat.position.y = 0.21;
    g.add(seat);
    const back = box(1.8, 0.5, 0.18, mat(0x475569));
    back.position.set(0, 0.62, -0.31);
    g.add(back);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    scene.add(g);
  }
  sofa(-LOBBY_W + 0.6, zStart + 1.5, Math.PI / 2);
  plant(LOBBY_W - 0.5, zStart + 2.9);
  plant(-LOBBY_W + 0.5, zStart + 2.9);
  plant(-HALF_W - 0.5, zCorr + 0.5, 0.9);
  plant(HALF_W + 0.5, zCorr + 0.5, 0.9);

  // ---------- Ruang divisi ----------
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfdbfe, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const frostMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.78, roughness: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const frameMat = mat(0x334155, { metalness: 0.5, roughness: 0.4 });

  function furnish(g, kind, color, seed) {
    // Koordinat lokal: x sepanjang lorong (-ROOM_W/2..ROOM_W/2), z dari 0 (kaca) ke -ROOM_D (dinding belakang)
    const deskMat = mat(0xe5e7eb), legMat = mat(0x6b7280);
    const desk = (x, z, rot = 0, w = 1.4) => {
      const d = new THREE.Group();
      const top = box(w, 0.05, 0.7, deskMat);
      top.position.y = 0.75;
      d.add(top);
      for (const lx of [-w / 2 + 0.05, w / 2 - 0.05]) { const l = box(0.05, 0.75, 0.6, legMat); l.position.set(lx, 0.375, 0); d.add(l); }
      const mon = box(0.62, 0.38, 0.03, mat(0x111827));
      mon.position.set(0, 1.08, -0.2);
      d.add(mon);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.34), new THREE.MeshBasicMaterial({ map: screenTex(kind === "datacenter" ? "datacenter" : kind, seed++) }));
      scr.position.set(0, 1.08, -0.18);
      d.add(scr);
      const chair = box(0.45, 0.08, 0.45, mat(0x1f2937));
      chair.position.set(0, 0.45, 0.45);
      d.add(chair);
      const cb = box(0.45, 0.5, 0.06, mat(0x1f2937));
      cb.position.set(0, 0.75, 0.68);
      d.add(cb);
      d.position.set(x, 0, z);
      d.rotation.y = rot;
      g.add(d);
    };
    const rack = (x, z, led) => {
      const r = new THREE.Group();
      const body = box(0.6, 2.0, 0.9, mat(0x111827, { metalness: 0.3 }));
      body.position.y = 1.0;
      r.add(body);
      for (let i = 0; i < 12; i++) {
        const l = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.02), new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? 0xf59e0b : led }));
        l.position.set(-0.2 + (i % 3) * 0.2, 0.3 + Math.floor(i / 3) * 0.42, 0.452);
        r.add(l);
      }
      const cap = box(0.6, 0.04, 0.9, mat(color, { emissive: color, emissiveIntensity: 0.3 }));
      cap.position.y = 2.02;
      r.add(cap);
      r.position.set(x, 0, z);
      g.add(r);
    };
    const wallScreen = (x, y, z, w, h, k, s) => {
      const fr = box(w + 0.08, h + 0.08, 0.05, mat(0x0b0f16));
      fr.position.set(x, y, z);
      g.add(fr);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: screenTex(k, s) }));
      sc.position.set(x, y, z + 0.03);
      g.add(sc);
    };
    const whiteboard = (x, z) => {
      const wb = box(1.8, 1.0, 0.04, mat(0xffffff));
      wb.position.set(x, 1.6, z);
      g.add(wb);
      const tex = canvasTexture(360, 200, (ctx, w, h) => {
        ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 4;
        ctx.strokeRect(30, 30, 90, 50); ctx.strokeRect(230, 30, 90, 50); ctx.strokeRect(130, 120, 90, 50);
        ctx.beginPath(); ctx.moveTo(120, 55); ctx.lineTo(230, 55); ctx.moveTo(75, 80); ctx.lineTo(175, 120); ctx.stroke();
        ctx.fillStyle = "#dc2626"; ctx.font = "bold 22px system-ui"; ctx.fillText(kind === "database" ? "ERD" : "if / for", 140, 26);
      });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.94), new THREE.MeshBasicMaterial({ map: tex }));
      face.position.set(x, 1.6, z + 0.025);
      g.add(face);
    };
    const npc = (x, z, rot, k) => {
      const hij = k % 3 === 1;
      const n = makeCharacter({ skin: SKIN[k % SKIN.length], shirt: SHIRT[k % SHIRT.length], hair: hij ? HIJAB[k % HIJAB.length] : HAIR[k % HAIR.length], hijab: hij, scale: 0.92 });
      n.position.set(x, 0, z);
      n.rotation.y = rot;
      g.add(n);
      return n;
    };
    const D = ROOM_D;
    if (kind === "datacenter") {
      // Lantai panggung + dua baris rak
      const raised = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W - 0.2, D - 0.2), mat(0xc9ced6));
      raised.rotation.x = -Math.PI / 2;
      raised.position.set(0, 0.02, -D / 2);
      g.add(raised);
      for (let i = 0; i < 6; i++) { rack(-2.0 + i * 0.64, -D + 0.75, 0x60a5fa); rack(-2.0 + i * 0.64, -D + 2.45, 0x34d399); }
      const crac = box(0.9, 1.9, 0.7, mat(0xd7dce4));
      crac.position.set(ROOM_W / 2 - 0.6, 0.95, -D + 0.6);
      g.add(crac);
      desk(1.9, -0.9, Math.PI, 1.2);
      return [npc(1.9, -1.45, Math.PI * 0.85, seed)];
    }
    if (kind === "network") {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) wallScreen(-1.5 + i * 1.5, 1.4 + j * 0.85, -D + 0.05, 1.35, 0.75, "network", seed + i + j);
      for (let i = 0; i < 3; i++) desk(-1.6 + i * 1.6, -D + 2.0, 0, 1.4);
      rack(ROOM_W / 2 - 0.5, -D + 0.6, 0xfbbf24);
      return [npc(-1.6, -D + 2.6, Math.PI, seed), npc(1.6, -D + 2.6, Math.PI, seed + 2)];
    }
    if (kind === "ai") {
      wallScreen(-0.6, 1.8, -D + 0.05, 2.4, 1.3, "ai", seed);
      rack(ROOM_W / 2 - 0.5, -D + 0.6, 0xf0abfc);
      rack(ROOM_W / 2 - 1.15, -D + 0.6, 0xf0abfc);
      desk(-1.6, -1.6, 0, 1.4);
      desk(0.4, -1.6, 0, 1.4);
      return [npc(-1.6, -1.0, Math.PI, seed), npc(0.4, -1.0, Math.PI, seed + 1)];
    }
    if (kind === "database") {
      rack(ROOM_W / 2 - 0.5, -D + 0.6, 0x34d399);
      rack(ROOM_W / 2 - 1.15, -D + 0.6, 0x34d399);
      whiteboard(-1.3, -D + 0.04);
      desk(-1.4, -2.0, 0, 1.4);
      desk(0.4, -2.0, 0, 1.4);
      return [npc(-1.4, -1.4, Math.PI, seed)];
    }
    // programming: deretan meja programmer berhadapan + papan tulis
    whiteboard(0, -D + 0.04);
    for (const x of [-1.7, 0, 1.7]) { desk(x, -2.0, 0, 1.4); desk(x, -3.0, Math.PI, 1.4); }
    return [npc(-1.7, -1.4, Math.PI, seed), npc(1.7, -3.6, 0, seed + 1)];
  }

  const doors = [];
  const clickables = [];
  const roomNpcs = [];
  courses.forEach((c, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const zc = zCorr - ROOM_GAP / 2 - Math.floor(i / 2) * ROOM_GAP;
    const open = !c.comingSoon;
    const div = divisionOf(c);
    const g = new THREE.Group();
    g.position.set(side * HALF_W, 0, zc);
    g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(g);

    // Lantai, dinding belakang & samping, plafon ruang
    const rf = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), mat(div.kind === "datacenter" ? 0xb8bec8 : 0xcbb59a));
    rf.rotation.x = -Math.PI / 2;
    rf.position.set(0, 0.008, -ROOM_D / 2);
    rf.receiveShadow = true;
    g.add(rf);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), mat(div.kind === "network" ? 0x1e293b : 0xf1f5f9));
    back.position.set(0, WALL_H / 2, -ROOM_D);
    g.add(back);
    // Strip warna divisi di dinding belakang
    const band = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, 0.25), mat(open ? c.color : "#94a3b8"));
    band.position.set(0, WALL_H - 0.4, -ROOM_D + 0.01);
    g.add(band);
    for (const sx of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
      sw.position.set(sx * ROOM_W / 2, WALL_H / 2, -ROOM_D / 2);
      sw.rotation.y = (-sx * Math.PI) / 2;
      g.add(sw);
    }
    const rc = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilMat);
    rc.rotation.x = Math.PI / 2;
    rc.position.set(0, WALL_H, -ROOM_D / 2);
    g.add(rc);
    for (const lx of [-1.5, 1.5]) {
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(lx, WALL_H - 0.01, -ROOM_D / 2);
      g.add(lamp);
    }
    // Dinding pemisah antar ruang di sisi lorong (pilar)
    for (const sx of [-1, 1]) {
      const pillar = box(0.22, WALL_H, 0.22, mat(0xe2e8f0));
      pillar.position.set(sx * (ROOM_W / 2 + 0.1), WALL_H / 2, 0);
      g.add(pillar);
    }

    const people = furnish(g, div.kind, new THREE.Color(open ? c.color : "#94a3b8"), i * 2);
    roomNpcs.push(...people.map((n) => ({ n, ph: Math.random() * 6 })));

    // Dinding kaca depan dengan pintu kaca
    const doorX = ROOM_W / 2 - 1.1, doorW = 1.1, doorH = 2.3;
    const pane = open ? glassMat : frostMat;
    const segs = [[-ROOM_W / 2, doorX - doorW / 2], [doorX + doorW / 2, ROOM_W / 2]];
    for (const [a, b] of segs) {
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(b - a, WALL_H - 0.6), pane);
      gl.position.set((a + b) / 2, (WALL_H - 0.6) / 2, 0);
      g.add(gl);
      // Stiker garis buram setinggi mata
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.12), new THREE.MeshBasicMaterial({ color: open ? c.color : 0x94a3b8, transparent: true, opacity: 0.55 }));
      strip.position.set((a + b) / 2, 1.3, 0.01);
      g.add(strip);
      for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.5))) {
        const mull = box(0.05, WALL_H - 0.6, 0.06, frameMat);
        mull.position.set(x, (WALL_H - 0.6) / 2, 0);
        g.add(mull);
      }
    }
    const transom = box(ROOM_W, 0.6, 0.08, mat(0xffffff));
    transom.position.set(0, WALL_H - 0.3, 0);
    g.add(transom);
    const sill = box(ROOM_W, 0.06, 0.08, frameMat);
    sill.position.set(0, 0.03, 0);
    g.add(sill);
    // Pintu kaca (berpendar saat avatar di depannya)
    const doorMat = new THREE.MeshStandardMaterial({ color: open ? c.color : 0x94a3b8, transparent: true, opacity: open ? 0.35 : 0.6, roughness: 0.1, emissive: new THREE.Color(open ? c.color : "#94a3b8"), emissiveIntensity: 0, depthWrite: false, side: THREE.DoubleSide });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(doorW - 0.06, doorH), doorMat);
    door.position.set(doorX, doorH / 2, 0.02);
    g.add(door);
    const dframe = box(doorW, 0.06, 0.08, frameMat);
    dframe.position.set(doorX, doorH, 0);
    g.add(dframe);
    for (const dx of [-doorW / 2, doorW / 2]) { const p = box(0.06, doorH, 0.08, frameMat); p.position.set(doorX + dx, doorH / 2, 0); g.add(p); }
    const handle = box(0.04, 0.5, 0.05, mat(0xd1d5db, { metalness: 0.8, roughness: 0.2 }));
    handle.position.set(doorX - doorW / 2 + 0.15, 1.05, 0.06);
    g.add(handle);
    // Pembaca kartu akses di samping pintu
    const reader = box(0.1, 0.16, 0.03, mat(0x111827));
    reader.position.set(doorX + doorW / 2 + 0.15, 1.25, 0.04);
    g.add(reader);
    const rled = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.02), new THREE.MeshBasicMaterial({ color: open ? 0x22c55e : 0xef4444 }));
    rled.position.set(doorX + doorW / 2 + 0.15, 1.29, 0.06);
    g.add(rled);

    // Papan nama divisi di atas kaca
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_W - 0.3, 0.56),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(1200, 112, (ctx, w, h) => {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = open ? c.color : "#94a3b8";
          ctx.fillRect(0, 0, 16, h);
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 44px system-ui, sans-serif";
          ctx.fillText(div.division, 36, 50);
          ctx.fillStyle = "#475569";
          ctx.font = "600 30px system-ui, sans-serif";
          ctx.fillText(`${c.code} · ${c.title} · ${c.teacher}`, 36, 92);
          ctx.textAlign = "right";
          ctx.font = "bold 30px system-ui, sans-serif";
          ctx.fillStyle = open ? "#15803d" : "#b45309";
          ctx.fillText(open ? "● BUKA" : "● SEGERA DIBUKA", w - 24, 66);
        }),
      })
    );
    sign.position.set(0, WALL_H - 0.3, 0.05);
    g.add(sign);

    for (const m of [door, sign, transom, back, rf]) {
      m.userData.courseId = c.id;
      clickables.push(m);
    }
    g.updateMatrixWorld(true);
    const dw = g.localToWorld(new THREE.Vector3(doorX, 0, 0));
    const front = new THREE.Vector3(side * (HALF_W - 0.9), 0, dw.z);
    doors.push({ course: c, front, side, panel: door, open });
  });

  // Dinding lorong di antara/ujung deretan ruang (sisi lorong yang tidak berisi ruang)
  for (const s of [-1, 1]) {
    // Dinding lorong hanya di bagian yang tidak berisi ruang
    const nRooms = courses.filter((_, i) => (i % 2 === 0 ? -1 : 1) === s).length;
    const used = nRooms * ROOM_GAP;
    const restLen = zCorr - zEnd - used;
    if (restLen > 0.1) {
      const rest = new THREE.Mesh(new THREE.PlaneGeometry(restLen, WALL_H), wallMat);
      rest.position.set(s * HALF_W, WALL_H / 2, zEnd + restLen / 2);
      rest.rotation.y = (-s * Math.PI) / 2;
      scene.add(rest);
    }
    // Celah 0.4 m antarruang ditutup dinding
    for (let k = 0; k < nRooms; k++) {
      const zc = zCorr - ROOM_GAP / 2 - k * ROOM_GAP;
      for (const zz of [zc + ROOM_W / 2 + 0.2, zc - ROOM_W / 2 - 0.2]) {
        const gap = box(0.2, WALL_H, 0.4, wallMat);
        gap.position.set(s * (HALF_W + 0.1), WALL_H / 2, zz);
        scene.add(gap);
      }
    }
  }

  // Avatar pengunjung
  let player = makeCharacter(lookFromId("tamu"));
  const pos = new THREE.Vector3(0, 0, zStart - 1.5);
  let heading = Math.PI; // menghadap ke dalam lorong (-z)
  player.position.copy(pos);
  scene.add(player);
  let tag = null;
  function setName(name, id) {
    const keep = player.position.clone();
    scene.remove(player);
    player = makeCharacter(lookFromId(id || "tamu"));
    player.position.copy(keep);
    player.rotation.y = heading;
    scene.add(player);
    tag = makeNameTag(name ? `${name} (kamu)` : "Kamu", { bg: "rgba(47,111,222,.92)" });
    tag.position.y = 2.2;
    player.add(tag);
  }
  setName("", "tamu");

  // Gerak: target klik, atau tombol arah
  let target = null;
  let pendingDoor = null;
  const keys = new Set();
  const isTyping = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
  window.addEventListener("keydown", (e) => {
    if (!running || isTyping()) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
      keys.add(k);
      target = null;
      pendingDoor = null; pendingSpot = null;
      e.preventDefault();
    }
    if (k === "enter" && nearDoor?.open) onEnter?.(nearDoor.course);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;
  const el = renderer.domElement;
  // Geser (seret) layar ke kiri/kanan untuk memutar badan avatar
  el.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY, lastX: e.clientX, dragged: false };
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener("pointercancel", () => (down = null));
  el.addEventListener("pointerup", (e) => {
    const d = down;
    down = null;
    if (!d || d.dragged) return;
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hitDoor = ray.intersectObjects(clickables)[0];
    if (hitDoor) {
      const o = hitDoor.object;
      return o.userData.spot ? walkToSpot(o.userData.spot) : walkToCourse(o.userData.courseId);
    }
    const hit = ray.intersectObject(floor)[0] || ray.intersectObject(runner)[0];
    if (hit) {
      target = clampPos(hit.point.clone());
      pendingDoor = null; pendingSpot = null;
    }
  });
  el.addEventListener("pointermove", (e) => {
    if (down) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.dragged = true;
      if (down.dragged) {
        heading -= (e.clientX - down.lastX) * 0.008;
        target = null;
        pendingDoor = null; pendingSpot = null;
      }
      down.lastX = e.clientX;
      return;
    }
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    el.style.cursor = ray.intersectObjects(clickables).length ? "pointer" : "default";
  });

  function clampPos(v) {
    v.z = THREE.MathUtils.clamp(v.z, zEnd + 1, zBack - 0.8);
    const hw = v.z > zCorr + 0.3 ? LOBBY_W : HALF_W;
    v.x = THREE.MathUtils.clamp(v.x, -hw + 0.6, hw - 0.6);
    v.y = 0;
    return v;
  }

  // Titik khusus lobi: meja resepsionis dan lift
  const spots = [
    { id: "reception", front: RECEP_FRONT, heading: -Math.PI / 2 },
    { id: "lift", front: LIFT_FRONT, heading: Math.PI / 2 },
  ];
  const markSpot = (parts, id) => parts.forEach((m) => m.traverse((o) => { if (o.isMesh) { o.userData.spot = id; clickables.push(o); } }));
  markSpot(recepParts, "reception");
  markSpot(liftParts, "lift");
  let pendingSpot = null;
  let nearSpot = null;
  function walkToSpot(id) {
    const sp = spots.find((x) => x.id === id);
    if (!sp) return;
    target = sp.front.clone();
    pendingDoor = null;
    pendingSpot = sp;
  }

  function walkToCourse(id) {
    const d = doors.find((d) => d.course.id === id);
    if (!d) return;
    target = d.front.clone();
    pendingDoor = d;
    pendingSpot = null;
  }

  let nearDoor = null;
  let running = true;

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 70 : 55;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const camPos = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const clock = new THREE.Clock();
  let walkAmt = 0;
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!running) return;
    const t = clock.elapsedTime;

    // Kiri/kanan memutar badan, atas/bawah maju/mundur searah badan
    const turn = (keys.has("arrowleft") || keys.has("a") ? 1 : 0) - (keys.has("arrowright") || keys.has("d") ? 1 : 0);
    heading += turn * 2.6 * dt;
    const fwd = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
    const dir = new THREE.Vector3();
    let backward = false;
    if (keys.has("arrowup") || keys.has("w")) dir.add(fwd);
    if (keys.has("arrowdown") || keys.has("s")) { dir.sub(fwd); backward = true; }
    if (!dir.lengthSq() && !turn && target) {
      dir.subVectors(target, pos);
      dir.y = 0;
      if (dir.length() < 0.08) {
        dir.set(0, 0, 0);
        target = null;
        if (pendingDoor) heading = pendingDoor.side < 0 ? -Math.PI / 2 : Math.PI / 2;
        pendingDoor = null;
        if (pendingSpot) heading = pendingSpot.heading;
        pendingSpot = null;
      }
    }
    const moving = dir.lengthSq() > 0;
    if (moving) {
      dir.normalize();
      pos.addScaledVector(dir, (backward ? 2 : 3.4) * dt);
      clampPos(pos);
      if (target) heading = Math.atan2(dir.x, dir.z);
    }
    walkAmt += ((moving || turn ? 1 : 0) - walkAmt) * 0.2;
    player.position.copy(pos);
    // Putar avatar dengan halus
    let diff = heading - player.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    player.rotation.y += diff * 0.25;
    animateWalk(player, t, walkAmt);
    if (walkAmt < 0.05) player.userData.head.rotation.y = Math.sin(t * 0.6) * 0.2;

    // Orang di ruang divisi dan resepsionis sesekali menoleh
    for (const { n, ph } of roomNpcs) n.userData.head.rotation.y = Math.sin(t * 0.5 + ph) * 0.35;
    receptionist.userData.head.rotation.y = Math.sin(t * 0.4) * 0.4;

    // Pintu terdekat
    let best = null;
    for (const d of doors) {
      const dist = Math.hypot(d.front.x - pos.x, d.front.z - pos.z);
      if (dist < 1.7 && (!best || dist < best.dist)) best = { d, dist };
    }
    const nd = best?.d || null;
    if (nd !== nearDoor) {
      nearDoor = nd;
      onNearDoor?.(nd ? nd.course : null);
    }
    let ns = null;
    if (!nd) for (const sp of spots) if (Math.hypot(sp.front.x - pos.x, sp.front.z - pos.z) < 1.6) ns = sp;
    if (ns !== nearSpot) {
      nearSpot = ns;
      onNearSpot?.(ns ? ns.id : null);
    }
    for (const d of doors) {
      const glow = d === nearDoor ? 0.35 + Math.sin(t * 4) * 0.15 : 0;
      d.panel.material.emissive.set(d.open ? d.course.color : "#8d96a8");
      d.panel.material.emissiveIntensity = glow;
    }

    // Kamera mengikuti dari belakang badan avatar
    const face = player.rotation.y;
    const fx = Math.sin(face), fz = Math.cos(face);
    camPos.set(pos.x - fx * 5.5, 3.3, pos.z - fz * 5.5);
    const chw = camPos.z > zCorr + 0.2 && pos.z > zCorr - 1 ? LOBBY_W : HALF_W;
    const wantX = camPos.x;
    camPos.x = THREE.MathUtils.clamp(camPos.x, -chw + 0.35, chw - 0.35);
    // Bila kamera terbentur dinding (avatar menghadap ruang), mundur menyusuri lorong
    // agar ruang terlihat menyerong dan lebih lega.
    const excess = Math.abs(wantX - camPos.x);
    camPos.z += Math.min(excess, 4) * 0.75;
    // Jangan menembus dinding logo antara lobi dan lorong
    if (pos.z < zCorr - 0.2) camPos.z = Math.min(camPos.z, zCorr - 0.35);
    camPos.z = THREE.MathUtils.clamp(camPos.z, zEnd + 0.4, zBack - 0.4);
    camera.position.lerp(camPos, 0.12);
    lookAt.set(pos.x + fx * 3, 1.3, pos.z + fz * 3);
    camera.lookAt(lookAt);
    sun.position.set(pos.x + 3, 10, pos.z + 4);
    sun.target.position.set(pos.x, 0, pos.z);

    renderer.render(scene, camera);
  }
  camera.position.set(0, 3.3, pos.z + 5.5);
  tick();

  return {
    pause() { running = false; keys.clear(); },
    resume() { running = true; resize(); },
    walkToCourse,
    walkToSpot,
    // Untuk tombol layar sentuh: hold("arrowleft", true/false)
    hold(k, on) {
      if (on) { keys.add(k); target = null; pendingDoor = null; pendingSpot = null; } else keys.delete(k);
    },
    setName,
    // Taruh avatar di depan pintu kelas (misalnya saat kembali dari kelas)
    placeAtCourse(id) {
      const d = doors.find((d) => d.course.id === id);
      if (!d) return;
      pos.copy(d.front);
      pos.x -= d.side * 0.4;
      target = null;
      heading = Math.PI;
      player.rotation.y = heading;
      camera.position.set(pos.x, 3.3, pos.z + 5.5);
    },
  };
}
