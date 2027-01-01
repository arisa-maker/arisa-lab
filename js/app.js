import { COURSES } from "./courses.js";
import { CONFIG } from "./config.js";
import { createClassroom } from "./scene.js";
import { createDataCenter, RACK_TYPES } from "./datacenter.js";
import { createBuilding, divisionOf } from "./building.js";
import { joinClass } from "./presence.js";
import { speakIndonesian, indonesianVoice, installHint } from "./voice.js";
import { createCloud } from "./cloudsim.js";
import { createConsole } from "./console.js";
import { createNet } from "./netsim.js";
import { createNetConsole } from "./netconsole.js";
import { createAi } from "./aisim.js";
import { createAiConsole } from "./aiconsole.js";
import { createDsa } from "./dsasim.js";
import { createDsaConsole } from "./dsaconsole.js";
import { createRackView } from "./rackview.js";
import { rackSummary } from "./hardware.js";
import { createGame, starsText } from "./game.js";
import { createDiag } from "./diag.js";
import { createVideos, videosOf } from "./videos.js";

const rackView = createRackView(document.querySelector("#rackview"));
function openRackView(course, rackId) {
  const { cloud } = getCloud(course);
  rackView.open(rackId, { cloud, editable: labMode === "practice" });
}

const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const MODE = new URLSearchParams(location.search).get("mode") === "local" ? "local" : "p2p";

// Ciri avatar tetap per browser
let lookId = store.get("vl-look", null);
if (!lookId) { lookId = Math.random().toString(36).slice(2, 12); store.set("vl-look", lookId); }

function toast(text, ms = 4500) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = text;
  $("#toasts").appendChild(t);
  setTimeout(() => t.remove(), ms);
}

// ---------- Mode game (HUD, tiket, hadiah) ----------
const game = createGame({ toast, speak: (t) => room && speak(t, room) });
const diag = createDiag(game, { toast, speak: (t) => room && speak(t, room) });
// Untuk uji/debug dari konsol browser, mis. vlGame.diag.open("thermal")
window.vlGame = { game, diag };

// ---------- Video YouTube ----------
const videos = createVideos({
  dialog: $("#videos"),
  box: $("#module-videos"),
  onOpen: () => window.speechSynthesis?.cancel(), // suara guru jangan menimpa suara video
});

// ---------- Identitas ----------
const getUser = () => store.get("vl-user", null);
function setUser(u) { u ? store.set("vl-user", u) : store.del("vl-user"); onUserChanged(); }

function renderUserChip() {
  const u = getUser();
  $("#user-chip").hidden = !u;
  $("#login").hidden = true; // identitas diisi di gerbang masuk lobi
  if (u) $("#user-chip .name").textContent = u.name;
}
$("#logout").addEventListener("click", () => setUser(null));
$("#login").addEventListener("click", () => askIdentity());

let identityResolve = null;
function askIdentity() {
  const u = getUser();
  if (u) { $("#id-name").value = u.name; $("#id-email").value = u.email || ""; $("#id-intro").value = u.intro || ""; }
  $("#identity").showModal();
  setupGoogle();
  return new Promise((res) => (identityResolve = res));
}
$("#identity-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#id-name").value.trim();
  const email = $("#id-email").value.trim();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return;
  finishIdentity({ name, email, intro: $("#id-intro").value.trim(), via: "form" });
});
$("#identity-cancel").addEventListener("click", () => { $("#identity").close(); identityResolve?.(null); identityResolve = null; });

function finishIdentity(u) {
  setUser({ ...u, at: new Date().toISOString() });
  if (!$("#home").hidden) toast(`Check-in berhasil. Gerbang masuk sudah terbuka, ${u.name}! 🟢`);
  $("#identity").close();
  identityResolve?.(u);
  identityResolve = null;
}

let googleReady = false;
function setupGoogle() {
  const box = $("#google-box");
  if (!CONFIG.googleClientId) { box.hidden = true; return; }
  box.hidden = false;
  if (googleReady) return;
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client";
  s.async = true;
  s.onload = () => {
    google.accounts.id.initialize({
      client_id: CONFIG.googleClientId,
      callback: ({ credential }) => {
        const p = JSON.parse(decodeURIComponent(escape(atob(credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))));
        finishIdentity({ name: p.name, email: p.email, intro: $("#id-intro").value.trim(), via: "google" });
      },
    });
    google.accounts.id.renderButton($("#google-btn"), { theme: "outline", size: "large", text: "signin_with", locale: "id" });
    googleReady = true;
  };
  document.head.appendChild(s);
}

// ---------- Suara guru (opsional) ----------
let voiceOn = store.get("vl-voice", false);
const voiceBtn = $("#voice");
function renderVoice() {
  voiceBtn.textContent = voiceOn ? "🔊 Suara guru: aktif" : "🔇 Suara guru: mati";
  voiceBtn.setAttribute("aria-pressed", voiceOn);
  const v = indonesianVoice();
  voiceBtn.title = v ? `Suara: ${v.name}` : "Suara Bahasa Indonesia belum tersedia di perangkat ini";
}
voiceBtn.addEventListener("click", () => {
  voiceOn = !voiceOn;
  store.set("vl-voice", voiceOn);
  if (!voiceOn) window.speechSynthesis?.cancel();
  renderVoice();
  if (voiceOn) speak($("#bubble").textContent || "Halo, suara guru sudah aktif.", room);
});
renderVoice();
setTimeout(renderVoice, 3000);

