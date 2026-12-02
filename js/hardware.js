// Perangkat fisik di setiap rak: merek, model, posisi U, dan port.
// Kabel antar port bisa dicabut dan dipasang di sesi praktikum; analyze()
// menghitung dampaknya (rak terputus, redundansi, jalur internet, kuorum controller).
//
// Merek dan model memakai produk nyata yang umum di data center agar mahasiswa
// mengenal nama perangkatnya. Daftar port disederhanakan untuk belajar,
// bukan lembar spesifikasi resmi.

// Kelompok konektor: kabel hanya masuk ke port dengan bentuk yang sama.
export const MEDIA = {
  rj45: { label: "RJ45 1G (tembaga)", group: "rj45", cable: "Kabel UTP Cat6" },
  sfp10: { label: "SFP+ 10G", group: "sfp", cable: "Kabel fiber LC / DAC SFP+" },
  sfp25: { label: "SFP28 25G", group: "sfp", cable: "Kabel DAC / fiber SFP28" },
  qsfp: { label: "QSFP28 100G", group: "qsfp", cable: "Kabel fiber MPO / DAC QSFP28" },
};

const range = (prefix, a, b, media, from = a) => Array.from({ length: b - a + 1 }, (_, i) => ({ id: `${prefix}${from + i}`, media }));

export const MODELS = {
  leaf: {
    brand: "Arista", model: "7050SX3-48YC8", kind: "switch", role: "Switch Top-of-Rack (leaf)",
    note: "48 port SFP28 25G ke server, 8 port QSFP28 100G untuk uplink ke spine.",
    ports: [...range("Et", 1, 48, "sfp25"), ...range("Et", 49, 56, "qsfp"), { id: "Ma1", media: "rj45" }],
  },
  spine: {
    brand: "Cisco", model: "Nexus 9336C-FX2", kind: "switch", role: "Switch spine (inti)",
    note: "36 port QSFP28 100G. Setiap switch leaf dari semua rak tersambung ke sini.",
    ports: [...range("Eth1/", 1, 36, "qsfp"), { id: "mgmt0", media: "rj45" }],
  },
  mgmt: {
    brand: "Cisco", model: "Catalyst 9300-48T", kind: "switch", role: "Switch jaringan manajemen",
    note: "Port 1G tembaga untuk iDRAC/iLO (remote console server).",
    ports: [...range("Gi1/0/", 1, 48, "rj45"), ...range("Te1/1/", 1, 4, "sfp10")],
  },
  router: {
    brand: "Juniper", model: "MX204", kind: "router", role: "Router border (internet)",
    note: "4 port QSFP28 100G ke dalam, 8 port SFP+ 10G ke operator internet (ISP).",
    ports: [...range("et-0/0/", 0, 3, "qsfp"), ...range("xe-0/1/", 0, 7, "sfp10"), { id: "fxp0", media: "rj45" }],
  },
  firewall: {
    brand: "Palo Alto Networks", model: "PA-5220", kind: "firewall", role: "Firewall border",
    note: "Memeriksa lalu lintas antara router internet dan spine.",
    ports: [...range("eth1/", 1, 4, "rj45"), ...range("eth1/", 5, 20, "sfp10"), ...range("eth1/", 21, 24, "qsfp"), { id: "mgmt", media: "rj45" }],
  },
  odf: {
    brand: "", model: "ODF serat optik (jalur ISP)", kind: "odf", role: "Titik serah kabel ISP",
    note: "Ujung kabel fiber dari dua operator internet (ISP) berbeda masuk ke sini.",
    ports: [{ id: "ISP-A", media: "sfp10" }, { id: "ISP-B", media: "sfp10" }],
  },
  server: {
    brand: "Dell", model: "PowerEdge R750", kind: "server", role: "Server host (hypervisor)",
    note: "2 CPU, RAM besar, 2 port SFP28 25G ke leaf, 1 port iDRAC untuk remote console.",
    ports: [{ id: "NIC1", media: "sfp25" }, { id: "NIC2", media: "sfp25" }, { id: "iDRAC", media: "rj45" }],
  },
  api: {
    brand: "Dell", model: "PowerEdge R750", kind: "server", role: "Node API & database status cloud",
    note: "Menjalankan API endpoint dan database status sumber daya.",
    ports: [{ id: "NIC1", media: "sfp25" }, { id: "NIC2", media: "sfp25" }, { id: "iDRAC", media: "rj45" }],
  },
  ctrl: {
    brand: "HPE", model: "ProLiant DL380 Gen10", kind: "ctrl", role: "Controller node (control plane)",
    note: "Tiga controller membentuk kuorum: minimal 2 harus tersambung agar API tetap jalan.",
    ports: [{ id: "NIC1", media: "sfp25" }, { id: "NIC2", media: "sfp25" }, { id: "iLO", media: "rj45" }],
  },
  disk: {
    brand: "Supermicro", model: "SuperStorage 6049P (36 bay)", kind: "disk", role: "Node storage (disk shelf)",
    note: "36 HDD/SSD. Data direplikasi ke beberapa node di rak storage lain.",
    ports: [{ id: "NIC1", media: "sfp25" }, { id: "NIC2", media: "sfp25" }, { id: "IPMI", media: "rj45" }],
  },
  gw: {
    brand: "Dell", model: "PowerEdge R750", kind: "server", role: "Gateway object storage (S3)",
    note: "Menerima permintaan S3 lalu menyimpan objek ke node storage.",
    ports: [{ id: "NIC1", media: "sfp25" }, { id: "NIC2", media: "sfp25" }, { id: "iDRAC", media: "rj45" }],
  },
  kvm: { brand: "ATEN", model: "CL3800 (konsol KVM)", kind: "kvm", role: "Layar & keyboard lipat di rak", note: "Untuk login langsung ke server saat jaringan bermasalah.", ports: [] },
  cablemgr: { brand: "", model: "Pengatur kabel 1U", kind: "patch", role: "Merapikan jalur kabel", note: "", ports: [] },
};

