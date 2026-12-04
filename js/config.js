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
  // Pengenal unik aplikasi untuk fitur kenalan (P2P). Ganti bila membuat salinan situs.
  appId: "arisa-maker/virtual-lab",
  // Kontak dosen yang tampil di meja resepsionis lobi.
  contact: {
    name: "Arisa Olivia Putri",
    email: "arisa@jgu.ac.id",
    hours: "Senin–Jumat, 09.00–17.00",
    appointmentUrl: "https://sites.google.com/jgu.ac.id/arisaolivia/appointment",
  },
};
