// Jendela "Perangkat & port": tampilan depan rak (elevasi) dengan merek, model,
// dan port setiap perangkat. Di sesi praktikum, kabel bisa dicabut dan dipasang
// dengan mengeklik port.
import { RACK_LIST, devicesOf, MEDIA, portKey, portInfo, portName, peerMap, analyze, CRAC_MODEL } from "./hardware.js";
import { RACK_TYPES } from "./datacenter.js";

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const short = (id) => id.replace(/^(Eth1\/|Gi1\/0\/|Te1\/1\/|eth1\/|Et)/, "");

export function createRackView(dialog, { onChange } = {}) {
  let cloud = null, editable = false, rack = "CMP-01", sel = null, pending = null, msg = null, unsub = null;

  dialog.addEventListener("close", () => { unsub?.(); unsub = null; pending = null; sel = null; msg = null; });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

  function open(rackId, opts) {
    cloud = opts.cloud;
    editable = !!opts.editable;
    rack = RACK_LIST.some(([r]) => r === rackId) ? rackId : rackId?.startsWith("CRAC") ? rackId : "CMP-01";
    sel = pending = msg = null;
    unsub?.();
    unsub = cloud.subscribe(() => { if (dialog.open) render(); });
    render();
    if (!dialog.open) dialog.showModal();
  }

  const cables = () => cloud.state.cables;
  const power = () => (editable ? cloud.state.dc : null);

  function render() {
    const peers = peerMap(cables());
    const net = analyze(cables(), power());
    const isCrac = rack.startsWith("CRAC");
    const type = isCrac ? "support" : RACK_LIST.find(([r]) => r === rack)[1];
    const css = RACK_TYPES[type].css;
    const pend = pending ? portInfo(pending) : null;

    const tabs = [...RACK_LIST.map(([r, t]) => [r, t]), ["CRAC-1", "support"], ["CRAC-2", "support"]].map(([r, t]) => {
      const x = net.racks[r];
      const bad = x && (!power() || power()[r]) && (!x.fabric && power() ? "err" : !x.redundant || x.linked < x.nodes ? "warn" : "");
      return `<button class="rv-tab ${r === rack ? "on" : ""} ${bad || ""}" data-rack="${r}" style="--c:${RACK_TYPES[t].css}">${r}${pending && pending.split(":")[0].startsWith(r + ".") ? " •" : ""}</button>`;
    }).join("");

    let body = "";
    if (isCrac) {
      body = `<div class="rv-crac"><h4>${CRAC_MODEL.brand} ${CRAC_MODEL.model}</h4><p>${CRAC_MODEL.role}. Unit ini tidak punya port data, hanya kabel listrik dan pipa air dingin/panas ke chiller. Nyalakan/matikan lewat laptop, menu Data Center.</p></div>`;
    } else {
      body = devicesOf(rack).map((d) => {
        const uTop = 42 - d.u, uBot = 42 - d.u - d.h + 1;
        const ports = d.ports.map((p) => {
          const k = portKey(d.id, p.id);
          const peer = peers.get(k);
          let cls = `rv-port m-${p.media} ${peer ? "plugged" : "free"}`;
          if (k === sel || k === pending) cls += " sel";
          if (pend && !peer && k !== pending) cls += MEDIA[p.media].group === pend.media.group && portInfo(k).dev.id !== pend.dev.id ? " fit" : " nofit";
          const tip = `${p.id} · ${MEDIA[p.media].label}${peer ? ` → ${portName(peer)}` : " · kosong"}`;
          return `<button class="${cls}" data-port="${esc(k)}" title="${esc(tip)}" aria-label="${esc(tip)}">${esc(short(p.id))}</button>`;
        }).join("");
        const used = d.ports.filter((p) => peers.has(portKey(d.id, p.id))).length;
        return `<div class="rv-dev k-${d.kind}" style="--h:${d.h}">
          <span class="rv-u">U${uTop}${d.h > 1 ? `–${uBot}` : ""}</span>
          <div class="rv-box">
            <div class="rv-head"><b>${esc(d.brand)} ${esc(d.model)}</b><span>${esc(d.name)} · ${esc(d.role)}${d.ports.length ? ` · ${used}/${d.ports.length} port terpakai` : ""}</span></div>
            ${d.ports.length ? `<div class="rv-ports">${ports}</div>` : ""}
          </div></div>`;
      }).join("");
    }

    const x = net.racks[rack];
    const probs = net.problems.filter((p) => p.rack === rack || (rack === "NET-01" && p.rack === "NET-02"));
    const status = isCrac ? "" : x
      ? `<span class="rv-pill ${x.fabric || !power() ? (x.redundant ? "ok" : "warn") : "err"}">Uplink ke spine: ${x.uplinks} kabel, ${x.spines}/2 spine</span><span class="rv-pill ${x.linked < x.nodes ? "warn" : "ok"}">${x.linked}/${x.nodes} server tersambung ke leaf</span>`
      : rack === "NET-02" ? `<span class="rv-pill ${net.internet ? (net.ispLinks >= 2 ? "ok" : "warn") : "err"}">Internet: ${net.internet ? `tersambung, ${net.ispLinks} ISP` : "putus"}</span>` : (() => {
        const leafs = new Set([...peers].filter(([a, b]) => a.startsWith("NET-01.SPINE") && b.includes(".LEAF:")).map(([, b]) => b.split(".")[0]));
        return `<span class="rv-pill ok">Kabel dari ${leafs.size} rak leaf masuk ke spine</span>`;
      })();

    let detail = "";
    const k = pending || sel;
    if (k) {
      const i = portInfo(k);
      const peer = peers.get(k);
      detail = `<div class="rv-detail"><small>${esc(i.dev.rack)} · ${esc(i.dev.brand)} ${esc(i.dev.model)}</small>
        <h4>${esc(i.dev.name)} · port ${esc(i.port.id)}</h4>
        <p>${esc(i.media.label)}. Kabel yang cocok: ${esc(i.media.cable)}.</p>
        ${peer ? `<p>🔗 Terhubung ke <b>${esc(portName(peer))}</b></p>` : pending ? `<p class="rv-hint">👉 Klik port tujuan yang <b>bercahaya hijau</b>. Boleh di rak lain: pilih raknya di deretan atas.</p>` : `<p>Port kosong.</p>`}
        <div class="rv-actions">
          ${peer ? `<button class="cx-btn ghost small" data-act="peer">Lihat ujung lain</button>` : ""}
          ${editable && peer ? `<button class="cx-btn small danger" data-act="unplug">🔌 Cabut kabel</button>` : ""}
          ${editable && !peer && !pending ? `<button class="cx-btn small" data-act="start">Pasang kabel dari sini</button>` : ""}
          ${pending ? `<button class="cx-btn ghost small" data-act="cancel">Batal</button>` : ""}
        </div></div>`;
    } else {
      detail = `<div class="rv-detail"><h4>Klik sebuah port</h4><p>${editable ? "Klik port berkabel untuk mencabutnya, atau klik port kosong lalu port tujuan untuk memasang kabel." : "Lihat ke mana setiap kabel tersambung. Cabut dan pasang kabel dilakukan di sesi 🧪 Praktikum."}</p></div>`;
    }

    dialog.innerHTML = `
      <div class="rv-top" style="--rack:${css}">
        <h3>🔌 Perangkat & port · <span>${esc(rack)}</span></h3>
        <button class="cx-btn ghost small rv-close" data-act="close">Tutup ✕</button>
      </div>
      <nav class="rv-tabs">${tabs}</nav>
      <div class="rv-status">${status}${probs.map((p) => `<span class="rv-pill ${p.level === "error" ? "err" : "warn"}">⚠ ${esc(p.text)}</span>`).join("")}</div>
      ${msg ? `<p class="rv-msg ${msg.ok ? "ok" : "err"}">${esc(msg.text)}</p>` : ""}
      <div class="rv-grid">
        <div class="rv-rack" style="--rack:${css}">${body}</div>
        <aside class="rv-side">
          ${detail}
          <div class="rv-legend">
            <b>Jenis port</b>
            <span><i class="rv-port m-rj45 plugged"></i>RJ45 1G tembaga</span>
            <span><i class="rv-port m-sfp10 plugged"></i>SFP+ 10G</span>
            <span><i class="rv-port m-sfp25 plugged"></i>SFP28 25G</span>
            <span><i class="rv-port m-qsfp plugged"></i>QSFP28 100G</span>
            <span><i class="rv-port m-sfp25 free"></i>Kosong (tanpa kabel)</span>
            <small>SFP+ dan SFP28 bentuknya sama, jadi bisa saling sambung (link turun ke 10G). QSFP28 dan RJ45 hanya cocok dengan jenisnya sendiri.</small>
            <small>Merek dan model adalah perangkat nyata yang umum dipakai di data center. Jumlah port disederhanakan untuk belajar.</small>
          </div>
        </aside>
      </div>`;
  }

  function act(a) {
    const k = pending || sel;
    if (a === "close") return dialog.close();
    if (a === "cancel") { pending = null; msg = null; return render(); }
    if (a === "start") { pending = sel; sel = null; msg = null; return render(); }
    if (a === "peer") {
      const peer = peerMap(cables()).get(k);
      if (peer) { rack = portInfo(peer).dev.rack; sel = peer; pending = null; }
      return render();
    }
    if (a === "unplug") {
      const r = cloud.unplug(k);
      msg = { ok: r.ok, text: r.msg };
      onChange?.(r);
      return render();
    }
  }

  dialog.addEventListener("click", (e) => {
    const t = e.target.closest("[data-rack],[data-port],[data-act]");
    if (!t || !dialog.contains(t)) return;
    if (t.dataset.rack) { rack = t.dataset.rack; return render(); }
    if (t.dataset.act) return act(t.dataset.act);
    const k = t.dataset.port;
    const plugged = peerMap(cables()).has(k);
    if (pending && editable) {
      if (k === pending) { pending = null; return render(); }
      const r = cloud.plug(pending, k);
      msg = { ok: r.ok, text: r.msg };
      if (r.ok) { sel = k; pending = null; }
      onChange?.(r);
      return render();
    }
    msg = null;
    if (editable && !plugged) { pending = k; sel = null; }
    else { sel = k; pending = null; }
    render();
  });

  return { open, get isOpen() { return dialog.open; } };
}
