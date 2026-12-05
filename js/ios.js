// CLI ala Cisco IOS (subset untuk belajar) dan Command Prompt PC untuk simulator jaringan.
// Mendukung singkatan perintah (conf t, int g0/0, sh ip int br, no shut), mode
// user/privileged/config/interface/router/vlan/dhcp/line, dan "?" untuk bantuan.
import { completeLine, contextHelp } from "./iosgrammar.js";
import { ip2n, n2ip, maskBits, sameNet, longName, portKind, classfulNet, INVENTORY, nicOf } from "./netsim.js";

const PROMPTS = { user: ">", priv: "#", config: "(config)#", if: "(config-if)#", range: "(config-if-range)#", subif: "(config-subif)#", router: "(config-router)#", vlan: "(config-vlan)#", dhcp: "(dhcp-config)#", line: "(config-line)#" };
const INVALID = "% Invalid input detected at '^' marker.";
const INCOMPLETE = "% Incomplete command.";

// ---------- Nama antarmuka ----------
const IFPRE = [["gigabitethernet", "Gi"], ["fastethernet", "Fa"], ["serial", "Se"], ["vlan", "Vlan"]];
function canonIf(raw) {
  const m = /^([a-z]+)\s*([\d/.]+)$/i.exec(raw.trim());
  if (!m) return null;
  const word = m[1].toLowerCase();
  const hit = IFPRE.find(([full]) => full.startsWith(word) && word.length >= (full === "vlan" ? 1 : 1));
  if (!hit) return null;
  return hit[1] + m[2];
}
// Ambil nama interface dari token (bisa 1 atau 2 token: "g0/0" atau "gigabitethernet 0/0")
function takeIf(toks, i) {
  if (i >= toks.length) return null;
  let n = canonIf(toks[i]);
  if (n) return { name: n, next: i + 1 };
  if (i + 1 < toks.length && /^[a-z]+$/i.test(toks[i]) && /^[\d/.]+$/.test(toks[i + 1])) {
    n = canonIf(toks[i] + toks[i + 1]);
    if (n) return { name: n, next: i + 2 };
  }
  return null;
}
// "fa0/1 - 4", "fa0/1-4", "fa0/1 - 4 , fa0/7"
function parseRange(rest) {
  const out = [];
  for (const part of rest.split(",")) {
    const m = /^\s*([a-z]+)\s*(\d+\/)(\d+)(?:\s*-\s*(\d+))?\s*$/i.exec(part);
    if (!m) return null;
    const a = Number(m[3]), b = m[4] != null ? Number(m[4]) : a;
    if (b < a) return null;
    for (let x = a; x <= b; x++) {
      const n = canonIf(`${m[1]}${m[2]}${x}`);
      if (!n) return null;
      out.push(n);
    }
  }
  return out;
}

// Pencocokan kata dengan singkatan: "conf" -> "configure"
const abbr = (tok, word) => tok && word.startsWith(tok.toLowerCase());