let noVoiceWarned = false;
let bubbleTimer = 0;
function speak(text, room) {
  const bubble = $("#bubble");
  bubble.textContent = text;
  bubble.hidden = false;
  bubble.classList.remove("fade");
  const ms = Math.max(2500, text.length * 65);
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.add("fade"), ms + 2500);
  room.talk(ms);
  if (voiceOn) {
    // Hanya bersuara dengan suara Bahasa Indonesia, tidak pernah dengan aksen asing.
    speakIndonesian(text, {
      onstart: () => room.talk(60000),
      onend: () => { room.stopTalk(); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => bubble.classList.add("fade"), 2000); },
    }).then((ok) => {
      renderVoice();
      if (!ok && !noVoiceWarned) {
        noVoiceWarned = true;
        toast(`Perangkat ini belum punya suara Bahasa Indonesia, jadi guru hanya tampil sebagai teks. ${installHint()}`, 12000);
      }
    });
  }
}

// ---------- Gedung (lorong) ----------
let building = null;
let lastCourse = null;
function showDoorCard(c) {
  const card = $("#door-card");
  if (!c) { card.hidden = true; return; }
  currentSpot = null;
  resetDoorExtras();
  card.hidden = false;
  card.style.setProperty("--accent", c.color);
  $("#door-code").textContent = `${divisionOf(c).division} · ${c.code} · ${c.teacher}`;
  $("#door-title").textContent = c.title;
  const done = store.get(`vl-progress-${c.id}`, 0);
  $("#door-desc").textContent = c.comingSoon
    ? "Kelas ini segera dibuka."
    : `${c.description} ${done ? `Progres: ${done}/${c.modules.length} materi.` : ""}`;
  const btn = $("#door-enter");
  btn.disabled = !!c.comingSoon;
  btn.textContent = c.comingSoon ? "Segera dibuka" : done ? "Lanjutkan belajar" : "Masuk kelas";
  btn.onclick = () => (location.hash = `kelas-${c.id}`);
}

function resetDoorExtras() {
  $("#door-info").hidden = true;
  $("#door-info").replaceChildren();
  $("#door-link").hidden = true;
  $("#door-enter").hidden = false;
}

// Kartu untuk meja resepsionis (kontak dosen) dan lift.
let currentSpot = null;
function showSpotCard(id) {
  currentSpot = id;
  const card = $("#door-card");
  if (!id) { card.hidden = true; resetDoorExtras(); return; }
  resetDoorExtras();
  card.hidden = false;
  const k = CONFIG.contact;
  const u = getUser();
  if (id === "gate") {
    card.style.setProperty("--accent", "#0ea5e9");
    $("#door-code").textContent = "Gerbang masuk · Lobi";
    $("#door-title").textContent = u ? `Selamat datang, ${u.name}` : "Check-in di resepsionis dulu";
    $("#door-desc").textContent = u
      ? "Gerbang sudah terbuka. Silakan masuk dan pilih divisi di lorong."
      : "Gerbang terbuka setelah kamu mengisi nama di meja resepsionis.";
    const b = $("#door-enter");
    b.hidden = !!u;
    b.disabled = false;
    b.textContent = "🛎️ Ke resepsionis";
    b.onclick = () => building.walkToSpot("reception");
    return;
  }
  if (id === "reception" && !u) {
    card.style.setProperty("--accent", "#b07a45");
    $("#door-code").textContent = "Resepsionis · Check-in";
    $("#door-title").textContent = "Selamat datang di Virtual Lab";
    $("#door-desc").textContent = "Isi nama dan email (atau masuk dengan Google) untuk check-in. Setelah itu gerbang masuk terbuka. Tidak ada absensi.";
    const b = $("#door-enter");
    b.disabled = false;
    b.textContent = "📝 Check-in";
    b.onclick = () => askIdentity();
    return;
  }
  if (id === "reception") {
    card.style.setProperty("--accent", "#b07a45");
    $("#door-code").textContent = "Resepsionis · Lobi";
    $("#door-title").textContent = `Kontak Bu ${k.name.split(" ")[0]}`;
    $("#door-desc").textContent = `Ingin konsultasi atau bimbingan dengan ${k.name}? Kirim email atau buat janji temu.`;
    const info = $("#door-info");
    const li1 = document.createElement("li");
    const a = document.createElement("a");
    a.href = `mailto:${k.email}`;
    a.textContent = k.email;
    li1.append("✉️ ", a);
    const li2 = document.createElement("li");
    li2.textContent = `🕘 Jam kantor: ${k.hours}`;
    info.append(li1, li2);
    info.hidden = false;
    $("#door-enter").textContent = "✉️ Kirim email";
    $("#door-enter").disabled = false;
    $("#door-enter").onclick = () => { location.href = `mailto:${k.email}`; };
    const link = $("#door-link");
    link.href = k.appointmentUrl;
    link.textContent = "📅 Buat janji temu";
    link.hidden = false;
  } else {
    card.style.setProperty("--accent", "#64748b");
    $("#door-code").textContent = "Lift · Lantai 1–2";
    $("#door-title").textContent = "Lantai 2 segera dibuka";
    $("#door-desc").textContent = "Semua divisi saat ini ada di lantai 1. Lantai 2 disiapkan untuk divisi dan mata kuliah berikutnya.";
    $("#door-enter").hidden = true;
  }
}

