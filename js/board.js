// Menulis isi materi (HTML sederhana dari courses.js) ke papan tulis bergaya kapur.
// Mendukung: <p>, <ol>/<ul> + <li>, <pre>, dan teks <b>, <i>, <code> di dalamnya.
// Bila tidak muat, isi dibagi menjadi beberapa halaman papan.

export const BOARD_W = 2048;
export const BOARD_H = 880;

const PAD_X = 90;
const TOP = 64;
const BOTTOM = BOARD_H - 50;
const F = 58; // ukuran huruf dasar
const LH = 1.38;
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

const CHALK = "#f4f3ea";
const CHALK_DIM = "#c9dccd";
const CHALK_HI = "#ffe58a";
const CHALK_CODE = "#a8e6ff";

function runsFrom(node, style = {}, out = []) {
  for (const n of node.childNodes) {
    if (n.nodeType === 3) {
      const t = n.textContent.replace(/\s+/g, " ");
      if (t) out.push({ text: t, ...style });
    } else if (n.nodeType === 1) {
      const tag = n.tagName.toLowerCase();
      if (tag === "br") out.push({ text: "\n", ...style });
      else runsFrom(n, { ...style, bold: style.bold || tag === "b" || tag === "strong", italic: style.italic || tag === "i" || tag === "em", code: style.code || tag === "code" }, out);
    }
  }
  return out;
}

export function parseBlocks(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const blocks = [];
  for (const el of doc.body.firstChild.children) {
    const tag = el.tagName.toLowerCase();
    if (tag === "pre") blocks.push({ type: "code", lines: el.textContent.replace(/^\n|\n\s*$/g, "").split("\n") });
    else if (tag === "ol" || tag === "ul")
      [...el.children].forEach((li, i) => blocks.push({ type: "li", marker: tag === "ol" ? `${i + 1}.` : "•", runs: runsFrom(li) }));
    else blocks.push({ type: "p", runs: runsFrom(el) });
  }
  return blocks;
}

function fontOf(r, size) {
  if (r.code) return `${Math.round(size * 0.9)}px ${MONO}`;
  return `${r.italic ? "italic " : ""}${r.bold ? "700" : "400"} ${size}px ${SANS}`;
}

// Bungkus runs menjadi baris-baris berisi segmen {text, run, x}
function wrapRuns(ctx, runs, maxW, size) {
  const lines = [];
  let line = [], x = 0;
  const push = () => { lines.push(line); line = []; x = 0; };
  for (const r of runs) {
    if (r.text === "\n") { push(); continue; }
    ctx.font = fontOf(r, size);
    for (const tok of r.text.split(/(\s+)/)) {
      if (!tok) continue;
      const w = ctx.measureText(tok).width;
      if (/^\s+$/.test(tok)) { if (x > 0) { line.push({ text: " ", run: r, x }); x += w; } continue; }
      if (x + w > maxW && x > 0) {
        while (line.length && line[line.length - 1].text === " ") line.pop();
        push();
      }
      line.push({ text: tok, run: r, x });
      x += w;
    }
  }
  if (line.length) push();
  return lines;
}

function measureBlock(ctx, b, size) {
  const maxW = BOARD_W - PAD_X * 2;
  if (b.type === "code") {
    const s = size * 0.82;
    return { h: b.lines.length * s * 1.32 + s * 0.9, size: s };
  }
  const indent = b.type === "li" ? size * 1.5 : 0;
  const lines = wrapRuns(ctx, b.runs, maxW - indent, size);
  return { h: lines.length * size * LH + size * 0.35, lines, indent };
}

