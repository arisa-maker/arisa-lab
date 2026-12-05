// Mesin lab Struktur Data & Algoritma: semua struktur dan algoritma dijalankan di browser,
// dengan "jejak" (trace) langkah demi langkah untuk divisualisasikan oleh DSA Workbench.
// State per browser (localStorage), jadi dua mahasiswa tidak saling mengganggu.

// ---------- Acak deterministik ----------
function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => ((x = (x * 1103515245 + 12345) >>> 0) % 1000) / 1000;
}
export function dataset(n, seed) {
  const r = rng(seed * 7919 + n);
  return Array.from({ length: n }, () => 5 + Math.floor(r() * 95));
}

// ===================== Pencarian =====================
// Daftar NIM (3 digit terakhir) yang sudah terurut
export const SEARCH_ARR = [104, 117, 123, 138, 142, 156, 161, 175, 183, 190, 204, 219, 226, 238, 245, 257];
export function searchTrace(algo, arr, target) {
  const steps = [];
  let comps = 0;
  if (algo === "linear") {
    for (let i = 0; i < arr.length; i++) {
      comps++;
      steps.push({ i, note: `Bandingkan a[${i}] = ${arr[i]} dengan ${target}` });
      if (arr[i] === target) return { steps, comps, found: i };
    }
    return { steps, comps, found: -1 };
  }
  let lo = 0, hi = arr.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    comps++;
    const rel = arr[mid] === target ? "=" : arr[mid] < target ? "<" : ">";
    steps.push({ i: mid, lo, hi, note: `low=${lo}, high=${hi}, mid=${mid}: a[mid] = ${arr[mid]} ${rel} ${target}` });
    if (arr[mid] === target) return { steps, comps, found: mid };
    if (arr[mid] < target) lo = mid + 1; else hi = mid - 1;
  }
  steps.push({ i: -1, lo, hi, note: `low (${lo}) > high (${hi}): data tidak ada` });
  return { steps, comps, found: -1 };
}

// ===================== Pengurutan =====================
export const SORTS = {
  bubble: "Bubble Sort", selection: "Selection Sort", insertion: "Insertion Sort", merge: "Merge Sort", quick: "Quick Sort",
};
export function sortTrace(algo, input) {
  const a = input.slice();
  const frames = [];
  let comps = 0, moves = 0;
  const done = new Set();
  const snap = (hl, kind, note) => frames.push({ a: a.slice(), hl, kind, done: [...done], note });
  const cmp = (i, j) => { comps++; snap([i, j], "cmp", `Bandingkan ${a[i]} dan ${a[j]}`); return a[i] > a[j]; };
  const swap = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; moves++; snap([i, j], "swap", `Tukar → ${a[i]} dan ${a[j]}`); };
  const n = a.length;
  if (algo === "bubble") {
    for (let p = 0; p < n - 1; p++) {
      let any = false;
      for (let j = 0; j < n - 1 - p; j++) if (cmp(j, j + 1)) { swap(j, j + 1); any = true; }
      done.add(n - 1 - p);
      if (!any) break;
    }
  } else if (algo === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let m = i;
      for (let j = i + 1; j < n; j++) { comps++; snap([m, j], "cmp", `Cari minimum: ${a[m]} vs ${a[j]}`); if (a[j] < a[m]) m = j; }
      if (m !== i) swap(i, m);
      done.add(i);
    }
  } else if (algo === "insertion") {
    for (let i = 1; i < n; i++) {
      let j = i;
      while (j > 0 && cmp(j - 1, j)) { swap(j - 1, j); j--; }
    }
  } else if (algo === "merge") {
    const tmp = a.slice();
    const rec = (lo, hi) => {
      if (hi - lo < 1) return;
      const mid = (lo + hi) >> 1;
      rec(lo, mid); rec(mid + 1, hi);
      let i = lo, j = mid + 1, k = lo;
      while (i <= mid && j <= hi) { comps++; snap([i, j], "cmp", `Gabung: ${a[i]} vs ${a[j]}`); tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++]; }
      while (i <= mid) tmp[k++] = a[i++];
      while (j <= hi) tmp[k++] = a[j++];
      for (let x = lo; x <= hi; x++) { a[x] = tmp[x]; moves++; }
      snap([lo, hi], "set", `Bagian [${lo}..${hi}] sudah tergabung terurut`);
    };
    rec(0, n - 1);
  } else if (algo === "quick") {
    const rec = (lo, hi) => {
      if (lo >= hi) { if (lo === hi) done.add(lo); return; }
      const pv = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) { comps++; snap([j, hi], "cmp", `Pivot ${pv}: ${a[j]} < ${pv}?`); if (a[j] < pv) { if (i !== j) swap(i, j); i++; } }
      if (i !== hi) swap(i, hi);
      done.add(i);
      rec(lo, i - 1); rec(i + 1, hi);
    };
    rec(0, n - 1);
  }
  for (let i = 0; i < n; i++) done.add(i);
  snap([], "done", "Selesai: data sudah terurut");
  const ok = a.every((v, i) => i === 0 || a[i - 1] <= v);
  return { frames, comps, moves, ok, sorted: a };
}

