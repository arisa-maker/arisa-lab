// Gedung 3D: lorong dengan pintu kelas bernama. Pengunjung menggerakkan
// avatarnya (klik/ketuk lantai, tombol panah, atau WASD) menuju pintu kelas.
import * as THREE from "../vendor/three.module.min.js";
import { mat, makeCharacter, makeNameTag, lookFromId, animateWalk, wrapText } from "./characters.js";

const HALF_W = 4.2; // setengah lebar lorong
const DOOR_GAP = 7; // jarak antarpintu di satu sisi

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

export function createBuilding(container, courses, { onNearDoor, onEnter } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const rows = Math.ceil(courses.length / 2);
  const zStart = 7;
  const zEnd = -4 - rows * DOOR_GAP + 2;
  const zBack = zStart + 10; // ruang di belakang titik awal agar kamera tetap di dalam gedung
  const length = zBack - zEnd;
  const zMid = (zBack + zEnd) / 2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9eef5);
  scene.fog = new THREE.Fog(0xe9eef5, 18, 42);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc2b7a3, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, far: 40 });
  scene.add(sun);
  scene.add(sun.target);

  // Lantai bermotif ubin
  const floorTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#d9d4cb";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#cfc9be";
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
    ctx.strokeStyle = "#bdb6aa";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(HALF_W, length / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, length), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = zMid;
  floor.receiveShadow = true;
  scene.add(floor);

  // Karpet di tengah lorong
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.8, length - 2), mat(0x34507a));
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.005, zMid);
  runner.receiveShadow = true;
  scene.add(runner);

  // Dinding, plafon, lampu
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(length, 4.2), mat(0xf3efe8));
    wall.position.set(s * HALF_W, 2.1, zMid);
    wall.rotation.y = (-s * Math.PI) / 2;
    wall.receiveShadow = true;
    scene.add(wall);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, length), mat(0x9a7b5c));
    skirt.position.set(s * (HALF_W - 0.03), 0.45, zMid);
    scene.add(skirt);
  }
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, length), mat(0xfbfaf7));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.2, zMid);
  scene.add(ceiling);
  for (let z = zBack - 2; z > zEnd + 1; z -= 4) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ color: 0xfffbe8 }));
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 4.18, z);
    scene.add(lamp);
  }

  // Dinding ujung dengan papan nama gedung
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, 4.2), mat(0x2f4466));
  endWall.position.set(0, 2.1, zEnd);
  scene.add(endWall);
  const endSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 1.5),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(1024, 256, (ctx, w, h) => {
        ctx.fillStyle = "#2f4466";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.font = "bold 92px system-ui, sans-serif";
        ctx.fillText("GEDUNG VIRTUAL LAB", w / 2, 128);
        ctx.fillStyle = "#b9cdef";
        ctx.font = "40px system-ui, sans-serif";
        ctx.fillText("Pilih pintu kelas untuk mulai belajar", w / 2, 200);
      }),
    })
  );
  endSign.position.set(0, 2.6, zEnd + 0.02);
  scene.add(endSign);
  // Dinding belakang (pintu masuk)
  const entrance = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, 4.2), mat(0xdfe6ef));
  entrance.position.set(0, 2.1, zBack);
  entrance.rotation.y = Math.PI;
  scene.add(entrance);

  // Tanaman dan bangku sebagai dekorasi
  function plant(x, z) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.45, 16), mat(0xc0643b));
    pot.position.y = 0.22;
    pot.castShadow = true;
    g.add(pot);
    for (const [dx, dy, r] of [[0, 0.75, 0.35], [0.15, 1.0, 0.25], [-0.12, 0.95, 0.24]]) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(0x3e8e57, { flatShading: true }));
      leaf.position.set(dx, dy, 0);
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    scene.add(g);
  }
  function bench(x, z) {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 1.6), mat(0x8b5e3c));
    seat.position.y = 0.45;
    seat.castShadow = true;
    g.add(seat);
    for (const dz of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.08), mat(0x444a55));
      leg.position.set(0, 0.22, dz);
      g.add(leg);
    }
    g.position.set(x, 0, z);
    scene.add(g);
  }

  // Pintu kelas
  const doors = [];
  const clickables = [];
  courses.forEach((c, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 1 - Math.floor(i / 2) * DOOR_GAP - (side > 0 ? 1.2 : 0);
    const open = !c.comingSoon;
    const g = new THREE.Group();
    g.position.set(side * (HALF_W - 0.02), 0, z);
    g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(g);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.12), mat(0x5a4632));
    frame.position.y = 1.35;
    g.add(frame);
    const panelColor = new THREE.Color(open ? c.color : "#8d96a8");
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.5, 0.1), mat(panelColor));
    panel.position.set(0, 1.25, 0.04);
    panel.castShadow = true;
    g.add(panel);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), mat(0xcfe8ff, { emissive: open ? 0x7fb8ff : 0x000000, emissiveIntensity: 0.4 }));
    win.position.set(0, 1.8, 0.1);
    g.add(win);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), mat(0xe8c56a, { metalness: 0.6, roughness: 0.3 }));
    knob.position.set(0.55, 1.15, 0.12);
    g.add(knob);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.9),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(780, 270, (ctx, w, h) => {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = open ? c.color : "#8d96a8";
          ctx.fillRect(0, 0, 18, h);
          ctx.fillStyle = "#6a7387";
          ctx.font = "600 34px system-ui, sans-serif";
          ctx.fillText(`R. ${101 + i}  ·  ${c.code}`, 44, 58);
          ctx.fillStyle = "#1c2333";
          ctx.font = "bold 58px system-ui, sans-serif";
          wrapText(ctx, c.title, 44, 132, w - 80, 62);
          ctx.font = "600 30px system-ui, sans-serif";
          ctx.fillStyle = open ? "#1f9d63" : "#c27a12";
          ctx.fillText(open ? "● Kelas dibuka" : "● Segera dibuka", 44, h - 26);
        }),
      })
    );
    sign.position.set(0, 3.25, 0.08);
    g.add(sign);

    for (const m of [panel, sign, win, frame]) {
      m.userData.courseId = c.id;
      clickables.push(m);
    }
    const front = new THREE.Vector3(side * (HALF_W - 1.3), 0, z);
    doors.push({ course: c, front, side, panel, open });
    plant(side * (HALF_W - 0.45), z - 2.2);
    if (i % 2 === 1) bench(-side * (HALF_W - 0.4), z - 3.6);
  });
  plant(-HALF_W + 0.45, zStart - 0.6);
  plant(HALF_W - 0.45, zStart - 0.6);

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
      pendingDoor = null;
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
    if (hitDoor) return walkToCourse(hitDoor.object.userData.courseId);
    const hit = ray.intersectObject(floor)[0] || ray.intersectObject(runner)[0];
    if (hit) {
      target = clampPos(hit.point.clone());
      pendingDoor = null;
    }
  });
  el.addEventListener("pointermove", (e) => {
    if (down) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.dragged = true;
      if (down.dragged) {
        heading -= (e.clientX - down.lastX) * 0.008;
        target = null;
        pendingDoor = null;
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
    v.x = THREE.MathUtils.clamp(v.x, -HALF_W + 0.6, HALF_W - 0.6);
    v.z = THREE.MathUtils.clamp(v.z, zEnd + 1, zStart - 0.8);
    v.y = 0;
    return v;
  }

  function walkToCourse(id) {
    const d = doors.find((d) => d.course.id === id);
    if (!d) return;
    target = d.front.clone();
    pendingDoor = d;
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
    for (const d of doors) {
      const glow = d === nearDoor ? 0.35 + Math.sin(t * 4) * 0.15 : 0;
      d.panel.material.emissive.set(d.open ? d.course.color : "#8d96a8");
      d.panel.material.emissiveIntensity = glow;
    }

    // Kamera mengikuti dari belakang badan avatar
    const face = player.rotation.y;
    const fx = Math.sin(face), fz = Math.cos(face);
    camPos.set(pos.x - fx * 5.5, 3.3, pos.z - fz * 5.5);
    camPos.x = THREE.MathUtils.clamp(camPos.x, -HALF_W + 0.35, HALF_W - 0.35);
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
    // Untuk tombol layar sentuh: hold("arrowleft", true/false)
    hold(k, on) {
      if (on) { keys.add(k); target = null; pendingDoor = null; } else keys.delete(k);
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
