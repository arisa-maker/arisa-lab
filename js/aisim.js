// Mesin simulasi lab Kecerdasan Buatan (AI401). Semua algoritma berjalan di browser,
// status praktikum disimpan di localStorage per pengunjung (tidak saling mengganggu).
// Contoh kasus mengambil dunia kelistrikan: rute teknisi PLN, diagnosis trafo,
// gangguan inverter, prakiraan beban, dan robot inspeksi gardu induk.

// ---------- Utilitas ----------
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

// =====================================================================
// 1-2. PENCARIAN: peta jaringan jalan antar gardu (jarak dalam km)
// =====================================================================
export const MAP = {
  nodes: {
    Depot: { x: 0, y: 0, label: "Depot PLN" },
    A: { x: 4, y: 3, label: "GH Cempaka" },
    B: { x: 5, y: -2, label: "GH Melati" },
    F: { x: 9, y: 4, label: "GI Kenanga" },
    D: { x: 10, y: -3, label: "GH Anggrek" },
    E: { x: 14, y: 1, label: "GI Dahlia" },
    C: { x: 8, y: 8, label: "GH Teratai" },
    H: { x: 13, y: 7, label: "GH Mawar" },
    G: { x: 18, y: 3, label: "GI Sukamaju" },
  },
  edges: [
    ["Depot", "A", 6], ["Depot", "B", 6], ["A", "F", 6], ["A", "C", 7], ["B", "D", 6], ["B", "F", 8],
    ["F", "E", 6], ["D", "E", 7], ["F", "H", 5], ["C", "H", 6], ["H", "G", 8], ["E", "G", 5], ["D", "G", 13],
  ],
  start: "Depot",
  goal: "G",
};
export function neighbors(n) {
  const out = [];
  for (const [a, b, w] of MAP.edges) {
    if (a === n) out.push([b, w]);
    else if (b === n) out.push([a, w]);
  }
  return out.sort((p, q) => (p[0] < q[0] ? -1 : 1));
}
// Heuristik: jarak garis lurus ke tujuan (km). Admissible karena jalan tidak pernah lebih pendek.
export function hSLD(n, goal = MAP.goal) {
  const a = MAP.nodes[n], b = MAP.nodes[goal];
  return round(Math.hypot(a.x - b.x, a.y - b.y), 1);
}
export const ALGOS = {
  bfs: "Breadth-First Search (BFS)",
  dfs: "Depth-First Search (DFS)",
  ucs: "Uniform-Cost Search (UCS)",
  greedy: "Greedy Best-First",
  astar: "A* (A-star)",
};
// Mengembalikan {path, cost, expanded:[urutan simpul dibuka], frontier:[ukuran tiap langkah]}
export function search(algo, start = MAP.start, goal = MAP.goal, hScale = 1) {
  const h = (n) => hSLD(n, goal) * hScale;
  let seq = 0;
  const frontier = [{ n: start, g: 0, path: [start], seq: seq++ }];
  const explored = new Set();
  const expanded = [], fsize = [];
  const prio = (e) => (algo === "ucs" ? e.g : algo === "greedy" ? h(e.n) : algo === "astar" ? e.g + h(e.n) : 0);
  while (frontier.length) {
    fsize.push(frontier.length);
    let i;
    if (algo === "bfs") i = 0;
    else if (algo === "dfs") i = frontier.length - 1;
    else {
      i = 0;
      for (let k = 1; k < frontier.length; k++) {
        const a = prio(frontier[k]), b = prio(frontier[i]);
        if (a < b - 1e-9 || (Math.abs(a - b) < 1e-9 && frontier[k].seq < frontier[i].seq)) i = k;
      }
    }
    const cur = frontier.splice(i, 1)[0];
    if (explored.has(cur.n)) continue;
    explored.add(cur.n);
    expanded.push(cur.n);
    if (cur.n === goal) return { algo, path: cur.path, cost: cur.g, expanded, frontier: fsize, found: true };
    let nb = neighbors(cur.n);
    if (algo === "dfs") nb = nb.slice().reverse(); // agar tetangga abjad pertama dibuka lebih dulu
    for (const [m, w] of nb) {
      if (explored.has(m)) continue;
      if ((algo === "bfs" || algo === "dfs") && frontier.some((f) => f.n === m)) continue;
      frontier.push({ n: m, g: cur.g + w, path: [...cur.path, m], seq: seq++ });
    }
  }
  return { algo, path: null, cost: Infinity, expanded, frontier: fsize, found: false };
}

