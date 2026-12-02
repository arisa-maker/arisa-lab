// Simulasi cloud bergaya AWS untuk praktikum (tanpa server sungguhan).
// Aturan dibuat mirip kenyataan agar mahasiswa belajar dari kesalahan,
// mis. volume EBS harus satu AZ dengan instans, SSH butuh port 22 dibuka.
// Status disimpan di localStorage browser pengunjung.
//
// Bagian "dc" adalah sisi penyedia (data center fisik di ruangan 3D);
// bagian lain adalah sisi pelanggan (layanan cloud).

import { defaultCables, analyze, plugError, portInfo, portName, peerMap } from "./hardware.js";

export const REGION = "ap-southeast-3";
export const AZS = [
  { id: "ap-southeast-3a", label: "ap-southeast-3a (ruangan ini)" },
  { id: "ap-southeast-3b", label: "ap-southeast-3b (data center lain)" },
];
export const MY_IP = "192.0.2.10/32";
export const RACKS = [
  { id: "CRAC-1", type: "support", role: "Pendingin CRAC" },
  { id: "CRAC-2", type: "support", role: "Pendingin CRAC" },
  { id: "NET-01", type: "network", role: "Switch spine (inti)" },
  { id: "NET-02", type: "network", role: "Router & firewall border (internet)" },
  { id: "CTRL-01", type: "controller", role: "Control plane & API" },
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `CMP-0${i}`, type: "compute", role: "Host EC2", vcpu: 16, ram: 32 })),
  ...[1, 2, 3].map((i) => ({ id: `STO-0${i}`, type: "storage", role: "Node EBS/S3" })),
];
export const BASE_AMIS = [
  { id: "ami-0al2023", name: "Amazon Linux 2023", os: "linux", user: "ec2-user" },
  { id: "ami-0ubuntu24", name: "Ubuntu Server 24.04", os: "linux", user: "ubuntu" },
  { id: "ami-0win2022", name: "Windows Server 2022", os: "windows", user: "Administrator" },
];
export const TYPES = {
  "t2.micro": { vcpu: 1, ram: 1, price: 0.0146 },
  "t3.small": { vcpu: 2, ram: 2, price: 0.0264 },
  "t3.medium": { vcpu: 2, ram: 4, price: 0.0528 },
};
export const POLICIES = ["AmazonEC2FullAccess", "AmazonS3ReadOnlyAccess", "AmazonVPCFullAccess", "AdministratorAccess"];
export const SAMPLE_FILES = [
  { key: "index.html", size: 2 },
  { key: "logo-kampus.png", size: 48 },
  { key: "modul-praktikum.pdf", size: 820 },
];

const fresh = () => ({
  dc: Object.fromEntries(RACKS.map((r) => [r.id, false])),
  cables: defaultCables(),
  iam: { rootMfa: false, users: [], groups: [] },
  vpcs: [],
  subnets: [],
  keys: [],
  sgs: [],
  instances: [],
  volumes: [],
  eips: [],
  buckets: [],
  amis: [],
  asg: null,
  alarm: null,
  flags: {},
  log: [],
  n: 0,
});

const hex = (n, len = 8) => Array.from({ length: len }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
const NAME = /^[a-zA-Z0-9][a-zA-Z0-9-_.]{1,40}$/;

export function cidr(c) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(String(c).trim());
  if (!m) return null;
  const o = m.slice(1, 5).map(Number), bits = Number(m[5]);
  if (o.some((x) => x > 255) || bits > 32) return null;
  const n = ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return { o, bits, base: (n & mask) >>> 0, mask };
}
const inside = (inner, outer) => inner.bits >= outer.bits && ((inner.base & outer.mask) >>> 0) === outer.base;

