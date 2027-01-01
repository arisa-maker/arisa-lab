// Karakter 3D (dibentuk lewat kode, tanpa file model) dan label nama melayang.
import * as THREE from "../vendor/three.module.min.js";

export const SKIN = [0xf1c9a5, 0xd9a57b, 0xc68b5e, 0x8d5a3b, 0xe8b88f];
export const SHIRT = [0xe85d75, 0x3fb68b, 0xf2a93b, 0x7a5cd6, 0x2ba6c9, 0xe0734a];
export const HAIR = [0x2b1d14, 0x4a3020, 0x111111, 0x6b4a2b];
export const HIJAB = [0xd8c8e8, 0xf6d3d3, 0xcde7d8, 0x2f3b59];

export const HAIR_STYLES = ["pendek", "belah", "panjang", "ikal", "cepol"];
export const OUTFITS = ["kemeja", "hoodie", "kaos"]; // "blazer" dipakai guru dan resepsionis
export const PANTS = [0x2d3550, 0x3b4252, 0x1f2937, 0x5b4a3a];

export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
}

// Ciri avatar yang konsisten dari sebuah id (agar tiap orang punya tampilan tetap).
export function lookFromId(id = "") {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hijab = h % 3 === 0;
  return {
    skin: SKIN[h % SKIN.length],
    shirt: SHIRT[(h >>> 3) % SHIRT.length],
    hair: hijab ? HIJAB[(h >>> 5) % HIJAB.length] : HAIR[(h >>> 5) % HAIR.length],
    hijab,
    style: HAIR_STYLES[(h >>> 7) % HAIR_STYLES.length],
    outfit: OUTFITS[(h >>> 10) % OUTFITS.length],
    pants: PANTS[(h >>> 12) % PANTS.length],
    glasses: (h >>> 14) % 4 === 0,
    backpack: true,
  };
}

// ---------- Pembuat bentuk ----------
// Setiap bagian kaku (badan, kepala, lengan, …) digabung menjadi satu mesh dengan
// warna per titik, jadi satu orang hanya ±11 mesh walau detailnya banyak.
const SHARED = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  return k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color(0xffffff), k);
};

function builder() {
  const pos = [], nor = [], col = [], idx = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    add(geo, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
      m.compose(V(...p), q.setFromEuler(e.set(...r)), V(...s));
      geo.applyMatrix4(m);
      const c = color.isColor ? color : new THREE.Color(color);
      const P = geo.attributes.position, N = geo.attributes.normal, base = pos.length / 3;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i), P.getY(i), P.getZ(i));
        nor.push(N.getX(i), N.getY(i), N.getZ(i));
        col.push(c.r, c.g, c.b);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(geo.index.getX(i) + base);
      else for (let i = 0; i < P.count; i++) idx.push(i + base);
      geo.dispose();
      return this;
    },
    ball(color, p, s, r, seg = 14) { return this.add(new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7)), color, p, s, r); },
    // Batang dari titik a ke b (jari-jari r1 di a, r2 di b) dengan ujung membulat
    limb(color, a, b, r1, r2 = r1, seg = 12) {
      const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
      const rot = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
      const mid = A.clone().add(B).multiplyScalar(0.5);
      this.add(new THREE.CylinderGeometry(r2, r1, len, seg, 1, true), color, mid.toArray(), [1, 1, 1], [rot.x, rot.y, rot.z]);
      this.ball(color, a, [r1, r1, r1], undefined, seg);
      return this.ball(color, b, [r2, r2, r2], undefined, seg);
    },
    mesh() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const o = new THREE.Mesh(g, SHARED);
      o.castShadow = true;
      return o;
    },
  };
}

// Permukaan dari fungsi f(u, v) -> [x, y, z], u dan v dari 0 sampai 1.
function surface(nu, nv, f) {
  const p = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // Bentuk melingkar: samakan arah cahaya di sambungan supaya tidak ada garis
  const N = g.attributes.normal, n = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1), b = a + nu;
    if (Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]) > 1e-5) continue;
    n.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, n.x, n.y, n.z);
    N.setXYZ(b, n.x, n.y, n.z);
  }
  return g;
}

