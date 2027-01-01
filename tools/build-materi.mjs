// Membuat ulang folder materi/ dari data mata kuliah di js/courses.js,
// agar materi yang tampil di GitHub selalu sama dengan isi virtual lab.
//
//   node tools/build-materi.mjs
//
// Jangan edit materi/*/README.md dengan tangan: ubah js/courses.js lalu
// jalankan skrip ini. Kunci jawaban kuis sengaja tidak ditulis.
import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { COURSES } = await import(join(root, "js/courses.js"));

const ROOM = { datacenter: "Ruang Data Center", classroom: "Ruang Kelas", netlab: "Lab Jaringan", ailab: "Lab AI", dsalab: "Lab Struktur Data" };
const LABEL = "abcdefghijklmnopqrstuvwxyz";

// HTML di courses.js diberi indentasi; markdown akan menganggapnya blok kode,
// jadi rapatkan setiap baris ke kiri. GitHub menampilkan tag HTML sederhana apa adanya.
const tidy = (html = "") =>
  html.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
const oneLine = (s = "") => tidy(s).replace(/\n/g, " ");
// Alamat situs GitHub Pages (tautan "Buka di lab").
const SITE = "https://arisa-maker.github.io/arisa-lab/";
// Sama dengan cara GitHub membuat anchor judul: huruf kecil, buang tanda baca, spasi jadi "-".
const ghAnchor = (heading) => heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/ /g, "-");
const anchor = (n, title) => ghAnchor(`${n}. ${title}`);

function coursePage(c) {
  const out = [];
  const mods = c.modules || [];
  const pracs = c.practicums || [];
  out.push(`<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->`);
  out.push(`# ${c.code} · ${c.title}`, "");
  out.push(`> ${c.description}`, "");
  out.push(`| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |`);
  out.push(`|---|---|---|---|---|---|`);
  out.push(`| ${c.code} | ${c.teacher} | ${ROOM[c.room || "classroom"] || c.room} | ${mods.length} | ${pracs.length} | [▶ Kelas](${SITE}#kelas-${c.id})${pracs.length ? ` · [▶ Praktikum](${SITE}#praktikum-${c.id})` : ""} |`, "");
  out.push(`Materi di virtual lab terbuka **satu per satu**: materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar.` +
    (pracs.length ? ` Setiap praktikum terbuka setelah materi yang menjadi syaratnya selesai.` : ""), "");
  out.push(`## Daftar isi`, "");
  out.push(`| No | Materi | Kuis |`, `|:-:|---|---|`);
  mods.forEach((m, i) => out.push(`| ${i + 1} | [${m.title}](#${anchor(i + 1, m.title)}) | ${m.quiz ? "✔" : "–"} |`));
  out.push("");
  if (pracs.length) {
    out.push(`| No | Praktikum | Syarat | Langkah |`, `|:-:|---|---|:-:|`);
    pracs.forEach((p, i) => out.push(`| P${i + 1} | [${p.title}](#${ghAnchor(`P${i + 1}. ${p.title}`)}) | Materi ${p.after} | ${p.steps.length} |`));
    out.push("");
  }
  out.push(`---`, "", `## Materi`, "");
  mods.forEach((m, i) => {
    out.push(`### ${i + 1}. ${m.title}`, "");
    if (m.say) out.push(`> 🧑‍🏫 **${c.teacher}:** ${oneLine(m.say)}`, "");
    out.push(tidy(m.body), "");
    if (m.videos?.length) {
      out.push(`**Video:**`, "");
      m.videos.forEach((v) => out.push(`- [▶ ${v.title}](https://www.youtube.com/watch?v=${v.id}) (${v.len})`));
      out.push("");
    }
    if (m.quiz) {
      out.push(`**Kuis:** ${oneLine(m.quiz.q)}`, "");
      m.quiz.options.forEach((o, k) => out.push(`- ${LABEL[k]}. ${o}`));
      out.push("", `<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>`, "");
    }
  });
  if (pracs.length) {
    out.push(`---`, "", `## Praktikum`, "");
    out.push(`Praktikum dikerjakan di virtual lab lewat laptop di ruang 3D yang membuka konsol cloud simulasi. Setiap langkah dicek otomatis. Ini simulasi untuk belajar; tidak ada sumber daya cloud sungguhan yang dibuat.`, "");
    pracs.forEach((p, i) => {
      out.push(`### P${i + 1}. ${p.title}`, "");
      out.push(`*Terbuka setelah materi ${p.after} selesai.*`, "");
      if (p.intro) out.push(oneLine(p.intro), "");
      p.steps.forEach((s, k) => out.push(`${k + 1}. ${oneLine(s.text)}`));
      out.push("");
    });
  }
  out.push(`---`, "", `[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)`, "");
  return out.join("\n");
}

const dir = join(root, "materi");
mkdirSync(dir, { recursive: true });
const open = COURSES.filter((c) => !c.comingSoon);
const soon = COURSES.filter((c) => c.comingSoon);

for (const c of open) {
  const d = join(dir, c.id);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "README.md"), coursePage(c));
}

const idx = [];
idx.push(`<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->`);
idx.push(`# Materi per mata kuliah`, "");
idx.push(`Setiap mata kuliah adalah satu **divisi** di gedung virtual lab. Halaman di folder ini adalah salinan baca-saja dari materi di dalam lab; untuk belajar dengan urutan bertahap, kuis, dan praktikum, buka virtual lab-nya.`, "");
idx.push(`| Kode | Mata kuliah | Ruang 3D | Materi | Praktikum | Halaman |`, `|---|---|---|:-:|:-:|---|`);
for (const c of open)
  idx.push(`| ${c.code} | **${c.title}** | ${ROOM[c.room || "classroom"] || c.room} | ${c.modules.length} | ${(c.practicums || []).length} | [📂 ${c.id}](${c.id}/README.md) |`);
for (const c of soon) idx.push(`| ${c.code} | ${c.title} | – | – | – | 🔒 segera dibuka |`);
idx.push("");
writeFileSync(join(dir, "README.md"), idx.join("\n"));
console.log(`materi/: ${open.length} mata kuliah ditulis, ${soon.length} segera dibuka.`);
