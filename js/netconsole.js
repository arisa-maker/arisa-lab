// "Simulator Jaringan" di layar laptop lab jaringan: merangkai kabel port ke port,
// lalu mengonfigurasi router/switch lewat CLI dan PC lewat IP Configuration / Command Prompt.
import { INVENTORY, CABLES, portKind, longName, ip2n, maskBits, nicOf } from "./netsim.js";
import { MODELS, CABLE_MODELS, drawDevice, drawCable, modelOf, svgUrl } from "./nethw.js";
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
  AP1: [450, 330], LAPTOP1: [450, 455],
};
// Warna kabel fisik (seperti kabel sebenarnya di lab)
const PHYS_COLOR = { straight: "#2563eb", cross: "#dc2626", console: "#7dd3fc", serial: "#1f2937" };
const STATE_COLOR = { up: "#22c55e", down: "#f59e0b", nolink: "#f59e0b", bad: "#ef4444" };

export function createNetConsole(dialog, net, { getSteps, onClose } = {}) {
  let tool = "select"; // select | straight | cross | console | serial | cut
  let pick = null; // {dev, port} ujung pertama kabel
  let selected = "PC1";
  let pcTab = "desktop"; // physical | config | desktop (seperti jendela PC di Packet Tracer)
  let pcApp = null; // null (layar desktop) | "ip" | "cmd" | "wifi"
  let devTab = null; // tab jendela router/switch/AP: "cli" | "config" | "physical"
  let view = "logic"; // logic (seperti Packet Tracer) | phys (bentuk fisik perangkat & kabel)
  const terms = {}; // dev -> {lines[], stack[], hist[], hi}

  dialog.innerHTML = "";
  const notice = h("div", { class: "cx-notice", "aria-live": "polite" });
  const svg = s("svg", { viewBox: "0 0 900 520", class: "nx-svg", role: "img", "aria-label": "Topologi jaringan" });
  const toolbar = h("div", { class: "nx-tools" });
  const devPanel = h("section", { class: "nx-dev" });
  const stepsEl = h("aside", { class: "cx-steps" });
  const portMenu = h("div", { class: "nx-ports", hidden: true });
  const catalog = h("div", { class: "nx-catalog", hidden: true, role: "dialog", "aria-label": "Katalog perangkat lab" });
  const topo = h("div", { class: "nx-topo" }, toolbar, h("div", { class: "nx-canvas" }, svg, portMenu), notice);
  dialog.append(
    h("div", { class: "cx nx" },
      h("header", { class: "cx-top" },
        h("b", {}, "🔌 Simulator Jaringan"),
        h("span", { class: "cx-region" }, "Lab Jaringan Komputer · 3 router Cisco 1941, 2 switch Catalyst 2960, 4 PC Dell, 1 access point TP-Link, 1 laptop"),
        h("button", { class: "cx-close", onclick: () => onClose?.() }, "Tutup laptop ✕")),
      h("div", { class: "nx-body" }, topo, devPanel, stepsEl, catalog),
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
    const btn = (k, label, title) => h("button", { class: `nx-tool ${tool === k ? "on" : ""}`, title, "data-tool": k, onclick: () => { tool = k; pick = null; portMenu.hidden = true; renderTools(); drawTopo(); hint(); } }, label);
    toolbar.append(
      btn("select", "👆 Pilih", "Klik perangkat untuk mengonfigurasi"),
      h("span", { class: "nx-sep" }, "Kabel:"),
      ...Object.entries(CABLES).map(([k, c]) => btn(k, h("span", {}, h("i", { class: "nx-swatch", style: `background:${view === "phys" ? PHYS_COLOR[k] : c.color}` }), c.label.split(" ")[0]), `${c.label}: ${CABLE_MODELS[k].product}`)),
      btn("cut", "✂️ Cabut", "Klik kabel untuk mencabutnya"),
      h("span", { class: "nx-viewsw", role: "group", "aria-label": "Tampilan" },
        h("button", { class: view === "logic" ? "on" : "", "data-view": "logic", onclick: () => { view = "logic"; pick = null; renderTools(); drawTopo(); hint(); } }, "🗺️ Logis"),
        h("button", { class: view === "phys" ? "on" : "", "data-view": "phys", onclick: () => { view = "phys"; pick = null; portMenu.hidden = true; renderTools(); drawTopo(); hint(); } }, "🔧 Fisik")),
      h("button", { class: "nx-tool", id: "nx-catalog-btn", onclick: () => openCatalog() }, "📦 Katalog"));
  }
  function hint() {
    if (tool === "select") say("Klik perangkat untuk membuka CLI (router/switch) atau Desktop (PC).", true);
    else if (tool === "cut") say("Klik kabel yang ingin dicabut.", true);
    else if (view === "phys") say(pick ? `Ujung pertama tercolok di ${pick.dev} ${pick.port}. Sekarang klik port tujuan.` : `${CABLE_MODELS[tool].name} (${CABLE_MODELS[tool].product}). Klik port pertama di gambar perangkat.`, true);
    else say(pick ? `Ujung pertama: ${pick.dev} ${pick.port}. Sekarang klik perangkat kedua.` : `${CABLE_MODELS[tool].name}: klik perangkat pertama, lalu pilih port.`, true);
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
    } else if (t === "ap") {
      g.append(s("ellipse", { cx: 0, cy: 0, rx: 30, ry: 12, fill: "#e2e8f0", stroke: "#94a3b8", "stroke-width": 2 }), s("circle", { cx: 0, cy: -1, r: 4, fill: "#22c55e" }));
      for (const r of [12, 20]) g.append(s("path", { d: `M${-r} ${-10 - r / 2} q${r} ${-r * 0.8} ${2 * r} 0`, stroke: "#0ea5e9", "stroke-width": 3, fill: "none", "stroke-linecap": "round" }));
    } else if (id.startsWith("LAPTOP")) {
      g.append(s("rect", { x: -24, y: -22, width: 48, height: 30, rx: 3, fill: "#1f2937" }), s("rect", { x: -20, y: -18, width: 40, height: 22, fill: "#93c5fd" }), s("path", { d: "M-32 10 h64 l-6 8 h-52 z", fill: "#475569" }));
    } else {
      g.append(s("rect", { x: -26, y: -24, width: 52, height: 34, rx: 4, fill: "#334155" }), s("rect", { x: -21, y: -19, width: 42, height: 24, fill: "#93c5fd" }), s("rect", { x: -8, y: 10, width: 16, height: 6, fill: "#334155" }), s("rect", { x: -20, y: 16, width: 40, height: 4, rx: 2, fill: "#475569" }));
    }
    return g;
  }
  function drawTopo() {
    svg.innerHTML = "";
    dialog.classList.toggle("nx-physmode", view === "phys");
    if (view === "phys") return drawPhys();
    svg.setAttribute("viewBox", "0 0 900 520");
    svg.append(s("rect", { x: 0, y: 0, width: 900, height: 520, fill: "#f8fafc" }));
    // Sambungan WiFi (garis putus-putus biru muda)
    for (const id of Object.keys(INVENTORY)) {
      const ap = net.assocOf(id);
      if (!ap) continue;
      const [x1, y1] = POS[id], [x2, y2] = POS[ap];
      svg.append(s("line", { x1, y1, x2, y2, stroke: "#0ea5e9", "stroke-width": 2.5, "stroke-dasharray": "3 6", "stroke-linecap": "round" }));
      const t = s("text", { x: (x1 + x2) / 2 + 8, y: (y1 + y2) / 2, class: "nx-port" });
      t.textContent = `WiFi: ${net.dev(ap).ssid}`;
      svg.append(t);
    }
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

  // ---------- Tampilan fisik: gambar panel perangkat sebenarnya, kabel tercolok di port ----------
  // Tata letak: rak (3 router Cisco 1941, 2 switch Catalyst 2960) di kiri, PC/AP/laptop di kanan.
  const PHYS = (() => {
    const L = {}, place = (id, x, y, sc) => { const d = drawDevice(id, INVENTORY[id].type); L[id] = { x, y, sc, d, url: svgUrl(d.svg) }; };
    place("R1", 30, 14, 0.6); place("R2", 30, 128, 0.6); place("R3", 30, 242, 0.6);
    place("SW1", 30, 372, 0.6); place("SW2", 30, 440, 0.6);
    ["PC1", "PC2", "PC3", "PC4"].forEach((id, i) => place(id, 588 + i * 76, 14, 0.36));
    place("AP1", 600, 200, 0.5); place("LAPTOP1", 760, 204, 0.5);
    return L;
  })();
  const portXY = (dev, port) => {
    const P = PHYS[dev], q = P?.d.ports[port];
    if (!q) return null;
    return { x: P.x + (q.x + q.w / 2) * P.sc, y: P.y + (q.y + q.h / 2) * P.sc, w: q.w * P.sc, h: q.h * P.sc, left: P.x + q.x * P.sc, top: P.y + q.y * P.sc };
  };
  function drawPhys() {
    svg.setAttribute("viewBox", "0 0 900 560");
    svg.append(s("rect", { x: 0, y: 0, width: 900, height: 560, fill: "#eef2f6" }));
    // rak 19 inci
    svg.append(s("rect", { x: 14, y: 4, width: 560, height: 516, rx: 6, fill: "#111827" }), s("rect", { x: 22, y: 8, width: 544, height: 508, fill: "#1f2937" }));
    const lbl = (x, y, t, cls = "nx-phys-lbl") => { const e = s("text", { x, y, class: cls }); e.textContent = t; svg.append(e); };
    lbl(294, 548, "Rak 19″: router Cisco 1941 (panel belakang) & switch Catalyst 2960 (panel depan)");
    lbl(735, 190, "PC Dell OptiPlex 7010 (panel belakang)");
    lbl(735, 324, "Access point TP-Link EAP225  ·  Laptop ThinkPad");
    svg.append(s("rect", { x: 584, y: 336, width: 304, height: 190, rx: 8, fill: "#fff", stroke: "#cbd5e1" }));
    const help = ["Cara memasang kabel:", "1. Pilih jenis kabel di toolbar.", "2. Klik port pertama (kotak RJ45/serial/console).", "3. Klik port kedua.", "Lampu hijau = link aktif, oranye = port", "mati (shutdown), merah = kabel salah.", "Klik gambar perangkat untuk membuka jendelanya."];
    help.forEach((t, i) => lbl(598, 360 + i * 22, t, i ? "nx-phys-help" : "nx-phys-help b"));
    const hots = [];
    for (const [id, P] of Object.entries(PHYS)) {
      const g = s("g", { class: `nx-phys-dev ${selected === id ? "sel" : ""}`, "data-dev": id });
      g.append(s("image", { href: P.url, x: P.x, y: P.y, width: P.d.w * P.sc, height: P.d.h * P.sc }));
      const t = s("title"); t.textContent = `${id}: ${modelOf(id, INVENTORY[id].type).model}`; g.append(t);
      g.addEventListener("click", (e) => { e.stopPropagation(); if (tool === "select" || tool === "cut") clickDevice(id, e); else say("Klik tepat pada port (kotak konektor) untuk mencolokkan kabel.", false); });
      svg.append(g);
      // titik klik setiap port + lampu status
      for (const port of Object.keys(P.d.ports)) {
        if (portKind(port) === "wifi") continue;
        const q = portXY(id, port);
        const busy = !!net.peerOf(id, port);
        const fits = tool === "select" || tool === "cut" || portKind(port) === (tool === "console" ? "console" : tool === "serial" ? "serial" : "eth");
        const hot = s("rect", { x: q.left - 2, y: q.top - 2, width: q.w + 4, height: q.h + 4, rx: 3, class: `nx-phys-port ${pick?.dev === id && pick.port === port ? "pick" : ""} ${tool !== "select" && tool !== "cut" && fits && !busy ? "can" : ""}`, "data-port": `${id}|${port}`, tabindex: 0 });
        const tt = s("title"); tt.textContent = `${id} ${longName(port)}${busy ? " (terpakai)" : ""}`; hot.append(tt);
        const act = (e) => { e.stopPropagation(); clickPhysPort(id, port); };
        hot.addEventListener("click", act);
        hot.addEventListener("keydown", (e) => { if (e.key === "Enter") act(e); });
        hots.push(hot);
      }
    }
    // kabel: kurva melengkung ke bawah, warna sesuai kabel sebenarnya
    for (const l of net.state.links) {
      const A = portXY(l.a.dev, l.a.port), B = portXY(l.b.dev, l.b.port);
      if (!A || !B) continue;
      const sag = 40 + Math.min(120, Math.abs(A.x - B.x) * 0.15 + Math.abs(A.y - B.y) * 0.1);
      const d = `M${A.x} ${A.y} C ${A.x} ${A.y + sag}, ${B.x} ${B.y + sag}, ${B.x} ${B.y}`;
      const g = s("g", { class: "nx-link nx-phys-cable", tabindex: 0, "pointer-events": tool === "cut" || tool === "select" ? null : "none" });
      g.append(s("path", { d, stroke: "transparent", "stroke-width": 14, fill: "none" }));
      g.append(s("path", { d, stroke: "#0b1220", "stroke-width": 6.5, fill: "none", opacity: 0.35 }));
      g.append(s("path", { d, stroke: PHYS_COLOR[l.cable], "stroke-width": l.cable === "serial" ? 5.5 : 4.5, fill: "none", "stroke-linecap": "round" }));
      for (const [end, P] of [[l.a, A], [l.b, B]]) {
        // badan konektor yang tercolok + lampu port
        g.append(s("rect", { x: P.x - P.w / 2 + 1, y: P.y - P.h / 2 + 1, width: P.w - 2, height: P.h - 2, rx: 2, fill: l.cable === "serial" ? "#6b7280" : l.cable === "console" ? "#bae6fd" : "#e0ecf7", stroke: PHYS_COLOR[l.cable], "stroke-width": 1.5, opacity: 0.95 }));
        const st = net.portState(end.dev, end.port);
        g.append(s("circle", { cx: P.x + P.w / 2 + 3, cy: P.y - P.h / 2 - 1, r: 3.2, fill: STATE_COLOR[st] || "#f59e0b", stroke: "#fff", "stroke-width": 1 }));
      }
      const t = s("title"); t.textContent = `${l.a.dev} ${l.a.port} ↔ ${l.b.dev} ${l.b.port} (${CABLE_MODELS[l.cable].name})`; g.append(t);
      g.addEventListener("click", (e) => { e.stopPropagation(); clickLink(l); });
      svg.append(g);
    }
    // titik port di atas kabel agar tetap bisa diklik
    hots.forEach((x) => svg.append(x));
    // WiFi: gelombang dari AP ke laptop yang tersambung
    for (const id of Object.keys(INVENTORY)) {
      const ap = net.assocOf(id);
      if (!ap || !PHYS[id]) continue;
      const a = PHYS[ap], b = PHYS[id];
      const ax = a.x + 48, ay = a.y + 50, bx = b.x + 65, by = b.y + 35;
      svg.append(s("path", { d: `M${ax} ${ay} Q ${(ax + bx) / 2} ${ay - 60} ${bx} ${by}`, stroke: "#0ea5e9", "stroke-width": 3, "stroke-dasharray": "2 7", fill: "none", "stroke-linecap": "round" }));
      lbl((ax + bx) / 2, ay - 40, `📶 ${net.dev(ap).ssid}`, "nx-phys-wifi");
    }
  }
  function clickPhysPort(id, port) {
    if (tool === "select") { clickDevice(id); return; }
    if (tool === "cut") {
      if (!net.peerOf(id, port)) return say(`${id} ${port} tidak terpasang kabel.`, false);
      const pe = net.peerOf(id, port);
      net.disconnect(id, port);
      say(`Kabel ${id} ${port} ↔ ${pe.dev} ${pe.port} dicabut.`, true);
      return;
    }
    const want = tool === "console" ? "console" : tool === "serial" ? "serial" : "eth";
    if (net.peerOf(id, port)) return say(`${id} ${port} sudah terpasang kabel. Cabut dulu dengan ✂️ Cabut.`, false);
    if (portKind(port) !== want) return say(`Konektor ${CABLE_MODELS[tool].name} tidak muat di port ${longName(port)}.`, false);
    choosePort(id, port);
  }
  svg.addEventListener("click", () => { portMenu.hidden = true; });
  let pointerDown = false, drawPending = false;
  svg.addEventListener("pointerdown", () => { pointerDown = true; });
  window.addEventListener("pointerup", () => {
    pointerDown = false;
    if (drawPending) { drawPending = false; setTimeout(() => { if (dialog.open) drawTopo(); }, 0); }
  });

  function clickLink(l) {
    const info = `${l.a.dev} ${l.a.port} ↔ ${l.b.dev} ${l.b.port} (${CABLES[l.cable].label})`;
    if (tool !== "cut") { say(`${info}. Untuk mencabut, pilih alat ✂️ Cabut lalu klik kabelnya.`, net.linkState(l) !== "bad"); return; }
    net.disconnect(l.a.dev, l.a.port);
    say(`Kabel ${info} dicabut.`, true);
  }
  function clickDevice(id, e) {
    if (tool === "select" || tool === "cut") { if (id !== selected) { pcTab = "desktop"; pcApp = null; devTab = null; } selected = id; portMenu.hidden = true; drawTopo(); renderDev(); return; }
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
      } else if (e.key === "Tab" || (e.key === "?" && !e.ctrlKey && !e.metaKey)) {
        // Tab = lengkapi perintah, ? = bantuan sesuai konteks (langsung, tanpa Enter) seperti IOS
        const t = top(T);
        if (t.login || secretOf(T) || !t.shell.complete) { if (e.key === "Tab") e.preventDefault(); return; }
        e.preventDefault();
        const v = input.value;
        if (e.key === "Tab") {
          const r = t.shell.complete(v);
          input.value = r.line;
          if (r.list.length) T.lines.push(promptOf(T) + v, r.list.map((x) => x.word).join("  "));
        } else {
          T.lines.push(promptOf(T) + v + "?", ...(t.shell.help(v) || []));
        }
        out.textContent = T.lines.slice(-400).join("\n");
        out.scrollTop = out.scrollHeight;
        input.setSelectionRange(input.value.length, input.value.length);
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
    const ports = INVENTORY[id].ports.map((p) => {
      if (portKind(p) === "wifi") {
        const ap = net.assocOf(id);
        return h("li", { class: `nx-pst ${ap ? "up" : "free"}` }, h("b", {}, "Wireless0"), ap ? ` → WiFi ${net.dev(ap).ssid} (${ap})` : " (belum tersambung WiFi)");
      }
      const pe = net.peerOf(id, p);
      const st = pe ? net.portState(id, p) : "nolink";
      return h("li", { class: `nx-pst ${pe ? st : "free"}` }, h("b", {}, longName(p)), pe ? ` → ${pe.dev} ${pe.port} (${CABLE_MODELS[pe.link.cable].name})` : " (kosong)");
    });
    if (D.type === "pc") { devPanel.append(pcWindow(id, ports)); return; }
    const tabs = D.type === "ap" ? [["physical", "Physical"], ["config", "Config"]] : [["physical", "Physical"], ["cli", "CLI"]];
    if (!tabs.some(([k]) => k === devTab)) devTab = tabs[1][0];
    const M = modelOf(id, D.type);
    const win = h("div", { class: "pt-win" },
      h("div", { class: "pt-title" }, h("span", {}, D.type === "router" ? "🛜 " : D.type === "switch" ? "🔀 " : "📶 ", hostLabel(id), hostLabel(id) !== id ? ` (${id})` : ""), h("small", {}, M.model)),
      h("div", { class: "pt-tabs" }, tabs.map(([k, label]) => h("button", { class: devTab === k ? "on" : "", "data-pctab": k, onclick: () => { devTab = k; renderDev(); } }, label))));
    const body = h("div", { class: "pt-body" });
    win.append(body);
    if (devTab === "physical") body.append(physTab(id, ports));
    else if (devTab === "config") body.append(apForm(id));
    else body.append(h("p", { class: "cx-muted nx-cli-hint" }, "CLI: mulai dengan ", h("code", {}, "enable"), " lalu ", h("code", {}, "configure terminal"), ". Ketik ", h("code", {}, "?"), " untuk bantuan, dan ", h("kbd", {}, "Tab"), " untuk melengkapi perintah."), terminalView(id));
    devPanel.append(win);
  }
  // Tab Physical: gambar perangkat sebenarnya + spesifikasi + daftar port
  function physTab(id, ports) {
    const D = net.dev(id), M = modelOf(id, D.type), d = drawDevice(id, D.type);
    return h("div", { class: "nx-physinfo" },
      h("img", { src: svgUrl(d.svg), alt: `Gambar ${M.model}`, class: "nx-physimg" }),
      h("h4", {}, `${M.brand} · ${M.model}`), h("small", { class: "cx-muted" }, M.sku),
      h("ul", { class: "nx-specs" }, M.specs.map((t) => h("li", {}, t))),
      M.note ? h("p", { class: "cx-muted" }, "ℹ️ ", M.note) : null,
      h("h4", {}, "Port & kabel terpasang"), h("ul", { class: "nx-physports" }, ports));
  }
  // Konfigurasi access point (tab Config, seperti Packet Tracer): SSID, kanal, keamanan
  function apForm(id) {
    const D = net.dev(id);
    const f = h("form", { class: "nx-ipform pt-ipform" });
    const fld = (label, name, val, attrs = {}) => h("label", { class: "pt-field" }, h("span", {}, label), h("input", { name, value: val || "", autocomplete: "off", spellcheck: "false", ...attrs }));
    const chan = h("select", { name: "channel" }, [1, 6, 11, 36, 40, 44, 48].map((c) => h("option", { value: c, selected: +D.channel === c }, `${c} (${c < 14 ? "2,4" : "5"} GHz)`)));
    f.append(
      h("div", { class: "pt-if" }, "Interface ", h("b", {}, "Port 1 (Wireless)")),
      h("label", { class: "cx-check" }, h("input", { type: "checkbox", name: "power", checked: D.power }), "Port Status: On"),
      fld("SSID", "ssid", D.ssid, { maxlength: 32, placeholder: "mis. LAB-JK" }),
      h("label", { class: "pt-field" }, h("span", {}, "Channel"), chan),
      h("div", { class: "pt-mode" }, h("b", {}, "Authentication"),
        h("label", { class: "cx-check" }, h("input", { type: "radio", name: "sec", value: "open", checked: D.security !== "wpa2" }), "Disabled"),
        h("label", { class: "cx-check" }, h("input", { type: "radio", name: "sec", value: "wpa2", checked: D.security === "wpa2" }), "WPA2-PSK")),
      fld("PSK Pass Phrase", "pass", D.pass, { type: "text", placeholder: "minimal 8 karakter" }),
      h("p", { class: "pt-status" }, `Klien tersambung: ${net.clientsOf(id).join(", ") || "-"}`));
    const apply = () => {
      const ssid = f.elements.ssid.value.trim(), sec = f.elements.sec.value, pass = f.elements.pass.value;
      f.elements.pass.disabled = sec !== "wpa2";
      if (sec === "wpa2" && pass && pass.length < 8) { say("Pass phrase WPA2 minimal 8 karakter.", false); return; }
      net.apConfig(id, { ssid, security: sec === "wpa2" && pass.length >= 8 ? "wpa2" : sec === "wpa2" ? D.security : "open", pass: sec === "wpa2" ? pass : "", channel: +f.elements.channel.value, power: f.elements.power.checked });
      say(`${id}: SSID ${ssid || "(kosong)"}, ${D.security === "wpa2" ? "WPA2-PSK" : "tanpa password"}, kanal ${D.channel}.`, true);
    };
    f.addEventListener("change", apply);
    f.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } });
    f.addEventListener("submit", (e) => e.preventDefault());
    setTimeout(() => { f.elements.pass.disabled = f.elements.sec.value !== "wpa2"; }, 0);
    return f;
  }
  // Aplikasi "PC Wireless" di laptop: pilih jaringan WiFi lalu masukkan password
  function wifiApp(id) {
    const D = net.dev(id);
    const cur = net.assocOf(id);
    const nets = Object.values(net.state.devices).filter((x) => x.type === "ap" && x.power && x.ssid);
    const box = h("div", { class: "pt-ipform" },
      h("p", { class: "pt-status" }, cur ? `✅ Tersambung ke ${net.dev(cur).ssid} (sinyal kuat)` : D.wifi?.ssid ? `❌ Gagal tersambung ke ${D.wifi.ssid}` : "Belum tersambung ke jaringan WiFi."));
    if (cur) box.append(h("button", { class: "cx-btn ghost small", type: "button", onclick: () => { net.wifiDisconnect(id); say(`${id} memutus WiFi.`, true); renderDev(); } }, "Putuskan"));
    box.append(h("b", {}, "Jaringan tersedia"));
    if (!nets.length) box.append(h("p", { class: "cx-muted" }, "Tidak ada jaringan. Atur SSID di access point dulu (tab Config pada AP1)."));
    for (const n of nets) {
      const pass = h("input", { type: "password", placeholder: n.security === "wpa2" ? "Password WiFi" : "Tanpa password", disabled: n.security !== "wpa2", "aria-label": `Password ${n.ssid}`, "data-ssid-pass": n.ssid });
      box.append(h("div", { class: "nx-wifi" },
        h("span", {}, `📶 ${n.ssid}`, h("small", {}, n.security === "wpa2" ? " 🔒 WPA2-PSK" : " terbuka", ` · kanal ${n.channel}`)),
        pass,
        h("button", { class: "cx-btn small", type: "button", "data-ssid": n.ssid, onclick: () => {
          const r = net.wifiConnect(id, n.ssid, pass.value);
          say(r.ok ? `${id} tersambung ke ${n.ssid} lewat ${r.ap}.` : r.reason === "auth" ? `Password WiFi ${n.ssid} salah.` : "SSID tidak ditemukan.", r.ok);
          renderDev();
        } }, "Connect")));
    }
    return box;
  }
  // Jendela PC/laptop ala Packet Tracer: tab Physical / Config / Desktop; Desktop berisi ikon aplikasi
  function pcWindow(id, ports) {
    const lap = nicOf(id) === "Wlan0";
    const ifn = lap ? "Wireless0" : "FastEthernet0";
    const M = modelOf(id, "pc");
    const tabBtn = (k, label) => h("button", { class: pcTab === k ? "on" : "", "data-pctab": k, onclick: () => { pcTab = k; renderDev(); } }, label);
    const win = h("div", { class: "pt-win" },
      h("div", { class: "pt-title" }, h("span", {}, lap ? "💻 " : "🖥️ ", id), h("small", {}, M.model)),
      h("div", { class: "pt-tabs" }, tabBtn("physical", "Physical"), tabBtn("config", "Config"), tabBtn("desktop", "Desktop")));
    const body = h("div", { class: "pt-body" });
    win.append(body);
    if (pcTab === "physical") {
      body.append(physTab(id, ports));
    } else if (pcTab === "config") {
      body.append(h("div", { class: "pt-cfg" }, h("div", { class: "pt-cfgnav" }, h("b", {}, "INTERFACE"), h("span", { class: "on" }, ifn)), ipForm(id, ifn)));
    } else if (!pcApp) {
      const app = (k, icon, label, ok = true) => h("button", { class: `pt-app ${ok ? "" : "off"}`, "data-app": k, disabled: !ok, title: ok ? label : "Tidak dipakai di lab ini", onclick: () => { pcApp = k; renderDev(); } }, h("span", { class: "pt-ico" }, icon), label);
      body.append(h("div", { class: "pt-desktop" },
        app("ip", "🌐", "IP Configuration"),
        app("cmd", "⌨️", "Command Prompt"),
        app("wifi", "📶", "PC Wireless", lap),
        app("web", "🧭", "Web Browser", false),
        app("term", "🖧", "Terminal", false),
        app("text", "📝", "Text Editor", false)));
    } else {
      const title = { ip: "IP Configuration", cmd: "Command Prompt", wifi: "PC Wireless" }[pcApp];
      body.append(h("div", { class: "pt-appwin" },
        h("div", { class: "pt-apptitle" }, h("b", {}, title), h("button", { class: "pt-x", "aria-label": `Tutup ${title}`, onclick: () => { pcApp = null; renderDev(); } }, "X")),
        pcApp === "ip" ? ipForm(id, ifn) : pcApp === "wifi" ? wifiApp(id) : terminalView(id)));
    }
    return win;
  }
  // ---------- Katalog perangkat & kabel ----------
  function openCatalog() {
    catalog.innerHTML = "";
    const devs = [["R1", "router"], ["SW1", "switch"], ["PC1", "pc"], ["LAPTOP1", "pc"], ["AP1", "ap"]];
    catalog.append(
      h("div", { class: "nx-cat-head" }, h("b", {}, "📦 Katalog perangkat & kabel lab"), h("button", { class: "pt-x", "aria-label": "Tutup katalog", onclick: () => (catalog.hidden = true) }, "X")),
      h("div", { class: "nx-cat-body" },
        h("h3", {}, "Perangkat"),
        devs.map(([id, t]) => { const M = modelOf(id, t); return h("div", { class: "nx-cat-item" }, h("img", { src: svgUrl(drawDevice(id, t).svg), alt: M.model }), h("div", {}, h("b", {}, `${M.brand} · ${M.model}`), h("small", { class: "cx-muted" }, ` ${M.sku}`), h("ul", { class: "nx-specs" }, M.specs.map((x) => h("li", {}, x))))); }),
        h("h3", {}, "Kabel & koneksi"),
        Object.entries(CABLE_MODELS).map(([k, c]) => h("div", { class: "nx-cat-item" }, h("img", { src: svgUrl(drawCable(k)), alt: c.name }), h("div", {}, h("b", {}, c.name), h("p", {}, c.product), h("p", { class: "cx-muted" }, `Standar: ${c.standard}`), h("p", { class: "cx-muted" }, `Dipakai untuk: ${c.use}`))))));
    catalog.hidden = false;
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
        h("ol", {}, d.steps.map((st) => h("li", { class: st.done ? "done" : "" }, h("span", { class: "tick" }, st.done ? "✓" : ""), h("div", {}, h("span", { html: st.text }), st.dev && !st.done ? h("button", { class: "cx-where", onclick: () => { tool = "select"; selected = st.dev; devTab = null; if (st.tab) { pcTab = "desktop"; pcApp = st.tab; } renderAll(); } }, `→ buka ${st.dev}`) : null)))),
        d.complete ? h("p", { class: "cx-done" }, "🎉 Praktikum selesai! Tutup laptop untuk lanjut.") : null));
  }

  function renderAll() { renderTools(); drawTopo(); renderDev(); renderSteps(); }

  net.subscribe((_, ev) => {
    if (!dialog.open) return;
    if (ev.type === "reset") { for (const k of Object.keys(terms)) delete terms[k]; renderAll(); return; }
    // Saat tombol mouse sedang ditekan di kanvas (mis. isian form tersimpan karena kehilangan fokus),
    // tunda gambar ulang agar klik pada perangkat tidak hilang.
    if (pointerDown) drawPending = true; else drawTopo();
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
