// "Simulator Jaringan" di layar laptop lab jaringan: merangkai kabel port ke port,
// lalu mengonfigurasi router/switch lewat CLI dan PC lewat IP Configuration / Command Prompt.
import { INVENTORY, CABLES, portKind, longName, ip2n, maskBits } from "./netsim.js";
import { createIos, createPcShell } from "./ios.js";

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
const SVG = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const c of kids) el.append(c);
  return el;
}

// Posisi perangkat di kanvas topologi
const POS = {
  R1: [150, 90], R2: [450, 90], R3: [750, 90],
  SW1: [270, 270], SW2: [630, 270],
  PC1: [110, 440], PC2: [330, 440], PC3: [570, 440], PC4: [790, 440],
};
const STATE_COLOR = { up: "#22c55e", down: "#f59e0b", nolink: "#f59e0b", bad: "#ef4444" };

export function createNetConsole(dialog, net, { getSteps, onClose } = {}) {
  let tool = "select"; // select | straight | cross | console | serial | cut
  let pick = null; // {dev, port} ujung pertama kabel
  let selected = "PC1";
  let pcTab = "desktop"; // physical | config | desktop (seperti jendela PC di Packet Tracer)
  let pcApp = null; // null (layar desktop) | "ip" | "cmd"
  const terms = {}; // dev -> {lines[], stack[], hist[], hi}

  dialog.innerHTML = "";
  const notice = h("div", { class: "cx-notice", "aria-live": "polite" });
  const svg = s("svg", { viewBox: "0 0 900 520", class: "nx-svg", role: "img", "aria-label": "Topologi jaringan" });
  const toolbar = h("div", { class: "nx-tools" });
  const devPanel = h("section", { class: "nx-dev" });
  const stepsEl = h("aside", { class: "cx-steps" });
  const portMenu = h("div", { class: "nx-ports", hidden: true });
  const topo = h("div", { class: "nx-topo" }, toolbar, h("div", { class: "nx-canvas" }, svg, portMenu), notice);
  dialog.append(
    h("div", { class: "cx nx" },
      h("header", { class: "cx-top" },
        h("b", {}, "🔌 Simulator Jaringan"),
        h("span", { class: "cx-region" }, "Lab Jaringan Komputer · 3 router, 2 switch, 4 PC"),
        h("button", { class: "cx-close", onclick: () => onClose?.() }, "Tutup laptop ✕")),
      h("div", { class: "nx-body" }, topo, devPanel, stepsEl),
      h("footer", { class: "cx-foot" }, "Simulasi untuk belajar, terinspirasi Cisco Packet Tracer. Perintah CLI mengikuti gaya Cisco IOS (subset).")));

  let noticeTimer = 0;
  function say(msg, ok) {
    notice.textContent = msg;
    notice.className = `cx-notice show ${ok ? "ok" : "err"}`;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.className = "cx-notice"), ok ? 5000 : 9000);
  }

  // ---------- Toolbar ----------
  function renderTools() {
    toolbar.innerHTML = "";
    const btn = (k, label, title) => h("button", { class: `nx-tool ${tool === k ? "on" : ""}`, title, onclick: () => { tool = k; pick = null; portMenu.hidden = true; renderTools(); drawTopo(); hint(); } }, label);
    toolbar.append(
      btn("select", "👆 Pilih", "Klik perangkat untuk mengonfigurasi"),
      h("span", { class: "nx-sep" }, "Kabel:"),
      ...Object.entries(CABLES).map(([k, c]) => btn(k, h("span", {}, h("i", { class: "nx-swatch", style: `background:${c.color}` }), c.label.split(" ")[0]), c.label)),
      btn("cut", "✂️ Cabut", "Klik kabel untuk mencabutnya"));
  }
  function hint() {
    if (tool === "select") say("Klik perangkat untuk membuka CLI (router/switch) atau Desktop (PC).", true);
    else if (tool === "cut") say("Klik kabel yang ingin dicabut.", true);
    else say(pick ? `Ujung pertama: ${pick.dev} ${pick.port}. Sekarang klik perangkat kedua.` : `Kabel ${CABLES[tool].label}: klik perangkat pertama, lalu pilih port.`, true);
  }

  // ---------- Topologi ----------
  function hostLabel(id) {
    const D = net.dev(id);
    return D.type === "pc" ? id : D.hostname && D.hostname !== (D.type === "router" ? "Router" : "Switch") ? `${D.hostname}` : id;
  }
  function deviceIcon(id) {
    const t = INVENTORY[id].type;
    const g = s("g");
    if (t === "router") {
      g.append(s("ellipse", { cx: 0, cy: 6, rx: 34, ry: 12, fill: "#0b4f71" }), s("rect", { x: -34, y: -12, width: 68, height: 18, fill: "#0e7490" }), s("ellipse", { cx: 0, cy: -12, rx: 34, ry: 12, fill: "#22a3c4" }));
      g.append(s("path", { d: "M-14 -16 L14 -8 M14 -16 L-14 -8", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }));
    } else if (t === "switch") {
      g.append(s("rect", { x: -40, y: -14, width: 80, height: 28, rx: 4, fill: "#1d4ed8" }), s("path", { d: "M-24 -5 H20 l-6 -5 M24 5 H-20 l6 5", stroke: "#fff", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }));
    } else {
      g.append(s("rect", { x: -26, y: -24, width: 52, height: 34, rx: 4, fill: "#334155" }), s("rect", { x: -21, y: -19, width: 42, height: 24, fill: "#93c5fd" }), s("rect", { x: -8, y: 10, width: 16, height: 6, fill: "#334155" }), s("rect", { x: -20, y: 16, width: 40, height: 4, rx: 2, fill: "#475569" }));
    }
    return g;
  }
  function drawTopo() {
    svg.innerHTML = "";
    svg.append(s("rect", { x: 0, y: 0, width: 900, height: 520, fill: "#f8fafc" }));
    // Kabel
    const used = {};
    for (const l of net.state.links) {
      const [x1, y1] = POS[l.a.dev], [x2, y2] = POS[l.b.dev];
      // geser sedikit bila ada beberapa kabel di antara perangkat yang sama
      const k = [l.a.dev, l.b.dev].sort().join("-");
      const n = (used[k] = (used[k] || 0) + 1) - 1;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const off = (n - 0.0) * 10 * (n % 2 ? 1 : -1);
      const ox = (-dy / len) * off, oy = (dx / len) * off;
      const A = [x1 + ox, y1 + oy], B = [x2 + ox, y2 + oy];
      const st = net.linkState(l);
      const c = CABLES[l.cable];
      const g = s("g", { class: "nx-link", tabindex: 0 });
      g.append(s("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "transparent", "stroke-width": 16 }));
      g.append(s("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: c.color, "stroke-width": 3, "stroke-dasharray": l.cable === "cross" ? "8 5" : l.cable === "console" ? "2 4" : l.cable === "serial" ? "14 4 2 4" : null }));
      // Lampu link di kedua ujung + label port
      for (const [end, P, Q] of [[l.a, A, B], [l.b, B, A]]) {
        const t = 0.22, px = P[0] + (Q[0] - P[0]) * t, py = P[1] + (Q[1] - P[1]) * t;
        const ps = net.portState(end.dev, end.port);
        g.append(s("circle", { cx: px, cy: py, r: 5, fill: STATE_COLOR[ps] || "#f59e0b", stroke: "#fff", "stroke-width": 1.5 }));
        const lx = P[0] + (Q[0] - P[0]) * 0.32, ly = P[1] + (Q[1] - P[1]) * 0.32;
        const tx = s("text", { x: lx, y: ly - 7, class: "nx-port" });
        tx.textContent = end.port;
        g.append(tx);
      }
      if (st === "bad") {
        const t = s("text", { x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2 - 6, class: "nx-bad" });
        t.textContent = "kabel salah";
        g.append(t);
      }
      const title = s("title");
      title.textContent = `${l.a.dev} ${l.a.port} ↔ ${l.b.dev} ${l.b.port} (${c.label})`;
      g.append(title);
      g.addEventListener("click", (e) => { e.stopPropagation(); clickLink(l); });
      svg.append(g);
    }
    // Perangkat
    for (const id of Object.keys(INVENTORY)) {
      const [x, y] = POS[id];
      const g = s("g", { class: `nx-node ${selected === id && tool === "select" ? "sel" : ""} ${pick?.dev === id ? "pick" : ""}`, transform: `translate(${x},${y})`, tabindex: 0, role: "button", "aria-label": id });
      g.append(s("circle", { cx: 0, cy: 0, r: 46, class: "nx-halo" }));
      g.append(deviceIcon(id));
      const t = s("text", { x: 0, y: 38, class: "nx-name" });
      t.textContent = hostLabel(id);
      g.append(t);
      const D = net.dev(id);
      if (D.type === "pc") {
        const ip = s("text", { x: 0, y: 53, class: "nx-ip" });
        ip.textContent = D.ip ? `${D.ip}/${maskBits(D.mask) ?? "?"}` : "belum ada IP";
        g.append(ip);
      } else if (hostLabel(id) !== id) {
        const sub = s("text", { x: 0, y: 53, class: "nx-ip" });
        sub.textContent = `(${id})`;
        g.append(sub);
      }
      g.addEventListener("click", (e) => { e.stopPropagation(); clickDevice(id, e); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter") clickDevice(id, e); });
      svg.append(g);
    }
  }
  svg.addEventListener("click", () => { portMenu.hidden = true; });

  function clickLink(l) {
    const info = `${l.a.dev} ${l.a.port} ↔ ${l.b.dev} ${l.b.port} (${CABLES[l.cable].label})`;
    if (tool !== "cut") { say(`${info}. Untuk mencabut, pilih alat ✂️ Cabut lalu klik kabelnya.`, net.linkState(l) !== "bad"); return; }
    net.disconnect(l.a.dev, l.a.port);
    say(`Kabel ${info} dicabut.`, true);
  }
  function clickDevice(id, e) {
    if (tool === "select" || tool === "cut") { if (id !== selected) { pcTab = "desktop"; pcApp = null; } selected = id; portMenu.hidden = true; drawTopo(); renderDev(); return; }
    // mode kabel: tampilkan pilihan port
    const want = tool === "console" ? "console" : tool === "serial" ? "serial" : "eth";
    const ports = INVENTORY[id].ports;
    portMenu.innerHTML = "";
    portMenu.append(h("b", {}, `${id}: pilih port`));
    const list = h("div", { class: "nx-portlist" });
    for (const p of ports) {
      const busy = !!net.peerOf(id, p);
      const fits = portKind(p) === want;
      list.append(h("button", {
        disabled: busy || !fits,
        title: busy ? "Sudah terpasang kabel" : !fits ? `Kabel ${CABLES[tool].label} tidak cocok untuk port ini` : longName(p),
        onclick: (ev) => { ev.stopPropagation(); choosePort(id, p); },
      }, p));
    }
    portMenu.append(list, h("button", { class: "link", onclick: (ev) => { ev.stopPropagation(); portMenu.hidden = true; } }, "Batal"));
    const box = svg.getBoundingClientRect(), wrap = portMenu.parentElement.getBoundingClientRect();
    const [x, y] = POS[id];
    const px = box.left - wrap.left + (x / 900) * box.width, py = box.top - wrap.top + (y / 520) * box.height;
    portMenu.style.left = `${Math.max(6, Math.min(px - 90, wrap.width - 200))}px`;
    portMenu.style.top = `${Math.max(6, Math.min(py + 30, wrap.height - 170))}px`;
    portMenu.hidden = false;
    void e;
  }
  function choosePort(id, p) {
    portMenu.hidden = true;
    if (!pick) { pick = { dev: id, port: p }; drawTopo(); hint(); return; }
    if (pick.dev === id) { say("Pilih perangkat yang berbeda untuk ujung kedua.", false); return; }
    const r = net.connect(pick, { dev: id, port: p }, tool);
    if (!r.ok) say(r.msg, false);
    else if (r.bad) say(`Kabel terpasang, tetapi lampunya merah: ${CABLES[tool].label} bukan kabel yang tepat untuk ${pick.dev} ↔ ${id}. Cabut lalu ganti kabelnya.`, false);
    else say(`Tersambung: ${pick.dev} ${pick.port} ↔ ${id} ${p}.`, true);
    pick = null;
    drawTopo();
  }

  // ---------- Panel perangkat ----------
  function term(id) {
    if (terms[id]) return terms[id];
    const D = net.dev(id);
    const T = { lines: [], stack: [], hist: [], hi: 0 };
    if (D.type === "pc") {
      T.stack.push({ shell: createPcShell(net, id), origin: id });
      T.lines.push("Packet Tracer PC Command Line 1.0 (simulasi)", "Ketik help untuk daftar perintah.", "");
    } else {
      const sh = createIos(net, id);
      T.stack.push({ shell: sh, origin: id });
      T.lines.push(...sh.start(), "");
    }
    return (terms[id] = T);
  }
  const top = (T) => T.stack[T.stack.length - 1];
  function promptOf(T) {
    const t = top(T);
    if (t.login) return t.login.prompt;
    return t.shell.prompt();
  }
  function secretOf(T) {
    const t = top(T);
    return t.login ? t.login.secret : !!t.shell.secret;
  }
  function runLine(id, line) {
    const T = term(id);
    const t = top(T);
    T.lines.push(promptOf(T) + (secretOf(T) ? "" : line));
    if (line.trim() && !secretOf(T)) { T.hist.push(line); T.hi = T.hist.length; }
    if (t.login) { t.login.step(line); return; }
    if (line.trim().toLowerCase() === "cls" && net.dev(id).type === "pc" && T.stack.length === 1) { T.lines = []; return; }
    const out = t.shell.exec(line);
    handle(T, id, out);
  }
  function handle(T, id, out) {
    if (Array.isArray(out)) { T.lines.push(...out); return; }
    if (out?.close) {
      T.lines.push(...(out.out || []));
      T.stack.pop();
      return;
    }
    if (out?.remote) startRemote(T, out.remote);
  }
  // Login jarak jauh (Telnet/SSH)
  function startRemote(T, r) {
    const origin = top(T).origin;
    const D = net.dev(r.dev);
    T.lines.push(r.proto === "ssh" ? `Trying ${r.ip} ... Open (SSH)` : `Trying ${r.ip} ... Open`, "");
    if (D.banner) T.lines.push(D.banner, "");
    const entry = { shell: null, origin: r.dev, remoteFrom: origin };
    let tries = 0, user = r.user || null;
    const success = () => {
      entry.login = null;
      entry.shell = createIos(net, r.dev, { remoteFrom: origin });
      net.record({ kind: r.proto, from: origin, to: r.ip, ok: true, user });
    };
    const fail = () => {
      tries++;
      T.lines.push(r.proto === "ssh" ? "% Authentication failed" : "% Login invalid", "");
      if (tries >= 3) { T.stack.pop(); T.lines.push("[Connection closed by foreign host]"); return false; }
      return true;
    };
    const askPass = () => ({
      prompt: "Password: ", secret: true,
      step(inp) {
        const okPw = D.vtyLogin === "local" || r.proto === "ssh" ? D.users[user] === inp : D.vtyPassword === inp;
        if (okPw) success(); else if (fail()) entry.login = user && D.vtyLogin === "local" && r.proto !== "ssh" ? askUser() : askPass();
      },
    });
    const askUser = () => ({ prompt: "Username: ", secret: false, step(inp) { user = inp.trim(); entry.login = askPass(); } });
    entry.login = r.proto === "telnet" && D.vtyLogin === "local" ? askUser() : askPass();
    if (r.proto === "telnet") T.lines.push("User Access Verification", "");
    T.stack.push(entry);
  }

  function terminalView(id) {
    const T = term(id);
    const out = h("pre", { class: "cx-term-out nx-term-out" }, T.lines.slice(-400).join("\n"));
    const input = h("input", { class: "cx-term-in", type: secretOf(T) ? "password" : "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Perintah" });
    const pr = h("span", {}, promptOf(T));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        runLine(id, input.value);
        input.value = "";
        out.textContent = T.lines.slice(-400).join("\n");
        pr.textContent = promptOf(T);
        input.type = secretOf(T) ? "password" : "text";
        out.scrollTop = out.scrollHeight;
        renderSteps();
        refreshSide();
      } else if (e.key === "ArrowUp") {
        if (T.hi > 0) { T.hi--; input.value = T.hist[T.hi] || ""; }
        e.preventDefault();
      } else if (e.key === "ArrowDown") {
        if (T.hi < T.hist.length) { T.hi++; input.value = T.hist[T.hi] || ""; }
        e.preventDefault();
      } else if (e.key === "Tab") {
        e.preventDefault();
      }
    });
    const box = h("div", { class: "cx-term nx-term", onclick: () => input.focus() }, out, h("div", { class: "cx-term-line" }, pr, input));
    setTimeout(() => { out.scrollTop = out.scrollHeight; if (dialog.open && window.innerWidth > 900) input.focus({ preventScroll: true }); }, 0);
    return box;
  }
  // Setelah perintah: perbarui topologi (status link, nama) tanpa merender ulang terminal
  function refreshSide() { drawTopo(); }

  function renderDev() {
    const id = selected;
    const D = net.dev(id);
    devPanel.innerHTML = "";
    const type = { pc: "PC", switch: "Switch Layer 2 (24 port, ditampilkan 8 + 2 uplink)", router: "Router (2 GigabitEthernet, 2 Serial)" }[D.type];
    const ports = INVENTORY[id].ports.map((p) => {
      const pe = net.peerOf(id, p);
      const st = pe ? net.portState(id, p) : "nolink";
      return h("li", { class: `nx-pst ${pe ? st : "free"}` }, h("b", {}, p), pe ? ` → ${pe.dev} ${pe.port}` : " (kosong)");
    });
    devPanel.append(
      h("div", { class: "nx-devhead" }, h("h3", {}, `${hostLabel(id)}${hostLabel(id) !== id ? ` (${id})` : ""}`), h("small", {}, type)),
      h("details", { class: "nx-portsbox" }, h("summary", {}, "Port & kabel"), h("ul", {}, ports)));
    if (D.type === "pc") {
      devPanel.innerHTML = "";
      devPanel.append(pcWindow(id, ports));
    } else {
      devPanel.append(h("p", { class: "cx-muted nx-cli-hint" }, "CLI: mulai dengan ", h("code", {}, "enable"), " lalu ", h("code", {}, "configure terminal"), ". Ketik ", h("code", {}, "?"), " untuk bantuan."), terminalView(id));
    }
  }
  // Jendela PC ala Packet Tracer: tab Physical / Config / Desktop; Desktop berisi ikon aplikasi
  function pcWindow(id, ports) {
    const tabBtn = (k, label) => h("button", { class: pcTab === k ? "on" : "", "data-pctab": k, onclick: () => { pcTab = k; renderDev(); } }, label);
    const win = h("div", { class: "pt-win" },
      h("div", { class: "pt-title" }, h("span", {}, "🖥️ ", id), h("small", {}, "PC")),
      h("div", { class: "pt-tabs" }, tabBtn("physical", "Physical"), tabBtn("config", "Config"), tabBtn("desktop", "Desktop")));
    const body = h("div", { class: "pt-body" });
    win.append(body);
    if (pcTab === "physical") {
      body.append(h("p", { class: "cx-muted" }, "Port fisik PC dan kabel yang terpasang."), h("ul", { class: "nx-physports" }, ports));
    } else if (pcTab === "config") {
      body.append(h("div", { class: "pt-cfg" }, h("div", { class: "pt-cfgnav" }, h("b", {}, "INTERFACE"), h("span", { class: "on" }, "FastEthernet0")), ipForm(id, "FastEthernet0")));
    } else if (!pcApp) {
      const app = (k, icon, label, ok = true) => h("button", { class: `pt-app ${ok ? "" : "off"}`, "data-app": k, disabled: !ok, title: ok ? label : "Tidak dipakai di lab ini", onclick: () => { pcApp = k; renderDev(); } }, h("span", { class: "pt-ico" }, icon), label);
      body.append(h("div", { class: "pt-desktop" },
        app("ip", "🌐", "IP Configuration"),
        app("cmd", "⌨️", "Command Prompt"),
        app("web", "🧭", "Web Browser", false),
        app("term", "🖧", "Terminal", false),
        app("mail", "✉️", "Email", false),
        app("text", "📝", "Text Editor", false)));
    } else {
      const title = pcApp === "ip" ? "IP Configuration" : "Command Prompt";
      body.append(h("div", { class: "pt-appwin" },
        h("div", { class: "pt-apptitle" }, h("b", {}, title), h("button", { class: "pt-x", "aria-label": `Tutup ${title}`, onclick: () => { pcApp = null; renderDev(); } }, "X")),
        pcApp === "ip" ? ipForm(id, "FastEthernet0") : terminalView(id)));
    }
    return win;
  }
  // Isian IP seperti Packet Tracer: tidak ada tombol simpan, nilai langsung dipakai saat pindah kolom / Enter
  function ipForm(id, ifname) {
    const D = net.dev(id);
    const f = h("form", { class: "nx-ipform pt-ipform" });
    const mode = h("div", { class: "pt-mode" },
      h("b", {}, "IP Configuration"),
      h("label", { class: "cx-check" }, h("input", { type: "radio", name: "ipm", value: "dhcp", checked: D.dhcp }), "DHCP"),
      h("label", { class: "cx-check" }, h("input", { type: "radio", name: "ipm", value: "static", checked: !D.dhcp }), "Static"));
    const fld = (label, name, val) => h("label", { class: "pt-field" }, h("span", {}, label), h("input", { name, value: val || "", inputmode: "decimal", autocomplete: "off", spellcheck: "false" }));
    const status = h("p", { class: "pt-status" });
    f.append(h("div", { class: "pt-if" }, "Interface ", h("b", {}, ifname)), mode,
      fld("IPv4 Address", "ip", D.ip),
      fld("Subnet Mask", "mask", D.mask),
      fld("Default Gateway", "gw", D.gw),
      fld("DNS Server", "dns", D.dns),
      status);
    const dis = () => { for (const n of ["ip", "mask", "gw", "dns"]) f.elements[n].disabled = f.elements.ipm.value === "dhcp"; };
    if (D.dhcp) status.textContent = D.ip ? "DHCP request successful." : "DHCP failed. APIPA is being used.";
    mode.addEventListener("change", () => {
      dis();
      if (f.elements.ipm.value === "dhcp") {
        status.textContent = "Requesting IP Address...";
        const r = net.dhcpRequest(id);
        net.changed({ type: "dhcp" });
        if (r.ok) say(`DHCP berhasil: ${id} mendapat ${r.ip} dari ${r.server}.`, true);
        else { say(r.reason === "nolink" ? "DHCP gagal: kabel PC belum tersambung." : "DHCP gagal: tidak ada server DHCP di jaringan ini. Kembali ke Static atau siapkan pool DHCP di router.", false); D.dhcp = true; net.changed({ type: "dhcp" }); }
        renderDev();
      } else {
        D.dhcp = false;
        net.changed({ type: "pc" });
      }
    });
    setTimeout(dis, 0);
    // Seperti Packet Tracer: setelah IP diisi, subnet mask default terisi otomatis sesuai kelasnya
    const defMask = (ip) => { const a = +ip.split(".")[0]; return a < 128 ? "255.0.0.0" : a < 192 ? "255.255.0.0" : "255.255.255.0"; };
    const apply = (name) => {
      const el = f.elements[name];
      const v = el.value.trim();
      if (v && (name === "mask" ? maskBits(v) == null : ip2n(v) == null)) {
        say(name === "mask" ? "Subnet mask tidak valid. Contoh: 255.255.255.0" : `${name === "ip" ? "Alamat IP" : name === "gw" ? "Default gateway" : "DNS server"} tidak valid. Contoh: 192.168.1.10`, false);
        el.classList.add("bad");
        return;
      }
      el.classList.remove("bad");
      if (D[name] === v && !(name === "ip" && v && !D.mask)) return;
      D[name] = v;
      D.dhcp = false;
      if (name === "ip" && v && !f.elements.mask.value.trim()) { D.mask = defMask(v); f.elements.mask.value = D.mask; }
      net.changed({ type: "pc" });
      say(`${id} FastEthernet0: ${D.ip || "-"} / ${D.mask || "-"}, gateway ${D.gw || "-"}.`, true);
    };
    for (const n of ["ip", "mask", "gw", "dns"]) {
      f.elements[n].addEventListener("change", () => apply(n));
      f.elements[n].addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); apply(n); } });
    }
    f.addEventListener("submit", (e) => e.preventDefault());
    return f;
  }

  // ---------- Langkah praktikum ----------
  function renderSteps() {
    const d = getSteps?.();
    stepsEl.innerHTML = "";
    if (!d) { stepsEl.hidden = true; return; }
    stepsEl.hidden = false;
    stepsEl.append(
      h("details", { open: window.innerWidth > 900 },
        h("summary", {}, h("small", {}, d.label), h("b", {}, d.title)),
        h("ol", {}, d.steps.map((st) => h("li", { class: st.done ? "done" : "" }, h("span", { class: "tick" }, st.done ? "✓" : ""), h("div", {}, h("span", { html: st.text }), st.dev && !st.done ? h("button", { class: "cx-where", onclick: () => { tool = "select"; selected = st.dev; if (st.tab) { pcTab = "desktop"; pcApp = st.tab; } renderAll(); } }, `→ buka ${st.dev}`) : null)))),
        d.complete ? h("p", { class: "cx-done" }, "🎉 Praktikum selesai! Tutup laptop untuk lanjut.") : null));
  }

  function renderAll() { renderTools(); drawTopo(); renderDev(); renderSteps(); }

  net.subscribe((_, ev) => {
    if (!dialog.open) return;
    if (ev.type === "reset") { for (const k of Object.keys(terms)) delete terms[k]; renderAll(); return; }
    drawTopo();
    renderSteps();
    // Jangan render ulang panel bila sedang mengetik di terminal/form
    const f = document.activeElement;
    if (f && devPanel.contains(f)) return;
    if (ev.type === "link") renderDev();
  });

  return {
    open(dev) {
      if (dev) selected = dev;
      if (!dialog.open) dialog.showModal();
      renderAll();
      hint();
    },
    close() { dialog.close(); },
    refresh() { if (dialog.open) renderAll(); },
  };
}