// Hasil: daftar halaman, tiap halaman berisi blok terukur.
export function layoutBoard(blocks, titleH = 120) {
  const ctx = document.createElement("canvas").getContext("2d");
  const avail = BOTTOM - TOP - titleH;
  // Coba perkecil huruf dulu (sampai 80%) sebelum membagi halaman
  let size = F;
  for (; size >= F * 0.8; size -= 2) {
    const total = blocks.reduce((s, b) => s + measureBlock(ctx, b, size).h, 0);
    if (total <= avail) break;
  }
  size = Math.max(size, F * 0.8);
  const pages = [[]];
  let used = 0;
  for (const b of blocks) {
    const m = measureBlock(ctx, b, size);
    if (used + m.h > avail && pages[pages.length - 1].length) { pages.push([]); used = 0; }
    pages[pages.length - 1].push({ b, m });
    used += m.h;
  }
  return { pages, size };
}

export function drawBoard(canvas, { title, label, color, layout, page = 0, theme = "chalk" }) {
  canvas.width = BOARD_W;
  canvas.height = BOARD_H;
  const ctx = canvas.getContext("2d");
  // Permukaan papan hijau dengan bekas hapusan kapur
  if (theme === "screen") {
    // Layar monitor ruang data center (NOC): biru gelap dengan garis kisi halus
    ctx.fillStyle = "#0d1a2d";
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    ctx.strokeStyle = "rgba(120,170,255,0.06)";
    ctx.lineWidth = 2;
    for (let x = 0; x < BOARD_W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, BOARD_H); ctx.stroke(); }
    for (let y = 0; y < BOARD_H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(BOARD_W, y); ctx.stroke(); }
  } else {
    ctx.fillStyle = "#24453a";
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let i = 0; i < 70; i++) ctx.fillRect(rnd() * BOARD_W, rnd() * BOARD_H, 120 + rnd() * 200, 3 + rnd() * 5);
  }

  // Judul
  ctx.fillStyle = color || "#2f6fde";
  ctx.fillRect(PAD_X, TOP, 110, 10);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = CHALK_DIM;
  ctx.font = `500 30px ${SANS}`;
  ctx.fillText(label || "", PAD_X + 130, TOP + 12);
  ctx.fillStyle = CHALK;
  ctx.font = `700 64px ${SANS}`;
  ctx.fillText(title, PAD_X, TOP + 90);

  const { pages, size } = layout;
  const pg = pages[Math.min(page, pages.length - 1)] || [];
  let y = TOP + 120 + size;
  for (const { b, m } of pg) {
    if (b.type === "code") {
      const s = m.size;
      const h = b.lines.length * s * 1.32 + s * 0.4;
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(PAD_X - 10, y - s * 1.05, BOARD_W - PAD_X * 2 + 20, h);
      ctx.font = `${s}px ${MONO}`;
      b.lines.forEach((ln, i) => {
        const [code, comment] = ln.split(/(?=#)/);
        ctx.fillStyle = CHALK_CODE;
        ctx.fillText(code, PAD_X + 10, y + i * s * 1.32);
        if (comment) {
          ctx.fillStyle = CHALK_DIM;
          ctx.fillText(comment, PAD_X + 10 + ctx.measureText(code).width, y + i * s * 1.32);
        }
      });
      y += m.h;
      continue;
    }
    if (b.type === "li") {
      ctx.font = `700 ${size}px ${SANS}`;
      ctx.fillStyle = CHALK_HI;
      ctx.fillText(b.marker, PAD_X, y);
    }
    m.lines.forEach((line, i) => {
      for (const seg of line) {
        ctx.font = fontOf(seg.run, size);
        ctx.fillStyle = seg.run.code ? CHALK_CODE : seg.run.bold ? CHALK_HI : CHALK;
        ctx.fillText(seg.text, PAD_X + m.indent + seg.x, y + i * size * LH);
      }
    });
    y += m.h;
  }
  if (pages.length > 1) {
    ctx.font = `500 30px ${SANS}`;
    ctx.fillStyle = CHALK_DIM;
    ctx.textAlign = "right";
    ctx.fillText(`Halaman ${page + 1} / ${pages.length}`, BOARD_W - PAD_X, BOARD_H - 30);
    ctx.textAlign = "left";
  }
}
