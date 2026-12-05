// Pohon perintah CLI ala Cisco IOS untuk tombol Tab (melengkapi perintah) dan "?"
// (bantuan sesuai konteks). Hanya dipakai untuk bantuan mengetik; eksekusi tetap di ios.js.
//
// Node = { kata: [keterangan, anak] }. anak null = perintah selesai (<cr>).
// Kunci berhuruf besar / diawali "<" adalah isian (A.B.C.D, WORD, <1-4094>) dan tidak dilengkapi.
// "IFACE" = nama interface (GigabitEthernet0/0, FastEthernet0/1, Serial0/0/0, Vlan10).
import { longName } from "./netsim.js";

const k = (desc, kids = null) => [desc, kids];
const CR = { "<cr>": k("Jalankan perintah") };
const IP = (desc, next = null) => ({ "A.B.C.D": k(desc, next) });

const SHOW = {
  "running-config": k("Konfigurasi yang sedang aktif"),
  "startup-config": k("Konfigurasi tersimpan (NVRAM)"),
  ip: k("Informasi IP", {
    interface: k("Interface IP", { brief: k("Ringkasan status interface") }),
    route: k("Tabel routing"),
    ospf: k("Informasi OSPF", { neighbor: k("Tetangga OSPF") }),
    protocols: k("Protokol routing aktif"),
    dhcp: k("Informasi DHCP", { binding: k("Alamat yang sudah dipinjamkan") }),
  }),
  vlan: k("Daftar VLAN", { brief: k("Ringkasan VLAN") }),
  interfaces: k("Status interface", { trunk: k("Port trunk") }),
  cdp: k("Cisco Discovery Protocol", { neighbors: k("Perangkat tetangga") }),
  "access-lists": k("Daftar ACL"),
  version: k("Versi IOS & perangkat"),
  history: k("Riwayat perintah"),
  flash: k("Isi memori flash"),
};
const REMOTE = {
  ping: k("Kirim ping (ICMP echo)", IP("Alamat tujuan")),
  traceroute: k("Lacak rute ke tujuan", IP("Alamat tujuan")),
  telnet: k("Buka sesi Telnet", IP("Alamat tujuan")),
  ssh: k("Buka sesi SSH", { "-l": k("Nama user login", { WORD: k("Username", IP("Alamat tujuan")) }) }),
};
const USER = {
  enable: k("Masuk mode privileged (#)"),
  show: k("Tampilkan informasi", SHOW),
  ...REMOTE,
  exit: k("Keluar dari sesi"),
  logout: k("Keluar dari sesi"),
};
const PRIV = {
  configure: k("Masuk mode konfigurasi", { terminal: k("Konfigurasi dari terminal") }),
  copy: k("Salin konfigurasi", {
    "running-config": k("Dari konfigurasi aktif", { "startup-config": k("Ke konfigurasi tersimpan (simpan)") }),
    "startup-config": k("Dari konfigurasi tersimpan", { "running-config": k("Ke konfigurasi aktif") }),
  }),
  write: k("Simpan konfigurasi", { memory: k("Ke NVRAM"), "<cr>": k("Jalankan perintah") }),
  erase: k("Hapus berkas", { "startup-config": k("Hapus konfigurasi tersimpan") }),
  reload: k("Nyalakan ulang perangkat"),
  disable: k("Kembali ke mode user (>)"),
  clear: k("Reset fungsi tertentu"),
  show: k("Tampilkan informasi", SHOW),
  ...REMOTE,
  exit: k("Keluar dari sesi"),
  logout: k("Keluar dari sesi"),
};
const ACL_ADDR = { any: k("Semua alamat"), host: k("Satu host", IP("Alamat host")), "A.B.C.D": k("Alamat jaringan", { "A.B.C.D": k("Wildcard mask") }) };
const CONFIG = {
  hostname: k("Nama perangkat", { WORD: k("Nama baru, mis. R1") }),
  enable: k("Password mode privileged", {
    secret: k("Password terenkripsi (disarankan)", { WORD: k("Password") }),
    password: k("Password tanpa enkripsi", { WORD: k("Password") }),
  }),
  service: k("Layanan perangkat", { "password-encryption": k("Enkripsi password di konfigurasi") }),
  banner: k("Pesan banner", { motd: k("Message of the day", { LINE: k("#teks pesan#") }) }),
  interface: k("Pilih interface untuk dikonfigurasi", { IFACE: k("Nama interface"), range: k("Beberapa interface sekaligus", { LINE: k("mis. fa0/1 - 10") }) }),
  ip: k("Pengaturan IP global", {
    route: k("Rute statis", IP("Jaringan tujuan", IP("Subnet mask", { "A.B.C.D": k("Next hop"), IFACE: k("Interface keluar") }))),
    "domain-name": k("Nama domain (syarat SSH)", { WORD: k("mis. lab.local") }),
    "default-gateway": k("Gateway switch", IP("Alamat gateway")),
    dhcp: k("Server DHCP", {
      pool: k("Buat pool DHCP", { WORD: k("Nama pool") }),
      "excluded-address": k("Alamat yang tidak dibagikan", IP("Alamat awal", { "A.B.C.D": k("Alamat akhir"), "<cr>": k("Jalankan perintah") })),
    }),
    routing: k("Aktifkan routing IP"),
    "domain-lookup": k("Pencarian DNS untuk perintah salah ketik"),
  }),
  username: k("Buat user lokal", { WORD: k("Username", { secret: k("Password terenkripsi", { WORD: k("Password") }), password: k("Password", { WORD: k("Password") }) }) }),
  crypto: k("Kriptografi", { key: k("Kunci", { generate: k("Buat kunci", { rsa: k("Kunci RSA untuk SSH") }) }) }),
  router: k("Protokol routing", { ospf: k("Open Shortest Path First", { "<1-65535>": k("Process ID") }), rip: k("Routing Information Protocol") }),
  vlan: k("Buat/ubah VLAN", { "<1-4094>": k("Nomor VLAN") }),
  "access-list": k("Access control list", {
    "<1-99>": k("ACL standard", { permit: k("Izinkan", ACL_ADDR), deny: k("Tolak", ACL_ADDR) }),
    "<100-199>": k("ACL extended", { permit: k("Izinkan", { ip: k("Semua IP"), tcp: k("TCP"), udp: k("UDP"), icmp: k("ICMP") }), deny: k("Tolak", { ip: k("Semua IP"), tcp: k("TCP"), udp: k("UDP"), icmp: k("ICMP") }) }),
  }),
  line: k("Pengaturan line", { console: k("Port console", { "<0-0>": k("Nomor line") }), vty: k("Akses jarak jauh (Telnet/SSH)", { "<0-15>": k("Line awal", { "<0-15>": k("Line akhir") }) }) }),
  cdp: k("Cisco Discovery Protocol", { run: k("Aktifkan CDP") }),
  "spanning-tree": k("Spanning tree"),
  logging: k("Pengaturan log"),
  end: k("Kembali ke mode privileged"),
  exit: k("Keluar satu tingkat"),
};
const IFMODE = {
  ip: k("Pengaturan IP interface", {
    address: k("Alamat IP", IP("Alamat IP", IP("Subnet mask"))),
    "access-group": k("Pasang ACL", { "<1-199>": k("Nomor ACL", { in: k("Paket masuk"), out: k("Paket keluar") }) }),
    "helper-address": k("Teruskan DHCP ke server", IP("Alamat server")),
  }),
  shutdown: k("Matikan interface"),
  description: k("Keterangan interface", { LINE: k("Teks keterangan") }),
  clock: k("Clock serial (sisi DCE)", { rate: k("Kecepatan clock", { "<300-4000000>": k("bit per detik, mis. 64000") }) }),
  bandwidth: k("Bandwidth interface", { "<1-10000000>": k("kilobit") }),
  duplex: k("Mode duplex", { auto: k("Otomatis"), full: k("Full duplex"), half: k("Half duplex") }),
  speed: k("Kecepatan port", { 10: k("10 Mbps"), 100: k("100 Mbps"), auto: k("Otomatis") }),
  encapsulation: k("Enkapsulasi subinterface", { dot1Q: k("IEEE 802.1Q", { "<1-4094>": k("Nomor VLAN") }) }),
  switchport: k("Pengaturan port switch", {
    mode: k("Mode port", { access: k("Port akses (1 VLAN)"), trunk: k("Port trunk (banyak VLAN)") }),
    access: k("Port akses", { vlan: k("VLAN port akses", { "<1-4094>": k("Nomor VLAN") }) }),
    trunk: k("Pengaturan trunk", { allowed: k("VLAN yang diizinkan", { vlan: k("Daftar VLAN", { WORD: k("mis. 10,20") }) }), native: k("VLAN native", { vlan: k("Nomor VLAN", { "<1-4094>": k("Nomor VLAN") }) }) }),
    nonegotiate: k("Matikan DTP"),
    "port-security": k("Keamanan port"),
  }),
  "spanning-tree": k("Spanning tree", { portfast: k("Langsung forwarding (port PC)") }),
  interface: k("Pindah ke interface lain", { IFACE: k("Nama interface") }),
  end: k("Kembali ke mode privileged"),
  exit: k("Kembali ke mode config"),
};
const ROUTER = {
  network: k("Iklankan jaringan", IP("Alamat jaringan", { "A.B.C.D": k("Wildcard mask (OSPF)", { area: k("Area OSPF", { "<0-4294967295>": k("Nomor area, mis. 0") }) }), "<cr>": k("Jalankan perintah (RIP)") })),
  version: k("Versi RIP", { 1: k("RIP versi 1"), 2: k("RIP versi 2") }),
  "auto-summary": k("Ringkasan otomatis (pakai no auto-summary)"),
  "passive-interface": k("Jangan kirim update routing", { IFACE: k("Nama interface") }),
  "router-id": k("ID router OSPF", IP("Router ID")),
  "default-information": k("Sebar default route", { originate: k("Kirim ke tetangga") }),
  end: k("Kembali ke mode privileged"),
  exit: k("Kembali ke mode config"),
};
const VLANM = { name: k("Nama VLAN", { WORD: k("mis. GURU") }), end: k("Kembali ke mode privileged"), exit: k("Kembali ke mode config") };
const DHCPM = {
  network: k("Jaringan pool", IP("Alamat jaringan", IP("Subnet mask"))),
  "default-router": k("Gateway untuk klien", IP("Alamat gateway")),
  "dns-server": k("Server DNS untuk klien", IP("Alamat DNS")),
  "domain-name": k("Nama domain klien", { WORD: k("Nama domain") }),
  lease: k("Lama peminjaman alamat", { "<0-365>": k("Hari") }),
  end: k("Kembali ke mode privileged"),
  exit: k("Kembali ke mode config"),
};
const LINEM = {
  password: k("Password line", { WORD: k("Password") }),
  login: k("Wajib login", { local: k("Pakai username lokal"), "<cr>": k("Pakai password line") }),
  transport: k("Protokol akses", { input: k("Koneksi masuk", { ssh: k("Hanya SSH"), telnet: k("Hanya Telnet"), all: k("Semua"), none: k("Tidak ada") }) }),
  "exec-timeout": k("Batas waktu diam", { "<0-35791>": k("Menit") }),
  logging: k("Log", { synchronous: k("Log tidak memotong ketikan") }),
  end: k("Kembali ke mode privileged"),
  exit: k("Kembali ke mode config"),
};

