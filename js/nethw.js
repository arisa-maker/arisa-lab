// Katalog perangkat & kabel nyata untuk lab Jaringan Komputer, beserta gambar fisiknya (SVG).
// Model dipilih dari perangkat yang umum ada di lab kampus dan dijual di pasaran Indonesia.
// Setiap gambar mengembalikan {w, h, svg, ports}: ports[nama] = {x, y, w, h} (koordinat di gambar),
// dipakai untuk tampilan "Fisik" di simulator dan tekstur model 3D.

export const MODELS = {
  router: {
    brand: "Cisco",
    model: "Cisco 1941 Integrated Services Router",
    sku: "CISCO1941/K9 + modul HWIC-2T",
    specs: [
      "2 port GigabitEthernet 10/100/1000 onboard (Gi0/0, Gi0/1), konektor RJ45",
      "Modul HWIC-2T di slot EHWIC 0: 2 port serial WAN (Se0/0/0, Se0/0/1), konektor Smart Serial 26-pin",
      "Port Console RJ45 (biru muda) + console mini-USB, port AUX",
      "2 slot EHWIC, 1 slot ISM, 2 port USB 2.0, CompactFlash 256 MB",
      "DRAM 512 MB (maks. 2 GB), sistem operasi Cisco IOS 15",
      "Tinggi 2RU (89 mm), dipasang di rak 19 inci",
    ],
    note: "Port ada di panel belakang. Di lab ini router dipasang dengan panel belakang menghadap depan rak agar mudah dikabel.",
  },
  switch: {
    brand: "Cisco",
    model: "Cisco Catalyst 2960-24TT-L",
    sku: "WS-C2960-24TT-L",
    specs: [
      "24 port FastEthernet 10/100 RJ45 (Fa0/1 – Fa0/24)",
      "2 port uplink GigabitEthernet 10/100/1000 RJ45 (Gi0/1, Gi0/2)",
      "Port Console RJ45 di panel depan",
      "Switch Layer 2 terkelola (managed), mendukung VLAN 802.1Q, trunk, STP",
      "Software LAN Base, kapasitas forwarding 16 Gbps",
      "Tinggi 1RU (44 mm), rak 19 inci",
    ],
    note: "Berbeda dengan hub yang mengirim ulang sinyal ke semua port, switch belajar alamat MAC dan hanya meneruskan frame ke port tujuan.",
  },
  pc: {
    brand: "Dell",
    model: "Dell OptiPlex 7010 Tower",
    sku: "OptiPlex 7010 Tower (2023)",
    specs: [
      "Prosesor Intel Core i5-13500 (14 core)",
      "RAM 16 GB DDR4, SSD 512 GB NVMe",
      "LAN Gigabit Ethernet RJ45 onboard (di simulator disebut FastEthernet0, seperti Packet Tracer)",
      "Port serial DB9 (opsi) untuk kabel console ke router/switch",
      "Monitor Dell 24 inci, keyboard & mouse USB, Windows 11 Pro",
    ],
  },
  laptop: {
    brand: "Lenovo",
    model: "Lenovo ThinkPad E14 Gen 5",
    sku: "ThinkPad E14 Gen 5 (Intel)",
    specs: [
      "Prosesor Intel Core i5-1335U, RAM 16 GB, SSD 512 GB",
      "WiFi 6 (802.11ax) 2x2 + Bluetooth (di simulator: Wireless0)",
      "Layar 14 inci WUXGA, Windows 11 Pro",
    ],
  },
  ap: {
    brand: "TP-Link",
    model: "TP-Link Omada EAP225 AC1350",
    sku: "EAP225",
    specs: [
      "WiFi dual-band 802.11ac Wave 2: 450 Mbps (2,4 GHz) + 867 Mbps (5 GHz)",
      "1 port Gigabit Ethernet RJ45 dengan PoE 802.3af (daya lewat kabel LAN)",
      "Keamanan WPA2/WPA3-Personal dan Enterprise, beberapa SSID",
      "Dipasang di plafon atau dinding, dikelola lewat Omada",
    ],
    note: "Access point menjembatani klien nirkabel ke jaringan kabel. Ia tidak membagikan IP; alamat IP klien tetap dari server DHCP (di lab ini: router).",
  },
};

