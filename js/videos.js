// Video YouTube dosen: kartu video di panel materi dan dialog pemutar.
// Sengaja memakai pemutar YouTube biasa tanpa autoplay: penonton menekan
// tombol putar sendiri, supaya tontonan berasal dari tindakan penonton.
import { CONFIG } from "./config.js";

const PANEL_MAX = 3; // kartu di panel samping; sisanya di dialog, supaya kuis tetap mudah dicapai

const watchUrl = (v) => `https://www.youtube.com/watch?v=${v.id}`;
const embedUrl = (v) => `https://www.youtube.com/embed/${v.id}?rel=0&hl=id&cc_lang_pref=id`;
const thumbUrl = (v) => `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;

// Semua video satu mata kuliah, urut sesuai materi: [{ id, title, len, module }]
export const videosOf = (course) =>
  course.modules.flatMap((m, i) => (m.videos || []).map((v) => ({ ...v, module: i + 1 })));

function card(v, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "vid-card";
  b.dataset.id = v.id;
  b.innerHTML = `<span class="vid-thumb"><img alt="" loading="lazy" /><i aria-hidden="true">▶</i><small></small></span><span class="vid-name"></span>`;
  b.querySelector("img").src = thumbUrl(v);
  b.querySelector("small").textContent = v.len;
  b.querySelector(".vid-name").textContent = v.title;
  b.addEventListener("click", onClick);
  return b;
}

export function createVideos({ dialog, box, onOpen }) {
  dialog.innerHTML = `
    <div class="vid-head"><h3></h3><button type="button" class="link vid-close">Tutup</button></div>
    <div class="vid-body">
      <div class="vid-main">
        <div class="vid-frame"></div>
        <div class="vid-links">
          <a class="vid-watch" target="_blank" rel="noopener">👍 Suka & komentar di YouTube</a>
          <a class="vid-sub" target="_blank" rel="noopener">🔔 Subscribe ${CONFIG.youtube.name}</a>
        </div>
      </div>
      <div class="vid-list" aria-label="Daftar video"></div>
    </div>`;
  const q = (s) => dialog.querySelector(s);
  q(".vid-sub").href = `${CONFIG.youtube.url}?sub_confirmation=1`;
  q(".vid-close").addEventListener("click", () => dialog.close());
  // Menutup dialog harus menghentikan video.
  dialog.addEventListener("close", () => q(".vid-frame").replaceChildren());

  function select(v) {
    const f = document.createElement("iframe");
    f.src = embedUrl(v);
    f.title = v.title;
    f.allow = "encrypted-media; picture-in-picture; fullscreen; web-share";
    f.allowFullscreen = true;
    // YouTube menolak memutar (error 153) bila situs asal tidak dikirim.
    f.referrerPolicy = "strict-origin-when-cross-origin";
    q(".vid-frame").replaceChildren(f);
    q("h3").textContent = v.title;
    q(".vid-watch").href = watchUrl(v);
    dialog.scrollTop = 0; // di HP daftar ada di bawah pemutar
    dialog.querySelectorAll(".vid-card").forEach((c) => {
      c.classList.toggle("on", c.dataset.id === v.id);
      c.setAttribute("aria-pressed", String(c.dataset.id === v.id));
    });
  }

  function open(course, id) {
    const all = videosOf(course);
    if (!all.length) return;
    const list = q(".vid-list");
    list.replaceChildren();
    let last = 0;
    for (const v of all) {
      if (v.module !== last) {
        last = v.module;
        const h = document.createElement("h4");
        h.textContent = `Materi ${v.module} · ${course.modules[v.module - 1].title}`;
        list.appendChild(h);
      }
      list.appendChild(card(v, () => select(v)));
    }
    onOpen?.();
    if (!dialog.open) dialog.showModal();
    select(all.find((v) => v.id === id) || all[0]);
  }

  // Kartu video di panel samping untuk materi yang sedang dibuka.
  function renderPanel(course, module) {
    const vids = module?.videos || [];
    box.hidden = !vids.length;
    box.replaceChildren();
    if (!vids.length) return;
    const h = document.createElement("h4");
    h.textContent = `🎬 Video materi ini (${vids.length})`;
    box.append(h, ...vids.slice(0, PANEL_MAX).map((v) => card(v, () => open(course, v.id))));
    if (vids.length > PANEL_MAX) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "pill vid-more";
      more.textContent = `Lihat ${vids.length - PANEL_MAX} video lainnya`;
      more.addEventListener("click", () => open(course, vids[PANEL_MAX].id));
      box.append(more);
    }
  }

  return { open, renderPanel, close: () => dialog.open && dialog.close() };
}
