// "DSA Workbench" di laptop lab Struktur Data & Algoritma: 8 alat visual langkah demi langkah.
// Perhitungan ada di js/dsasim.js; file ini tampilan, animasi, dan contoh kode C.
import { SEARCH_ARR, SORTS, GRAPH, QUESTIONS, LIMITS, adj } from "./dsasim.js";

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

export const TOOLS = {
  search: { icon: "🔎", label: "Pencarian" },
  sort: { icon: "📊", label: "Pengurutan" },
  stack: { icon: "🥞", label: "Stack" },
  queue: { icon: "🚶", label: "Queue" },
  list: { icon: "🔗", label: "Linked List" },
  bst: { icon: "🌳", label: "Binary Search Tree" },
  hash: { icon: "#️⃣", label: "Hash Table" },
  graph: { icon: "🗺️", label: "Graf" },
};

// Contoh kode C (ditulis untuk lab ini) yang sesuai dengan operasi di layar
const CODE = {
  search: `/* Linear search: O(n) */
int linear_search(int a[], int n, int x) {
    for (int i = 0; i < n; i++)
        if (a[i] == x) return i;      /* ketemu */
    return -1;                        /* tidak ada */
}

/* Binary search: O(log n), data HARUS terurut */
int binary_search(int a[], int n, int x) {
    int low = 0, high = n - 1;
    while (low <= high) {
        int mid = (low + high) / 2;
        if (a[mid] == x) return mid;
        if (a[mid] < x) low = mid + 1;   /* cari di kanan */
        else high = mid - 1;             /* cari di kiri  */
    }
    return -1;
}`,
  sort: `void swap(int *x, int *y) { int t = *x; *x = *y; *y = t; }

void bubble_sort(int a[], int n) {            /* O(n^2) */
    for (int p = 0; p < n - 1; p++)
        for (int j = 0; j < n - 1 - p; j++)
            if (a[j] > a[j + 1]) swap(&a[j], &a[j + 1]);
}

void insertion_sort(int a[], int n) {         /* O(n^2), cepat bila hampir terurut */
    for (int i = 1; i < n; i++)
        for (int j = i; j > 0 && a[j - 1] > a[j]; j--)
            swap(&a[j - 1], &a[j]);
}

int partition(int a[], int lo, int hi) {      /* quick sort, pivot = elemen terakhir */
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) swap(&a[i++], &a[j]);
    swap(&a[i], &a[hi]);
    return i;
}
void quick_sort(int a[], int lo, int hi) {    /* rata-rata O(n log n) */
    if (lo < hi) {
        int p = partition(a, lo, hi);
        quick_sort(a, lo, p - 1);
        quick_sort(a, p + 1, hi);
    }
}`,
  stack: `#define MAX ${LIMITS.STACK_CAP}
int stack[MAX], top = -1;

void push(int x) {
    if (top == MAX - 1) { printf("Stack overflow\\n"); return; }
    stack[++top] = x;
}
int pop(void) {
    if (top == -1) { printf("Stack underflow\\n"); return -1; }
    return stack[top--];
}
int peek(void) { return stack[top]; }`,
  queue: `#define MAX ${LIMITS.QUEUE_CAP}
int q[MAX], front = 0, rear = -1, count = 0;

/* Circular queue: indeks berputar dengan modulo */
void enqueue(int x) {
    if (count == MAX) { printf("Queue penuh\\n"); return; }
    rear = (rear + 1) % MAX;
    q[rear] = x;
    count++;
}
int dequeue(void) {
    if (count == 0) { printf("Queue kosong\\n"); return -1; }
    int x = q[front];
    front = (front + 1) % MAX;
    count--;
    return x;
}
/* Queue linear: rear = rear + 1 (tanpa modulo), jadi
   setelah rear == MAX-1 queue dianggap penuh walau depan kosong. */`,
  list: `struct Node { int data; struct Node *next; };

struct Node *new_node(int x) {
    struct Node *n = malloc(sizeof(struct Node));
    n->data = x; n->next = NULL;
    return n;
}
void insert_head(struct Node **head, int x) {
    struct Node *n = new_node(x);
    n->next = *head;  *head = n;
}
void insert_after(struct Node *p, int x) {
    struct Node *n = new_node(x);
    n->next = p->next;  p->next = n;      /* tidak ada elemen yang digeser */
}
void delete_value(struct Node **head, int x) {
    struct Node *cur = *head, *prev = NULL;
    while (cur && cur->data != x) { prev = cur; cur = cur->next; }
    if (!cur) return;
    if (prev) prev->next = cur->next; else *head = cur->next;
    free(cur);
}`,
  bst: `struct Node { int key; struct Node *left, *right; };

struct Node *insert(struct Node *r, int k) {
    if (r == NULL) return new_node(k);
    if (k < r->key) r->left = insert(r->left, k);
    else if (k > r->key) r->right = insert(r->right, k);
    return r;
}
void inorder(struct Node *r) {          /* kiri, akar, kanan -> terurut */
    if (!r) return;
    inorder(r->left); printf("%d ", r->key); inorder(r->right);
}
struct Node *delete(struct Node *r, int k) {
    if (!r) return r;
    if (k < r->key) r->left = delete(r->left, k);
    else if (k > r->key) r->right = delete(r->right, k);
    else {
        if (!r->left)  { struct Node *t = r->right; free(r); return t; }
        if (!r->right) { struct Node *t = r->left;  free(r); return t; }
        struct Node *s = r->right;            /* successor inorder */
        while (s->left) s = s->left;
        r->key = s->key;
        r->right = delete(r->right, s->key);
    }
    return r;
}`,
  hash: `#define SIZE ${LIMITS.HASH_SIZE}
int table[SIZE];                 /* -1 = kosong */

int hash(int key) { return key % SIZE; }   /* metode pembagian */

/* Linear probing: bila bentrok, coba slot berikutnya */
void insert_probe(int key) {
    int i = hash(key);
    while (table[i] != -1) i = (i + 1) % SIZE;
    table[i] = key;
}

/* Chaining: setiap slot berisi linked list */
struct Node *chain[SIZE];
void insert_chain(int key) {
    struct Node *n = new_node(key);
    int i = hash(key);
    n->next = chain[i];  chain[i] = n;
}`,
  graph: `/* BFS memakai queue: kunjungi tetangga terdekat dulu */
void bfs(int s) {
    bool visited[N] = {false};
    enqueue(s); visited[s] = true;
    while (!queue_empty()) {
        int u = dequeue();
        printf("%c ", name[u]);
        for (int v = 0; v < N; v++)
            if (adj[u][v] && !visited[v]) { visited[v] = true; enqueue(v); }
    }
}
/* DFS memakai stack (atau rekursi): susuri sedalam mungkin */
void dfs(int u, bool visited[]) {
    visited[u] = true; printf("%c ", name[u]);
    for (int v = 0; v < N; v++)
        if (adj[u][v] && !visited[v]) dfs(v, visited);
}
/* Dijkstra: ambil simpul belum final dengan jarak terkecil,
   lalu perbarui jarak tetangganya: dist[v] = min(dist[v], dist[u] + w) */`,
};