// Interpolasi halus tabel [[y, r], …] (y naik)
function curve(tab, y) {
  if (y <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++)
    if (y <= tab[i][0]) {
      const [y0, r0] = tab[i - 1], [y1, r1] = tab[i], k = (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * k * k * (3 - 2 * k);
    }
  return tab[tab.length - 1][1];
}

const DEPTH = 0.68; // tebal badan dibanding lebarnya
const TAU = Math.PI * 2;
// Kepala: elips dengan rahang menyempit. Pusat kepala di (0, 0, 0), wajah ke arah +z.
const HX = 0.158, HY = 0.2, HZ = 0.178;
const jaw = (y) => (y < 0 ? 1 - 0.3 * Math.pow(Math.min(1, -y / HY), 2) : 1);
const faceZ = (x, y) => HZ * jaw(y) * Math.sqrt(Math.max(0, 1 - (y / HY) ** 2 - (x / (HX * jaw(y))) ** 2));

// Rambut sebagai kulit tipis di luar kepala; low(phi) = batas bawah (sudut dari puncak), phi 0 = depan.
function hairShell(low, { grow = 1.07, lift = 0, bump = null } = {}) {
  return surface(40, 15, (u, v) => {
    const phi = u * TAU;
    const edge = v > 0.93; // baris terakhir ditarik ke kulit kepala supaya tepinya tertutup
    const th = Math.min(1, v / 0.93) * low(phi);
    const k = edge ? 0.97 : grow + (bump ? bump(phi, th) : 0);
    const y = Math.cos(th) * HY;
    const j = jaw(y);
    return [Math.sin(th) * Math.sin(phi) * HX * j * k, y * k + (edge ? 0 : lift), Math.sin(th) * Math.cos(phi) * HZ * j * k];
  });
}

function addHair(b, style, color) {
  const back = (phi) => (1 - Math.cos(phi)) / 2; // 0 di depan, 1 di belakang
  const line = (front, side, nape, part = 0) => (phi) => {
    const k = back(phi);
    const base = k < 0.5 ? front + (side - front) * THREE.MathUtils.smoothstep(k, 0.12, 0.42) : side + (nape - side) * THREE.MathUtils.smoothstep(k, 0.5, 0.85);
    return Math.PI * (base + part * Math.sin(phi) * (1 - k));
  };
  const dark = shade(color, -0.25);
  if (style === "ikal") {
    b.add(hairShell(line(0.3, 0.52, 0.66), { grow: 1.16, lift: 0.01, bump: (p, t) => 0.045 * Math.sin(p * 9) * Math.sin(t * 11) }), color);
  } else if (style === "panjang") {
    b.add(hairShell(line(0.29, 0.56, 0.72, 0.05), { grow: 1.1, lift: 0.006 }), color);
    // Rambut belakang jatuh ke punggung atas
    b.add(surface(24, 10, (u, v) => {
      const phi = Math.PI * (0.56 + 0.88 * u); // dari telinga ke telinga lewat belakang
      const w = 1 + 0.03 * Math.sin(u * 34) * v;
      return [Math.sin(phi) * (0.172 - 0.01 * v) * w, 0.03 - v * 0.33, Math.cos(phi) * (0.193 + 0.008 * v) * w - 0.004];
    }), color);
  } else if (style === "cepol") {
    b.add(hairShell(line(0.29, 0.53, 0.68, 0.03), { grow: 1.07 }), color);
    b.ball(color, [0, 0.13, -0.18], [0.078, 0.072, 0.07]);
    b.add(new THREE.TorusGeometry(0.045, 0.013, 8, 18), dark, [0, 0.105, -0.145], [1, 1, 1], [0.6, 0, 0]);
  } else if (style === "belah") {
    b.add(hairShell(line(0.29, 0.5, 0.64, 0.07), { grow: 1.09, lift: 0.01 }), color);
    b.ball(color, [0.04, 0.165, 0.085], [0.115, 0.045, 0.075], [0.35, 0.2, -0.28]);
  } else {
    b.add(hairShell(line(0.31, 0.49, 0.62), { grow: 1.07, lift: 0.012 }), color);
    b.ball(color, [0, 0.17, 0.07], [0.115, 0.042, 0.09], [0.35, 0, 0]);
  }
}

function addHijabHead(b, color) {
  // Kerudung mengelilingi wajah: sudut diukur dari sumbu wajah (+z)
  b.add(surface(40, 16, (u, v) => {
    const beta = u * TAU;
    const up = Math.sin(beta);
    const open = Math.PI * (up > 0 ? 0.33 - 0.045 * up : 0.33 + 0.05 * -up);
    const lip = v < 0.07;
    const a = lip ? open : open + (Math.PI - open) * ((v - 0.07) / 0.93);
    const k = lip ? 0.97 : 1.12;
    const y = Math.sin(a) * Math.sin(beta) * HY;
    return [Math.sin(a) * Math.cos(beta) * HX * k * 1.03, y * k, Math.cos(a) * HZ * k];
  }), color);
}

// Kain kerudung yang jatuh di bahu dan dada (ikut badan, bukan kepala)
function addHijabDrape(b, color) {
  const prof = [[0, 0.118], [0.2, 0.112], [0.42, 0.212], [0.8, 0.236], [1, 0.24]];
  b.add(surface(48, 14, (u, v) => {
    const phi = u * TAU, front = Math.cos(phi);
    const bottom = 1.25 - 0.1 * Math.max(0, front) ** 2 - 0.06 * Math.max(0, -front);
    const r = curve(prof, v) * (1 + 0.03 * v * Math.sin(phi * 11 + v * 3));
    const top = 1.455 - 0.055 * Math.max(0, front); // di bawah dagu
    return [Math.sin(phi) * r * (1 + 0.1 * v), top + (bottom - top) * v, Math.cos(phi) * r * (1 - 0.27 * v) + 0.004];
  }), color);
  b.ball(0xe8c56a, [0.108, 1.302, 0.162], [0.011, 0.011, 0.008]); // bros
}

function addFace(b, skin, { female, glasses, brow }) {
  const skinD = shade(skin, -0.14);
  b.add(surface(32, 22, (u, v) => {
    const phi = u * TAU, th = v * Math.PI, y = Math.cos(th) * HY, j = jaw(y);
    return [Math.sin(th) * Math.sin(phi) * HX * j, y, Math.sin(th) * Math.cos(phi) * HZ * j];
  }), skin);
  // Hidung
  b.ball(skin, [0, -0.028, faceZ(0, -0.028) + 0.006], [0.019, 0.016, 0.02]);
  b.ball(skin, [0, 0.0, faceZ(0, 0) - 0.002], [0.011, 0.036, 0.014]);
  for (const s of [-1, 1]) {
    // Telinga
    b.ball(skin, [s * (HX + 0.004), -0.008, -0.008], [0.016, 0.036, 0.024]);
    b.ball(skinD, [s * (HX + 0.014), -0.006, -0.002], [0.007, 0.022, 0.013]);
    // Mata: putih, iris, kilau, garis bulu mata
    const x = s * 0.056, y = 0.02, z = faceZ(x, y);
    b.ball(0xffffff, [x, y, z - 0.003], [0.025, 0.0185, 0.011], [0, s * 0.3, 0]);
    b.ball(0x4a2c17, [x - s * 0.001, y, z + 0.0055], [0.0125, 0.0135, 0.005], [0, s * 0.3, 0], 12);
    b.ball(0x0c0806, [x - s * 0.001, y, z + 0.0085], [0.0068, 0.0075, 0.004], undefined, 10);
    b.ball(0xffffff, [x + 0.005, y + 0.006, z + 0.0115], [0.003, 0.003, 0.002], undefined, 8);
    b.add(new THREE.TorusGeometry(0.025, female ? 0.0036 : 0.0026, 6, 14, Math.PI * 0.86), 0x1c120c, [x, y + 0.002, z + 0.002], [1, 0.78, 1], [0, s * 0.3, Math.PI * 0.07]);
    // Alis
    b.limb(brow, [s * 0.034, 0.0595, faceZ(0.034, 0.0595) + 0.001], [s * 0.081, 0.0585, faceZ(0.081, 0.0585) + 0.001], female ? 0.0045 : 0.0065, 0.003, 8);
    // Rona pipi
    b.ball(new THREE.Color(skin).lerp(new THREE.Color(0xe8776b), 0.16), [s * 0.078, -0.045, faceZ(0.078, -0.045) - 0.003], [0.023, 0.016, 0.006], [0, s * 0.6, 0]);
    if (glasses) {
      b.add(new THREE.TorusGeometry(0.036, 0.0038, 6, 24), 0x20242e, [x * 1.02, y, 0.187], [1, 0.9, 1], [0, s * 0.14, 0]);
      b.limb(0x20242e, [s * 0.093, 0.024, 0.18], [s * 0.165, 0.012, 0.01], 0.0034, 0.0034, 6);
    }
  }
  if (glasses) b.limb(0x20242e, [-0.022, 0.026, 0.191], [0.022, 0.026, 0.191], 0.0034, 0.0034, 6);
  // Senyum
  const zs = faceZ(0, -0.085);
  b.add(new THREE.TorusGeometry(0.046, 0.0046, 6, 18, Math.PI * 0.62), 0xa5484a, [0, -0.043, zs - 0.004], [1, 1, 1], [-0.28, 0, Math.PI * 1.19]);
}

// options: skin, shirt, hair, pants, hijab, scale wajib/umum; sisanya opsional:
// style (HAIR_STYLES), outfit ("kemeja" | "hoodie" | "kaos" | "blazer"), glasses, backpack.
export function makeCharacter({ skin, shirt, hair, pants, hijab = false, scale = 1, style, outfit, glasses, backpack = false }) {
  const seed = (skin ^ (shirt >> 2) ^ (hair << 1)) >>> 0;
  style ??= HAIR_STYLES[seed % HAIR_STYLES.length];
  outfit ??= OUTFITS[(seed >>> 3) % OUTFITS.length];
  if (outfit !== "blazer" && !OUTFITS.includes(outfit)) outfit = "kaos"; // nilai tak dikenal
  pants ??= PANTS[(seed >>> 5) % PANTS.length];
  glasses ??= seed % 5 === 0;
  const female = hijab || style === "panjang" || style === "cepol";
  const long = outfit !== "kaos" || hijab; // lengan panjang
  const top = shade(shirt, 0), topD = shade(shirt, -0.2), trouser = new THREE.Color(pants);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // ---------- Badan ----------
  const SHX = hijab ? 0.158 : female ? 0.166 : 0.186; // jarak bahu
  const wide = female ? 1.02 : 1.14;
  const prof = female
    ? [[0.8, 0.178], [0.88, 0.18], [1.06, 0.142], [1.24, 0.17], [1.33, 0.165], [1.4, 0.085], [1.43, 0.06]]
    : [[0.8, 0.166], [0.88, 0.164], [1.04, 0.152], [1.24, 0.178], [1.34, 0.172], [1.405, 0.09], [1.435, 0.062]];
  const hem = hijab ? 0.66 : outfit === "blazer" ? 0.76 : outfit === "hoodie" ? 0.83 : 0.8;
  if (hijab) prof.unshift([0.66, 0.21]);
  else if (hem < 0.8) prof.unshift([hem, prof[0][1] + 0.014]);
  const rad = (y) => curve(prof, y);
  // Tunik melebar ke depan dan belakang supaya kaki leluasa melangkah
  const dep = (y) => (hijab ? DEPTH + 0.3 * THREE.MathUtils.smoothstep(0.92 - y, 0, 0.26) : DEPTH);
  const front = (x, y, off = 0.004) => rad(y) * dep(y) * Math.sqrt(Math.max(0, 1 - (x / (rad(y) * wide)) ** 2)) + off;
  const b = builder();
  b.add(surface(32, 30, (u, v) => {
    const y = 1.435 + (hem - 1.435) * v, r = rad(y), a = u * TAU;
    return [Math.sin(a) * r * wide, y, Math.cos(a) * r * dep(y)];
  }), top);
  b.ball(trouser, [0, 0.84, 0], [0.142 * wide, 0.085, 0.092]); // pinggul
  // Tempelan yang mengikuti lekuk dada: x dari l(y) sampai r(y)
  const patch = (color, y1, y0, l, r, off) =>
    b.add(surface(6, 12, (u, v) => {
      const y = y1 + (y0 - y1) * v, x = l(y) + (r(y) - l(y)) * u;
      return [x, y, front(x, y, off)];
    }), color);
  // Leher
  b.limb(hijab ? hair : skin, [0, 1.38, -0.005], [0, 1.47, 0], hijab ? 0.085 : 0.056, hijab ? 0.088 : 0.053);

  if (outfit === "blazer") {
    const w = (y) => Math.max(0, (y - 1.1) * 0.2);
    patch(0xf8fafc, 1.41, 1.1, (y) => -w(y), w, 0.004);
    for (const s of [-1, 1]) {
      const inner = (y) => s * w(y), outer = (y) => s * (w(y) + 0.036 * Math.sin(Math.PI * THREE.MathUtils.clamp((y - 1.08) / 0.34, 0, 1)) + 0.002);
      patch(topD, 1.41, 1.1, s > 0 ? inner : outer, s > 0 ? outer : inner, 0.008);
      patch(topD, 0.95, 0.935, (y) => s * 0.09 - 0.035, (y) => s * 0.09 + 0.035, 0.005); // saku
    }
    patch(topD, 1.1, hem + 0.01, () => -0.002, () => 0.002, 0.005);
    for (const y of [1.06, 0.97]) b.ball(0x1f2430, [0.012, y, front(0.012, y, 0.003)], [0.008, 0.008, 0.005], undefined, 8);
  } else if (outfit === "hoodie") {
    b.add(new THREE.TorusGeometry(0.085, 0.03, 8, 22), topD, [0, 1.405, -0.022], [1.05, 1, 1], [Math.PI / 2 - 0.25, 0, 0]);
    if (!hijab) b.ball(topD, [0, 1.35, -0.115], [0.115, 0.095, 0.05]); // tudung di punggung
    patch(topD, 1.0, 0.88, (y) => -0.06 - (1 - y) * 0.35, (y) => 0.06 + (1 - y) * 0.35, 0.007); // saku depan
    for (const s of [-1, 1]) b.limb(0xf1f5f9, [s * 0.03, 1.36, front(0.03, 1.36, 0.01)], [s * 0.034, 1.23, front(0.034, 1.23, 0.006)], 0.0045, 0.0045, 6);
  } else if (outfit === "kemeja") {
    patch(topD, 1.4, hem + 0.005, () => -0.011, () => 0.011, 0.004);
    for (const y of [1.33, 1.24, 1.15, 1.06, 0.97, 0.88]) b.ball(0xf8fafc, [0, y, front(0, y, 0.006)], [0.006, 0.006, 0.004], undefined, 8);
    patch(topD, 1.25, 1.165, () => 0.055, () => 0.115, 0.004); // saku dada
    if (!hijab) for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.06, 0.008, 0.045), shade(shirt, 0.18), [s * 0.04, 1.408, 0.055], [1, 1, 1], [0.95, s * 0.35, s * -0.35]);
    if (!hijab) b.add(new THREE.CylinderGeometry(0.06, 0.066, 0.035, 20, 1, true), shade(shirt, 0.18), [0, 1.42, -0.002]);
  } else {
    b.add(new THREE.TorusGeometry(0.063, 0.009, 8, 22), topD, [0, 1.418, 0.002], [1.02, 1, 1], [Math.PI / 2, 0, 0]);
    patch(shade(shirt, 0.55), 1.22, 1.16, () => -0.07, () => 0.07, 0.004); // garis di dada
  }
  if (hijab) addHijabDrape(b, hair);
  // Kartu identitas dengan tali
  if (outfit !== "hoodie") {
    const yb = hijab ? 1.07 : 1.13;
    for (const s of [-1, 1]) patch(0x1d4ed8, hijab ? 1.16 : 1.4, yb + 0.03, (y) => s * (y - yb) * 0.2 - 0.005, (y) => s * (y - yb) * 0.2 + 0.005, 0.011);
    b.add(new THREE.BoxGeometry(0.062, 0.084, 0.004), 0xffffff, [0, yb - 0.02, front(0, yb - 0.02, 0.013)]);
    b.add(new THREE.BoxGeometry(0.062, 0.02, 0.005), 0x1d4ed8, [0, yb + 0.013, front(0, yb - 0.02, 0.0135)]);
    b.add(new THREE.BoxGeometry(0.024, 0.028, 0.005), 0x94a3b8, [-0.012, yb - 0.018, front(0, yb - 0.02, 0.0135)]);
  }
  if (backpack) {
    const bag = 0x334155;
    // Kotak bersudut bulat (superelips)
    const pw = (x, k) => Math.sign(x) * Math.abs(x) ** k;
    const rbox = (c, [x, y, z], [w, h, d]) => b.add(surface(28, 18, (u, v) => {
      const a = u * TAU, t = v * Math.PI, q = pw(Math.sin(t), 0.45);
      return [x + w * q * pw(Math.sin(a), 0.45), y + h * pw(Math.cos(t), 0.45), z + d * q * pw(Math.cos(a), 0.45)];
    }), c);
    rbox(bag, [0, 1.13, -0.185], [0.125, 0.175, 0.07]);
    rbox(0x475569, [0, 1.055, -0.262], [0.092, 0.075, 0.024]);
    b.limb(0x94a3b8, [-0.07, 1.118, -0.287], [0.07, 1.118, -0.287], 0.003, 0.003, 6);
    b.add(new THREE.TorusGeometry(0.028, 0.007, 6, 14), 0x1e293b, [0, 1.315, -0.17]);
    // Tali tas di atas bahu (di balik kerudung tidak terlihat)
    if (!hijab) for (const s of [-1, 1]) b.add(surface(2, 18, (u, v) => {
      const a = Math.PI * (0.06 + 0.88 * v), x = s * (0.118 + 0.01 * Math.sin(a)) + (u - 0.5) * 0.034;
      return [x, 1.14 + Math.sin(a) * 0.262, Math.cos(a) * 0.145 + 0.012];
    }), 0x1e293b);
  }
  body.add(b.mesh());

  // ---------- Kaki: pinggul -> lutut ----------
  const legs = [], knees = [];
  const shoe = outfit === "blazer" ? 0x1f2430 : 0xf1f5f9, sole = outfit === "blazer" ? 0x111111 : 0xcbd5e1;
  for (const x of [-0.083, 0.083]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.85, 0);
    pivot.add(builder().limb(trouser, [0, -0.02, 0], [0, -0.39, 0], 0.073, 0.06).mesh());
    const knee = new THREE.Group();
    knee.position.y = -0.39;
    const k = builder();
    k.limb(trouser, [0, 0, 0], [0, -0.35, -0.004], 0.06, 0.05);
    k.add(new THREE.CylinderGeometry(0.052, 0.056, 0.04, 14), shade(pants, -0.18), [0, -0.365, -0.003]);
    k.ball(shoe, [0, -0.415, 0.035], [0.049, 0.038, 0.105]);
    k.ball(shoe, [0, -0.4, -0.02], [0.046, 0.045, 0.055]);
    k.add(new THREE.CylinderGeometry(1, 1, 0.022, 20), sole, [0, -0.442, 0.03], [0.052, 1, 0.112]);
    knee.add(k.mesh());
    pivot.add(knee);
    body.add(pivot);
    legs.push(pivot);
    knees.push(knee);
  }

  // ---------- Lengan: bahu -> siku -> tangan ----------
  const arms = [], elbows = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * SHX, 1.335, 0);
    const a = builder();
    const r = hijab ? 0.043 : female ? 0.048 : 0.056;
    if (long) a.limb(top, [0, 0, 0], [0, -0.25, 0], r, r * 0.88);
    else {
      a.ball(top, [0, 0, 0], [r, r, r]);
      a.limb(skin, [0, -0.08, 0], [0, -0.25, 0], r * 0.76, r * 0.72);
      a.add(new THREE.CylinderGeometry(r, r * 1.1, 0.15, 14), top, [0, -0.075, 0]);
    }
    pivot.add(a.mesh());
    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    const f = builder();
    f.limb(long ? top : skin, [0, 0, 0], [0, -0.21, 0], r * (long ? 0.88 : 0.72), r * (long ? 0.74 : 0.58));
    if (long) f.add(new THREE.CylinderGeometry(r * 0.78, r * 0.8, 0.03, 14), outfit === "blazer" ? 0xf8fafc : topD, [0, -0.222, 0]);
    // Tangan: telapak, empat jari, ibu jari (telapak menghadap badan)
    f.limb(skin, [0, -0.22, 0], [0, -0.25, 0], 0.026, 0.026, 10);
    f.ball(skin, [0, -0.275, 0.002], [0.019, 0.04, 0.034]);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.0155;
      f.limb(skin, [0, -0.3, z], [-side * 0.01, -0.342 + Math.abs(i - 1.3) * 0.006, z * 0.92], 0.0088, 0.0075, 7);
    }
    f.limb(skin, [0, -0.262, 0.026], [-side * 0.006, -0.3, 0.046], 0.0105, 0.0085, 7);
    if (side === -1) f.add(new THREE.TorusGeometry(0.029, 0.007, 6, 16), 0x1f2937, [0, -0.243, 0], [1, 1, 1], [Math.PI / 2, 0, 0]); // jam tangan
    elbow.add(f.mesh());
    elbow.rotation.x = -0.18;
    pivot.add(elbow);
    pivot.rotation.z = side * 0.12;
    body.add(pivot);
    arms.push(pivot);
    elbows.push(elbow);
  }

  // ---------- Kepala ----------
  const head = new THREE.Group();
  head.position.y = 1.585;
  body.add(head);
  const h = builder();
  const brow = hijab ? 0x2b1d14 : shade(hair, -0.2);
  addFace(h, skin, { female, glasses, brow });
  if (hijab) addHijabHead(h, hair);
  else addHair(h, style, hair);
  const face = h.mesh();
  head.add(face);
  // Mulut terpisah: skala y dipakai untuk animasi bicara
  const mouth = builder().ball(0x7a2e33, [0, 0, 0], [0.026, 0.0038, 0.006], undefined, 12).mesh();
  mouth.castShadow = false;
  mouth.position.set(0, -0.087, faceZ(0, -0.087) + 0.001);
  head.add(mouth);
  // Kelopak mata: hanya tampil saat berkedip
  const lb = builder();
  for (const s of [-1, 1]) lb.ball(shade(skin, -0.07), [s * 0.056, 0.02, faceZ(0.056, 0.02) + 0.001], [0.027, 0.0205, 0.014], [0, s * 0.3, 0]);
  const lids = lb.mesh();
  lids.castShadow = false;
  lids.visible = false;
  head.add(lids);

  root.scale.setScalar(scale);
  const phase = Math.random() * TAU;
  root.userData = { body, head, mouth, arms, legs, elbows, knees, phase, walk: 0 };

  // Gerak kecil otomatis tiap kali digambar: berkedip, dan siku mengikuti posisi lengan.
  let blinkAt = performance.now() + 1000 + Math.random() * 4000;
  face.onBeforeRender = () => {
    const now = performance.now();
    if (now > blinkAt + 130) blinkAt = now + 2200 + Math.random() * 3500;
    lids.visible = now > blinkAt;
    if (root.userData.walk > 0) return;
    for (let i = 0; i < 2; i++) {
      const fwd = THREE.MathUtils.clamp(-arms[i].rotation.x, 0, 1.3);
      const up = Math.abs(arms[i].rotation.z) > 1;
      // Menekuk saat memberi isyarat, lurus saat menunjuk atau mengangkat tangan
      const want = up ? -0.12 : -0.18 - 1.05 * Math.sin((fwd / 1.3) * Math.PI);
      elbows[i].rotation.x += (want - elbows[i].rotation.x) * 0.2;
    }
  };
  return root;
}

