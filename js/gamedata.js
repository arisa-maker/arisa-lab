// Data cerita mode game: klien (NPC) yang memberi tiket kerja untuk setiap praktikum.
// Setiap praktikum menjadi satu "tiket" dari klien perusahaan fiktif. Nama klien dan
// perusahaan di sini fiktif, dibuat untuk virtual lab ini.
//
// Kolom tiket: who (nama), role (jabatan · perusahaan), face (emoji wajah), color (warna kartu),
// item (objek yang dikerjakan), complaint (keluhan singkat), say (kalimat pembuka NPC).

export const TICKETS = {
  "cloud-computing": [
    { who: "Pak Darto", role: "Kepala Fasilitas · PT Awan Nusantara", face: "👨🏽‍🔧", color: "#0e7490", item: "Ruang data center DC-1", complaint: "Seluruh ruangan masih mati setelah perawatan listrik", say: "Pagi! Listrik gedung baru saja dinyalakan lagi setelah perawatan. Tolong hidupkan data center dengan urutan yang aman. Kalau server menyala sebelum pendingin, bisa kepanasan!" },
    { who: "Mbak Sari", role: "NOC Engineer · PT Awan Nusantara", face: "👩🏻‍💻", color: "#7c3aed", item: "Kabel uplink rak compute", complaint: "Ada laporan rak putus-sambung, cek redundansi kabel", say: "Monitoring kami sempat merah: satu rak compute putus-sambung. Coba buktikan jalur cadangannya bekerja, lalu rapikan kabelnya agar setiap rak punya dua jalur ke spine. Internet juga butuh ISP cadangan." },
    { who: "Bu Ratna", role: "Manajer Keamanan · Startup KopiKita", face: "👩🏽‍💼", color: "#b45309", item: "Akun cloud perusahaan", complaint: "Akun root dipakai bersama tanpa MFA", say: "Tim saya masih login pakai akun root yang sama, tanpa MFA. Saya takut dibobol. Tolong amankan akunnya dan buatkan akses terpisah untuk developer kami." },
    { who: "Mas Yoga", role: "CTO · Startup KopiKita", face: "🧑🏻‍💻", color: "#2563eb", item: "Jaringan virtual (VPC)", complaint: "Belum punya jaringan sendiri di cloud", say: "Aplikasi pemesanan kopi kami mau pindah ke cloud. Tolong siapkan jaringan privatnya dulu, lengkap dengan subnet publik dan jalan keluar ke internet." },
    { who: "Mas Yoga", role: "CTO · Startup KopiKita", face: "🧑🏻‍💻", color: "#2563eb", item: "Server virtual web-01", complaint: "Butuh server Linux yang bisa di-SSH", say: "Jaringannya sudah siap, mantap! Sekarang kami butuh satu server Linux kecil untuk web. Pastikan cuma kami yang bisa SSH, tapi web-nya terbuka untuk umum." },
    { who: "Kak Nadia", role: "Marketing · Startup KopiKita", face: "👩🏻‍🎤", color: "#db2777", item: "Situs web KopiKita", complaint: "Website belum bisa dibuka pelanggan", say: "Promo besok sudah disebar, tapi website-nya belum bisa dibuka! Tolong pasang web server-nya, dan pastikan alamat IP-nya tidak berubah-ubah ya." },
    { who: "Pak Hendra", role: "Admin Data · Klinik Sehat Selalu", face: "👨🏻‍⚕️", color: "#059669", item: "Penyimpanan data klinik", complaint: "Butuh disk tambahan & tempat arsip file", say: "Data pasien dan hasil rontgen kami terus bertambah. Kami butuh disk tambahan di server dan tempat menyimpan arsip file yang aman." },
    { who: "Mas Yoga", role: "CTO · Startup KopiKita", face: "🧑🏻‍💻", color: "#2563eb", item: "Aplikasi saat jam sibuk", complaint: "Server kewalahan saat promo jam makan siang", say: "Promo kami viral, servernya kewalahan tiap jam makan siang! Tolong buat server bisa bertambah sendiri saat ramai, dan pasang alarm kalau CPU tinggi." },
  ],
};

// Klien umum untuk mata kuliah lain: tiket dibuat dari judul praktikum.
const POOL = {
  "jaringan-komputer": [
    { who: "Pak Joko", role: "Pemilik · Warnet Cepat Jaya", face: "👨🏽", color: "#0e7490" },
    { who: "Bu Wulan", role: "Kepala TU · SMA Harapan", face: "👩🏽‍🏫", color: "#7c3aed" },
    { who: "Mas Rizal", role: "IT Support · Kantor Notaris Adil", face: "🧑🏽‍💼", color: "#b45309" },
  ],
  "kecerdasan-buatan": [
    { who: "Ir. Bambang", role: "Supervisor Gardu · PLN Unit Contoh", face: "👷🏽‍♂️", color: "#b45309" },
    { who: "Mbak Tika", role: "Data Analyst · Energi Hijau", face: "👩🏻‍🔬", color: "#059669" },
  ],
  "struktur-data": [
    { who: "Pak Agus", role: "Kepala Perpustakaan Kampus", face: "👨🏻‍🏫", color: "#2563eb" },
    { who: "Kak Dimas", role: "Developer · Aplikasi Kampus", face: "🧑🏻‍💻", color: "#7c3aed" },
  ],
};
const FALLBACK = [{ who: "Bu Arisa", role: "Dosen pengampu", face: "👩🏻‍🏫", color: "#2f6fde" }];

export function ticketFor(course, i) {
  const p = course.practicums[i];
  const own = TICKETS[course.id]?.[i];
  if (own) return own;
  const pool = POOL[course.id] || FALLBACK;
  const c = pool[i % pool.length];
  return {
    ...c,
    item: p.title,
    complaint: `Butuh bantuan: ${p.title}`,
    say: `Halo! Kami butuh bantuanmu untuk "${p.title}". Detail pekerjaannya ada di tiket. Kerjakan langkah demi langkah ya, saya tunggu kabarnya!`,
  };
}

// Kode tiket, misalnya CC-003 untuk praktikum ke-3 Cloud Computing.
export function ticketCode(course, i) {
  const pre = (course.code || "VL").replace(/\d+/g, "");
  return `${pre}-${String(i + 1).padStart(3, "0")}`;
}

// Jenjang karier: XP minimum dan gelar.
export const LEVELS = [
  [0, "Magang"],
  [120, "Teknisi Junior"],
  [300, "Teknisi"],
  [550, "Teknisi Senior"],
  [850, "Engineer"],
  [1250, "Engineer Senior"],
  [1750, "Spesialis Cloud"],
  [2400, "Arsitek Cloud"],
  [3200, "Lead Arsitek"],
  [4200, "Legenda Data Center"],
];

export const REP_LABEL = ["Baru", "Perlu belajar", "Cukup", "Baik", "Terpercaya", "Legendaris"];
