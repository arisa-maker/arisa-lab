// Mode game: lapisan permainan di atas virtual lab.
// - HUD: kredit (Rp), jam shift + hari kerja, XP + level (jenjang karier), bintang reputasi.
// - Tiket kerja: setiap praktikum menjadi tiket dari klien (NPC) dengan langkah demi langkah.
// - Hadiah: kuis materi dan tiket selesai memberi kredit + XP; tiket dinilai 1-3 bintang
//   berdasarkan waktu pengerjaan.
// Semua progres game tersimpan di localStorage browser (kunci "vl-game"), sama seperti progres materi.
import { ticketFor, ticketCode, LEVELS, REP_LABEL } from "./gamedata.js";

const KEY = "vl-game";
const $ = (s, el = document) => el.querySelector(s);
const rp = (n) => "Rp " + Math.round(n).toLocaleString("id-ID");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const today = () => new Date().toISOString().slice(0, 10);
const SHIFT_START = 8 * 60, SHIFT_END = 17 * 60;

function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  return Object.assign({ kredit: 0, xp: 0, day: 0, clock: SHIFT_START, date: "", tickets: {}, jobs: [], credited: {}, sound: true }, s || {});
}

export function levelOf(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const [min, title] = LEVELS[i];
  const next = LEVELS[i + 1]?.[0] ?? null;
  return { level: i + 1, title, min, next, pct: next ? (xp - min) / (next - min) : 1 };
}

export const starsText = (n, max = 3) => "★".repeat(n) + "☆".repeat(Math.max(0, max - n));

// ---------- Efek suara kecil (WebAudio, tanpa file) ----------
let actx = null;
function beep(notes) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    let t = actx.currentTime;
    for (const [f, d, type = "triangle", v = 0.08] of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d);
      t += d * 0.7;
    }
  } catch {}
}
export const SFX = {
  coin: [[988, 0.08], [1319, 0.18]],
  step: [[660, 0.08], [880, 0.12]],
  level: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]],
  bad: [[220, 0.18, "square", 0.05], [180, 0.22, "square", 0.05]],
  click: [[1400, 0.03, "square", 0.03]],
};

