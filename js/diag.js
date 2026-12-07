// Tiket servis harian (mini-game diagnosa) di ruang data center.
// Mahasiswa memakai alat ukur interaktif pada titik uji, membandingkan angka dengan
// kartu Skema (nilai normal), menandai titik rusak, memilih perbaikan, lalu mengukur ulang.
//
// Tiga jenis kasus, diacak setiap tiket:
//   1. fiber   : Optical Power Meter pada port fiber switch leaf (daya terima dBm)
//   2. thermal : Termometer inframerah pada sisi masuk udara (inlet) rak di lorong dingin
//   3. power   : Multimeter / tang ampere pada PDU A dan B (tegangan V dan arus A)
// Nilai normal mengikuti praktik umum data center (mis. rekomendasi suhu inlet 18–27 °C).

const $ = (s, el = document) => el.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmt = (v, d = 1) => v.toFixed(d).replace(".", ",");
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

const CLIENTS = [
  { who: "Mbak Sari", role: "NOC Engineer", face: "👩🏻‍💻" },
  { who: "Pak Darto", role: "Kepala Fasilitas", face: "👨🏽‍🔧" },
  { who: "Mas Fikri", role: "Teknisi Shift Malam", face: "🧑🏾‍🔧" },
  { who: "Bu Lestari", role: "Manajer Operasional", face: "👩🏽‍💼" },
];

// ---------- Pembuat kasus ----------
function fiberCase() {
  const rack = `CMP-0${1 + Math.floor(Math.random() * 6)}`;
  const ports = [
    { id: "Et49", to: "SPINE-1", kind: "QSFP28 100G-SR4", lo: -7, hi: -1, x: 438, y: 150 },
    { id: "Et50", to: "SPINE-2", kind: "QSFP28 100G-SR4", lo: -7, hi: -1, x: 490, y: 150, below: true },
    { id: "Et1", to: "SRV-01 NIC1", kind: "SFP28 25G-SR", lo: -9, hi: -1, x: 96, y: 150 },
    { id: "Et2", to: "SRV-01 NIC2", kind: "SFP28 25G-SR", lo: -9, hi: -1, x: 136, y: 150, below: true },
    { id: "Et3", to: "SRV-02 NIC1", kind: "SFP28 25G-SR", lo: -9, hi: -1, x: 176, y: 150 },
    { id: "Et4", to: "SRV-02 NIC2", kind: "SFP28 25G-SR", lo: -9, hi: -1, x: 216, y: 150, below: true },
  ];
  const bad = pick(ports);
  const cause = pick(["dirty", "los"]);
  const points = ports.map((p, i) => {
    const normal = rnd(p.lo + 1.5, p.hi - 0.8);
    const faulty = p === bad ? (cause === "dirty" ? rnd(-16.5, -12.5) : -40) : null;
    return {
      id: `TP${i + 1}`, label: `${p.id} → ${p.to}`, sub: p.kind, x: p.x, y: p.y, below: p.below, mode: "850",
      normalText: `${p.lo} s/d ${p.hi} dBm`, value: faulty ?? normal, fixed: normal, bad: p === bad,
      show: (v) => (v <= -35 ? "LO" : fmt(v, 1)), unit: "dBm",
    };
  });
  return {
    type: "fiber", title: `Link fiber putus-sambung di ${rack}`, item: `Switch leaf ${rack} (Arista 7050SX3)`,
    complaint: cause === "dirty" ? "Banyak CRC error, link kadang down" : "Satu link mati total sejak tadi pagi",
    say: cause === "dirty"
      ? `Monitoring mencatat banyak CRC error di switch leaf ${rack}. Tolong ukur daya cahaya di tiap port fiber, cari yang di luar batas, lalu perbaiki.`
      : `Satu port di switch leaf ${rack} mati sejak pagi. Ukur daya cahaya tiap port dengan power meter, temukan yang bermasalah, lalu perbaiki.`,
    tool: { name: "Optical Power Meter", modes: ["850", "1310", "OFF"], modeLabel: { 850: "850 nm", 1310: "1310 nm", OFF: "OFF" }, unit: "dBm" },
    tip: "Kabel multimode (warna aqua) untuk modul SR memakai cahaya 850 nm. Setel kenop alat ke 850 nm.",
    points,
    repairs: [
      { id: "clean", label: "🧽 Bersihkan konektor dengan pembersih fiber", cost: 5000, ok: cause === "dirty", why: "Debu di ujung konektor meredam cahaya beberapa dB. Membersihkan konektor adalah langkah pertama yang murah." },
      { id: "cable", label: "🔁 Ganti kabel patch fiber", cost: 150000, ok: cause === "los", why: "Tidak ada cahaya sama sekali (LO) biasanya berarti kabel patah/tertekuk tajam atau lepas." },
      { id: "xcvr", label: "🔌 Ganti modul transceiver", cost: 900000, ok: false, why: "Transceiver mahal. Periksa konektor dan kabel dulu sebelum mengganti modul." },
      { id: "reboot", label: "⏻ Restart switch", cost: 0, ok: false, why: "Restart memutus semua server di rak dan tidak memperbaiki masalah fisik cahaya." },
    ],
    lesson: cause === "dirty"
      ? "Daya terima jauh di bawah batas normal (-12 s/d -16 dBm) tetapi masih ada cahaya: tanda konektor kotor atau redaman berlebih."
      : "Pembacaan LO (tidak ada cahaya): kabel putus, tertekuk tajam, atau tidak terpasang.",
  };
}