function renderHome() {
  $("#home").hidden = false;
  $("#lab").hidden = true;
  room?.pause();
  if (!building) {
    building = createBuilding($("#building"), COURSES, {
      onNearDoor: showDoorCard,
      onNearSpot: showSpotCard,
      gateOpen: !!getUser(),
      onZoom: (src) => {
        $("#board-zoom-img").src = src;
        $("#board-zoom-page").textContent = "Direktori divisi";
        $("#board-zoom").showModal();
      },
      onEnter: (c) => (location.hash = `kelas-${c.id}`),
    });
    for (const b of document.querySelectorAll(".pad button")) {
      const k = b.dataset.k;
      const on = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); building.hold(k, true); };
      const off = () => building.hold(k, false);
      b.addEventListener("pointerdown", on);
      b.addEventListener("pointerup", off);
      b.addEventListener("pointercancel", off);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    const ul = $("#course-list");
    for (const c of COURSES) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.innerHTML = `<i style="background:${c.color}"></i><span><b></b><small></small></span>`;
      b.querySelector("b").textContent = c.title;
      b.querySelector("small").textContent = `${divisionOf(c).division} · ${c.comingSoon ? "segera" : `${c.modules.length} materi`}`;
      b.addEventListener("click", () => { building.walkToCourse(c.id); $("#directory").open = false; });
      li.appendChild(b);
      ul.appendChild(li);
    }
    const li = document.createElement("li");
    const rb = document.createElement("button");
    rb.innerHTML = `<i style="background:#b07a45"></i><span><b>Resepsionis & kontak dosen</b><small>Lobi · email dan janji temu</small></span>`;
    rb.addEventListener("click", () => { building.walkToSpot("reception"); $("#directory").open = false; });
    li.appendChild(rb);
    ul.appendChild(li);
  }
  const u = getUser();
  building.setName(u?.name || "", lookId);
  if (lastCourse) building.placeAtCourse(lastCourse);
  building.resume();
}

// ---------- Kelas & teman sekelas ----------
let room = null;
let presence = null;
let presenceCourse = null;
let offs = [];

function leavePresence() {
  offs.forEach((f) => f());
  offs = [];
  presence?.leave();
  presence = null;
  presenceCourse = null;
}

function renderMates() {
  const u = getUser();
  const list = presence ? presence.people() : [];
  $("#mates-count").textContent = list.length;
  $("#join-mates").hidden = !!u;
  $("#chat").hidden = !presence;
  $("#mates-status").textContent = !u
    ? "Isi nama agar teman sekelas bisa melihat dan menyapamu."
    : !presence
      ? "Menghubungkan…"
      : list.length
        ? "Sapa mereka, atau kirim salam ke seluruh kelas."
        : "Belum ada teman lain di kelas ini. Ajak teman membuka kelas yang sama.";
  const ul = $("#mates-list");
  ul.innerHTML = "";
  for (const p of list) {
    const li = document.createElement("li");
    li.innerHTML = `<div><b></b><small></small></div><button class="pill small">👋 Sapa</button>`;
    li.querySelector("b").textContent = p.name;
    li.querySelector("small").textContent = p.intro || "";
    li.querySelector("button").addEventListener("click", () => {
      presence?.wave(p.id);
      room.wave(presence.selfId);
      addChat({ name: "Kamu", text: `menyapa ${p.name} 👋`, self: true });
    });
    ul.appendChild(li);
  }
  if (room) {
    const self = u && presence ? [{ id: presence.selfId, name: u.name, look: lookId, self: true }] : [];
    room.setPeople([...self, ...list]);
  }
}

function addChat({ name, text, self }) {
  const li = document.createElement("li");
  if (self) li.className = "self";
  li.innerHTML = "<b></b> <span></span>";
  li.querySelector("b").textContent = name;
  li.querySelector("span").textContent = text;
  const log = $("#chat-log");
  log.appendChild(li);
  while (log.children.length > 50) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}

async function enterPresence(course) {
  const u = getUser();
  if (!u || presenceCourse === course.id) { renderMates(); return; }
  leavePresence();
  presenceCourse = course.id;
  $("#chat-log").innerHTML = "";
  renderMates();
  try {
    const p = await joinClass(course.id, { name: u.name, intro: u.intro, look: lookId }, { appId: CONFIG.appId, mode: MODE });
    if (presenceCourse !== course.id) return p.leave();
    presence = p;
    offs.push(
      p.onPeople(() => renderMates()),
      p.onMessage((m) => {
        if (m.kind === "wave") {
          room.wave(m.from);
          if (m.toMe) toast(`${m.name} menyapa kamu 👋`);
          addChat({ name: m.name, text: m.toMe ? "menyapa kamu 👋" : "melambaikan tangan 👋" });
        } else {
          room.say(m.from, m.text);
          addChat({ name: m.name, text: m.text });
        }
      })
    );
    renderMates();
  } catch (e) {
    console.warn(e);
    presenceCourse = null;
    $("#mates-status").textContent = "Fitur kenalan belum bisa tersambung di jaringan ini.";
  }
}

$("#join-mates").addEventListener("click", () => askIdentity());
$("#chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#chat-input");
  const text = input.value.trim();
  if (!text || !presence) return;
  presence.sendChat(text);
  room.say(presence.selfId, text);
  addChat({ name: "Kamu", text, self: true });
  input.value = "";
});

function onUserChanged() {
  renderUserChip();
  const u = getUser();
  building?.setGateOpen(!!u);
  if (currentSpot) showSpotCard(currentSpot);
  if (!u) leavePresence();
  else if (presence) presence.setProfile({ name: u.name, intro: u.intro, look: lookId });
  const course = COURSES.find((c) => c.id === presenceCourse) || currentCourse;
  if (!$("#lab").hidden && course) enterPresence(course);
  else renderMates();
  if (building && !$("#home").hidden) building.setName(u?.name || "", lookId);
}

// Pintu keluar 3D: kembali ke lorong, berdiri di depan pintu divisi ini
function exitToCorridor() { location.hash = "beranda"; }

// ---------- Ruang 3D per jenis (kelas biasa / data center) ----------
const rooms = {};
function getRoom(kind) {
  for (const [k, r] of Object.entries(rooms)) r.layer.hidden = k !== kind;
  if (!rooms[kind]) {
    const layer = document.createElement("div");
    layer.className = "stage-layer";
    $("#stage").appendChild(layer);
    const api = kind === "datacenter"
      ? createDataCenter(layer, { onRackClick: (r) => labApi?.rackClicked(r), onLaptopClick: () => labApi?.laptopClicked(), onExit: exitToCorridor, onViewChange: syncViewButtons })
      : createClassroom(layer, { onExit: exitToCorridor, onViewChange: syncViewButtons, lab: kind, onLaptopClick: (dev) => labApi?.laptopClicked(dev) });
    rooms[kind] = { layer, api };
  }
  return rooms[kind].api;
}