const withNoDo = (tree, noTree) => ({ ...tree, no: k("Batalkan/hapus perintah", noTree), do: k("Jalankan perintah mode privileged", PRIV) });
const TREES = {
  user: USER,
  priv: PRIV,
  config: withNoDo(CONFIG, CONFIG),
  if: withNoDo(IFMODE, IFMODE),
  router: withNoDo(ROUTER, ROUTER),
  vlan: withNoDo(VLANM, VLANM),
  dhcp: withNoDo(DHCPM, DHCPM),
  line: withNoDo(LINEM, LINEM),
};
const isPlaceholder = (key) => /^[A-Z<]/.test(key) && key !== "IFACE";
const IFTYPES = [["GigabitEthernet", "Gi"], ["FastEthernet", "Fa"], ["Serial", "Se"], ["Vlan", "Vlan"]];

// Nama interface lengkap milik perangkat (untuk Tab)
function ifNames(ports, devType) {
  const names = ports.filter((p) => /^(Fa|Gi|Se)/.test(p)).map(longName);
  if (devType === "switch") names.push("Vlan1");
  return names;
}
function ifTypes(ports, devType) {
  return IFTYPES.filter(([full, sh]) => ports.some((p) => p.startsWith(sh)) || (full === "Vlan" && devType === "switch")).map(([full]) => full);
}
// Apakah token (atau dua token) adalah nama interface? Kembalikan jumlah token yang dipakai.
function ifTokens(toks, i) {
  const t = toks[i];
  if (!t) return 0;
  if (/^[a-z]+\s*[\d/.]+$/i.test(t) && IFTYPES.some(([f]) => f.toLowerCase().startsWith(t.replace(/[\d/.]+$/, "").toLowerCase()))) return 1;
  if (/^[a-z]+$/i.test(t) && /^[\d/.]+$/.test(toks[i + 1] || "") && IFTYPES.some(([f]) => f.toLowerCase().startsWith(t.toLowerCase()))) return 2;
  return 0;
}