export const CABLE_MODELS = {
  straight: {
    name: "Kabel UTP Cat6 straight-through",
    product: "Belden 2412 Cat6 UTP 23 AWG + konektor RJ45 Cat6",
    standard: "T568B di kedua ujung",
    use: "Perangkat berbeda jenis: PC ↔ switch, router ↔ switch, access point ↔ switch",
  },
  cross: {
    name: "Kabel UTP Cat6 crossover",
    product: "Belden 2412 Cat6 UTP + konektor RJ45 Cat6",
    standard: "T568A di satu ujung, T568B di ujung lain (pasangan oranye dan hijau ditukar)",
    use: "Perangkat sejenis: switch ↔ switch, PC ↔ router, router ↔ router, PC ↔ PC",
  },
  console: {
    name: "Kabel console (rollover)",
    product: "Cisco CAB-CONSOLE-RJ45 (72-3383-01), biru muda, + adaptor USB-to-Serial",
    standard: "RJ45 ↔ DB9 female, susunan pin terbalik (rollover)",
    use: "Dari port serial/USB PC ke port Console router atau switch untuk konfigurasi awal",
  },
  serial: {
    name: "Kabel serial WAN Smart Serial – V.35",
    product: "Cisco CAB-SS-V35MT (sisi DTE) disambung CAB-SS-V35FC (sisi DCE)",
    standard: "Smart Serial 26-pin ↔ V.35 (M/34)",
    use: "Menghubungkan dua router lewat port serial (simulasi link WAN). Di router nyata sisi DCE memberi clock rate.",
  },
  wifi: {
    name: "WiFi (tanpa kabel)",
    product: "Gelombang radio 2,4 / 5 GHz",
    standard: "IEEE 802.11ac/ax, keamanan WPA2-PSK",
    use: "Laptop tersambung ke access point dengan SSID dan password",
  },
};

