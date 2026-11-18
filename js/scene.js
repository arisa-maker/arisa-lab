// Ruang kelas 3D sederhana dengan guru dan mahasiswa virtual.
// Karakter dibuat dari bentuk dasar Three.js agar ringan (tanpa file model).
import * as THREE from "../vendor/three.module.min.js";

const SKIN = [0xf1c9a5, 0xd9a57b, 0xc68b5e, 0x8d5a3b, 0xe8b88f];
const SHIRT = [0xe85d75, 0x3fb68b, 0xf2a93b, 0x7a5cd6, 0x2ba6c9, 0xe0734a];
const HAIR = [0x2b1d14, 0x4a3020, 0x111111, 0x6b4a2b];

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
}

function makeCharacter({ skin, shirt, hair, pants = 0x2d3550, hijab = false, scale = 1 }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 6, 12), mat(shirt));
  torso.position.y = 1.05;
  torso.castShadow = true;
  body.add(torso);

  const legGeo = new THREE.CapsuleGeometry(0.1, 0.5, 4, 8);
  for (const x of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(legGeo, mat(pants));
    leg.position.set(x, 0.4, 0);
    leg.castShadow = true;
    body.add(leg);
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
    const h = new THREE.Mesh(
      new THREE.SphereGeometry(0.255, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mat(hair)
    );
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
  root.userData = { body, head, mouth, arms, phase: Math.random() * Math.PI * 2 };
  return root;
}

function makeBoardTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas: c, tex };
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(" ");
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