// ===================== Stack: infix -> postfix & evaluasi =====================
const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
export function tokenize(expr) {
  const t = expr.replace(/\s+/g, "").match(/\d+|[A-Za-z]|[+\-*/^()]/g);
  return t && t.join("") === expr.replace(/\s+/g, "") ? t : null;
}
export function toPostfix(expr) {
  const toks = tokenize(expr);
  if (!toks) return { error: "Ekspresi hanya boleh berisi angka/huruf, + - * / ^ dan kurung." };
  const out = [], st = [], trace = [];
  const log = (tok, note) => trace.push({ tok, stack: st.slice(), out: out.slice(), note });
  for (const t of toks) {
    if (/^\d+$|^[A-Za-z]$/.test(t)) { out.push(t); log(t, "Operand langsung ke output"); }
    else if (t === "(") { st.push(t); log(t, "Kurung buka di-push"); }
    else if (t === ")") {
      while (st.length && st[st.length - 1] !== "(") out.push(st.pop());
      if (!st.length) return { error: "Kurung tidak seimbang." };
      st.pop();
      log(t, "Pop sampai kurung buka");
    } else {
      while (st.length && st[st.length - 1] !== "(" && (PREC[st[st.length - 1]] > PREC[t] || (PREC[st[st.length - 1]] === PREC[t] && t !== "^"))) out.push(st.pop());
      st.push(t);
      log(t, `Operator ${t}: pop operator yang prioritasnya ≥, lalu push`);
    }
  }
  while (st.length) { const x = st.pop(); if (x === "(") return { error: "Kurung tidak seimbang." }; out.push(x); }
  trace.push({ tok: "", stack: [], out: out.slice(), note: "Akhir: pop semua sisa operator" });
  return { postfix: out.join(" "), tokens: out, trace, parens: toks.includes("(") };
}
export function evalPostfix(tokens) {
  const st = [], trace = [];
  for (const t of tokens) {
    if (/^\d+$/.test(t)) { st.push(+t); trace.push({ tok: t, stack: st.slice(), note: "Push angka" }); continue; }
    if (/^[A-Za-z]$/.test(t)) return { error: "Evaluasi butuh angka, bukan huruf." };
    if (st.length < 2) return { error: "Ekspresi tidak valid." };
    const b = st.pop(), a = st.pop();
    const v = t === "+" ? a + b : t === "-" ? a - b : t === "*" ? a * b : t === "/" ? Math.trunc(a / b) : a ** b;
    st.push(v);
    trace.push({ tok: t, stack: st.slice(), note: `Pop ${b} dan ${a}, hitung ${a} ${t} ${b} = ${v}, push` });
  }
  if (st.length !== 1) return { error: "Ekspresi tidak valid." };
  return { value: st[0], trace };
}