function setupRoomTexts(course) {
  const dc = course.room === "datacenter";
  $("#panel-hint").textContent = dc
    ? "Baca materinya di layar depan ruang data center. Klik rak untuk melihat isinya, lalu jawab pertanyaan berikut."
    : "Baca materinya di papan tulis, lalu jawab pertanyaan berikut.";
  $("#board-zoom-btn").textContent = dc ? "🔍 Perbesar layar" : "🔍 Perbesar papan";
  $(".back").textContent = "🚪 Keluar ke lorong";
  syncViewButtons();
}

function syncViewButtons() {
  if (!room) return;
  const dc = room.kind === "datacenter";
  const v = room.getView();
  $("#view-toggle").textContent =
    v === "board" ? (dc ? "👀 Lihat seluruh ruangan" : "👀 Lihat seluruh kelas") : dc ? "📺 Fokus ke layar" : "📋 Fokus ke papan tulis";
  const cb = $("#cool-btn");
  cb.hidden = !dc;
  $("#hot-btn").hidden = !dc;
  $("#hot-btn").classList.toggle("on", v === "hotaisle");
  $("#orbit-btn").hidden = !dc;
  $("#orbit-btn").classList.toggle("on", v === "orbit");
  $("#orbit-pad").hidden = !dc || v !== "orbit";
  $("#lab-pad").hidden = v === "orbit";
  $("#sit-btn").hidden = v !== "walk";
  cb.classList.toggle("on", v === "cooling");
  const rb = $("#rack-btn");
  const nl = room.kind === "netlab" || room.kind === "ailab" || room.kind === "dsalab";
  if (labMode === "practice") {
    rb.hidden = !dc && !nl;
    rb.textContent = nl ? "💻 Lihat meja praktik" : "💻 Lihat laptop di rak";
    rb.classList.toggle("on", v === "laptop");
    return;
  }
  rb.textContent = room.kind === "ailab" ? "🗄️ Lihat klaster GPU" : room.kind === "dsalab" ? "🌳 Lihat pohon & stack" : nl ? "🗄️ Lihat rak jaringan" : "🗄️ Lihat rak yang dibahas";
  rb.hidden = !(dc || nl) || !room.hasFocusRacks();
  rb.classList.toggle("on", v === "rack");
}

