// Pintu keluar 3D di dalam kelas/data center: diklik untuk kembali ke lorong kantor.
import * as THREE from "../vendor/three.module.min.js";
import { mat } from "./characters.js";

function signTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "bold 60px system-ui, sans-serif";
  ctx.fillText("🚪 KELUAR", c.width / 2, 72);
  ctx.font = "26px system-ui, sans-serif";
  ctx.fillText("klik untuk ke lorong", c.width / 2, 112);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Pintu menghadap +z (dipasang di dinding, lalu diputar/ditempatkan pemanggil).
// Mengembalikan { group, hits, setHover(on), update(t) }.
export function makeExitDoor({ w = 1.05, h = 2.25, frameColor = 0x4b5563, leafColor = 0x9a6b43 } = {}) {
  const group = new THREE.Group();
  const frameMat = mat(frameColor);
  const jambGeo = new THREE.BoxGeometry(0.09, h + 0.09, 0.12);
  for (const s of [-1, 1]) {
    const j = new THREE.Mesh(jambGeo, frameMat);
    j.position.set(s * (w / 2 + 0.045), (h + 0.09) / 2, 0.03);
    group.add(j);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.09, 0.12), frameMat);
  head.position.set(0, h + 0.045, 0.03);
  group.add(head);

  const leafMat = mat(leafColor, { roughness: 0.6 });
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), leafMat);
  leaf.position.set(0, h / 2, 0.02);
  group.add(leaf);
  // Kaca kecil di pintu
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.32, h * 0.34), mat(0xcfe8ff, { emissive: 0x9fd0ff, emissiveIntensity: 0.35 }));
  glass.position.set(0, h * 0.68, 0.047);
  group.add(glass);
  // Gagang
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.05), mat(0xd1d5db, { metalness: 0.8, roughness: 0.3 }));
  handle.position.set(w / 2 - 0.2, h * 0.47, 0.075);
  group.add(handle);

  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), new THREE.MeshBasicMaterial({ map: signTexture() }));
  sign.position.set(0, h + 0.28, 0.04);
  group.add(sign);

  const hits = [leaf, glass, handle, sign];
  for (const m of hits) m.userData.exit = true;
  let hover = false;
  return {
    group,
    hits,
    setHover(on) { hover = on; },
    update(t) {
      leafMat.emissive.setHex(0x22c55e);
      leafMat.emissiveIntensity = hover ? 0.35 : 0.08 + Math.sin(t * 2.5) * 0.06;
    },
  };
}