export function createIos(net, devId, { remoteFrom = null } = {}) {
  const D = () => net.dev(devId);
  let mode = "user";
  let ctx = {};
  let pending = null; // menunggu input khusus (password, dll): {prompt, secret, then(input)}
  const history = [];

  function prompt() {
    if (pending) return pending.prompt;
    return D().hostname + PROMPTS[mode];
  }
  const changed = () => net.changed({ type: "cli", dev: devId });

  // ---------- show running-config ----------
  function runningConfig() {
    const d = D();
    const L = ["Building configuration...", "", "Current configuration:", "!", "version 15.1", "!", `hostname ${d.hostname}`, "!"];
    if (d.enableSecret) L.push("enable secret 5 $1$mERr$" + btoa(d.enableSecret).slice(0, 18));
    if (d.enablePassword) L.push(`enable password ${d.servicePE ? "7 0822455D0A16" : d.enablePassword}`);
    if (d.servicePE) L.splice(5, 0, "service password-encryption");
    for (const [u, p] of Object.entries(d.users)) L.push(`username ${u} secret 5 $1$x9$${btoa(p).slice(0, 12)}`);
    if (d.domain) L.push(`ip domain-name ${d.domain}`);
    if (d.type === "router") {
      for (const r of d.dhcpExcluded) L.push(`ip dhcp excluded-address ${r[0]}${r[1] && r[1] !== r[0] ? " " + r[1] : ""}`);
      for (const [n, p] of Object.entries(d.dhcpPools)) {
        L.push("!", `ip dhcp pool ${n}`);
        if (p.net) L.push(` network ${p.net} ${p.mask}`);
        if (p.gw) L.push(` default-router ${p.gw}`);
        if (p.dns) L.push(` dns-server ${p.dns}`);
      }
    }
    L.push("!");
    if (d.type === "switch") {
      const vl = Object.keys(d.vlans).filter((v) => v !== "1");
      for (const v of vl) L.push(`vlan ${v}`, ` name ${d.vlans[v]}`, "!");
    }
    const names = Object.keys(d.ifaces).sort(ifSort);
    for (const n of names) {
      const i = d.ifaces[n];
      L.push(`interface ${longName(n)}`);
      if (i.desc) L.push(` description ${i.desc}`);
      if (d.type === "switch" && !i.svi) {
        if (i.mode === "trunk") L.push(" switchport mode trunk");
        else { if (i.vlan !== 1) L.push(` switchport access vlan ${i.vlan}`); if (i.modeSet) L.push(" switchport mode access"); }
      }
      if (i.encap) L.push(` encapsulation dot1Q ${i.encap}`);
      if (i.ip) L.push(` ip address ${i.ip} ${i.mask}`);
      else if (d.type === "router" || i.svi) L.push(" no ip address");
      if (i.aclIn) L.push(` ip access-group ${i.aclIn} in`);
      if (i.aclOut) L.push(` ip access-group ${i.aclOut} out`);
      if (i.clock) L.push(` clock rate ${i.clock}`);
      if (i.shutdown) L.push(" shutdown");
      L.push("!");
    }
    if (d.ospf) {
      L.push(`router ospf ${d.ospf.pid}`);
      if (d.ospf.rid) L.push(` router-id ${d.ospf.rid}`);
      for (const p of d.ospf.passive || []) L.push(` passive-interface ${longName(p)}`);
      for (const n of d.ospf.networks) L.push(` network ${n.net} ${n.wild} area ${n.area}`);
      if (d.ospf.originate) L.push(" default-information originate");
      L.push("!");
    }
    if (d.rip) {
      L.push("router rip");
      if (d.rip.v2) L.push(" version 2");
      for (const p of d.rip.passive || []) L.push(` passive-interface ${longName(p)}`);
      for (const n of d.rip.networks) L.push(` network ${n}`);
      if (d.rip.noAuto) L.push(" no auto-summary");
      L.push("!");
    }
    if (d.gateway) L.push(`ip default-gateway ${d.gateway}`);
    for (const r of d.routes) L.push(`ip route ${r.net} ${r.mask} ${r.nh || longName(r.iface)}${r.ad && r.ad !== 1 ? " " + r.ad : ""}`);
    for (const [num, rules] of Object.entries(d.acls)) for (const r of rules) L.push(`access-list ${num} ${aclText(r)}`);
    L.push("!");
    if (d.banner) L.push(`banner motd ^C${d.banner}^C`, "!");
    L.push("line con 0");
    if (d.consolePassword) L.push(` password ${d.servicePE ? "7 0822455D0A16" : d.consolePassword}`);
    if (d.consoleLogin) L.push(" login");
    L.push("!", "line vty 0 4");
    if (d.vtyPassword) L.push(` password ${d.servicePE ? "7 0822455D0A16" : d.vtyPassword}`);
    if (d.vtyLogin === "line") L.push(" login");
    if (d.vtyLogin === "local") L.push(" login local");
    if (d.vtyTransport !== "all") L.push(` transport input ${d.vtyTransport}`);
    L.push("!", "end");
    return L;
  }
  const aclText = (r) => {
    const sp = (a, w) => (a === "any" ? "any" : w === "0.0.0.0" ? `host ${a}` : `${a} ${w}`);
    if (!r.ext) return `${r.action} ${r.src === "any" ? "any" : r.swild && r.swild !== "0.0.0.0" ? `${r.src} ${r.swild}` : `host ${r.src}`}`;
    return `${r.action} ${r.proto} ${sp(r.src, r.swild)} ${sp(r.dst, r.dwild)}${r.port ? ` eq ${r.port}` : ""}`;
  };
  const ifSort = (a, b) => {
    const k = (n) => [n.startsWith("Vlan") ? 9 : n.startsWith("Se") ? 3 : n.startsWith("Gi") ? 2 : 1, ...n.replace(/^[A-Za-z]+/, "").split(/[/.]/).map(Number)];
    const x = k(a), y = k(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  };

  // ---------- show ----------
  function showIpIntBrief() {
    const d = D();
    const L = ["Interface              IP-Address      OK? Method Status                Protocol"];
    for (const n of Object.keys(d.ifaces).sort(ifSort)) {
      const i = d.ifaces[n];
      const phys = n.split(".")[0];
      let st, pr;
      if (i.svi) { st = i.shutdown ? "administratively down" : "up"; pr = !i.shutdown && d.vlans[i.svi] && anyPortInVlan(i.svi) ? "up" : "down"; }
      else {
        const ps = net.portState(devId, phys);
        const admin = d.ifaces[phys]?.shutdown || i.shutdown;
        st = admin ? "administratively down" : ps === "up" ? "up" : "down";
        pr = st === "up" ? "up" : "down";
      }
      L.push(`${longName(n).padEnd(23)}${(i.ip || "unassigned").padEnd(16)}YES ${i.ip ? "manual" : "unset "} ${st.padEnd(22)}${pr}`);
    }
    return L;
  }
  function anyPortInVlan(v) {
    const d = D();
    return Object.entries(d.ifaces).some(([p, i]) => !i.svi && net.portState(devId, p) === "up" && (i.mode === "trunk" || i.vlan === v));
  }
  function showIpRoute() {
    const d = D();
    const L = ["Codes: L - local, C - connected, S - static, R - RIP, O - OSPF", "       * - candidate default", ""];
    const rt = net.routes(devId);
    const def = rt.find((r) => r.net === "0.0.0.0" && r.mask === "0.0.0.0");
    L.push(def ? `Gateway of last resort is ${def.nh || "0.0.0.0"} to network 0.0.0.0` : "Gateway of last resort is not set", "");
    if (!rt.length) return L;
    for (const r of rt) {
      const pfx = `${r.net}/${maskBits(r.mask)}`;
      if (r.type === "C") {
        L.push(`C       ${pfx} is directly connected, ${longName(r.iface)}`);
        const own = net.l3Ifaces(devId).find((e) => e.name === r.iface);
        if (own) L.push(`L       ${own.ip}/32 is directly connected, ${longName(r.iface)}`);
      } else if (r.nh) L.push(`${r.type.padEnd(8)}${pfx} [${r.ad}/${r.metric}] via ${r.nh}${r.type[0] === "O" || r.type[0] === "R" ? `, 00:00:12, ${longName(r.iface)}` : ""}`);
      else L.push(`${r.type.padEnd(8)}${pfx} is directly connected, ${longName(r.iface)}`);
    }
    return L;
  }
  function showVlanBrief() {
    const d = D();
    const L = ["VLAN Name                             Status    Ports", "---- -------------------------------- --------- -------------------------------"];
    for (const v of Object.keys(d.vlans).map(Number).sort((a, b) => a - b)) {
      const ports = Object.entries(d.ifaces).filter(([p, i]) => !i.svi && i.mode !== "trunk" && i.vlan === v).map(([p]) => p);
      L.push(`${String(v).padEnd(5)}${d.vlans[v].padEnd(33)}active    ${ports.join(", ")}`);
    }
    return L;
  }
  function showTrunk() {
    const d = D();
    const tr = Object.entries(d.ifaces).filter(([, i]) => i.mode === "trunk");
    if (!tr.length) return [];
    const L = ["Port        Mode         Encapsulation  Status        Native vlan"];
    for (const [p] of tr) L.push(`${p.padEnd(12)}on           802.1q         ${net.portState(devId, p) === "up" ? "trunking" : "not-trunking"}      1`);
    L.push("", "Port        Vlans allowed and active in management domain");
    for (const [p] of tr) L.push(`${p.padEnd(12)}${Object.keys(d.vlans).join(",")}`);
    return L;
  }
  function showCdp() {
    const d = D();
    const L = ["Device ID        Local Intrfce     Holdtme    Capability   Platform    Port ID"];
    for (const p of INVENTORY[devId].ports) {
      if (portKind(p) === "console") continue;
      const pe = net.peerOf(devId, p);
      if (!pe || net.portState(devId, p) !== "up") continue;
      const P = net.dev(pe.dev);
      if (P.type === "pc") continue;
      L.push(`${(P.hostname || pe.dev).padEnd(17)}${longName(p).slice(0, 3)} ${p.replace(/^[A-Za-z]+/, "").padEnd(14)}150        ${P.type === "router" ? "R          " : "S          "}  ${P.type === "router" ? "ISR4321" : "2960"}      ${longName(pe.port).slice(0, 3)} ${pe.port.replace(/^[A-Za-z]+/, "")}`);
    }
    return L;
  }
  function showOspfNei() {
    const L = ["Neighbor ID     Pri   State           Dead Time   Address         Interface"];
    for (const a of net.neighbors(devId, "ospf")) {
      const N = net.dev(a.to);
      const rid = N.ospf?.rid || maxIp(a.to);
      L.push(`${rid.padEnd(16)}1     FULL/DR         00:00:35    ${a.nh.padEnd(16)}${longName(a.viaIface)}`);
    }
    return L;
  }
  const maxIp = (id) => net.l3Ifaces(id).map((e) => e.ip).sort((a, b) => ip2n(b) - ip2n(a))[0] || "0.0.0.0";
  function showDhcpBinding() {
    const L = ["IP address       Client-ID/              Lease expiration        Type", "                 Hardware address"];
    for (const [key, leases] of Object.entries(net.state.leases)) {
      if (!key.startsWith(devId + "|")) continue;
      for (const [ip, pc] of Object.entries(leases)) L.push(`${ip.padEnd(17)}${macOf(pc).padEnd(24)}--                      Automatic`);
    }
    return L;
  }
  const macOf = (id) => `0001.42${(id.charCodeAt(2) || 0).toString(16).padStart(2, "0")}.${(id.charCodeAt(0) * 7).toString(16).padStart(4, "0")}`;

  // ---------- Ping & traceroute dari router/switch ----------
  function iosPing(ip) {
    if (ip2n(ip) == null) return ["% Unrecognized host or address, or protocol not running."];
    const r = net.ping(devId, ip);
    net.record({ kind: "ping", from: devId, to: ip, ok: r.ok });
    const bang = r.ok ? "!!!!!" : r.reason === "acl" ? "U.U.U" : r.reason === "arp" && r.hops.length === 0 ? ".!!!!".replace(/!/g, ".") : ".....";
    const ok = r.ok ? 5 : 0;
    return ["Type escape sequence to abort.", `Sending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:`, bang, `Success rate is ${ok * 20} percent (${ok}/5)${ok ? ", round-trip min/avg/max = 1/2/4 ms" : ""}`];
  }
  function iosTrace(ip) {
    const r = net.ping(devId, ip);
    const L = ["Type escape sequence to abort.", `Tracing the route to ${ip}`, ""];
    r.hops.forEach((h, i) => L.push(`  ${i + 1}   ${h.ip}   ${1 + i} msec   ${1 + i} msec   ${2 + i} msec`));
    if (!r.ok) L.push(`  ${r.hops.length + 1}   *    *    *`);
    return L;
  }

  // ---------- Perintah per mode ----------
  const needPriv = () => ["% Perintah ini butuh mode privileged. Ketik: enable"];
  function exec(raw) {
    const line = raw.replace(/\s+$/, "");
    if (pending) {
      const p = pending;
      pending = null;
      return p.then(line) || [];
    }
    if (!line.trim()) return [];
    history.push(line);
    let t = line.trim().split(/\s+/);
    if (line.endsWith("?")) return helpAt(line.slice(0, -1));
    // "do" di mode konfigurasi
    if (mode !== "user" && mode !== "priv" && abbr(t[0], "do") && t[0].length >= 2) {
      const save = mode;
      mode = "priv";
      const out = exec(t.slice(1).join(" "));
      if (mode === "priv") mode = save;
      return out;
    }
    if (abbr(t[0], "end") && t[0].length >= 2 && mode !== "user" && mode !== "priv") { mode = "priv"; ctx = {}; return []; }
    if (abbr(t[0], "exit") && t[0].length >= 3) return doExit();
    const fn = { user: userCmd, priv: privCmd, config: configCmd, if: ifCmd, range: ifCmd, subif: ifCmd, router: routerCmd, vlan: vlanCmd, dhcp: dhcpCmd, line: lineCmd }[mode];
    const out = fn(t, line);
    if (out === null) {
      // Di sub-mode konfigurasi, coba sebagai perintah config global (seperti IOS)
      if (!["user", "priv", "config"].includes(mode)) {
        const out2 = configCmd(t, line);
        if (out2 !== null) return out2;
      }
      return [`${" ".repeat(prompt().length)}^`, INVALID];
    }
    return out;
  }
  function doExit() {
    if (mode === "user" || mode === "priv") {
      if (remoteFrom) return { close: true, out: ["", `[Koneksi ke ${D().hostname} ditutup]`] };
      mode = "user";
      return ["", `${D().hostname} con0 is now available`, "", "Press RETURN to get started."];
    }
    if (mode === "config") mode = "priv";
    else mode = "config";
    ctx = {};
    return [];
  }

  function userCmd(t) {
    if (abbr(t[0], "enable") && t[0].length >= 2) {
      const d = D();
      const pw = d.enableSecret || d.enablePassword;
      if (remoteFrom && !pw) return ["% No password set"];
      if (pw) {
        pending = { prompt: "Password: ", secret: true, then: (inp) => (inp === pw ? ((mode = "priv"), []) : ["% Access denied"]) };
        return [];
      }
      mode = "priv";
      return [];
    }
    if (abbr(t[0], "logout")) return doExit();
    return commonExec(t, false);
  }
  function privCmd(t, line) {
    if (abbr(t[0], "disable")) { mode = "user"; return []; }
    if (abbr(t[0], "configure") && t[0].length >= 4) {
      if (t[1] && !abbr(t[1], "terminal")) return null;
      mode = "config";
      return ["Enter configuration commands, one per line.  End with CNTL/Z."];
    }
    if (abbr(t[0], "copy") && t[0].length >= 2) {
      if (abbr(t[1], "running-config") && abbr(t[2], "startup-config")) {
        pending = { prompt: "Destination filename [startup-config]? ", then: () => { net.save(devId); return ["Building configuration...", "[OK]"]; } };
        return [];
      }
      if (abbr(t[1], "startup-config") && abbr(t[2], "running-config")) return restoreStartup();
      return t.length < 3 ? [INCOMPLETE] : null;
    }
    if (abbr(t[0], "write") && t[0].length >= 2 && (!t[1] || abbr(t[1], "memory"))) { net.save(devId); return ["Building configuration...", "[OK]"]; }
    if (abbr(t[0], "erase") && abbr(t[1], "startup-config")) {
      pending = { prompt: "Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]", then: () => { net.eraseStartup(devId); return ["[OK]", "Erase of nvram: complete"]; } };
      return [];
    }
    if (abbr(t[0], "reload")) {
      pending = { prompt: "Proceed with reload? [confirm]", then: () => reload() };
      return [];
    }
    if (abbr(t[0], "telnet") && t[1]) return remote("telnet", t[1]);
    if (abbr(t[0], "ssh") && t[0].length >= 2) {
      const li = t.indexOf("-l");
      if (li < 0 || !t[li + 1] || !t[li + 2]) return ["% Pakai: ssh -l <username> <ip>"];
      return remote("ssh", t[li + 2], t[li + 1]);
    }
    if (abbr(t[0], "clear")) return [];
    return commonExec(t, true);
  }
  function reload() {
    const d = D();
    if (d.saved) {
      const keep = { saved: d.saved };
      Object.assign(d, JSON.parse(d.saved), keep);
    } else {
      // Tanpa startup-config: kembali ke kondisi pabrik
      const fresh = createBlank();
      Object.keys(d).forEach((k) => delete d[k]);
      Object.assign(d, fresh);
    }
    mode = "user";
    ctx = {};
    changed();
    return ["", "System Bootstrap, Version 15.1(4)M4", "Restarting...", "", d.saved ? "Konfigurasi dimuat dari startup-config." : "--- System Configuration Dialog --- (tidak ada startup-config, konfigurasi kosong)", "", "Press RETURN to get started!"];
  }
  function createBlank() {
    const d = D();
    const tmp = net.dev(devId);
    // Bangun ulang dari inventaris: semua interface default
    const blank = { id: devId, type: d.type, ifaces: {} };
    blank.hostname = d.type === "router" ? "Router" : "Switch";
    Object.assign(blank, { enableSecret: "", enablePassword: "", consolePassword: "", consoleLogin: false, vtyPassword: "", vtyLogin: "", vtyTransport: "all", users: {}, domain: "", rsa: false, banner: "", routes: [], ospf: null, rip: null, vlans: { 1: "default" }, dhcpExcluded: [], dhcpPools: {}, acls: {}, gateway: "", saved: null });
    for (const p of INVENTORY[devId].ports) {
      if (portKind(p) === "console") continue;
      blank.ifaces[p] = d.type === "router" ? { ip: "", mask: "", shutdown: true, desc: "" } : { shutdown: false, desc: "", mode: "access", vlan: 1 };
    }
    if (d.type === "switch") blank.ifaces.Vlan1 = { ip: "", mask: "", shutdown: true, desc: "", svi: 1 };
    void tmp;
    return blank;
  }
  function restoreStartup() {
    const d = D();
    if (!d.saved) return ["%Error opening nvram:/startup-config (No such file or directory)"];
    const keep = { saved: d.saved };
    Object.assign(d, JSON.parse(d.saved), keep);
    changed();
    return ["Destination filename [running-config]?", "[OK]"];
  }
  function remote(proto, ip, user) {
    if (ip2n(ip) == null) return ["% Unknown host"];
    const r = net.remoteCheck(devId, ip, proto, user);
    return remoteResult(r, proto, ip, user);
  }
  function commonExec(t, priv) {
    if (abbr(t[0], "ping") && t[0].length >= 2) return t[1] ? iosPing(t[1]) : [INCOMPLETE];
    if (abbr(t[0], "traceroute") && t[0].length >= 3) return t[1] ? iosTrace(t[1]) : [INCOMPLETE];
    if (abbr(t[0], "show") && t[0].length >= 2) return show(t.slice(1), priv);
    if (!priv && ["configure", "copy", "write", "reload", "erase", "telnet", "ssh"].some((w) => abbr(t[0], w) && t[0].length >= 2)) return needPriv();
    return null;
  }
  function show(a, priv) {
    if (!a.length) return [INCOMPLETE];
    if (abbr(a[0], "running-config") && a[0].length >= 3) return priv ? runningConfig() : needPriv();
    if (abbr(a[0], "startup-config") && a[0].length >= 3) {
      if (!priv) return needPriv();
      const d = D();
      if (!d.saved) return ["startup-config is not present"];
      const cur = JSON.stringify(d);
      const tmp = JSON.parse(d.saved);
      const save = JSON.parse(cur);
      Object.assign(d, tmp, { saved: d.saved });
      const out = runningConfig().slice(3);
      Object.keys(d).forEach((k) => delete d[k]);
      Object.assign(d, save);
      return ["Using 1024 bytes", ...out];
    }
    if (abbr(a[0], "ip")) {
      if (abbr(a[1], "interface") && abbr(a[2], "brief")) return showIpIntBrief();
      if (abbr(a[1], "route") && a[1].length >= 2) return showIpRoute();
      if (abbr(a[1], "ospf") && abbr(a[2], "neighbor")) return showOspfNei();
      if (abbr(a[1], "protocols") && a[1].length >= 2) return showProtocols();
      if (abbr(a[1], "dhcp") && abbr(a[2], "binding")) return showDhcpBinding();
      return a[1] ? null : [INCOMPLETE];
    }
    if (abbr(a[0], "vlan")) return D().type === "switch" ? showVlanBrief() : null;
    if (abbr(a[0], "interfaces") && abbr(a[1], "trunk")) return showTrunk();
    if (abbr(a[0], "cdp") && abbr(a[1], "neighbors")) return showCdp();
    if (abbr(a[0], "access-lists")) return Object.entries(D().acls).flatMap(([n, rules]) => [`${+n < 100 ? "Standard" : "Extended"} IP access list ${n}`, ...rules.map((r, i) => `    ${(i + 1) * 10} ${aclText(r)}`)]);
    if (abbr(a[0], "version") && a[0].length >= 2) return [`Cisco IOS Software (simulasi), ${D().type === "router" ? "ISR4321" : "C2960"} Version 15.1`, `${D().hostname} uptime is 1 hour, 2 minutes`, `Configuration register is 0x2102`];
    if (abbr(a[0], "history")) return history.slice(-10).map((h) => "  " + h);
    if (abbr(a[0], "flash")) return ["-#- --length-- -----date/time------ path", "1     33591768 Dec 5 2026 08:00:00  c2900-universalk9-mz.SPA.151-4.M4.bin"];
    return null;
  }
  function showProtocols() {
    const d = D();
    const L = [];
    if (d.ospf) L.push(`Routing Protocol is "ospf ${d.ospf.pid}"`, "  Routing for Networks:", ...d.ospf.networks.map((n) => `    ${n.net} ${n.wild} area ${n.area}`));
    if (d.rip) L.push('Routing Protocol is "rip"', `  Default version control: send version ${d.rip.v2 ? 2 : 1}`, "  Routing for Networks:", ...d.rip.networks.map((n) => `    ${n}`));
    return L.length ? L : [];
  }

  // ---------- Mode konfigurasi global ----------
  function configCmd(t, line) {
    const d = D();
    const no = abbr(t[0], "no") && t[0].length === 2;
    const a = no ? t.slice(1) : t;
    const w = (i, word, min = 2) => a[i] && abbr(a[i], word) && a[i].length >= Math.min(min, word.length);
    if (w(0, "hostname", 3)) {
      if (no) { d.hostname = d.type === "router" ? "Router" : "Switch"; changed(); return []; }
      if (!a[1]) return [INCOMPLETE];
      d.hostname = a[1];
      changed();
      return [];
    }
    if (w(0, "enable", 2)) {
      if (w(1, "secret")) { if (no) d.enableSecret = ""; else { if (!a[2]) return [INCOMPLETE]; d.enableSecret = a[a.length - 1]; } changed(); return []; }
      if (w(1, "password")) { if (no) d.enablePassword = ""; else { if (!a[2]) return [INCOMPLETE]; d.enablePassword = a[a.length - 1]; } changed(); return []; }
      return [INCOMPLETE];
    }
    if (w(0, "service", 3) && w(1, "password-encryption", 3)) { d.servicePE = !no; changed(); return []; }
    if (w(0, "banner", 2)) {
      if (no) { d.banner = ""; changed(); return []; }
      const m = /banner\s+motd\s+(\S)(.*)\1/i.exec(line.trim());
      if (!m) return ["% Pakai: banner motd #teks banner#"];
      d.banner = m[2].trim();
      changed();
      return [];
    }
    if (w(0, "interface", 3)) {
      if (w(1, "range", 1) && a[1].length >= 1 && abbr(a[1], "range")) {
        const list = parseRange(a.slice(2).join(" "));
        if (!list || !list.length || list.some((n) => !d.ifaces[n])) return [INVALID];
        mode = "range";
        ctx = { ifaces: list };
        return [];
      }
      const p = takeIf(a, 1);
      if (!p) return a[1] ? [INVALID] : [INCOMPLETE];
      let name = p.name;
      if (d.type === "switch" && name.startsWith("Vlan")) {
        const v = Number(name.slice(4));
        if (!(v >= 1 && v <= 4094)) return [INVALID];
        if (!d.ifaces[name]) { d.ifaces[name] = { ip: "", mask: "", shutdown: false, desc: "", svi: v }; changed(); }
      } else if (name.includes(".")) {
        if (d.type !== "router" || !d.ifaces[name.split(".")[0]]) return [INVALID];
        if (no) { delete d.ifaces[name]; changed(); return []; }
        if (!d.ifaces[name]) { d.ifaces[name] = { ip: "", mask: "", shutdown: false, desc: "", encap: null }; changed(); }
        mode = "subif";
        ctx = { ifaces: [name] };
        return [];
      } else if (!d.ifaces[name]) return [INVALID];
      mode = "if";
      ctx = { ifaces: [name] };
      return [];
    }
    if (w(0, "ip", 2)) {
      if (w(1, "route", 2)) {
        const [net0, mask, via, ad] = a.slice(2);
        if (!via) return [INCOMPLETE];
        if (ip2n(net0) == null || maskBits(mask) == null) return [INVALID];
        let nh = null, iface = null;
        if (ip2n(via) != null) nh = via;
        else { const p = takeIf(a, 4); if (!p || !d.ifaces[p.name]) return [INVALID]; iface = p.name; }
        const key = (r) => r.net === net0 && r.mask === mask && (r.nh || r.iface) === (nh || iface);
        if (no) d.routes = d.routes.filter((r) => !(r.net === net0 && r.mask === mask && (!via || key(r))));
        else if (!d.routes.some(key)) d.routes.push({ net: n2ip((ip2n(net0) & ip2n(mask)) >>> 0), mask, nh, iface, ad: ad && /^\d+$/.test(ad) ? Number(ad) : 1 });
        changed();
        return [];
      }
      if (w(1, "domain-name", 7) || (w(1, "domain", 3) && w(2, "name"))) { d.domain = no ? "" : a[a.length - 1]; changed(); return []; }
      if (w(1, "domain-lookup", 7) || (w(1, "domain", 3) && w(2, "lookup"))) return [];
      if (w(1, "default-gateway", 3)) { if (d.type !== "switch") return null; d.gateway = no ? "" : a[2] || ""; changed(); return []; }
      if (w(1, "dhcp", 2)) {
        if (d.type !== "router") return null;
        if (w(2, "excluded-address", 2)) {
          if (ip2n(a[3]) == null || (a[4] && ip2n(a[4]) == null)) return [INVALID];
          if (no) d.dhcpExcluded = d.dhcpExcluded.filter((r) => r[0] !== a[3]);
          else d.dhcpExcluded.push([a[3], a[4] || a[3]]);
          changed();
          return [];
        }
        if (w(2, "pool", 2)) {
          if (!a[3]) return [INCOMPLETE];
          if (no) { delete d.dhcpPools[a[3]]; changed(); return []; }
          d.dhcpPools[a[3]] ||= { net: "", mask: "", gw: "", dns: "" };
          changed();
          mode = "dhcp";
          ctx = { pool: a[3] };
          return [];
        }
      }
      if (w(1, "routing", 3)) return [];
      return null;
    }
    if (w(0, "username", 2)) {
      if (!a[1]) return [INCOMPLETE];
      if (no) { delete d.users[a[1]]; changed(); return []; }
      if (!(w(2, "secret") || w(2, "password")) || !a[3]) return [INCOMPLETE];
      d.users[a[1]] = a[a.length - 1];
      changed();
      return [];
    }
    if (w(0, "crypto", 2) && w(1, "key")) {
      if (w(2, "zeroize")) { d.rsa = false; changed(); return []; }
      if (!w(2, "generate")) return [INCOMPLETE];
      if (!d.domain || d.hostname === "Router" || d.hostname === "Switch") return ["% Please define a hostname other than Router.", d.domain ? "" : "% Please define a domain-name first."].filter(Boolean);
      const finish = (bits) => { d.rsa = true; changed(); return [`% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]`, "*Mar 1 0:10:12.123: %SSH-5-ENABLED: SSH 1.99 has been enabled"]; };
      const mi = a.findIndex((x) => abbr(x, "modulus"));
      if (mi >= 0 && a[mi + 1]) return finish(a[mi + 1]);
      pending = { prompt: "How many bits in the modulus [512]: ", then: (inp) => finish(inp.trim() || "512") };
      return [`The name for the keys will be: ${d.hostname}.${d.domain}`, "Choose the size of the key modulus in the range of 360 to 4096 for your", "  General Purpose Keys. Choosing a key modulus greater than 512 may take", "  a few minutes."];
    }
    if (w(0, "router", 3)) {
      if (d.type !== "router") return null;
      if (w(1, "ospf", 1)) {
        if (!a[2] || !/^\d+$/.test(a[2])) return [INCOMPLETE];
        if (no) { d.ospf = null; changed(); return []; }
        d.ospf ||= { pid: Number(a[2]), networks: [], passive: [] };
        changed();
        mode = "router"; ctx = { proto: "ospf" };
        return [];
      }
      if (w(1, "rip", 1)) {
        if (no) { d.rip = null; changed(); return []; }
        d.rip ||= { v2: false, networks: [], noAuto: false, passive: [] };
        changed();
        mode = "router"; ctx = { proto: "rip" };
        return [];
      }
      return [INVALID];
    }
    if (w(0, "vlan", 1) && /^\d+$/.test(a[1] || "")) {
      if (d.type !== "switch") return null;
      const v = Number(a[1]);
      if (v < 1 || v > 4094) return [INVALID];
      if (no) { if (v !== 1) delete d.vlans[v]; changed(); return []; }
      d.vlans[v] ||= `VLAN${String(v).padStart(4, "0")}`;
      changed();
      mode = "vlan"; ctx = { vlan: v };
      return [];
    }
    if (w(0, "access-list", 3)) {
      const num = a[1];
      if (!/^\d+$/.test(num || "")) return [INCOMPLETE];
      if (no) { delete d.acls[num]; cleanAclRefs(num); changed(); return []; }
      const action = a[2];
      if (!(abbr(action, "permit") || abbr(action, "deny"))) return [INVALID];
      const act = abbr(action, "permit") ? "permit" : "deny";
      const n = Number(num);
      let rule;
      if (n >= 1 && n <= 99) {
        const sp = addrSpec(a, 3);
        if (!sp) return [INVALID];
        rule = { action: act, src: sp.addr, swild: sp.wild };
      } else if (n >= 100 && n <= 199) {
        const proto = (a[3] || "").toLowerCase();
        if (!["ip", "tcp", "udp", "icmp"].includes(proto)) return [INVALID];
        const sp = addrSpec(a, 4);
        if (!sp) return [INVALID];
        const dp = addrSpec(a, sp.next);
        if (!dp) return [INVALID];
        let port = null;
        if (a[dp.next] && abbr(a[dp.next], "eq")) {
          const pv = a[dp.next + 1];
          port = { telnet: 23, www: 80, http: 80, ssh: 22, "22": 22, "23": 23, "80": 80 }[String(pv).toLowerCase()] || Number(pv) || null;
        }
        rule = { action: act, ext: true, proto, src: sp.addr, swild: sp.wild, dst: dp.addr, dwild: dp.wild, port };
      } else return [INVALID];
      (d.acls[num] ||= []).push(rule);
      changed();
      return [];
    }
    if (w(0, "line", 2)) {
      if (w(1, "console", 3)) { mode = "line"; ctx = { line: "con" }; return []; }
      if (w(1, "vty", 1)) { mode = "line"; ctx = { line: "vty" }; return []; }
      return [INCOMPLETE];
    }
    if (w(0, "cdp", 2) || w(0, "spanning-tree", 2) || w(0, "logging")) return [];
    return null;
  }
  function addrSpec(a, i) {
    if (!a[i]) return null;
    if (abbr(a[i], "any") && a[i].length >= 2) return { addr: "any", wild: null, next: i + 1 };
    if (abbr(a[i], "host") && a[i].length >= 2) return ip2n(a[i + 1]) != null ? { addr: a[i + 1], wild: "0.0.0.0", next: i + 2 } : null;
    if (ip2n(a[i]) == null) return null;
    if (a[i + 1] && ip2n(a[i + 1]) != null) return { addr: a[i], wild: a[i + 1], next: i + 2 };
    return { addr: a[i], wild: "0.0.0.0", next: i + 1 };
  }
  function cleanAclRefs(num) {
    for (const i of Object.values(D().ifaces)) { if (i.aclIn === num) i.aclIn = null; if (i.aclOut === num) i.aclOut = null; }
  }

  // ---------- Mode interface ----------
  function ifCmd(t) {
    const d = D();
    const no = abbr(t[0], "no") && t[0].length === 2;
    const a = no ? t.slice(1) : t;
    const w = (i, word, min = 2) => a[i] && abbr(a[i], word) && a[i].length >= Math.min(min, word.length);
    const list = ctx.ifaces.map((n) => d.ifaces[n]);
    if (w(0, "interface", 3)) return configCmd(t, t.join(" "));
    if (w(0, "shutdown", 2)) {
      const out = [];
      ctx.ifaces.forEach((n) => {
        const i = d.ifaces[n];
        const was = i.shutdown;
        i.shutdown = !no;
        if (was !== i.shutdown) {
          const phys = n.split(".")[0];
          if (i.shutdown) out.push(`%LINK-5-CHANGED: Interface ${longName(n)}, changed state to administratively down`);
          else if (i.svi) out.push(`%LINK-5-CHANGED: Interface ${longName(n)}, changed state to up`);
          else {
            const st = net.peerOf(devId, phys) && net.cableOk(net.peerOf(devId, phys).link) && (net.dev(net.peerOf(devId, phys).dev).type === "pc" || !net.dev(net.peerOf(devId, phys).dev).ifaces[net.peerOf(devId, phys).port]?.shutdown);
            out.push(`%LINK-5-CHANGED: Interface ${longName(n)}, changed state to ${st ? "up" : "down"}`);
            if (st) out.push(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${longName(n)}, changed state to up`);
          }
        }
      });
      changed();
      return out;
    }
    if (w(0, "ip", 2)) {
      if (w(1, "address", 2)) {
        if (no) { list.forEach((i) => { i.ip = ""; i.mask = ""; }); changed(); return []; }
        if (ctx.ifaces.length !== 1) return [INVALID];
        if (d.type === "switch" && !list[0].svi) return ["% IP address hanya bisa di interface vlan pada switch (Layer 2)."];
        if (w(2, "dhcp")) return ["% Gunakan alamat statis di simulator ini."];
        const [ip, mask] = a.slice(2);
        if (!mask) return [INCOMPLETE];
        if (ip2n(ip) == null || maskBits(mask) == null) return [INVALID];
        const bits = maskBits(mask);
        const host = ip2n(ip) & ~ip2n(mask) >>> 0;
        if (bits < 31 && (host === 0 || (host >>> 0) === (~ip2n(mask) >>> 0))) return ["% Bad mask /" + bits + " for address " + ip];
        // tumpang tindih dengan interface lain?
        for (const [n, i] of Object.entries(d.ifaces)) {
          if (n === ctx.ifaces[0] || !i.ip) continue;
          if (sameNet(ip, i.ip, mask) || sameNet(ip, i.ip, i.mask)) return [`% ${n2ip((ip2n(ip) & ip2n(mask)) >>> 0)} overlaps with ${longName(n)}`];
        }
        list[0].ip = ip; list[0].mask = mask;
        changed();
        return [];
      }
      if (w(1, "access-group", 2)) {
        if (d.type !== "router") return null;
        const dir = a[a.length - 1];
        if (no) { list.forEach((i) => { if (abbr(dir, "in")) i.aclIn = null; else if (abbr(dir, "out")) i.aclOut = null; else { i.aclIn = i.aclOut = null; } }); changed(); return []; }
        if (!a[2] || !a[3]) return [INCOMPLETE];
        list.forEach((i) => { if (abbr(a[3], "in")) i.aclIn = a[2]; else if (abbr(a[3], "out")) i.aclOut = a[2]; });
        changed();
        return [];
      }
      if (w(1, "helper-address", 2)) return [];
      return null;
    }
    if (w(0, "description", 2)) { list.forEach((i) => (i.desc = no ? "" : a.slice(1).join(" "))); changed(); return []; }
    if (w(0, "clock", 2) && w(1, "rate")) {
      if (!ctx.ifaces.every((n) => n.startsWith("Se"))) return [INVALID];
      list.forEach((i) => (i.clock = no ? null : a[2]));
      changed();
      return [];
    }
    if (w(0, "bandwidth", 2) || w(0, "duplex", 2) || w(0, "speed", 2)) return [];
    if (w(0, "encapsulation", 2)) {
      if (mode !== "subif") return [INVALID];
      if (!(w(1, "dot1q", 1)) || !/^\d+$/.test(a[2] || "")) return [INCOMPLETE];
      list[0].encap = no ? null : Number(a[2]);
      changed();
      return [];
    }
    if (w(0, "switchport", 2)) {
      if (d.type !== "switch") return null;
      if (list.some((i) => i.svi)) return [INVALID];
      if (w(1, "mode")) {
        if (w(2, "trunk")) list.forEach((i) => { i.mode = "trunk"; });
        else if (w(2, "access")) list.forEach((i) => { i.mode = "access"; i.modeSet = true; });
        else return [INCOMPLETE];
        changed();
        const out = [];
        if (w(2, "trunk")) ctx.ifaces.forEach((n) => { if (net.portState(devId, n) === "up") out.push(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${longName(n)}, changed state to down`, `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${longName(n)}, changed state to up`); });
        return out;
      }
      if (w(1, "access") && w(2, "vlan")) {
        const v = no ? 1 : Number(a[3]);
        if (!(v >= 1 && v <= 4094)) return [INCOMPLETE];
        const out = [];
        if (!d.vlans[v]) { d.vlans[v] = `VLAN${String(v).padStart(4, "0")}`; out.push("% Access VLAN does not exist. Creating vlan " + v); }
        list.forEach((i) => (i.vlan = v));
        changed();
        return out;
      }
      if (w(1, "trunk")) return [];
      if (w(1, "nonegotiate") || w(1, "port-security")) return [];
      return [INCOMPLETE];
    }
    if (w(0, "spanning-tree", 2)) return [];
    return null;
  }

  // ---------- Mode router ----------
  function routerCmd(t) {
    const d = D();
    const P = d[ctx.proto];
    if (!P) { mode = "config"; return null; }
    const no = abbr(t[0], "no") && t[0].length === 2;
    const a = no ? t.slice(1) : t;
    const w = (i, word, min = 2) => a[i] && abbr(a[i], word) && a[i].length >= Math.min(min, word.length);
    if (w(0, "network", 1)) {
      if (ctx.proto === "ospf") {
        const [n, wild, kw, area] = a.slice(1);
        if (!area) return [INCOMPLETE];
        if (ip2n(n) == null || ip2n(wild) == null || !abbr(kw, "area")) return [INVALID];
        if (no) P.networks = P.networks.filter((x) => !(x.net === n && x.wild === wild));
        else if (!P.networks.some((x) => x.net === n && x.wild === wild)) P.networks.push({ net: n, wild, area: String(area) });
        changed();
        return [];
      }
      const n = a[1];
      if (ip2n(n) == null) return [a[1] ? INVALID : INCOMPLETE];
      const cn = classfulNet(n);
      if (no) P.networks = P.networks.filter((x) => x !== cn);
      else if (!P.networks.includes(cn)) P.networks.push(cn);
      changed();
      return [];
    }
    if (w(0, "version", 1) && ctx.proto === "rip") { P.v2 = !no && a[1] === "2"; changed(); return []; }
    if (w(0, "auto-summary", 2) && ctx.proto === "rip") { P.noAuto = no; changed(); return []; }
    if (w(0, "passive-interface", 1)) {
      const p = takeIf(a, 1);
      if (!p || !d.ifaces[p.name]) return [INVALID];
      P.passive ||= [];
      if (no) P.passive = P.passive.filter((x) => x !== p.name);
      else if (!P.passive.includes(p.name)) P.passive.push(p.name);
      changed();
      return [];
    }
    if (w(0, "router-id", 2) && ctx.proto === "ospf") { P.rid = no ? null : a[1]; changed(); return []; }
    if (w(0, "default-information", 2)) { P.originate = !no; changed(); return []; }
    return null;
  }
  function vlanCmd(t) {
    const d = D();
    if (abbr(t[0], "name") && t[1]) { d.vlans[ctx.vlan] = t.slice(1).join("_"); changed(); return []; }
    return null;
  }
  function dhcpCmd(t) {
    const p = D().dhcpPools[ctx.pool];
    if (!p) { mode = "config"; return null; }
    if (abbr(t[0], "network") && t[0].length >= 2) {
      if (ip2n(t[1]) == null || maskBits(t[2] || "") == null) return [t[2] ? INVALID : INCOMPLETE];
      p.net = t[1]; p.mask = t[2]; changed(); return [];
    }
    if (abbr(t[0], "default-router") && t[0].length >= 2) { if (ip2n(t[1]) == null) return [INVALID]; p.gw = t[1]; changed(); return []; }
    if (abbr(t[0], "dns-server") && t[0].length >= 2) { if (ip2n(t[1]) == null) return [INVALID]; p.dns = t[1]; changed(); return []; }
    if (abbr(t[0], "domain-name") || abbr(t[0], "lease")) return [];
    return null;
  }
  function lineCmd(t) {
    const d = D();
    const no = abbr(t[0], "no") && t[0].length === 2;
    const a = no ? t.slice(1) : t;
    const con = ctx.line === "con";
    if (abbr(a[0], "password") && a[0].length >= 2) {
      if (!no && !a[1]) return [INCOMPLETE];
      if (con) d.consolePassword = no ? "" : a[a.length - 1];
      else d.vtyPassword = no ? "" : a[a.length - 1];
      changed();
      return [];
    }
    if (abbr(a[0], "login") && a[0].length >= 3) {
      const local = a[1] && abbr(a[1], "local");
      if (con) d.consoleLogin = !no;
      else d.vtyLogin = no ? "" : local ? "local" : "line";
      changed();
      return con && !no && !d.consolePassword ? ["% Login disabled on line 0, until 'password' is set"] : !con && !no && !local && !d.vtyPassword ? ["% Login disabled on line 1, until 'password' is set"] : [];
    }
    if (abbr(a[0], "transport") && abbr(a[1], "input")) {
      if (con) return [INVALID];
      const v = (a[2] || "").toLowerCase();
      if (!["ssh", "telnet", "all", "none"].includes(v)) return [INCOMPLETE];
      d.vtyTransport = no ? "all" : v;
      changed();
      return [];
    }
    if (abbr(a[0], "exec-timeout") || abbr(a[0], "logging")) return [];
    return null;
  }

  // ---------- Bantuan "?" ----------
  const HELP = {
    user: [["enable", "Masuk mode privileged"], ["ping", "Kirim ping"], ["show", "Tampilkan informasi"], ["traceroute", "Lacak rute"], ["exit", "Keluar"]],
    priv: [["configure terminal", "Masuk mode konfigurasi"], ["copy running-config startup-config", "Simpan konfigurasi"], ["write memory", "Simpan konfigurasi"], ["show running-config", "Lihat konfigurasi aktif"], ["show ip interface brief", "Ringkasan interface"], ["show ip route", "Tabel routing"], ["show vlan brief", "Daftar VLAN (switch)"], ["show interfaces trunk", "Port trunk (switch)"], ["show cdp neighbors", "Perangkat tetangga"], ["show ip ospf neighbor", "Tetangga OSPF"], ["show ip dhcp binding", "Sewa DHCP"], ["show access-lists", "Daftar ACL"], ["ping", "Kirim ping"], ["traceroute", "Lacak rute"], ["telnet", "Telnet ke perangkat lain"], ["ssh -l", "SSH ke perangkat lain"], ["reload", "Nyalakan ulang"], ["disable", "Kembali ke mode user"]],
    config: [["hostname", "Nama perangkat"], ["enable secret", "Password mode privileged (terenkripsi)"], ["interface", "Pilih interface"], ["interface range", "Pilih beberapa interface"], ["ip route", "Rute statis"], ["router ospf", "Routing OSPF"], ["router rip", "Routing RIP"], ["vlan", "Buat VLAN (switch)"], ["ip dhcp pool", "Pool DHCP (router)"], ["ip dhcp excluded-address", "Kecualikan alamat DHCP"], ["access-list", "Buat ACL"], ["line console 0", "Pengaturan port console"], ["line vty 0 4", "Pengaturan akses jarak jauh"], ["username", "Buat user lokal"], ["ip domain-name", "Nama domain (untuk SSH)"], ["crypto key generate rsa", "Buat kunci SSH"], ["banner motd", "Pesan saat login"], ["ip default-gateway", "Gateway switch"], ["service password-encryption", "Enkripsi password"], ["end", "Kembali ke mode privileged"]],
    if: [["ip address", "Alamat IP & subnet mask"], ["no shutdown", "Nyalakan interface"], ["shutdown", "Matikan interface"], ["description", "Keterangan"], ["switchport mode access|trunk", "Mode port switch"], ["switchport access vlan", "VLAN port akses"], ["encapsulation dot1Q", "VLAN subinterface"], ["ip access-group", "Pasang ACL"], ["clock rate", "Clock serial (DCE)"], ["exit", "Kembali"]],
    router: [["network", "Iklankan jaringan"], ["version 2", "RIP versi 2"], ["no auto-summary", "Matikan ringkasan otomatis"], ["passive-interface", "Jangan kirim update"], ["router-id", "ID router OSPF"], ["default-information originate", "Sebar default route"], ["exit", "Kembali"]],
    vlan: [["name", "Nama VLAN"], ["exit", "Kembali"]],
    dhcp: [["network", "Jaringan pool"], ["default-router", "Gateway klien"], ["dns-server", "Server DNS klien"], ["exit", "Kembali"]],
    line: [["password", "Password line"], ["login", "Wajib password"], ["login local", "Pakai username lokal"], ["transport input", "Protokol: ssh/telnet/all"], ["exit", "Kembali"]],
  };
  const ports = () => INVENTORY[devId]?.ports || Object.keys(D().ifaces || {});
  function helpAt(before) {
    return contextHelp(mode, D().type, ports(), before) || help(before.trim());
  }
  function help(prefix) {
    const m = { range: "if", subif: "if" }[mode] || mode;
    const list = HELP[m];
    const p = prefix.toLowerCase();
    const hits = list.filter(([c]) => !p || c.startsWith(p) || p.startsWith(c.split(" ")[0]));
    return (hits.length ? hits : list).map(([c, dsc]) => `  ${c.padEnd(36)}${dsc}`);
  }

  return {
    get mode() { return mode; },
    get secret() { return !!pending?.secret; },
    prompt,
    exec,
    // Tombol Tab: lengkapi kata yang sedang diketik
    complete(line) { return pending ? { line, list: [] } : completeLine(mode, D().type, ports(), line); },
    // Tombol "?" langsung (tanpa Enter), seperti IOS
    help(line) { return pending ? null : helpAt(line); },
    // Banner & login console saat sesi dibuka
    start() {
      const d = D();
      const out = [];
      if (d.banner) out.push(d.banner, "");
      if (remoteFrom) return out;
      if (d.consoleLogin && d.consolePassword) {
        const ask = () => ({ prompt: "Password: ", secret: true, then: (inp) => (inp === d.consolePassword ? [] : ((pending = ask()), ["% Password salah"])) });
        out.push("User Access Verification", "");
        pending = ask();
      } else out.push("Press RETURN to get started!");
      return out;
    },
    setRemoteLogin(user) { void user; },
  };
}

// Hasil telnet/ssh: dipakai baik oleh router maupun PC
export function remoteResult(r, proto, ip, user) {
  if (r.ok) return { remote: { dev: r.dev, proto, ip, user } };
  const msg = {
    unreach: `% Connection timed out; remote host not responding`,
    acl: `% Connection refused by remote host (diblokir ACL)`,
    refused: proto === "ssh" ? "% Connection refused by remote host (SSH belum disiapkan: hostname, ip domain-name, crypto key, login local, transport input)" : "% Connection refused by remote host (transport input tidak mengizinkan telnet)",
    nologin: "[Connection to " + ip + " closed by foreign host]  (line vty belum diberi 'login')",
    nopass: "Password required, but none set\n[Connection to " + ip + " closed by foreign host]",
    nouser: "% Login local dipakai tetapi belum ada username",
    baduser: "% Authentication failed",
  }[r.reason] || "% Connection failed";
  return [msg];
}

// ---------- Command Prompt PC ----------
export function createPcShell(net, pcId) {
  const P = () => net.dev(pcId);
  return {
    prompt: () => "C:\\>",
    exec(raw) {
      const t = raw.trim().split(/\s+/);
      const c = (t[0] || "").toLowerCase();
      if (!c) return [];
      if (c === "help" || c === "?") return ["Perintah: ipconfig, ipconfig /renew, ping <ip>, tracert <ip>, telnet <ip>, ssh -l <user> <ip>, arp -a, cls"];
      if (c === "ipconfig") {
        if ((t[1] || "").toLowerCase() === "/renew") {
          const r = net.dhcpRequest(pcId);
          net.changed({ type: "dhcp" });
          if (!r.ok) return [r.reason === "nolink" ? "DHCP request failed: kabel belum tersambung." : "DHCP request failed. (tidak ada server DHCP di jaringan ini)"];
          return ["", `   IP Address......................: ${r.ip}`, `   Subnet Mask.....................: ${r.mask}`, `   Default Gateway.................: ${r.gw || "0.0.0.0"}`];
        }
        const d = P();
        return ["", `${nicOf(pcId) === "Wlan0" ? "Wireless0" : "FastEthernet0"} Connection:(default port)`, "", `   IP Address......................: ${d.ip || "0.0.0.0"}`, `   Subnet Mask.....................: ${d.mask || "0.0.0.0"}`, `   Default Gateway.................: ${d.gw || "0.0.0.0"}`, `   DHCP............................: ${d.dhcp ? "Enabled" : "Disabled"}`];
      }
      if (c === "ping") {
        const ip = t[t.length - 1];
        if (!t[1] || ip2n(ip) == null) return ["Ping request could not find host. Please check the name and try again."];
        const r = net.ping(pcId, ip);
        net.record({ kind: "ping", from: pcId, to: ip, ok: r.ok });
        const L = ["", `Pinging ${ip} with 32 bytes of data:`, ""];
        const gw = P().gw;
        for (let i = 0; i < 4; i++) {
          if (r.ok) L.push(`Reply from ${ip}: bytes=32 time<1ms TTL=${128 - r.hops.filter((h) => net.dev(h.dev).type === "router").length}`);
          else if (r.reason === "noip") { L.splice(1, L.length, "PING: transmit failed. (PC belum punya alamat IP)"); return L; }
          else if (r.reason === "nolink") { L.splice(1, L.length, "PING: transmit failed. (kabel belum tersambung)"); return L; }
          else if ((r.reason === "noroute" || r.reason === "acl") && r.at && r.at !== pcId) { const ifs = net.l3Ifaces(r.at); L.push(`Reply from ${(ifs.find((x) => x.ip === gw) || ifs[0])?.ip || gw}: Destination host unreachable.`); }
          else L.push("Request timed out.");
        }
        const ok = r.ok ? 4 : 0;
        L.push("", `Ping statistics for ${ip}:`, `    Packets: Sent = 4, Received = ${ok}, Lost = ${4 - ok} (${(4 - ok) * 25}% loss),`);
        return L;
      }
      if (c === "tracert" || c === "traceroute") {
        const ip = t[1];
        if (ip2n(ip) == null) return ["Unable to resolve target system name."];
        const r = net.ping(pcId, ip);
        const L = ["", `Tracing route to ${ip} over a maximum of 30 hops:`, ""];
        r.hops.forEach((h, i) => L.push(`  ${String(i + 1).padStart(2)}   0 ms     0 ms     1 ms     ${h.ip}`));
        if (!r.ok) for (let i = r.hops.length; i < r.hops.length + 3; i++) L.push(`  ${String(i + 1).padStart(2)}   *        *        *        Request timed out.`);
        L.push("", "Trace complete.");
        return L;
      }
      if (c === "telnet") {
        const ip = t[1];
        if (ip2n(ip) == null) return ["% Pakai: telnet <alamat IP>"];
        return remoteResult(net.remoteCheck(pcId, ip, "telnet"), "telnet", ip);
      }
      if (c === "ssh") {
        const li = t.indexOf("-l");
        if (li < 0 || !t[li + 1] || !t[li + 2]) return ["Pakai: ssh -l <username> <alamat IP>"];
        return remoteResult(net.remoteCheck(pcId, t[li + 2], "ssh", t[li + 1]), "ssh", t[li + 2], t[li + 1]);
      }
      if (c === "arp") return ["Internet Address      Physical Address      Type", ...net.l2Segment(net.l3Ifaces(pcId)[0] || { dev: pcId, name: "Fa0", phys: "Fa0", vlan: null }).map((e) => `  ${e.ip.padEnd(20)}0001.4296.${e.dev.charCodeAt(1).toString(16)}0${e.dev.slice(-1)}       dynamic`)];
      return [`Invalid Command.`];
    },
  };
}