function thermalCase() {
  const racks = ["CMP-02", "CMP-03", "CMP-04"];
  const badRack = pick(racks);
  const cause = pick(["blank", "tile"]);
  const levels = [["Atas", 70], ["Tengah", 140], ["Bawah", 210]];
  const points = [];
  racks.forEach((r, ri) => levels.forEach(([lv, y], li) => {
    const base = rnd(20, 24.5) + (li === 0 ? 1 : 0);
    let v = base;
    if (r === badRack) v = cause === "blank" ? (li < 2 ? rnd(30.5, 34) : rnd(24, 26)) : rnd(28.5, 31.5);
    points.push({
      id: `TP${points.length + 1}`, label: `${r} · ${lv}`, sub: "Suhu udara masuk (inlet)", x: 120 + ri * 180, y, mode: "C",
      normalText: "18 s/d 27 °C", value: v, fixed: base, bad: r === badRack && v > 27, rack: r,
      show: (x) => fmt(x, 1), unit: "°C",
    });
  }));
  return {
    type: "thermal", title: `Hot spot di lorong dingin (${badRack})`, item: "Lorong dingin baris B (rak CMP-02 s/d 04)",
    complaint: "Alarm BMS: suhu server naik, kipas berputar kencang",
    say: "Panel BMS berbunyi: ada server yang kepanasan di baris B. Ukur suhu udara masuk di depan rak dari atas ke bawah. Cari polanya, lalu perbaiki penyebabnya, jangan asal menurunkan suhu AC ya!",
    tool: { name: "Termometer inframerah", modes: ["C", "OFF"], modeLabel: { C: "°C", OFF: "OFF" }, unit: "°C" },
    tip: "Bandingkan rak satu dengan yang lain. Panas hanya di bagian atas = udara panas dari belakang bocor ke depan. Panas di semua ketinggian = udara dingin dari lantai tidak sampai.",
    points,
    markRack: true,
    repairs: [
      { id: "blank", label: "🧱 Pasang blanking panel di slot U yang kosong", cost: 50000, ok: cause === "blank", why: "Slot kosong tanpa penutup membuat udara panas dari lorong panas berputar balik ke depan rak." },
      { id: "tile", label: "🟦 Pasang kembali ubin lantai berlubang di depan rak", cost: 120000, ok: cause === "tile", why: "Udara dingin dari CRAC naik lewat ubin berlubang. Jika ubin tertutup/salah pasang, rak itu kekurangan udara di semua ketinggian." },
      { id: "setpoint", label: "❄️ Turunkan setpoint CRAC ke 16 °C", cost: 200000, ok: false, why: "Boros listrik dan tidak menyelesaikan jalur udara yang salah. Rak lain malah jadi terlalu dingin." },
      { id: "off", label: "⏻ Matikan server di rak itu", cost: 0, ok: false, why: "Layanan pelanggan berhenti. Itu hanya jalan darurat, bukan perbaikan." },
    ],
    lesson: cause === "blank"
      ? "Pola panas di atas dan tengah satu rak saja: resirkulasi udara panas karena slot kosong tanpa blanking panel."
      : "Satu rak panas di semua ketinggian: pasokan udara dingin dari lantai (ubin berlubang) tidak sampai.",
  };
}