export function createClassroom(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8f3);
  scene.fog = new THREE.Fog(0xdfe8f3, 14, 26);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a88f, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(sun);

  // Ruangan
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mat(0xc9a77c));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), mat(0xf4efe6));
  back.position.set(0, 3, -4);
  back.receiveShadow = true;
  scene.add(back);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), mat(0xeae3d6));
    w.position.set(s * 7, 3, 3);
    w.rotation.y = -s * Math.PI / 2;
    scene.add(w);
    for (const z of [-1, 3]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), mat(0xbfe3ff, { emissive: 0x9fd0ff, emissiveIntensity: 0.6 }));
      win.position.set(s * 6.98, 2.6, z);
      win.rotation.y = -s * Math.PI / 2;
      scene.add(win);
    }
  }

  // Papan tulis
  const board = makeBoardTexture();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 0.1), mat(0x5a4632));
  frame.position.set(0, 2.5, -3.95);
  scene.add(frame);
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.35), new THREE.MeshBasicMaterial({ map: board.tex }));
  boardMesh.position.set(0, 2.5, -3.89);
  scene.add(boardMesh);

  // Meja guru
  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.8), mat(0x8b5e3c));
  tDesk.position.set(2.2, 0.4, -2.6);
  tDesk.castShadow = tDesk.receiveShadow = true;
  scene.add(tDesk);

  // Guru
  const teacher = makeCharacter({ skin: SKIN[0], shirt: 0x2f6fde, hair: 0x3a3f58, pants: 0x222831, hijab: true, scale: 1.08 });
  teacher.position.set(-0.6, 0, -2.9);
  scene.add(teacher);

  // Meja & mahasiswa
  const students = [];
  const deskGeo = new THREE.BoxGeometry(1.1, 0.08, 0.6);
  const legGeo = new THREE.BoxGeometry(0.06, 0.7, 0.06);
  let k = 0;
  for (const z of [0.2, 2.0]) {
    for (const x of [-2.6, -0.9, 0.9, 2.6]) {
      const desk = new THREE.Group();
      const top = new THREE.Mesh(deskGeo, mat(0xb07a4f));
      top.position.y = 0.74;
      top.castShadow = top.receiveShadow = true;
      desk.add(top);
      for (const [lx, lz] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) {
        const l = new THREE.Mesh(legGeo, mat(0x6b4a2b));
        l.position.set(lx, 0.35, lz);
        desk.add(l);
      }
      desk.position.set(x, 0, z);
      scene.add(desk);

      const st = makeCharacter({
        skin: SKIN[k % SKIN.length],
        shirt: SHIRT[k % SHIRT.length],
        hair: k % 3 === 1 ? [0xd8c8e8, 0xf6d3d3, 0xcde7d8][k % 3] : HAIR[k % HAIR.length],
        hijab: k % 3 === 1,
        scale: 0.82,
      });
      st.position.set(x, -0.12, z + 0.55);
      st.rotation.y = Math.PI; // menghadap papan
      scene.add(st);
      students.push(st);
      k++;
    }
  }

  // Interaksi kamera: geser untuk melihat sekeliling
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, drag = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", (e) => (drag = { x: e.clientX, y: e.clientY, yaw: tYaw, pitch: tPitch }));
  window.addEventListener("pointerup", () => (drag = null));
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    tYaw = THREE.MathUtils.clamp(drag.yaw - (e.clientX - drag.x) * 0.004, -0.7, 0.7);
    tPitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * 0.003, -0.25, 0.35);
  });

  // State animasi
  let talkingUntil = 0;
  let handUp = -1;
  let cheerUntil = 0;

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 68 : 50;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const clock = new THREE.Clock();
  function tick() {
    const t = clock.getElapsedTime();
    const now = performance.now();

    yaw += (tYaw - yaw) * 0.08;
    pitch += (tPitch - pitch) * 0.08;
    const r = 8.2;
    camera.position.set(Math.sin(yaw) * r, 3.4 + pitch * 4, 4.8 + Math.cos(yaw) * (r - 4.8) );
    camera.lookAt(0, 1.6, -2.4);

    // Guru
    const tu = teacher.userData;
    const talking = now < talkingUntil;
    tu.body.position.y = Math.sin(t * 2) * 0.015;
    tu.head.rotation.y = Math.sin(t * 0.7) * 0.35;
    tu.head.rotation.x = talking ? Math.sin(t * 6) * 0.06 : 0;
    tu.mouth.scale.y = talking ? 1 + Math.abs(Math.sin(t * 14)) * 4 : 1;
    tu.arms[1].rotation.x = talking ? -0.6 + Math.sin(t * 3) * 0.5 : -0.1;
    tu.arms[1].rotation.z = talking ? 0.4 : 0.12;
    tu.arms[0].rotation.x = talking ? Math.sin(t * 2.3) * 0.25 : 0;
    // Guru menunjuk papan sesekali
    teacher.rotation.y = talking ? Math.sin(t * 0.5) * 0.5 : 0.2;

    // Mahasiswa
    const cheering = now < cheerUntil;
    students.forEach((s, i) => {
      const u = s.userData;
      u.body.position.y = cheering ? Math.abs(Math.sin(t * 8 + i)) * 0.25 : Math.sin(t * 1.5 + u.phase) * 0.01;
      u.head.rotation.y = Math.sin(t * 0.6 + u.phase) * 0.25;
      u.head.rotation.x = Math.sin(t * 0.9 + u.phase) * 0.08;
      const raise = i === handUp || cheering;
      const target = raise ? Math.PI * 0.95 : 0;
      u.arms[1].rotation.z += ((raise ? -2.9 : 0.12) - u.arms[1].rotation.z) * 0.15;
      u.arms[1].rotation.x += ((raise && i === handUp ? Math.sin(t * 6) * 0.15 : 0) - u.arms[1].rotation.x) * 0.15;
      if (cheering) u.arms[0].rotation.z += (2.9 - u.arms[0].rotation.z) * 0.15;
      else u.arms[0].rotation.z += (-0.12 - u.arms[0].rotation.z) * 0.15;
      void target;
    });

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();

  return {
    setBoard(title, subtitle, color = "#2f6fde") {
      const ctx = board.canvas.getContext("2d");
      ctx.fillStyle = "#1f3b2d";
      ctx.fillRect(0, 0, 1024, 512);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * 1024, Math.random() * 512, 80, 2);
      ctx.fillStyle = color;
      ctx.fillRect(60, 60, 120, 10);
      ctx.fillStyle = "#f5f5ee";
      ctx.font = "bold 64px system-ui, sans-serif";
      wrapText(ctx, title, 60, 150, 900, 74);
      ctx.fillStyle = "#cfe3d4";
      ctx.font = "34px system-ui, sans-serif";
      wrapText(ctx, subtitle, 60, 360, 900, 44);
      board.tex.needsUpdate = true;
    },
    talk(ms) { talkingUntil = performance.now() + ms; },
    stopTalk() { talkingUntil = 0; },
    raiseHand(on) { handUp = on ? Math.floor(Math.random() * students.length) : -1; },
    cheer() { handUp = -1; cheerUntil = performance.now() + 2200; },
  };
}