// Cocokkan satu token lengkap di sebuah node: kembalikan anak berikutnya
function step(node, toks, i) {
  const tok = toks[i].toLowerCase();
  const kw = Object.keys(node).filter((key) => !/^[A-Z<]/.test(key) && key !== "<cr>");
  const exact = kw.find((key) => key.toLowerCase() === tok);
  const hits = exact ? [exact] : kw.filter((key) => key.toLowerCase().startsWith(tok));
  if (hits.length === 1) return { next: node[hits[0]][1], used: 1 };
  if (hits.length > 1) return { ambiguous: hits };
  if (node.IFACE) {
    const n = ifTokens(toks, i);
    if (n) return { next: node.IFACE[1], used: n };
  }
  const ph = Object.keys(node).find(isPlaceholder);
  if (ph && ph !== "<cr>") return { next: node[ph][1], used: 1 };
  return { invalid: true };
}

// Jalan dari akar sampai sebelum token terakhir (yang sedang diketik)
function walk(mode, toks) {
  const m = { range: "if", subif: "if" }[mode] || mode;
  let node = TREES[m];
  let i = 0;
  while (i < toks.length) {
    if (node === null) return { node: null, at: i, done: true };
    let r = step(node, toks, i);
    // Di sub-mode, kata pertama yang tidak dikenal dicoba sebagai perintah config global
    if (i === 0 && r.invalid && !["user", "priv", "config"].includes(m)) { node = TREES.config; r = step(node, toks, i); }
    if (!r.next && !r.used) return { node, at: i, fail: r };
    node = r.next;
    i += r.used;
  }
  return { node, at: i };
}