function powerCase() {
  const rack = `STO-0${1 + Math.floor(Math.random() * 3)}`;
  const cause = pick(["feedB", "overload"]);
  const vA = rnd(224, 232), vB = rnd(224, 232), uA = rnd(229, 233), uB = rnd(229, 233);
  let iA = rnd(5.2, 7.5), iB = rnd(5.2, 7.5);
  let pvB = vB;
  if (cause === "feedB") { pvB = 0; iA = rnd(10.5, 12.2); iB = 0; }
  else { iA = rnd(14.2, 15.6); iB = rnd(1.4, 2.8); }
  const P = (id, label, sub, x, y, mode, normalText, value, fixed, bad, unit) => ({ id, label, sub, x, y, mode, normalText, value, fixed, bad, unit, show: (v) => fmt(v, mode === "A" ? 1 : 0) });
  const points = [
    P("TP1", "Panel UPS-A (keluaran)", "Tegangan", 140, 62, "V", "220 s/d 240 V", uA, uA, false, "V"),
    P("TP2", "Panel UPS-B (keluaran)", "Tegangan", 520, 62, "V", "220 s/d 240 V", uB, uB, false, "V"),
    P("TP3", "PDU-A (rak)", "Tegangan", 230, 140, "V", "220 s/d 240 V", vA, vA, false, "V"),
    P("TP4", "PDU-B (rak)", "Tegangan", 370, 140, "V", "220 s/d 240 V", pvB, vB, cause === "feedB", "V"),
    P("TP5", "PDU-A (rak)", "Arus total", 230, 240, "A", "0,5 s/d 12,8 A", iA, rnd(5.5, 7), cause === "overload", "A"),
    P("TP6", "PDU-B (rak)", "Arus total", 370, 240, "A", "0,5 s/d 12,8 A", iB, rnd(5.5, 7), cause === "feedB", "A"),
  ];
  return {
    type: "power", title: `Redundansi listrik ${rack} hilang`, item: `PDU A/B rak storage ${rack}`,
    complaint: cause === "feedB" ? "Server melapor: PSU 2 tidak mendapat listrik" : "Breaker PDU-A sering hampir trip",
    say: cause === "feedB"
      ? `Semua server di ${rack} melaporkan PSU kedua tanpa listrik. Ukur tegangan dan arus dari panel UPS sampai PDU rak, temukan titik putusnya.`
      : `Breaker PDU-A di ${rack} hampir trip, bahaya! Ukur tegangan dan arus PDU A dan B, lalu cari tahu kenapa bebannya berat sebelah.`,
    tool: { name: "Multimeter & tang ampere", modes: ["V", "A", "OFF"], modeLabel: { V: "V~", A: "A~", OFF: "OFF" }, unit: "" },
    tip: "Putar kenop ke V~ untuk tegangan dan A~ untuk arus. Batas aman arus PDU 16 A adalah 80% = 12,8 A.",
    points,
    repairs: [
      { id: "breaker", label: "🔛 Nyalakan kembali breaker feed B di panel listrik", cost: 25000, ok: cause === "feedB", why: "UPS-B masih bertegangan tetapi PDU-B 0 V: putusnya ada di antara keduanya, yaitu breaker cabang di panel." },
      { id: "balance", label: "⚖️ Pindahkan kabel PSU kedua server ke PDU-B", cost: 30000, ok: cause === "overload", why: "Setiap server punya 2 PSU: satu ke PDU-A, satu ke PDU-B. Jika semua dicolok ke A, beban berat sebelah dan tidak redundan." },
      { id: "pdu", label: "🔧 Ganti unit PDU baru", cost: 1500000, ok: false, why: "PDU tidak rusak. Angka pengukuran menunjukkan masalah di pasokan/pembagian beban." },
      { id: "ups", label: "🔋 Restart UPS", cost: 0, ok: false, why: "Restart UPS berisiko mematikan banyak rak dan tidak menyentuh penyebabnya." },
    ],
    lesson: cause === "feedB"
      ? "UPS-B normal tetapi PDU-B 0 V dan 0 A: jalur feed B terputus (breaker). Semua beban pindah ke PDU-A, redundansi hilang."
      : "PDU-A di atas 80% kapasitas, PDU-B hampir kosong: kabel PSU tidak dibagi rata ke dua PDU.",
  };
}

