// Aplikasi "Konsol Cloud Simulasi" yang tampil di layar laptop ruang data center.
// Meniru alur kerja konsol cloud (istilah mengikuti AWS) untuk praktikum,
// tanpa meniru tampilan atau merek konsol asli.
import { REGION, AZS, RACKS, TYPES, POLICIES, SAMPLE_FILES, MY_IP } from "./cloudsim.js";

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
const opt = (value, label, sel) => h("option", { value, selected: sel }, label);
const pill = (text, kind) => h("span", { class: `cx-pill ${kind}` }, text);
const stateKind = { running: "ok", pending: "warn", stopping: "warn", stopped: "off", terminated: "off" };
const stateLabel = { running: "running", pending: "pending", stopping: "stopping", stopped: "stopped", terminated: "terminated" };

export function createConsole(dialog, cloud, { getSteps, onClose, onOpenRack } = {}) {
  const S = () => cloud.state;
  let page = "home", sub = "instances";
  let connectFor = null; // id instans yang sedang dipilih untuk SSH
  let term = null; // {iid, session, lines[]}
  let browserResult = null, browserUrl = "";
  const mfaCode = String(100000 + Math.floor(Math.random() * 899999));
  const memo = {};

  const NAV = [
    ["home", "🏠", "Beranda"],
    ["dc", "🏭", "Data Center"],
    ["iam", "🔐", "IAM"],
    ["vpc", "🌐", "VPC"],
    ["ec2", "🖥️", "EC2"],
    ["s3", "🪣", "S3"],
    ["asg", "📈", "Auto Scaling"],
    ["billing", "💵", "Tagihan"],
    ["browser", "🧭", "Browser"],
    ["terminal", "⌨️", "Terminal SSH"],
    ["log", "📜", "Log"],
  ];

  dialog.innerHTML = "";
  const notice = h("div", { class: "cx-notice", "aria-live": "polite" });
  const pageEl = h("div", { class: "cx-page" });
  const stepsEl = h("aside", { class: "cx-steps" });
  const nav = h("nav", { class: "cx-nav" });
  const navBtns = {};
  for (const [k, icon, label] of NAV) {
    navBtns[k] = h("button", { onclick: () => go(k) }, h("span", {}, icon), h("span", {}, label));
    nav.append(navBtns[k]);
  }
  dialog.append(
    h("div", { class: "cx" },
      h("header", { class: "cx-top" },
        h("b", {}, "☁️ Konsol Cloud Simulasi"),
        h("span", { class: "cx-region" }, `Region ${REGION} (Jakarta)`),
        h("button", { class: "cx-close", onclick: () => onClose?.() }, "Tutup laptop ✕")),
      h("div", { class: "cx-body" }, nav, h("main", { class: "cx-main" }, notice, pageEl), stepsEl),
      h("footer", { class: "cx-foot" }, "Simulasi untuk belajar di virtual lab. Bukan konsol AWS asli; nama layanan mengikuti istilah AWS.")));

  let noticeTimer = 0;
  function say(msg, ok) {
    notice.textContent = msg;
    notice.className = `cx-notice show ${ok ? "ok" : "err"}`;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.className = "cx-notice"), ok ? 6000 : 10000);
  }
  const run = (res) => { if (res && res.msg) say(res.msg, res.ok); return res; };

  function go(k, subpage) {
    page = k;
    if (subpage) sub = subpage;
    render();
    pageEl.scrollTop = 0;
  }

  // Simpan isi form agar tidak hilang saat halaman digambar ulang
  function keep() {
    pageEl.querySelectorAll("[data-k]").forEach((el) => (memo[el.dataset.k] = el.type === "checkbox" ? el.checked : el.value));
  }
  function restore() {
    pageEl.querySelectorAll("[data-k]").forEach((el) => {
      const v = memo[el.dataset.k];
      if (v === undefined) return;
      if (el.type === "checkbox") el.checked = v;
      else if (el.type !== "hidden") el.value = v;
      else { const w = el.closest(".cx-pick"); if (w && w.querySelector(`li[data-v="${CSS.escape(v)}"]`)) { el.value = v; w._sync(); } }
    });
  }
  const val = (k) => pageEl.querySelector(`[data-k="${k}"]`)?.value ?? "";
  const field = (label, input, hint) => h("label", { class: "cx-field" }, h("span", {}, label), input, hint ? h("small", {}, hint) : null);
  const input = (k, attrs = {}) => h("input", { "data-k": k, ...attrs });
  // Enter di kotak isian = klik tombol pertama di baris yang sama (seperti formulir biasa).
  dialog.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || !t.dataset.k || t.closest("form") || ["checkbox", "radio"].includes(t.type)) return;
    const b = t.closest(".cx-row")?.querySelector("button.cx-btn");
    if (b) { e.preventDefault(); b.click(); }
  });
  // Pilihan buatan sendiri (bukan <select> bawaan browser): daftar pilihan tampil di
  // dalam halaman, sehingga tetap terlihat di semua perangkat dan penampil.
  const select = (k, options) => {
    const opts = options.flat().filter(Boolean).map((o) => ({ value: o.value, label: o.textContent, sel: o.selected }));
    const first = opts.find((o) => o.sel) || opts[0];
    const hidden = h("input", { type: "hidden", "data-k": k, value: first ? first.value : "" });
    const label = h("span", { class: "cx-pick-label" });
    const list = h("ul", { class: "cx-pick-list", role: "listbox", hidden: true });
    const wrap = h("div", { class: "cx-pick" });
    const sync = () => {
      const cur = opts.find((o) => o.value === hidden.value) || first;
      label.textContent = cur ? cur.label : "(belum ada pilihan)";
      list.querySelectorAll("li").forEach((li) => li.classList.toggle("on", li.dataset.v === hidden.value));
    };
    const toggle = h("button", { type: "button", class: "cx-pick-btn", "aria-haspopup": "listbox", disabled: !opts.length, onclick: () => {
      const open = list.hidden;
      dialog.querySelectorAll(".cx-pick-list").forEach((l) => (l.hidden = true));
      list.hidden = !open;
    } }, label, h("span", { class: "cx-pick-caret" }, "▾"));
    for (const o of opts)
      list.append(h("li", { role: "option", "data-v": o.value, onclick: () => { hidden.value = o.value; memo[k] = o.value; list.hidden = true; sync(); } }, o.label));
    wrap._sync = sync;
    wrap.append(hidden, toggle, list);
    sync();
    return wrap;
  };
  dialog.addEventListener("click", (e) => { if (!e.target.closest(".cx-pick")) dialog.querySelectorAll(".cx-pick-list").forEach((l) => (l.hidden = true)); });
  const btn = (text, onclick, cls = "cx-btn") => h("button", { class: cls, onclick }, text);
  const card = (title, ...kids) => h("section", { class: "cx-card" }, title ? h("h3", {}, title) : null, ...kids);
  const table = (heads, rows) => h("div", { class: "cx-tablewrap" }, h("table", { class: "cx-table" }, h("thead", {}, h("tr", {}, heads.map((x) => h("th", {}, x)))), h("tbody", {}, rows.length ? rows : h("tr", {}, h("td", { colspan: heads.length, class: "cx-empty" }, "Belum ada.")))));
  const vpcName = (id) => S().vpcs.find((v) => v.id === id)?.name || id;
  const subnetLabel = (sn) => `${sn.name} · ${sn.cidr} · ${sn.az.slice(-1).toUpperCase()} · ${cloud.isPublicSubnet(sn.id) ? "publik" : "privat"} (${vpcName(sn.vpc)})`;
  const live = () => S().instances.filter((i) => i.state !== "terminated");

  // ---------- Halaman ----------
  const pages = {
    home() {
      const s = S();
      const onCount = RACKS.filter((r) => s.dc[r.id]).length;
      const stat = (n, label, k) => h("button", { class: "cx-stat", onclick: () => go(k) }, h("b", {}, n), h("span", {}, label));
      return [
        h("h2", {}, "Selamat datang di konsol cloud"),
        h("p", { class: "cx-muted" }, "Kamu sedang bekerja dari laptop di dalam data center Availability Zone ap-southeast-3a. Setiap sumber daya yang kamu buat akan berjalan di rak-rak yang terlihat di ruangan."),
        h("div", { class: "cx-stats" },
          stat(`${onCount}/${RACKS.length}`, "rak menyala", "dc"),
          stat(s.iam.users.length, "user IAM", "iam"),
          stat(s.vpcs.length, "VPC", "vpc"),
          stat(live().filter((i) => i.state === "running").length, "instans running", "ec2"),
          stat(s.volumes.length, "volume EBS", "ec2"),
          stat(s.buckets.length, "bucket S3", "s3")),
        card("Aktivitas terbaru", logList(6)),
      ];
    },

    dc() {
      const s = S();
      const groups = [["support", "Pendingin"], ["network", "Jaringan"], ["controller", "Controller / control plane"], ["compute", "Compute (host EC2)"], ["storage", "Storage (EBS & S3)"]];
      const anyCrac = s.dc["CRAC-1"] || s.dc["CRAC-2"];
      const hot = RACKS.some((r) => (r.type === "compute" || r.type === "storage") && s.dc[r.id]);
      const net = cloud.net();
      const linkText = (r) => {
        const x = net.racks[r.id];
        if (r.id === "NET-02") return s.dc[r.id] ? (net.internet ? ` · 🌐 internet ${net.ispLinks} ISP` : " · ⚠ internet putus") : "";
        if (!x || !s.dc[r.id]) return "";
        return !x.fabric ? " · ⚠ terputus dari spine" : x.redundant ? " · 🔗 2 uplink" : " · ⚠ 1 uplink";
      };
      return [
        h("h2", {}, "Data Center · sisi penyedia"),
        h("p", { class: "cx-muted" }, "Menu ini biasanya hanya untuk teknisi penyedia cloud (di AWS, pelanggan tidak bisa menyentuh rak). Di praktikum ini kamu berperan sebagai teknisi data center."),
        net.problems.length ? card("⚠ Masalah kabel & jaringan fisik", h("ul", { class: "cx-problems" }, net.problems.map((p) => h("li", { class: p.level }, p.text, onOpenRack ? h("button", { class: "cx-where", onclick: () => onOpenRack(p.rack) }, "→ buka rak") : null))),
          btn("Kembalikan semua kabel ke susunan standar", () => run(cloud.resetCables()), "cx-btn ghost small")) : null,
        h("div", { class: "cx-temp" }, anyCrac ? `❄ Udara masuk rak 18 °C · udara balik ${hot ? "32" : "24"} °C` : "⚠ Pendingin mati: jangan nyalakan server sebelum CRAC aktif."),
        ...groups.map(([type, title]) => card(title,
          h("div", { class: "cx-racks" }, RACKS.filter((r) => r.type === type).map((r) =>
            h("div", { class: `cx-rack ${s.dc[r.id] ? "on" : ""}` },
              h("div", {}, h("b", {}, r.id), h("small", {}, r.role + (type === "compute" && s.dc[r.id] ? ` · ${cloud.hostLoad(r.id)} instans` : "") + linkText(r))),
              h("div", { class: "cx-rack-btns" },
                type !== "support" && onOpenRack ? btn("🔌 Port", () => onOpenRack(r.id), "cx-btn ghost small") : null,
                btn(s.dc[r.id] ? "⏻ Matikan" : "⏻ Nyalakan", () => run(cloud.power(r.id, !s.dc[r.id])), s.dc[r.id] ? "cx-btn ghost" : "cx-btn")))
          )),
          type === "compute" || type === "storage" ? btn(`Nyalakan semua rak ${type}`, () => run(cloud.powerAll(type)), "cx-btn ghost small") : null)),
      ];
    },

    iam() {
      const s = S();
      return [
        h("h2", {}, "IAM · Identity and Access Management"),
        card("1. Lindungi akun root dengan MFA",
          s.iam.rootMfa
            ? h("p", {}, pill("MFA aktif", "ok"), " Akun root terlindungi. Pakai user IAM untuk pekerjaan sehari-hari.")
            : h("div", {},
                h("p", { class: "cx-muted" }, "Di dunia nyata kamu memindai kode QR dengan aplikasi authenticator di ponsel. Di simulasi ini tidak perlu ponsel: ketik 6 angka di bawah ini, lalu tekan Aktifkan MFA."),
                h("div", { class: "cx-mfa" }, "📱 ", h("b", {}, mfaCode),
                  h("button", { class: "cx-btn ghost small", type: "button", onclick: () => { const el = pageEl.querySelector('[data-k="mfa"]'); if (el) { el.value = mfaCode; memo.mfa = mfaCode; } } }, "Salin ke kotak kode")),
                h("div", { class: "cx-row" }, field("Kode MFA", input("mfa", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: 7, placeholder: "6 digit" })),
                  btn("Aktifkan MFA", () => run(cloud.enableMfa(val("mfa"), mfaCode)))))),
        card("2. Grup",
          h("div", { class: "cx-row" },
            field("Nama grup", input("g-name", { placeholder: "developer" })),
            field("Policy", select("g-pol", POLICIES.map((p) => opt(p, p)))),
            btn("Buat grup", () => run(cloud.createGroup(val("g-name"), val("g-pol"))))),
          table(["Grup", "Policy"], s.iam.groups.map((g) => h("tr", {}, h("td", {}, g.name), h("td", {}, g.policies.join(", ") || "-"))))),
        card("3. User",
          h("div", { class: "cx-row" },
            field("Nama user", input("u-name", { placeholder: "mahasiswa01" })),
            field("Masukkan ke grup", select("u-group", [opt("", "(tanpa grup)"), ...s.iam.groups.map((g) => opt(g.name, g.name))])),
            btn("Buat user", () => run(cloud.createUser(val("u-name"), val("u-group"))))),
          table(["User", "Grup", "Izin efektif"], s.iam.users.map((u) => h("tr", {}, h("td", {}, u.name), h("td", {}, u.groups.join(", ") || "-"),
            h("td", {}, u.groups.flatMap((g) => s.iam.groups.find((x) => x.name === g)?.policies || []).join(", ") || "tidak ada (ditolak semua)"))))),
      ];
    },

    vpc() {
      const s = S();
      return [
        h("h2", {}, "VPC · jaringan pribadimu"),
        card("Buat VPC",
          h("div", { class: "cx-row" },
            field("Nama", input("v-name", { placeholder: "vpc-lab" })),
            field("Blok CIDR IPv4", input("v-cidr", { placeholder: "10.0.0.0/16" })),
            btn("Buat VPC", () => run(cloud.createVpc(val("v-name"), val("v-cidr")))))),
        ...s.vpcs.map((v) => card(`${v.name} · ${v.id}`,
          h("p", { class: "cx-muted" }, `CIDR ${v.cidr} · Internet Gateway: `, v.igw ? pill(v.igw, "ok") : pill("belum ada", "off")),
          !v.igw ? btn("Buat & pasang Internet Gateway", () => run(cloud.createIgw(v.id)), "cx-btn small") : null,
          h("h4", {}, "Subnet"),
          table(["Nama", "CIDR", "AZ", "Jenis"], s.subnets.filter((x) => x.vpc === v.id).map((sn) => h("tr", {}, h("td", {}, sn.name), h("td", {}, sn.cidr), h("td", {}, sn.az),
            h("td", {}, cloud.isPublicSubnet(sn.id) ? pill("publik", "ok") : pill("privat", "off"))))),
          h("div", { class: "cx-row" },
            field("Nama subnet", input(`sn-name-${v.id}`, { placeholder: "publik-a" })),
            field("CIDR", input(`sn-cidr-${v.id}`, { placeholder: "10.0.1.0/24" })),
            field("Availability Zone", select(`sn-az-${v.id}`, AZS.map((a) => opt(a.id, a.label)))),
            btn("Buat subnet", () => run(cloud.createSubnet(v.id, val(`sn-name-${v.id}`), val(`sn-cidr-${v.id}`), val(`sn-az-${v.id}`))), "cx-btn")),
          h("h4", {}, "Route table"),
          table(["Tujuan", "Target"], v.routes.map((r) => h("tr", {}, h("td", {}, r.dest), h("td", {}, r.target)))),
          h("div", { class: "cx-row" },
            field("Tujuan", input(`rt-dest-${v.id}`, { placeholder: "0.0.0.0/0" })),
            field("Target", select(`rt-target-${v.id}`, [opt("", "(pilih)"), ...(v.igw ? [opt(v.igw, `Internet Gateway ${v.igw}`)] : [])])),
            btn("Tambah rute", () => run(cloud.addRoute(v.id, val(`rt-dest-${v.id}`), val(`rt-target-${v.id}`))))))),
      ];
    },

    ec2() {
      const tabs = [["instances", "Instans"], ["launch", "Luncurkan instans"], ["keys", "Key pair"], ["sg", "Security group"], ["eip", "Elastic IP"], ["vol", "Volume EBS"], ["ami", "AMI"]];
      return [
        h("h2", {}, "EC2 · server virtual"),
        h("div", { class: "cx-tabs" }, tabs.map(([k, l]) => h("button", { class: sub === k ? "on" : "", onclick: () => go("ec2", k) }, l))),
        ...ec2pages[sub](),
      ];
    },

    s3() {
      const s = S();
      return [
        h("h2", {}, "S3 · penyimpanan objek"),
        card("Buat bucket",
          h("div", { class: "cx-row" },
            field("Nama bucket (unik di seluruh dunia)", input("b-name", { placeholder: "web-lab-nim123" })),
            btn("Buat bucket", () => run(cloud.createBucket(val("b-name")))))),
        ...s.buckets.map((b) => {
          const url = `${b.name}.s3-website.${REGION}.amazonaws.com`;
          return card(`🪣 ${b.name}`,
            table(["Objek", "Ukuran"], b.objects.map((o) => h("tr", {}, h("td", {}, o.key), h("td", {}, `${o.size} KB`)))),
            h("div", { class: "cx-row" },
              field("Unggah file", select(`up-${b.name}`, SAMPLE_FILES.map((f) => opt(f.key, `${f.key} (${f.size} KB)`)))),
              btn("Unggah", () => run(cloud.upload(b.name, val(`up-${b.name}`))))),
            h("div", { class: "cx-row" },
              h("label", { class: "cx-check" }, h("input", { type: "checkbox", checked: b.website, onchange: (e) => run(cloud.setWebsite(b.name, e.target.checked)) }), " Static website hosting (index: index.html)"),
              h("label", { class: "cx-check" }, h("input", { type: "checkbox", checked: b.public, onchange: (e) => run(cloud.setPublic(b.name, e.target.checked)) }), " Izinkan akses publik (matikan Block Public Access)")),
            b.website ? h("p", { class: "cx-muted" }, "Endpoint website: ", h("code", {}, `http://${url}`), " ", btn("Buka di Browser", () => { browserUrl = url; browserResult = cloud.browse(url); go("browser"); }, "cx-btn small ghost")) : null);
        }),
      ];
    },

    asg() {
      const s = S();
      const mine = s.amis;
      const a = s.asg;
      const inGroup = a ? s.instances.filter((i) => i.asg === a.name && i.state !== "terminated") : [];
      return [
        h("h2", {}, "Auto Scaling & CloudWatch"),
        !a
          ? card("Buat Auto Scaling group",
              mine.length ? null : h("p", { class: "cx-warn" }, "Buat AMI dari instans web-01 dulu (EC2 › AMI)."),
              h("div", { class: "cx-grid" },
                field("Nama", input("a-name", { placeholder: "asg-web" })),
                field("AMI (buatanmu)", select("a-ami", mine.map((m) => opt(m.id, `${m.name} (${m.id})`)))),
                field("Tipe", select("a-type", Object.keys(TYPES).map((t) => opt(t, t)))),
                field("Subnet", select("a-sub", s.subnets.map((sn) => opt(sn.id, subnetLabel(sn))))),
                field("Security group", select("a-sg", s.sgs.map((g) => opt(g.id, `${g.name} (${vpcName(g.vpc)})`)))),
                field("Minimum", input("a-min", { type: "number", min: 0, value: 1 })),
                field("Diinginkan", input("a-des", { type: "number", min: 0, value: 2 })),
                field("Maksimum", input("a-max", { type: "number", min: 1, value: 4 }))),
              btn("Buat Auto Scaling group", () => run(cloud.createAsg({ name: val("a-name"), ami: val("a-ami"), type: val("a-type"), subnet: val("a-sub"), sg: val("a-sg"), min: val("a-min"), desired: val("a-des"), max: val("a-max") }))))
          : card(`📈 ${a.name}`,
              h("p", {}, `Kapasitas: min ${a.min} · diinginkan `, h("b", {}, a.desired), ` · maks ${a.max}`),
              h("div", { class: "cx-gauge" }, h("i", { style: `width:${a.cpu}%;background:${a.cpu > 70 ? "#ef4444" : "#22c55e"}` }), h("span", {}, `CPU rata-rata ${a.cpu}%`)),
              table(["Instans", "Status", "Host"], inGroup.map((i) => h("tr", {}, h("td", {}, i.name), h("td", {}, pill(stateLabel[i.state], stateKind[i.state])), h("td", {}, i.host)))),
              h("div", { class: "cx-row" },
                btn("🔥 Simulasikan lonjakan pengunjung", () => run(cloud.simulateLoad(true))),
                btn("😌 Kembalikan normal", () => run(cloud.simulateLoad(false)), "cx-btn ghost"),
                btn("Hapus group", () => run(cloud.deleteAsg()), "cx-btn danger small"))),
        a ? card("Alarm CloudWatch",
          s.alarm ? h("p", {}, `CPUUtilization > ${s.alarm.threshold}% → tambah ${s.alarm.add} instans · status `, pill(s.alarm.state, s.alarm.state === "ALARM" ? "err" : "ok")) : null,
          h("div", { class: "cx-row" },
            field("Ambang CPU (%)", input("al-th", { type: "number", value: 70 })),
            field("Tambah instans", input("al-add", { type: "number", value: 1 })),
            btn(s.alarm ? "Perbarui alarm" : "Buat alarm", () => run(cloud.createAlarm(val("al-th"), val("al-add")))))) : null,
      ];
    },

    billing() {
      const rows = cloud.cost();
      const total = rows.reduce((a, r) => a + r[1], 0);
      return [
        h("h2", {}, "Tagihan · perkiraan biaya"),
        h("p", { class: "cx-muted" }, "Tarif simulasi mendekati harga On-Demand (USD). Instans yang stopped tidak dikenai biaya compute, tetapi volume EBS dan Elastic IP tetap ditagih."),
        table(["Sumber daya", "Per jam", "Per bulan (730 jam)"], rows.map(([n, p]) => h("tr", {}, h("td", {}, n), h("td", {}, `$${p.toFixed(4)}`), h("td", {}, `$${(p * 730).toFixed(2)}`)))),
        h("p", {}, h("b", {}, `Total ±$${(total * 730).toFixed(2)} per bulan`)),
      ];
    },

    browser() {
      const r = browserResult;
      let view;
      if (!r) view = h("div", { class: "cx-web blank" }, "Ketik IP publik instans atau endpoint website S3, lalu tekan Buka.");
      else if (r.page === "web") view = h("div", { class: "cx-web" }, r.instance.sys.page ? h("div", { class: "cx-site", html: r.instance.sys.page.replace(/<script/gi, "&lt;script") }) : h("div", { class: "cx-site" }, h("h1", {}, "It works!"), h("p", {}, `Halaman uji Apache dari ${r.instance.name}.`)));
      else if (r.page === "s3") view = h("div", { class: "cx-web" }, h("div", { class: "cx-site" }, h("h1", {}, "🎓 Situs statis dari S3"), h("p", {}, `Disajikan langsung dari bucket ${r.bucket}, tanpa server EC2.`)));
      else view = h("div", { class: "cx-web err" }, h("h3", {}, `⚠ ${r.title}`), h("p", {}, r.msg));
      return [
        h("h2", {}, "Browser · uji akses dari internet"),
        h("form", { class: "cx-urlbar", onsubmit: (e) => { e.preventDefault(); browserUrl = val("url"); memo.url = browserUrl; browserResult = cloud.browse(browserUrl); render(); } },
          h("span", {}, "http://"), input("url", { placeholder: "IP publik, mis. 203.0.113.20", value: browserUrl }), h("button", { class: "cx-btn" }, "Buka")),
        view,
      ];
    },

    terminal() {
      if (!term) return [h("h2", {}, "Terminal SSH"), h("p", { class: "cx-muted" }, "Belum terhubung. Buka EC2 › Instans, lalu klik Hubungkan pada instans yang running.")];
      const i = cloud.inst(term.iid);
      const prompt = () => `[${term.session.root ? "root" : i?.user || "user"}@ip-${(i?.privateIp || "").replace(/\./g, "-")} ${term.session.root ? "~" : "~"}]${term.session.root ? "#" : "$"} `;
      const out = h("pre", { class: "cx-term-out" }, term.lines.join("\n"));
      const inp = h("input", { class: "cx-term-in", autocomplete: "off", spellcheck: "false", "aria-label": "Perintah" });
      const form = h("form", { class: "cx-term-line", onsubmit: (e) => {
        e.preventDefault();
        const line = inp.value;
        inp.value = "";
        term.lines.push(prompt() + line);
        term.history.push(line);
        term.hi = term.history.length;
        const r = cloud.exec(term.iid, term.session, line);
        if (r.clear) term.lines = [];
        else if (r.out) term.lines.push(r.out);
        if (r.closed) { term.lines.push("— Koneksi SSH ditutup —"); term.closed = true; }
        render();
      } }, h("span", {}, prompt()), inp);
      inp.addEventListener("keydown", (e) => {
        if (e.key === "ArrowUp" && term.hi > 0) { term.hi--; inp.value = term.history[term.hi]; e.preventDefault(); }
        if (e.key === "ArrowDown" && term.hi < term.history.length) { term.hi++; inp.value = term.history[term.hi] || ""; e.preventDefault(); }
      });
      setTimeout(() => { out.scrollTop = out.scrollHeight; if (!term.closed) inp.focus({ preventScroll: true }); });
      return [
        h("h2", {}, `Terminal SSH · ${i?.name || ""}`),
        h("div", { class: "cx-term", onclick: () => inp.focus() }, out, term.closed ? null : form),
        h("p", { class: "cx-muted" }, "Ketik help untuk daftar perintah. Panah atas/bawah untuk riwayat."),
      ];
    },

    log() { return [h("h2", {}, "Log aktivitas"), logList(80)]; },
  };

  const ec2pages = {
    instances() {
      const s = S();
      const list = s.instances.filter((i) => i.state !== "terminated");
      return [
        card(null,
          table(["Nama", "Status", "Tipe", "AZ / host", "IP privat", "IP publik", "Aksi"], list.map((i) => h("tr", {},
            h("td", {}, h("b", {}, i.name), h("br"), h("small", {}, i.id)),
            h("td", {}, pill(stateLabel[i.state], stateKind[i.state])),
            h("td", {}, i.type),
            h("td", {}, i.az.slice(-2), " · ", i.host === "AZ-B" ? "data center lain" : i.host),
            h("td", {}, i.privateIp),
            h("td", {}, i.eip ? h("span", {}, i.eip, " ", pill("Elastic", "ok")) : i.publicIp || "-"),
            h("td", { class: "cx-actions" },
              i.state === "running" ? btn("Hubungkan", () => { connectFor = i.id; render(); }, "cx-btn small") : null,
              i.state === "running" ? btn("Stop", () => run(cloud.stop(i.id)), "cx-btn small ghost") : null,
              i.state === "stopped" ? btn("Start", () => run(cloud.start(i.id)), "cx-btn small ghost") : null,
              !i.asg ? btn("Terminate", () => run(cloud.terminate(i.id)), "cx-btn small danger") : null))))),
        connectFor && cloud.inst(connectFor)?.state === "running" ? card(`Hubungkan ke ${cloud.inst(connectFor).name} lewat SSH`,
          h("pre", { class: "cx-code" }, `ssh -i "${val("ssh-key") || "kunci.pem"}.pem" ${cloud.inst(connectFor).user}@${cloud.inst(connectFor).eip || cloud.inst(connectFor).publicIp || "(tidak ada IP publik)"}`),
          h("div", { class: "cx-row" },
            field("File kunci privat (.pem)", select("ssh-key", s.keys.map((k) => opt(k.name, `${k.name}.pem`)))),
            btn("Hubungkan SSH", () => {
              const r = cloud.ssh(connectFor, val("ssh-key"));
              if (!r.ok) return say(r.msg, false);
              const i = r.i;
              term = { iid: i.id, session: { root: false }, history: [], hi: 0, closed: false, lines: [`Terhubung ke ${i.name} (${i.eip || i.publicIp}).`, "", "   ,     #_", "   ~\\_  ####_      Amazon Linux 2023 (simulasi)", "  ~~  \\_#####\\", "  ~~     \\###|", ""] };
              connectFor = null;
              go("terminal");
            }),
            btn("Batal", () => { connectFor = null; render(); }, "cx-btn ghost"))) : null,
      ];
    },
    launch() {
      const s = S();
      return [card("Luncurkan instans",
        h("div", { class: "cx-grid" },
          field("Nama", input("l-name", { placeholder: "web-01" })),
          field("AMI (sistem operasi)", select("l-ami", cloud.allAmis().map((a) => opt(a.id, `${a.name}${a.from ? ` · dari ${a.from}` : ""}`)))),
          field("Tipe instans", select("l-type", Object.entries(TYPES).map(([k, t]) => opt(k, `${k} · ${t.vcpu} vCPU, ${t.ram} GiB · $${t.price}/jam`)))),
          field("Key pair", select("l-key", [opt("", "(pilih)"), ...s.keys.map((k) => opt(k.name, k.name))])),
          field("Subnet", select("l-sub", [opt("", "(pilih)"), ...s.subnets.map((sn) => opt(sn.id, subnetLabel(sn)))])),
          field("Security group", select("l-sg", [opt("", "(pilih)"), ...s.sgs.map((g) => opt(g.id, `${g.name} (${vpcName(g.vpc)})`))])),
          h("label", { class: "cx-check" }, h("input", { type: "checkbox", "data-k": "l-pub", checked: true }), " Tetapkan IP publik otomatis")),
        btn("🚀 Luncurkan instans", () => {
          const r = run(cloud.launch({ name: val("l-name"), ami: val("l-ami"), type: val("l-type"), key: val("l-key"), subnet: val("l-sub"), sg: val("l-sg"), publicIp: pageEl.querySelector('[data-k="l-pub"]').checked }));
          if (r.ok) go("ec2", "instances");
        }))];
    },
    keys() {
      return [card("Key pair",
        h("p", { class: "cx-muted" }, "Kunci publik disimpan di instans, kunci privat (.pem) kamu unduh dan simpan sendiri. Dipakai untuk login SSH tanpa password."),
        h("div", { class: "cx-row" }, field("Nama", input("k-name", { placeholder: "kunci-lab" })), btn("Buat key pair", () => run(cloud.createKey(val("k-name"))))),
        table(["Nama", "Sidik jari"], S().keys.map((k) => h("tr", {}, h("td", {}, `🔑 ${k.name}`), h("td", {}, h("code", {}, k.fp))))))];
    },
    sg() {
      const s = S();
      return [
        card("Buat security group",
          h("div", { class: "cx-row" },
            field("Nama", input("sg-name", { placeholder: "web-sg" })),
            field("VPC", select("sg-vpc", s.vpcs.map((v) => opt(v.id, `${v.name} (${v.cidr})`)))),
            btn("Buat", () => run(cloud.createSg(val("sg-name"), val("sg-vpc")))))),
        ...s.sgs.map((g) => card(`🛡️ ${g.name} · ${vpcName(g.vpc)}`,
          table(["Protokol", "Port", "Sumber", ""], g.rules.map((r, k) => h("tr", {}, h("td", {}, "TCP"), h("td", {}, `${r.port}${{ 22: " (SSH)", 80: " (HTTP)", 443: " (HTTPS)" }[r.port] || ""}`), h("td", {}, r.src === MY_IP ? `${r.src} (IP saya)` : r.src), h("td", {}, btn("Hapus", () => run(cloud.removeRule(g.id, k)), "cx-btn small ghost"))))),
          h("div", { class: "cx-row" },
            field("Port", select(`r-port-${g.id}`, [opt("22", "22 · SSH"), opt("80", "80 · HTTP"), opt("443", "443 · HTTPS"), opt("3306", "3306 · MySQL")])),
            field("Sumber", select(`r-src-${g.id}`, [opt(MY_IP, `IP saya (${MY_IP})`), opt("0.0.0.0/0", "Semua alamat (0.0.0.0/0)")])),
            btn("Tambah aturan masuk", () => run(cloud.addRule(g.id, val(`r-port-${g.id}`), val(`r-src-${g.id}`))))))),
      ];
    },
    eip() {
      const s = S();
      return [card("Elastic IP",
        h("p", { class: "cx-muted" }, "IP publik statis milik akunmu. Tetap sama walau instans di-stop lalu di-start."),
        btn("Alokasikan Elastic IP", () => run(cloud.allocateEip())),
        table(["Alamat", "Terkait ke", "Aksi"], s.eips.map((e) => h("tr", {}, h("td", {}, e.ip), h("td", {}, e.instance ? cloud.inst(e.instance)?.name : "-"),
          h("td", { class: "cx-actions" }, select(`eip-${e.ip}`, live().map((i) => opt(i.id, i.name))), btn("Kaitkan", () => run(cloud.associateEip(e.ip, val(`eip-${e.ip}`))), "cx-btn small"))))))];
    },
    vol() {
      const s = S();
      return [card("Volume EBS",
        h("div", { class: "cx-row" },
          field("Nama", input("vo-name", { placeholder: "data-lab" })),
          field("Ukuran (GiB)", input("vo-size", { type: "number", value: 10 })),
          field("Availability Zone", select("vo-az", AZS.map((a) => opt(a.id, a.label)))),
          btn("Buat volume", () => run(cloud.createVolume(val("vo-name"), val("vo-size"), val("vo-az"))))),
        table(["Volume", "Ukuran", "AZ", "Status", "Aksi"], s.volumes.map((v) => h("tr", {}, h("td", {}, v.name, h("br"), h("small", {}, v.id)), h("td", {}, `${v.size} GiB`), h("td", {}, v.az),
          h("td", {}, v.attached ? pill(`terpasang ke ${cloud.inst(v.attached)?.name} (${v.device})`, "ok") : pill("tersedia", "off")),
          h("td", { class: "cx-actions" }, v.attached ? null : [select(`att-${v.id}`, live().map((i) => opt(i.id, `${i.name} (${i.az.slice(-2)})`))), btn("Pasang", () => run(cloud.attachVolume(v.id, val(`att-${v.id}`))), "cx-btn small")])))))];
    },
    ami() {
      const s = S();
      return [card("AMI · templat server",
        h("p", { class: "cx-muted" }, "AMI menyalin isi disk sebuah instans (OS, aplikasi, halaman web) agar bisa dipakai meluncurkan instans baru yang sama persis."),
        h("div", { class: "cx-row" },
          field("Dari instans", select("ami-src", live().map((i) => opt(i.id, i.name)))),
          field("Nama AMI", input("ami-name", { placeholder: "ami-web" })),
          btn("Buat AMI", () => run(cloud.createAmi(val("ami-src"), val("ami-name"))))),
        table(["Nama", "ID", "Sumber"], s.amis.map((a) => h("tr", {}, h("td", {}, a.name), h("td", {}, a.id), h("td", {}, a.from)))))];
    },
  };

  function logList(n) {
    const items = S().log.slice(0, n);
    return h("ol", { class: "cx-log" }, items.length ? items.map((l) => h("li", { class: l.level }, h("time", {}, l.t), " ", l.text)) : h("li", {}, "Belum ada aktivitas."));
  }

  function renderSteps() {
    const d = getSteps?.();
    stepsEl.innerHTML = "";
    if (!d) { stepsEl.hidden = true; return; }
    stepsEl.hidden = false;
    stepsEl.append(
      h("details", { open: window.innerWidth > 900 },
        h("summary", {}, h("small", {}, d.label), h("b", {}, d.title)),
        h("ol", {}, d.steps.map((st) => h("li", { class: st.done ? "done" : "" }, h("span", { class: "tick" }, st.done ? "✓" : ""), h("div", {}, h("span", { html: st.text }), st.where && !st.done ? h("button", { class: "cx-where", onclick: () => go(...st.where) }, "→ buka menu") : null)))),
        d.complete ? h("p", { class: "cx-done" }, "🎉 Praktikum selesai! Tutup laptop untuk lanjut.") : null));
  }

  function render() {
    keep();
    for (const [k, b] of Object.entries(navBtns)) b.classList.toggle("on", k === page);
    pageEl.innerHTML = "";
    pageEl.append(...pages[page]().filter(Boolean));
    restore();
    renderSteps();
  }

  cloud.subscribe((_, ev) => {
    if (!dialog.open) return;
    // Jangan ganggu saat sedang mengetik di terminal
    if (page === "terminal" && ev.type === "shell") { renderSteps(); return; }
    if (ev.type === "ok" || ev.type === "error") {
      if (ev.msg) say(ev.msg, ev.type === "ok");
    }
    const focused = document.activeElement;
    const typing = focused && pageEl.contains(focused) && ((focused.tagName === "INPUT" && !["checkbox", "radio"].includes(focused.type)) || focused.tagName === "SELECT") && page !== "terminal";
    if (typing) { renderSteps(); setTimeout(() => { if (document.activeElement !== focused) render(); }, 0); return; }
    render();
  });

  return {
    open(p) {
      if (p) page = p;
      if (!dialog.open) dialog.showModal();
      render();
    },
    close() { dialog.close(); },
    refresh() { if (dialog.open) render(); },
  };
}
