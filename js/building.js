// Gedung 3D bergaya kantor perusahaan IT: lobi dengan resepsionis dan papan
// direktori, lalu lorong dengan ruang divisi berdinding kaca. Setiap mata kuliah
// adalah satu divisi; isi ruangannya terlihat dari lorong (rak server, meja
// programmer, ruang NOC, dsb.). Pengunjung menggerakkan avatarnya (klik/ketuk
// lantai, tombol panah, atau WASD) menuju pintu divisi.
import * as THREE from "../vendor/three.module.min.js";
import { attachGestures } from "./gestures.js";
import { mat, makeCharacter, makeNameTag, lookFromId, animateWalk, wrapText, SKIN, SHIRT, HAIR, HIJAB } from "./characters.js";

const HALF_W = 2.4; // setengah lebar lorong
const ROOM_W = 6; // lebar ruang divisi (sepanjang lorong)
const ROOM_D = 4.6; // kedalaman ruang divisi
const ROOM_GAP = 6.4; // jarak antarruang di satu sisi
const WALL_H = 4.4;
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

export function createBuilding(container, courses, { onNearDoor, onNearSpot, onEnter, onZoom, gateOpen: gateOpenInit = false } = {}) {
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
  const zBack = zStart + 9; // lobi + area depan gerbang masuk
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

  // ---------- Resepsionis (meja putih + kayu, dinding kayu, plafon bilah kayu) ----------
  const woodTex = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8a6247";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      const y = Math.random() * h;
      ctx.strokeStyle = `rgba(${60 + Math.random() * 40},${36 + Math.random() * 20},20,${0.1 + Math.random() * 0.2})`;
      ctx.lineWidth = 1 + Math.random() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 90 + i) * 2);
      ctx.stroke();
    }
  });
  const panelTex = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.drawImage(woodTex.image, 0, 0);
    ctx.strokeStyle = "rgba(40,24,14,.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w * 0.6, h * 0.5); ctx.stroke();
  });
  panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping;
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.5 });
  const whiteMat = mat(0xf8f8f6, { roughness: 0.35 });
  const blackMat = mat(0x111111, { roughness: 0.6 });
  const metalMat = mat(0x3a3530, { metalness: 0.9, roughness: 0.25 });

  // Lantai lobi: teraso krem mengilap
  const terrazzo = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#d8ccb6";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3500; i++) {
      const v = Math.random();
      ctx.fillStyle = v < 0.35 ? "rgba(150,122,92,.35)" : v < 0.8 ? "rgba(245,238,222,.55)" : "rgba(110,98,86,.3)";
      const s = 1 + Math.random() * 2.5;
      ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
    }
  });
  terrazzo.wrapS = terrazzo.wrapT = THREE.RepeatWrapping;
  terrazzo.repeat.set(4, 4);
  const lobbyFloor = new THREE.Mesh(new THREE.PlaneGeometry(LOBBY_W * 2, zBack - zCorr), new THREE.MeshStandardMaterial({ map: terrazzo, roughness: 0.18, metalness: 0.12 }));
  lobbyFloor.rotation.x = -Math.PI / 2;
  lobbyFloor.position.set(0, 0.003, (zBack + zCorr) / 2);
  lobbyFloor.receiveShadow = true;
  scene.add(lobbyFloor);

  // Plafon bilah kayu di seluruh lobi, dengan lampu sorot kecil di sela bilah
  const ceilDark = new THREE.Mesh(new THREE.PlaneGeometry(LOBBY_W * 2, zBack - zCorr), mat(0x2a221c));
  ceilDark.rotation.x = Math.PI / 2;
  ceilDark.position.set(0, WALL_H - 0.03, (zBack + zCorr) / 2);
  scene.add(ceilDark);
  const slatLen = zBack - zCorr - 0.5;
  const slatCount = Math.floor((LOBBY_W * 2 - 0.2) / 0.24);
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.16, slatLen), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, color: 0xc89a72 }), slatCount);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    tmp.position.set(-LOBBY_W + 0.2 + i * 0.24, WALL_H - 0.12, zCorr + 0.5 + slatLen / 2);
    tmp.updateMatrix();
    slats.setMatrixAt(i, tmp.matrix);
  }
  scene.add(slats);
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });
  for (let x = -LOBBY_W + 1.4; x < LOBBY_W - 1; x += 2.4) {
    for (let z = zCorr + 1.5; z < zBack - 0.5; z += 2.2) {
      const sp = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), spotMat);
      sp.rotation.x = Math.PI / 2;
      sp.position.set(x - 0.12, WALL_H - 0.205, z);
      scene.add(sp);
    }
  }

  // Dinding panel kayu di belakang meja, dengan lampu garis
  const RZ = zStart - 2.4; // pusat area resepsionis (sepanjang z)
  const woodWall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, WALL_H), new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.6, color: 0xb08c74 }));
  panelTex.repeat.set(3, 3);
  woodWall.position.set(-LOBBY_W + 0.01, WALL_H / 2, RZ - 0.1);
  woodWall.rotation.y = Math.PI / 2;
  scene.add(woodWall);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff1d0 });
  for (const [y, z, l] of [[1.55, RZ + 1.0, 1.1], [1.85, RZ - 1.2, 0.8]]) {
    const led = box(0.03, 0.03, l, ledMat);
    led.position.set(-LOBBY_W + 0.04, y, z);
    scene.add(led);
  }

  // Meja: blok kayu rendah, blok putih tinggi berlogo, blok kayu kanan
  const recep = new THREE.Group();
  recep.position.set(-LOBBY_W + 2.1, 0, RZ);
  recep.rotation.y = Math.PI / 2; // muka meja menghadap ke tengah lobi (+x)
  scene.add(recep);
  const woodL = box(1.1, 0.95, 0.75, woodMat);
  woodL.position.set(-1.3, 0.475, -0.08);
  recep.add(woodL);
  const white = box(1.6, 1.12, 0.8, whiteMat);
  white.position.set(0, 0.62, 0.05);
  recep.add(white);
  const whiteTop = box(1.64, 0.04, 0.84, whiteMat);
  whiteTop.position.set(0, 1.2, 0.05);
  recep.add(whiteTop);
  const woodR = box(0.9, 0.8, 0.75, woodMat);
  woodR.position.set(1.25, 0.4, -0.08);
  recep.add(woodR);
  const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), new THREE.MeshBasicMaterial({
    transparent: true,
    map: canvasTexture(300, 180, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ctx.fillStyle = "#8a6247";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(w / 2, 50, 36, 0, 7); ctx.stroke();
      ctx.font = "bold 40px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("VL", w / 2, 64);
      ctx.font = "600 40px system-ui, sans-serif";
      ctx.fillText("Virtual Lab", w / 2, 150);
    }),
  }));
  logoMesh.position.set(0, 0.68, 0.455);
  recep.add(logoMesh);
  // Papan kecil kontak dosen di atas blok kayu kiri
  const contactPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({
    map: canvasTexture(420, 136, (ctx, w, h) => {
      ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fbbf24"; ctx.font = "bold 30px system-ui, sans-serif"; ctx.fillText("Kontak & janji temu", 16, 48);
      ctx.fillStyle = "#fff"; ctx.font = "26px system-ui, sans-serif"; ctx.fillText("Bu Arisa · arisa@jgu.ac.id", 16, 98);
    }),
  }));
  contactPlate.position.set(-1.3, 1.1, 0.12);
  contactPlate.rotation.x = -0.5;
  recep.add(contactPlate);
  const plateStand = box(0.6, 0.12, 0.08, blackMat);
  plateStand.position.set(-1.3, 1.0, 0.09);
  recep.add(plateStand);
  // Monitor (punggung perak menghadap tamu) dan lampu meja di blok kanan
  const monBack = box(0.6, 0.4, 0.03, mat(0xdfe2e6, { metalness: 0.6, roughness: 0.3 }));
  monBack.position.set(-0.3, 1.55, -0.15);
  recep.add(monBack);
  const monScreen = box(0.56, 0.36, 0.01, blackMat);
  monScreen.position.set(-0.3, 1.55, -0.17);
  recep.add(monScreen);
  const monStand = box(0.06, 0.2, 0.12, mat(0xdfe2e6, { metalness: 0.6 }));
  monStand.position.set(-0.3, 1.3, -0.15);
  recep.add(monStand);
  const lampBar = box(0.36, 0.02, 0.02, whiteMat);
  lampBar.position.set(1.25, 1.12, -0.1);
  recep.add(lampBar);
  for (const lx of [1.1, 1.4]) {
    const leg = box(0.015, 0.32, 0.015, whiteMat);
    leg.position.set(lx, 0.96, -0.1);
    recep.add(leg);
  }
  const chairR = box(0.5, 0.5, 0.5, blackMat);
  chairR.position.set(-0.6, 0.25, -0.9);
  recep.add(chairR);
  const chairBack = box(0.5, 0.6, 0.08, blackMat);
  chairBack.position.set(-0.6, 0.8, -1.12);
  recep.add(chairBack);
  const receptionist = makeCharacter({ skin: SKIN[1], shirt: 0x0f766e, hair: HIJAB[3], hijab: true, outfit: "blazer", glasses: false, scale: 1 });
  receptionist.position.set(0.2, 0, -0.85);
  recep.add(receptionist);
  const recepTag = makeNameTag("Resepsionis · klik untuk kontak", { bg: "rgba(17,24,39,.88)" });
  recepTag.position.set(0.2, 2.25, -0.85);
  recepTag.scale.multiplyScalar(0.8);
  recep.add(recepTag);
  // Enam lampu gantung geometris di atas meja
  for (let k = 0; k < 6; k++) {
    const z = RZ - 1.5 + k * 0.6;
    const len = 1.6 + (k % 2) * 0.15;
    const cord = box(0.008, len, 0.008, blackMat);
    cord.castShadow = false;
    cord.position.set(-LOBBY_W + 1.5, WALL_H - 0.2 - len / 2, z);
    scene.add(cord);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), metalMat);
    gem.scale.set(1, 0.8, 1);
    gem.rotation.y = k * 0.5;
    gem.position.set(-LOBBY_W + 1.5, WALL_H - 0.2 - len - 0.1, z);
    scene.add(gem);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
    bulb.position.set(-LOBBY_W + 1.5, WALL_H - 0.2 - len - 0.2, z);
    scene.add(bulb);
  }
  const warm = new THREE.PointLight(0xffd8a0, 6, 5, 1.6);
  warm.position.set(-LOBBY_W + 2.6, WALL_H - 1.5, RZ);
  scene.add(warm);
  const recepParts = [woodL, white, woodR, logoMesh, contactPlate, receptionist];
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
      map: canvasTexture(1280, 1160, (ctx) => {
        ctx.scale(2, 2);
        const w = 640, h = 580;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 40px system-ui, sans-serif";
        ctx.fillText("DIREKTORI DIVISI", 28, 58);
        ctx.fillStyle = "#64748b";
        ctx.font = "18px system-ui, sans-serif";
        ctx.fillText("🔍 klik untuk perbesar", w - 210, 56);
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
  dirBoard.userData.zoom = "directory";

  // Dekorasi: tanaman daun lebar dalam pot kayu, totem layar, kursi tunggu
  function plant(x, z, s = 1) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.42, 20), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.6, color: 0xd6a578 }));
    pot.position.y = 0.21;
    pot.castShadow = true;
    g.add(pot);
    const leafMat = mat(0x2f6b3a, { side: THREE.DoubleSide });
    const stemMat = mat(0x4d7c3a);
    const leafGeo = new THREE.SphereGeometry(1, 12, 8);
    for (let i = 0; i < 9; i++) {
      const pivot = new THREE.Group();
      pivot.position.y = 0.4;
      pivot.rotation.y = i * 2.4;
      pivot.rotation.z = 0.12 + (i % 3) * 0.14;
      const L = 0.7 + ((i * 37) % 7) * 0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, L, 6), stemMat);
      stem.position.y = L / 2;
      pivot.add(stem);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(0.13, 0.36, 0.02);
      leaf.position.set(0, L + 0.3, 0);
      leaf.rotation.x = 0.25;
      leaf.castShadow = true;
      pivot.add(leaf);
      g.add(pivot);
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
  }
  function waitChair(x, z, rot) {
    const g = new THREE.Group();
    const shell = mat(0xc9ccd1, { roughness: 0.9 });
    const seat = box(0.56, 0.08, 0.5, shell);
    seat.position.y = 0.46;
    g.add(seat);
    const back = box(0.56, 0.42, 0.06, shell);
    back.position.set(0, 0.7, -0.24);
    back.rotation.x = -0.15;
    g.add(back);
    for (const sx of [-1, 1]) {
      const arm = box(0.05, 0.05, 0.42, mat(0x2b2f36));
      arm.position.set(sx * 0.28, 0.66, -0.02);
      g.add(arm);
      for (const sz of [-1, 1]) {
        const leg = box(0.025, 0.44, 0.025, mat(0xb8bec6, { metalness: 0.8, roughness: 0.3 }));
        leg.position.set(sx * 0.24, 0.22, sz * 0.2);
        g.add(leg);
      }
    }
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    scene.add(g);
  }
  // Totem layar berdiri (digital signage) di samping kursi tunggu
  const TVZ = zStart + 1.9;
  const totem = new THREE.Group();
  totem.position.set(-LOBBY_W + 0.4, 0, zStart + 0.45);
  totem.rotation.y = Math.PI / 2; // layar menghadap ke tengah lobi (+x)
  scene.add(totem);
  const totemMat = mat(0x3b2a20, { roughness: 0.5 });
  const tBase = box(0.95, 0.06, 0.4, mat(0x1f2a1f));
  tBase.position.y = 0.03;
  totem.add(tBase);
  const tBody = box(0.82, 2.15, 0.1, totemMat);
  tBody.position.y = 0.06 + 2.15 / 2;
  totem.add(tBody);
  const tScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.18), new THREE.MeshBasicMaterial({
    map: canvasTexture(420, 708, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#5fb4f0"); g.addColorStop(1, "#1e64c8");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // heksagon transparan
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.lineWidth = 2;
      const hex = (cx, cy, r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } ctx.closePath(); ctx.fill(); ctx.stroke(); };
      for (const [cx, cy] of [[300, 330], [360, 365], [300, 400], [360, 435], [300, 470], [360, 505], [240, 435], [240, 505], [360, 295], [300, 540]]) hex(cx, cy, 34);
      // kotak logo
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 22, w, 86);
      ctx.strokeStyle = "#2a2a7a"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(62, 65, 28, 0, 7); ctx.stroke();
      ctx.fillStyle = "#2a2a7a"; ctx.font = "bold 26px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("VL", 62, 75);
      ctx.textAlign = "left"; ctx.font = "bold 40px system-ui, sans-serif"; ctx.fillText("Virtual Lab", 104, 72);
      ctx.font = "15px system-ui, sans-serif"; ctx.fillText("Kantor TI · Belajar sambil magang", 106, 96);
      // teks tegak
      ctx.save(); ctx.translate(92, h - 40); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#fff"; ctx.font = "bold 64px system-ui, sans-serif"; ctx.fillText("VIRTUAL LAB", 0, 0);
      ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "italic 52px Georgia, serif"; ctx.fillText("selamat datang", 10, 52);
      ctx.restore();
      // info konsultasi
      ctx.fillStyle = "rgba(15,23,42,.55)"; ctx.fillRect(176, 590, 236, 98);
      ctx.fillStyle = "#fbbf24"; ctx.font = "bold 19px system-ui, sans-serif"; ctx.fillText("Konsultasi Bu Arisa", 188, 620);
      ctx.fillStyle = "#fff"; ctx.font = "16px system-ui, sans-serif";
      ctx.fillText("Senin–Jumat", 188, 646); ctx.fillText("09.00–17.00", 188, 670);
    }),
  }));
  tScreen.position.set(0, 1.55, 0.052);
  totem.add(tScreen);
  const tGlass = box(0.7, 0.68, 0.02, new THREE.MeshStandardMaterial({ color: 0x555555, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.4 }));
  tGlass.position.set(0, 0.6, 0.065);
  totem.add(tGlass);
  for (const [sx, sy] of [[-0.29, 0.88], [0.29, 0.88], [-0.29, 0.32], [0.29, 0.32]]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), mat(0xd1d5db, { metalness: 0.9, roughness: 0.2 }));
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(sx, sy, 0.085);
    totem.add(bolt);
  }
  for (const dz of [-0.7, 0, 0.7]) waitChair(-LOBBY_W + 0.6, TVZ + dz, Math.PI / 2);
  plant(-LOBBY_W + 0.55, RZ - 2.3, 1.1);
  plant(-LOBBY_W + 0.55, RZ + 2.15, 1.05);
  plant(-LOBBY_W + 0.55, zBack - 0.5, 1.0);
  plant(LOBBY_W - 0.5, zBack - 0.5, 1.0);
  plant(-HALF_W - 0.5, zCorr + 0.5, 0.9);
  plant(HALF_W + 0.5, zCorr + 0.5, 0.9);

  // ---------- Gerbang masuk (speed gate) dan pintu kaca depan ----------
  const GATE_Z = zCorr + 1.7; // setelah resepsionis, sebelum lorong
  const GATE_CAB = [-2.1, -0.7, 0.7, 2.1]; // kabinet; jalur di antaranya
  const gateParts = [];
  const flaps = [];
  const cabMat = mat(0xd5d9de, { metalness: 0.7, roughness: 0.3 });
  const flapMat = new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  GATE_CAB.forEach((cx, i) => {
    const cab = box(0.2, 1.0, 1.3, cabMat);
    cab.position.set(cx, 0.5, GATE_Z);
    scene.add(cab);
    gateParts.push(cab);
    const top = box(0.22, 0.03, 1.32, blackMat);
    top.position.set(cx, 1.015, GATE_Z);
    scene.add(top);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    led.rotation.x = -Math.PI / 2;
    led.position.set(cx, 1.035, GATE_Z + 0.5);
    scene.add(led);
    flaps.push({ led });
    // sayap kaca ke kiri dan kanan kabinet (bukan di sisi dinding)
    for (const dir of [-1, 1]) {
      if ((i === 0 && dir < 0) || (i === GATE_CAB.length - 1 && dir > 0)) continue;
      const pivot = new THREE.Group();
      pivot.position.set(cx + dir * 0.1, 0.62, GATE_Z);
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), flapMat);
      flap.position.x = dir * 0.25;
      flap.rotation.y = 0;
      pivot.add(flap);
      pivot.userData.dir = dir;
      scene.add(pivot);
      flaps.push({ pivot });
      gateParts.push(flap);
    }
  });
  // Pagar kaca dari gerbang ke dinding
  for (const s of [-1, 1]) {
    const w = LOBBY_W - 2.2;
    const rail = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.0), flapMat);
    rail.position.set(s * (2.2 + w / 2), 0.55, GATE_Z);
    scene.add(rail);
    const cap = box(w, 0.04, 0.05, cabMat);
    cap.position.set(s * (2.2 + w / 2), 1.06, GATE_Z);
    scene.add(cap);
  }
  // Papan gantung di atas gerbang
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.55), new THREE.MeshBasicMaterial({
    map: canvasTexture(900, 138, (ctx, w, h) => {
      ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(0, h - 8, w, 8);
      ctx.fillStyle = "#fff"; ctx.font = "bold 56px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("🔐 GERBANG MASUK", w / 2, 66);
      ctx.fillStyle = "#cbd5e1"; ctx.font = "28px system-ui, sans-serif";
      ctx.fillText("Sudah check-in di resepsionis? Silakan lewat", w / 2, 112);
    }),
  }));
  gateSign.position.set(0, 3.0, GATE_Z + 0.03);
  scene.add(gateSign);
  const gateSignBack = box(3.6, 0.55, 0.04, blackMat);
  gateSignBack.position.set(0, 3.0, GATE_Z);
  scene.add(gateSignBack);
  gateParts.push(gateSign);
  for (const sx of [-1.6, 1.6]) {
    const rod = box(0.02, WALL_H - 3.27, 0.02, blackMat);
    rod.castShadow = false;
    rod.position.set(sx, (WALL_H + 3.27) / 2, GATE_Z);
    scene.add(rod);
  }
  const GATE_FRONT = new THREE.Vector3(0, 0, GATE_Z + 1.2);

  // Pintu kaca depan (dinding belakang lobi)
  for (const dx of [-0.75, 0.75]) {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.5), new THREE.MeshStandardMaterial({ color: 0xbcd8ee, transparent: true, opacity: 0.55, roughness: 0.05 }));
    door.position.set(dx, 1.25, zBack - 0.02);
    door.rotation.y = Math.PI;
    scene.add(door);
    const handle = box(0.04, 0.6, 0.04, cabMat);
    handle.position.set(dx * 0.12, 1.1, zBack - 0.06);
    scene.add(handle);
  }
  const doorFrame = box(3.1, 0.08, 0.06, blackMat);
  doorFrame.position.set(0, 2.54, zBack - 0.03);
  scene.add(doorFrame);
  for (const fx of [-1.53, 0, 1.53]) {
    const post = box(0.06, 2.5, 0.06, blackMat);
    post.position.set(fx, 1.25, zBack - 0.03);
    scene.add(post);
  }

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
  let gateOpen = gateOpenInit;
  let gateAnim = gateOpen ? 1 : 0;
  const OUTSIDE = () => new THREE.Vector3(0, 0, zBack - 2.8);
  const pos = gateOpen ? new THREE.Vector3(0, 0, GATE_Z - 0.9) : OUTSIDE();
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
  // Mouse & touchpad: roda/cubit untuk zoom, geser dua jari kiri-kanan untuk memutar badan
  const gest = attachGestures(el, {
    max: 2.2,
    onTurn(dx) {
      heading -= dx * 0.006;
      target = null;
      pendingDoor = null; pendingSpot = null;
    },
  });
  let baseFov = 55;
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
    if (hitDoor?.object.userData.zoom) return onZoom?.(hitDoor.object.material.map.image.toDataURL("image/png"));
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
      if (gest.pinching) { down.dragged = true; down.lastX = e.clientX; return; }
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
    // Gerbang tertutup: tidak bisa masuk. Terbuka: lewat jalur di antara kabinet.
    if (!gateOpen) v.z = Math.max(v.z, GATE_Z + 0.85);
    else if (Math.abs(v.z - GATE_Z) < 0.85) {
      v.x = THREE.MathUtils.clamp(v.x, -1.85, 1.85);
      if (Math.abs(Math.abs(v.x) - 0.7) < 0.28) v.x = Math.sign(v.x || 1) * (Math.abs(v.x) < 0.7 ? 0.42 : 0.98);
    }
    const hw = v.z > zCorr + 0.3 ? LOBBY_W : HALF_W;
    v.x = THREE.MathUtils.clamp(v.x, -hw + 0.6, hw - 0.6);
    v.y = 0;
    return v;
  }

  // Titik khusus lobi: meja resepsionis dan lift
  const spots = [
    { id: "reception", front: RECEP_FRONT, heading: -Math.PI / 2 },
    { id: "lift", front: LIFT_FRONT, heading: Math.PI / 2 },
    { id: "gate", front: GATE_FRONT, heading: Math.PI },
  ];
  const markSpot = (parts, id) => parts.forEach((m) => m.traverse((o) => { if (o.isMesh) { o.userData.spot = id; clickables.push(o); } }));
  markSpot(recepParts, "reception");
  markSpot(liftParts, "lift");
  markSpot(gateParts, "gate");
  clickables.push(dirBoard);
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
    if (!gateOpen) return walkToSpot("reception");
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
    baseFov = w / h < 1 ? 70 : 55;
    camera.fov = baseFov / gest.zoom;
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
    gateAnim += ((gateOpen ? 1 : 0) - gateAnim) * 0.12;
    for (const f of flaps) {
      if (f.pivot) f.pivot.rotation.y = -f.pivot.userData.dir * gateAnim * (Math.PI / 2) * 0.95;
      else f.led.material.color.set(gateOpen ? 0x22c55e : 0xef4444);
    }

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

    gest.apply(camera, baseFov);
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
    // Buka/tutup gerbang masuk. Bila ditutup saat avatar di dalam, avatar dikembalikan ke depan gerbang.
    setGateOpen(open) {
      gateOpen = !!open;
      if (!gateOpen && pos.z < GATE_Z + 0.85) {
        pos.copy(OUTSIDE());
        target = null;
        heading = Math.PI;
        player.rotation.y = heading;
        camera.position.set(pos.x, 3.3, pos.z + 5.5);
      }
    },
    get gateOpen() { return gateOpen; },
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