const MAKERS = { fiber: fiberCase, thermal: thermalCase, power: powerCase };

// ---------- Gambar adegan (SVG) ----------
function sceneSvg(c) {
  if (c.type === "fiber") {
    return `<rect x="40" y="110" width="520" height="80" rx="8" class="chassis"/>
      <text x="44" y="208" class="lbl">ARISTA 7050SX3 · ${c.item.split(" ")[2]}</text>
      ${Array.from({ length: 8 }, (_, i) => `<rect x="${82 + i * 40}" y="138" width="28" height="24" rx="3" class="cage"/>`).join("")}
      <rect x="420" y="134" width="36" height="32" rx="4" class="cage q"/><rect x="472" y="134" width="36" height="32" rx="4" class="cage q"/>
      ${c.points.map((p) => `<path d="M${p.x} ${p.y - 6} C ${p.x} 70, ${p.x + 20} 40, ${p.x + 30} 0" class="fiber"/>`).join("")}
      <text x="556" y="208" class="lbl dim" text-anchor="end">kiri: port 25G ke server · kanan: uplink 100G ke spine</text>
      <rect x="40" y="220" width="520" height="70" rx="6" class="srv"/><text x="56" y="260" class="lbl dim">Dell PowerEdge R750 · SRV-01 / SRV-02</text>`;
  }
  if (c.type === "thermal") {
    const racks = [0, 1, 2].map((i) => {
      const x = 70 + i * 180;
      return `<rect x="${x}" y="40" width="100" height="210" rx="4" class="rack"/>
        ${Array.from({ length: 14 }, (_, k) => `<rect x="${x + 8}" y="${48 + k * 14}" width="84" height="10" rx="2" class="${(k === 3 || k === 4) ? "gap" : "unit"}"/>`).join("")}
        <text x="${x + 50}" y="34" class="lbl c">${c.points[i * 3].rack}</text>
        <rect x="${x}" y="262" width="100" height="18" class="${"tile"}"/>`;
    }).join("");
    return `<rect x="20" y="255" width="560" height="35" class="floor"/>${racks}
      ${[0, 1, 2].map((i) => `<path d="M${120 + i * 180} 300 v-30" class="air"/>`).join("")}
      <text x="24" y="310" class="lbl dim">Lorong dingin: udara dingin naik dari ubin lantai berlubang ke depan rak</text>`;
  }
  return `<rect x="50" y="30" width="120" height="50" rx="6" class="ups a"/><text x="62" y="66" class="lbl">UPS-A</text>
    <rect x="430" y="30" width="120" height="50" rx="6" class="ups b"/><text x="442" y="66" class="lbl">UPS-B</text>
    <path d="M110 80 V100 H230 V120" class="wire a"/><path d="M490 80 V100 H370 V120" class="wire b"/>
    <rect x="200" y="110" width="200" height="190" rx="6" class="rack"/>
    <rect x="216" y="120" width="28" height="170" rx="4" class="pdu a"/><rect x="356" y="120" width="28" height="170" rx="4" class="pdu b"/>
    ${Array.from({ length: 7 }, (_, k) => `<rect x="252" y="${128 + k * 22}" width="96" height="16" rx="2" class="unit"/>`).join("")}
    <text x="230" y="314" class="lbl c">PDU-A</text><text x="370" y="314" class="lbl c">PDU-B</text>`;
}