let labApi = null;
let labMode = "materi";
let practiceCtx = null; // diisi saat sesi praktikum aktif
const clouds = {};
function getCloud(course) {
  if (clouds[course.id]) return clouds[course.id];
  if (course.room === "dsalab") {
    // DSA Workbench untuk lab Struktur Data & Algoritma
    const dsa = createDsa(`vl-dsa-${course.id}`);
    const dlg = $("#dsaconsole");
    const con = createDsaConsole(dlg, dsa, {
      getSteps: () => practiceCtx?.stepsInfo(),
      onClose: () => { con.close(); room?.setView("laptop"); syncViewButtons(); },
    });
    dsa.subscribe((state) => {
      if (!practiceCtx || practiceCtx.course !== course) return;
      room.setPractice?.(state);
      practiceCtx.update();
    });
    clouds[course.id] = { cloud: dsa, con };
    return clouds[course.id];
  }
  if (course.room === "ailab") {
    // AI Workbench untuk lab Kecerdasan Buatan
    const aiSim = createAi(`vl-ai-${course.id}`);
    const dlg = $("#aiconsole");
    const con = createAiConsole(dlg, aiSim, {
      getSteps: () => practiceCtx?.stepsInfo(),
      onClose: () => { con.close(); room?.setView("laptop"); syncViewButtons(); },
    });
    aiSim.subscribe((state) => {
      if (!practiceCtx || practiceCtx.course !== course) return;
      room.setPractice?.(state);
      practiceCtx.update();
    });
    clouds[course.id] = { cloud: aiSim, con };
    return clouds[course.id];
  }
  if (course.room === "netlab") {
    // Simulator jaringan (mirip Packet Tracer) untuk lab Jaringan Komputer
    const net = createNet(`vl-net-${course.id}`);
    const dlg = $("#netconsole");
    const con = createNetConsole(dlg, net, {
      getSteps: () => practiceCtx?.stepsInfo(),
      onClose: () => { dlg.close(); room?.setView("laptop"); syncViewButtons(); },
    });
    net.subscribe((state) => {
      if (!practiceCtx || practiceCtx.course !== course) return;
      room.setPractice?.(state);
      practiceCtx.update();
    });
    clouds[course.id] = { cloud: net, con };
    return clouds[course.id];
  }
  const cloud = createCloud(`vl-cloud-${course.id}`);
  const con = createConsole($("#console"), cloud, {
    getSteps: () => practiceCtx?.stepsInfo(),
    onClose: () => { $("#console").close(); room?.setView("laptop"); syncViewButtons(); },
    onOpenRack: (id) => openRackView(course, id),
  });
  cloud.subscribe((state, ev) => {
    if (!practiceCtx || practiceCtx.course !== course) return;
    room.setPractice?.(state);
    if (ev?.flow) room.flowOnce?.(ev.flow);
    practiceCtx.update();
  });
  clouds[course.id] = { cloud, con };
  return clouds[course.id];
}
let introTimer = 0;
let currentCourse = null;
async function renderLab(courseId, mode = "materi") {
  const course = COURSES.find((c) => c.id === courseId);
  if (!course || course.comingSoon) { location.hash = "beranda"; return; }
  currentCourse = course;
  lastCourse = course.id;
  $("#home").hidden = true;
  $("#lab").hidden = false;
  building?.pause();
  document.documentElement.style.setProperty("--accent", course.color);
  $("#lab-title").textContent = `${course.code} · ${course.title}`;
  room?.pause();
  room = getRoom(course.room || "classroom");
  room.resume();
  setupRoomTexts(course);
  $("#rack-card").hidden = true;
  if (room.kind === "datacenter" && !room.toured) {
    // Saat pertama masuk: lihat seluruh ruangan sebentar, lalu fokus ke layar materi.
    room.toured = true;
    room.setView("class");
    introTimer = setTimeout(() => { if (room.getView() === "class") { room.setView("board"); syncViewButtons(); } }, 4500);
  }
  enterPresence(course);
  const hasPractice = !!course.practicums?.length && room.kind !== "classroom";
  if (!hasPractice) mode = "materi";
  labMode = mode;
  practiceCtx = null;
  $("#session-tabs").hidden = !hasPractice;
  $("#tab-materi").href = `#kelas-${course.id}`;
  $("#tab-praktikum").href = `#praktikum-${course.id}`;
  $("#tab-materi").classList.toggle("on", mode === "materi");
  $("#tab-praktikum").classList.toggle("on", mode === "practice");
  $("#quiz").hidden = mode !== "materi";
  $("#practice-box").hidden = mode !== "practice";
  $("#panel-hint").hidden = mode !== "materi";
  if (mode === "materi") room.setPractice?.(null);
  // Semua video mata kuliah bisa ditonton kapan saja, tanpa menunggu materinya terbuka.
  const nVideos = videosOf(course).length;
  $("#videos-btn").hidden = !nVideos;
  $("#videos-btn").textContent = `🎬 Video (${nVideos})`;
  $("#videos-btn").onclick = () => videos.open(course, course.modules[current]?.videos?.[0]?.id);
  videos.renderPanel(course, null);

  const key = `vl-progress-${course.id}`;
  let done = store.get(key, 0);
  let current = Math.min(done, course.modules.length - 1);
  game.closeTicket();
  game.enterLab(course, { materiDone: done, pdone: hasPractice ? store.get(`vl-prak-${course.id}`, 0) : 0 });
  let wrongTries = 0;

  function renderList() {
    const ol = $("#module-list");
    ol.innerHTML = "";
    course.modules.forEach((m, i) => {
      const li = document.createElement("li");
      const state = i < done ? "done" : i === done ? "open" : "locked";
      li.className = `${state}${i === current ? " active" : ""}`;
      li.innerHTML = `<button ${state === "locked" ? "disabled" : ""}>
        <span class="num">${state === "done" ? "✓" : state === "locked" ? "🔒" : i + 1}</span>
        <span>${m.title}</span></button>`;
      li.querySelector("button").addEventListener("click", () => { current = i; show(); });
      ol.appendChild(li);
    });
    $("#progress-text").textContent = `${done}/${course.modules.length} materi selesai`;
    $("#progress-bar").style.width = `${(done / course.modules.length) * 100}%`;
  }

  function show() {
    renderList();
    const m = course.modules[current];
    const pages = room.setBoardContent({
      title: `${current + 1}. ${m.title}`,
      label: `${course.code} · ${course.title} · Materi ${current + 1} dari ${course.modules.length}`,
      color: course.color,
      html: m.body,
    });
    setupPager(pages);
    refreshRacks();
    $("#rack-card").hidden = true;
    room.raiseHand(false);
    $("#module-num").textContent = `Materi ${current + 1} dari ${course.modules.length}`;
    $("#module-title").textContent = m.title;
    wrongTries = 0;
    videos.renderPanel(course, m);
    renderQuiz(m);
    speak(m.say, room);
    $("#panel").scrollTop = 0;
  }

  // Rak terbuka bertahap: rak suatu materi baru bisa diklik setelah materi itu terbuka.
  function refreshRacks() {
    if (!room.setRacks) return;
    const m = course.modules[current];
    const locks = {};
    const seen = new Set();
    course.modules.forEach((mod, i) => {
      if (!mod.rack || !RACK_TYPES[mod.rack] || seen.has(mod.rack)) return;
      seen.add(mod.rack); // rak dibuka oleh materi pertama yang membahasnya
      if (i > done) locks[mod.rack] = `🔒 Materi ${i + 1}`;
    });
    room.setRacks({ focus: m.rack || null, locks });
    if (!room.hasFocusRacks() && room.getView() === "rack") room.setView("board");
    syncViewButtons();
  }

  labApi = {
    laptopClicked(dev) {
      if (labMode === "practice") return practiceCtx?.openLaptop(dev);
      speak("Laptop ini dipakai di sesi praktikum. Buka tab Praktikum di bagian atas.", room);
      toast("💻 Laptop dipakai di sesi Praktikum. Klik tab 🧪 Praktikum di atas.");
    },
    rackClicked(r) {
      const info = course.racks?.[r.type];
      if (!info) return;
      const idx = course.modules.findIndex((m) => m.rack === r.type);
      const card = $("#rack-card");
      card.style.setProperty("--rack", RACK_TYPES[r.type].css);
      $("#rack-id").textContent = r.locked ? `${r.id} · 🔒 terkunci` : r.id;
      $("#rack-name").textContent = info.name;
      const parts = $("#rack-parts");
      parts.innerHTML = "";
      const goto = $("#rack-goto");
      goto.hidden = true;
      const ports = $("#rack-ports");
      ports.hidden = labMode !== "practice" && r.locked;
      ports.textContent = labMode === "practice" ? "🔌 Cabut/pasang kabel" : "🔌 Perangkat & port";
      ports.onclick = () => openRackView(course, r.id);
      if (labMode === "practice" && r.locked) {
        $("#rack-id").textContent = `${r.id} · ⏻ mati`;
        $("#rack-text").textContent = `${info.text} Rak ini sedang mati. Nyalakan lewat laptop, menu Data Center.`;
      } else if (r.locked) {
        $("#rack-text").textContent = `Rak ini dibahas di Materi ${idx + 1}. Selesaikan materi sebelumnya untuk membukanya.`;
      } else {
        $("#rack-text").textContent = info.text;
        for (const t of rackSummary(r.id)) {
          const li = document.createElement("li");
          li.className = "hw";
          li.textContent = t;
          parts.appendChild(li);
        }
        for (const t of info.parts || []) {
          const li = document.createElement("li");
          li.textContent = t;
          parts.appendChild(li);
        }
        if (labMode === "materi" && idx >= 0 && idx !== current) {
          goto.hidden = false;
          goto.textContent = `Buka Materi ${idx + 1}`;
          goto.onclick = () => { current = idx; card.hidden = true; show(); };
        }
      }
      card.hidden = false;
      if (labMode === "practice") { card.hidden = false; return; }
      speak(r.locked ? `Rak ${r.id} masih terkunci. Kita bahas di materi ${idx + 1}.` : `Ini ${info.name}. ${info.text}`, room);
    },
  };

  function renderQuiz(m) {
    const box = $("#quiz");
    const passed = current < done;
    box.innerHTML = `<h4>✋ Pertanyaan dari teman sekelas</h4><p>${m.quiz.q}</p><div class="opts"></div><p class="feedback" aria-live="polite"></p>`;
    const opts = box.querySelector(".opts");
    const fb = box.querySelector(".feedback");
    m.quiz.options.forEach((o, i) => {
      const b = document.createElement("button");
      b.textContent = o;
      if (passed && i === m.quiz.answer) b.className = "right";
      b.addEventListener("click", async () => {
        if (i !== m.quiz.answer) {
          if (b.className !== "wrong" && current >= done) { wrongTries++; game.play("bad"); }
          b.className = "wrong";
          fb.textContent = "Belum tepat. Coba baca lagi materinya, lalu pilih jawaban lain.";
          speak("Hmm, belum tepat. Coba perhatikan lagi penjelasannya.", room);
          return;
        }
        opts.querySelectorAll("button").forEach((x) => (x.disabled = true));
        b.className = "right";
        room.cheer();
        if (current >= done) {
          if (current + 1 >= CONFIG.askIdentityAfter && !getUser() && current + 1 < course.modules.length) {
            fb.textContent = "Benar! Isi identitas singkat untuk membuka materi berikutnya.";
            const u = await askIdentity();
            if (!u) {
              fb.textContent = "Benar! Materi berikutnya terbuka setelah Anda mengisi nama dan email.";
              opts.querySelectorAll("button").forEach((x) => (x.disabled = false));
              return;
            }
          }
          game.quizPassed(course, current, wrongTries);
          done = current + 1;
          store.set(key, done);
          refreshRacks();
        }
        if (current + 1 < course.modules.length) {
          fb.innerHTML = `Benar! 🎉 Materi berikutnya sudah terbuka. <button class="next">Lanjut ke materi ${current + 2} →</button>`;
          fb.querySelector(".next").addEventListener("click", () => { current++; show(); });
          speak("Tepat sekali! Kalian siap ke materi berikutnya.", room);
        } else {
          const u = getUser();
          fb.textContent = `Selamat${u ? ", " + u.name : ""}! 🎓 Semua materi ${course.title} sudah selesai.`;
          speak(`Luar biasa${u ? ", " + u.name : ""}! Kamu sudah menyelesaikan semua materi. Terima kasih sudah belajar bersama.`, room);
        }
        renderList();
      });
      opts.appendChild(b);
    });
    if (!passed) setTimeout(() => room.raiseHand(true), 1500);
  }

  if (CONFIG.askIdentityAfter === 0 && !getUser()) {
    const u = await askIdentity();
    if (!u) { location.hash = "beranda"; return; }
  }
  if (mode === "practice") startPractice(course, done);
  else show();
}