export function createDsaConsole(dialog, dsa, { getSteps, onClose } = {}) {
  let tool = "search";
  const ui = {
    target: 226, anim: null, speed: 450, searchLast: null, sortLast: null,
    stackVal: "", stackMsg: null, expr: "(3+4)*2-5", conv: null, queueVal: 1, queueMsg: null,
    listVal: "", listAfter: "", listMsg: null, listHit: -1,
    bstVal: "", bstMsg: null, bstHit: [], travLast: null, hashVal: "", hashMsg: null, hashHit: -1, graphLast: null,
  };
  dialog.innerHTML = "";
  const notice = h("div", { class: "cx-notice", "aria-live": "polite" });
  const nav = h("nav", { class: "ai-nav", "aria-label": "Alat praktik" });
  const main = h("section", { class: "ai-main" });
  const stepsEl = h("aside", { class: "cx-steps" });
  dialog.append(
    h("div", { class: "cx ai dsa" },
      h("header", { class: "cx-top" },
        h("b", {}, "🧮 DSA Workbench"),
        h("span", { class: "cx-region" }, "Lab Struktur Data & Algoritma · visualisasi langkah demi langkah + kode C"),
        h("button", { class: "cx-close", onclick: () => onClose?.() }, "Tutup laptop ✕")),
      h("div", { class: "ai-body" }, nav, h("div", { class: "ai-center" }, notice, main), stepsEl),
      h("footer", { class: "cx-foot" }, "Simulasi untuk belajar. Kode C di setiap alat adalah versi sederhana dari operasi yang sedang divisualisasikan.")));

  let noticeTimer = 0;
  function say(msg, ok = true) {
    notice.textContent = msg;
    notice.className = `cx-notice show ${ok ? "ok" : "err"}`;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.className = "cx-notice"), ok ? 7000 : 9000);
  }
  const st = () => dsa.state;
  const card = (title, ...kids) => h("div", { class: "cx-card" }, h("h3", {}, title), ...kids);
  const field = (label, input) => h("label", { class: "cx-field" }, label, input);
  const btn = (label, onclick, attrs = {}) => h("button", { class: "cx-btn small", type: "button", onclick, ...attrs }, label);
  const code = (k) => h("details", { class: "dsa-code" }, h("summary", {}, "💻 Kode C"), h("pre", {}, CODE[k]));
  const msgBox = (m) => (m ? h("p", { class: `dsa-msg ${m.ok ? "ok" : "err"}`, "data-anim": "" }, m.msg) : h("p", { class: "dsa-msg", "data-anim": "" }, ""));
  function question(id) {
    const Q = QUESTIONS[id];
    const cur = st().answers[id];
    const box = h("div", { class: "cx-card ai-q", "data-q": id }, h("h3", {}, "❓ Kesimpulan"), h("p", {}, Q.q));
    Q.options.forEach((o, i) => {
      const cls = cur === i ? (i === Q.answer ? "ok" : "bad") : "";
      box.append(h("button", { class: `ai-opt ${cls}`, onclick: () => { const ok = dsa.answer(id, i); say(ok ? "Jawaban tepat." : "Belum tepat, lihat lagi hasil percobaanmu.", ok); render(); } }, o));
    });
    return box;
  }
  const input = (val, attrs = {}) => h("input", { value: val, autocomplete: "off", ...attrs });
  const enter = (el, fn) => { el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); fn(); } }); return el; };

  // ---------- Pemutar animasi ----------
  function play(kind, frames, onEnd) {
    stopAnim();
    ui.anim = { kind, frames, i: 0, onEnd, timer: 0 };
    render();
    tick();
  }
  function tick() {
    const A = ui.anim;
    if (!A) return;
    if (A.i >= A.frames.length - 1) { A.timer = null; A.end = true; render(); A.onEnd?.(); return; }
    repaintAnim();
    A.timer = setTimeout(() => { A.i++; tick(); }, ui.speed);
  }
  function stopAnim() { if (ui.anim?.timer) clearTimeout(ui.anim.timer); ui.anim = null; }
  const frameOf = (kind) => (ui.anim?.kind === kind ? ui.anim.frames[ui.anim.i] : null);
  // Tombol pemutar tidak ikut digambar ulang tiap langkah (supaya klik tidak hilang);
  // hanya label "Langkah i / n" yang diperbarui.
  function finishAnim() { const A = ui.anim; if (!A || A.end) return; clearTimeout(A.timer); A.timer = null; A.i = A.frames.length - 1; A.end = true; render(); A.onEnd?.(); }
  function player(kind) {
    const A = ui.anim?.kind === kind ? ui.anim : null;
    const pause = btn(A?.timer === null ? "▶ Lanjut" : "⏸ Jeda", () => {
      const X = ui.anim; if (!X || X.end) return;
      if (X.timer) { clearTimeout(X.timer); X.timer = null; pause.textContent = "▶ Lanjut"; } else { pause.textContent = "⏸ Jeda"; X.i++; tick(); }
    });
    return h("div", { class: "dsa-player" },
      h("label", {}, "Kecepatan ", h("select", { onchange: (e) => (ui.speed = +e.target.value) },
        [[900, "Lambat"], [450, "Sedang"], [150, "Cepat"]].map(([v, l]) => h("option", { value: v, selected: ui.speed === v }, l)))),
      h("span", { class: "dsa-frame", "data-anim": "" }, A ? `Langkah ${A.i + 1} / ${A.frames.length}` : ""),
      A && !A.end ? [pause,
        btn("⏭ Satu langkah", () => { const X = ui.anim; if (!X || X.end) return; clearTimeout(X.timer); X.timer = null; pause.textContent = "▶ Lanjut"; if (X.i < X.frames.length - 1) { X.i++; repaintAnim(); } if (X.i >= X.frames.length - 1) finishAnim(); }),
        btn("⏩ Langsung selesai", finishAnim)] : null);
  }

  // ===================== 1. Pencarian =====================
  function viewSearch() {
    const f = frameOf("search");
    const runs = st().search.runs;
    const t = input(ui.target, { type: "number", inputmode: "numeric", "data-k": "target" });
    t.addEventListener("input", () => (ui.target = +t.value));
    const run = (algo) => {
      const x = +t.value;
      if (!Number.isFinite(x) || t.value === "") return say("Isi NIM yang dicari.", false);
      ui.target = x;
      const r = dsa.search(algo, x);
      ui.searchLast = { algo, ...r };
      play("search", r.steps, () => say(`${algo === "linear" ? "Linear" : "Binary"} search: ${r.found >= 0 ? `ditemukan di indeks ${r.found}` : "tidak ditemukan"} setelah ${r.comps} perbandingan.`, r.found >= 0));
    };
    const cells = h("div", { class: "dsa-array", "data-anim": "" }, SEARCH_ARR.map((v, i) => {
      let cls = "";
      if (f) {
        if (f.lo != null && (i < f.lo || i > f.hi)) cls += " out";
        if (f.i === i) cls += SEARCH_ARR[i] === ui.target ? " hit" : " cur";
      }
      return h("div", { class: `dsa-cell${cls}` }, h("small", {}, i), h("b", {}, v));
    }));
    return [
      card("Daftar NIM terurut (16 data)",
        h("p", { class: "cx-muted" }, "Cari NIM dengan dua cara. Linear search memeriksa satu per satu dari depan. Binary search membagi dua bagian yang masih mungkin (data harus terurut)."),
        h("div", { class: "cx-actions" }, field("NIM yang dicari", enter(t, () => run("binary"))), btn("▶ Linear Search", () => run("linear"), { "data-run": "linear" }), btn("▶ Binary Search", () => run("binary"), { "data-run": "binary" })),
        cells,
        h("p", { class: "dsa-note", "data-anim": "" }, f ? f.note : "Tekan salah satu tombol untuk mulai."),
        player("search")),
      runs.length ? card("Hasil percobaan", h("table", { class: "cx-table" }, h("tr", {}, h("th", {}, "Algoritma"), h("th", {}, "Dicari"), h("th", {}, "Perbandingan"), h("th", {}, "Hasil")),
        runs.slice(-8).reverse().map((r) => h("tr", {}, h("td", {}, r.algo === "linear" ? "Linear" : "Binary"), h("td", {}, r.target), h("td", {}, r.comps), h("td", {}, r.found >= 0 ? `indeks ${r.found}` : "tidak ada"))))) : null,
      code("search"),
      question("search"),
    ];
  }

  // ===================== 2. Pengurutan =====================
  function viewSort() {
    const S = st().sort;
    const f = frameOf("sort");
    const data = f ? f.a : ui.sortLast?.sorted && ui.sortLast.n === S.n && ui.sortLast.seed === S.seed ? ui.sortLast.sorted : dsa.sortData();
    const W = 600, H = 210, n = data.length, bw = W / n;
    const done = new Set(f ? f.done : ui.sortLast && !ui.anim && ui.sortLast.n === S.n && ui.sortLast.seed === S.seed ? data.map((_, i) => i) : []);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H + 16}`, class: "ai-svg dsa-bars", "data-anim": "", role: "img", "aria-label": "Diagram batang data" });
    data.forEach((v, i) => {
      const hh = (v / 100) * H;
      let cls = done.has(i) ? "done" : "";
      if (f?.hl?.includes(i)) cls = f.kind === "swap" ? "swap" : f.kind === "set" ? "set" : "cmp";
      if (f?.kind === "set" && i >= f.hl[0] && i <= f.hl[1]) cls = "set";
      svg.append(s("rect", { x: i * bw + 1, y: H - hh + 4, width: Math.max(1, bw - 2), height: hh, rx: 2, class: cls }));
      if (n <= 16) svg.append(s("text", { x: i * bw + bw / 2, y: H + 15, class: "v" }, String(v)));
    });
    const counted = f ? ui.anim.frames.slice(0, ui.anim.i + 1).reduce((acc, x) => ({ c: acc.c + (x.kind === "cmp" ? 1 : 0), m: acc.m + (x.kind === "swap" ? 1 : 0) }), { c: 0, m: 0 }) : null;
    const run = (algo) => {
      const r = dsa.sort(algo);
      ui.sortLast = { algo, n: S.n, seed: S.seed, ...r };
      const frames = r.frames.length > 700 ? r.frames.filter((_, i) => i % Math.ceil(r.frames.length / 700) === 0 || i === r.frames.length - 1) : r.frames;
      play("sort", frames, () => say(`${SORTS[algo]}: ${r.comps} perbandingan, ${r.moves} ${algo === "merge" ? "penulisan" : "pertukaran"}.`));
    };
    const runs = S.runs;
    return [
      card("Urutkan nilai ujian",
        h("div", { class: "cx-actions" },
          field("Jumlah data (n)", h("select", { onchange: (e) => { stopAnim(); ui.sortLast = null; dsa.setSort(+e.target.value); render(); }, "data-k": "n" }, [8, 16, 32].map((x) => h("option", { value: x, selected: S.n === x }, x)))),
          btn("🎲 Data acak baru", () => { stopAnim(); ui.sortLast = null; dsa.setSort(null, true); render(); })),
        h("div", { class: "dsa-algos" }, Object.entries(SORTS).map(([k, l]) => btn(`▶ ${l}`, () => run(k), { "data-run": k }))),
        svg,
        h("p", { class: "dsa-note", "data-anim": "" }, f ? `${f.note}${counted ? ` · perbandingan: ${counted.c}, tukar: ${counted.m}` : ""}` : "Pilih algoritma. Kuning = dibandingkan, merah = ditukar, hijau = sudah di posisi akhir."),
        player("sort")),
      runs.length ? card("Perbandingan kinerja", h("table", { class: "cx-table" }, h("tr", {}, h("th", {}, "Algoritma"), h("th", {}, "n"), h("th", {}, "Data #"), h("th", {}, "Perbandingan"), h("th", {}, "Tukar / tulis")),
        runs.slice(-10).reverse().map((r) => h("tr", {}, h("td", {}, SORTS[r.algo]), h("td", {}, r.n), h("td", {}, r.seed), h("td", {}, r.comps), h("td", {}, r.moves))))) : null,
      code("sort"),
      question("sort1"),
      question("sort2"),
    ];
  }

  // ===================== 3. Stack =====================
  function viewStack() {
    const S = st().stack;
    const v = input(ui.stackVal, { placeholder: "mis. ketik A", maxlength: 6, "data-k": "push" });
    v.addEventListener("input", () => (ui.stackVal = v.value));
    const push = () => { const x = v.value.trim() || String(S.items.length + 1); ui.stackMsg = dsa.push(x); ui.stackVal = ""; render(); };
    const tower = h("div", { class: "dsa-stack" });
    for (let i = LIMITS.STACK_CAP - 1; i >= 0; i--) {
      const it = S.items[i];
      tower.append(h("div", { class: `dsa-slot ${it != null ? "full" : ""} ${i === S.items.length - 1 ? "top" : ""}` }, h("small", {}, i), it ?? "", i === S.items.length - 1 ? h("em", {}, "← top") : null));
    }
    const ex = input(ui.expr, { "data-k": "expr" });
    ex.addEventListener("input", () => (ui.expr = ex.value));
    const conv = () => { const r = dsa.convert(ex.value); ui.conv = r; if (r.error) say(r.error, false); else say(`Postfix: ${r.postfix}${r.evalr && !r.evalr.error ? ` = ${r.evalr.value}` : ""}`); render(); };
    const C = ui.conv && !ui.conv.error ? ui.conv : null;
    return [
      card("Stack (tumpukan) berbasis array",
        h("p", { class: "cx-muted" }, `Seperti tumpukan piring: yang terakhir diletakkan diambil pertama. Kapasitas ${LIMITS.STACK_CAP}. Contoh nyata: tombol Undo di editor.`),
        h("div", { class: "dsa-row" }, tower,
          h("div", {},
            h("div", { class: "cx-actions" }, field("Nilai", enter(v, push)), btn("⬆ Push", push, { "data-op": "push" }), btn("⬇ Pop", () => { ui.stackMsg = dsa.pop(); render(); }, { "data-op": "pop" })),
            msgBox(ui.stackMsg),
            h("p", { class: "cx-muted" }, `top = ${S.items.length - 1} · push: ${S.ops.push}× · pop: ${S.ops.pop}×`, S.overflow ? " · pernah overflow" : "", S.underflow ? " · pernah underflow" : "")))),
      card("Aplikasi stack: infix → postfix lalu evaluasi",
        h("p", { class: "cx-muted" }, "Kalkulator dan compiler mengubah ekspresi biasa (infix) menjadi postfix memakai stack operator, lalu menghitungnya memakai stack angka."),
        h("div", { class: "cx-actions" }, field("Ekspresi infix", enter(ex, conv)), btn("▶ Konversi & hitung", conv, { "data-op": "convert" })),
        C ? h("div", {},
          h("table", { class: "cx-table dsa-trace" }, h("tr", {}, h("th", {}, "Token"), h("th", {}, "Stack operator"), h("th", {}, "Output"), h("th", {}, "Keterangan")),
            C.trace.map((r) => h("tr", {}, h("td", {}, h("code", {}, r.tok || "—")), h("td", {}, h("code", {}, r.stack.join(" ") || "∅")), h("td", {}, h("code", {}, r.out.join(" "))), h("td", {}, r.note)))),
          h("p", {}, h("b", {}, "Postfix: "), h("code", {}, C.postfix)),
          C.evalr && !C.evalr.error ? h("table", { class: "cx-table dsa-trace" }, h("tr", {}, h("th", {}, "Token"), h("th", {}, "Stack angka"), h("th", {}, "Keterangan")),
            C.evalr.trace.map((r) => h("tr", {}, h("td", {}, h("code", {}, r.tok)), h("td", {}, h("code", {}, r.stack.join(" "))), h("td", {}, r.note)))) : h("p", { class: "cx-muted" }, "Ekspresi berisi huruf, jadi hanya dikonversi (tidak dihitung)."),
          C.evalr && !C.evalr.error ? h("p", {}, h("b", {}, "Hasil: "), C.evalr.value) : null) : null),
      code("stack"),
      question("stack"),
    ];
  }

  // ===================== 4. Queue =====================
  function viewQueue() {
    const Q = st().queue;
    const v = input(ui.queueVal, { maxlength: 6, "data-k": "enq" });
    v.addEventListener("input", () => (ui.queueVal = v.value));
    const enq = () => { const x = String(v.value).trim() || "P"; ui.queueMsg = dsa.enqueue(x); ui.queueVal = /^\d+$/.test(x) ? String(+x + 1) : ""; render(); };
    const cells = h("div", { class: "dsa-array dsa-queue" }, Q.buf.map((x, i) => {
      const marks = [Q.count && i === Q.front ? "front" : null, Q.rear === i ? "rear" : null].filter(Boolean);
      return h("div", { class: `dsa-cell ${x != null ? "full" : "empty"}` }, h("small", {}, i), h("b", {}, x ?? "·"), h("i", {}, marks.join(" / ")));
    }));
    return [
      card("Antrian loket layanan akademik",
        h("p", { class: "cx-muted" }, `Queue bekerja FIFO: yang pertama datang dilayani pertama. Array berkapasitas ${LIMITS.QUEUE_CAP}.`),
        h("div", { class: "nx-viewsw dsa-mode" },
          ["linear", "circular"].map((m) => h("button", { class: Q.mode === m ? "on" : "", "data-mode": m, onclick: () => { dsa.setQueueMode(m); ui.queueMsg = { ok: true, msg: `Mode ${m === "linear" ? "queue linear" : "circular queue"}; queue dikosongkan.` }; ui.queueVal = 1; render(); } }, m === "linear" ? "Queue linear" : "Circular queue"))),
        cells,
        h("div", { class: "cx-actions" }, field("Nomor antrian", enter(v, enq)), btn("➡ Enqueue", enq, { "data-op": "enq" }), btn("⬅ Dequeue", () => { ui.queueMsg = dsa.dequeue(); render(); }, { "data-op": "deq" })),
        msgBox(ui.queueMsg),
        h("p", { class: "cx-muted" }, `front = ${Q.front} · rear = ${Q.rear} · isi = ${Q.count}/${LIMITS.QUEUE_CAP}`, Q.falseFull ? " · sudah mengalami penuh semu" : "", Q.wrapped ? " · rear sudah berputar ke 0" : "")),
      code("queue"),
      question("queue"),
    ];
  }

  // ===================== 5. Linked list =====================
  function viewList() {
    const L = st().list;
    const v = input(ui.listVal, { maxlength: 6, placeholder: "nilai", "data-k": "val" });
    v.addEventListener("input", () => (ui.listVal = v.value));
    const a = input(ui.listAfter, { maxlength: 6, placeholder: "setelah node…", "data-k": "after" });
    a.addEventListener("input", () => (ui.listAfter = a.value));
    const need = () => { const x = v.value.trim(); if (!x) say("Isi nilai node dulu.", false); return x; };
    const act = (fn) => { const r = fn(); if (r) { ui.listMsg = r; ui.listHit = r.index ?? -1; ui.listVal = ""; render(); } };
    const chain = h("div", { class: "dsa-list" }, h("span", { class: "dsa-head" }, "head"));
    L.nodes.forEach((n, i) => {
      chain.append(h("span", { class: "dsa-arrow" }, "→"),
        h("div", { class: `dsa-node ${ui.listHit === i ? "hit" : ""}` }, h("small", {}, `0x${n.addr.toString(16).toUpperCase()}`), h("div", {}, h("b", {}, n.v), h("span", {}, i < L.nodes.length - 1 ? `0x${L.nodes[i + 1].addr.toString(16).toUpperCase()}` : "NULL"))));
    });
    chain.append(h("span", { class: "dsa-arrow" }, "→"), h("span", { class: "dsa-null" }, "NULL"));
    return [
      card("Singly linked list",
        h("p", { class: "cx-muted" }, "Setiap node berisi data dan pointer next (alamat node berikutnya). Node tidak harus bersebelahan di memori."),
        chain,
        h("div", { class: "cx-actions" }, field("Nilai", v), field("Sisip setelah", a)),
        h("div", { class: "dsa-algos" },
          btn("⏮ Insert di head", () => act(() => need() && dsa.listInsert("head", v.value.trim())), { "data-op": "head" }),
          btn("⏭ Insert di tail", () => act(() => need() && dsa.listInsert("tail", v.value.trim())), { "data-op": "tail" }),
          btn("↪ Insert setelah", () => act(() => need() && (a.value.trim() ? dsa.listInsert("after", v.value.trim(), a.value.trim()) : (say("Isi kolom 'Sisip setelah' dengan nilai node yang sudah ada.", false), null))), { "data-op": "after" }),
          btn("🗑 Delete", () => act(() => need() && dsa.listDelete(v.value.trim())), { "data-op": "del" }),
          btn("🔎 Search", () => act(() => need() && dsa.listSearch(v.value.trim())), { "data-op": "find" })),
        msgBox(ui.listMsg),
        h("p", { class: "cx-muted" }, `Jumlah node: ${L.nodes.length}`)),
      code("list"),
      question("list"),
    ];
  }

  // ===================== 6. BST =====================
  function layoutTree(root) {
    const pos = new Map();
    let x = 0;
    const walk = (n, d) => { if (!n) return; walk(n.l, d + 1); pos.set(n, { x: x++, d }); walk(n.r, d + 1); };
    walk(root, 0);
    return { pos, count: x };
  }
  function viewBst() {
    const B = st().bst;
    const f = frameOf("trav");
    const lit = new Set(f ? ui.anim.frames.slice(0, ui.anim.i + 1).map((x) => x.v) : ui.bstHit);
    const cur = f ? f.v : null;
    const { pos, count } = layoutTree(B.root);
    const W = 620, H = 260;
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "ai-svg dsa-tree", "data-anim": "", role: "img", "aria-label": "Gambar pohon BST" });
    const X = (p) => 30 + (count <= 1 ? (W - 60) / 2 : (p.x / (count - 1)) * (W - 60));
    const Y = (p) => 30 + p.d * 52;
    const edges = (n) => { if (!n) return; for (const c of [n.l, n.r]) if (c) { svg.append(s("line", { x1: X(pos.get(n)), y1: Y(pos.get(n)), x2: X(pos.get(c)), y2: Y(pos.get(c)), class: "ai-edge" })); edges(c); } };
    edges(B.root);
    for (const [n, p] of pos) svg.append(s("g", { class: `ai-node dsa-tn ${lit.has(n.v) ? "seen" : ""} ${cur === n.v ? "cur" : ""}`, transform: `translate(${X(p)},${Y(p)})` }, s("circle", { r: 17 }), s("text", { y: 5, class: "id" }, String(n.v))));
    if (!B.root) svg.append(s("text", { x: W / 2, y: H / 2, class: "ai-w" }, "Pohon masih kosong. Insert angka atau tekan 'Isi contoh'."));
    const v = input(ui.bstVal, { type: "number", inputmode: "numeric", "data-k": "key" });
    v.addEventListener("input", () => (ui.bstVal = v.value));
    const need = () => { if (v.value === "") { say("Isi angka kunci dulu.", false); return false; } return true; };
    const op = (fn) => { if (!need()) return; stopAnim(); const r = fn(+v.value); ui.bstMsg = r; ui.bstHit = r.path || []; ui.bstVal = ""; render(); };
    const trav = (kind) => {
      const out = dsa.bstTraverse(kind);
      if (!out.length) return say("Pohon masih kosong.", false);
      ui.travLast = { kind, out };
      ui.bstHit = [];
      play("trav", out.map((x) => ({ v: x })), () => say(`${{ in: "Inorder", pre: "Preorder", post: "Postorder" }[kind]}: ${out.join(", ")}`));
    };
    const tv = ui.travLast;
    return [
      card("Binary Search Tree",
        h("p", { class: "cx-muted" }, "Aturan BST: semua kunci di subpohon kiri lebih kecil dari akar, semua di kanan lebih besar."),
        h("div", { class: "cx-actions" }, field("Kunci", enter(v, () => op(dsa.bstInsert))),
          btn("➕ Insert", () => op(dsa.bstInsert), { "data-op": "ins" }), btn("🔎 Search", () => op(dsa.bstSearch), { "data-op": "find" }), btn("🗑 Delete", () => op(dsa.bstDelete), { "data-op": "del" }),
          btn("🌱 Isi contoh", () => { stopAnim(); dsa.bstSample(); ui.bstMsg = { ok: true, msg: "Contoh dimuat: 7 node, tinggi 3." }; render(); }, { "data-op": "sample", title: "Isi 50, 30, 70, 20, 40, 60, 80" }),
          btn("Kosongkan", () => { stopAnim(); dsa.bstClear(); ui.bstMsg = null; ui.travLast = null; render(); })),
        svg,
        msgBox(ui.bstMsg),
        h("div", { class: "dsa-algos" }, [["in", "Inorder"], ["pre", "Preorder"], ["post", "Postorder"]].map(([k, l]) => btn(`▶ ${l}`, () => trav(k), { "data-trav": k }))),
        h("p", { class: "dsa-note", "data-anim": "" }, tv ? `${{ in: "Inorder (kiri, akar, kanan)", pre: "Preorder (akar, kiri, kanan)", post: "Postorder (kiri, kanan, akar)" }[tv.kind]}: ${(f ? tv.out.slice(0, ui.anim.i + 1) : tv.out).join(", ")}` : "Traversal = mengunjungi semua node dengan urutan tertentu."),
        player("trav")),
      code("bst"),
      question("bst"),
    ];
  }

  // ===================== 7. Hash table =====================
  function viewHash() {
    const H = st().hash;
    const v = input(ui.hashVal, { type: "number", inputmode: "numeric", "data-k": "key" });
    v.addEventListener("input", () => (ui.hashVal = v.value));
    const op = (fn) => { if (v.value === "") return say("Isi kunci dulu.", false); const r = fn(+v.value); ui.hashMsg = r; ui.hashHit = r.slot ?? -1; ui.hashVal = ""; render(); };
    const rows = h("div", { class: "dsa-hash" }, Array.from({ length: LIMITS.HASH_SIZE }, (_, i) => h("div", { class: `dsa-hrow ${ui.hashHit === i ? "hit" : ""}` },
      h("small", {}, i),
      H.mode === "chain" ? h("div", { class: "dsa-chain" }, H.chains[i].length ? H.chains[i].map((k, j) => [j ? h("span", { class: "dsa-arrow" }, "→") : null, h("b", {}, k)]) : h("span", { class: "cx-muted" }, "NULL"))
        : h("b", {}, H.table[i] ?? "·"))));
    return [
      card("Tabel hash NIM",
        h("p", { class: "cx-muted" }, `Fungsi hash: h(k) = k mod ${LIMITS.HASH_SIZE}. Data langsung ditaruh di slot hasil hash, jadi pencarian rata-rata O(1).`),
        h("div", { class: "nx-viewsw dsa-mode" },
          ["linear", "chain"].map((m) => h("button", { class: H.mode === m ? "on" : "", "data-mode": m, onclick: () => { dsa.setHashMode(m); ui.hashMsg = { ok: true, msg: `Mode ${m === "linear" ? "linear probing" : "chaining"}; tabel dikosongkan.` }; ui.hashHit = -1; render(); } }, m === "linear" ? "Linear probing" : "Chaining"))),
        h("div", { class: "cx-actions" }, field("Kunci (mis. 3 digit NIM)", enter(v, () => op(dsa.hashInsert))), btn("➕ Insert", () => op(dsa.hashInsert), { "data-op": "ins" }), btn("🔎 Search", () => op(dsa.hashSearch), { "data-op": "find" })),
        msgBox(ui.hashMsg),
        rows,
        h("p", { class: "cx-muted" }, `Collision: linear probing ${H.linCollisions}× · chaining ${H.chainCollisions}×`)),
      code("hash"),
      question("hash"),
    ];
  }

  // ===================== 8. Graf =====================
  function viewGraph() {
    const f = frameOf("graph");
    const G = ui.graphLast;
    const visited = new Set(f ? G.steps.slice(0, ui.anim.i + 1).map((x) => x.visit) : G ? G.order : []);
    const pathEdges = new Set();
    if (G?.path && (!ui.anim || ui.anim.end)) for (let i = 1; i < G.path.length; i++) pathEdges.add([G.path[i - 1], G.path[i]].sort().join());
    const W = 580, Hh = 400;
    const svg = s("svg", { viewBox: `0 0 ${W} ${Hh}`, class: "ai-svg", "data-anim": "", role: "img", "aria-label": "Peta kampus berbentuk graf" });
    for (const [a, b, w] of GRAPH.edges) {
      const A = GRAPH.nodes[a], B = GRAPH.nodes[b];
      svg.append(s("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: `ai-edge ${pathEdges.has([a, b].sort().join()) ? "on" : ""}` }));
      svg.append(s("text", { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - 4, class: "ai-w" }, String(w)));
    }
    const ord = f ? G.steps.slice(0, ui.anim.i + 1).map((x) => x.visit) : G?.order || [];
    const dist = f?.dist || (G?.dist && !ui.anim) || (G?.dist && ui.anim?.end ? G.dist : null);
    for (const [id, n] of Object.entries(GRAPH.nodes)) {
      const cls = `ai-node ${id === GRAPH.start ? "start" : ""} ${id === GRAPH.goal ? "goal" : ""} ${visited.has(id) ? "seen" : ""} ${f?.visit === id ? "cur" : ""}`;
      const oi = ord.indexOf(id);
      svg.append(s("g", { class: cls, transform: `translate(${n.x},${n.y})` },
        s("circle", { r: 18 }), s("text", { y: 5, class: "id" }, id), s("text", { y: 34, class: "lbl" }, n.name),
        oi >= 0 ? s("text", { x: 16, y: -14, class: "ord" }, `#${oi + 1}`) : s("g"),
        dist && Number.isFinite(dist[id]) && G.algo === "dijkstra" ? s("text", { x: -18, y: -22, class: "h" }, `d=${dist[id]}`) : s("g")));
    }
    const run = (algo) => {
      const r = dsa.graph(algo);
      ui.graphLast = { algo, ...r };
      play("graph", r.steps, () => say(algo === "dijkstra" ? `Dijkstra: rute terpendek ${r.path.map((x) => GRAPH.nodes[x].name).join(" → ")} = ${r.cost * 10} m.` : `${algo.toUpperCase()}: urutan kunjungan ${r.order.join(" → ")}.`));
    };
    const runs = st().graph.runs;
    return [
      card("Peta kampus sebagai graf",
        h("p", { class: "cx-muted" }, `Simpul = gedung, sisi = jalan setapak dengan jarak (×10 meter). Mulai dari ${GRAPH.nodes[GRAPH.start].name} (${GRAPH.start}); tujuan Dijkstra: ${GRAPH.nodes[GRAPH.goal].name} (${GRAPH.goal}). Tetangga dikunjungi menurut abjad.`),
        h("div", { class: "dsa-algos" }, btn("▶ BFS (queue)", () => run("bfs"), { "data-run": "bfs" }), btn("▶ DFS (stack)", () => run("dfs"), { "data-run": "dfs" }), btn("▶ Dijkstra", () => run("dijkstra"), { "data-run": "dijkstra" })),
        svg,
        h("p", { class: "dsa-note", "data-anim": "" }, f ? f.note : G ? (G.algo === "dijkstra" ? `Rute terpendek: ${G.path.join(" → ")} = ${G.cost} (×10 m)` : `Urutan ${G.algo.toUpperCase()}: ${G.order.join(" → ")}`) : "Pilih algoritma."),
        player("graph"),
        h("details", {}, h("summary", {}, "Daftar ketetanggaan (adjacency list)"), h("pre", { class: "dsa-adj" }, Object.keys(GRAPH.nodes).map((k) => `${k}: ${adj(k).map((e) => `${e.to}(${e.w})`).join(", ")}`).join("\n")))),
      runs.length ? card("Hasil", h("table", { class: "cx-table" }, h("tr", {}, h("th", {}, "Algoritma"), h("th", {}, "Urutan kunjungan"), h("th", {}, "Rute ke Asrama")),
        runs.slice(-6).reverse().map((r) => h("tr", {}, h("td", {}, r.algo.toUpperCase()), h("td", {}, r.order.join(" ")), h("td", {}, r.path ? `${r.path.join("-")} (${r.cost})` : "—"))))) : null,
      code("graph"),
      question("graph"),
    ];
  }

  const VIEWS = { search: viewSearch, sort: viewSort, stack: viewStack, queue: viewQueue, list: viewList, bst: viewBst, hash: viewHash, graph: viewGraph };

  function renderNav() {
    nav.innerHTML = "";
    for (const [k, t] of Object.entries(TOOLS)) nav.append(h("button", { class: tool === k ? "on" : "", "data-tool": k, onclick: () => { tool = k; stopAnim(); renderAll(); } }, h("span", {}, t.icon), t.label));
  }
  function render() {
    const y = main.scrollTop;
    main.innerHTML = "";
    main.append(h("h2", { class: "ai-title" }, `${TOOLS[tool].icon} ${TOOLS[tool].label}`), ...VIEWS[tool]());
    main.scrollTop = y;
    renderSteps();
  }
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
        h("ol", {}, d.steps.map((x) => h("li", { class: x.done ? "done" : "" }, h("span", { class: "tick" }, x.done ? "✓" : ""), h("div", {}, h("span", { html: x.text }), x.tool && !x.done && x.tool !== tool ? h("button", { class: "cx-where", onclick: () => { tool = x.tool; stopAnim(); renderAll(); } }, `→ buka ${TOOLS[x.tool].label}`) : null)))),
        d.complete ? h("p", { class: "cx-done" }, "🎉 Praktikum selesai! Tutup laptop untuk lanjut.") : null));
  }
  function renderAll() { renderNav(); render(); main.scrollTop = 0; }

  dsa.subscribe((_, ev) => {
    if (!dialog.open) return;
    if (ev.type === "reset") { stopAnim(); Object.assign(ui, { searchLast: null, sortLast: null, conv: null, stackMsg: null, queueMsg: null, listMsg: null, bstMsg: null, travLast: null, hashMsg: null, graphLast: null }); renderAll(); return; }
    renderSteps();
  });

  return {
    open(t) {
      if (t && TOOLS[t]) tool = t;
      else { const d = getSteps?.(); if (d?.tool) tool = d.tool; }
      if (!dialog.open) dialog.showModal();
      renderAll();
    },
    close() { stopAnim(); dialog.close(); },
    refresh() { if (dialog.open) renderAll(); },
  };
}