// ===================== BST =====================
export function bstInsert(node, v) {
  if (!node) return { v, l: null, r: null };
  if (v < node.v) node.l = bstInsert(node.l, v);
  else if (v > node.v) node.r = bstInsert(node.r, v);
  return node;
}
export function bstPath(node, v) {
  const path = [];
  while (node) { path.push(node.v); if (v === node.v) return { path, found: true }; node = v < node.v ? node.l : node.r; }
  return { path, found: false };
}
export function bstDelete(node, v, info = {}) {
  if (!node) return null;
  if (v < node.v) node.l = bstDelete(node.l, v, info);
  else if (v > node.v) node.r = bstDelete(node.r, v, info);
  else {
    if (info.kids == null) info.kids = (node.l ? 1 : 0) + (node.r ? 1 : 0);
    if (!node.l) return node.r;
    if (!node.r) return node.l;
    let s = node.r;
    while (s.l) s = s.l;
    info.successor = s.v;
    node.v = s.v;
    node.r = bstDelete(node.r, s.v, {});
  }
  return node;
}
export function traverse(node, kind, out = []) {
  if (!node) return out;
  if (kind === "pre") out.push(node.v);
  traverse(node.l, kind, out);
  if (kind === "in") out.push(node.v);
  traverse(node.r, kind, out);
  if (kind === "post") out.push(node.v);
  return out;
}
export function bstHeight(n) { return n ? 1 + Math.max(bstHeight(n.l), bstHeight(n.r)) : 0; }
export function bstCount(n) { return n ? 1 + bstCount(n.l) + bstCount(n.r) : 0; }

// ===================== Graf: peta kampus =====================
export const GRAPH = {
  nodes: {
    G: { name: "Gerbang", x: 60, y: 200 },
    R: { name: "Rektorat", x: 190, y: 90 },
    P: { name: "Perpustakaan", x: 200, y: 300 },
    L: { name: "Lab Komputer", x: 340, y: 60 },
    K: { name: "Kantin", x: 350, y: 200 },
    M: { name: "Masjid", x: 330, y: 340 },
    A: { name: "Asrama", x: 500, y: 120 },
    O: { name: "Gedung Olahraga", x: 510, y: 300 },
  },
  // jarak dalam meter (dibagi 10 supaya angkanya kecil)
  edges: [["G", "R", 7], ["G", "P", 9], ["G", "K", 14], ["R", "L", 9], ["R", "K", 10], ["P", "K", 2], ["P", "M", 6], ["L", "A", 7], ["K", "A", 11], ["K", "O", 9], ["M", "O", 4], ["A", "O", 7]],
  start: "G",
  goal: "A",
};
export function adj(id) {
  return GRAPH.edges.filter((e) => e[0] === id || e[1] === id).map((e) => ({ to: e[0] === id ? e[1] : e[0], w: e[2] })).sort((a, b) => a.to.localeCompare(b.to));
}
export function graphTrace(algo, start = GRAPH.start, goal = GRAPH.goal) {
  const steps = [], order = [];
  if (algo === "bfs" || algo === "dfs") {
    const seen = new Set([start]);
    const box = [start];
    const parent = { [start]: null };
    while (box.length) {
      const u = algo === "bfs" ? box.shift() : box.pop();
      if (algo === "dfs" && order.includes(u)) continue;
      order.push(u);
      const nb = adj(u).map((e) => e.to);
      const add = algo === "bfs" ? nb.filter((v) => !seen.has(v)) : nb.slice().reverse().filter((v) => !order.includes(v));
      for (const v of add) { if (algo === "bfs") seen.add(v); if (!(v in parent) || algo === "dfs") parent[v] ??= u; box.push(v); }
      steps.push({ visit: u, box: box.slice(), note: `Kunjungi ${GRAPH.nodes[u].name}; ${algo === "bfs" ? "antrian" : "stack"}: [${box.join(", ")}]` });
    }
    return { steps, order };
  }
  // Dijkstra
  const dist = {}, prev = {}, done = new Set();
  for (const k of Object.keys(GRAPH.nodes)) dist[k] = Infinity;
  dist[start] = 0;
  while (done.size < Object.keys(GRAPH.nodes).length) {
    const u = Object.keys(dist).filter((k) => !done.has(k)).sort((a, b) => dist[a] - dist[b] || a.localeCompare(b))[0];
    if (dist[u] === Infinity) break;
    done.add(u);
    order.push(u);
    const upd = [];
    for (const { to, w } of adj(u)) if (!done.has(to) && dist[u] + w < dist[to]) { dist[to] = dist[u] + w; prev[to] = u; upd.push(`${to}=${dist[to]}`); }
    steps.push({ visit: u, dist: { ...dist }, note: `Ambil ${GRAPH.nodes[u].name} (jarak ${dist[u]}). Perbarui: ${upd.join(", ") || "tidak ada"}` });
  }
  const path = [];
  for (let v = goal; v; v = prev[v]) path.unshift(v);
  return { steps, order, dist, path, cost: dist[goal] };
}

