// Pengaturan virtual lab.
export const CONFIG = {
  siteTitle: "Virtual Lab",
  // Client ID Google (Google Cloud Console > APIs & Services > Credentials >
  // OAuth client ID, tipe "Web application"). Kosongkan untuk menyembunyikan
  // tombol Google; pengunjung tetap bisa masuk dengan nama + email.
  googleClientId: "",
  // Identitas diminta setelah materi ke-berapa selesai.
  // 0 = diminta sebelum materi pertama, 1 = materi pertama boleh tanpa identitas.
  askIdentityAfter: 1,
  // true = praktikum ke-n baru terbuka setelah materi syaratnya (kolom "after") selesai.
  // false = praktikum bisa langsung dikerjakan tanpa menyelesaikan materi (permintaan dosen, 7 Des 2026).
  // Urutan antar praktikum tetap berlaku: praktikum berikutnya terbuka setelah yang sebelumnya selesai.
  practiceNeedsMateri: false,
  // Pengenal unik aplikasi untuk fitur kenalan (P2P). Ganti bila membuat salinan situs.
  appId: "arisa-maker/virtual-lab",
  // Channel YouTube dosen. Video per materi diisi di kolom "videos" pada js/courses.js.
  youtube: { name: "MyLectureNotes", url: "https://www.youtube.com/@mlns-2026" },
  // Kontak dosen yang tampil di meja resepsionis lobi.
  contact: {
    name: "Arisa Olivia Putri",
    email: "arisa@jgu.ac.id",
    hours: "Senin–Jumat, 09.00–17.00",
    // Halaman jadwal Google Calendar, sama dengan yang tampil di aresearch.my.id (bagian Office).
    appointmentUrl: "https://calendar.google.com/calendar/appointments/schedules/AcZssZ1UZSBES339GRs4AzbJeYx8IlcHCQiNnBVDjUHGGlpgrGGZWYceEJYCnAaSLIleqr6nQBUJDMiU",
  },
};