export function createCloud(key) {
  let s;
  try { s = { ...fresh(), ...JSON.parse(localStorage.getItem(key)) }; } catch { s = fresh(); }
  if (!s.dc || !s.iam) s = fresh();
  if (!Array.isArray(s.cables)) s.cables = defaultCables();
  const subs = new Set();
  const timers = new Set();
  const save = () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} };
  const emit = (ev = {}) => { save(); subs.forEach((f) => f(s, ev)); };
  const log = (text, level = "info") => {
    s.log.unshift({ t: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), text, level });
    s.log = s.log.slice(0, 80);
  };
  const fail = (msg) => { log(msg, "error"); emit({ type: "error", msg }); return { ok: false, msg }; };
  const ok = (msg, ev = {}) => { log(msg); emit({ type: "ok", msg, ...ev }); return { ok: true, msg }; };
  const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const id = (p) => `${p}-${hex()}`;

  // ---------- Bantuan ----------
  const on = (r) => !!s.dc[r];
  const net = () => analyze(s.cables, s.dc);
  const regionUp = () => on("CTRL-01") && on("NET-01");
  const needRegion = () => {
    if (!regionUp()) return "Layanan Region tidak merespons: control plane CTRL-01 atau spine NET-01 di data center masih mati (lihat menu Data Center).";
    const n = net();
    if (!n.racks["CTRL-01"].fabric) return "Layanan Region tidak merespons: switch leaf rak CTRL-01 tidak punya kabel uplink ke spine. Periksa port Et49/Et50 di rak CTRL-01.";
    if (!n.quorum) return `Layanan Region tidak merespons: kuorum controller hilang (${n.ctrlUp} dari 3 tersambung). Pasang lagi kabel NIC controller di rak CTRL-01.`;
    return null;
  };
  const hostLinked = (h) => h === "AZ-B" || !!net().racks[h]?.fabric;
  const storageUp = () => { const n = net(); return RACKS.filter((r) => r.type === "storage" && on(r.id) && n.racks[r.id].fabric).map((r) => r.id); };
  const needInternet = () => (net().internet ? null : "Jalur internet data center putus: periksa kabel ODF ISP → router MX204 → firewall → spine di rak NET-02.");
  const vpcOf = (subnetId) => s.vpcs.find((v) => v.id === s.subnets.find((x) => x.id === subnetId)?.vpc);
  const isPublicSubnet = (subnetId) => {
    const v = vpcOf(subnetId);
    return !!(v && v.igw && v.routes.some((r) => r.dest === "0.0.0.0/0" && r.target === v.igw));
  };
  const inst = (x) => s.instances.find((i) => i.id === x || i.name === x);
  const allAmis = () => [...BASE_AMIS, ...s.amis];
  const hostLoad = (h) => s.instances.filter((i) => i.host === h && i.state !== "stopped" && i.state !== "terminated").length;
  const pubIp = () => `203.0.113.${20 + (s.n++ % 200)}`;
  const findSg = (x) => s.sgs.find((g) => g.id === x || g.name === x);
  const sgAllows = (i, port, src) => {
    const g = findSg(i.sg);
    return !!g?.rules.some((r) => r.port === port && (r.src === "0.0.0.0/0" || r.src === src));
  };
  const reach = (i) => i.state === "running" && (i.eip || i.publicIp) && isPublicSubnet(i.subnet);

  function pickHost(az) {
    if (az !== "ap-southeast-3a") return { host: "AZ-B", az };
    const n = net();
    const hosts = RACKS.filter((r) => r.type === "compute" && on(r.id) && n.racks[r.id].fabric).sort((a, b) => hostLoad(a.id) - hostLoad(b.id) || a.id.localeCompare(b.id));
    return hosts.length ? { host: hosts[0].id, az } : null;
  }

  const api = {
    get state() { return s; },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    reset() { timers.forEach(clearTimeout); timers.clear(); s = fresh(); log("Lab direset: semua rak mati dan semua sumber daya dihapus."); emit({ type: "reset" }); },
    allAmis, isPublicSubnet, inst, vpcOf, hostLoad, findSg, net, hostLinked,

    // ---------- Kabel & port (lapisan fisik) ----------
    unplug(port) {
      const peers = peerMap(s.cables);
      const other = peers.get(port);
      if (!other) return fail(`${portName(port)} memang tidak terpasang kabel.`);
      const rack = portInfo(port)?.dev.rack;
      const before = net();
      s.cables = s.cables.filter(([a, b]) => a !== port && b !== port);
      const after = net();
      for (const [r, x] of Object.entries(after.racks)) {
        const was = before.racks[r];
        if (!on(r) || !was.fabric) continue;
        if (was.redundant && x.fabric && !x.redundant) s.flags.sawRedundancy = true;
        if (!x.fabric) s.flags.sawIsolation = true;
      }
      const lost = Object.entries(after.racks).filter(([r, x]) => before.racks[r].fabric && !x.fabric).map(([r]) => r);
      let msg = `Kabel dicabut: ${portName(port)} ⇄ ${portName(other)}.`;
      if (lost.length) msg += ` ⚠ ${lost.join(", ")} kini terputus dari spine.`;
      else if (before.internet && !after.internet) msg += " ⚠ Jalur internet data center putus.";
      else if (before.quorum && !after.quorum) msg += " ⚠ Kuorum controller hilang, API Region berhenti.";
      else if (Object.entries(after.racks).some(([r, x]) => before.racks[r].redundant && x.fabric && !x.redundant)) msg += " Rak masih online lewat spine lainnya (redundansi bekerja).";
      log(msg, lost.length ? "error" : "info");
      emit({ type: "cable", msg, flow: rack ? [rack] : null });
      return { ok: true, msg };
    },
    plug(a, b) {
      const err = plugError(s.cables, a, b);
      if (err) return fail(err);
      const before = net();
      s.cables.push([a, b]);
      const after = net();
      const back = Object.entries(after.racks).filter(([r, x]) => on(r) && !before.racks[r].fabric && x.fabric).map(([r]) => r);
      const A = portInfo(a), B = portInfo(b);
      const speed = A.port.media !== B.port.media && A.media.group === "sfp" ? " Link naik di 10G (kecepatan mengikuti port yang lebih lambat)." : "";
      let msg = `Kabel dipasang: ${portName(a)} ⇄ ${portName(b)}. Lampu link menyala.${speed}`;
      if (back.length) msg += ` ✓ ${back.join(", ")} tersambung lagi ke spine.`;
      if (!before.internet && after.internet) msg += " ✓ Jalur internet pulih.";
      if (!before.quorum && after.quorum) msg += " ✓ Kuorum controller pulih.";
      return ok(msg, { type: "cable", flow: [A.dev.rack, B.dev.rack].filter((x, i, l) => l.indexOf(x) === i) });
    },
    resetCables() {
      s.cables = defaultCables();
      return ok("Semua kabel dikembalikan ke susunan standar.", { type: "cable" });
    },

    // ---------- Data center (sisi penyedia) ----------
    power(rack, want) {
      const r = RACKS.find((x) => x.id === rack);
      if (!r) return fail(`Rak ${rack} tidak dikenal.`);
      if (want) {
        if (r.type !== "support" && rack !== "NET-01" && !on("NET-01")) return fail(`${rack} menyala tetapi switch Top-of-Rack-nya tidak menemukan spine. Nyalakan NET-01 dulu.`);
        if ((r.type === "compute" || r.type === "storage") && !on("CRAC-1") && !on("CRAC-2"))
          return fail(`Peringatan suhu! Tanpa pendingin, suhu ruang akan melewati 35 °C dan ${rack} bisa rusak. Nyalakan unit CRAC dulu.`);
        s.dc[rack] = true;
        return ok(`${rack} (${r.role}) menyala.`, { type: "power", id: rack });
      }
      if (s.instances.some((i) => i.host === rack && i.state === "running")) return fail(`${rack} masih menjalankan instans pelanggan. Hentikan instansnya dulu.`);
      if (r.type === "support" && RACKS.filter((x) => x.type === "support" && x.id !== rack).every((x) => !on(x.id)) && RACKS.some((x) => (x.type === "compute" || x.type === "storage") && on(x.id)))
        return fail("Ini pendingin terakhir yang menyala. Mematikannya akan membuat server kepanasan.");
      s.dc[rack] = false;
      return ok(`${rack} dimatikan.`, { type: "power", id: rack });
    },
    powerAll(type) {
      const list = RACKS.filter((r) => r.type === type && !on(r.id));
      for (const r of list) { const res = api.power(r.id, true); if (!res.ok) return res; }
      return { ok: true };
    },

    // ---------- IAM ----------
    enableMfa(code, expected) {
      if (String(code).replace(/\D/g, "") !== String(expected)) return fail(`Kode MFA salah. Ketik 6 angka yang tampil di kotak 📱 (${expected}), bukan kode dari aplikasi di ponselmu.`);
      s.iam.rootMfa = true;
      return ok("MFA virtual aktif untuk akun root. Login root sekarang butuh kode dari ponsel.", { type: "iam" });
    },
    createGroup(name, policy) {
      name = name.trim();
      if (!NAME.test(name)) return fail("Nama grup tidak valid.");
      if (s.iam.groups.some((g) => g.name === name)) return fail(`Grup ${name} sudah ada.`);
      s.iam.groups.push({ name, policies: policy ? [policy] : [] });
      return ok(`Grup ${name} dibuat${policy ? ` dengan policy ${policy}` : ""}.`, { type: "iam", flow: ["CTRL-01"] });
    },
    attachPolicy(group, policy) {
      const g = s.iam.groups.find((x) => x.name === group);
      if (!g) return fail("Grup tidak ditemukan.");
      if (g.policies.includes(policy)) return fail("Policy itu sudah terpasang.");
      g.policies.push(policy);
      return ok(`Policy ${policy} dipasang ke grup ${group}.`, { type: "iam" });
    },
    createUser(name, group) {
      name = name.trim();
      if (!NAME.test(name)) return fail("Nama user tidak valid.");
      if (s.iam.users.some((u) => u.name === name)) return fail(`User ${name} sudah ada.`);
      if (group && !s.iam.groups.some((g) => g.name === group)) return fail("Grup tidak ditemukan.");
      s.iam.users.push({ name, groups: group ? [group] : [] });
      return ok(`User IAM ${name} dibuat${group ? ` dan masuk grup ${group}` : ""}.`, { type: "iam" });
    },

    // ---------- VPC ----------
    createVpc(name, block) {
      const e = needRegion(); if (e) return fail(e);
      const c = cidr(block);
      if (!c || c.bits < 16 || c.bits > 28) return fail(`CIDR "${block}" tidak valid. VPC memakai prefiks /16 sampai /28, mis. 10.0.0.0/16.`);
      if (!NAME.test(name.trim())) return fail("Isi nama VPC.");
      const v = { id: id("vpc"), name: name.trim(), cidr: block.trim(), igw: null, routes: [{ dest: block.trim(), target: "local" }] };
      s.vpcs.push(v);
      return ok(`VPC ${v.name} (${v.id}) dibuat dengan CIDR ${v.cidr}.`, { type: "vpc", flow: ["CTRL-01", "NET-01"] });
    },
    createSubnet(vpcId, name, block, az) {
      const v = s.vpcs.find((x) => x.id === vpcId);
      if (!v) return fail("Pilih VPC dulu.");
      const c = cidr(block), vc = cidr(v.cidr);
      if (!c) return fail(`CIDR subnet "${block}" tidak valid.`);
      if (!inside(c, vc)) return fail(`${block} berada di luar rentang VPC ${v.cidr}. Contoh yang benar: 10.0.1.0/24.`);
      if (s.subnets.some((x) => x.vpc === v.id && x.cidr === block.trim())) return fail("Subnet dengan CIDR itu sudah ada.");
      const sn = { id: id("subnet"), name: name.trim() || block, vpc: v.id, cidr: block.trim(), az };
      s.subnets.push(sn);
      return ok(`Subnet ${sn.name} (${sn.cidr}) dibuat di ${az}.`, { type: "vpc" });
    },
    createIgw(vpcId) {
      const v = s.vpcs.find((x) => x.id === vpcId);
      if (!v) return fail("Pilih VPC.");
      if (v.igw) return fail(`${v.name} sudah punya Internet Gateway.`);
      if (!on("NET-02")) return fail("Router border NET-02 (jalur internet) di data center masih mati.");
      { const e = needInternet(); if (e) return fail(e); }
      v.igw = id("igw");
      return ok(`Internet Gateway ${v.igw} dibuat dan dipasang ke ${v.name}.`, { type: "vpc", flow: ["NET-02", "NET-01"] });
    },
    addRoute(vpcId, dest, target) {
      const v = s.vpcs.find((x) => x.id === vpcId);
      if (!v) return fail("Pilih VPC.");
      if (!cidr(dest)) return fail("Tujuan rute harus CIDR, mis. 0.0.0.0/0 (semua alamat internet).");
      if (target !== v.igw) return fail("Target rute ke internet harus Internet Gateway milik VPC ini. Buat IGW dulu.");
      if (v.routes.some((r) => r.dest === dest.trim())) return fail("Rute ke tujuan itu sudah ada.");
      v.routes.push({ dest: dest.trim(), target });
      return ok(`Rute ${dest.trim()} → ${target} ditambahkan. Subnet di ${v.name} kini bisa ke internet (subnet publik).`, { type: "vpc" });
    },

    // ---------- EC2 ----------
    createKey(name) {
      name = name.trim();
      if (!NAME.test(name)) return fail("Isi nama key pair.");
      if (s.keys.some((k) => k.name === name)) return fail(`Key pair ${name} sudah ada.`);
      s.keys.push({ name, fp: Array.from({ length: 8 }, () => hex(0, 2)).join(":") });
      return ok(`Key pair ${name} dibuat. File ${name}.pem terunduh. Simpan baik-baik, AWS tidak menyimpan salinannya.`, { type: "key" });
    },
    createSg(name, vpcId) {
      name = name.trim();
      if (!NAME.test(name)) return fail("Isi nama security group.");
      if (!s.vpcs.some((v) => v.id === vpcId)) return fail("Pilih VPC.");
      if (s.sgs.some((g) => g.name === name && g.vpc === vpcId)) return fail(`Security group ${name} sudah ada.`);
      s.sgs.push({ id: id("sg"), name, vpc: vpcId, rules: [] });
      return ok(`Security group ${name} dibuat. Semua lalu lintas masuk ditolak sampai kamu menambah aturan.`, { type: "sg" });
    },
    addRule(sgId, port, src) {
      const g = findSg(sgId);
      port = Number(port);
      if (!g) return fail("Pilih security group.");
      if (!(port >= 1 && port <= 65535)) return fail("Port 1–65535 (SSH 22, HTTP 80, HTTPS 443).");
      if (!cidr(src)) return fail("Sumber harus CIDR, mis. 0.0.0.0/0 atau IP saya.");
      if (g.rules.some((r) => r.port === port && r.src === src)) return fail("Aturan itu sudah ada.");
      g.rules.push({ proto: "tcp", port, src });
      return ok(`Aturan masuk ditambahkan ke ${g.name}: TCP ${port} dari ${src}.`, { type: "sg" });
    },
    removeRule(sgId, i) {
      const g = findSg(sgId);
      g?.rules.splice(i, 1);
      return ok("Aturan dihapus.", { type: "sg" });
    },

    launch({ name, ami, type, subnet, key, sg, publicIp = true, fromAsg = false }) {
      const e = needRegion(); if (e) return fail(e);
      name = (name || "").trim();
      if (!name) return fail("Beri nama instans.");
      if (!fromAsg && s.instances.some((i) => i.name === name && i.state !== "terminated")) return fail(`Instans ${name} sudah ada.`);
      const image = allAmis().find((a) => a.id === ami);
      if (!image) return fail("Pilih AMI.");
      if (!TYPES[type]) return fail("Pilih tipe instans.");
      const sn = s.subnets.find((x) => x.id === subnet);
      if (!sn) return fail("Pilih subnet. Buat VPC dan subnet dulu di menu VPC.");
      const g = findSg(sg);
      if (!g) return fail("Pilih security group.");
      if (g.vpc !== sn.vpc) return fail("Security group harus berada di VPC yang sama dengan subnet.");
      if (!fromAsg && !key) return fail("Pilih key pair. Tanpa key pair kamu tidak bisa login SSH ke instans.");
      const place = pickHost(sn.az);
      if (!place) return fail("Insufficient capacity: tidak ada host compute yang menyala di AZ ini. Cek menu Data Center.");
      const c = cidr(sn.cidr);
      const used = s.instances.filter((i) => i.subnet === subnet).length;
      const priv = `${c.o[0]}.${c.o[1]}.${c.o[2]}.${10 + used}`;
      const i = {
        id: id("i"), name, ami, os: image.os, user: image.user, type, subnet, az: sn.az, key: key || null, sg: g.id,
        host: place.host, state: "pending", privateIp: priv, publicIp: null, autoPublic: !!publicIp, eip: null, asg: fromAsg || null,
        sys: structuredClone(image.sys || { httpd: { installed: false, running: false, enabled: false }, page: null }), disks: {},
      };
      s.instances.push(i);
      log(`Permintaan RunInstances diterima control plane. Penempatan: ${place.host === "AZ-B" ? "data center lain di ap-southeast-3b" : `host ${place.host}`}.`);
      const r = ok(`Instans ${name} (${i.id}) sedang dibuat dari ${image.name}, tipe ${type}.`, { type: "launch", flow: place.host === "AZ-B" ? ["CTRL-01", "NET-01"] : ["CTRL-01", place.host] });
      later(3200, () => api._boot(i.id));
      return r;
    },
    _boot(iid) {
      const i = inst(iid);
      if (!i || i.state !== "pending") return;
      i.state = "running";
      if (i.autoPublic && isPublicSubnet(i.subnet) && !i.eip) i.publicIp = pubIp();
      if (i.sys.httpd.enabled) i.sys.httpd.running = true;
      ok(`Instans ${i.name} running. IP privat ${i.privateIp}${i.eip ? `, Elastic IP ${i.eip}` : i.publicIp ? `, IP publik ${i.publicIp}` : ", tanpa IP publik"}.`, { type: "running", id: i.host });
    },
    stop(iid) {
      const i = inst(iid);
      if (!i || i.state !== "running") return fail("Hanya instans yang running bisa dihentikan.");
      i.state = "stopping";
      emit({ type: "stopping" });
      later(1800, () => {
        i.state = "stopped";
        i.sys.httpd.running = false;
        const lost = i.publicIp;
        i.publicIp = null;
        ok(`Instans ${i.name} stopped.${lost ? ` IP publik ${lost} dilepas.` : ""}${i.eip ? ` Elastic IP ${i.eip} tetap melekat.` : ""}`, { type: "stopped" });
      });
      return { ok: true };
    },
    start(iid) {
      const i = inst(iid);
      if (!i || i.state !== "stopped") return fail("Hanya instans yang stopped bisa dijalankan.");
      const place = pickHost(i.az);
      if (!place) return fail("Tidak ada host compute yang menyala.");
      i.host = place.host;
      i.state = "pending";
      i.restarted = true;
      ok(`Instans ${i.name} dinyalakan kembali di ${place.host}.`, { type: "launch", flow: ["CTRL-01", place.host] });
      later(2500, () => {
        api._boot(i.id);
        if (i.eip) { s.flags.eipKept = true; save(); emit({ type: "flag" }); }
      });
      return { ok: true };
    },
    terminate(iid) {
      const i = inst(iid);
      if (!i) return fail("Instans tidak ditemukan.");
      i.state = "terminated";
      s.volumes.forEach((v) => { if (v.attached === i.id) v.attached = null; });
      s.eips.forEach((e) => { if (e.instance === i.id) e.instance = null; });
      i.eip = null;
      i.publicIp = null;
      return ok(`Instans ${i.name} di-terminate (dihapus permanen).`, { type: "terminated" });
    },

    allocateEip() {
      const e = needRegion(); if (e) return fail(e);
      const ip = `198.51.100.${30 + s.eips.length}`;
      s.eips.push({ ip, instance: null });
      return ok(`Elastic IP ${ip} dialokasikan ke akunmu. (Dikenai biaya bila tidak dipakai.)`, { type: "eip" });
    },
    associateEip(ip, iid) {
      const e = s.eips.find((x) => x.ip === ip);
      const i = inst(iid);
      if (!e || !i) return fail("Pilih Elastic IP dan instans.");
      if (!isPublicSubnet(i.subnet)) return fail(`${i.name} ada di subnet tanpa rute ke Internet Gateway, Elastic IP tidak akan bisa diakses.`);
      s.eips.forEach((x) => { if (x.instance === i.id) x.instance = null; });
      e.instance = i.id;
      i.eip = ip;
      i.publicIp = null;
      return ok(`Elastic IP ${ip} dikaitkan ke ${i.name}. IP ini tidak berubah walau instans di-stop/start.`, { type: "eip", flow: ["NET-02", "NET-01", i.host] });
    },

    createVolume(name, size, az) {
      const e = needRegion(); if (e) return fail(e);
      size = Number(size);
      if (!(size >= 1 && size <= 1000)) return fail("Ukuran volume 1–1000 GiB.");
      const up = storageUp();
      const sto = RACKS.filter((r) => up.includes(r.id));
      if (az === "ap-southeast-3a" && !sto.length) return fail("Tidak ada node storage yang menyala dan tersambung ke spine di AZ ini.");
      const node = az === "ap-southeast-3a" ? sto[s.volumes.length % sto.length].id : "AZ-B";
      const v = { id: id("vol"), name: name.trim() || "volume", size, az, node, attached: null, device: null };
      s.volumes.push(v);
      return ok(`Volume EBS ${v.name} ${size} GiB dibuat di ${az}${node !== "AZ-B" ? ` (node ${node})` : ""}.`, { type: "volume", flow: node !== "AZ-B" ? ["CTRL-01", node] : null });
    },
    attachVolume(vid, iid) {
      const v = s.volumes.find((x) => x.id === vid);
      const i = inst(iid);
      if (!v || !i) return fail("Pilih volume dan instans.");
      if (v.attached) return fail("Volume sudah terpasang.");
      if (i.state === "terminated") return fail("Instans sudah dihapus.");
      if (v.az !== i.az) return fail(`Gagal: volume ada di ${v.az}, sedangkan ${i.name} di ${i.az}. Volume EBS hanya bisa dipasang ke instans di AZ yang sama.`);
      v.attached = i.id;
      v.device = "/dev/xvdf";
      i.disks.xvdf = { size: v.size, fs: null, mount: null };
      return ok(`Volume ${v.name} dipasang ke ${i.name} sebagai /dev/xvdf.`, { type: "attach", flow: [i.host, "NET-01", v.node].filter((x) => x !== "AZ-B") });
    },

    createAmi(iid, name) {
      const i = inst(iid);
      if (!i || i.state === "terminated") return fail("Pilih instans.");
      if (!NAME.test((name || "").trim())) return fail("Isi nama AMI.");
      const base = allAmis().find((a) => a.id === i.ami);
      const a = { id: `ami-${hex()}`, name: name.trim(), os: i.os, user: i.user, from: i.name, sys: structuredClone(i.sys) };
      s.amis.push(a);
      return ok(`AMI ${a.name} (${a.id}) dibuat dari ${i.name} (${base?.name}). Isi disk, termasuk Apache dan halaman web, ikut tersalin.`, { type: "ami", flow: [i.host, "NET-01", "STO-01"] });
    },

    // ---------- S3 ----------
    createBucket(name) {
      const e = needRegion(); if (e) return fail(e);
      name = name.trim();
      if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(name)) return fail("Nama bucket: 3–63 karakter, huruf kecil, angka, titik, atau minus.");
      if (["test", "bucket", "data", "website", "backup", "kampus", "mahasiswa"].includes(name)) return fail(`Nama ${name} sudah dipakai akun lain di seluruh dunia. Nama bucket harus unik global, coba tambahkan nama atau NIM.`);
      if (s.buckets.some((b) => b.name === name)) return fail("Bucket itu sudah ada.");
      if (storageUp().length < 2) return fail("S3 menolak permintaan: objek harus disalin ke minimal 2 rak storage, tetapi kurang dari 2 rak storage yang menyala dan tersambung ke spine.");
      s.buckets.push({ name, objects: [], website: false, public: false });
      return ok(`Bucket ${name} dibuat di ${REGION}.`, { type: "s3", flow: ["CTRL-01", "STO-02"] });
    },
    upload(bucket, file) {
      const b = s.buckets.find((x) => x.name === bucket);
      const f = SAMPLE_FILES.find((x) => x.key === file);
      if (!b || !f) return fail("Pilih bucket dan file.");
      if (storageUp().length < 2) return fail("Unggahan gagal: kurang dari 2 rak storage yang tersambung, objek tidak bisa direplikasi.");
      if (!b.objects.some((o) => o.key === f.key)) b.objects.push({ ...f });
      return ok(`${f.key} (${f.size} KB) diunggah ke s3://${bucket}/ dan disimpan di beberapa node storage.`, { type: "s3", flow: ["NET-02", "NET-01", "STO-01", "STO-02", "STO-03"] });
    },
    setWebsite(bucket, on_) {
      const b = s.buckets.find((x) => x.name === bucket);
      if (!b) return fail("Bucket tidak ditemukan.");
      b.website = on_;
      return ok(`Static website hosting ${on_ ? "diaktifkan" : "dimatikan"} untuk ${bucket}.`, { type: "s3" });
    },
    setPublic(bucket, on_) {
      const b = s.buckets.find((x) => x.name === bucket);
      if (!b) return fail("Bucket tidak ditemukan.");
      b.public = on_;
      return ok(on_ ? `Block Public Access dimatikan dan bucket policy baca-publik dipasang untuk ${bucket}.` : `Akses publik ${bucket} ditutup.`, { type: "s3" });
    },

    // ---------- Auto Scaling & CloudWatch ----------
    createAsg({ name, ami, type, subnet, sg, min, desired, max }) {
      [min, desired, max] = [min, desired, max].map(Number);
      if (s.asg) return fail("Praktikum ini memakai satu Auto Scaling group. Hapus yang lama dulu.");
      if (!s.amis.some((a) => a.id === ami)) return fail("Pilih AMI buatanmu (buat dulu di menu AMI).");
      if (!(min >= 0 && min <= desired && desired <= max && max <= 6)) return fail("Kapasitas harus memenuhi minimum ≤ diinginkan ≤ maksimum (maks 6).");
      if (!s.subnets.some((x) => x.id === subnet)) return fail("Pilih subnet.");
      if (!findSg(sg)) return fail("Pilih security group.");
      s.asg = { name: name.trim() || "asg", ami, type, subnet, sg, min, desired, max, cpu: 25, history: [] };
      const r = ok(`Auto Scaling group ${s.asg.name} dibuat: min ${min}, diinginkan ${desired}, maks ${max}.`, { type: "asg" });
      api._reconcile();
      return r;
    },
    deleteAsg() {
      if (!s.asg) return fail("Tidak ada Auto Scaling group.");
      s.instances.filter((i) => i.asg && i.state !== "terminated").forEach((i) => (i.state = "terminated"));
      s.asg = null;
      return ok("Auto Scaling group dan instansnya dihapus.", { type: "asg" });
    },
    _reconcile() {
      const a = s.asg;
      if (!a) return;
      const live = s.instances.filter((i) => i.asg === a.name && i.state !== "terminated");
      for (let k = live.length; k < a.desired; k++) api.launch({ name: `${a.name}-${k + 1}`, ami: a.ami, type: a.type, subnet: a.subnet, sg: a.sg, fromAsg: a.name });
      for (let k = live.length; k > a.desired; k--) {
        const victim = live[k - 1];
        victim.state = "terminated";
        ok(`Scale in: ${victim.name} dihentikan karena beban turun.`, { type: "terminated" });
      }
    },
    createAlarm(threshold, add) {
      if (!s.asg) return fail("Buat Auto Scaling group dulu.");
      threshold = Number(threshold);
      if (!(threshold > 0 && threshold < 100)) return fail("Ambang CPU 1–99%.");
      s.alarm = { metric: "CPUUtilization", threshold, add: Number(add) || 1, state: "OK" };
      return ok(`Alarm CloudWatch dibuat: bila rata-rata CPU ${s.asg.name} > ${threshold}%, tambah ${s.alarm.add} instans.`, { type: "alarm" });
    },
    simulateLoad(high) {
      if (!s.asg) return fail("Buat Auto Scaling group dulu.");
      const a = s.asg;
      a.cpu = high ? 92 : 18;
      log(high ? "Pengunjung melonjak! CPU rata-rata naik ke 92%." : "Pengunjung kembali normal. CPU rata-rata 18%.");
      emit({ type: "load" });
      later(2200, () => {
        if (!s.alarm) { ok("Tidak ada alarm CloudWatch, jadi Auto Scaling tidak bereaksi.", { type: "alarm" }); return; }
        if (high && a.cpu > s.alarm.threshold) {
          s.alarm.state = "ALARM";
          const before = a.desired;
          a.desired = Math.min(a.max, a.desired + s.alarm.add);
          if (a.desired > before) { s.flags.scaledOut = true; ok(`Alarm ${s.alarm.metric} > ${s.alarm.threshold}% berbunyi. Scale out: kapasitas ${before} → ${a.desired}.`, { type: "alarm" }); }
          else ok(`Alarm berbunyi, tetapi kapasitas sudah maksimum (${a.max}).`, { type: "alarm" });
        } else {
          s.alarm.state = "OK";
          const before = a.desired;
          a.desired = Math.max(a.min, a.desired - 1);
          ok(before !== a.desired ? `Beban rendah. Scale in: kapasitas ${before} → ${a.desired}.` : "Beban rendah, kapasitas sudah minimum.", { type: "alarm" });
        }
        api._reconcile();
      });
      return { ok: true };
    },

    // ---------- Browser (akses dari internet) ----------
    browse(url) {
      url = String(url).trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
      if (!url) return { ok: false, page: "error", msg: "Ketik alamat, mis. IP publik instans." };
      const b = s.buckets.find((x) => url === `${x.name}.s3-website.${REGION}.amazonaws.com`);
      if (b) {
        if (!b.website) return api._page(false, "404 Not Found", "Static website hosting belum diaktifkan pada bucket ini.");
        if (!b.public) return api._page(false, "403 Forbidden", "Bucket masih privat. Matikan Block Public Access dan pasang policy baca-publik.");
        if (!b.objects.some((o) => o.key === "index.html")) return api._page(false, "404 Not Found", "index.html belum diunggah ke bucket.");
        if (needInternet()) return api._page(false, "Waktu habis", needInternet());
        if (!storageUp().length) return api._page(false, "503 Service Unavailable", "Tidak ada rak storage yang tersambung ke jaringan.");
        s.flags.s3Ok = true;
        log(`Situs statis ${b.name} berhasil dibuka dari internet.`);
        emit({ type: "flag", flow: ["NET-02", "NET-01", "STO-02"] });
        return { ok: true, page: "s3", bucket: b.name };
      }
      const i = s.instances.find((x) => x.state !== "terminated" && (x.publicIp === url || x.eip === url));
      if (!i) {
        const priv = s.instances.find((x) => x.privateIp === url);
        if (priv) return api._page(false, "Tidak bisa dijangkau", `${url} adalah IP privat di dalam VPC. Dari internet, gunakan IP publik atau Elastic IP.`);
        return api._page(false, "Tidak bisa dijangkau", `Tidak ada server di ${url}. Periksa kembali IP publik instans di menu EC2.`);
      }
      if (i.state !== "running") return api._page(false, "Waktu habis", `Instans ${i.name} tidak sedang running.`);
      if (needInternet()) return api._page(false, "Waktu habis", needInternet());
      if (!hostLinked(i.host)) return api._page(false, "Waktu habis", `Host fisik ${i.host} tempat ${i.name} berjalan terputus dari spine (kabel uplink leaf dicabut). Instans gagal pemeriksaan status.`);
      if (!sgAllows(i, 80, "0.0.0.0/0")) return api._page(false, "Waktu habis (timeout)", `Security group ${findSg(i.sg)?.name} belum mengizinkan HTTP port 80 dari 0.0.0.0/0.`);
      if (!i.sys.httpd.running) return api._page(false, "Koneksi ditolak", `Port 80 terbuka, tetapi belum ada web server yang berjalan di ${i.name}. Pasang dan jalankan Apache (httpd).`);
      s.flags.webOk = true;
      log(`http://${url} berhasil dibuka: web server di ${i.name} merespons 200 OK.`);
      emit({ type: "flag", flow: ["NET-02", "NET-01", i.host].filter((x) => x !== "AZ-B") });
      return { ok: true, page: "web", instance: i };
    },
    _page(okk, title, msg) { return { ok: okk, page: "error", title, msg }; },

    // ---------- SSH ----------
    ssh(iid, keyName) {
      const i = inst(iid);
      if (!i || i.state !== "running") return { ok: false, msg: "Instans belum running." };
      if (i.os === "windows") return { ok: false, msg: "Instans Windows diakses dengan RDP, bukan SSH. Praktikum ini memakai Linux." };
      if (!i.eip && !i.publicIp) return { ok: false, msg: "ssh: connect to host: Network is unreachable. Instans tidak punya IP publik (cek subnet publik / Elastic IP)." };
      if (!reach(i)) return { ok: false, msg: "ssh: Connection timed out. Subnet instans tidak punya rute ke Internet Gateway." };
      if (needInternet()) return { ok: false, msg: `ssh: Connection timed out. ${needInternet()}` };
      if (!hostLinked(i.host)) return { ok: false, msg: `ssh: Connection timed out. Host ${i.host} terputus dari spine (cek kabel uplink leaf di rak ${i.host}).` };
      if (!sgAllows(i, 22, MY_IP)) return { ok: false, msg: `ssh: Connection timed out. Security group belum mengizinkan SSH (port 22) dari IP kamu (${MY_IP}).` };
      if (!i.key || keyName !== i.key) return { ok: false, msg: `Permission denied (publickey). Instans ini memakai key pair "${i.key || "-"}".` };
      s.flags.sshOk = true;
      log(`SSH ke ${i.name} (${i.user}@${i.eip || i.publicIp}) berhasil.`);
      emit({ type: "flag" });
      return { ok: true, i };
    },
    // Menjalankan satu perintah shell di instans; mengembalikan teks keluaran.
    exec(iid, session, line) {
      const i = inst(iid);
      if (!i || i.state !== "running") return { out: "Connection closed by remote host.", closed: true };
      let cmd = line.trim().replace(/\s+/g, " ");
      if (!cmd) return { out: "" };
      let sudo = false;
      if (cmd.startsWith("sudo ") && !/^sudo (-i|su)$/.test(cmd)) { sudo = true; cmd = cmd.slice(5); }
      const root = session.root || sudo;
      const denied = (what) => ({ out: `${what}: Permission denied. Jalankan sebagai root (sudo -i) atau awali dengan sudo.` });
      const changed = (out) => { save(); emit({ type: "shell" }); return { out }; };
      const pm = i.ami === "ami-0ubuntu24" || i.user === "ubuntu" ? "apt" : "yum";
      const web = i.sys.httpd;
      const hasNet = isPublicSubnet(i.subnet);
      let m;
      if (cmd === "sudo -i" || cmd === "sudo su" || cmd === "sudo su -") { session.root = true; return { out: "" }; }
      if (cmd === "exit" || cmd === "logout") {
        if (session.root) { session.root = false; return { out: "logout" }; }
        return { out: `Connection to ${i.eip || i.publicIp} closed.`, closed: true };
      }
      if (cmd === "help") return { out: "Perintah yang tersedia: sudo -i, whoami, hostname, uname -a, pwd, ls, yum/dnf install httpd -y, systemctl start|enable|status httpd, service httpd start, chkconfig httpd on, echo \"teks\" > /var/www/html/index.html, cat /var/www/html/index.html, curl localhost, lsblk, mkfs -t ext4 /dev/xvdf, mkdir /data, mount /dev/xvdf /data, df -h, clear, exit" };
      if (cmd === "whoami") return { out: root ? "root" : i.user };
      if (cmd === "hostname") return { out: `ip-${i.privateIp.replace(/\./g, "-")}.${REGION}.compute.internal` };
      if (cmd === "uname -a") return { out: `Linux ip-${i.privateIp.replace(/\./g, "-")} 6.1.0 #1 SMP x86_64 GNU/Linux` };
      if (cmd === "pwd") return { out: session.root ? "/root" : `/home/${i.user}` };
      if (cmd === "ls") return { out: "" };
      if (cmd === "ls /var/www/html") return { out: i.sys.page != null ? "index.html" : web.installed ? "" : "ls: cannot access '/var/www/html': No such file or directory" };
      if (cmd === "clear") return { clear: true, out: "" };
      if ((m = /^(yum|dnf|apt|apt-get) (-y )?install (-y )?(httpd|apache2)( -y)?$/.exec(cmd))) {
        if (!root) return denied(m[1]);
        if (!hasNet) return { out: "Error: Failed to download metadata for repo: Cannot reach mirror. Subnet tanpa akses internet (cek Internet Gateway dan route table)." };
        if (web.installed) return { out: "Package httpd already installed. Nothing to do." };
        web.installed = true;
        return changed(`Resolving dependencies...\nInstalling: httpd-2.4.62 apr apr-util mailcap\nDownloading Packages: [████████████████████] 100%\nInstalled:\n  httpd-2.4.62-1.x86_64\nComplete!`);
      }
      if ((m = /^(systemctl (start|enable|status|stop|restart) httpd|service httpd (start|stop|status)|chkconfig httpd on)$/.exec(cmd))) {
        const act = m[2] || m[3] || "enable";
        if (act !== "status" && !root) return denied("systemctl");
        if (!web.installed) return { out: "Failed: Unit httpd.service not found. Pasang Apache dulu." };
        if (act === "start" || act === "restart") { web.running = true; return changed(cmd.startsWith("service") ? "Redirecting to /bin/systemctl start httpd.service" : ""); }
        if (act === "stop") { web.running = false; return changed(""); }
        if (act === "enable") { web.enabled = true; return changed("Created symlink /etc/systemd/system/multi-user.target.wants/httpd.service → /usr/lib/systemd/system/httpd.service."); }
        return { out: `● httpd.service - The Apache HTTP Server\n   Loaded: loaded (enabled: ${web.enabled ? "yes" : "no"})\n   Active: ${web.running ? "active (running)" : "inactive (dead)"}` };
      }
      if ((m = /^echo ["'](.+)["'] > \/var\/www\/html\/index\.html$/.exec(cmd))) {
        if (!root) return denied("bash: /var/www/html/index.html");
        if (!web.installed) return { out: "bash: /var/www/html/index.html: No such file or directory" };
        i.sys.page = m[1].slice(0, 300);
        return changed("");
      }
      if (cmd === "cat /var/www/html/index.html") return { out: i.sys.page ?? "cat: /var/www/html/index.html: No such file or directory" };
      if (/^curl (http:\/\/)?(localhost|127\.0\.0\.1)\/?$/.test(cmd)) {
        if (!web.running) return { out: "curl: (7) Failed to connect to localhost port 80: Connection refused" };
        return { out: i.sys.page ?? "<html><body><h1>It works!</h1></body></html>" };
      }
      if (cmd === "lsblk") {
        let out = "NAME    MAJ:MIN RM SIZE RO TYPE MOUNTPOINTS\nxvda    202:0    0   8G  0 disk\n└─xvda1 202:1    0   8G  0 part /";
        const d = i.disks.xvdf;
        if (d) out += `\nxvdf    202:80   0  ${d.size}G  0 disk ${d.mount || ""}`;
        return { out };
      }
      if ((m = /^mkfs(\.ext4| -t ext4) \/dev\/xvdf$/.exec(cmd))) {
        if (!root) return denied("mkfs");
        if (!i.disks.xvdf) return { out: "mkfs: /dev/xvdf: No such file or directory. Pasang volume EBS ke instans ini dulu." };
        i.disks.xvdf.fs = "ext4";
        return changed(`mke2fs 1.46.5\nCreating filesystem with ${i.disks.xvdf.size * 262144} 4k blocks\nWriting superblocks and filesystem accounting information: done`);
      }
      if ((m = /^mkdir (-p )?(\/\w+)$/.exec(cmd))) {
        if (!root && !m[2].startsWith("/home")) return denied("mkdir");
        session.dirs = [...(session.dirs || []), m[2]];
        i.sys.dirs = [...new Set([...(i.sys.dirs || []), m[2]])];
        return changed("");
      }
      if ((m = /^mount \/dev\/xvdf (\/\w+)$/.exec(cmd))) {
        if (!root) return denied("mount");
        const d = i.disks.xvdf;
        if (!d) return { out: "mount: /dev/xvdf: special device does not exist." };
        if (!(i.sys.dirs || []).includes(m[1])) return { out: `mount: ${m[1]}: mount point does not exist. Buat dulu dengan mkdir ${m[1]}` };
        if (!d.fs) return { out: "mount: wrong fs type, bad option, bad superblock on /dev/xvdf. Format dulu dengan mkfs -t ext4 /dev/xvdf" };
        d.mount = m[1];
        return changed("");
      }
      if (cmd === "df -h") {
        let out = "Filesystem      Size  Used Avail Use% Mounted on\n/dev/xvda1      8.0G  1.6G  6.4G  20% /";
        const d = i.disks.xvdf;
        if (d?.mount) out += `\n/dev/xvdf        ${d.size}G   24K  ${d.size}G   1% ${d.mount}`;
        return { out };
      }
      const word = cmd.split(" ")[0];
      return { out: `bash: ${word}: command not found (ketik help untuk daftar perintah)` };
    },

    // Perkiraan biaya per jam (tarif simulasi, mendekati harga On-Demand).
    cost() {
      const rows = [];
      for (const i of s.instances.filter((x) => x.state === "running" || x.state === "pending")) rows.push([`EC2 ${i.name} (${i.type})`, TYPES[i.type].price]);
      for (const v of s.volumes) rows.push([`EBS ${v.name} ${v.size} GiB`, (v.size * 0.1) / 730]);
      for (const e of s.eips) rows.push([`Elastic IP ${e.ip}`, 0.005]);
      for (const b of s.buckets) rows.push([`S3 ${b.name}`, (b.objects.reduce((a, o) => a + o.size, 0) / 1e6) * 0.025 / 730]);
      return rows;
    },
  };
  // Lanjutkan instans yang tertahan "pending/stopping" setelah halaman dimuat ulang
  for (const i of s.instances) {
    if (i.state === "pending") later(1500, () => api._boot(i.id));
    if (i.state === "stopping") i.state = "stopped";
  }
  return api;
}