// ===================== Pertanyaan kesimpulan =====================
export const QUESTIONS = {
  search: { q: "Data terurut berisi 1.000 NIM. Paling banyak berapa perbandingan yang dibutuhkan binary search?", options: ["Sekitar 10", "Sekitar 100", "500", "1.000"], answer: 0 },
  sort1: { q: "Dari percobaanmu, mengapa insertion sort cocok untuk data yang hampir terurut?", options: ["Elemen yang sudah di tempatnya hanya dibandingkan sekali, tanpa ditukar", "Insertion sort tidak pernah membandingkan", "Insertion sort selalu O(n log n)", "Karena memakai rekursi"], answer: 0 },
  sort2: { q: "Mengapa merge sort jauh lebih sedikit perbandingannya daripada bubble sort untuk n = 32?", options: ["Membagi data dua terus-menerus, sehingga kerjanya sekitar n log n, bukan n²", "Merge sort tidak membandingkan angka", "Bubble sort berhenti lebih cepat", "Karena data merge sort berbeda"], answer: 0 },
  stack: { q: "Struktur stack bekerja dengan prinsip…", options: ["LIFO: yang terakhir masuk, pertama keluar", "FIFO: yang pertama masuk, pertama keluar", "Acak", "Berdasarkan prioritas terbesar"], answer: 0 },
  queue: { q: "Mengapa circular queue lebih hemat daripada queue linear berbasis array?", options: ["Slot depan yang sudah kosong bisa dipakai lagi karena indeks rear berputar ke 0", "Circular queue tidak butuh indeks front", "Ukuran array circular queue tidak terbatas", "Circular queue bekerja LIFO"], answer: 0 },
  list: { q: "Kelebihan linked list dibanding array saat menyisipkan data di tengah adalah…", options: ["Cukup mengubah pointer, tidak perlu menggeser elemen lain", "Bisa diakses langsung lewat indeks a[i]", "Memakai memori lebih sedikit per elemen", "Datanya selalu terurut"], answer: 0 },
  bst: { q: "Traversal mana yang menghasilkan isi BST dalam urutan menaik?", options: ["Inorder (kiri, akar, kanan)", "Preorder (akar, kiri, kanan)", "Postorder (kiri, kanan, akar)", "Level order"], answer: 0 },
  hash: { q: "Apa yang terjadi bila dua kunci punya nilai hash yang sama?", options: ["Terjadi collision, diselesaikan dengan probing atau chaining", "Kunci kedua otomatis dibuang", "Tabel hash harus diurutkan ulang", "Nilai hash diubah menjadi negatif"], answer: 0 },
  graph: { q: "Kapan BFS cukup untuk mencari rute terpendek, dan kapan butuh Dijkstra?", options: ["BFS bila semua sisi sama bobotnya; Dijkstra bila sisi punya bobot (jarak) berbeda", "BFS selalu lebih baik", "Dijkstra hanya untuk graf tanpa bobot", "Keduanya tidak bisa mencari rute terpendek"], answer: 0 },
};

