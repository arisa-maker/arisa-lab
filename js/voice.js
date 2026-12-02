// Suara guru dengan text-to-speech browser, dikunci ke suara Bahasa Indonesia.
// Bila perangkat tidak punya suara Bahasa Indonesia, guru TIDAK bersuara
// (daripada membaca teks Indonesia dengan aksen asing) dan pengunjung diberi
// petunjuk cara memasang suara Bahasa Indonesia.

// Singkatan yang dieja dengan lafal Indonesia (hanya untuk suara, teks di layar tetap).
const LAFAL = {
  VM: "vé em", VMs: "vé em", CPU: "sé pé u", API: "a pé i", HDD: "ha dé dé", SSD: "es es dé",
  IP: "i pé", RAID: "red", NFS: "en ef es", ToR: "top of rek", NIST: "nist",
  IaaS: "i a a es", PaaS: "pé a a es", SaaS: "es a a es", OS: "o es", RAM: "ram",
};

const isIndo = (v) => /^(id|in)([-_]|$)/i.test(v.lang || "") || /indonesia|bahasa/i.test(v.name);

function score(v) {
  let s = 0;
  if (/natural|online|neural|google/i.test(v.name)) s += 4; // suara paling alami
  if (/gadis|ardi|damayanti|indonesia/i.test(v.name)) s += 2;
  if (/^id[-_]ID$/i.test(v.lang)) s += 1;
  return s;
}

let voices = [];
let ready = null;
function loadVoices() {
  if (!("speechSynthesis" in window)) return Promise.resolve([]);
  if (!ready)
    ready = new Promise((res) => {
      const done = () => {
        const list = speechSynthesis.getVoices();
        if (list.length) { voices = list; res(list); return true; }
        return false;
      };
      if (done()) return;
      speechSynthesis.addEventListener("voiceschanged", done);
      setTimeout(() => { done(); res(voices); }, 2500); // sebagian browser tidak memicu voiceschanged
    });
  return ready;
}
loadVoices();
// Daftar suara bisa bertambah setelah halaman dimuat (mis. suara online Edge)
if ("speechSynthesis" in window) speechSynthesis.addEventListener?.("voiceschanged", () => (voices = speechSynthesis.getVoices()));

export function indonesianVoice() {
  return voices.filter(isIndo).sort((a, b) => score(b) - score(a))[0] || null;
}

export function lafal(text) {
  return text.replace(/\b[A-Za-z]{2,5}\b/g, (w) => LAFAL[w] ?? w);
}

// Petunjuk singkat sesuai perangkat bila suara Indonesia belum ada.
export function installHint() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "Pasang di Setelan › Bahasa & masukan › Output text-to-speech › Mesin Google › Bahasa Indonesia.";
  if (/iPhone|iPad|Mac/i.test(ua)) return "Pasang di Pengaturan › Aksesibilitas › Konten Lisan › Suara › Bahasa Indonesia (Damayanti).";
  if (/Windows/i.test(ua)) return "Pasang di Settings › Time & language › Speech › Add voices › Indonesian, atau buka situs ini dengan Chrome/Edge.";
  return "Buka situs ini dengan Google Chrome atau Microsoft Edge yang punya suara Bahasa Indonesia.";
}

// Ucapkan teks. Kembalikan false bila tidak ada suara Indonesia.
// Teks dipecah per kalimat agar tidak terpotong (batas ±15 detik di Chrome).
export async function speakIndonesian(text, { onstart, onend } = {}) {
  if (!("speechSynthesis" in window)) return false;
  await loadVoices();
  const voice = indonesianVoice();
  if (!voice) return false;
  speechSynthesis.cancel();
  const parts = lafal(text).match(/[^.!?]+[.!?]*/g) || [text];
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p.trim());
    u.voice = voice;
    u.lang = voice.lang.replace("_", "-");
    u.rate = 0.95;
    u.pitch = 1.05;
    if (i === 0) u.onstart = onstart;
    if (i === parts.length - 1) { u.onend = onend; u.onerror = onend; }
    speechSynthesis.speak(u);
  });
  return true;
}