// =====================================================================
// 3. PENCARIAN ADVERSARIAL: tic-tac-toe (manusia X, AI O)
// =====================================================================
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export function winner(b) {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? "draw" : null;
}
// Minimax (opsional alpha-beta). Mengembalikan {move, score, nodes}
export function bestMove(board, player, alphaBeta = false) {
  let nodes = 0;
  const other = (p) => (p === "X" ? "O" : "X");
  function mm(b, turn, depth, alpha, beta) {
    nodes++;
    const w = winner(b);
    if (w === player) return 10 - depth;
    if (w === other(player)) return depth - 10;
    if (w === "draw") return 0;
    const maxing = turn === player;
    let best = maxing ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = turn;
      const v = mm(b, other(turn), depth + 1, alpha, beta);
      b[i] = null;
      if (maxing) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
      else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (alphaBeta && beta <= alpha) break;
    }
    return best;
  }
  let move = -1, score = -Infinity;
  const b = board.slice();
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = player;
    const v = mm(b, other(player), 1, -Infinity, Infinity);
    b[i] = null;
    if (v > score) { score = v; move = i; }
  }
  return { move, score, nodes };
}

// =====================================================================
// 4. CSP: jadwal pemeliharaan 7 gardu. Gardu yang berbagi penyulang
//    (bertetangga) tidak boleh padam di hari yang sama.
// =====================================================================
export const CSP = {
  vars: ["G1", "G2", "G3", "G4", "G5", "G6", "G7"],
  labels: { G1: "GH Barat", G2: "GI Utara", G3: "GH Tengah", G4: "GI Timur", G5: "GH Selatan", G6: "GH Tenggara", G7: "GH Pulau" },
  pos: { G1: [80, 150], G2: [230, 70], G3: [230, 190], G4: [380, 90], G5: [370, 250], G6: [480, 230], G7: [470, 360] },
  edges: [["G1", "G2"], ["G1", "G3"], ["G2", "G3"], ["G2", "G4"], ["G3", "G4"], ["G3", "G5"], ["G4", "G5"], ["G4", "G6"], ["G5", "G6"]],
  days: ["Senin", "Selasa", "Rabu"],
};
export const cspNeighbors = (v) => CSP.edges.filter((e) => e.includes(v)).map((e) => (e[0] === v ? e[1] : e[0]));
export function cspConflicts(assign) {
  return CSP.edges.filter(([a, b]) => assign[a] != null && assign[a] === assign[b]);
}
export function cspSolve({ nDays = 3, fc = false, mrv = false } = {}) {
  const days = CSP.days.slice(0, nDays);
  let nodes = 0;
  const trace = [];
  function rec(assign, domains) {
    const un = CSP.vars.filter((v) => assign[v] == null);
    if (!un.length) return assign;
    const v = mrv ? un.slice().sort((a, b) => domains[a].length - domains[b].length || cspNeighbors(b).length - cspNeighbors(a).length)[0] : un[0];
    for (const d of domains[v]) {
      nodes++;
      if (cspNeighbors(v).some((n) => assign[n] === d)) { trace.push(`${v}=${d} ✗ bentrok`); continue; }
      const a2 = { ...assign, [v]: d };
      let dom2 = domains;
      if (fc) {
        dom2 = { ...domains, [v]: [d] };
        let wipe = null;
        for (const n of cspNeighbors(v)) {
          if (a2[n] != null) continue;
          dom2[n] = dom2[n].filter((x) => x !== d);
          if (!dom2[n].length) wipe = n;
        }
        if (wipe) { trace.push(`${v}=${d} ✗ domain ${wipe} habis (forward checking)`); continue; }
      }
      trace.push(`${v}=${d}`);
      const r = rec(a2, dom2);
      if (r) return r;
      trace.push(`mundur dari ${v}=${d}`);
    }
    return null;
  }
  const dom = Object.fromEntries(CSP.vars.map((v) => [v, days.slice()]));
  const sol = rec({}, dom);
  return { solution: sol, nodes, trace: trace.slice(0, 200), nDays, fc, mrv };
}