// Acak posisi jawaban benar (deterministik) supaya tidak selalu pilihan pertama
Object.values(QUESTIONS).forEach((Q, i) => {
  const n = Q.options.length, r = (i * 3 + 1) % n;
  Q.options = [...Q.options.slice(r), ...Q.options.slice(0, r)];
  Q.answer = (Q.answer - r + n) % n;
});

// ===================== State & API =====================
const STACK_CAP = 6, QUEUE_CAP = 5, HASH_SIZE = 11;
function fresh() {
  return {
    answers: {},
    search: { runs: [] },
    sort: { seed: 1, n: 16, runs: [] },
    stack: { items: [], ops: { push: 0, pop: 0 }, overflow: false, underflow: false, conv: [] },
    queue: { mode: "linear", buf: Array(QUEUE_CAP).fill(null), front: 0, rear: -1, count: 0, ops: { enq: 0, deq: 0 }, falseFull: false, wrapped: false },
    list: { nodes: [], ops: { head: 0, tail: 0, after: 0, del: 0, delMid: 0, search: 0 }, nextAddr: 0x1a0 },
    bst: { root: null, ops: { insert: 0, search: 0, del2: 0 }, trav: {} },
    hash: { mode: "linear", table: Array(HASH_SIZE).fill(null), chains: Array.from({ length: HASH_SIZE }, () => []), linCollisions: 0, chainCollisions: 0, searches: 0, inserts: { linear: 0, chain: 0 } },
    graph: { runs: [] },
  };
}