// Kata pertama di sub-mode: perintah sub-mode + perintah config global
function rootMerge(mode, toks, node) {
  const m = { range: "if", subif: "if" }[mode] || mode;
  return toks.length === 0 && !["user", "priv", "config"].includes(m) ? { ...TREES.config, ...node } : node;
}
// Perintah yang hanya ada di jenis perangkat tertentu
const ONLY = { switchport: "switch", "spanning-tree": "switch", vlan: "switch", "default-gateway": "switch", clock: "router", encapsulation: "router", router: "router", dhcp: "router", "access-group": "router", "helper-address": "router" };
const fits = (key, devType) => !ONLY[key] || ONLY[key] === devType;
function candidates(node, partial, ports, devType) {
  const p = partial.toLowerCase();
  const out = [];
  for (const key of Object.keys(node)) {
    if (!fits(key, devType)) continue;
    if (key === "IFACE") {
      const hasDigit = /\d/.test(p);
      if (hasDigit) {
        const word = p.replace(/[\d/.]+.*$/, "");
        const full = IFTYPES.find(([f]) => f.toLowerCase().startsWith(word));
        if (full) {
          const want = (full[0] + p.slice(word.length)).toLowerCase();
          for (const n of ifNames(ports, devType)) if (n.toLowerCase().startsWith(want)) out.push({ word: n, desc: "Interface", iface: true });
        }
      } else for (const f of ifTypes(ports, devType)) if (f.toLowerCase().startsWith(p)) out.push({ word: f, desc: "Jenis interface", ifType: true });
    } else if (!/^[A-Z<]/.test(key) && key.toLowerCase().startsWith(p)) out.push({ word: key, desc: node[key][0] });
  }
  return out;
}
const commonPrefix = (words) => words.reduce((a, b) => { let i = 0; while (i < a.length && i < b.length && a[i].toLowerCase() === b[i].toLowerCase()) i++; return a.slice(0, i); });

