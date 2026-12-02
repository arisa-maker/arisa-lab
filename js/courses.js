// Data mata kuliah. Untuk menambah mata kuliah baru, salin satu objek di bawah
// lalu ganti isinya. Setiap materi punya: judul, ringkasan (diucapkan guru),
// isi (HTML sederhana), dan kuis singkat. Materi berikutnya terbuka setelah
// kuis materi sebelumnya dijawab benar.

export const COURSES = [
  {
    id: "dasar-pemrograman",
    title: "Dasar Pemrograman",
    code: "IF101",
    teacher: "Bu Arisa",
    color: "#2f6fde",
    description:
      "Mengenal cara berpikir komputasional: algoritma, variabel, percabangan, perulangan, dan fungsi.",
    modules: [
      {
        title: "Apa itu Algoritma?",
        say:
          "Selamat datang di kelas Dasar Pemrograman! Kita mulai dari algoritma, yaitu langkah-langkah terurut untuk menyelesaikan masalah.",
        body: `
          <p><b>Algoritma</b> adalah urutan langkah yang jelas, terbatas, dan logis untuk menyelesaikan suatu masalah.</p>
          <p>Contoh sehari-hari: resep memasak mi instan.</p>
          <ol>
            <li>Rebus air hingga mendidih.</li>
            <li>Masukkan mi, tunggu 3 menit.</li>
            <li>Tiriskan, campur bumbu, sajikan.</li>
          </ol>
          <p>Ciri algoritma yang baik: <i>input</i> jelas, <i>output</i> jelas, setiap langkah tidak ambigu, dan pasti berhenti.</p>`,
        quiz: {
          q: "Manakah yang BUKAN ciri algoritma yang baik?",
          options: [
            "Langkahnya tidak ambigu",
            "Pasti berhenti",
            "Boleh berjalan selamanya tanpa hasil",
            "Punya output yang jelas",
          ],
          answer: 2,
        },
      },
      {
        title: "Variabel dan Tipe Data",
        say:
          "Bagus! Sekarang kita belajar variabel, yaitu wadah bernama untuk menyimpan data, seperti kotak berlabel.",
        body: `
          <p><b>Variabel</b> adalah nama yang menunjuk ke sebuah nilai di memori.</p>
<pre>nama = "Sinta"      # teks (string)
umur = 19           # bilangan bulat (integer)
ipk  = 3.75         # bilangan pecahan (float)
aktif = True        # benar/salah (boolean)</pre>
          <p>Tipe data menentukan operasi apa yang bisa dilakukan. Angka bisa dijumlahkan, teks bisa digabung.</p>`,
        quiz: {
          q: "Nilai 3.75 termasuk tipe data apa?",
          options: ["String", "Integer", "Float", "Boolean"],
          answer: 2,
        },
      },
      {
        title: "Percabangan (if-else)",
        say:
          "Program perlu mengambil keputusan. Untuk itu kita pakai percabangan: jika kondisi benar lakukan ini, jika tidak lakukan itu.",
        body: `
          <p><b>Percabangan</b> membuat program memilih jalur berdasarkan kondisi.</p>
<pre>nilai = 78
if nilai >= 70:
    print("Lulus")
else:
    print("Remedial")</pre>
          <p>Kondisi selalu menghasilkan <code>True</code> atau <code>False</code>.</p>`,
        quiz: {
          q: "Jika nilai = 65, apa yang dicetak program di atas?",
          options: ["Lulus", "Remedial", "Error", "Tidak ada"],
          answer: 1,
        },
      },
      {
        title: "Perulangan (for & while)",
        say:
          "Daripada menulis perintah yang sama berkali-kali, kita bisa memakai perulangan.",
        body: `
          <p><b>Perulangan</b> menjalankan blok kode berulang kali.</p>
<pre>for i in range(1, 4):
    print("Pertemuan ke-", i)</pre>
          <p>Hasilnya: Pertemuan ke-1, ke-2, ke-3. Gunakan <code>while</code> bila jumlah ulangan belum diketahui di awal.</p>`,
        quiz: {
          q: "Berapa kali print dijalankan oleh range(1, 4)?",
          options: ["1 kali", "3 kali", "4 kali", "5 kali"],
          answer: 1,
        },
      },
      {
        title: "Fungsi",
        say:
          "Materi terakhir: fungsi. Fungsi membungkus langkah-langkah agar bisa dipakai ulang dengan nama tertentu.",
        body: `
          <p><b>Fungsi</b> adalah kumpulan perintah yang diberi nama dan bisa dipanggil berulang kali.</p>
<pre>def luas_persegi(sisi):
    return sisi * sisi

print(luas_persegi(5))   # 25</pre>
          <p>Fungsi membuat program lebih rapi, mudah dibaca, dan mudah diuji.</p>`,
        quiz: {
          q: "Apa hasil luas_persegi(4)?",
          options: ["8", "12", "16", "44"],
          answer: 2,
        },
      },
    ],
  },
  // Kelas berikut masih contoh nama (belum ada materi). Hapus "comingSoon"
  // dan isi "modules" untuk membukanya.
  ...[
    ["struktur-data", "Struktur Data", "SD201", "#0f9b8e"],
    ["basis-data", "Basis Data", "BD202", "#c2410c"],
    ["pemrograman-web", "Pemrograman Web", "PW301", "#7c3aed"],
    ["jaringan-komputer", "Jaringan Komputer", "JK302", "#0369a1"],
    ["kecerdasan-buatan", "Kecerdasan Buatan", "AI401", "#be185d"],
  ].map(([id, title, code, color]) => ({
    id, title, code, color, teacher: "Bu Arisa", comingSoon: true,
    description: "Kelas ini segera dibuka.", modules: [],
  })),
];