export const CRAC_MODEL = { brand: "Vertiv", model: "Liebert PDX", role: "Unit pendingin presisi (CRAC)" };

// Nomor port spine untuk setiap rak (Eth1/n ke SPINE-1 dan SPINE-2).
const SPINE_PORT = { "CTRL-01": 1, "CMP-01": 2, "CMP-02": 3, "CMP-03": 4, "CMP-04": 5, "CMP-05": 6, "CMP-06": 7, "STO-01": 8, "STO-02": 9, "STO-03": 10 };
const LEAF_RACKS = Object.keys(SPINE_PORT);

const pad = (n) => String(n).padStart(2, "0");
function rackDevices(rack, type) {
  const D = [];
  const add = (u, h, key, model, name) => D.push({ id: `${rack}.${key}`, key, rack, u, h, model, name: name || key, ...MODELS[model] });
  if (type === "compute") {
    add(0, 1, "LEAF", "leaf", "Leaf ToR");
    add(1, 1, "CM1", "cablemgr", "Pengatur kabel");
    let n = 1;
    for (let u = 2; u < 32; u += 2) add(u, 2, `SRV${pad(n)}`, "server", `Server ${pad(n++)}`);
    add(33, 2, `SRV${pad(n)}`, "server", `Server ${pad(n++)}`);
    add(35, 2, `SRV${pad(n)}`, "server", `Server ${pad(n++)}`);
  } else if (type === "storage") {
    add(0, 1, "LEAF", "leaf", "Leaf ToR");
    add(1, 1, "CM1", "cablemgr", "Pengatur kabel");
    let n = 1;
    for (let u = 2; u < 34; u += 4) add(u, 4, `STOR${pad(n)}`, "disk", `Node storage ${pad(n++)}`);
    add(34, 2, "GW", "gw", "Gateway S3");
  } else if (type === "controller") {
    add(0, 1, "LEAF", "leaf", "Leaf ToR");
    add(1, 1, "MGMT", "mgmt", "Switch manajemen");
    add(2, 1, "CM1", "cablemgr", "Pengatur kabel");
    for (let i = 0; i < 3; i++) add(3 + i * 2, 2, `CTRL${i + 1}`, "ctrl", `Controller ${i + 1}`);
    add(10, 1, "KVM", "kvm", "Konsol KVM");
    for (let i = 0; i < 4; i++) add(12 + i * 2, 2, `API${i + 1}`, "api", `Node API ${i + 1}`);
  } else if (rack === "NET-01") {
    add(0, 1, "CM1", "cablemgr", "Pengatur kabel");
    add(2, 1, "SPINE1", "spine", "SPINE-1");
    add(3, 1, "CM2", "cablemgr", "Pengatur kabel");
    add(4, 1, "SPINE2", "spine", "SPINE-2");
    add(5, 1, "CM3", "cablemgr", "Pengatur kabel");
  } else if (rack === "NET-02") {
    add(0, 1, "ODF", "odf", "Panel ODF ISP");
    add(1, 1, "CM1", "cablemgr", "Pengatur kabel");
    add(3, 1, "BR1", "router", "Router border");
    add(4, 1, "CM2", "cablemgr", "Pengatur kabel");
    add(6, 2, "FW1", "firewall", "Firewall");
  }
  return D;
}