/** Tab: kembalikan { line, list } — line hasil lengkapi, list = kemungkinan bila lebih dari satu. */
export function completeLine(mode, devType, ports, line) {
  const endsSpace = /\s$/.test(line) || line === "";
  const toks = line.trim() ? line.trim().split(/\s+/) : [];
  const partial = endsSpace ? "" : toks.pop();
  const w = walk(mode, toks);
  if (!w.node || w.fail) return { line, list: [] };
  const c = candidates(rootMerge(mode, toks, w.node), partial, ports, devType);
  const base = line.slice(0, line.length - partial.length);
  if (c.length === 1) {
    const x = c[0];
    // Jenis interface ("GigabitEthernet") lalu nomornya diketik langsung tanpa spasi, seperti IOS
    return { line: base + x.word + (x.ifType ? "" : " "), list: [] };
  }
  if (c.length > 1) {
    const pre = commonPrefix(c.map((x) => x.word));
    if (pre.length > partial.length) return { line: base + pre, list: [] };
    return { line, list: c };
  }
  return { line, list: [] };
}

/** "?": daftar kemungkinan sesuai posisi kursor, gaya IOS. Kembalikan null bila tidak dikenali. */
export function contextHelp(mode, devType, ports, line) {
  const attached = line !== "" && !/\s$/.test(line); // "sh?" vs "show ?"
  const toks = line.trim() ? line.trim().split(/\s+/) : [];
  const partial = attached ? toks.pop() : "";
  const w = walk(mode, toks);
  if (w.fail) return w.fail.ambiguous ? [`% Ambiguous command: "${line.trim()}"`] : null;
  if (w.node === null) return ["  <cr>"];
  if (attached) {
    const c = candidates(rootMerge(mode, toks, w.node), partial, ports, devType);
    if (!c.length) {
      // Sedang mengetik isian (alamat IP, nama, angka): tunjukkan jenis isiannya
      const ph = Object.keys(w.node).filter(isPlaceholder);
      return ph.length ? ph.map((x) => `  ${x.padEnd(22)}${w.node[x][0]}`) : null;
    }
    return [c.map((x) => x.word).join("  ")];
  }
  const rows = [];
  for (const [key, [desc]] of Object.entries(w.node)) {
    if (!fits(key, devType)) continue;
    if (key === "IFACE") ifTypes(ports, devType).forEach((f) => rows.push([f, `Interface ${f}`]));
    else rows.push([key, desc]);
  }
  rows.sort((a, b) => (a[0] === "<cr>") - (b[0] === "<cr>"));
  return rows.map(([a, b]) => `  ${a.padEnd(22)}${b}`);
}
