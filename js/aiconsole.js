// "AI Workbench" di layar laptop lab Kecerdasan Buatan: 7 alat praktik interaktif.
// Semua perhitungan dilakukan oleh js/aisim.js; file ini hanya tampilan & interaksi.
import {
  MAP, ALGOS, hSLD,
  winner, LINES,
  CSP, cspConflicts,
  FACTS, CONCLUSIONS, CASES,
  KNN_DATA, KNN_CLASSES, KNN_COLORS,
  REG_DATA, regPredict,
  GRID, ACTION_ARROWS,
  QUESTIONS,
} from "./aisim.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const c of kids) el.append(typeof c === "string" ? document.createTextNode(c) : c);
  return el;
}
const fmt = (x, d = 1) => (Number.isFinite(x) ? (Math.round(x * 10 ** d) / 10 ** d).toLocaleString("id-ID") : "∞");

export const TOOLS = {
  search: { icon: "🗺️", label: "Pencarian Rute" },
  ttt: { icon: "⭕", label: "Minimax (Tic-tac-toe)" },
  csp: { icon: "🗓️", label: "CSP Jadwal Gardu" },
  expert: { icon: "🧠", label: "Sistem Pakar Trafo" },
  knn: { icon: "📊", label: "Klasifikasi k-NN" },
  reg: { icon: "📈", label: "Regresi Beban" },
  rl: { icon: "🤖", label: "Q-learning Robot" },
};