// =====================================================================
// 5. SISTEM PAKAR: diagnosis trafo dari analisis gas terlarut (disederhanakan)
// =====================================================================
export const FACTS = {
  h2: "Gas H₂ (hidrogen) tinggi",
  c2h2: "Gas C₂H₂ (asetilena) tinggi",
  c2h4: "Gas C₂H₄ (etilena) tinggi",
  co: "Gas CO tinggi",
  suhu: "Suhu minyak trafo tinggi",
  bunyi: "Terdengar bunyi dengung tidak biasa",
};
export const CONCLUSIONS = {
  arcing: "Busur api (arcing) di dalam trafo",
  pd: "Peluahan sebagian (partial discharge)",
  thermal: "Gangguan termal minyak (overheating)",
  kertas: "Isolasi kertas mulai rusak",
  kritis: "Overheating yang merusak isolasi kertas",
  padam: "Rekomendasi: padamkan trafo dan inspeksi internal segera",
  pantau: "Rekomendasi: uji ulang minyak dalam 1 bulan",
};
export const DEFAULT_RULES = [
  { id: "R1", if: ["h2", "c2h2"], then: "arcing" },
  { id: "R2", if: ["h2", "!c2h2", "!c2h4"], then: "pd" },
  { id: "R3", if: ["c2h4", "suhu"], then: "thermal" },
  { id: "R4", if: ["co"], then: "kertas" },
  { id: "R5", if: ["arcing"], then: "padam" },
  { id: "R6", if: ["pd"], then: "pantau" },
  { id: "R7", if: ["kritis"], then: "padam" },
];
export const CASES = {
  A: { label: "Trafo A (GI Kenanga)", facts: ["h2", "c2h2", "bunyi"], expect: "arcing" },
  B: { label: "Trafo B (GI Dahlia)", facts: ["h2"], expect: "pd" },
  C: { label: "Trafo C (GI Sukamaju)", facts: ["c2h4", "suhu", "co"], expect: "kritis" },
};
// Forward chaining: terus terapkan aturan sampai tidak ada fakta baru.
// Premis "!x" = x tidak diketahui benar (closed-world assumption).
export function forwardChain(facts, rules) {
  const known = new Set(facts);
  const trace = [];
  let changed = true, round = 0;
  while (changed && round < 20) {
    changed = false;
    round++;
    for (const r of rules) {
      if (known.has(r.then)) continue;
      const ok = r.if.every((p) => (p.startsWith("!") ? !known.has(p.slice(1)) : known.has(p)));
      if (ok) { known.add(r.then); trace.push({ rule: r.id, adds: r.then }); changed = true; }
    }
  }
  return { known: [...known], trace, derived: trace.map((t) => t.adds) };
}

