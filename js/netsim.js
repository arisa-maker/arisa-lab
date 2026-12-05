// Simulator jaringan untuk praktikum Jaringan Komputer (mirip Packet Tracer, versi sederhana).
// Inventaris lab tetap: 4 PC, 2 switch, 3 router. Mahasiswa memasang kabel port ke port
// dan mengonfigurasi perangkat lewat CLI ala Cisco IOS. Status disimpan di localStorage
// browser masing-masing, jadi dua mahasiswa tidak saling mengganggu.

// ---------- Inventaris ----------
const range = (pre, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${pre}${a + i}`);
export const INVENTORY = {
  PC1: { type: "pc", ports: ["Fa0", "RS232"] },
  PC2: { type: "pc", ports: ["Fa0", "RS232"] },
  PC3: { type: "pc", ports: ["Fa0", "RS232"] },
  PC4: { type: "pc", ports: ["Fa0", "RS232"] },
  SW1: { type: "switch", ports: [...range("Fa0/", 1, 24), "Gi0/1", "Gi0/2", "Console"] },
  SW2: { type: "switch", ports: [...range("Fa0/", 1, 24), "Gi0/1", "Gi0/2", "Console"] },
  R1: { type: "router", ports: ["Gi0/0", "Gi0/1", "Se0/0/0", "Se0/0/1", "Console"] },
  R2: { type: "router", ports: ["Gi0/0", "Gi0/1", "Se0/0/0", "Se0/0/1", "Console"] },
  R3: { type: "router", ports: ["Gi0/0", "Gi0/1", "Se0/0/0", "Se0/0/1", "Console"] },
  // Access point WiFi (bridge nirkabel ke kabel) dan laptop dengan kartu WiFi
  AP1: { type: "ap", ports: ["Gi0"] },
  LAPTOP1: { type: "pc", ports: ["Wlan0"], nic: "Wlan0" },
};
// Port jaringan utama milik PC/laptop (Packet Tracer: FastEthernet0 / Wireless0)
export const nicOf = (id) => INVENTORY[id]?.nic || "Fa0";
export const isWireless = (p) => p === "Wlan0";
export const CABLES = {
  straight: { label: "Straight-through", color: "#111827" },
  cross: { label: "Crossover", color: "#2563eb" },
  console: { label: "Console (rollover)", color: "#0ea5e9" },
  serial: { label: "Serial DCE/DTE", color: "#dc2626" },
};
export const portKind = (p) => (p === "RS232" || p === "Console" ? "console" : p.startsWith("Se") ? "serial" : p === "Wlan0" ? "wifi" : "eth");
const FULLNAME = { Fa: "FastEthernet", Gi: "GigabitEthernet", Se: "Serial", Wlan: "Wireless" };
export const longName = (p) => p.replace(/^(Fa|Gi|Se|Wlan)/, (m) => FULLNAME[m]);

// ---------- Alamat IP ----------
export function ip2n(ip) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || "").trim());
  if (!m) return null;
  const p = m.slice(1).map(Number);
  if (p.some((x) => x > 255)) return null;
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}
export const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
export function maskBits(mask) {
  const n = ip2n(mask);
  if (n == null) return null;
  const inv = ~n >>> 0;
  if ((inv & (inv + 1)) !== 0) return null; // bukan mask yang bersambung
  let b = 0;
  for (let x = n; x; x = (x << 1) >>> 0) b++;
  return b;
}
export const bits2mask = (b) => n2ip(b === 0 ? 0 : (0xffffffff << (32 - b)) >>> 0);
const netOf = (ip, mask) => ((ip2n(ip) & ip2n(mask)) >>> 0);
export function sameNet(a, b, mask) {
  const m = ip2n(mask);
  return m != null && ip2n(a) != null && ip2n(b) != null && ((ip2n(a) & m) >>> 0) === ((ip2n(b) & m) >>> 0);
}
function isHostAddr(ip, mask) {
  const n = ip2n(ip), m = ip2n(mask), bits = maskBits(mask);
  if (n == null || m == null || bits == null || bits >= 31) return bits === 31 || bits === 32 ? n != null : false;
  const host = n & ~m;
  return host !== 0 && (host >>> 0) !== (~m >>> 0);
}
// wildcard 0.0.0.255 -> cocok?
function wildMatch(ip, net, wild) {
  const w = ip2n(wild), a = ip2n(ip), b = ip2n(net);
  if (w == null || a == null || b == null) return false;
  return ((a & ~w) >>> 0) === ((b & ~w) >>> 0);
}

// ---------- Status awal ----------
function freshDevice(id) {
  const inv = INVENTORY[id];
  const d = { id, type: inv.type, ifaces: {} };
  if (inv.type === "pc") {
    d.ip = ""; d.mask = ""; d.gw = ""; d.dhcp = false;
    if (inv.nic === "Wlan0") d.wifi = { ssid: "", pass: "" };
    return d;
  }
  if (inv.type === "ap") {
    // Konfigurasi AP lewat tab Config (GUI), seperti Packet Tracer
    Object.assign(d, { ssid: "", security: "open", pass: "", channel: 6, power: true });
    d.ifaces.Gi0 = { shutdown: false, mode: "access", vlan: 1 };
    return d;
  }
  d.hostname = inv.type === "router" ? "Router" : "Switch";
  d.enableSecret = ""; d.enablePassword = "";
  d.consolePassword = ""; d.consoleLogin = false;
  d.vtyPassword = ""; d.vtyLogin = ""; // "" | "line" | "local"
  d.vtyTransport = "all";
  d.users = {}; d.domain = ""; d.rsa = false; d.banner = "";
  d.routes = []; d.ospf = null; d.rip = null;
  d.vlans = { 1: "default" };
  d.dhcpExcluded = []; d.dhcpPools = {};
  d.acls = {};
  d.gateway = "";
  for (const p of inv.ports) {
    if (portKind(p) === "console") continue;
    d.ifaces[p] = inv.type === "router"
      ? { ip: "", mask: "", shutdown: true, desc: "" }
      : { shutdown: false, desc: "", mode: "access", vlan: 1 };
  }
  if (inv.type === "switch") d.ifaces.Vlan1 = { ip: "", mask: "", shutdown: true, desc: "", svi: 1 };
  d.saved = null;
  return d;
}
const fresh = () => ({
  v: 1,
  devices: Object.fromEntries(Object.keys(INVENTORY).map((id) => [id, freshDevice(id)])),
  links: [], // {a:{dev,port}, b:{dev,port}, cable}
  pings: [], // riwayat ping/telnet yang dilakukan mahasiswa
  leases: {}, // "R1|POOL" -> {ip: pc}
});

// ---------- Mesin simulasi ----------
export function createNet(key) {
  let s;
  try { s = { ...fresh(), ...JSON.parse(localStorage.getItem(key)) }; } catch { s = fresh(); }
  for (const id of Object.keys(INVENTORY)) if (!s.devices[id]) s.devices[id] = freshDevice(id);
  // Status lama (switch 8 port) -> tambahkan port yang belum ada
  for (const [id, inv] of Object.entries(INVENTORY)) {
    const D = s.devices[id], F = freshDevice(id);
    for (const [p, i] of Object.entries(F.ifaces)) if (!D.ifaces[p]) D.ifaces[p] = i;
  }
  const subs = new Set();
  const save = () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} };
  let cache = null;
  function emit(ev = {}) {
    cache = null;
    save();
    for (const f of subs) f(s, ev);
  }
  const dev = (id) => s.devices[id];

  // --- Kabel & status link ---
  const linkAt = (d, p) => s.links.find((l) => (l.a.dev === d && l.a.port === p) || (l.b.dev === d && l.b.port === p));
  const peerOf = (d, p) => {
    const l = linkAt(d, p);
    if (!l) return null;
    return l.a.dev === d && l.a.port === p ? { ...l.b, link: l } : { ...l.a, link: l };
  };
  // Kabel benar? straight: beda kelas (PC/router <-> switch); cross: kelas sama.
  function cableOk(l) {
    const ka = portKind(l.a.port), kb = portKind(l.b.port);
    if (l.cable === "console") return ka === "console" && kb === "console" && (dev(l.a.dev).type === "pc") !== (dev(l.b.dev).type === "pc");
    if (l.cable === "serial") return ka === "serial" && kb === "serial";
    if (ka !== "eth" || kb !== "eth") return false;
    const cls = (id) => (dev(id).type === "switch" ? "X" : "N"); // AP = perangkat ujung (seperti PC)
    const same = cls(l.a.dev) === cls(l.b.dev);
    return l.cable === "cross" ? same : l.cable === "straight" ? !same : false;
  }
  // Laptop tersambung ke AP mana? (SSID cocok dan password WPA2 benar)
  function assocOf(id) {
    const W = dev(id)?.wifi;
    if (!W?.ssid) return null;
    for (const D of Object.values(s.devices)) {
      if (D.type !== "ap" || !D.power || !D.ssid || D.ssid !== W.ssid) continue;
      if (D.security === "wpa2" && D.pass !== W.pass) continue;
      return D.id;
    }
    return null;
  }
  const clientsOf = (ap) => Object.keys(s.devices).filter((id) => assocOf(id) === ap);
  function adminUp(d, p) {
    const D = dev(d);
    if (D.type === "pc" || D.type === "ap") return true;
    const i = D.ifaces[p];
    return !!i && !i.shutdown;
  }
  // Status port fisik: "up" | "down" (admin) | "nolink" | "bad"
  function portState(d, p) {
    if (portKind(p) === "wifi") return assocOf(d) ? "up" : "nolink";
    const pe = peerOf(d, p);
    if (!pe) return "nolink";
    if (!cableOk(pe.link)) return "bad";
    if (portKind(p) === "console") return "up";
    if (!adminUp(d, p)) return "down";
    if (!adminUp(pe.dev, pe.port)) return "nolink";
    return "up";
  }
  const linkState = (l) => {
    if (!cableOk(l)) return "bad";
    if (l.cable === "console") return "up";
    const a = adminUp(l.a.dev, l.a.port), b = adminUp(l.b.dev, l.b.port);
    return a && b ? "up" : "down";
  };

  // --- Antarmuka L3 (PC NIC, interface router/subinterface, SVI switch) ---
  function l3Ifaces(id) {
    const D = dev(id);
    if (D.type === "pc") {
      return D.ip && D.mask ? [{ dev: id, name: nicOf(id), phys: nicOf(id), ip: D.ip, mask: D.mask, vlan: null }] : [];
    }
    const out = [];
    for (const [name, i] of Object.entries(D.ifaces)) {
      if (!i.ip || !i.mask || i.shutdown) continue;
      if (D.type === "switch") {
        if (i.svi && D.vlans[i.svi]) out.push({ dev: id, name, svi: i.svi, ip: i.ip, mask: i.mask });
        continue;
      }
      const phys = name.split(".")[0];
      if (name.includes(".")) {
        if (D.ifaces[phys]?.shutdown || !i.encap) continue;
        out.push({ dev: id, name, phys, ip: i.ip, mask: i.mask, vlan: i.encap });
      } else out.push({ dev: id, name, phys, ip: i.ip, mask: i.mask, vlan: null });
    }
    return out;
  }

  // --- Domain broadcast (L2): dari sebuah antarmuka L3, siapa saja yang terjangkau? ---
  // Mengembalikan daftar antarmuka L3 lain di segmen yang sama.
  function l2Segment(ifc) {
    const found = new Map(); // key -> l3 iface
    const seen = new Set();
    const D = dev(ifc.dev);
    const addEndpoint = (e) => { const k = `${e.dev}|${e.name}`; if (!found.has(k)) found.set(k, e); };
    // Kirim frame dari (devId, port) dengan tag vlan (null = untagged) ke kabel.
    function sendOut(devId, port, tag) {
      if (portState(devId, port) !== "up") return;
      if (portKind(port) === "wifi") { if (tag == null) arrive(assocOf(devId), "Wlan0", null); return; }
      const pe = peerOf(devId, port);
      if (!pe || portKind(port) === "console") return;
      arrive(pe.dev, pe.port, tag);
    }
    function arrive(devId, port, tag) {
      const k = `${devId}|${port}|${tag}`;
      if (seen.has(k)) return;
      seen.add(k);
      const X = dev(devId);
      if (X.type === "pc") {
        if (tag == null) l3Ifaces(devId).forEach(addEndpoint);
        return;
      }
      if (X.type === "ap") {
        // AP menjembatani frame tanpa tag antara port kabel dan klien nirkabel
        if (tag != null || seen.has(`${devId}#ap`)) return;
        seen.add(`${devId}#ap`);
        if (port !== "Gi0") sendOut(devId, "Gi0", null);
        for (const c of clientsOf(devId)) arrive(c, "Wlan0", null);
        return;
      }
      if (X.type === "router") {
        for (const e of l3Ifaces(devId)) {
          if (e.phys !== port) continue;
          if ((tag == null && e.vlan == null) || (tag != null && e.vlan === tag)) addEndpoint(e);
        }
        return;
      }
      // switch
      const pi = X.ifaces[port];
      if (!pi) return;
      let vlan;
      if (pi.mode === "trunk") vlan = tag == null ? 1 : tag;
      else { if (tag != null) return; vlan = pi.vlan; }
      inSwitch(devId, vlan, port);
    }
    function inSwitch(swId, vlan, fromPort) {
      const k = `${swId}#${vlan}`;
      if (seen.has(k)) return;
      seen.add(k);
      const X = dev(swId);
      if (!X.vlans[vlan]) return; // VLAN belum dibuat -> port tidak aktif
      for (const e of l3Ifaces(swId)) if (e.svi === vlan) addEndpoint(e);
      for (const [p, pi] of Object.entries(X.ifaces)) {
        if (pi.svi || p === fromPort) continue;
        if (pi.mode === "trunk") sendOut(swId, p, vlan === 1 ? null : vlan);
        else if (pi.vlan === vlan) sendOut(swId, p, null);
      }
    }
    if (D.type === "switch") inSwitch(ifc.dev, ifc.svi, null);
    else sendOut(ifc.dev, ifc.phys, ifc.vlan);
    found.delete(`${ifc.dev}|${ifc.name}`);
    return [...found.values()];
  }

  // --- Tabel routing ---
  function connectedRoutes(id) {
    return l3Ifaces(id).filter((e) => dev(id).type !== "pc").map((e) => ({ net: n2ip(netOf(e.ip, e.mask)), mask: e.mask, type: "C", ad: 0, metric: 0, iface: e.name, nh: null }));
  }
  function protoEnabled(D, proto, e) {
    if (proto === "ospf") return !!D.ospf && D.ospf.networks.some((n) => wildMatch(e.ip, n.net, n.wild)) ;
    if (proto === "rip") return !!D.rip && D.rip.networks.some((n) => classfulNet(e.ip) === n);
    return false;
  }
  const ospfArea = (D, e) => D.ospf?.networks.find((n) => wildMatch(e.ip, n.net, n.wild))?.area;
  function computeRouting() {
    if (cache) return cache;
    const routers = Object.keys(s.devices).filter((id) => dev(id).type === "router");
    const segs = {}; // "dev|iface" -> tetangga L3
    for (const id of Object.keys(s.devices)) for (const e of l3Ifaces(id)) segs[`${id}|${e.name}`] = l2Segment(e);
    // Ketetanggaan protokol dinamis
    const adj = { ospf: {}, rip: {} };
    for (const proto of ["ospf", "rip"]) {
      for (const r of routers) adj[proto][r] = [];
      for (const r of routers) {
        const D = dev(r);
        for (const e of l3Ifaces(r)) {
          if (!protoEnabled(D, proto, e)) continue;
          const cfg = D[proto];
          if (cfg.passive?.includes(e.name)) continue;
          for (const n of segs[`${r}|${e.name}`] || []) {
            const N = dev(n.dev);
            if (N.type !== "router" || !sameNet(e.ip, n.ip, e.mask) || e.mask !== n.mask) continue;
            if (!protoEnabled(N, proto, n) || N[proto].passive?.includes(n.name)) continue;
            if (proto === "ospf" && String(ospfArea(D, e)) !== String(ospfArea(N, n))) continue;
            if (proto === "rip" && !(D.rip.v2 && N.rip.v2) && D.rip.v2 !== N.rip.v2) continue;
            adj[proto][r].push({ to: n.dev, viaIface: e.name, nh: n.ip });
          }
        }
      }
    }
    const tables = {};
    for (const r of routers) {
      const D = dev(r);
      const conn = connectedRoutes(r);
      const routes = [...conn];
      // statis
      for (const st of D.routes) {
        let iface = st.iface || null;
        if (st.nh) {
          const c = conn.find((c) => sameNet(st.nh, c.net, c.mask));
          if (!c) continue;
          iface = c.iface;
        } else if (!l3Ifaces(r).some((e) => e.name === iface)) continue;
        routes.push({ net: st.net, mask: st.mask, type: st.net === "0.0.0.0" && st.mask === "0.0.0.0" ? "S*" : "S", ad: st.ad || 1, metric: 0, iface, nh: st.nh || null });
      }
      // dinamis (OSPF/RIP): BFS di graf ketetanggaan
      for (const [proto, code, ad] of [["ospf", "O", 110], ["rip", "R", 120]]) {
        if (!D[proto]) continue;
        const dist = { [r]: 0 }, first = { [r]: null };
        const q = [r];
        while (q.length) {
          const x = q.shift();
          for (const a of adj[proto][x] || []) {
            if (dist[a.to] != null) continue;
            dist[a.to] = dist[x] + 1;
            first[a.to] = x === r ? a : first[x];
            q.push(a.to);
          }
        }
        for (const [y, d] of Object.entries(dist)) {
          if (y === r) continue;
          const Y = dev(y);
          for (const e of l3Ifaces(y)) {
            if (!protoEnabled(Y, proto, e)) continue;
            const net = n2ip(netOf(e.ip, e.mask));
            if (conn.some((c) => c.net === net && c.mask === e.mask)) continue;
            routes.push({ net, mask: e.mask, type: code, ad, metric: proto === "rip" ? d : d * 1 + 0, iface: first[y].viaIface, nh: first[y].nh });
          }
          // default route yang disebar (default-information originate)
          if (Y[proto]?.originate && Y.routes.some((st) => st.net === "0.0.0.0")) routes.push({ net: "0.0.0.0", mask: "0.0.0.0", type: code + "*", ad, metric: d, iface: first[y].viaIface, nh: first[y].nh });
        }
      }
      // pilih rute terbaik per prefix (AD terkecil, lalu metric)
      const best = {};
      for (const rt of routes) {
        const k = `${rt.net}/${rt.mask}`;
        const b = best[k];
        if (!b || rt.ad < b.ad || (rt.ad === b.ad && rt.metric < b.metric)) best[k] = rt;
      }
      tables[r] = Object.values(best).sort((a, b) => ip2n(a.net) - ip2n(b.net) || maskBits(b.mask) - maskBits(a.mask));
    }
    cache = { tables, segs, adj };
    return cache;
  }
  function lookup(r, dst) {
    const t = computeRouting().tables[r] || [];
    let best = null;
    for (const rt of t) {
      if (!sameNet(dst, rt.net, rt.mask) && !(rt.mask === "0.0.0.0")) continue;
      if (!best || maskBits(rt.mask) > maskBits(best.mask)) best = rt;
    }
    return best;
  }

  // --- ACL ---
  function aclPermit(D, num, pkt) {
    const rules = D.acls[num];
    if (!rules || !rules.length) return true;
    for (const r of rules) {
      const srcOk = r.src === "any" || wildMatch(pkt.src, r.src, r.swild || "0.0.0.0");
      if (!srcOk) continue;
      if (r.ext) {
        const dstOk = r.dst === "any" || wildMatch(pkt.dst, r.dst, r.dwild || "0.0.0.0");
        if (!dstOk) continue;
        const proto = pkt.proto || "icmp";
        if (r.proto !== "ip" && r.proto !== proto && !(r.proto === "tcp" && (proto === "telnet" || proto === "ssh" || proto === "http"))) continue;
        if (r.port && r.proto === "tcp") {
          const port = { telnet: 23, ssh: 22, http: 80 }[proto];
          if (port !== r.port) continue;
        }
      }
      return r.action === "permit";
    }
    return false; // deny any implisit
  }

  // --- Kirim paket satu arah: dari perangkat src ke IP tujuan ---
  // Hasil: {ok, hops:[{dev, ip}], reason, at}
  function forward(srcId, dst, pkt) {
    const hops = [];
    const S = dev(srcId);
    if (ownsIp(srcId, dst)) return { ok: true, hops, at: srcId };
    // pilih antarmuka & next hop di sumber
    let cur = srcId, out, nh;
    if (S.type === "pc") {
      const e = l3Ifaces(srcId)[0];
      if (!e) return { ok: false, hops, reason: "noip" };
      if (portState(srcId, nicOf(srcId)) !== "up") return { ok: false, hops, reason: "nolink" };
      if (sameNet(dst, e.ip, e.mask)) nh = dst;
      else {
        if (!S.gw || !sameNet(S.gw, e.ip, e.mask)) return { ok: false, hops, reason: "nogw" };
        nh = S.gw;
      }
      out = e;
    } else if (S.type === "switch") {
      const e = l3Ifaces(srcId)[0];
      if (!e) return { ok: false, hops, reason: "noip" };
      if (sameNet(dst, e.ip, e.mask)) nh = dst;
      else { if (!S.gateway) return { ok: false, hops, reason: "nogw" }; nh = S.gateway; }
      out = e;
    } else {
      const rt = lookup(srcId, dst);
      if (!rt) return { ok: false, hops, reason: "noroute", at: srcId };
      out = l3Ifaces(srcId).find((e) => e.name === rt.iface);
      nh = nextHop(srcId, rt, out, dst);
    }
    for (let ttl = 0; ttl < 16; ttl++) {
      // ARP: cari next hop di segmen L2 antarmuka keluar
      const seg = computeRouting().segs[`${cur}|${out.name}`] || l2Segment(out);
      const tgt = seg.find((e) => e.ip === nh);
      if (!tgt) return { ok: false, hops, reason: cur === srcId && dev(cur).type === "pc" && nh !== dst ? "gwunreach" : "arp", at: cur };
      // ACL keluar di router
      const C = dev(cur);
      if (C.type === "router") {
        const acl = C.ifaces[out.name]?.aclOut;
        if (acl && !aclPermit(C, acl, pkt)) return { ok: false, hops, reason: "acl", at: cur, aclAt: `${cur} ${out.name} out` };
      }
      const N = dev(tgt.dev);
      // ACL masuk di router tujuan hop
      if (N.type === "router") {
        const acl = N.ifaces[tgt.name]?.aclIn;
        if (acl && !aclPermit(N, acl, pkt)) return { ok: false, hops, reason: "acl", at: tgt.dev, aclAt: `${tgt.dev} ${tgt.name} in` };
      }
      hops.push({ dev: tgt.dev, ip: tgt.ip });
      if (ownsIp(tgt.dev, dst)) return { ok: true, hops, at: tgt.dev };
      if (N.type !== "router") return { ok: false, hops, reason: "notrouter", at: tgt.dev };
      const rt = lookup(tgt.dev, dst);
      if (!rt) return { ok: false, hops, reason: "noroute", at: tgt.dev };
      cur = tgt.dev;
      out = l3Ifaces(cur).find((e) => e.name === rt.iface);
      if (!out) return { ok: false, hops, reason: "noroute", at: cur };
      nh = nextHop(cur, rt, out, dst);
    }
    return { ok: false, hops, reason: "ttl" };
  }
  // Rute statis ke exit-interface pada link point-to-point (serial): next hop = ujung seberang
  function nextHop(id, rt, out, dst) {
    if (rt.nh) return rt.nh;
    if (rt.type === "C" || !out) return dst;
    const seg = computeRouting().segs[`${id}|${out.name}`] || [];
    return seg.length === 1 ? seg[0].ip : dst;
  }
  const ownsIp = (id, ip) => l3Ifaces(id).some((e) => e.ip === ip);
  const ipOwner = (ip) => Object.keys(s.devices).find((id) => ownsIp(id, ip));
  const srcIpFor = (id, dst) => {
    const D = dev(id);
    if (D.type === "pc") return D.ip;
    if (D.type === "switch") return l3Ifaces(id)[0]?.ip;
    const rt = lookup(id, dst);
    return l3Ifaces(id).find((e) => e.name === rt?.iface)?.ip || l3Ifaces(id)[0]?.ip;
  };
  // Ping dua arah (pergi dan balasan)
  function ping(srcId, dst, proto = "icmp") {
    if (ip2n(dst) == null) return { ok: false, reason: "badip", hops: [] };
    const src = srcIpFor(srcId, dst);
    if (!src) return { ok: false, reason: "noip", hops: [] };
    const go = forward(srcId, dst, { src, dst, proto });
    if (!go.ok) return go;
    const back = forward(go.at, src, { src: dst, dst: src, proto: "reply" });
    if (!back.ok) return { ...back, ok: false, reason: back.reason === "acl" ? "acl" : "noreply", hops: go.hops, replyFail: back.reason, at: go.at };
    return { ok: true, hops: go.hops, at: go.at };
  }
  function record(entry) {
    s.pings.unshift({ ...entry, t: Date.now() });
    s.pings.length = Math.min(s.pings.length, 60);
  }

  // --- DHCP ---
  function dhcpRequest(pcId) {
    const P = dev(pcId);
    if (portState(pcId, nicOf(pcId)) !== "up") return { ok: false, reason: "nolink" };
    // Cari antarmuka router di segmen yang sama yang punya pool cocok
    const probe = { dev: pcId, name: nicOf(pcId), phys: nicOf(pcId), ip: "0.0.0.0", mask: "0.0.0.0", vlan: null };
    const seg = l2Segment(probe);
    for (const e of seg) {
      const R = dev(e.dev);
      if (R.type !== "router") continue;
      for (const [name, pool] of Object.entries(R.dhcpPools)) {
        if (!pool.net || !pool.mask || !sameNet(e.ip, pool.net, pool.mask)) continue;
        const key = `${e.dev}|${name}`;
        const leases = (s.leases[key] ||= {});
        // lepaskan sewa lama PC ini
        for (const [ip, who] of Object.entries(leases)) if (who === pcId) delete leases[ip];
        const base = ip2n(pool.net), size = 2 ** (32 - maskBits(pool.mask));
        const used = new Set(Object.values(s.devices).flatMap((d) => l3Ifaces(d.id).map((x) => x.ip)));
        for (let i = 1; i < size - 1; i++) {
          const ip = n2ip(base + i);
          const n = base + i;
          if (R.dhcpExcluded.some(([lo, hi]) => n >= ip2n(lo) && n <= ip2n(hi || lo))) continue;
          if (leases[ip] || (used.has(ip) && P.ip !== ip)) continue;
          leases[ip] = pcId;
          Object.assign(P, { ip, mask: pool.mask, gw: pool.gw || "", dns: pool.dns || "", dhcp: true });
          return { ok: true, ip, mask: pool.mask, gw: pool.gw, server: e.dev };
        }
        return { ok: false, reason: "full" };
      }
    }
    return { ok: false, reason: "noserver" };
  }

  // --- Telnet/SSH: apakah login jarak jauh diizinkan? ---
  function remoteCheck(srcId, ip, proto, user) {
    const p = ping(srcId, ip, proto);
    if (!p.ok) return { ok: false, reason: p.reason === "acl" ? "acl" : "unreach", ping: p };
    const id = ipOwner(ip);
    const D = dev(id);
    if (D.type === "pc") return { ok: false, reason: "refused" };
    const tr = D.vtyTransport;
    if (proto === "telnet" && !(tr === "all" || tr === "telnet")) return { ok: false, reason: "refused" };
    if (proto === "ssh" && !(tr === "all" || tr === "ssh")) return { ok: false, reason: "refused" };
    if (proto === "ssh" && (!D.rsa || D.vtyLogin !== "local")) return { ok: false, reason: "refused" };
    if (!D.vtyLogin) return { ok: false, reason: "nologin" };
    if (D.vtyLogin === "line" && !D.vtyPassword) return { ok: false, reason: "nopass" };
    if (D.vtyLogin === "local" && !Object.keys(D.users).length) return { ok: false, reason: "nouser" };
    if (proto === "ssh" && user && !D.users[user]) return { ok: false, reason: "baduser" };
    return { ok: true, dev: id };
  }

  // Konfigurasi yang disimpan (startup-config) = salinan konfigurasi saat ini
  const cfgSnapshot = (D) => JSON.stringify({ ...D, saved: undefined });

  const api = {
    get state() { return s; },
    INVENTORY, CABLES,
    dev, peerOf, portState, linkState, cableOk, l3Ifaces, l2Segment, ping, lookup, dhcpRequest, remoteCheck, ipOwner,
    routes: (r) => computeRouting().tables[r] || [],
    neighbors: (r, proto) => (computeRouting().adj[proto]?.[r] || []),
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    changed(ev) { emit(ev); },
    connect(a, b, cable) {
      if (a.dev === b.dev) return { ok: false, msg: "Tidak bisa menyambung perangkat ke dirinya sendiri." };
      if (linkAt(a.dev, a.port)) return { ok: false, msg: `${a.dev} ${a.port} sudah terpasang kabel.` };
      if (linkAt(b.dev, b.port)) return { ok: false, msg: `${b.dev} ${b.port} sudah terpasang kabel.` };
      const ka = portKind(a.port), kb = portKind(b.port);
      const want = cable === "console" ? "console" : cable === "serial" ? "serial" : "eth";
      if (ka !== want || kb !== want) return { ok: false, msg: `Kabel ${CABLES[cable].label} tidak bisa dicolokkan ke port ${ka !== want ? a.port : b.port}.` };
      s.links.push({ a: { dev: a.dev, port: a.port }, b: { dev: b.dev, port: b.port }, cable });
      const l = s.links[s.links.length - 1];
      emit({ type: "link" });
      return { ok: true, bad: !cableOk(l) };
    },
    assocOf, clientsOf,
    // Laptop: sambungkan ke SSID (seperti aplikasi PC Wireless di Packet Tracer)
    wifiConnect(id, ssid, pass) {
      const D = dev(id);
      D.wifi = { ssid: ssid.trim(), pass };
      const ap = assocOf(id);
      if (!ap) {
        const any = Object.values(s.devices).find((x) => x.type === "ap" && x.power && x.ssid && x.ssid === ssid.trim());
        emit({ type: "wifi" });
        return { ok: false, reason: any ? "auth" : "nossid" };
      }
      emit({ type: "wifi" });
      return { ok: true, ap };
    },
    wifiDisconnect(id) { dev(id).wifi = { ssid: "", pass: "" }; emit({ type: "wifi" }); },
    apConfig(id, cfg) { Object.assign(dev(id), cfg); emit({ type: "ap" }); },
    disconnect(d, p) {
      const l = linkAt(d, p);
      if (!l) return;
      s.links = s.links.filter((x) => x !== l);
      emit({ type: "link" });
    },
    record(entry) { record(entry); emit({ type: "ping" }); },
    pinged(from, to) {
      return s.pings.some((p) => p.from === from && p.to === to && p.ok && p.kind === "ping") && ping(from, to).ok;
    },
    did(kind, from, to) { return s.pings.some((p) => p.kind === kind && p.ok && (!from || p.from === from) && (!to || p.to === to)); },
    save(id) { const D = dev(id); D.saved = cfgSnapshot(D); emit({ type: "save" }); },
    isSaved(id) { const D = dev(id); return !!D.saved && D.saved === cfgSnapshot(D); },
    eraseStartup(id) { dev(id).saved = null; emit({ type: "save" }); },
    reset() { s = fresh(); emit({ type: "reset" }); },
  };
  // Helper untuk pengecekan langkah praktikum: s.$ (tidak ikut disimpan)
  Object.defineProperty(s, "$", { value: api, enumerable: false, configurable: true, writable: true });
  subs.add(() => Object.defineProperty(s, "$", { value: api, enumerable: false, configurable: true, writable: true }));
  return api;
}

// Network kelas A/B/C dari sebuah IP (untuk RIP "network")
export function classfulNet(ip) {
  const n = ip2n(ip);
  if (n == null) return null;
  const a = n >>> 24;
  const bits = a < 128 ? 8 : a < 192 ? 16 : 24;
  return n2ip((n & ((0xffffffff << (32 - bits)) >>> 0)) >>> 0);
}