// ---------------- Komponen gambar ----------------
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Jack RJ45 dilihat dari depan (dengan klip di bawah/atas)
function rj45(x, y, w = 30, h = 26, flip = false, fill = "#0b0f14") {
  const c = w * 0.34;
  const clip = flip ? `M${x + c} ${y} h${w - 2 * c} v${h * 0.22} h${-(w - 2 * c)}z` : `M${x + c} ${y + h} h${w - 2 * c} v${-h * 0.22} h${-(w - 2 * c)}z`;
  let pins = "";
  for (let i = 0; i < 8; i++) pins += `<rect x="${x + 4 + i * ((w - 8) / 8) + 0.6}" y="${flip ? y + h - 7 : y + 3}" width="${(w - 8) / 8 - 1.2}" height="4" fill="#d4a72c"/>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#c7ccd4"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="1.5" fill="${fill}"/><path d="${clip}" fill="#c7ccd4"/>${pins}`;
}
// Konektor Smart Serial (trapesium kecil)
function smartSerial(x, y, w = 46, h = 18) {
  return `<path d="M${x} ${y} h${w} l-5 ${h} h${-(w - 10)} z" fill="#9aa3ae" stroke="#5b6470"/><path d="M${x + 4} ${y + 3} h${w - 8} l-3.5 ${h - 6} h${-(w - 15)} z" fill="#1b1f25"/>`;
}
const led = (x, y, c = "#22c55e", r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const txt = (x, y, t, size = 10, fill = "#e5e7eb", anchor = "start", weight = 600) => `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(t)}</text>`;
const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#9ca3af"/><path d="M${x - 2.5} ${y} h5" stroke="#4b5563" stroke-width="1.2"/>`;
// Logo Cisco sederhana: batang-batang "jembatan" + tulisan
function ciscoLogo(x, y, s = 1, fill = "#e5e7eb") {
  const hs = [5, 9, 13, 9, 5, 9, 13, 9, 5];
  let b = "";
  hs.forEach((hh, i) => { b += `<rect x="${x + i * 4.2 * s}" y="${y + (13 - hh) * s}" width="${2.4 * s}" height="${hh * s}" rx="${1.2 * s}" fill="${fill}"/>`; });
  return b + txt(x + 19 * s, y + 25 * s, "CISCO", 9 * s, fill, "middle", 700);
}
const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

// ---------------- Cisco 1941: panel belakang ----------------
export function drawRouter(name = "R1") {
  const W = 880, H = 176;
  const ports = {};
  let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="6" fill="#3a4049"/><rect x="0" y="0" width="34" height="${H}" fill="#2b3037"/><rect x="${W - 34}" y="0" width="34" height="${H}" fill="#2b3037"/>`;
  b += screw(17, 30) + screw(17, H - 30) + screw(W - 17, 30) + screw(W - 17, H - 30);
  // catu daya + saklar
  b += `<rect x="48" y="40" width="92" height="96" rx="4" fill="#2a2f36" stroke="#1c2026"/><rect x="62" y="58" width="40" height="30" rx="3" fill="#111"/><rect x="70" y="64" width="24" height="18" fill="#2b2b2b"/>`;
  b += `<rect x="110" y="62" width="16" height="24" rx="2" fill="#111"/><rect x="113" y="65" width="10" height="9" fill="#b91c1c"/>${txt(94, 112, "100-240V~", 8, "#cbd5e1", "middle")}${txt(94, 126, "I / O", 9, "#cbd5e1", "middle")}`;
  // slot EHWIC 0 berisi HWIC-2T, slot EHWIC 1 kosong
  b += `<rect x="160" y="16" width="250" height="62" rx="3" fill="#4a515b" stroke="#22262c"/>${txt(168, 30, "HWIC-2T", 9, "#f8fafc")}${txt(402, 30, "EHWIC 0", 8, "#cbd5e1", "end")}`;
  b += screw(172, 64) + screw(398, 64);
  [["Se0/0/0", 210, "S0/0/0"], ["Se0/0/1", 300, "S0/0/1"]].forEach(([p, x, lab]) => {
    b += smartSerial(x, 38, 50, 22) + txt(x + 25, 72, lab, 8, "#e5e7eb", "middle") + led(x + 58, 44, "#334155");
    ports[p] = { x, y: 38, w: 50, h: 22, kind: "serial" };
  });
  b += `<rect x="420" y="16" width="250" height="62" rx="3" fill="#353b43" stroke="#22262c"/>${txt(545, 52, "EHWIC 1 (kosong)", 9, "#9ca3af", "middle", 400)}` + screw(432, 64) + screw(658, 64);
  // baris bawah: USB, CF, console, AUX, GE
  b += `<rect x="160" y="96" width="30" height="12" rx="2" fill="#111"/><rect x="164" y="99" width="22" height="5" fill="#2f6feb"/>${txt(175, 124, "USB", 8, "#cbd5e1", "middle")}`;
  b += `<rect x="200" y="96" width="30" height="12" rx="2" fill="#111"/><rect x="204" y="99" width="22" height="5" fill="#2f6feb"/>`;
  b += `<rect x="246" y="92" width="44" height="22" rx="2" fill="#1f2329" stroke="#555"/>${txt(268, 128, "CF", 8, "#cbd5e1", "middle")}`;
  b += rj45(320, 92, 32, 28, false, "#0b0f14") + `<rect x="318" y="88" width="36" height="36" rx="3" fill="none" stroke="#38bdf8" stroke-width="2.5"/>` + txt(336, 140, "CONSOLE", 8, "#7dd3fc", "middle");
  ports.Console = { x: 320, y: 92, w: 32, h: 28, kind: "console" };
  b += `<rect x="362" y="98" width="16" height="10" rx="2" fill="#111"/>${txt(370, 124, "mini-USB", 7, "#94a3b8", "middle", 400)}`;
  b += rj45(392, 92, 32, 28) + txt(408, 140, "AUX", 8, "#cbd5e1", "middle");
  [["Gi0/0", 470, "GE 0/0"], ["Gi0/1", 540, "GE 0/1"]].forEach(([p, x, lab]) => {
    b += rj45(x, 92, 34, 28) + led(x + 4, 88, "#334155", 2.2) + led(x + 30, 88, "#334155", 2.2) + txt(x + 17, 140, lab, 8, "#e5e7eb", "middle");
    ports[p] = { x, y: 92, w: 34, h: 28, kind: "eth" };
  });
  b += txt(690, 40, "", 1) + ciscoLogo(700, 24, 1.3);
  b += txt(770, 110, "Cisco 1941", 15, "#f1f5f9", "middle", 700) + txt(770, 128, "Integrated Services Router", 8, "#cbd5e1", "middle", 400);
  b += `<rect x="716" y="140" width="108" height="20" rx="3" fill="#111827"/>${txt(770, 154, name, 11, "#7dd3fc", "middle", 700)}`;
  return { w: W, h: H, svg: wrap(W, H, b), ports };
}

// ---------------- Catalyst 2960-24TT-L: panel depan ----------------
export function drawSwitch(name = "SW1") {
  const W = 880, H = 92;
  const ports = {};
  let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="5" fill="#2f5d8a"/><rect x="0" y="0" width="${W}" height="10" fill="#28507a"/><rect x="0" y="0" width="30" height="${H}" fill="#1f3f60"/><rect x="${W - 30}" y="0" width="30" height="${H}" fill="#1f3f60"/>`;
  b += screw(15, 24) + screw(15, H - 20) + screw(W - 15, 24) + screw(W - 15, H - 20);
  b += ciscoLogo(42, 18, 0.95);
  b += txt(42, 62, "Catalyst 2960", 10, "#f8fafc", "start", 700) + txt(42, 74, "Series", 8, "#dbeafe", "start", 400);
  // LED status + tombol MODE
  ["SYST", "RPS", "STAT", "DUPLX", "SPEED"].forEach((t, i) => { b += led(132 + (i % 2) * 34, 22 + Math.floor(i / 2) * 15, i === 0 ? "#22c55e" : i === 1 ? "#334155" : "#475569", 2.6) + txt(137 + (i % 2) * 34, 25 + Math.floor(i / 2) * 15, t, 6.5, "#e2e8f0", "start", 400); });
  b += `<rect x="134" y="66" width="18" height="10" rx="3" fill="#d1d5db"/>${txt(158, 74, "MODE", 7, "#e2e8f0", "start", 400)}`;
  // 24 port: 2 grup × 6 kolom × 2 baris (atas ganjil, bawah genap)
  for (let n = 1; n <= 24; n++) {
    const col = Math.floor((n - 1) / 2), top = n % 2 === 1;
    const x = 206 + col * 40 + (col >= 6 ? 18 : 0);
    const y = top ? 18 : 52;
    b += rj45(x, y, 32, 26, !top) + led(x + 16, top ? 13 : 83, "#334155", 2.2);
    b += txt(x + 16, top ? 10 : 90, String(n), 6.5, "#dbeafe", "middle", 400);
    ports[`Fa0/${n}`] = { x, y, w: 32, h: 26, kind: "eth" };
  }
  b += `<rect x="702" y="12" width="1.5" height="72" fill="#5b84ad"/>`;
  [["Gi0/1", 716, "1"], ["Gi0/2", 756, "2"]].forEach(([p, x, lab]) => {
    b += rj45(x, 34, 32, 26) + led(x + 16, 28, "#334155", 2.2) + txt(x + 16, 72, lab, 8, "#dbeafe", "middle");
    ports[p] = { x, y: 34, w: 32, h: 26, kind: "eth" };
  });
  b += txt(752, 84, "10/100/1000", 6.5, "#dbeafe", "middle", 400);
  b += rj45(806, 34, 30, 26, false) + `<rect x="804" y="32" width="34" height="30" rx="3" fill="none" stroke="#7dd3fc" stroke-width="2"/>` + txt(821, 74, "CONSOLE", 6.5, "#bae6fd", "middle");
  ports.Console = { x: 806, y: 34, w: 30, h: 26, kind: "console" };
  b += `<rect x="96" y="66" width="34" height="12" rx="2" fill="#0f2235"/>${txt(113, 75, name, 8, "#7dd3fc", "middle", 700)}`;
  return { w: W, h: H, svg: wrap(W, H, b), ports };
}

// ---------------- Dell OptiPlex 7010 Tower: panel belakang ----------------
export function drawPc(name = "PC1") {
  const W = 190, H = 400;
  const ports = {};
  let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="#26292e"/><rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="5" fill="#1d1f23"/>`;
  // catu daya
  b += `<rect x="18" y="18" width="${W - 36}" height="74" rx="4" fill="#2c3036"/>`;
  for (let i = 0; i < 6; i++) b += `<rect x="${28 + i * 10}" y="28" width="5" height="52" rx="2" fill="#15171a"/>`;
  b += `<rect x="104" y="36" width="44" height="32" rx="4" fill="#0e0f11"/><rect x="113" y="44" width="26" height="16" fill="#2a2a2a"/>${txt(126, 84, "AC IN", 7, "#9ca3af", "middle", 400)}`;
  // panel I/O belakang
  b += `<rect x="18" y="104" width="${W - 36}" height="178" rx="4" fill="#2a2d33"/>`;
  b += `<rect x="30" y="116" width="28" height="12" rx="2" fill="#0e0f11"/>${txt(44, 140, "DP", 7, "#9ca3af", "middle", 400)}`;
  b += `<rect x="70" y="116" width="28" height="12" rx="2" fill="#0e0f11"/>${txt(84, 140, "HDMI", 7, "#9ca3af", "middle", 400)}`;
  for (let i = 0; i < 4; i++) b += `<rect x="${30 + (i % 2) * 40}" y="${150 + Math.floor(i / 2) * 18}" width="28" height="11" rx="2" fill="#0e0f11"/><rect x="${33 + (i % 2) * 40}" y="${153 + Math.floor(i / 2) * 18}" width="22" height="4" fill="${i < 2 ? "#2f6feb" : "#9ca3af"}"/>`;
  b += txt(64, 196, "USB", 7, "#9ca3af", "middle", 400);
  b += rj45(114, 148, 34, 28) + led(118, 144, "#334155", 2.2) + led(144, 144, "#334155", 2.2) + txt(131, 192, "LAN", 8, "#e5e7eb", "middle");
  ports.Fa0 = { x: 114, y: 148, w: 34, h: 28, kind: "eth" };
  // port serial DB9 (opsi)
  b += `<path d="M30 214 h76 l-6 22 h-64 z" fill="#9aa3ae" stroke="#5b6470"/><path d="M36 218 h64 l-4.5 14 h-55 z" fill="#1b1f25"/>`;
  for (let i = 0; i < 5; i++) b += `<circle cx="${45 + i * 11}" cy="${223}" r="1.8" fill="#c9a227"/>`;
  for (let i = 0; i < 4; i++) b += `<circle cx="${50 + i * 11}" cy="${229}" r="1.8" fill="#c9a227"/>`;
  b += txt(68, 252, "SERIAL (DB9)", 7, "#e5e7eb", "middle");
  ports.RS232 = { x: 30, y: 214, w: 76, h: 22, kind: "console" };
  b += `<circle cx="126" cy="226" r="6" fill="#22c55e"/><circle cx="144" cy="226" r="6" fill="#ec4899"/>${txt(135, 246, "AUDIO", 7, "#9ca3af", "middle", 400)}`;
  // slot ekspansi
  for (let i = 0; i < 4; i++) b += `<rect x="24" y="${296 + i * 18}" width="${W - 48}" height="12" rx="2" fill="#30343a"/>`;
  b += `<rect x="40" y="${H - 34}" width="${W - 80}" height="18" rx="3" fill="#0e0f11"/>${txt(W / 2, H - 21, `DELL · ${name}`, 9, "#e5e7eb", "middle", 700)}`;
  return { w: W, h: H, svg: wrap(W, H, b), ports };
}

// ---------------- Laptop Lenovo ThinkPad (tampak depan terbuka) ----------------
export function drawLaptop(name = "LAPTOP1") {
  const W = 260, H = 190;
  let b = `<rect x="30" y="6" width="200" height="130" rx="8" fill="#1f2125"/><rect x="40" y="16" width="180" height="110" rx="3" fill="#0b3b66"/>`;
  b += `<path d="M110 68 q20 -18 40 0" stroke="#fff" stroke-width="4" fill="none"/><path d="M118 76 q12 -10 24 0" stroke="#fff" stroke-width="4" fill="none"/><circle cx="130" cy="84" r="4" fill="#fff"/>`;
  b += txt(130, 112, "Wireless0 · WiFi 6", 10, "#bfdbfe", "middle");
  b += `<path d="M10 140 h240 l-14 36 h-212 z" fill="#2b2e33"/><rect x="40" y="146" width="180" height="16" rx="2" fill="#17191c"/><circle cx="130" cy="154" r="3" fill="#dc2626"/>`;
  b += txt(222, 172, "ThinkPad", 9, "#e5e7eb", "end", 700) + txt(36, 172, name, 9, "#7dd3fc", "start", 700);
  return { w: W, h: H, svg: wrap(W, H, b), ports: { Wlan0: { x: 110, y: 50, w: 40, h: 40, kind: "wifi" } } };
}

// ---------------- TP-Link EAP225: tampak atas + port belakang ----------------
export function drawAp(name = "AP1") {
  const W = 300, H = 200;
  const ports = {};
  let b = `<circle cx="96" cy="100" r="86" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3"/><circle cx="96" cy="100" r="62" fill="none" stroke="#e2e8f0" stroke-width="2"/>`;
  b += `<circle cx="96" cy="100" r="9" fill="#22c55e" opacity=".9"/>`;
  b += txt(96, 140, "tp-link", 16, "#0f766e", "middle", 700) + txt(96, 158, "Omada EAP225", 9, "#475569", "middle", 400);
  // sisi belakang: port ETH/PoE
  b += `<rect x="200" y="56" width="90" height="88" rx="8" fill="#e5e7eb" stroke="#cbd5e1"/>`;
  b += rj45(228, 74, 34, 28, false, "#111") + txt(245, 120, "ETH / PoE", 8, "#334155", "middle");
  ports.Gi0 = { x: 228, y: 74, w: 34, h: 28, kind: "eth" };
  b += `<rect x="212" y="128" width="66" height="12" rx="2" fill="#0f172a"/>${txt(245, 137, name, 8, "#7dd3fc", "middle", 700)}`;
  return { w: W, h: H, svg: wrap(W, H, b), ports };
}

export function drawDevice(id, type) {
  if (type === "router") return drawRouter(id);
  if (type === "switch") return drawSwitch(id);
  if (type === "ap") return drawAp(id);
  if (id.startsWith("LAPTOP")) return drawLaptop(id);
  return drawPc(id);
}
export const modelOf = (id, type) => (type === "pc" && id.startsWith("LAPTOP") ? MODELS.laptop : MODELS[type]);

// ---------------- Gambar kabel & konektornya ----------------
const T568B = ["#f8c99c", "#f97316", "#b7e4b7", "#2563eb", "#bfd4fb", "#16a34a", "#e3c9a8", "#7c4a1e"];
const T568A = ["#b7e4b7", "#16a34a", "#f8c99c", "#2563eb", "#bfd4fb", "#f97316", "#e3c9a8", "#7c4a1e"];
const stripe = (c) => (["#f8c99c", "#b7e4b7", "#bfd4fb", "#e3c9a8"].includes(c));
// Konektor RJ45 transparan dilihat dari samping atas, memperlihatkan urutan warna kabel
function rj45Plug(x, y, order, label) {
  let b = `<rect x="${x}" y="${y}" width="62" height="40" rx="4" fill="#e8f1f8" stroke="#94a3b8" stroke-width="1.5" opacity=".95"/><rect x="${x + 62}" y="${y + 8}" width="22" height="24" rx="3" fill="#cbd5e1"/>`;
  order.forEach((c, i) => {
    b += `<rect x="${x + 4}" y="${y + 4 + i * 4.1}" width="56" height="3.2" fill="${stripe(c) ? "#fff" : c}"/>`;
    if (stripe(c)) for (let k = 0; k < 7; k++) b += `<rect x="${x + 6 + k * 8}" y="${y + 4 + i * 4.1}" width="4" height="3.2" fill="${{ "#f8c99c": "#f97316", "#b7e4b7": "#16a34a", "#bfd4fb": "#2563eb", "#e3c9a8": "#7c4a1e" }[c]}"/>`;
  });
  b += `<rect x="${x + 2}" y="${y + 40}" width="58" height="5" rx="2" fill="#9aa3ae"/>`;
  return b + txt(x + 31, y + 60, label, 9, "#334155", "middle");
}
export function drawCable(kind) {
  const W = 520, H = 120;
  let b = "";
  if (kind === "straight" || kind === "cross") {
    const col = "#2563eb";
    b += `<path d="M90 40 C 200 0, 320 90, 430 40" stroke="${kind === "cross" ? "#dc2626" : col}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    b += rj45Plug(6, 20, kind === "cross" ? T568A : T568B, kind === "cross" ? "T568A" : "T568B");
    b += `<g transform="translate(514 0) scale(-1 1)">${rj45Plug(6, 20, T568B, "")}</g>` + txt(476, 80, "T568B", 9, "#334155", "middle");
    b += txt(260, 108, kind === "cross" ? "Cat6 crossover · Belden 2412" : "Cat6 straight-through · Belden 2412", 11, "#0f172a", "middle", 700);
  } else if (kind === "console") {
    b += `<path d="M90 40 C 200 0, 300 90, 400 50" stroke="#7dd3fc" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    b += `<rect x="20" y="24" width="62" height="34" rx="4" fill="#bae6fd" stroke="#38bdf8"/><rect x="0" y="32" width="22" height="18" rx="2" fill="#e0f2fe" stroke="#38bdf8"/>${txt(46, 76, "RJ45", 9, "#334155", "middle")}`;
    b += `<path d="M400 22 h90 l-8 52 h-74 z" fill="#38bdf8" stroke="#0369a1"/><path d="M414 34 h62 l-5 28 h-52 z" fill="#0c4a6e"/>`;
    for (let i = 0; i < 5; i++) b += `<circle cx="${424 + i * 11}" cy="42" r="2.2" fill="#facc15"/>`;
    for (let i = 0; i < 4; i++) b += `<circle cx="${429 + i * 11}" cy="53" r="2.2" fill="#facc15"/>`;
    b += txt(445, 92, "DB9 female", 9, "#334155", "middle") + txt(260, 112, "Cisco CAB-CONSOLE-RJ45 (biru muda)", 11, "#0f172a", "middle", 700);
  } else if (kind === "serial") {
    b += `<path d="M86 44 C 180 10, 220 80, 250 50" stroke="#1f2937" stroke-width="10" fill="none"/><path d="M270 50 C 300 20, 340 80, 434 44" stroke="#1f2937" stroke-width="10" fill="none"/>`;
    b += `<path d="M10 30 h70 l-8 30 h-54 z" fill="#9aa3ae" stroke="#4b5563"/><path d="M18 36 h54 l-5 18 h-44 z" fill="#1b1f25"/>${txt(44, 80, "Smart Serial", 9, "#334155", "middle")}`;
    b += `<rect x="240" y="26" width="40" height="48" rx="4" fill="#6b7280" stroke="#374151"/>${txt(260, 92, "V.35 M/34", 9, "#334155", "middle")}`;
    b += `<path d="M510 30 h-70 l8 30 h54 z" fill="#9aa3ae" stroke="#4b5563"/><path d="M502 36 h-54 l5 18 h44 z" fill="#1b1f25"/>${txt(476, 80, "Smart Serial", 9, "#334155", "middle")}`;
    b += txt(130, 18, "DTE: CAB-SS-V35MT", 9, "#b91c1c", "middle", 700) + txt(390, 18, "DCE: CAB-SS-V35FC", 9, "#b91c1c", "middle", 700);
    b += txt(260, 112, "Kabel serial Cisco Smart Serial – V.35", 11, "#0f172a", "middle", 700);
  } else {
    b += `<circle cx="80" cy="60" r="34" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3"/>${txt(80, 64, "AP", 12, "#0f766e", "middle", 700)}`;
    for (let i = 1; i <= 3; i++) b += `<path d="M${130 + i * 26} ${60 - i * 18} q${18} ${i * 18} 0 ${i * 36}" stroke="#0ea5e9" stroke-width="5" fill="none" opacity="${1 - i * 0.2}"/>`;
    b += `<rect x="330" y="30" width="120" height="66" rx="6" fill="#1f2125"/><rect x="338" y="36" width="104" height="50" rx="3" fill="#0b3b66"/>${txt(390, 66, "Laptop", 11, "#bfdbfe", "middle", 700)}`;
    b += txt(260, 112, "WiFi 802.11ac/ax · WPA2-PSK", 11, "#0f172a", "middle", 700);
  }
  return wrap(W, H, `<rect width="${W}" height="${H}" fill="#f8fafc"/>` + b);
}

// SVG -> URL gambar (untuk <img> atau tekstur 3D)
export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