function meterSvg(c, mode, display) {
  const modes = c.tool.modes;
  const ang = (i) => -60 + (120 / Math.max(1, modes.length - 1)) * i;
  const idx = modes.indexOf(mode);
  return `<svg viewBox="0 0 160 230" class="meter-svg" aria-hidden="true">
    <rect x="6" y="6" width="148" height="218" rx="22" class="m-body"/>
    <rect x="20" y="20" width="120" height="58" rx="8" class="m-lcd"/>
    <text x="132" y="60" class="m-val" text-anchor="end">${display}</text>
    <text x="28" y="34" class="m-unit">${mode === "OFF" ? "" : c.tool.modeLabel[mode]}</text>
    <circle cx="80" cy="150" r="40" class="m-dial"/>
    <line x1="80" y1="150" x2="${80 + Math.sin((ang(idx) * Math.PI) / 180) * 32}" y2="${150 - Math.cos((ang(idx) * Math.PI) / 180) * 32}" class="m-needle"/>
    ${modes.map((m, i) => `<text x="${80 + Math.sin((ang(i) * Math.PI) / 180) * 56}" y="${150 - Math.cos((ang(i) * Math.PI) / 180) * 54 + 4}" class="m-mode ${m === mode ? "on" : ""}" text-anchor="middle">${c.tool.modeLabel[m]}</text>`).join("")}
    <text x="80" y="212" class="m-name" text-anchor="middle">${c.tool.name.split(" ")[0]}</text>
  </svg>`;
}