export function createGame({ toast = () => {}, speak = () => {} } = {}) {
  let st = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const play = (name) => st.sound && beep(SFX[name]);

  // ---------- HUD ----------
  const hud = document.createElement("div");
  hud.className = "game-hud";
  hud.id = "game-hud";
  hud.hidden = true;
  hud.innerHTML = `
    <div class="gh-lvl" title="Level & XP"><b class="gh-badge"></b><div><span class="gh-title"></span><div class="gh-xp"><i></i></div><small class="gh-xptext"></small></div></div>
    <div class="gh-money" title="Kredit yang kamu kumpulkan"><span class="ic">💰</span><div><small>Kredit</small><b></b></div></div>
    <div class="gh-time" title="Jam shift (1 detik = 1 menit di game)"><span class="ic">🕘</span><div><small class="gh-day"></small><b></b></div></div>
    <div class="gh-rep" title="Reputasi dari rata-rata bintang tiket"><span class="gh-stars"></span><small></small></div>
    <button class="gh-sound" aria-label="Efek suara game"></button>`;
  const labHead = $("#lab .lab-head");
  labHead.after(hud);
  $(".gh-sound", hud).onclick = () => { st.sound = !st.sound; save(); renderHud(); play("click"); };

  function reputation() {
    const all = [...Object.values(st.tickets).filter((t) => t.done).map((t) => t.stars), ...st.jobs.map((j) => j.stars)];
    if (!all.length) return { n: 0, avg: 0, five: 0 };
    const avg = all.reduce((a, b) => a + b, 0) / all.length;
    return { n: all.length, avg, five: Math.max(1, Math.round((avg / 3) * 5)) };
  }
  function clockText() {
    const m = st.clock;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  }
  function renderHud() {
    const L = levelOf(st.xp);
    $(".gh-badge", hud).textContent = L.level;
    $(".gh-title", hud).textContent = L.title;
    $(".gh-xp i", hud).style.width = `${Math.round(L.pct * 100)}%`;
    $(".gh-xptext", hud).textContent = L.next ? `${st.xp}/${L.next} XP` : `${st.xp} XP · maks`;
    $(".gh-money b", hud).textContent = rp(st.kredit);
    $(".gh-day", hud).textContent = `Hari ${st.day} · ${new Date().toLocaleDateString("id-ID", { weekday: "long" })}`;
    $(".gh-time b", hud).textContent = clockText();
    const r = reputation();
    $(".gh-stars", hud).textContent = starsText(r.five, 5);
    $(".gh-rep small", hud).textContent = r.n ? REP_LABEL[r.five] : "Reputasi baru";
    $(".gh-sound", hud).textContent = st.sound ? "🔊" : "🔇";
  }

  function floatText(text, where = ".gh-money") {
    const el = $(where, hud);
    if (!el) return;
    const f = document.createElement("span");
    f.className = "gh-float";
    f.textContent = text;
    el.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }

  // Hadiah: kredit + XP, dengan animasi dan cek naik level.
  function reward({ kredit = 0, xp = 0, quiet = false }) {
    const before = levelOf(st.xp).level;
    st.kredit += kredit;
    st.xp += xp;
    save();
    renderHud();
    if (quiet) {
      const L = levelOf(st.xp);
      if (L.level > before) setTimeout(() => levelUp(L), 700);
      return;
    }
    if (kredit) floatText(`+${rp(kredit)}`, ".gh-money");
    if (xp) floatText(`+${xp} XP`, ".gh-lvl");
    play("coin");
    const L = levelOf(st.xp);
    if (L.level > before) setTimeout(() => levelUp(L), 700);
  }
  function spend(kredit, why) {
    st.kredit = Math.max(0, st.kredit - kredit);
    save();
    renderHud();
    floatText(`-${rp(kredit)}`, ".gh-money");
    $(".gh-money", hud).classList.add("shake");
    setTimeout(() => $(".gh-money", hud).classList.remove("shake"), 500);
    play("bad");
    if (why) toast(`💸 ${why}: -${rp(kredit)}`);
  }

  // ---------- Dialog hasil & naik level ----------
  const dlg = document.createElement("dialog");
  dlg.className = "game-dlg";
  document.body.appendChild(dlg);
  function levelUp(L) {
    play("level");
    showDialog(`<div class="gd-levelup"><div class="gd-burst">⬆️</div><small>NAIK LEVEL</small><h2>Level ${L.level}</h2><p>Jabatan baru: <b>${esc(L.title)}</b></p></div>
      <div class="gd-actions"><button class="primary" data-close>Mantap!</button></div>`);
    speak(`Selamat! Kamu naik ke level ${L.level}, ${L.title}.`);
  }
  let dlgQueue = [];
  function showDialog(html, onClose) {
    if (dlg.open) { dlgQueue.push([html, onClose]); return; }
    dlg.innerHTML = html;
    dlg.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => dlg.close()));
    dlg.onclose = () => {
      onClose?.();
      const n = dlgQueue.shift();
      if (n) setTimeout(() => showDialog(...n), 150);
    };
    dlg.showModal();
  }
  // Laporan tiket selesai: bintang + rincian hadiah.
  function report({ code, title, stars, rows, note, kredit, xp, onClose }) {
    const before = levelOf(st.xp).level;
    st.kredit += kredit;
    st.xp += xp;
    save();
    showDialog(`<div class="gd-report"><small>LAPORAN TIKET ${esc(code)}</small><h2>${esc(title)}</h2>
        <div class="gd-stars">${[1, 2, 3].map((i) => `<span class="${i <= stars ? "on" : ""}" style="animation-delay:${0.25 * i}s">★</span>`).join("")}</div>
        <p class="gd-note">${note}</p>
        <table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}
          <tr class="sum"><td>Total diterima</td><td>${rp(kredit)} · +${xp} XP</td></tr></table></div>
      <div class="gd-actions"><button class="primary" data-close>Ambil hadiah</button></div>`, () => {
      renderHud();
      floatText(`+${rp(kredit)}`, ".gh-money");
      floatText(`+${xp} XP`, ".gh-lvl");
      const L = levelOf(st.xp);
      if (L.level > before) setTimeout(() => levelUp(L), 500);
      onClose?.();
    });
    play("coin");
    setTimeout(() => play("step"), 400);
  }

  // ---------- Jam shift ----------
  function startDay() {
    if (st.date !== today()) { st.date = today(); st.day += 1; st.clock = SHIFT_START; save(); }
  }
  let inLab = false;
  setInterval(() => {
    if (!inLab || document.visibilityState !== "visible") return;
    st.clock += 1;
    if (st.clock >= SHIFT_END) {
      st.day += 1;
      st.clock = SHIFT_START;
      toast(`🌇 Shift selesai! Selamat datang di hari kerja ke-${st.day}.`);
    }
    if (active && npc.hidden && !document.querySelector(".diag-dlg[open]")) {
      const t = st.tickets[active.key];
      if (t?.accepted && !t.done) t.spent = (t.spent || 0) + 1;
      renderTicketTime();
    }
    if (st.clock % 5 === 0) save();
    $(".gh-time b", hud).textContent = clockText();
  }, 1000);

  // ---------- Kartu tiket di atas layar 3D ----------
  const stageWrap = $(".stage-wrap");
  const card = document.createElement("div");
  card.className = "ticket-card";
  card.hidden = true;
  stageWrap.appendChild(card);
  const npc = document.createElement("div");
  npc.className = "npc-dlg";
  npc.hidden = true;
  stageWrap.appendChild(npc);

  let active = null; // { course, i, key, info, steps, done }
  const collapsed = () => st.ticketCollapsed ?? window.matchMedia("(max-width: 960px)").matches;

  const targetOf = (steps) => Math.max(240, steps.length * 150); // detik untuk 3 bintang
  function starsFor(spent, steps) {
    const T = targetOf(steps);
    return spent <= T ? 3 : spent <= T * 2 ? 2 : 1;
  }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  function renderTicketTime() {
    if (!active) return;
    const t = st.tickets[active.key] || {};
    const el = $(".tk-timer", card);
    if (!el) return;
    if (t.done) { el.textContent = `${starsText(t.stars)} · ${mmss(t.spent || 0)}`; return; }
    const spent = t.spent || 0;
    const s = starsFor(spent, active.steps);
    el.textContent = `⏱ ${mmss(spent)} · ${starsText(s)}`;
    el.classList.toggle("warn", s < 3);
  }

  function renderTicket() {
    if (!active) { card.hidden = true; stageWrap.classList.remove("has-ticket"); return; }
    const { course, i, info, steps } = active;
    const t = st.tickets[active.key] || {};
    const n = steps.filter((s) => s.done).length;
    const next = steps.find((s) => !s.done);
    const status = !active.open ? "Terkunci" : t.done ? "Selesai" : !t.accepted ? "Menunggu" : n === 0 ? "Diagnosa" : "Dikerjakan";
    card.style.setProperty("--tk", info.color);
    card.classList.toggle("collapsed", collapsed());
    card.innerHTML = `
      <button class="tk-head" aria-expanded="${!collapsed()}"><b>🎫 TIKET #${ticketCode(course, i)}</b><span class="tk-mini">${n}/${steps.length}</span><span class="tk-tog">${collapsed() ? "▾" : "▴"}</span></button>
      <div class="tk-body">
        <dl><dt>Klien</dt><dd>${esc(info.who)}</dd><dt>Objek</dt><dd>${esc(info.item)}</dd><dt>Keluhan</dt><dd>${esc(info.complaint)}</dd><dt>Status</dt><dd><span class="tk-status s-${status.toLowerCase()}">${status}</span></dd></dl>
        ${active.open && !t.done && next ? `<div class="tk-step"><small>LANGKAH ${n + 1}</small><p>${next.text}</p></div>` : ""}
        <div class="tk-dots">${steps.map((s) => `<i class="${s.done ? "on" : ""}"></i>`).join("")}<small>Langkah ${n}/${steps.length}</small></div>
        <div class="tk-timer"></div>
        ${active.open && !t.accepted && !t.done ? `<button class="primary small tk-talk">💬 Temui klien</button>` : ""}
      </div>`;
    $(".tk-head", card).onclick = () => { st.ticketCollapsed = !collapsed(); save(); renderTicket(); };
    const talk = $(".tk-talk", card);
    if (talk) talk.onclick = () => showNpc();
    card.hidden = false;
    stageWrap.classList.add("has-ticket");
    renderTicketTime();
  }

  function showNpc() {
    if (!active) return;
    const { info, course, i } = active;
    npc.style.setProperty("--tk", info.color);
    npc.innerHTML = `<div class="npc-face">${info.face}</div>
      <div class="npc-text"><b>${esc(info.who)}</b><small>${esc(info.role)}</small><p></p>
        <div class="npc-actions"><button class="primary small npc-ok">✅ Terima tiket #${ticketCode(course, i)}</button><button class="link npc-later">Nanti</button></div></div>`;
    npc.hidden = false;
    const p = $("p", npc);
    // efek mengetik
    let k = 0;
    const text = info.say;
    clearInterval(npc._t);
    npc._t = setInterval(() => { k += 2; p.textContent = text.slice(0, k); if (k >= text.length) clearInterval(npc._t); }, 18);
    p.onclick = () => { clearInterval(npc._t); p.textContent = text; };
    $(".npc-ok", npc).onclick = () => {
      clearInterval(npc._t);
      npc.hidden = true;
      const t = (st.tickets[active.key] ||= { spent: 0 });
      t.accepted = true;
      save();
      play("step");
      renderTicket();
      toast(`🎫 Tiket #${ticketCode(course, i)} diterima. Buka laptop dan kerjakan langkah demi langkah.`);
    };
    $(".npc-later", npc).onclick = () => { clearInterval(npc._t); npc.hidden = true; };
  }

  return {
    state: () => st,
    rp,
    reward,
    spend,
    report,
    play,
    showDialog,
    starsOf(course, i) { return st.tickets[`${course.id}:${i}`]?.stars || 0; },

    // Masuk ruang lab: tampilkan HUD, hitung riwayat belajar sebelum mode game ada.
    enterLab(course, { materiDone = 0, pdone = 0 } = {}) {
      startDay();
      inLab = true;
      hud.hidden = false;
      const c = (st.credited[course.id] ||= { m: 0, p: 0 });
      let kr = 0, xp = 0;
      if (materiDone > c.m) { kr += (materiDone - c.m) * 25000; xp += (materiDone - c.m) * 20; c.m = materiDone; }
      if (pdone > c.p) {
        for (let i = c.p; i < pdone; i++) {
          const key = `${course.id}:${i}`;
          if (!st.tickets[key]?.done) { st.tickets[key] = { done: true, stars: 2, spent: 0, accepted: true }; kr += 150000; xp += 80; }
        }
        c.p = pdone;
      }
      renderHud();
      if (kr || xp) {
        reward({ kredit: kr, xp, quiet: true });
        toast(`📒 Riwayat belajarmu dihitung: +${rp(kr)} dan +${xp} XP.`, 6000);
      }
    },
    leaveLab() { inLab = false; hud.hidden = true; this.closeTicket(); save(); },

    // Kuis materi dijawab benar untuk pertama kali.
    quizPassed(course, idx, wrong = 0) {
      const c = (st.credited[course.id] ||= { m: 0, p: 0 });
      if (idx < c.m) return;
      c.m = idx + 1;
      const xp = wrong === 0 ? 30 : wrong === 1 ? 20 : 10;
      reward({ kredit: 25000, xp });
      if (wrong === 0) toast("🎯 Benar di percobaan pertama: XP penuh!");
    },

    // Tiket praktikum
    openTicket(course, i, { steps, open }) {
      const key = `${course.id}:${i}`;
      const info = ticketFor(course, i);
      const same = active?.key === key;
      active = { course, i, key, info, steps, open };
      if (!same) npc.hidden = true;
      renderTicket();
      const t = st.tickets[key];
      if (open && !t?.accepted && !t?.done && !same) setTimeout(() => active?.key === key && !st.tickets[key]?.accepted && !st.tickets[key]?.done && showNpc(), 900);
    },
    updateTicket(steps) {
      if (!active) return;
      const before = active.steps.filter((s) => s.done).length;
      active.steps = steps;
      const n = steps.filter((s) => s.done).length;
      const t = st.tickets[active.key];
      if (n > before && !t?.done) {
        // Langkah selesai walau tiket belum diterima resmi: anggap diterima.
        const tk = (st.tickets[active.key] ||= { spent: 0 });
        tk.accepted = true;
        npc.hidden = true;
        play("step");
        // XP langkah hanya untuk langkah yang belum pernah dihadiahi (cabut-pasang ulang tidak menambah XP).
        const fresh = n - (tk.best || 0);
        if (fresh > 0) {
          tk.best = n;
          reward({ xp: 5 * fresh, quiet: true });
          floatText(`+${5 * fresh} XP`, ".gh-lvl");
        } else save();
      }
      renderTicket();
    },
    completeTicket(course, i) {
      const key = `${course.id}:${i}`;
      const t = (st.tickets[key] ||= { spent: 0, accepted: true });
      if (t.done) return;
      const steps = active?.key === key ? active.steps : [];
      const stars = starsFor(t.spent || 0, steps);
      t.done = true;
      t.stars = stars;
      const c = (st.credited[course.id] ||= { m: 0, p: 0 });
      c.p = Math.max(c.p, i + 1);
      const info = ticketFor(course, i);
      const base = 150000 + i * 25000;
      const bonus = (stars - 1) * 50000;
      const xp = 60 + stars * 20;
      npc.hidden = true;
      report({
        code: ticketCode(course, i),
        title: course.practicums[i].title,
        stars,
        note: `${esc(info.who)}: “${stars === 3 ? "Cepat dan rapi, terima kasih banyak! Saya rekomendasikan ke teman-teman." : stars === 2 ? "Beres, terima kasih ya! Lain kali bisa lebih cepat." : "Akhirnya selesai juga, terima kasih."}”`,
        rows: [["Upah tiket", rp(base)], [`Bonus ${starsText(stars)} (waktu ${mmss(t.spent || 0)})`, rp(bonus)], ["Pengalaman", `+${xp} XP`]],
        kredit: base + bonus,
        xp,
      });
      renderTicket();
    },
    closeTicket() { active = null; npc.hidden = true; clearInterval(npc._t); renderTicket(); },
    recordJob(job) { st.jobCount = (st.jobCount ?? st.jobs.length) + 1; st.jobs.push(job); if (st.jobs.length > 60) st.jobs.shift(); save(); renderHud(); },
  };
}