export function createDsa(key) {
  let s;
  try { s = { ...fresh(), ...JSON.parse(localStorage.getItem(key)) }; } catch { s = fresh(); }
  const subs = new Set();
  const save = () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} };
  const emit = (ev = {}) => { save(); for (const f of subs) f(s, ev); };
  const R = (ok, msg, extra = {}) => ({ ok, msg, ...extra });

  const api = {
    get state() { return s; },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    answer(id, i) { s.answers[id] = i; emit({ type: "answer" }); return i === QUESTIONS[id].answer; },
    answered(id) { return s.answers[id] === QUESTIONS[id]?.answer; },

    // --- pencarian ---
    search(algo, target) {
      const r = searchTrace(algo, SEARCH_ARR, target);
      s.search.runs.push({ algo, target, comps: r.comps, found: r.found });
      s.search.runs = s.search.runs.slice(-30);
      emit({ type: "search" });
      return r;
    },
    searched(algo, found) { return s.search.runs.some((r) => r.algo === algo && (found == null || (r.found >= 0) === found)); },

    // --- pengurutan ---
    sortData() { return dataset(s.sort.n, s.sort.seed); },
    setSort(n, newSeed) { if (n) s.sort.n = n; if (newSeed) s.sort.seed = (s.sort.seed % 97) + 1; emit({ type: "sortcfg" }); },
    sort(algo) {
      const r = sortTrace(algo, api.sortData());
      s.sort.runs.push({ algo, n: s.sort.n, seed: s.sort.seed, comps: r.comps, moves: r.moves, ok: r.ok });
      s.sort.runs = s.sort.runs.slice(-40);
      emit({ type: "sort" });
      return r;
    },
    sortRun(algo, n) { return [...s.sort.runs].reverse().find((r) => r.algo === algo && (n == null || r.n === n)); },
    // tiga algoritma pada data & ukuran yang sama
    sortedSame(algos, n) {
      return s.sort.runs.some((base) => (n == null || base.n === n) && algos.every((a) => s.sort.runs.some((r) => r.algo === a && r.n === base.n && r.seed === base.seed)));
    },
    mergeBeatsBubble() {
      return s.sort.runs.some((m) => m.algo === "merge" && m.n >= 32 && s.sort.runs.some((b) => b.algo === "bubble" && b.n === m.n && b.seed === m.seed && m.comps < b.comps));
    },

    // --- stack ---
    push(v) {
      const S = s.stack;
      if (S.items.length >= STACK_CAP) { S.overflow = true; emit({ type: "stack" }); return R(false, `Stack overflow: stack penuh (kapasitas ${STACK_CAP}).`); }
      S.items.push(String(v).slice(0, 6)); S.ops.push++; emit({ type: "stack" });
      return R(true, `push(${v}) → top sekarang ${v}.`);
    },
    pop() {
      const S = s.stack;
      if (!S.items.length) { S.underflow = true; emit({ type: "stack" }); return R(false, "Stack underflow: stack kosong, tidak ada yang bisa di-pop."); }
      const v = S.items.pop(); S.ops.pop++; emit({ type: "stack" });
      return R(true, `pop() → ${v} keluar dari top.`, { value: v });
    },
    convert(expr) {
      const c = toPostfix(expr);
      if (c.error) return c;
      const e = /[A-Za-z]/.test(c.postfix) ? null : evalPostfix(c.tokens);
      s.stack.conv.push({ expr, postfix: c.postfix, value: e && !e.error ? e.value : null, parens: c.parens });
      s.stack.conv = s.stack.conv.slice(-10);
      emit({ type: "stack" });
      return { ...c, evalr: e };
    },
    convertedWithParens() { return s.stack.conv.some((c) => c.parens && c.value != null); },

    // --- queue ---
    setQueueMode(mode) {
      Object.assign(s.queue, { mode, buf: Array(QUEUE_CAP).fill(null), front: 0, rear: -1, count: 0 });
      emit({ type: "queue" });
    },
    enqueue(v) {
      const Q = s.queue;
      if (Q.mode === "linear") {
        if (Q.rear === QUEUE_CAP - 1) {
          if (Q.count < QUEUE_CAP) Q.falseFull = true;
          emit({ type: "queue" });
          return R(false, Q.count < QUEUE_CAP ? `Queue dilaporkan PENUH karena rear = ${QUEUE_CAP - 1}, padahal masih ada ${QUEUE_CAP - Q.count} slot kosong di depan. Ini "penuh semu".` : "Queue penuh.");
        }
        Q.rear++;
      } else {
        if (Q.count === QUEUE_CAP) { emit({ type: "queue" }); return R(false, "Queue penuh."); }
        const nr = (Q.rear + 1) % QUEUE_CAP;
        if (Q.count > 0 && nr < Q.rear + 1 && Q.rear + 1 === QUEUE_CAP) Q.wrapped = true;
        else if (nr === 0 && Q.rear === QUEUE_CAP - 1) Q.wrapped = true;
        Q.rear = nr;
      }
      Q.buf[Q.rear] = String(v).slice(0, 6); Q.count++; Q.ops.enq++;
      emit({ type: "queue" });
      return R(true, `enqueue(${v}) di indeks rear = ${Q.rear}.`);
    },
    dequeue() {
      const Q = s.queue;
      if (!Q.count) { emit({ type: "queue" }); return R(false, "Queue kosong."); }
      const v = Q.buf[Q.front]; Q.buf[Q.front] = null; Q.count--; Q.ops.deq++;
      const at = Q.front;
      Q.front = Q.mode === "circular" ? (Q.front + 1) % QUEUE_CAP : Q.front + 1;
      if (Q.mode === "linear" && Q.count === 0 && Q.rear === QUEUE_CAP - 1) { /* tetap penuh semu sampai di-reset */ }
      emit({ type: "queue" });
      return R(true, `dequeue() → ${v} keluar dari indeks front = ${at}.`, { value: v });
    },

    // --- linked list ---
    listInsert(where, v, after) {
      const L = s.list;
      if (L.nodes.length >= 9) return R(false, "Untuk latihan, list dibatasi 9 node.");
      const node = { v: String(v).slice(0, 6), addr: (L.nextAddr += 0x24) };
      if (where === "head") { L.nodes.unshift(node); L.ops.head++; }
      else if (where === "tail") { L.nodes.push(node); L.ops.tail++; }
      else {
        const i = L.nodes.findIndex((x) => x.v === String(after));
        if (i < 0) return R(false, `Node ${after} tidak ditemukan.`);
        L.nodes.splice(i + 1, 0, node);
        L.ops.after++;
      }
      emit({ type: "list" });
      return R(true, where === "head" ? `Node ${v} menjadi head baru; next-nya menunjuk head lama.` : where === "tail" ? `Telusuri sampai node terakhir, lalu next-nya menunjuk node ${v}.` : `new->next = ${after}->next; ${after}->next = new. Tidak ada elemen yang digeser.`, { index: where === "head" ? 0 : where === "tail" ? L.nodes.length - 1 : L.nodes.findIndex((x) => x === node) });
    },
    listDelete(v) {
      const L = s.list;
      const i = L.nodes.findIndex((x) => x.v === String(v));
      if (i < 0) return R(false, `Node ${v} tidak ditemukan.`);
      const mid = i > 0 && i < L.nodes.length - 1;
      L.nodes.splice(i, 1);
      L.ops.del++; if (mid) L.ops.delMid++;
      emit({ type: "list" });
      return R(true, i === 0 ? `head = head->next; node ${v} dibebaskan (free).` : `prev->next = ${v}->next; node ${v} dibebaskan (free).`);
    },
    listSearch(v) {
      const L = s.list;
      const i = L.nodes.findIndex((x) => x.v === String(v));
      L.ops.search++;
      emit({ type: "list" });
      return R(i >= 0, i >= 0 ? `Ditemukan setelah menelusuri ${i + 1} node dari head.` : `Tidak ditemukan setelah menelusuri ${L.nodes.length} node.`, { index: i, visited: i >= 0 ? i + 1 : L.nodes.length });
    },

    // --- BST ---
    bstInsert(v) {
      v = Math.round(+v);
      if (!Number.isFinite(v)) return R(false, "Masukkan angka.");
      if (bstPath(s.bst.root, v).found) return R(false, `${v} sudah ada di pohon (BST tidak menyimpan duplikat).`);
      if (bstCount(s.bst.root) >= 15) return R(false, "Untuk latihan, pohon dibatasi 15 node.");
      const p = bstPath(s.bst.root, v).path;
      s.bst.root = bstInsert(s.bst.root, v);
      s.bst.ops.insert++;
      s.bst.maxSize = Math.max(s.bst.maxSize || 0, bstCount(s.bst.root));
      emit({ type: "bst" });
      return R(true, p.length ? `Insert ${v}: telusuri ${p.join(" → ")}, lalu pasang sebagai anak ${v < p[p.length - 1] ? "kiri" : "kanan"} dari ${p[p.length - 1]}.` : `${v} menjadi root.`, { path: p });
    },
    bstSearch(v) {
      v = Math.round(+v);
      const r = bstPath(s.bst.root, v);
      s.bst.ops.search++;
      emit({ type: "bst" });
      return R(r.found, `${r.found ? "Ditemukan" : "Tidak ditemukan"} setelah ${r.path.length} perbandingan: ${r.path.join(" → ") || "-"}.`, { path: r.path });
    },
    bstDelete(v) {
      v = Math.round(+v);
      if (!bstPath(s.bst.root, v).found) return R(false, `${v} tidak ada di pohon.`);
      const info = {};
      s.bst.root = bstDelete(s.bst.root, v, info);
      if (info.kids === 2) s.bst.ops.del2++;
      emit({ type: "bst" });
      const msg = info.kids === 0 ? `${v} daun: langsung dihapus.` : info.kids === 1 ? `${v} punya satu anak: anaknya naik menggantikan.` : `${v} punya dua anak: diganti successor inorder (${info.successor}, nilai terkecil di subpohon kanan), lalu successor dihapus.`;
      return R(true, msg, { kids: info.kids });
    },
    bstTraverse(kind) {
      const out = traverse(s.bst.root, kind);
      s.bst.trav[kind] = out.length;
      emit({ type: "bst" });
      return out;
    },
    bstSample() {
      s.bst.root = null;
      for (const v of [50, 30, 70, 20, 40, 60, 80]) s.bst.root = bstInsert(s.bst.root, v);
      s.bst.ops.insert += 7;
      s.bst.maxSize = Math.max(s.bst.maxSize || 0, 7);
      emit({ type: "bst" });
    },
    bstClear() { s.bst.root = null; s.bst.trav = {}; emit({ type: "bst" }); },
    bstSize() { return bstCount(s.bst.root); },

    // --- hash ---
    setHashMode(mode) {
      s.hash.mode = mode;
      s.hash.table = Array(HASH_SIZE).fill(null);
      s.hash.chains = Array.from({ length: HASH_SIZE }, () => []);
      emit({ type: "hash" });
    },
    hashInsert(k) {
      k = Math.round(+k);
      if (!Number.isFinite(k) || k < 0) return R(false, "Masukkan kunci berupa bilangan bulat positif.");
      const H = s.hash, h = k % HASH_SIZE;
      if (H.mode === "chain") {
        if (H.chains[h].includes(k)) return R(false, `${k} sudah ada.`);
        const col = H.chains[h].length > 0;
        H.chains[h].push(k);
        if (col) H.chainCollisions++;
        H.inserts.chain++;
        emit({ type: "hash" });
        return R(true, `h(${k}) = ${k} mod ${HASH_SIZE} = ${h}. ${col ? `Collision! ${k} ditambahkan ke rantai (linked list) di slot ${h}.` : `Slot ${h} kosong, langsung disimpan.`}`, { slot: h, collision: col });
      }
      if (H.table.includes(k)) return R(false, `${k} sudah ada.`);
      if (!H.table.includes(null)) return R(false, "Tabel penuh.");
      const probes = [];
      let i = h;
      while (H.table[i] != null) { probes.push(i); i = (i + 1) % HASH_SIZE; }
      H.table[i] = k;
      if (probes.length) H.linCollisions++;
      H.inserts.linear++;
      emit({ type: "hash" });
      return R(true, `h(${k}) = ${k} mod ${HASH_SIZE} = ${h}. ${probes.length ? `Collision di slot ${probes.join(", ")}; linear probing maju ke slot ${i}.` : `Slot ${h} kosong, langsung disimpan.`}`, { slot: i, collision: probes.length > 0, probes });
    },
    hashSearch(k) {
      k = Math.round(+k);
      const H = s.hash, h = k % HASH_SIZE;
      let found = false, probes = 0;
      if (H.mode === "chain") { probes = Math.max(1, H.chains[h].indexOf(k) + 1 || H.chains[h].length); found = H.chains[h].includes(k); }
      else {
        let i = h;
        for (let c = 0; c < HASH_SIZE; c++, i = (i + 1) % HASH_SIZE) { probes++; if (H.table[i] === k) { found = true; break; } if (H.table[i] == null) break; }
      }
      H.searches++;
      emit({ type: "hash" });
      return R(found, `Cari ${k}: mulai di slot ${h}, ${probes} kali periksa → ${found ? "ditemukan" : "tidak ada"}.`, { slot: h });
    },

    // --- graf ---
    graph(algo) {
      const r = graphTrace(algo);
      s.graph.runs.push({ algo, order: r.order, cost: r.cost ?? null, path: r.path || null });
      s.graph.runs = s.graph.runs.slice(-20);
      emit({ type: "graph" });
      return r;
    },
    graphRan(algo) { return s.graph.runs.some((r) => r.algo === algo); },
  };
  const bind = () => Object.defineProperty(s, "$", { value: api, enumerable: false, configurable: true, writable: true });
  bind();
  api.reset = () => { s = fresh(); bind(); emit({ type: "reset" }); };
  return api;
}
export const LIMITS = { STACK_CAP, QUEUE_CAP, HASH_SIZE };
