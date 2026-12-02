// Karakter 3D sederhana (dari bentuk dasar) dan label nama melayang.
import * as THREE from "../vendor/three.module.min.js";

export const SKIN = [0xf1c9a5, 0xd9a57b, 0xc68b5e, 0x8d5a3b, 0xe8b88f];
export const SHIRT = [0xe85d75, 0x3fb68b, 0xf2a93b, 0x7a5cd6, 0x2ba6c9, 0xe0734a];
export const HAIR = [0x2b1d14, 0x4a3020, 0x111111, 0x6b4a2b];
export const HIJAB = [0xd8c8e8, 0xf6d3d3, 0xcde7d8, 0x2f3b59];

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
    shirt: SHIRT[(h >> 3) % SHIRT.length],
    hair: hijab ? HIJAB[(h >> 5) % HIJAB.length] : HAIR[(h >> 5) % HAIR.length],
    hijab,
  };
}

export function makeCharacter({ skin, shirt, hair, pants = 0x2d3550, hijab = false, scale = 1 }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 6, 12), mat(shirt));
  torso.position.y = 1.05;
  torso.castShadow = true;
  body.add(torso);

  const legGeo = new THREE.CapsuleGeometry(0.1, 0.5, 4, 8);
  const legs = [];
  for (const x of [-0.12, 0.12]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.72, 0);
    const leg = new THREE.Mesh(legGeo, mat(pants));
    leg.position.y = -0.32;
    leg.castShadow = true;
    pivot.add(leg);
    body.add(pivot);
    legs.push(pivot);
  }

  const head = new THREE.Group();
  head.position.y = 1.62;
  body.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), mat(skin));
  face.castShadow = true;
  head.add(face);

  if (hijab) {
    const h = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 24, 16, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI * 0.75),
      mat(hair)
    );
    h.rotation.y = Math.PI;
    head.add(h);
    const drape = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.35, 20, 1, true), mat(hair, { side: THREE.DoubleSide }));
    drape.position.y = -0.22;
    head.add(drape);
  } else {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.255, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(hair));
    h.position.y = 0.02;
    h.rotation.x = -0.25;
    head.add(h);
  }

  const eyeGeo = new THREE.SphereGeometry(0.03, 8, 8);
  const eyeMat = mat(0x111111);
  for (const x of [-0.08, 0.08]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(x, 0.03, 0.22);
    head.add(e);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.02), mat(0x8a3b3b));
  mouth.position.set(0, -0.08, 0.225);
  head.add(mouth);

  const armGeo = new THREE.CapsuleGeometry(0.075, 0.45, 4, 8);
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 1.35, 0);
    const arm = new THREE.Mesh(armGeo, mat(shirt));
    arm.position.y = -0.27;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(skin));
    hand.position.y = -0.55;
    pivot.add(hand);
    pivot.rotation.z = side * 0.12;
    body.add(pivot);
    arms.push(pivot);
  }

  root.scale.setScalar(scale);
  root.userData = { body, head, mouth, arms, legs, phase: Math.random() * Math.PI * 2 };
  return root;
}

// Animasi berjalan: amount 0 (diam) sampai 1 (berjalan penuh).
export function animateWalk(ch, t, amount) {
  const u = ch.userData;
  const s = Math.sin(t * 9) * 0.6 * amount;
  u.legs[0].rotation.x = s;
  u.legs[1].rotation.x = -s;
  u.arms[0].rotation.x = -s * 0.8;
  u.arms[1].rotation.x = s * 0.8;
  u.body.position.y = Math.abs(Math.sin(t * 9)) * 0.05 * amount;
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