// ---------- Dialog mini-game ----------
export function createDiag(game, { toast = () => {}, speak = () => {} } = {}) {
  const dlg = document.createElement("dialog");
  dlg.className = "diag-dlg";
  dlg.setAttribute("aria-label", "Tiket servis: diagnosa perangkat data center");
  document.body.appendChild(dlg);

  let c = null, S = null, timer = 0;
  const cur = () => c;
  const TARGET = 180; // detik untuk tetap 3 bintang

  function newCase(force) {
    const st = game.state();
    const n = (st.jobCount ?? st.jobs?.length ?? 0) + 1;
    const type = MAKERS[force] ? force : pick(Object.keys(MAKERS));
    c = MAKERS[type]();
    c.code = `DG-${String(100 + n).padStart(3, "0")}`;
    c.client = pick(CLIENTS);
    c.points = c.type === "thermal" ? c.points : shuffle(c.points).map((p, i) => ({ ...p, id: `TP${i + 1}` }));
    c.repairs = shuffle(c.repairs);
    S = { mode: c.tool.modes[c.tool.modes.length - 1], measured: {}, sel: null, marked: null, repaired: false, verified: false, penalties: 0, wrongMark: 0, wrongFix: 0, spent: 0, last: null, display: "----", accepted: false, msg: "" };
  }

  const step = () => (!S.accepted ? 0 : !S.marked ? (Object.keys(S.measured).length < c.points.length ? 1 : 2) : !S.repaired ? 3 : !S.verified ? 4 : 5);
  const STEP_TXT = [
    "Baca keluhan klien lalu terima tiket.",
    "Lacak kerusakan: setel kenop alat, lalu ketuk setiap titik uji (TP) untuk mengukur.",
    "Bandingkan angka di kartu Skema. Pilih baris yang di luar batas normal, lalu tekan Tandai Rusak.",
    "Pilih tindakan perbaikan yang tepat. Tindakan yang salah tetap memakan biaya.",
    "Ukur ulang titik yang diperbaiki untuk memastikan nilainya sudah normal.",
    "Selesai! Laporkan ke klien.",
  ];

  function inRange(p, v) {
    const [lo, hi] = p.normalText.replace(/,/g, ".").match(/-?\d+(\.\d+)?/g).map(Number);
    return v >= Math.min(lo, hi) && v <= Math.max(lo, hi);
  }
  const valueOf = (p) => (S.repaired && isBadTarget(p) ? p.fixed : p.value);
  function isBadTarget(p) {
    if (!c.markRack) return p.bad;
    const badRack = c.points.find((q) => q.bad)?.rack;
    return p.rack === badRack;
  }

  function measure(p) {
    if (S.verified) return; // tiket sudah selesai: jangan bayar dua kali
    if (!S.accepted) { toast("Terima tiketnya dulu."); return; }
    if (S.mode === "OFF") { S.display = "OFF"; S.msg = "Alat masih mati. Putar kenopnya dulu."; game.play("bad"); return render(); }
    if (c.type === "fiber" && S.mode !== p.mode) { S.display = "Err λ"; S.msg = `Panjang gelombang salah. ${c.tip}`; game.play("bad"); return render(); }
    if (c.type === "power" && S.mode !== p.mode) { S.display = "- - -"; S.msg = `Titik ${p.id} mengukur ${p.sub.toLowerCase()}. Putar kenop ke ${c.tool.modeLabel[p.mode]}.`; game.play("bad"); return render(); }
    const v = valueOf(p);
    S.measured[p.id] = v;
    S.last = p.id;
    S.display = p.show(v);
    const ok = inRange(p, v);
    S.msg = `${p.id}: ${p.show(v)} ${p.unit} (Skema ${p.normalText})${ok ? "" : " ⚠ di luar batas!"}`;
    if (S.repaired && p.id === S.marked && ok) S.verified = true;
    game.play("click");
    render();
    if (S.verified) finish();
  }

  function mark() {
    const p = c.points.find((q) => q.id === S.sel);
    if (!p) return;
    if (Object.keys(S.measured).length < c.points.length) { toast("Ukur dulu semua titik uji sebelum menandai yang rusak."); return; }
    if (isBadTarget(p) && !inRange(p, S.measured[p.id])) {
      S.marked = p.id;
      S.msg = `✅ Benar, ${c.markRack ? `rak ${p.rack}` : p.label} bermasalah. Sekarang pilih perbaikannya.`;
      game.play("step");
    } else {
      S.wrongMark++;
      S.penalties++;
      S.msg = `❌ ${p.id} masih dalam batas normal (${p.normalText}). Cek lagi kartu Skema. (-1 ⭐)`;
      game.play("bad");
    }
    render();
  }

  function repair(r) {
    if (r.cost) game.spend(r.cost, r.ok ? null : `Biaya "${r.label.replace(/^\S+\s/, "")}"`);
    if (r.ok) {
      S.repaired = true;
      S.msg = `🔧 ${r.why} Sekarang ukur ulang titik ${S.marked}.`;
      game.play("step");
    } else {
      S.wrongFix++;
      S.penalties++;
      S.msg = `❌ Tidak menyelesaikan masalah. ${r.why} (-1 ⭐)`;
      speak("Hmm, masalahnya belum hilang.");
    }
    render();
  }

  function starsNow() { return Math.max(1, 3 - S.penalties - (S.spent > TARGET ? 1 : 0)); }

  function finish() {
    clearInterval(timer);
    // Salin kasus yang selesai agar tidak tertimpa bila tiket baru dibuka selama jeda.
    const c0 = c, S0 = S;
    const stars = starsNow();
    const base = 100000, bonus = (stars - 1) * 40000, xp = 30 + stars * 10;
    game.recordJob({ code: c.code, type: c.type, stars, at: Date.now() });
    setTimeout(() => {
      if (dlg.open && cur() === c0) dlg.close();
      game.report({
        code: c0.code, title: c0.title, stars,
        note: `<b>Pelajaran:</b> ${c0.lesson}<br>${c0.client.who}: “${stars === 3 ? "Cepat dan tepat sasaran. Mantap!" : "Beres, terima kasih. Lain kali lebih teliti ya."}”`,
        rows: [["Upah servis", game.rp(base)], [`Bonus ${"★".repeat(stars)}${"☆".repeat(3 - stars)}`, game.rp(bonus)], ["Salah tandai / salah perbaikan", `${S0.wrongMark} / ${S0.wrongFix}`], ["Waktu", `${Math.floor(S0.spent / 60)}:${String(S0.spent % 60).padStart(2, "0")}`]],
        kredit: base + bonus, xp,
      });
    }, 900);
  }

  function render() {
    const keep = $(".dg-body", dlg)?.scrollTop || 0;
    const keepMain = $(".dg-side", dlg)?.scrollTop || 0;
    requestAnimationFrame(() => { const b = $(".dg-body", dlg), sd = $(".dg-side", dlg); if (b) b.scrollTop = keep; if (sd) sd.scrollTop = keepMain; });
    const n = Object.keys(S.measured).length;
    const k = step();
    const stars = starsNow();
    dlg.innerHTML = `
      <header class="dg-head"><b>🔧 Tiket servis #${c.code}</b><span class="dg-time">⏱ ${Math.floor(S.spent / 60)}:${String(S.spent % 60).padStart(2, "0")} · ${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span><button class="dg-x" aria-label="Tutup">✕</button></header>
      <div class="dg-body">
        <aside class="dg-side">
          <div class="dg-ticket">
            <h3>TIKET #${c.code}</h3>
            <dl><dt>Objek</dt><dd>${c.item}</dd><dt>Keluhan</dt><dd>${c.complaint}</dd><dt>Klien</dt><dd>${c.client.face} ${c.client.who} · ${c.client.role}</dd></dl>
            <div class="dg-step"><small>STEP ${Math.min(k, 4)}/4</small><p>${STEP_TXT[k]}</p></div>
            <div class="tk-dots">${[1, 2, 3, 4].map((i) => `<i class="${k > i || (k === 5) ? "on" : k === i ? "cur" : ""}"></i>`).join("")}</div>
          </div>
          <div class="dg-schema">
            <h4>📋 SKEMA ${c.type === "fiber" ? "DAYA OPTIK" : c.type === "thermal" ? "SUHU INLET" : "LISTRIK"}</h4>
            <table><thead><tr><th>Titik</th><th>Normal</th><th>Terukur</th></tr></thead><tbody>
            ${c.points.map((p) => {
              const v = S.measured[p.id];
              const has = v !== undefined;
              const bad = has && !inRange(p, v);
              return `<tr data-id="${p.id}" class="${S.sel === p.id ? "sel" : ""} ${bad ? "bad" : has ? "ok" : ""} ${S.marked && (S.marked === p.id) ? "marked" : ""}"><td><b>${p.id}</b><small>${p.label}${c.type === "power" ? ` · ${p.sub}` : ""}</small></td><td>${p.normalText}</td><td>${has ? `${p.show(v)} ${p.unit}` : "?"}</td></tr>`;
            }).join("")}
            </tbody></table>
            <small class="dg-hint">[Ketuk] baris untuk memilih, lalu tandai.</small>
            <button class="dg-mark" ${!S.sel || S.marked || !S.accepted || Object.keys(S.measured).length < c.points.length ? "disabled" : ""}>🚩 Tandai Rusak${S.sel ? ` (${S.sel})` : ""}</button>
          </div>
        </aside>
        <section class="dg-main">
          <div class="dg-scene">
            <svg viewBox="0 0 600 320" class="scene-svg dg-${c.type}" role="img" aria-label="${c.item}">
              ${sceneSvg(c)}
              ${S.last ? (() => { const p = c.points.find((q) => q.id === S.last); return `<path d="M${p.x} ${p.y} Q ${(p.x + 600) / 2} ${Math.max(p.y, 280) + 30} 600 330" class="probe"/>`; })() : ""}
              ${c.points.map((p) => {
                const v = S.measured[p.id];
                const has = v !== undefined;
                const bad = has && !inRange(p, v);
                const lx = Math.min(Math.max(p.x, 40), 560);
                const ty = p.below ? p.y + 18 : p.y - 36;
                return `<g class="tp ${has ? (bad ? "bad" : "ok") : ""} ${S.last === p.id ? "last" : ""}" data-id="${p.id}" tabindex="0" role="button" aria-label="Ukur ${p.id} ${p.label}">
                  <circle cx="${p.x}" cy="${p.y}" r="18" class="hit"/><circle cx="${p.x}" cy="${p.y}" r="9" class="dot"/>
                  <rect x="${lx - 34}" y="${ty}" width="68" height="18" rx="5" class="tag"/>
                  <text x="${lx}" y="${ty + 13}" text-anchor="middle" class="tagt">${p.id}${has ? ` ${p.show(v)}` : ""}</text></g>`;
              }).join("")}
            </svg>
            <div class="dg-meter"><button class="dg-dial" aria-label="Putar kenop alat ukur (sekarang ${c.tool.modeLabel[S.mode]})">${meterSvg(c, S.mode, S.display)}</button><small>Ketuk alat untuk memutar kenop</small></div>
          </div>
          <p class="dg-cap"><b>Titik terukur: ${n}/${c.points.length}</b> ${S.msg ? `· ${S.msg}` : ""}<br><small>[TIPS] ${c.tip}</small></p>
          ${S.marked && !S.repaired ? `<div class="dg-repairs"><h4>🛠️ Pilih perbaikan untuk ${S.marked}</h4>${c.repairs.map((r) => `<button data-r="${r.id}">${r.label}<small>${r.cost ? game.rp(r.cost) : "gratis"}</small></button>`).join("")}</div>` : ""}
          ${!S.accepted ? `<div class="dg-npc"><div class="npc-face">${c.client.face}</div><div><b>${c.client.who}</b> <small>${c.client.role}</small><p>${c.say}</p><button class="primary dg-accept">✅ Terima tiket #${c.code}</button></div></div>` : ""}
        </section>
      </div>`;
    $(".dg-x", dlg).onclick = () => dlg.close();
    $(".dg-dial", dlg).onclick = () => {
      const m = c.tool.modes;
      S.mode = m[(m.indexOf(S.mode) + 1) % m.length];
      S.display = S.mode === "OFF" ? "" : "----";
      game.play("click");
      render();
    };
    dlg.querySelectorAll(".tp").forEach((g) => {
      const p = c.points.find((q) => q.id === g.dataset.id);
      g.onclick = () => measure(p);
      g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); measure(p); } };
    });
    dlg.querySelectorAll(".dg-schema tbody tr").forEach((tr) => (tr.onclick = () => { if (S.marked) return; S.sel = tr.dataset.id; render(); }));
    $(".dg-mark", dlg).onclick = mark;
    dlg.querySelectorAll(".dg-repairs button").forEach((b) => (b.onclick = () => repair(c.repairs.find((r) => r.id === b.dataset.r))));
    const acc = $(".dg-accept", dlg);
    if (acc) acc.onclick = () => { S.accepted = true; S.mode = c.tool.modes[c.tool.modes.length - 1]; game.play("step"); render(); };
  }

  dlg.addEventListener("close", () => clearInterval(timer));

  return {
    // force: "fiber" | "thermal" | "power" untuk memilih jenis kasus (opsional)
    open(force) {
      if (!c || S.verified || (force && c.type !== force)) newCase(force);
      render();
      dlg.showModal();
      clearInterval(timer);
      timer = setInterval(() => {
        if (!S.accepted || S.verified || document.visibilityState !== "visible") return;
        S.spent++;
        const t = $(".dg-time", dlg);
        if (t) { const s = starsNow(); t.textContent = `⏱ ${Math.floor(S.spent / 60)}:${String(S.spent % 60).padStart(2, "0")} · ${"★".repeat(s)}${"☆".repeat(3 - s)}`; }
      }, 1000);
    },
    // Kasus yang sedang berjalan (untuk ringkasan di panel)
    close() { if (dlg.open) dlg.close(); },
    current() { return c && !S.verified ? { code: c.code, title: c.title } : null; },
    abandon() { c = null; },
  };
}