export function createAiConsole(dialog, ai, { getSteps, onClose } = {}) {
  let tool = "search";
  const ui = { algo: "ucs", showH: true, anim: null, cspDays: 3, cspFc: false, cspMrv: false, cspLast: null, facts: new Set(CASES.A.facts), caseId: "A", kbLast: null, knnQ: null, regLast: null, regAlpha: 0.1, regEpochs: 50, rl: { episodes: 50, alpha: 0.5, gamma: 0.9, epsilon: 0.1 }, rlAnim: null };
  dialog.innerHTML = "";
  const notice = h("div", { class: "cx-notice", "aria-live": "polite" });
  const nav = h("nav", { class: "ai-nav", "aria-label": "Alat praktik" });
  const main = h("section", { class: "ai-main" });
  const stepsEl = h("aside", { class: "cx-steps" });
  dialog.append(
    h("div", { class: "cx ai" },
      h("header", { class: "cx-top" },
        h("b", {}, "🤖 AI Workbench"),
        h("span", { class: "cx-region" }, "Lab Kecerdasan Buatan · semua algoritma berjalan di browser"),
        h("button", { class: "cx-close", onclick: () => onClose?.() }, "Tutup laptop ✕")),
      h("div", { class: "ai-body" }, nav, h("div", { class: "ai-center" }, notice, main), stepsEl),
      h("footer", { class: "cx-foot" }, "Simulasi untuk belajar. Data contoh dibuat sintetis dengan pola yang mirip kasus nyata di sistem tenaga listrik.")));

  let noticeTimer = 0;
  function say(msg, ok = true) {
    notice.textContent = msg;
    notice.className = `cx-notice show ${ok ? "ok" : "err"}`;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.className = "cx-notice"), ok ? 6000 : 9000);
  }
  const st = () => ai.state;

  function renderNav() {
    nav.innerHTML = "";
    for (const [k, t] of Object.entries(TOOLS)) {
      nav.append(h("button", { class: tool === k ? "on" : "", "data-tool": k, onclick: () => { tool = k; stopAnims(); renderAll(); } }, h("span", {}, t.icon), t.label));
    }
  }
  function stopAnims() { clearInterval(ui.anim?.timer); ui.anim = null; clearInterval(ui.rlAnim?.timer); ui.rlAnim = null; }

  // Kartu pertanyaan kesimpulan
  function question(id) {
    const Q = QUESTIONS[id];
    const cur = st().answers[id];
    const box = h("div", { class: "cx-card ai-q", "data-q": id }, h("h3", {}, "❓ Kesimpulan"), h("p", {}, Q.q));
    Q.options.forEach((o, i) => {
      const cls = cur === i ? (i === Q.answer ? "ok" : "bad") : "";
      box.append(h("button", { class: `ai-opt ${cls}`, onclick: () => { const ok = ai.answer(id, i); say(ok ? "Jawaban tepat." : "Belum tepat, coba lihat lagi hasil percobaanmu.", ok); render(); } }, o));
    });
    return box;
  }
  const card = (title, ...kids) => h("div", { class: "cx-card" }, h("h3", {}, title), ...kids);
  const field = (label, input) => h("label", { class: "cx-field" }, label, input);
  const num = (val, attrs = {}) => h("input", { type: "number", value: val, inputmode: "decimal", ...attrs });

  // ===================== 1. Pencarian rute =====================
  function viewSearch() {
    const W = 620, H = 330;
    const X = (x) => 40 + (x / 18) * (W - 80), Y = (y) => 40 + ((8 - y) / 11) * (H - 85);
    const run = ui.anim?.res;
    const shown = run ? run.expanded.slice(0, ui.anim.i) : [];
    const pathSet = run && ui.anim.i >= run.expanded.length ? new Set(run.path.slice(1).map((n, i) => [run.path[i], n].sort().join("|"))) : new Set();
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "ai-svg", role: "img", "aria-label": "Peta jalan antar gardu", "data-anim": "1" });
    for (const [a, b, w] of MAP.edges) {
      const A = MAP.nodes[a], B = MAP.nodes[b];
      const on = pathSet.has([a, b].sort().join("|"));
      svg.append(s("line", { x1: X(A.x), y1: Y(A.y), x2: X(B.x), y2: Y(B.y), class: `ai-edge ${on ? "on" : ""}` }));
      svg.append(s("text", { x: (X(A.x) + X(B.x)) / 2, y: (Y(A.y) + Y(B.y)) / 2 - 4, class: "ai-w" }, `${w} km`));
    }
    for (const [id, n] of Object.entries(MAP.nodes)) {
      const order = shown.indexOf(id);
      const cls = id === MAP.goal ? "goal" : id === MAP.start ? "start" : order >= 0 ? "open" : "";
      const g = s("g", { transform: `translate(${X(n.x)},${Y(n.y)})`, class: `ai-node ${cls} ${order >= 0 ? "seen" : ""}` });
      g.append(s("circle", { r: 15 }), s("text", { y: 5, class: "id" }, id === "Depot" ? "⌂" : id));
      g.append(s("text", { y: 31, class: "lbl" }, n.label));
      if (order >= 0) g.append(s("text", { x: 16, y: -12, class: "ord" }, `#${order + 1}`));
      if (ui.showH && id !== MAP.goal) g.append(s("text", { x: -16, y: -14, class: "h", "text-anchor": "end" }, `h=${hSLD(id)}`));
      svg.append(g);
    }
    const sel = h("select", { onchange: (e) => (ui.algo = e.target.value) }, Object.entries(ALGOS).map(([k, v]) => h("option", { value: k, selected: ui.algo === k }, v)));
    const runs = st().runs.filter((r) => r.goal === MAP.goal);
    const table = h("table", { class: "ai-table" },
      h("thead", {}, h("tr", {}, h("th", {}, "Algoritma"), h("th", {}, "Rute"), h("th", {}, "Jarak"), h("th", {}, "Simpul dibuka"))),
      h("tbody", {}, latestBy(runs, (r) => r.algo).map((r) => h("tr", {}, h("td", {}, ALGOS[r.algo].split(" (")[0]), h("td", {}, r.path ? r.path.join(" → ") : "-"), h("td", {}, `${r.cost} km`), h("td", {}, r.expanded)))));
    const status = run ? (ui.anim.i < run.expanded.length ? `Membuka simpul ${ui.anim.i}/${run.expanded.length}…` : `Selesai: ${run.path.join(" → ")} = ${run.cost} km, ${run.expanded.length} simpul dibuka.`) : "Pilih algoritma lalu tekan Jalankan. Angka #1, #2, … menunjukkan urutan simpul dibuka.";
    return [
      card("🗺️ Rute teknisi dari Depot PLN ke GI Sukamaju (gangguan)",
        h("p", { class: "cx-muted" }, "Jalan antar gardu beserta jaraknya. h = jarak garis lurus ke GI Sukamaju (dipakai Greedy dan A*)."),
        svg,
        h("div", { class: "cx-row" }, field("Algoritma", sel),
          h("label", { class: "cx-check" }, h("input", { type: "checkbox", checked: ui.showH, onchange: (e) => { ui.showH = e.target.checked; render(); } }), "Tampilkan h(n)"),
          h("button", { class: "cx-btn", id: "ai-run-search", onclick: () => runSearch() }, "▶ Jalankan")),
        h("p", { class: "ai-status", "data-anim": "1" }, status)),
      card("📋 Perbandingan hasil", runs.length ? table : h("p", { class: "cx-muted" }, "Belum ada percobaan.")),
      question("search1"),
      question("search2"),
    ];
  }
  function runSearch() {
    stopAnims();
    const res = ai.runSearch(ui.algo);
    ui.anim = { res, i: 0 };
    say(`${ALGOS[ui.algo]}: rute ${res.path.join(" → ")}, ${res.cost} km, ${res.expanded.length} simpul dibuka.`);
    const fast = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (fast) { ui.anim.i = res.expanded.length; render(); return; }
    ui.anim.timer = setInterval(() => {
      ui.anim.i++;
      if (ui.anim.i >= ui.anim.res.expanded.length) clearInterval(ui.anim.timer);
      repaintAnim();
    }, 260);
    render();
  }
  function latestBy(arr, key) {
    const m = new Map();
    for (const r of arr) m.set(key(r), r);
    return [...m.values()];
  }

  // ===================== 2. Tic-tac-toe =====================
  function viewTtt() {
    const T = st().ttt;
    const w = winner(T.board);
    const winLine = LINES.find(([a, b, c]) => T.board[a] && T.board[a] === T.board[b] && T.board[a] === T.board[c]) || [];
    const board = h("div", { class: "ai-ttt", role: "grid", "aria-label": "Papan tic-tac-toe" },
      T.board.map((v, i) => h("button", { class: `${v || ""} ${winLine.includes(i) ? "win" : ""}`, "data-i": i, "aria-label": `Kotak ${i + 1}${v ? " " + v : ""}`, disabled: !!v || !!w, onclick: () => { const r = ai.tttPlay(i); if (r) say(`AI (O) memilih kotak ${r.move + 1} setelah memeriksa ${r.nodes.toLocaleString("id-ID")} simpul ${T.ab ? "dengan alpha-beta" : "dengan minimax biasa"}.`); render(); } }, v || "")));
    const status = w === "draw" ? "Seri! 🤝" : w === "X" ? "Kamu menang! (Seharusnya tidak mungkin melawan minimax 😮)" : w === "O" ? "AI menang. Coba lagi!" : "Giliranmu (X). Klik kotak kosong.";
    const games = T.games.slice(-8).map((g) => h("li", {}, `${g.result === "draw" ? "Seri" : g.result === "O" ? "AI menang" : "Kamu menang"} · ${g.ab ? "alpha-beta" : "minimax"}`));
    const cmp = T.compare;
    return [
      card("⭕ Kamu (X) melawan AI (O)",
        h("div", { class: "ai-ttt-wrap" }, board,
          h("div", {},
            h("p", { class: "ai-status" }, status),
            T.last ? h("p", { class: "cx-muted" }, `Langkah AI terakhir: kotak ${T.last.move + 1}, ${T.last.nodes.toLocaleString("id-ID")} simpul diperiksa.`) : null,
            h("label", { class: "cx-check" }, h("input", { type: "checkbox", id: "ai-ab", checked: T.ab, onchange: (e) => { ai.tttAb(e.target.checked); say(e.target.checked ? "Alpha-beta pruning aktif: cabang yang tidak mungkin dipilih dipangkas." : "Kembali ke minimax biasa."); render(); } }), "Gunakan alpha-beta pruning"),
            h("div", { class: "cx-row" }, h("button", { class: "cx-btn ghost", onclick: () => { ai.tttReset(); render(); } }, "↺ Main lagi")),
            games.length ? h("div", {}, h("b", {}, "Riwayat permainan"), h("ul", { class: "ai-list" }, games)) : null))),
      card("⚖️ Minimax vs alpha-beta",
        h("p", { class: "cx-muted" }, "Hitung langkah terbaik AI pada posisi papan sekarang dengan kedua cara. Bila papan kosong, dipakai posisi X di pojok kiri atas."),
        h("button", { class: "cx-btn", id: "ai-compare", onclick: () => { const r = ai.tttCompare(); if (!r) say("Permainan sudah selesai. Tekan Main lagi dulu.", false); render(); } }, "⚖️ Bandingkan"),
        cmp ? h("div", { class: "ai-bars" },
          bar("Minimax biasa", cmp.plain, Math.max(cmp.plain, cmp.ab), "#64748b"),
          bar("Alpha-beta", cmp.ab, Math.max(cmp.plain, cmp.ab), "#be185d"),
          h("p", { class: "cx-muted" }, `Alpha-beta hanya memeriksa ${Math.round((cmp.ab / cmp.plain) * 100)}% simpul, dengan hasil langkah yang sama baiknya.`)) : null),
      question("ttt"),
    ];
  }
  function bar(label, v, max, color) {
    return h("div", { class: "ai-bar" }, h("span", {}, label), h("i", { style: `width:${Math.max(2, (v / max) * 100)}%;background:${color}` }), h("b", {}, v.toLocaleString("id-ID")));
  }

  // ===================== 3. CSP =====================
  const DAY_COLOR = { Senin: "#2563eb", Selasa: "#16a34a", Rabu: "#d97706" };
  function viewCsp() {
    const A = st().csp.assign;
    const bad = new Set(cspConflicts(A).map((e) => e.join("|")));
    const svg = s("svg", { viewBox: "0 0 560 420", class: "ai-svg", role: "img", "aria-label": "Graf gardu dan penyulang" });
    for (const [a, b] of CSP.edges) {
      const [x1, y1] = CSP.pos[a], [x2, y2] = CSP.pos[b];
      svg.append(s("line", { x1, y1, x2, y2, class: `ai-edge ${bad.has([a, b].join("|")) ? "bad" : ""}` }));
    }
    for (const v of CSP.vars) {
      const [x, y] = CSP.pos[v];
      const d = A[v];
      const g = s("g", { transform: `translate(${x},${y})`, class: "ai-node csp", tabindex: 0, role: "button", "data-v": v, "aria-label": `${v} ${d || "belum dijadwalkan"}` });
      g.append(s("circle", { r: 26, fill: d ? DAY_COLOR[d] : "#fff" }), s("text", { y: 5, class: `id ${d ? "light" : ""}` }, v));
      g.append(s("text", { y: 44, class: "lbl" }, CSP.labels[v]));
      if (d) g.append(s("text", { y: -32, class: "day" }, d));
      const cycle = () => { const i = d ? CSP.days.indexOf(d) : -1; ai.cspSet(v, i + 1 < CSP.days.length ? CSP.days[i + 1] : null); afterCsp(); };
      g.addEventListener("click", cycle);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter") cycle(); });
      svg.append(g);
    }
    const full = CSP.vars.every((v) => A[v]);
    const st2 = !Object.keys(A).length ? "Klik gardu untuk memilih hari pemeliharaan (Senin → Selasa → Rabu → kosong)." : bad.size ? `${bad.size} pasangan bentrok (garis merah): gardu bertetangga padam di hari yang sama.` : full ? "✅ Jadwal lengkap dan sah!" : `${Object.keys(A).length}/7 gardu terjadwal, belum ada bentrok.`;
    const L = ui.cspLast;
    const runs = st().csp.runs.slice(-6).reverse();
    return [
      card("🗓️ Jadwal pemeliharaan 7 gardu",
        h("p", { class: "cx-muted" }, "Variabel: tiap gardu. Domain: Senin, Selasa, Rabu. Kendala: gardu yang terhubung garis berbagi penyulang, jadi tidak boleh padam di hari yang sama."),
        svg,
        h("p", { class: "ai-status" }, st2),
        h("div", { class: "cx-row" }, h("button", { class: "cx-btn ghost", onclick: () => { ai.cspClear(); render(); } }, "Kosongkan"))),
      card("🤖 Solver backtracking",
        h("div", { class: "cx-row" },
          field("Jumlah hari", h("select", { id: "ai-csp-days", onchange: (e) => (ui.cspDays = +e.target.value) }, [3, 2].map((n) => h("option", { value: n, selected: ui.cspDays === n }, `${n} hari`)))),
          h("label", { class: "cx-check" }, h("input", { type: "checkbox", id: "ai-csp-fc", checked: ui.cspFc, onchange: (e) => (ui.cspFc = e.target.checked) }), "Forward checking"),
          h("label", { class: "cx-check" }, h("input", { type: "checkbox", checked: ui.cspMrv, onchange: (e) => (ui.cspMrv = e.target.checked) }), "Heuristik MRV"),
          h("button", { class: "cx-btn", id: "ai-csp-run", onclick: () => { ui.cspLast = ai.cspRun({ nDays: ui.cspDays, fc: ui.cspFc, mrv: ui.cspMrv }); say(ui.cspLast.solution ? `Solusi ditemukan setelah mencoba ${ui.cspLast.nodes} penugasan.` : `Tidak ada solusi dengan ${ui.cspDays} hari (dicoba ${ui.cspLast.nodes} penugasan).`, !!ui.cspLast.solution); render(); } }, "▶ Jalankan solver")),
        L ? h("div", {},
          h("p", { class: "ai-status" }, L.solution ? `Solusi: ${CSP.vars.map((v) => `${v}=${L.solution[v]}`).join(", ")}` : "Tidak ada solusi."),
          h("details", {}, h("summary", {}, `Jejak pencarian (${L.nodes} penugasan dicoba)`), h("pre", { class: "ai-pre" }, L.trace.join("\n")))) : null,
        runs.length ? h("table", { class: "ai-table" }, h("thead", {}, h("tr", {}, h("th", {}, "Hari"), h("th", {}, "FC"), h("th", {}, "MRV"), h("th", {}, "Dicoba"), h("th", {}, "Hasil"))),
          h("tbody", {}, runs.map((r) => h("tr", {}, h("td", {}, r.nDays), h("td", {}, r.fc ? "ya" : "-"), h("td", {}, r.mrv ? "ya" : "-"), h("td", {}, r.nodes), h("td", {}, r.solved ? "solusi" : "tidak ada"))))) : null),
      question("csp"),
    ];
  }
  function afterCsp() {
    const A = st().csp.assign;
    if (CSP.vars.every((v) => A[v]) && !cspConflicts(A).length) say("Jadwal lengkap tanpa bentrok. Kamu baru saja menyelesaikan CSP secara manual!");
    render();
  }

  // ===================== 4. Sistem pakar =====================
  const termLabel = (t) => (t.startsWith("!") ? `TIDAK ${termLabel(t.slice(1))}` : FACTS[t] || CONCLUSIONS[t] || t);
  function viewExpert() {
    const rules = st().kb.rules;
    const factBoxes = Object.entries(FACTS).map(([k, v]) => h("label", { class: "cx-check" }, h("input", { type: "checkbox", "data-fact": k, checked: ui.facts.has(k), onchange: (e) => { e.target.checked ? ui.facts.add(k) : ui.facts.delete(k); ui.caseId = null; render(); } }), v));
    const caseBtns = Object.entries(CASES).map(([k, c]) => h("button", { class: `cx-btn ${ui.caseId === k ? "" : "ghost"} small`, "data-case": k, onclick: () => { ui.caseId = k; ui.facts = new Set(c.facts); ui.kbLast = null; render(); } }, c.label));
    const L = ui.kbLast;
    const terms = [...Object.keys(FACTS), ...Object.keys(CONCLUSIONS)];
    const opt = (sel) => [h("option", { value: "" }, "(tidak ada)"), ...terms.map((t) => h("option", { value: t, selected: sel === t }, termLabel(t)))];
    const p1 = h("select", { id: "ai-r-if1" }, opt("thermal")), p2 = h("select", { id: "ai-r-if2" }, opt("kertas"));
    const th = h("select", { id: "ai-r-then" }, Object.keys(CONCLUSIONS).map((t) => h("option", { value: t, selected: t === "kritis" }, CONCLUSIONS[t])));
    return [
      card("🧪 Data uji trafo",
        h("div", { class: "cx-row" }, caseBtns),
        h("div", { class: "ai-facts" }, factBoxes),
        h("button", { class: "cx-btn", id: "ai-kb-run", onclick: () => {
          const r = ai.kbRun(ui.caseId, [...ui.facts]);
          ui.kbLast = r;
          const C = ui.caseId && CASES[ui.caseId];
          if (C) say(r.derived.includes(C.expect) ? `Diagnosis ${C.label}: ${CONCLUSIONS[C.expect]}. Sesuai hasil inspeksi lapangan.` : `Hasil inferensi belum menemukan "${CONCLUSIONS[C.expect]}" yang ditemukan tim lapangan. Aturan apa yang kurang?`, r.derived.includes(C.expect));
          render();
        } }, "▶ Jalankan inferensi (forward chaining)"),
        L ? h("div", { class: "ai-trace" },
          L.trace.length ? h("ol", {}, L.trace.map((t) => { const r = rules.find((x) => x.id === t.rule); return h("li", {}, h("b", {}, t.rule), ` ${r ? r.if.map(termLabel).join(" DAN ") : ""} ⇒ `, h("i", {}, termLabel(t.adds))); })) : h("p", { class: "cx-muted" }, "Tidak ada aturan yang terpenuhi."),
          h("p", { class: "ai-status" }, "Kesimpulan: ", L.derived.length ? L.derived.map((d) => CONCLUSIONS[d]).join("; ") : "tidak ada")) : null),
      card("📚 Basis aturan",
        h("ul", { class: "ai-rules" }, rules.map((r) => h("li", { class: r.user ? "user" : "" }, h("b", {}, r.id), ` JIKA ${r.if.map(termLabel).join(" DAN ")} MAKA `, h("i", {}, termLabel(r.then)), r.user ? h("button", { class: "link", onclick: () => { ai.kbRemove(r.id); render(); } }, "hapus") : null))),
        h("h4", {}, "➕ Tambah aturan"),
        h("div", { class: "cx-row" }, field("JIKA", p1), field("DAN", p2), field("MAKA", th),
          h("button", { class: "cx-btn", id: "ai-kb-add", onclick: () => {
            const ifs = [p1.value, p2.value].filter(Boolean);
            if (!ifs.length) return say("Isi minimal satu premis JIKA.", false);
            if (ifs.includes(th.value)) return say("Kesimpulan tidak boleh sama dengan premisnya.", false);
            const r = ai.kbAdd({ if: ifs, then: th.value });
            say(`Aturan ${r.id} ditambahkan. Jalankan inferensi lagi.`);
            render();
          } }, "Tambah"))),
      question("expert"),
    ];
  }

  // ===================== 5. k-NN =====================
  function scatter({ pts, xf, yf, xr, yr, xl, yl, extra = [] }) {
    const W = 520, H = 300, P = 40;
    const X = (v) => P + ((v - xr[0]) / (xr[1] - xr[0])) * (W - P - 12), Y = (v) => H - P + 8 - ((v - yr[0]) / (yr[1] - yr[0])) * (H - P - 8);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "ai-svg plot" });
    svg.append(s("line", { x1: P, y1: H - P + 8, x2: W - 8, y2: H - P + 8, class: "axis" }), s("line", { x1: P, y1: 8, x2: P, y2: H - P + 8, class: "axis" }));
    for (let i = 0; i <= 4; i++) {
      const xv = xr[0] + ((xr[1] - xr[0]) * i) / 4, yv = yr[0] + ((yr[1] - yr[0]) * i) / 4;
      svg.append(s("text", { x: X(xv), y: H - P + 24, class: "tick", "text-anchor": "middle" }, fmt(xv, 0)));
      svg.append(s("text", { x: P - 6, y: Y(yv) + 4, class: "tick", "text-anchor": "end" }, fmt(yv, 0)));
    }
    svg.append(s("text", { x: W / 2, y: H - 2, class: "axlbl", "text-anchor": "middle" }, xl), s("text", { x: 12, y: H / 2, class: "axlbl", transform: `rotate(-90 12 ${H / 2})`, "text-anchor": "middle" }, yl));
    for (const p of pts) svg.append(s("circle", { cx: X(xf(p)), cy: Y(yf(p)), r: p.r || 4, fill: p.fill, stroke: p.stroke || "none", "stroke-width": 2, opacity: p.op || 0.85 }));
    for (const e of extra) e(svg, X, Y);
    return svg;
  }
  function viewKnn() {
    const K = st().knn;
    const pts = [
      ...KNN_DATA.train.map((p) => ({ ...p, fill: KNN_COLORS[p.c] })),
      ...KNN_DATA.test.map((p) => ({ ...p, fill: "#fff", stroke: KNN_COLORS[p.c] })),
    ];
    const q = ui.knnQ;
    const extra = q ? [(svg, X, Y) => {
      for (const n of q.r.near) svg.append(s("line", { x1: X(q.thd), y1: Y(q.temp), x2: X(n.p.thd), y2: Y(n.p.temp), class: "knn-link" }));
      svg.append(s("text", { x: X(q.thd), y: Y(q.temp) + 7, class: "star", "text-anchor": "middle", fill: KNN_COLORS[q.r.c] }, "★"));
    }] : [];
    const plot = scatter({ pts, xf: (p) => p.thd, yf: (p) => p.temp, xr: [0, 14], yr: [30, 100], xl: "THD arus (%)", yl: "Suhu IGBT (°C)", extra });
    const last = K.runs[K.runs.length - 1];
    const kIn = num(K.k, { min: 1, max: 25, step: 1, id: "ai-knn-k" });
    const scIn = h("input", { type: "checkbox", id: "ai-knn-scale", checked: K.scale });
    const qT = num(q?.thd ?? 9, { step: 0.1, id: "ai-knn-thd" }), qS = num(q?.temp ?? 70, { step: 0.5, id: "ai-knn-temp" });
    const legend = h("div", { class: "ai-legend" }, Object.entries(KNN_CLASSES).map(([c, l]) => h("span", {}, h("i", { style: `background:${KNN_COLORS[c]}` }), l)), h("span", {}, h("i", { class: "hollow" }), "data uji"));
    return [
      card("📊 Kondisi inverter PLTS dari THD arus dan suhu IGBT",
        h("p", { class: "cx-muted" }, `${KNN_DATA.train.length} data latih (titik penuh) dan ${KNN_DATA.test.length} data uji (titik kosong). k-NN memberi label sesuai mayoritas k tetangga terdekat.`),
        plot, legend,
        h("div", { class: "cx-row" }, field("Nilai k", kIn),
          h("label", { class: "cx-check" }, scIn, "Normalisasi fitur (z-score)"),
          h("button", { class: "cx-btn", id: "ai-knn-run", onclick: () => {
            const k = Math.max(1, Math.min(25, Math.round(+kIn.value || 1)));
            const r = ai.knnRun(k, scIn.checked);
            say(`Akurasi data uji: ${Math.round(r.acc * 100)}% (${r.correct}/${r.total}) dengan k=${k}${r.scale ? ", fitur dinormalisasi" : ", tanpa normalisasi"}.`, r.acc >= 0.9);
            ui.knnQ = null;
            render();
          } }, "▶ Latih & uji")),
        last ? h("p", { class: "ai-status" }, `Akurasi terakhir: ${Math.round(last.acc * 100)}% (k=${last.k}, ${last.scale ? "dinormalisasi" : "tanpa normalisasi"})`) : null,
        K.runs.length ? h("table", { class: "ai-table" }, h("thead", {}, h("tr", {}, h("th", {}, "k"), h("th", {}, "Normalisasi"), h("th", {}, "Akurasi"))),
          h("tbody", {}, K.runs.slice(-6).reverse().map((r) => h("tr", {}, h("td", {}, r.k), h("td", {}, r.scale ? "ya" : "tidak"), h("td", {}, `${Math.round(r.acc * 100)}%`))))) : null),
      card("🔍 Klasifikasi pengukuran baru",
        h("div", { class: "cx-row" }, field("THD arus (%)", qT), field("Suhu IGBT (°C)", qS),
          h("button", { class: "cx-btn", id: "ai-knn-classify", onclick: () => {
            const qq = { thd: +qT.value, temp: +qS.value };
            if (!Number.isFinite(qq.thd) || !Number.isFinite(qq.temp)) return say("Isi kedua angka.", false);
            const r = ai.knnClassify(qq);
            ui.knnQ = { ...qq, r };
            say(`Prediksi: ${KNN_CLASSES[r.c]} (k=${K.k}).`);
            render();
          } }, "Klasifikasikan")),
        q ? h("p", { class: "ai-status" }, `★ THD ${q.thd}% & suhu ${q.temp}°C → `, h("b", { style: `color:${KNN_COLORS[q.r.c]}` }, KNN_CLASSES[q.r.c])) : null),
      question("knn"),
    ];
  }

  // ===================== 6. Regresi =====================
  function viewReg() {
    const R = ui.regLast;
    const m = st().reg.model;
    const extra = m ? [(svg, X, Y) => svg.append(s("line", { x1: X(22), y1: Y(regPredict(m, 22)), x2: X(38), y2: Y(regPredict(m, 38)), class: "fit" }))] : [];
    const plot = scatter({ pts: REG_DATA.map((p) => ({ ...p, fill: "#be185d" })), xf: (p) => p.t, yf: (p) => p.mw, xr: [22, 38], yr: [100, 200], xl: "Suhu harian maksimum (°C)", yl: "Beban puncak (MW)", extra });
    const aIn = num(ui.regAlpha, { step: 0.01, min: 0.001, id: "ai-reg-alpha" }), eIn = num(ui.regEpochs, { step: 1, min: 1, max: 1000, id: "ai-reg-epochs" });
    const tIn = num(34, { step: 0.5, id: "ai-reg-t" });
    let curve = null;
    if (R) {
      const L = R.loss, W = 520, H = 120;
      const maxL = Math.min(Math.max(...L), R.diverged ? 1e13 : Math.max(...L));
      const lg = (v) => Math.log10(Math.max(v, 1));
      const pts = L.map((v, i) => `${30 + (i / Math.max(1, L.length - 1)) * (W - 40)},${H - 18 - (lg(v) / lg(maxL)) * (H - 30)}`).join(" ");
      curve = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "ai-svg plot" },
        s("line", { x1: 30, y1: H - 18, x2: W - 10, y2: H - 18, class: "axis" }), s("line", { x1: 30, y1: 8, x2: 30, y2: H - 18, class: "axis" }),
        s("polyline", { points: pts, class: `loss ${R.diverged ? "bad" : ""}` }),
        s("text", { x: W / 2, y: H - 3, class: "axlbl", "text-anchor": "middle" }, "epoch"), s("text", { x: 34, y: 14, class: "tick" }, "loss (MSE, skala log)"));
    }
    const preds = st().reg.preds.slice(-4).reverse();
    return [
      card("📈 Prakiraan beban puncak dari suhu",
        h("p", { class: "cx-muted" }, "Model: beban = w × suhu + b. Gradient descent memperbaiki w dan b sedikit demi sedikit untuk memperkecil MSE (rata-rata kuadrat galat)."),
        plot,
        h("div", { class: "cx-row" }, field("Learning rate α", aIn), field("Epoch", eIn),
          h("button", { class: "cx-btn", id: "ai-reg-run", onclick: () => {
            const a = +aIn.value, e = Math.max(1, Math.min(1000, Math.round(+eIn.value)));
            if (!(a > 0)) return say("Learning rate harus lebih dari 0.", false);
            ui.regAlpha = a; ui.regEpochs = e;
            ui.regLast = ai.regRun(a, e);
            const r = ui.regLast;
            say(r.diverged ? `Divergen! Dengan α=${a}, loss terus membesar sampai tak terhingga.` : `Selesai ${e} epoch: MSE = ${fmt(r.mse, 2)}, beban ≈ ${fmt(r.slope, 2)} × suhu ${r.intercept < 0 ? "−" : "+"} ${fmt(Math.abs(r.intercept), 1)}`, !r.diverged);
            render();
          } }, "▶ Latih")),
        curve,
        m ? h("p", { class: "ai-status" }, `Model aktif: beban ≈ ${fmt(m.slope, 2)} × suhu ${m.intercept < 0 ? "−" : "+"} ${fmt(Math.abs(m.intercept), 1)} MW · MSE ${fmt(m.mse, 2)}`) : h("p", { class: "cx-muted" }, "Belum ada model yang berhasil dilatih.")),
      card("🔮 Prakiraan",
        h("div", { class: "cx-row" }, field("Prakiraan suhu besok (°C)", tIn),
          h("button", { class: "cx-btn", id: "ai-reg-predict", onclick: () => {
            const y = ai.regPredict(+tIn.value);
            if (y == null) return say("Latih model sampai berhasil (tidak divergen) dulu.", false);
            say(`Prakiraan beban puncak pada ${tIn.value}°C: ${fmt(y, 1)} MW.`);
            render();
          } }, "Prakirakan")),
        preds.length ? h("ul", { class: "ai-list" }, preds.map((p) => h("li", {}, `${p.t}°C → ${fmt(p.mw, 1)} MW (model MSE ${fmt(p.mse, 1)})`))) : null),
      question("reg"),
    ];
  }

  // ===================== 7. Q-learning =====================
  function viewRl() {
    const R = st().rl;
    const Q = R.Q;
    const C = 64;
    const svg = s("svg", { viewBox: `0 0 ${GRID.w * C} ${GRID.h * C}`, class: "ai-svg grid", "data-anim": "1" });
    const allMax = Q.map((q) => Math.max(...q));
    const hi = Math.max(1, ...allMax.map(Math.abs));
    const has = (L, x, y) => L.some(([a, b]) => a === x && b === y);
    const path = ui.rlAnim ? ui.rlAnim.path.slice(0, ui.rlAnim.i + 1) : R.lastPath || [];
    for (let y = 0; y < GRID.h; y++) for (let x = 0; x < GRID.w; x++) {
      const i = y * GRID.w + x;
      const hz = has(GRID.hazards, x, y), wall = has(GRID.walls, x, y), goal = x === GRID.goal[0] && y === GRID.goal[1], start = x === GRID.start[0] && y === GRID.start[1];
      const v = allMax[i];
      const fill = wall ? "#475569" : hz ? "#fecaca" : goal ? "#bbf7d0" : v >= 0 ? `rgba(22,163,74,${Math.min(0.5, v / hi)})` : `rgba(220,38,38,${Math.min(0.35, -v / hi)})`;
      svg.append(s("rect", { x: x * C + 1, y: y * C + 1, width: C - 2, height: C - 2, rx: 6, fill, class: "cell" }));
      const mid = [x * C + C / 2, y * C + C / 2];
      if (hz) svg.append(s("text", { x: mid[0], y: mid[1] + 8, class: "em", "text-anchor": "middle" }, "⚡"));
      else if (goal) svg.append(s("text", { x: mid[0], y: mid[1] + 8, class: "em", "text-anchor": "middle" }, "🎛️"));
      else if (wall) svg.append(s("text", { x: mid[0], y: mid[1] + 8, class: "em", "text-anchor": "middle" }, "🧱"));
      else {
        const trained = Q[i].some((q) => q !== 0);
        if (trained) svg.append(s("text", { x: mid[0], y: mid[1] + 9, class: "arrow", "text-anchor": "middle" }, ACTION_ARROWS[Q[i].indexOf(Math.max(...Q[i]))]));
        svg.append(s("text", { x: x * C + 5, y: y * C + 14, class: "qv" }, trained ? fmt(v, 1) : ""));
        if (start) svg.append(s("text", { x: x * C + C - 6, y: y * C + C - 6, class: "qv", "text-anchor": "end" }, "start"));
      }
    }
    if (path.length) {
      svg.append(s("polyline", { points: path.map(([x, y]) => `${x * C + C / 2},${y * C + C / 2}`).join(" "), class: "rlpath" }));
      const [rx, ry] = path[path.length - 1];
      svg.append(s("text", { x: rx * C + C / 2, y: ry * C + C / 2 + 9, class: "em", "text-anchor": "middle" }, "🤖"));
    }
    const P = ui.rl;
    const inp = (k, attrs) => num(P[k], { ...attrs, id: `ai-rl-${k}`, onchange: (e) => (P[k] = +e.target.value) });
    const curve = R.curve?.length ? (() => {
      const W = 300, H = 120, c = R.curve, mn = Math.min(...c, -25), mx = Math.max(...c, 20);
      const avg = c.map((_, i) => { const w = c.slice(Math.max(0, i - 9), i + 1); return w.reduce((a, b) => a + b, 0) / w.length; });
      const pt = (v, i) => `${20 + (i / Math.max(1, c.length - 1)) * (W - 26)},${H - 14 - ((v - mn) / (mx - mn)) * (H - 24)}`;
      return s("svg", { viewBox: `0 0 ${W} ${H}`, class: "ai-svg plot" },
        s("line", { x1: 20, y1: H - 14, x2: W - 4, y2: H - 14, class: "axis" }),
        s("line", { x1: 20, y1: H - 14 - ((0 - mn) / (mx - mn)) * (H - 24), x2: W - 4, y2: H - 14 - ((0 - mn) / (mx - mn)) * (H - 24), class: "zero" }),
        s("polyline", { points: avg.map(pt).join(" "), class: "loss" }),
        s("text", { x: 24, y: 12, class: "tick" }, "total hadiah per episode (rata-rata 10)"));
    })() : null;
    const ev = R.evals[R.evals.length - 1];
    return [
      card("🤖 Robot inspeksi di gardu induk",
        h("p", { class: "cx-muted" }, `Robot mulai di pojok kiri bawah dan harus mencapai panel 🎛️ (+${GRID.rewards.goal}). Area tegangan tinggi ⚡ memberi ${GRID.rewards.hazard} dan mengakhiri episode; tiap langkah ${GRID.rewards.step}. Panah = aksi terbaik menurut tabel Q, angka = nilai Q tertinggi.`),
        h("div", { class: "ai-rl-wrap" }, svg,
          h("div", {},
            h("div", { class: "ai-rl-form" }, field("Episode", inp("episodes", { min: 1, max: 500, step: 1 })), field("α (laju belajar)", inp("alpha", { min: 0.01, max: 1, step: 0.05 })), field("γ (diskon)", inp("gamma", { min: 0, max: 1, step: 0.05 })), field("ε (eksplorasi)", inp("epsilon", { min: 0, max: 1, step: 0.05 }))),
            h("div", { class: "cx-row" },
              h("button", { class: "cx-btn", id: "ai-rl-train", onclick: () => {
                const o = { episodes: Math.max(1, Math.min(500, Math.round(P.episodes))), alpha: P.alpha, gamma: P.gamma, epsilon: P.epsilon };
                ai.rlTrain(o);
                say(`Latihan ${o.episodes} episode selesai (total ${st().rl.episodes} episode).`);
                render();
              } }, "▶ Latih"),
              h("button", { class: "cx-btn ghost", id: "ai-rl-test", onclick: () => rlTest() }, "🧭 Uji kebijakan"),
              h("button", { class: "cx-btn danger small", onclick: () => { stopAnims(); ai.rlReset(); say("Tabel Q dikosongkan. Robot lupa semua yang dipelajari."); render(); } }, "Reset Q")),
            h("p", { class: "ai-status" }, `Total episode dilatih: ${R.episodes}`),
            ev ? h("p", { class: "ai-status" }, ev.success ? `✅ Uji terakhir: robot sampai di panel dalam ${ev.steps} langkah.` : "❌ Uji terakhir: robot belum menemukan jalan aman ke panel.") : null,
            curve))),
      question("rl"),
    ];
  }
  function rlTest() {
    stopAnims();
    const r = ai.rlTest();
    say(r.success ? `Robot sampai di panel dalam ${r.steps} langkah tanpa menyentuh area bahaya.` : st().rl.episodes ? "Robot gagal: masuk area bahaya atau berputar-putar. Latih lebih banyak episode." : "Robot belum belajar apa pun. Tekan Latih dulu.", r.success);
    ui.rlAnim = { path: r.path, i: 0 };
    ui.rlAnim.timer = setInterval(() => {
      ui.rlAnim.i++;
      if (ui.rlAnim.i >= ui.rlAnim.path.length - 1) { clearInterval(ui.rlAnim.timer); }
      repaintAnim();
    }, 220);
    render();
  }

  // ===================== Kerangka =====================
  const VIEWS = { search: viewSearch, ttt: viewTtt, csp: viewCsp, expert: viewExpert, knn: viewKnn, reg: viewReg, rl: viewRl };
  function render() {
    const y = main.scrollTop;
    main.innerHTML = "";
    main.append(h("h2", { class: "ai-title" }, `${TOOLS[tool].icon} ${TOOLS[tool].label}`), ...VIEWS[tool]());
    main.scrollTop = y;
    renderSteps();
  }
  // Animasi hanya mengganti gambar & status, agar isian form tidak hilang saat diketik
  function repaintAnim() {
    const tmp = h("div", {}, ...VIEWS[tool]());
    const news = tmp.querySelectorAll("[data-anim]");
    main.querySelectorAll("[data-anim]").forEach((o, i) => news[i] && o.replaceWith(news[i]));
  }
  function renderSteps() {
    const d = getSteps?.();
    stepsEl.innerHTML = "";
    if (!d) { stepsEl.hidden = true; return; }
    stepsEl.hidden = false;
    stepsEl.append(
      h("details", { open: window.innerWidth > 900 },
        h("summary", {}, h("small", {}, d.label), h("b", {}, d.title)),
        h("ol", {}, d.steps.map((x) => h("li", { class: x.done ? "done" : "" }, h("span", { class: "tick" }, x.done ? "✓" : ""), h("div", {}, h("span", { html: x.text }), x.tool && !x.done && x.tool !== tool ? h("button", { class: "cx-where", onclick: () => { tool = x.tool; stopAnims(); renderAll(); } }, `→ buka ${TOOLS[x.tool].label}`) : null)))),
        d.complete ? h("p", { class: "cx-done" }, "🎉 Praktikum selesai! Tutup laptop untuk lanjut.") : null));
  }
  function renderAll() { renderNav(); render(); main.scrollTop = 0; }

  ai.subscribe((_, ev) => {
    if (!dialog.open) return;
    if (ev.type === "reset") { stopAnims(); ui.cspLast = ui.kbLast = ui.knnQ = ui.regLast = null; renderAll(); return; }
    renderSteps();
  });

  return {
    open(t) {
      if (t && TOOLS[t]) tool = t;
      else { const d = getSteps?.(); if (d?.tool) tool = d.tool; }
      if (!dialog.open) dialog.showModal();
      renderAll();
    },
    close() { stopAnims(); dialog.close(); },
    refresh() { if (dialog.open) renderAll(); },
  };
}
