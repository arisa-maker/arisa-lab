// Data mata kuliah. Untuk menambah mata kuliah baru, salin satu objek di bawah
// lalu ganti isinya. Setiap materi punya: judul, ringkasan (diucapkan guru),
// isi (HTML sederhana), dan kuis singkat. Materi berikutnya terbuka setelah
// kuis materi sebelumnya dijawab benar.

export const COURSES = [
  {
    id: "cloud-computing",
    title: "Cloud Computing",
    code: "CC301",
    teacher: "Bu Arisa",
    color: "#0891b2",
    // Ruang 3D: "datacenter" = ruang data center berisi rak, "classroom" = kelas biasa.
    room: "datacenter",
    description:
      "Masuk ke ruang data center virtual: kenali rak compute, storage, jaringan, dan controller yang menjalankan layanan cloud.",
    // Penjelasan yang muncul saat pengunjung mengklik rak di ruang data center.
    racks: {
      support: {
        name: "Pendingin Presisi (CRAC)",
        text: "Server menghasilkan panas besar. Unit pendingin meniupkan udara dingin ke bawah lantai, keluar lewat ubin berlubang di lorong dingin (cold aisle) di depan rak, lalu udara panas keluar di belakang rak.",
        parts: ["Menjaga suhu ruang sekitar 18–27 °C", "Dibantu UPS dan genset agar listrik tidak putus", "Bagian dari infrastruktur fisik data center"],
      },
      compute: {
        name: "Rak Compute",
        text: "Berisi server fisik (host) yang menyediakan CPU dan RAM. Hypervisor di setiap server membagi satu server menjadi banyak mesin virtual (VM) atau container.",
        parts: ["ToR switch (leaf) di bagian paling atas", "Belasan server 2U: CPU, RAM, disk lokal", "Hypervisor (mis. KVM) menjalankan banyak VM"],
      },
      storage: {
        name: "Rak Storage",
        text: "Berisi deretan disk HDD/SSD yang dipakai bersama oleh semua server compute melalui jaringan, misalnya dengan Ceph.",
        parts: ["ToR switch (leaf) di bagian atas", "Disk shelf berisi puluhan HDD/SSD", "Menyediakan block, file, dan object storage dengan replikasi"],
      },
      network: {
        name: "Rak Jaringan Inti (Spine & Border)",
        text: "Rak yang menghubungkan semua rak. Switch spine menyambungkan switch ToR dari setiap rak, sedangkan router dan firewall border menjadi pintu keluar-masuk internet.",
        parts: ["NET-01 Spine: switch inti penghubung semua ToR", "NET-02 Border: router ke internet dan firewall", "Patch panel tempat kabel dari rak lain berkumpul"],
      },
      controller: {
        name: "Rak Controller (Control Plane)",
        text: "Otak cloud. Controller node menerima permintaan lewat API, memilih server compute, lalu memerintahkan storage dan jaringan. Contoh: OpenStack controller atau control plane Kubernetes.",
        parts: ["3 controller node agar tetap jalan bila satu rusak", "API, scheduler, dan database status cloud", "Jaringan manajemen ke semua rak (bola ungu)"],
      },
    },
    // "rack" pada materi = rak yang disorot dan dibuka di materi tersebut.
    modules: [
      {
        title: "Cloud Computing & Data Center",
        rack: "overview",
        say:
          "Selamat datang di ruang data center virtual! Semua layanan cloud yang kalian pakai, dari Google Drive sampai server kampus, berjalan di ruangan seperti ini. Rak-rak di sekeliling kita akan kita buka satu per satu.",
        body: `
          <p><b>Cloud computing</b> adalah layanan sumber daya komputasi (server, penyimpanan, jaringan, aplikasi) lewat internet, dipakai sesuai kebutuhan dan dibayar sesuai pemakaian.</p>
          <p>Lima ciri cloud menurut NIST:</p>
          <ol>
            <li><b>On-demand self-service</b>: pengguna membuat sumber daya sendiri tanpa menunggu admin.</li>
            <li><b>Broad network access</b>: bisa diakses dari mana saja lewat jaringan.</li>
            <li><b>Resource pooling</b>: sumber daya dipakai bersama oleh banyak pengguna.</li>
            <li><b>Rapid elasticity</b>: kapasitas bisa naik turun dengan cepat.</li>
            <li><b>Measured service</b>: pemakaian diukur dan ditagih.</li>
          </ol>
          <p>Semua itu berjalan di <b>data center</b>: deretan rak compute, storage, jaringan, dan controller, ditambah pendingin dan listrik cadangan.</p>`,
        quiz: {
          q: "Pengguna bisa membuat server sendiri lewat portal tanpa menghubungi admin. Ini ciri cloud yang mana?",
          options: ["Resource pooling", "On-demand self-service", "Measured service", "Rapid elasticity"],
          answer: 1,
        },
      },
      {
        title: "Rak Compute: Server & Virtualisasi",
        rack: "compute",
        say:
          "Ini rak compute, warnanya biru. Di dalamnya ada server fisik yang menyediakan CPU dan memori. Satu server bisa menjalankan puluhan mesin virtual.",
        body: `
          <p><b>Rak compute</b> berisi server fisik (disebut <i>host</i> atau <i>node</i>) yang menyediakan CPU dan RAM.</p>
          <p>Di setiap server berjalan <b>hypervisor</b> (mis. KVM, VMware ESXi, Hyper-V) yang membagi satu server fisik menjadi banyak <b>mesin virtual (VM)</b>.</p>
<pre>Server fisik: 64 core, 512 GB RAM
 ├─ VM-1: 4 vCPU, 16 GB   # web server
 ├─ VM-2: 8 vCPU, 32 GB   # database
 └─ ... puluhan VM lain</pre>
          <p>Server compute juga bisa menjalankan <b>container</b> (mis. Docker) yang lebih ringan karena berbagi kernel sistem operasi.</p>`,
        quiz: {
          q: "Perangkat lunak yang membagi satu server fisik menjadi banyak VM disebut…",
          options: ["Hypervisor", "Switch", "Load balancer", "Firewall"],
          answer: 0,
        },
      },
      {
        title: "Rak Storage: Menyimpan Data",
        rack: "storage",
        say:
          "Sekarang rak storage yang berwarna hijau. Isinya deretan disk yang dipakai bersama oleh semua server compute lewat jaringan.",
        body: `
          <p><b>Rak storage</b> berisi deretan disk (HDD/SSD) yang dipakai bersama oleh semua server compute melalui jaringan.</p>
          <ul>
            <li><b>Block storage</b>: disk virtual untuk VM, seperti hard disk (mis. Cinder, Amazon EBS).</li>
            <li><b>File storage</b>: folder bersama yang diakses banyak server (mis. NFS).</li>
            <li><b>Object storage</b>: file disimpan sebagai objek lewat URL/API, cocok untuk foto dan video (mis. Swift, Amazon S3).</li>
          </ul>
          <p>Agar data tidak hilang saat disk rusak, data disimpan berlapis: <b>RAID</b> di dalam server dan <b>replikasi</b> (biasanya 3 salinan) di rak berbeda, seperti pada Ceph.</p>`,
        quiz: {
          q: "Foto profil jutaan pengguna sebuah aplikasi paling cocok disimpan di…",
          options: ["Block storage", "Object storage", "RAM server", "Hypervisor"],
          answer: 1,
        },
      },
      {
        title: "Rak Jaringan: Menghubungkan Semua Rak",
        rack: "network",
        say:
          "Rak oranye ini adalah rak jaringan inti. Perhatikan bola cahaya biru: data dari setiap rak mengalir lewat kabel di atas, menuju switch spine di rak ini.",
        body: `
          <p>Setiap rak punya switch kecil di bagian paling atas, disebut <b>Top-of-Rack (ToR) switch</b>, yang menghubungkan server di rak itu.</p>
          <p>Semua switch ToR tersambung ke <b>rak jaringan inti</b> dengan topologi <b>spine-leaf</b>:</p>
          <ul>
            <li><b>Leaf</b> = switch ToR di setiap rak.</li>
            <li><b>Spine</b> = switch inti yang menghubungkan semua leaf, sehingga rak mana pun hanya berjarak 2 lompatan.</li>
            <li><b>Border</b> = router dan firewall, pintu keluar masuk internet.</li>
          </ul>
          <p>Di atas jaringan fisik ini, cloud membuat jaringan virtual per pelanggan (VLAN/VXLAN) agar data antarpelanggan terpisah.</p>`,
        quiz: {
          q: "Switch di bagian atas setiap rak yang menghubungkan server di rak itu disebut…",
          options: ["Top-of-Rack (leaf) switch", "Spine switch", "Router border", "Firewall"],
          answer: 0,
        },
      },
      {
        title: "Rak Controller: Otak Cloud",
        rack: "controller",
        say:
          "Rak ungu ini adalah rak controller, otaknya cloud. Rak jaringan menyambungkan semua rak, tetapi controller yang memberi perintah. Lihat bola ungu yang menuju setiap rak.",
        body: `
          <p>Rak jaringan menyambungkan rak secara <i>fisik</i>. Yang <b>mengatur</b> semua rak adalah <b>controller node</b> di rak controller, disebut juga <b>control plane</b>. Tugasnya:</p>
          <ol>
            <li>Menerima permintaan pengguna lewat <b>API</b> atau dashboard.</li>
            <li><b>Scheduler</b> memilih server compute yang masih longgar.</li>
            <li>Memerintahkan storage menyiapkan disk dan jaringan menyiapkan alamat IP.</li>
            <li>Memantau kesehatan semua node.</li>
          </ol>
          <p>Contoh: controller <b>OpenStack</b> (Nova, Neutron, Cinder, Keystone) atau <b>control plane Kubernetes</b> (API server, scheduler, etcd). Biasanya dipasang 3 controller agar cloud tetap jalan bila satu rusak (<i>high availability</i>).</p>`,
        quiz: {
          q: "Komponen yang memilih server compute mana yang akan menjalankan VM baru adalah…",
          options: ["Scheduler di controller", "ToR switch", "Disk storage", "Firewall"],
          answer: 0,
        },
      },
      {
        title: "Alur Membuat VM & Model Layanan",
        rack: "flow",
        say:
          "Materi terakhir. Ikuti bola cahaya kuning: begitulah perjalanan permintaan saat kalian membuat sebuah VM, dari internet sampai disk di rak storage.",
        body: `
          <p>Ikuti bola cahaya kuning di ruangan. Begini perjalanan permintaan saat mahasiswa membuat VM:</p>
          <ol>
            <li>Masuk lewat <b>router/firewall</b> (NET-02) ke <b>spine</b> (NET-01).</li>
            <li><b>Controller</b> memeriksa akun lalu menjadwalkan.</li>
            <li><b>Compute</b> (CMP-03) menyalakan VM.</li>
            <li><b>Storage</b> (STO-02) memasang disk untuk VM.</li>
          </ol>
          <p>Siapa mengelola apa? Tiga model layanan cloud:</p>
          <ul>
            <li><b>IaaS</b>: kamu dapat VM, OS dan aplikasi kamu kelola sendiri (mis. Amazon EC2, OpenStack).</li>
            <li><b>PaaS</b>: cukup unggah kode, platform yang mengurus server (mis. Google App Engine, Heroku).</li>
            <li><b>SaaS</b>: langsung pakai aplikasinya (mis. Gmail, Google Drive).</li>
          </ul>`,
        quiz: {
          q: "Mahasiswa membuat VM lalu memasang sendiri sistem operasi dan aplikasinya. Ini model layanan…",
          options: ["IaaS", "PaaS", "SaaS", "On-premise"],
          answer: 0,
        },
      },
    ],
  },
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