// Animasi berjalan: amount 0 (diam) sampai 1 (berjalan penuh).
export function animateWalk(ch, t, amount) {
  const u = ch.userData;
  // Mulai dan berhenti dengan halus
  u.walk += (amount - u.walk) * 0.25;
  if (amount === 0 && u.walk < 0.02) u.walk = 0;
  const a = u.walk, w = Math.sin(t * 9), c = Math.cos(t * 9);
  const s = w * 0.5 * a;
  u.legs[0].rotation.x = s;
  u.legs[1].rotation.x = -s;
  // Lutut menekuk pada kaki yang sedang melangkah ke depan
  u.knees[0].rotation.x = Math.max(0, -c) * 0.85 * a;
  u.knees[1].rotation.x = Math.max(0, c) * 0.85 * a;
  u.arms[0].rotation.x = -s * 0.85;
  u.arms[1].rotation.x = s * 0.85;
  if (a > 0) for (const e of u.elbows) e.rotation.x = -0.18 - 0.35 * a;
  u.body.position.y = Math.abs(c) * 0.03 * a;
  u.body.rotation.x = 0.04 * a;
  u.body.rotation.y = w * 0.06 * a;
}

// Label nama melayang (sprite). Teks digambar ke canvas, aman dari HTML.
export function makeNameTag(text, { bg = "rgba(20,28,45,.82)", fg = "#fff", accent = null } = {}) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const font = "600 44px system-ui, sans-serif";
  ctx.font = font;
  const w = Math.min(900, Math.ceil(ctx.measureText(text).width) + 56);
  c.width = w;
  c.height = 84;
  ctx.font = font;
  ctx.fillStyle = bg;
  const r = 30;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, 84, r);
  ctx.fill();
  if (accent) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(30, 42, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(text, accent ? 48 : 28, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  const hgt = 0.28;
  sp.scale.set((hgt * w) / 84, hgt, 1);
  sp.renderOrder = 10;
  return sp;
}

export function wrapText(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
}