// =====================================================================
// 6. KLASIFIKASI k-NN: kondisi inverter dari THD arus (%) & suhu IGBT (°C)
// =====================================================================
export const KNN_CLASSES = { normal: "Normal", open: "Saklar terbuka (open-switch)", kap: "Kapasitor DC menua" };
export const KNN_COLORS = { normal: "#16a34a", open: "#dc2626", kap: "#d97706" };
export const KNN_DATA = (() => {
  const r = rng(42);
  const spec = { normal: [3.2, 62, 0.9, 3], open: [9.5, 68, 1.5, 3], kap: [5.4, 66, 1.0, 3] };
  const pts = [];
  for (const [c, [mt, ms, st, ss]] of Object.entries(spec)) {
    for (let i = 0; i < 30; i++) pts.push({ thd: round(mt + gauss(r) * st, 2), temp: round(ms + gauss(r) * ss + (c === "kap" ? 0 : 0), 1), c });
  }
  // Suhu IGBT juga dipengaruhi beban: sebar besar agar fitur suhu "menenggelamkan" THD tanpa normalisasi
  pts.forEach((p) => { p.temp = round(p.temp + (r() - 0.5) * 50, 1); });
  // acak lalu bagi 70% latih / 30% uji
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const cut = Math.round(pts.length * 0.7);
  return { train: pts.slice(0, cut), test: pts.slice(cut) };
})();
function stats(arr, f) {
  const m = arr.reduce((s, p) => s + f(p), 0) / arr.length;
  const sd = Math.sqrt(arr.reduce((s, p) => s + (f(p) - m) ** 2, 0) / arr.length);
  return [m, sd];
}
const TH = stats(KNN_DATA.train, (p) => p.thd), TS = stats(KNN_DATA.train, (p) => p.temp);
export function knnPredict(q, k, scale) {
  const f = scale ? (p) => [(p.thd - TH[0]) / TH[1], (p.temp - TS[0]) / TS[1]] : (p) => [p.thd, p.temp];
  const [qa, qb] = f(q);
  const near = KNN_DATA.train.map((p) => { const [a, b] = f(p); return { p, d: Math.hypot(a - qa, b - qb) }; }).sort((x, y) => x.d - y.d).slice(0, k);
  const votes = {};
  near.forEach((n, i) => { votes[n.p.c] = (votes[n.p.c] || 0) + 1 + (k - i) * 1e-6; });
  const c = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
  return { c, near };
}
export function knnEvaluate(k, scale) {
  let ok = 0;
  const conf = {};
  for (const p of KNN_DATA.test) {
    const { c } = knnPredict(p, k, scale);
    if (c === p.c) ok++;
    conf[`${p.c}>${c}`] = (conf[`${p.c}>${c}`] || 0) + 1;
  }
  return { k, scale, acc: round(ok / KNN_DATA.test.length, 3), correct: ok, total: KNN_DATA.test.length, conf };
}

// =====================================================================
// 7. REGRESI LINEAR: prakiraan beban puncak (MW) dari suhu harian (°C)
// =====================================================================
export const REG_DATA = (() => {
  const r = rng(7);
  const pts = [];
  for (let i = 0; i < 30; i++) {
    const t = round(24 + r() * 12, 1);
    pts.push({ t, mw: round(118 + 6.2 * (t - 24) + gauss(r) * 4, 1) });
  }
  return pts.sort((a, b) => a.t - b.t);
})();
const RT = stats(REG_DATA, (p) => p.t);
// Gradient descent pada x terstandar: y = w*x' + b, x' = (t - mean)/sd
export function regTrain(alpha, epochs) {
  let w = 0, b = 0;
  const n = REG_DATA.length, loss = [];
  const mse = () => REG_DATA.reduce((s, p) => s + (w * ((p.t - RT[0]) / RT[1]) + b - p.mw) ** 2, 0) / n;
  loss.push(mse());
  let diverged = false;
  for (let e = 0; e < epochs; e++) {
    let gw = 0, gb = 0;
    for (const p of REG_DATA) {
      const x = (p.t - RT[0]) / RT[1];
      const err = w * x + b - p.mw;
      gw += (2 / n) * err * x;
      gb += (2 / n) * err;
    }
    w -= alpha * gw;
    b -= alpha * gb;
    const L = mse();
    loss.push(L);
    if (!isFinite(L) || L > 1e12) { diverged = true; break; }
  }
  const last = loss[loss.length - 1];
  // ubah ke bentuk asli: MW = slope * suhu + intercept
  const slope = w / RT[1], intercept = b - (w * RT[0]) / RT[1];
  return { alpha, epochs, w, b, slope: round(slope, 3), intercept: round(intercept, 2), mse: isFinite(last) ? round(last, 2) : Infinity, diverged, loss: loss.map((x) => (isFinite(x) ? x : 1e13)) };
}
export const regPredict = (m, t) => m.slope * t + m.intercept;

