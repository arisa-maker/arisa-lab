import { COURSES } from "./courses.js";
import { CONFIG } from "./config.js";
import { createClassroom } from "./scene.js";

const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ---------- Identitas ----------
const getUser = () => store.get("vl-user", null);
function setUser(u) { store.set("vl-user", u); renderUserChip(); }

function renderUserChip() {
  const u = getUser();
  const chip = $("#user-chip");
  if (!u) { chip.hidden = true; return; }
  chip.hidden = false;
  chip.querySelector(".name").textContent = u.name;
  chip.querySelector(".via").textContent = u.via === "google" ? "Google" : u.email;
}
$("#logout").addEventListener("click", () => { localStorage.removeItem("vl-user"); renderUserChip(); });

let identityResolve = null;
function askIdentity() {
  const dlg = $("#identity");
  dlg.showModal();
  setupGoogle();
  return new Promise((res) => (identityResolve = res));
}
$("#identity-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#id-name").value.trim();
  const email = $("#id-email").value.trim();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return;
  finishIdentity({ name, email, via: "form" });
});
$("#identity-cancel").addEventListener("click", () => { $("#identity").close(); identityResolve?.(null); });

function finishIdentity(u) {
  setUser({ ...u, at: new Date().toISOString() });
  $("#identity").close();
  identityResolve?.(u);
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
        finishIdentity({ name: p.name, email: p.email, via: "google" });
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
function renderVoice() { voiceBtn.textContent = voiceOn ? "🔊 Suara guru: aktif" : "🔇 Suara guru: mati"; voiceBtn.setAttribute("aria-pressed", voiceOn); }
voiceBtn.addEventListener("click", () => { voiceOn = !voiceOn; store.set("vl-voice", voiceOn); if (!voiceOn) speechSynthesis?.cancel(); renderVoice(); });
renderVoice();

function speak(text, room) {
  $("#bubble").textContent = text;
  $("#bubble").hidden = false;
  const ms = Math.max(2500, text.length * 65);
  room.talk(ms);
  if (voiceOn && "speechSynthesis" in window) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "id-ID";
    const v = speechSynthesis.getVoices().find((v) => v.lang?.startsWith("id"));
    if (v) u.voice = v;
    u.onend = () => room.stopTalk();
    room.talk(60000);
    speechSynthesis.speak(u);
  }
}

// ---------- Halaman depan ----------
function renderHome() {
  $("#home").hidden = false;
  $("#lab").hidden = true;
  const list = $("#course-list");
  list.innerHTML = "";
  for (const c of COURSES) {
    const done = store.get(`vl-progress-${c.id}`, 0);
    const a = document.createElement("a");
    a.className = "course-card";
    a.href = `#kelas-${c.id}`;
    a.style.setProperty("--accent", c.color);
    a.innerHTML = `
      <span class="code">${c.code}</span>
      <h3>${c.title}</h3>
      <p>${c.description}</p>
      <div class="meta"><span>👩‍🏫 ${c.teacher}</span><span>${c.modules.length} materi</span></div>
      <div class="bar"><i style="width:${(done / c.modules.length) * 100}%"></i></div>
      <span class="go">${done ? (done >= c.modules.length ? "Selesai ✓ Buka lagi" : "Lanjutkan belajar →") : "Masuk kelas →"}</span>`;
    list.appendChild(a);
  }
}

// ---------- Kelas ----------
let room = null;
async function renderLab(courseId) {
  const course = COURSES.find((c) => c.id === courseId);
  if (!course) return (location.hash = "beranda");
  $("#home").hidden = true;
  $("#lab").hidden = false;
  document.documentElement.style.setProperty("--accent", course.color);
  $("#lab-title").textContent = `${course.code} · ${course.title}`;
  if (!room) room = createClassroom($("#stage"));

  const key = `vl-progress-${course.id}`;
  let done = store.get(key, 0); // jumlah materi yang sudah lulus
  let current = Math.min(done, course.modules.length - 1);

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
    room.setBoard(`${current + 1}. ${m.title}`, course.title, course.color);
    room.raiseHand(false);
    $("#module-num").textContent = `Materi ${current + 1} dari ${course.modules.length}`;
    $("#module-title").textContent = m.title;
    $("#module-body").innerHTML = m.body;
    renderQuiz(m);
    speak(m.say, room);
    $("#panel").scrollTop = 0;
  }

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
            if (!u) { fb.textContent = "Benar! Materi berikutnya terbuka setelah Anda mengisi nama dan email."; opts.querySelectorAll("button").forEach((x) => (x.disabled = false)); return; }
          }
          done = current + 1;
          store.set(key, done);
        }
        if (current + 1 < course.modules.length) {
          fb.innerHTML = `Benar! 🎉 Materi berikutnya sudah terbuka. <button class="next">Lanjut ke materi ${current + 2} →</button>`;
          fb.querySelector(".next").addEventListener("click", () => { current++; show(); });
          speak("Tepat sekali! Kalian siap ke materi berikutnya.", room);
        } else {
          const u = getUser();
          fb.innerHTML = `Selamat${u ? ", " + u.name : ""}! 🎓 Semua materi ${course.title} sudah selesai.`;
          speak(`Luar biasa${u ? ", " + u.name : ""}! Kamu sudah menyelesaikan semua materi. Terima kasih sudah belajar bersama.`, room);
        }
        renderList();
      });
      opts.appendChild(b);
    });
    if (!passed) setTimeout(() => room.raiseHand(true), 1500);
  }

  // Identitas sebelum materi pertama bila dikonfigurasi
  if (CONFIG.askIdentityAfter === 0 && !getUser()) {
    const u = await askIdentity();
    if (!u) return (location.hash = "beranda");
  }
  show();
}

// ---------- Router ----------
function route() {
  speechSynthesis?.cancel?.();
  const m = location.hash.match(/^#kelas-([\w-]+)/);
  if (m) renderLab(m[1]);
  else renderHome();
}
window.addEventListener("hashchange", route);
document.title = CONFIG.siteTitle;
renderUserChip();
route();