// ---------- Sesi praktikum ----------
function startPractice(course, materiProgress) {
  // Bila praktikum tidak mensyaratkan materi, anggap semua materi sudah terpenuhi.
  const materiDone = CONFIG.practiceNeedsMateri ? materiProgress : Infinity;
  const P = course.practicums;
  const { cloud, con } = getCloud(course);
  const pkey = `vl-prak-${course.id}`;
  let pdone = store.get(pkey, 0);
  let pcur = Math.min(pdone, P.length - 1);
  const isOpen = (i) => i <= pdone && materiDone >= P[i].after;
  const stepsOf = (i) => P[i].steps.map((st) => ({ ...st, done: !!st.check(cloud.state) }));
  let lastDone = -1;

  function renderList() {
    const ol = $("#module-list");
    ol.innerHTML = "";
    P.forEach((p, i) => {
      const state = i < pdone ? "done" : isOpen(i) ? "open" : "locked";
      const li = document.createElement("li");
      li.className = `${state}${i === pcur ? " active" : ""}`;
      const why = state === "locked" ? (materiDone < p.after ? `Setelah Materi ${p.after}` : "Selesaikan praktikum sebelumnya") : "";
      const stars = game.starsOf(course, i);
      li.innerHTML = `<button><span class="num">${state === "done" ? "✓" : state === "locked" ? "🔒" : i + 1}</span><span><span class="t"></span>${why ? `<small class="why">${why}</small>` : ""}${stars ? `<small class="stars">${starsText(stars)}</small>` : ""}</span></button>`;
      li.querySelector(".t").textContent = p.title;
      li.querySelector("button").addEventListener("click", () => { pcur = i; show(); });
      ol.appendChild(li);
    });
    $("#progress-text").textContent = `${pdone}/${P.length} praktikum selesai`;
    $("#progress-bar").style.width = `${(pdone / P.length) * 100}%`;
  }

  function renderPanel() {
    const p = P[pcur];
    const box = $("#practice-box");
    $("#module-num").textContent = `Praktikum ${pcur + 1} dari ${P.length}`;
    $("#module-title").textContent = p.title;
    if (!isOpen(pcur)) {
      const needMateri = materiDone < p.after;
      box.innerHTML = `<p class="locked-note">🔒 ${needMateri ? `Praktikum ini terbuka setelah kamu menyelesaikan <b>Materi ${p.after}</b>.` : "Selesaikan praktikum sebelumnya dulu."}</p>
        ${needMateri ? `<a class="primary" href="#kelas-${course.id}">📘 Ke sesi Materi</a>` : ""}`;
      return;
    }
    const steps = stepsOf(pcur);
    const complete = steps.every((s) => s.done);
    box.innerHTML = `<p class="intro"></p>
      <ol class="steps">${steps.map((s, i) => `<li class="${s.done ? "done" : ""}"><span class="tick">${s.done ? "✓" : i + 1}</span><span>${s.text}</span></li>`).join("")}</ol>
      <button id="open-laptop" class="primary">💻 Buka laptop</button>
      <p class="feedback"></p>
      ${course.room === "datacenter" ? `<div class="diag-entry"><h4>🔧 Tiket servis harian</h4>
        <p>Diagnosa kerusakan di data center dengan alat ukur: power meter fiber, termometer inframerah, atau multimeter PDU. Kasusnya acak, bisa dimainkan berulang untuk menambah kredit, XP, dan reputasi.</p>
        ${materiDone >= 3 ? `<button id="open-diag" class="primary">🧰 ${diag.current() ? `Lanjutkan tiket #${diag.current().code}` : "Ambil tiket servis"}</button>` : `<p class="locked-note">🔒 Terbuka setelah Materi 3.</p>`}</div>` : ""}
      <details class="reset"><summary>Ulangi praktikum dari awal</summary>
        <p>${course.resetText || "Semua rak dimatikan dan semua yang sudah kamu buat di konsol dihapus."}</p>
        <button id="reset-lab" class="pill small">Ya, reset lab</button></details>`;
    box.querySelector(".intro").innerHTML = p.intro;
    box.querySelector("#open-laptop").onclick = openLaptop;
    const od = box.querySelector("#open-diag");
    if (od) od.onclick = () => diag.open();
    box.querySelector("#reset-lab").onclick = () => {
      cloud.reset();
      pdone = 0;
      store.set(pkey, 0);
      pcur = 0;
      show();
      toast("Lab direset ke kondisi awal.");
    };
    const fb = box.querySelector(".feedback");
    if (complete) {
      if (pcur + 1 < P.length) {
        fb.innerHTML = `🎉 Praktikum selesai! <button class="next">Lanjut ke praktikum ${pcur + 2} →</button>`;
        fb.querySelector(".next").onclick = () => { $("#console").close(); for (const d of ["#netconsole", "#aiconsole", "#dsaconsole"]) if ($(d).open) $(d).close(); pcur++; show(); };
      } else fb.textContent = "🎓 Semua praktikum selesai. Luar biasa!";
    }
  }

  function check() {
    if (!isOpen(pcur)) return;
    const steps = stepsOf(pcur);
    const n = steps.filter((s) => s.done).length;
    game.updateTicket(steps);
    if (lastDone >= 0 && n > lastDone && n < steps.length) speak(`Bagus, langkah ${n} selesai.`, room);
    lastDone = n;
    if (n === steps.length && pcur === pdone) {
      pdone = pcur + 1;
      store.set(pkey, pdone);
      game.completeTicket(course, pcur);
      room.cheer();
      const u = getUser();
      speak(pcur + 1 < P.length ? `Hebat${u ? ", " + u.name : ""}! Praktikum ${pcur + 1} selesai.` : `Luar biasa${u ? ", " + u.name : ""}! Semua praktikum sudah kamu selesaikan.`, room);
      toast(`🎉 Praktikum ${pcur + 1} selesai!`);
      renderList();
    }
  }

  function openLaptop(dev) {
    if (!isOpen(pcur)) {
      const why = materiDone < P[pcur].after ? `selesaikan Materi ${P[pcur].after} dulu` : `selesaikan praktikum ${pdone + 1} (${P[pdone].title}) dulu`;
      toast(`🔒 Praktikum ${pcur + 1} masih terkunci: ${why}.`, 5000);
      return;
    }
    con.open(course.room === "netlab" && typeof dev === "string" ? dev : undefined);
  }

  function show() {
    const p = P[pcur];
    lastDone = isOpen(pcur) ? stepsOf(pcur).filter((s) => s.done).length : -1;
    game.openTicket(course, pcur, { steps: stepsOf(pcur), open: isOpen(pcur) });
    renderList();
    renderPanel();
    const pages = room.setBoardContent({
      title: `Praktikum ${pcur + 1}. ${p.title}`,
      label: `${course.code} · ${course.title} · Sesi praktikum`,
      color: course.color,
      html: `<p>${p.intro}</p><ol>${p.steps.map((s) => `<li>${s.text}</li>`).join("")}</ol>`,
    });
    setupPager(pages);
    room.setPractice(cloud.state);
    room.setView("laptop");
    syncViewButtons();
    $("#rack-card").hidden = true;
    check();
    speak(isOpen(pcur) ? p.say : `Praktikum ini masih terkunci. ${materiDone < p.after ? `Selesaikan materi ${p.after} dulu.` : ""}`, room);
    $("#panel").scrollTop = 0;
  }

  practiceCtx = {
    course,
    openLaptop,
    update() { renderPanel(); check(); },
    stepsInfo() {
      if (!isOpen(pcur)) return null;
      const steps = stepsOf(pcur);
      return { label: `Praktikum ${pcur + 1} dari ${P.length}`, title: P[pcur].title, tool: P[pcur].tool, steps, complete: steps.every((s) => s.done) };
    },
  };
  show();
}

// ---------- Panel daftar materi/praktikum yang tersembunyi otomatis ----------
// Panel muncul saat tab di tepi kiri disentuh/diarahkan mouse, dan tersembunyi lagi
// saat mouse keluar, setelah memilih item, atau saat mengetuk di luar panel.
{
  const grid = $(".lab-grid"), side = $("#side"), tab = $("#side-tab");
  let hideTimer = 0;
  const setOpen = (on) => {
    clearTimeout(hideTimer);
    grid.classList.toggle("side-open", on);
    tab.setAttribute("aria-expanded", String(on));
  };
  const hideSoon = (ms = 450) => { clearTimeout(hideTimer); hideTimer = setTimeout(() => setOpen(false), ms); };
  const hover = window.matchMedia("(hover: hover)").matches;
  tab.addEventListener("click", () => setOpen(!grid.classList.contains("side-open")));
  if (hover) {
    tab.addEventListener("mouseenter", () => setOpen(true));
    side.addEventListener("mouseenter", () => clearTimeout(hideTimer));
    side.addEventListener("mouseleave", () => hideSoon());
    tab.addEventListener("mouseleave", () => hideSoon(700));
  }
  // capture: daftar digambar ulang saat item diklik, jadi periksa sebelum tombolnya terlepas dari DOM
  side.addEventListener("click", (e) => { if (e.target.closest("#module-list button")) hideSoon(250); }, true);
  document.addEventListener("pointerdown", (e) => {
    if (grid.classList.contains("side-open") && !side.contains(e.target) && !tab.contains(e.target)) setOpen(false);
  });
  // Label tab mengikuti teks progres, mis. "1/8 praktikum selesai".
  const sync = () => { $("#side-tab-text").textContent = $("#progress-text").textContent || "Daftar"; };
  new MutationObserver(sync).observe($("#progress-text"), { childList: true, characterData: true, subtree: true });
  window.addEventListener("hashchange", () => setOpen(false));
}

// ---------- Papan tulis: halaman & tampilan ----------
let boardPage = 0, boardPages = 1;
function setupPager(n) {
  boardPages = n;
  boardPage = 0;
  $("#board-pager").hidden = n <= 1;
  renderPager();
}
function renderPager() {
  $("#page-label").textContent = `Papan ${boardPage + 1}/${boardPages}`;
  $("#page-prev").disabled = boardPage === 0;
  $("#page-next").disabled = boardPage >= boardPages - 1;
}
$("#page-prev").addEventListener("click", () => { if (boardPage > 0) { boardPage--; room.setBoardPage(boardPage); renderPager(); } });
$("#page-next").addEventListener("click", () => { if (boardPage < boardPages - 1) { boardPage++; room.setBoardPage(boardPage); renderPager(); } });
$("#board-zoom-btn").addEventListener("click", () => {
  $("#board-zoom-img").src = room.getBoardImage();
  $("#board-zoom-page").textContent = boardPages > 1 ? `Papan ${boardPage + 1}/${boardPages}` : "";
  $("#board-zoom").showModal();
});
$("#board-zoom-close").addEventListener("click", () => $("#board-zoom").close());
$("#view-toggle").addEventListener("click", () => {
  clearTimeout(introTimer);
  room.setView(room.getView() === "board" ? "class" : "board");
  syncViewButtons();
});
$("#orbit-btn").addEventListener("click", () => {
  room.setView(room.getView() === "orbit" ? "board" : "orbit");
  syncViewButtons();
});
// Tombol gerak avatar di dalam kelas (layar sentuh)
for (const b of document.querySelectorAll("#lab-pad button")) {
  const k = b.dataset.k;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); clearTimeout(introTimer); room?.hold?.(k, true); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => room?.hold?.(k, false));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}
$("#sit-btn").addEventListener("click", () => { room.sit(); syncViewButtons(); });
for (const b of document.querySelectorAll("#orbit-pad button")) {
  const d = Number(b.dataset.spin);
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); room?.spin?.(d); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => room?.spin?.(0));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}
$("#hot-btn").addEventListener("click", () => {
  clearTimeout(introTimer);
  room.setView(room.getView() === "hotaisle" ? "board" : "hotaisle");
  syncViewButtons();
});
$("#cool-btn").addEventListener("click", () => {
  room.setView(room.getView() === "cooling" ? "board" : "cooling");
  syncViewButtons();
});
$("#rack-btn").addEventListener("click", () => {
  clearTimeout(introTimer);
  const target = labMode === "practice" ? "laptop" : "rack";
  room.setView(room.getView() === target ? "board" : target);
  syncViewButtons();
});
$("#rack-close").addEventListener("click", () => ($("#rack-card").hidden = true));

// ---------- Router ----------
function route() {
  window.speechSynthesis?.cancel();
  diag.close();
  videos.close();
  if ($("#console").open) $("#console").close();
  for (const d of ["#netconsole", "#aiconsole", "#dsaconsole"]) if ($(d).open) $(d).close();
  const m = location.hash.match(/^#(kelas|praktikum)-([\w-]+)/);
  if (m && !getUser()) {
    toast("Check-in dulu di resepsionis lobi, lalu lewati gerbang ke divisinya.");
    location.hash = "beranda";
    return;
  }
  if (m) renderLab(m[2], m[1] === "praktikum" ? "practice" : "materi");
  else { leavePresence(); currentCourse = null; game.leaveLab(); renderHome(); }
}
window.addEventListener("hashchange", route);
document.title = CONFIG.siteTitle;
renderUserChip();
route();