// =====================================================================
// 8. Q-LEARNING: robot inspeksi di gardu induk (grid 5x5)
// =====================================================================
export const GRID = {
  w: 5, h: 5,
  start: [0, 4],
  goal: [4, 0], // panel yang harus diperiksa
  hazards: [[1, 1], [2, 1], [3, 3], [1, 3], [2, 3]], // area tegangan tinggi
  walls: [[3, 1]],
  rewards: { step: -1, hazard: -20, goal: 20 },
};
const ACTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // atas, kanan, bawah, kiri
export const ACTION_ARROWS = ["↑", "→", "↓", "←"];
const isIn = (list, x, y) => list.some(([a, b]) => a === x && b === y);
export function rlStep(x, y, a) {
  let nx = x + ACTIONS[a][0], ny = y + ACTIONS[a][1];
  if (nx < 0 || ny < 0 || nx >= GRID.w || ny >= GRID.h || isIn(GRID.walls, nx, ny)) { nx = x; ny = y; }
  if (nx === GRID.goal[0] && ny === GRID.goal[1]) return { x: nx, y: ny, r: GRID.rewards.goal, done: true };
  if (isIn(GRID.hazards, nx, ny)) return { x: nx, y: ny, r: GRID.rewards.hazard, done: true };
  return { x: nx, y: ny, r: GRID.rewards.step, done: false };
}
export function newQ() { return Array.from({ length: GRID.w * GRID.h }, () => [0, 0, 0, 0]); }
export function rlTrain(Q, { episodes = 50, alpha = 0.5, gamma = 0.9, epsilon = 0.1, seed = 1 } = {}) {
  const r = rng(seed);
  const returns = [];
  for (let ep = 0; ep < episodes; ep++) {
    let [x, y] = GRID.start;
    let G = 0;
    for (let t = 0; t < 60; t++) {
      const s = y * GRID.w + x;
      const a = r() < epsilon ? Math.floor(r() * 4) : argmax(Q[s], r);
      const st = rlStep(x, y, a);
      const s2 = st.y * GRID.w + st.x;
      const target = st.r + (st.done ? 0 : gamma * Math.max(...Q[s2]));
      Q[s][a] += alpha * (target - Q[s][a]);
      G += st.r;
      x = st.x; y = st.y;
      if (st.done) break;
    }
    returns.push(G);
  }
  return returns;
}
function argmax(arr, r) {
  const m = Math.max(...arr);
  const idx = arr.map((v, i) => (v === m ? i : -1)).filter((i) => i >= 0);
  return idx.length === 1 ? idx[0] : idx[Math.floor((r ? r() : 0) * idx.length)];
}
// Jalankan kebijakan greedy (tanpa eksplorasi): berhasil bila sampai panel tanpa masuk area bahaya
export function rlGreedy(Q) {
  let [x, y] = GRID.start;
  const path = [[x, y]];
  for (let t = 0; t < 30; t++) {
    const s = y * GRID.w + x;
    const a = Q[s].indexOf(Math.max(...Q[s]));
    const st = rlStep(x, y, a);
    x = st.x; y = st.y;
    path.push([x, y]);
    if (st.done) return { path, success: st.r === GRID.rewards.goal, steps: t + 1 };
  }
  return { path, success: false, steps: 30 };
}

// =====================================================================
// Pertanyaan kesimpulan di dalam alat (dicek otomatis)
// =====================================================================
export const QUESTIONS = {
  search1: { q: "Algoritma mana yang menemukan rute dengan total jarak terpendek?", options: ["BFS", "DFS", "UCS"], answer: 2 },
  search2: { q: "Mengapa A* tetap menemukan rute terpendek walau membuka lebih sedikit simpul daripada UCS?", options: ["Karena A* memilih simpul secara acak", "Karena heuristik jarak garis lurus tidak pernah melebihi jarak sebenarnya (admissible)", "Karena A* hanya melihat jarak yang sudah ditempuh", "Karena peta ini tidak punya jalan buntu"], answer: 1 },
  ttt: { q: "Jika kedua pemain bermain sempurna, apa hasil tic-tac-toe?", options: ["X selalu menang", "O selalu menang", "Seri"], answer: 2 },
  csp: { q: "Apa yang terjadi jika jadwal hanya punya 2 hari?", options: ["Tetap ada solusi", "Tidak ada solusi karena G2, G3, G4 saling bertetangga (butuh 3 hari)", "Solver berjalan tanpa henti"], answer: 1 },
  expert: { q: "Pada forward chaining, kapan proses berhenti?", options: ["Setelah aturan pertama terpakai", "Saat tidak ada lagi aturan yang menghasilkan fakta baru", "Setelah tepat 3 putaran"], answer: 1 },
  knn: { q: "Mengapa akurasi naik setelah fitur dinormalisasi?", options: ["Karena data latih bertambah", "Karena suhu (puluhan °C) tidak lagi mendominasi jarak dibanding THD (beberapa %)", "Karena k otomatis menjadi 1"], answer: 1 },
  reg: { q: "Apa akibat learning rate yang terlalu besar?", options: ["Model belajar lebih teliti", "Loss melonjak dan model divergen", "Tidak berpengaruh"], answer: 1 },
  rl: { q: "Apa arti gamma (γ) = 0.9 pada Q-learning?", options: ["Peluang memilih aksi acak", "Seberapa besar hadiah masa depan dihargai dibanding hadiah sekarang", "Kecepatan robot berjalan"], answer: 1 },
};