export const RACK_LIST = [
  ["NET-01", "network"], ["NET-02", "network"], ["CTRL-01", "controller"],
  ["CMP-01", "compute"], ["CMP-02", "compute"], ["CMP-03", "compute"], ["CMP-04", "compute"], ["CMP-05", "compute"], ["CMP-06", "compute"],
  ["STO-01", "storage"], ["STO-02", "storage"], ["STO-03", "storage"],
];
export const DEVICES = RACK_LIST.flatMap(([r, t]) => rackDevices(r, t));
export const devicesOf = (rack) => DEVICES.filter((d) => d.rack === rack);
const DEV = Object.fromEntries(DEVICES.map((d) => [d.id, d]));
export const device = (id) => DEV[id];

// Kunci port: "CMP-03.LEAF:Et49"
export const portKey = (dev, port) => `${dev}:${port}`;
export function portInfo(key) {
  const [dev, port] = key.split(":");
  const d = DEV[dev];
  const p = d?.ports.find((x) => x.id === port);
  return d && p ? { dev: d, port: p, media: MEDIA[p.media] } : null;
}
export const portName = (key) => {
  const i = portInfo(key);
  return i ? `${i.dev.rack} · ${i.dev.name} · ${i.port.id}` : key;
};

export function defaultCables() {
  const C = [];
  const link = (a, b) => C.push([a, b]);
  for (const r of LEAF_RACKS) {
    const leaf = `${r}.LEAF`;
    link(portKey(leaf, "Et49"), portKey("NET-01.SPINE1", `Eth1/${SPINE_PORT[r]}`));
    link(portKey(leaf, "Et50"), portKey("NET-01.SPINE2", `Eth1/${SPINE_PORT[r]}`));
    let k = 1, m = 1;
    for (const d of devicesOf(r)) {
      if (!["server", "ctrl", "disk"].includes(d.kind)) continue;
      link(portKey(d.id, "NIC1"), portKey(leaf, `Et${k}`));
      link(portKey(d.id, "NIC2"), portKey(leaf, `Et${k + 24}`));
      k++;
      if (r === "CTRL-01") link(portKey(d.id, d.ports[2].id), portKey("CTRL-01.MGMT", `Gi1/0/${m++}`));
    }
  }
  link(portKey("NET-02.ODF", "ISP-A"), portKey("NET-02.BR1", "xe-0/1/0"));
  link(portKey("NET-02.BR1", "et-0/0/0"), portKey("NET-02.FW1", "eth1/21"));
  link(portKey("NET-02.FW1", "eth1/22"), portKey("NET-01.SPINE1", "Eth1/36"));
  link(portKey("NET-02.FW1", "eth1/23"), portKey("NET-01.SPINE2", "Eth1/36"));
  return C;
}

// Peta port -> port lawan
export function peerMap(cables) {
  const m = new Map();
  for (const [a, b] of cables) { m.set(a, b); m.set(b, a); }
  return m;
}

// Cek apakah kabel boleh dipasang. Mengembalikan pesan kesalahan atau null.
export function plugError(cables, a, b) {
  const A = portInfo(a), B = portInfo(b);
  if (!A || !B) return "Port tidak dikenal.";
  if (a === b) return "Pilih dua port yang berbeda.";
  const peers = peerMap(cables);
  if (peers.has(a)) return `${portName(a)} sudah terisi kabel. Cabut dulu.`;
  if (peers.has(b)) return `${portName(b)} sudah terisi kabel. Cabut dulu.`;
  if (A.dev.id === B.dev.id) return "Menyambungkan dua port di perangkat yang sama membuat loop dan tidak berguna.";
  if (A.media.group !== B.media.group)
    return `Konektor tidak cocok: ${A.port.id} adalah ${A.media.label}, sedangkan ${B.port.id} adalah ${B.media.label}. Kabelnya tidak bisa masuk.`;
  return null;
}

