// Ruang kelas 3D: guru, mahasiswa virtual, dan pengguna sungguhan yang sedang
// berada di kelas yang sama (tampil di kursi dengan label nama).
import * as THREE from "../vendor/three.module.min.js";
import { mat, makeCharacter, makeNameTag, lookFromId, SKIN, SHIRT, HAIR, HIJAB } from "./characters.js";
import { BOARD_W, BOARD_H, parseBlocks, layoutBoard, drawBoard } from "./board.js";
import { makeExitDoor } from "./exitdoor.js";
import { createWalker } from "./walker.js";
import { attachGestures } from "./gestures.js";
import { addNetworkLab } from "./netlab3d.js";
import { addAiLab } from "./ailab3d.js";
import { addDsaLab } from "./dsalab3d.js";

export function createClassroom(container, { onExit, onViewChange, onLaptopClick, lab = "classroom" } = {}) {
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
    w.rotation.y = (-s * Math.PI) / 2;
    scene.add(w);
    for (const z of [-1, 3]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), mat(0xbfe3ff, { emissive: 0x9fd0ff, emissiveIntensity: 0.6 }));
      win.position.set(s * 6.98, 2.6, z);
      win.rotation.y = (-s * Math.PI) / 2;
      scene.add(win);
    }
  }

  // Papan tulis
  const BW = 7.6, BH = (BW * BOARD_H) / BOARD_W, BY = 2.65, BZ = -3.89;
  const boardCanvas = document.createElement("canvas");
  boardCanvas.width = BOARD_W;
  boardCanvas.height = BOARD_H;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.3, BH + 0.3, 0.1), mat(0x5a4632));
  frame.position.set(0, BY, BZ - 0.06);
  scene.add(frame);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(BW, 0.08, 0.2), mat(0x5a4632));
  tray.position.set(0, BY - BH / 2 - 0.15, BZ + 0.08);
  scene.add(tray);
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardMesh.position.set(0, BY, BZ);
  scene.add(boardMesh);
  let boardInfo = null;

  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.8), mat(0x8b5e3c));
  tDesk.position.set(4.9, 0.4, -2.4);
  tDesk.castShadow = tDesk.receiveShadow = true;
  scene.add(tDesk);

  // Pintu keluar ke lorong (dinding kiri, bagian belakang kelas)
  const exitDoor = makeExitDoor();
  exitDoor.group.position.set(-6.99, 0, 4.6);
  exitDoor.group.rotation.y = Math.PI / 2;
  scene.add(exitDoor.group);

  // Guru
  const teacher = makeCharacter({ skin: SKIN[0], shirt: 0x2f6fde, hair: 0x3a3f58, pants: 0x222831, hijab: true, outfit: "blazer", glasses: true, scale: 1.08 });
  teacher.position.set(-4.6, 0, -3.0);
  scene.add(teacher);

  // Meja, kursi, dan mahasiswa virtual (NPC)
  const seats = [];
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

      const hijab = k % 3 === 1;
      const npc = makeCharacter({
        skin: SKIN[k % SKIN.length],
        shirt: SHIRT[k % SHIRT.length],
        hair: hijab ? HIJAB[k % HIJAB.length] : HAIR[k % HAIR.length],
        hijab,
        scale: 0.82,
      });
      npc.position.set(x, -0.12, z + 0.55);
      npc.rotation.y = Math.PI;
      // Kursi kosong: mahasiswa contoh disembunyikan, yang tampil hanya orang yang login
      npc.visible = false;
      scene.add(npc);
      seats.push({ pos: new THREE.Vector3(x, -0.12, z + 0.55), npc, person: null });
      k++;
    }
  }
  // Lab jaringan: rak router/switch dan meja praktik berisi PC + laptop
  // Lab AI: rak GPU, layar dinding, dan meja praktik dengan laptop
  const netlab = lab === "netlab" ? addNetworkLab(scene) : lab === "ailab" ? addAiLab(scene) : lab === "dsalab" ? addDsaLab(scene) : null;
  // Avatar sendiri bisa berjalan di dalam kelas
  const walker = createWalker({
    bounds: { x0: -6.6, x1: 6.6, z0: -3.55, z1: 6.6 },
    obstacles: [
      ...(netlab ? netlab.obstacles : []),
      ...seats.map((st) => ({ x0: st.pos.x - 0.62, x1: st.pos.x + 0.62, z0: st.pos.z - 0.92, z1: st.pos.z - 0.2 })),
      { x0: 4.0, x1: 5.8, z0: -2.9, z1: -1.9 },
      { x0: -5.0, x1: -4.2, z0: -3.4, z1: -2.6 },
    ],
    door: { pos: new THREE.Vector3(-6.99, 0, 4.6), normal: new THREE.Vector3(1, 0, 0) },
    onExit: () => onExit?.(),
  });

  // Urutan kursi untuk pengguna sungguhan: baris belakang dulu (dekat kamera).
  const SEAT_ORDER = [5, 6, 4, 7, 1, 2, 0, 3];
  const people = new Map(); // id -> {char, tag, seat, name, waveUntil, sayTimer}

  function tagFor(p, text) {
    if (p.tag) { p.char.remove(p.tag); p.tag.material.map.dispose(); p.tag.material.dispose(); }
    p.tag = makeNameTag(text, p.self ? { bg: "rgba(47,111,222,.92)" } : { accent: "#5fe0a0" });
    p.tag.position.y = 2.25;
    p.char.add(p.tag);
  }

  // Interaksi kamera
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, drag = null;
  const el = renderer.domElement;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(e) {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([...exitDoor.hits, ...(netlab ? netlab.hits : []), floor], false)[0];
    if (!hit) return null;
    if (hit.object.userData.laptop || hit.object.userData.netdev) return { lab: hit.object.userData.netdev || "laptop" };
    return hit.object.userData.exit ? { exit: true } : { floor: hit.point };
  }
  function pickExit(e) { return !!pickAt(e)?.exit; }
  function goWalk() {
    if (view !== "walk") { view = "walk"; tYaw = tPitch = 0; onViewChange?.(); }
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
    if (!drag || drag.moved) return;
    const h = pickAt(e);
    if (h?.lab) onLaptopClick?.(h.lab === "laptop" ? null : h.lab);
    else if (h?.exit) {
      if (walker.canWalk) { walker.walkToDoor(); goWalk(); } else onExit?.();
    } else if (h?.floor && walker.canWalk) { walker.walkTo(h.floor); goWalk(); }
  });
  const isShown = () => running && container.offsetParent !== null;
  window.addEventListener("keydown", (e) => {
    if (!isShown()) return;
    if (walker.key(e, true, true)) { e.preventDefault(); goWalk(); }
  });
  window.addEventListener("keyup", (e) => walker.key(e, false));
  window.addEventListener("pointerup", () => (drag = null));
  window.addEventListener("pointermove", (e) => {
    if (!running) return;
    if (!drag) {
      if (e.target === el) {
        const h = pickAt(e);
        exitDoor.setHover(!!h?.exit);
        el.style.cursor = h?.exit || h?.lab ? "pointer" : "grab";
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
    tYaw = THREE.MathUtils.clamp(drag.yaw - (e.clientX - drag.x) * 0.004, -0.7, 0.7);
    tPitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.y) * 0.003, -0.25, 0.35);
  });

  let talkingUntil = 0, handUp = -1, cheerUntil = 0, running = true;
  let view = "board"; // "board" = fokus papan tulis, "class" = seluruh kelas

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    baseFov = w / h < 1 ? 60 : 50;
    camera.fov = baseFov / gest.zoom;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const camTarget = new THREE.Vector3(), lookTarget = new THREE.Vector3(), curLook = new THREE.Vector3(0, BY, BZ);
  camera.position.set(0, BY, 4);
  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const now = performance.now();

    yaw += (tYaw - yaw) * 0.08;
    pitch += (tPitch - pitch) * 0.08;
    const selfWalking = walker.update(dt, t);
    if (view === "walk" && selfWalking) {
      walker.camera(camTarget, lookTarget);
    } else if (view === "board") {
      // Jarak kamera agar seluruh papan terlihat
      const tanV = Math.tan(THREE.MathUtils.degToRad(baseFov / 2));
      const dist = Math.max(((BH + 0.5) / 2) / tanV, ((BW + 0.5) / 2) / (tanV * camera.aspect));
      const z = Math.min(BZ + dist, 6.4);
      camTarget.set(yaw * 6, BY + pitch * 1.5, z);
      lookTarget.set(yaw * 6, BY + pitch * 1.5, BZ);
    } else if ((view === "laptop" || view === "rack") && netlab) {
      const v = netlab.views[view];
      camTarget.set(v.cam[0] + yaw * v.yaw, v.cam[1] + pitch * 2, v.cam[2]);
      lookTarget.set(...v.look);
    } else {
      const r = 8.2;
      camTarget.set(Math.sin(yaw) * r, 3.4 + pitch * 4, 4.8 + Math.cos(yaw) * (r - 4.8));
      lookTarget.set(0, 1.6, -2.4);
    }
    camera.position.lerp(camTarget, 0.1);
    curLook.lerp(lookTarget, 0.1);
    camera.lookAt(curLook);
    exitDoor.update(t);
    netlab?.update(t);

    const tu = teacher.userData;
    const talking = now < talkingUntil;
    tu.body.position.y = Math.sin(t * 2) * 0.015;
    tu.head.rotation.y = Math.sin(t * 0.7) * 0.35;
    tu.head.rotation.x = talking ? Math.sin(t * 6) * 0.06 : 0;
    tu.mouth.scale.y = talking ? 1 + Math.abs(Math.sin(t * 14)) * 4 : 1;
    tu.arms[1].rotation.x = talking ? -0.6 + Math.sin(t * 3) * 0.5 : -0.1;
    tu.arms[1].rotation.z = talking ? 0.4 : 0.12;
    tu.arms[0].rotation.x = talking ? Math.sin(t * 2.3) * 0.25 : 0;
    // Guru berdiri di samping papan: sesekali menoleh ke papan saat menjelaskan
    teacher.rotation.y = talking ? 0.9 + Math.sin(t * 0.5) * 0.5 : 0.45;

    const cheering = now < cheerUntil;
    seats.forEach((seat, i) => {
      if (seat.person?.free) return;
      const s = seat.person ? seat.person.char : seat.npc;
      const u = s.userData;
      const waving = seat.person && now < seat.person.waveUntil;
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
    kind: netlab ? lab : "classroom",
    setPractice(state) { netlab?.setPractice(state); },
    hasFocusRacks() { return !!netlab; },
    pause() { running = false; },
    resume() { running = true; resize(); },
    // Tulis materi di papan. Mengembalikan jumlah halaman papan.
    setBoardContent({ title, label, color, html }) {
      const blocks = parseBlocks(html);
      boardInfo = { title, label, color, layout: layoutBoard(blocks), page: 0 };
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
    setView(v) { view = v; tYaw = tPitch = 0; gest.reset(); },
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

    // list: [{id, name, self}] — orang sungguhan di kelas ini (diri sendiri di urutan pertama)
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
          char.rotation.y = Math.PI;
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