// =====================================================================
// Status praktikum per pengunjung
// =====================================================================
const fresh = () => ({
  runs: [], // pencarian
  answers: {},
  ttt: { board: Array(9).fill(null), ab: false, games: [], evals: [], last: null },
  csp: { assign: {}, runs: [], manualOk: false },
  kb: { rules: DEFAULT_RULES.map((r) => ({ ...r, if: r.if.slice() })), runs: [] },
  knn: { k: 1, scale: false, runs: [], preds: [] },
  reg: { runs: [], preds: [] },
  rl: { Q: newQ(), episodes: 0, runs: [], evals: [] },
});

export function createAi(key) {
  let s;
  try { s = { ...fresh(), ...JSON.parse(localStorage.getItem(key)) }; } catch { s = fresh(); }
  if (!s.rl?.Q) s.rl = fresh().rl;
  const subs = new Set();
  const save = () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} };
  function emit(ev = {}) {
    save();
    bind();
    for (const f of subs) f(s, ev);
  }
  const api = {
    get state() { return s; },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    changed(ev) { emit(ev); },
    // --- pencarian ---
    runSearch(algo, goal = MAP.goal) {
      const r = search(algo, MAP.start, goal);
      s.runs.push({ algo, goal, cost: r.cost, expanded: r.expanded.length, path: r.path });
      s.runs = s.runs.slice(-30);
      emit({ type: "search" });
      return r;
    },
    ran(algo, goal = MAP.goal) { return s.runs.some((r) => r.algo === algo && r.goal === goal); },
    runOf(algo, goal = MAP.goal) { return [...s.runs].reverse().find((r) => r.algo === algo && r.goal === goal); },
    answer(id, idx) { s.answers[id] = idx; emit({ type: "answer" }); return idx === QUESTIONS[id].answer; },
    answered(id) { return s.answers[id] === QUESTIONS[id]?.answer; },
    // --- tic-tac-toe ---
    tttPlay(i) {
      const T = s.ttt;
      if (T.board[i] || winner(T.board)) return null;
      T.board[i] = "X";
      let ai = null;
      if (!winner(T.board)) {
        ai = bestMove(T.board, "O", T.ab);
        T.board[ai.move] = "O";
        T.evals.push({ ab: T.ab, nodes: ai.nodes, empty: T.board.filter((x) => !x).length + 1 });
        T.evals = T.evals.slice(-40);
        T.last = ai;
      }
      const w = winner(T.board);
      if (w) T.games.push({ result: w, ab: T.ab });
      emit({ type: "ttt" });
      return ai;
    },
    tttReset() { s.ttt.board = Array(9).fill(null); s.ttt.last = null; emit({ type: "ttt" }); },
    tttAb(on) { s.ttt.ab = !!on; emit({ type: "ttt" }); },
    // Bandingkan jumlah simpul minimax vs alpha-beta pada posisi yang sama
    tttCompare() {
      const b = s.ttt.board.some(Boolean) ? s.ttt.board : ["X", null, null, null, null, null, null, null, null];
      if (winner(b)) return null;
      const a = bestMove(b, "O", false), c = bestMove(b, "O", true);
      s.ttt.compare = { plain: a.nodes, ab: c.nodes, sameMove: a.move === c.move || a.score === c.score };
      emit({ type: "ttt" });
      return s.ttt.compare;
    },
    // --- CSP ---
    cspSet(v, d) {
      if (d == null) delete s.csp.assign[v]; else s.csp.assign[v] = d;
      const full = CSP.vars.every((x) => s.csp.assign[x] != null);
      if (full && !cspConflicts(s.csp.assign).length) s.csp.manualOk = true;
      emit({ type: "csp" });
    },
    cspClear() { s.csp.assign = {}; emit({ type: "csp" }); },
    cspRun(opts) {
      const r = cspSolve(opts);
      s.csp.runs.push({ nDays: r.nDays, fc: r.fc, mrv: r.mrv, nodes: r.nodes, solved: !!r.solution });
      s.csp.runs = s.csp.runs.slice(-30);
      emit({ type: "csp" });
      return r;
    },
    // --- sistem pakar ---
    kbAdd(rule) {
      const n = s.kb.rules.filter((r) => /^R\d+$/.test(r.id)).length + 1;
      s.kb.rules.push({ id: `R${n}`, if: rule.if, then: rule.then, user: true });
      emit({ type: "kb" });
      return s.kb.rules[s.kb.rules.length - 1];
    },
    kbRemove(id) { s.kb.rules = s.kb.rules.filter((r) => r.id !== id || !r.user); emit({ type: "kb" }); },
    kbRun(caseId, facts) {
      const r = forwardChain(facts, s.kb.rules);
      s.kb.runs.push({ case: caseId, facts, derived: r.derived });
      s.kb.runs = s.kb.runs.slice(-30);
      emit({ type: "kb" });
      return r;
    },
    kbSolved(caseId) {
      const C = CASES[caseId];
      return s.kb.runs.some((r) => r.case === caseId && r.derived.includes(C.expect)) && forwardChain(C.facts, s.kb.rules).derived.includes(C.expect);
    },
    // --- k-NN ---
    knnRun(k, scale) {
      s.knn.k = k; s.knn.scale = scale;
      const r = knnEvaluate(k, scale);
      s.knn.runs.push({ k, scale, acc: r.acc });
      s.knn.runs = s.knn.runs.slice(-30);
      emit({ type: "knn" });
      return r;
    },
    knnClassify(q) {
      const r = knnPredict(q, s.knn.k, s.knn.scale);
      s.knn.preds.push({ ...q, c: r.c, k: s.knn.k, scale: s.knn.scale });
      s.knn.preds = s.knn.preds.slice(-20);
      emit({ type: "knn" });
      return r;
    },
    // --- regresi ---
    regRun(alpha, epochs) {
      const r = regTrain(alpha, epochs);
      s.reg.runs.push({ alpha, epochs, mse: r.mse, diverged: r.diverged, slope: r.slope, intercept: r.intercept });
      s.reg.runs = s.reg.runs.slice(-30);
      s.reg.model = r.diverged ? null : { slope: r.slope, intercept: r.intercept, mse: r.mse };
      emit({ type: "reg" });
      return r;
    },
    regPredict(t) {
      const m = s.reg.model;
      if (!m) return null;
      const y = round(regPredict(m, t), 1);
      s.reg.preds.push({ t, mw: y, mse: m.mse });
      emit({ type: "reg" });
      return y;
    },
    // --- Q-learning ---
    rlTrain(opts) {
      const ret = rlTrain(s.rl.Q, { ...opts, seed: s.rl.episodes + 1 });
      s.rl.episodes += ret.length;
      const avg = ret.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, ret.length);
      s.rl.runs.push({ ...opts, total: s.rl.episodes, avg: round(avg, 1) });
      s.rl.runs = s.rl.runs.slice(-30);
      s.rl.curve = [...(s.rl.curve || []), ...ret].slice(-400);
      emit({ type: "rl" });
      return ret;
    },
    rlTest() {
      const r = rlGreedy(s.rl.Q);
      s.rl.evals.push({ success: r.success, steps: r.steps, episodes: s.rl.episodes });
      s.rl.evals = s.rl.evals.slice(-20);
      s.rl.lastPath = r.path;
      emit({ type: "rl" });
      return r;
    },
    rlReset() { s.rl = fresh().rl; emit({ type: "rl" }); },
    reset() { s = fresh(); emit({ type: "reset" }); },
  };
  function bind() { Object.defineProperty(s, "$", { value: api, enumerable: false, configurable: true, writable: true }); }
  bind();
  return api;
}