// Menghitung kondisi jaringan fisik. power(rackId) -> bool (null = semua dianggap menyala).
export function analyze(cables, power = null) {
  const on = (rack) => !power || !!power[rack];
  const peers = peerMap(cables);
  const devLinks = (dev) => {
    const out = [];
    for (const p of DEV[dev].ports) { const q = peers.get(portKey(dev, p.id)); if (q) out.push({ port: p.id, to: q.split(":")[0], toPort: q.split(":")[1] }); }
    return out;
  };
  const spines = ["NET-01.SPINE1", "NET-01.SPINE2"];
  const racks = {};
  for (const r of LEAF_RACKS) {
    const leaf = `${r}.LEAF`;
    const ups = devLinks(leaf).filter((l) => spines.includes(l.to) && on("NET-01"));
    const spineSet = new Set(ups.map((l) => l.to));
    const nodes = devicesOf(r).filter((d) => ["server", "ctrl", "disk"].includes(d.kind));
    const linked = nodes.filter((d) => devLinks(d.id).some((l) => l.to === leaf));
    racks[r] = {
      uplinks: ups.length,
      spines: spineSet.size,
      fabric: on(r) && spineSet.size > 0,
      redundant: spineSet.size >= 2,
      nodes: nodes.length,
      linked: linked.length,
    };
  }
  // Kuorum controller
  const ctrlUp = devicesOf("CTRL-01").filter((d) => d.kind === "ctrl" && devLinks(d.id).some((l) => l.to === "CTRL-01.LEAF")).length;
  // Jalur internet: ODF -> ... -> spine, lewat perangkat di NET-02 / NET-01 yang menyala
  const ispPorts = devLinks("NET-02.ODF");
  let internet = false;
  if (on("NET-02") && on("NET-01")) {
    const seen = new Set(["NET-02.ODF"]);
    const q = ["NET-02.ODF"];
    while (q.length) {
      const d = q.shift();
      if (spines.includes(d)) { internet = true; break; }
      for (const l of devLinks(d)) {
        const r = DEV[l.to].rack;
        if ((r === "NET-02" || r === "NET-01") && !seen.has(l.to)) { seen.add(l.to); q.push(l.to); }
      }
    }
  }
  const problems = [];
  for (const [r, x] of Object.entries(racks)) {
    if (!on(r)) continue;
    if (!x.fabric) problems.push({ rack: r, level: "error", text: `${r} terputus: switch leaf tidak punya uplink ke spine.` });
    else if (!x.redundant) problems.push({ rack: r, level: "warn", text: `${r} hanya tersambung ke satu spine. Tidak ada cadangan bila kabel itu putus.` });
    if (x.linked < x.nodes) problems.push({ rack: r, level: "warn", text: `${r}: ${x.nodes - x.linked} server tidak tersambung ke leaf.` });
  }
  if (on("CTRL-01") && ctrlUp < 2) problems.push({ rack: "CTRL-01", level: "error", text: `Kuorum controller hilang: hanya ${ctrlUp} dari 3 controller tersambung (minimal 2).` });
  if (on("NET-02") && on("NET-01") && !internet) problems.push({ rack: "NET-02", level: "error", text: "Jalur internet putus: ODF ISP → router → firewall → spine tidak tersambung." });
  else if (on("NET-02") && internet && ispPorts.length < 2) problems.push({ rack: "NET-02", level: "warn", text: "Internet hanya lewat satu ISP. Sambungkan ISP-B sebagai jalur cadangan." });
  const allRedundant = LEAF_RACKS.every((r) => racks[r].redundant);
  return { racks, ctrlUp, quorum: ctrlUp >= 2, internet, ispLinks: ispPorts.length, problems, allRedundant };
}

// Ringkasan isi rak, mis. ["1× Arista 7050SX3-48YC8 (Switch Top-of-Rack (leaf))", "17× Dell PowerEdge R750 ..."]
export function rackSummary(rack) {
  if (rack.startsWith("CRAC")) return [`${CRAC_MODEL.brand} ${CRAC_MODEL.model} · ${CRAC_MODEL.role}`];
  const m = new Map();
  for (const d of devicesOf(rack)) {
    if (!d.brand) continue;
    const k = `${d.brand} ${d.model}|${d.role}`;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m].map(([k, n]) => { const [name, role] = k.split("|"); return `${n}× ${name} · ${role}`; });
}
