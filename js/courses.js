import { analyze, peerMap } from "./hardware.js";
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
      "Belajar cloud computing dengan layanan AWS di dalam ruang data center virtual, lalu praktikkan sendiri lewat laptop di ruangan itu.",
    // Penjelasan yang muncul saat pengunjung mengklik rak di ruang data center.
    racks: {
      support: {
        name: "Sistem Pendingin (CRAC & Lorong Dingin/Panas)",
        text: "Server menghasilkan panas besar. Unit CRAC dan chiller ditempatkan di ruang mesin pendingin terpisah, di balik dinding kaca belakang ruang server (tombol ❄️ Ruang pendingin). Unit CRAC meniupkan udara dingin 18 °C ke bawah lantai panggung. Udara dingin (titik biru) keluar dari ubin berlubang di lorong dingin, dihisap masuk ke muka rak, lalu keluar panas di belakang rak ke lorong panas yang ditutup atap dan pintu bening (hot aisle containment, titik jingga). Udara panas naik lewat cerobong ke saluran balik di plafon, lalu kembali dihisap CRAC untuk didinginkan oleh air dari chiller.",
        parts: ["Suhu masuk rak dijaga sekitar 18–27 °C", "Lorong panas ditutup (containment) agar udara panas tidak bercampur dengan udara dingin", "Pipa biru/jingga: air dingin dan air panas dari/ke chiller", "Dibantu UPS dan genset agar listrik tidak putus"],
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
    // Praktikum: dikerjakan lewat laptop di ruang data center (konsol cloud simulasi).
    // "after" = nomor materi yang harus selesai dulu. Setiap langkah dicek otomatis
    // dari kondisi simulasi (s). Praktikum berurutan dan saling melanjutkan.
    practicums: [
      {
        title: "Sisi Penyedia: Menyalakan Data Center",
        after: 3,
        say: "Hari ini kalian jadi teknisi data center. Sebelum pelanggan bisa memakai cloud, penyedia harus menyalakan pendingin, jaringan, controller, lalu server. Buka laptop yang terpasang di rak CTRL-01.",
        intro: "Nyalakan data center dengan urutan yang benar. Perhatikan apa yang terjadi di ruangan setiap kali sebuah rak menyala.",
        steps: [
          { text: "Nyalakan kedua unit pendingin <b>CRAC-1</b> dan <b>CRAC-2</b>", where: ["dc"], check: (s) => s.dc["CRAC-1"] && s.dc["CRAC-2"] },
          { text: "Nyalakan switch spine <b>NET-01</b> lalu router border <b>NET-02</b>", where: ["dc"], check: (s) => s.dc["NET-01"] && s.dc["NET-02"] },
          { text: "Nyalakan rak controller <b>CTRL-01</b> (control plane & API)", where: ["dc"], check: (s) => s.dc["CTRL-01"] },
          { text: "Nyalakan semua rak compute <b>CMP-01–06</b> dan storage <b>STO-01–03</b>", where: ["dc"], check: (s) => ["CMP-01", "CMP-02", "CMP-03", "CMP-04", "CMP-05", "CMP-06", "STO-01", "STO-02", "STO-03"].every((r) => s.dc[r]) },
        ],
      },
      {
        title: "Kabel & Port: Redundansi Jaringan Fisik",
        after: 3,
        say: "Sekarang kita periksa kabelnya. Setiap rak punya dua kabel uplink ke dua switch spine. Coba cabut satu, lalu lihat apa yang terjadi. Klik rak, lalu pilih cabut pasang kabel.",
        intro: "Klik sebuah rak di ruangan, lalu <b>🔌 Cabut/pasang kabel</b> (atau tombol <b>🔌 Port</b> di menu Data Center laptop). Klik port berkabel untuk mencabut, klik port kosong lalu port tujuan untuk memasang. Konektor harus cocok: QSFP28 ke QSFP28, SFP ke SFP, RJ45 ke RJ45.",
        steps: [
          { text: "Di rak compute (mis. <b>CMP-03</b>), cabut <b>satu</b> kabel uplink switch leaf Arista (port <b>Et49</b> atau <b>Et50</b>). Rak tetap online lewat spine yang lain", where: ["dc"], check: (s) => !!s.flags.sawRedundancy },
          { text: "Cabut juga uplink yang tersisa. Rak itu terputus total: EC2 tidak bisa memakai host di dalamnya", where: ["dc"], check: (s) => !!s.flags.sawIsolation },
          { text: "Pasang kembali: <b>Et49 → SPINE-1</b> dan <b>Et50 → SPINE-2</b> (port <b>Eth1/…</b> mana saja yang kosong). Semua rak harus punya 2 uplink ke 2 spine", where: ["dc"], check: (s) => s.flags.sawIsolation && analyze(s.cables || [], s.dc).allRedundant },
          { text: "Di rak <b>NET-02</b>, sambungkan port <b>ISP-B</b> di panel ODF ke port SFP+ <b>xe-0/1/…</b> yang kosong di router Juniper MX204 agar internet punya jalur cadangan", where: ["dc"], check: (s) => !!peerMap(s.cables || []).get("NET-02.ODF:ISP-B")?.startsWith("NET-02.BR1:xe-") && analyze(s.cables || [], s.dc).internet },
        ],
      },
      {
        title: "IAM: Mengamankan Akun",
        after: 4,
        say: "Sekarang kalian berperan sebagai pelanggan cloud. Langkah pertama yang benar adalah mengamankan akun: aktifkan MFA dan buat user IAM.",
        intro: "Terapkan prinsip least privilege: akun root hanya untuk keadaan darurat, pekerjaan sehari-hari memakai user IAM.",
        steps: [
          { text: "Aktifkan <b>MFA</b> pada akun root", where: ["iam"], check: (s) => s.iam.rootMfa },
          { text: "Buat grup <b>developer</b> dengan policy <b>AmazonEC2FullAccess</b>", where: ["iam"], check: (s) => s.iam.groups.some((g) => g.name === "developer" && g.policies.includes("AmazonEC2FullAccess")) },
          { text: "Buat user <b>mahasiswa01</b> di grup developer", where: ["iam"], check: (s) => s.iam.users.some((u) => u.name === "mahasiswa01" && u.groups.includes("developer")) },
        ],
      },
      {
        title: "Membangun VPC",
        after: 5,
        say: "Mari kita buat jaringan pribadi di cloud. Perhatikan rak jaringan menyala saat VPC dan Internet Gateway dibuat.",
        intro: "Buat VPC dengan satu subnet publik yang bisa terhubung ke internet.",
        steps: [
          { text: "Buat VPC <b>vpc-lab</b> dengan CIDR <code>10.0.0.0/16</code>", where: ["vpc"], check: (s) => s.vpcs.some((v) => v.name === "vpc-lab" && v.cidr === "10.0.0.0/16") },
          { text: "Buat subnet <b>publik-a</b> <code>10.0.1.0/24</code> di <b>ap-southeast-3a</b>", where: ["vpc"], check: (s) => s.subnets.some((x) => x.name === "publik-a" && x.cidr === "10.0.1.0/24" && x.az === "ap-southeast-3a") },
          { text: "Buat dan pasang <b>Internet Gateway</b> ke vpc-lab", where: ["vpc"], check: (s) => s.vpcs.some((v) => v.name === "vpc-lab" && v.igw) },
          { text: "Tambah rute <code>0.0.0.0/0</code> ke Internet Gateway", where: ["vpc"], check: (s) => s.vpcs.some((v) => v.name === "vpc-lab" && v.igw && v.routes.some((r) => r.dest === "0.0.0.0/0" && r.target === v.igw)) },
        ],
      },
      {
        title: "Meluncurkan Instans EC2 Linux",
        after: 6,
        say: "Saatnya meluncurkan server pertama kalian. Lihat rak compute mana yang dipilih untuk menjalankan instans kalian.",
        intro: "Siapkan key pair dan security group, luncurkan instans Linux, lalu login lewat SSH.",
        steps: [
          { text: "Buat key pair <b>kunci-lab</b>", where: ["ec2", "keys"], check: (s) => s.keys.some((k) => k.name === "kunci-lab") },
          { text: "Buat security group <b>web-sg</b> di vpc-lab, izinkan <b>SSH 22 dari IP saya</b> dan <b>HTTP 80 dari 0.0.0.0/0</b>", where: ["ec2", "sg"], check: (s) => s.sgs.some((g) => g.name === "web-sg" && g.rules.some((r) => r.port === 22) && g.rules.some((r) => r.port === 80 && r.src === "0.0.0.0/0")) },
          { text: "Luncurkan <b>web-01</b>: Amazon Linux 2023, t2.micro, subnet publik-a, kunci-lab, web-sg", where: ["ec2", "launch"], check: (s) => s.instances.some((i) => i.name === "web-01" && i.state !== "terminated" && i.ami === "ami-0al2023" && i.key === "kunci-lab") },
          { text: "Tunggu status <b>running</b>, lalu <b>Hubungkan</b> lewat SSH", where: ["ec2", "instances"], check: (s) => !!s.flags.sshOk },
        ],
      },
      {
        title: "Web Server Apache & Elastic IP",
        after: 6,
        say: "Sekarang kita jadikan web-01 sebuah web server, lalu kita beri alamat IP yang tidak berubah.",
        intro: "Di terminal SSH: <code>sudo -i</code>, <code>yum install httpd -y</code>, <code>systemctl start httpd</code>, <code>systemctl enable httpd</code>. Boleh ganti halaman dengan <code>echo \"&lt;h1&gt;Halo&lt;/h1&gt;\" &gt; /var/www/html/index.html</code>.",
        steps: [
          { text: "Pasang Apache di web-01 (<code>yum install httpd -y</code> sebagai root)", where: ["terminal"], check: (s) => s.instances.some((i) => i.name === "web-01" && i.sys.httpd.installed) },
          { text: "Jalankan dan aktifkan Apache (<code>systemctl start httpd</code>, <code>systemctl enable httpd</code>)", where: ["terminal"], check: (s) => s.instances.some((i) => i.name === "web-01" && i.sys.httpd.running && i.sys.httpd.enabled) },
          { text: "Buka <b>http://IP-publik-web-01</b> di menu Browser", where: ["browser"], check: (s) => !!s.flags.webOk },
          { text: "Alokasikan <b>Elastic IP</b> dan kaitkan ke web-01", where: ["ec2", "eip"], check: (s) => s.instances.some((i) => i.name === "web-01" && i.eip) },
          { text: "<b>Stop</b> lalu <b>Start</b> web-01, pastikan IP-nya tetap", where: ["ec2", "instances"], check: (s) => !!s.flags.eipKept },
        ],
      },
      {
        title: "Penyimpanan: EBS & S3",
        after: 7,
        say: "Kita tambahkan disk ke server lewat EBS, lalu kita coba S3 untuk menyimpan dan menyajikan file langsung ke internet.",
        intro: "Di terminal: <code>lsblk</code>, <code>mkfs -t ext4 /dev/xvdf</code>, <code>mkdir /data</code>, <code>mount /dev/xvdf /data</code>, <code>df -h</code>.",
        steps: [
          { text: "Buat volume EBS <b>data-lab</b> 10 GiB di <b>ap-southeast-3a</b> dan pasang ke web-01", where: ["ec2", "vol"], check: (s) => s.volumes.some((v) => v.name === "data-lab" && v.attached && s.instances.find((i) => i.id === v.attached)?.name === "web-01") },
          { text: "Format dan <b>mount</b> volume ke <code>/data</code> lewat terminal", where: ["terminal"], check: (s) => s.instances.some((i) => i.name === "web-01" && i.disks.xvdf?.mount === "/data") },
          { text: "Buat bucket S3 (nama unik) dan unggah <b>index.html</b>", where: ["s3"], check: (s) => s.buckets.some((b) => b.objects.some((o) => o.key === "index.html")) },
          { text: "Aktifkan <b>static website hosting</b> dan akses publik, lalu buka situsnya", where: ["s3"], check: (s) => !!s.flags.s3Ok },
        ],
      },
      {
        title: "AMI, Auto Scaling & CloudWatch",
        after: 10,
        say: "Praktikum terakhir. Kita gandakan web server dengan AMI dan biarkan Auto Scaling menambah server sendiri saat pengunjung melonjak. Perhatikan rak compute!",
        intro: "Buat templat dari web-01, lalu buat kelompok server yang bisa membesar dan mengecil sendiri.",
        steps: [
          { text: "Buat AMI <b>ami-web</b> dari web-01", where: ["ec2", "ami"], check: (s) => s.amis.some((a) => a.name === "ami-web") },
          { text: "Buat Auto Scaling group dari ami-web: <b>min 1, diinginkan 2, maks 4</b>", where: ["asg"], check: (s) => !!s.asg && s.asg.min === 1 && s.asg.max === 4 },
          { text: "Buat alarm CloudWatch: <b>CPU &gt; 70%</b> tambah 1 instans", where: ["asg"], check: (s) => !!s.alarm && s.alarm.threshold === 70 },
          { text: "Simulasikan lonjakan pengunjung sampai Auto Scaling menambah instans", where: ["asg"], check: (s) => !!s.flags.scaledOut },
        ],
      },
    ],
    // Materi mengikuti urutan topik AWS Cloud Foundations / AWS Certified Cloud
    // Practitioner (CLF-C01), ditulis ulang dalam Bahasa Indonesia.
    // "rack" = rak yang disorot di ruang data center saat materi itu dibahas.
    modules: [
      {
        title: "Konsep Cloud Computing",
        rack: "overview",
        say:
          "Selamat datang di ruang data center virtual! Di kelas ini kita belajar cloud computing dengan contoh layanan Amazon Web Services, atau AWS. Semua layanan itu berjalan di ruangan seperti ini.",
        body: `
          <p><b>Cloud computing</b> adalah penyediaan sumber daya TI (server, penyimpanan, basis data, jaringan, aplikasi) <b>sesuai permintaan</b> lewat internet dengan harga <b>bayar sesuai pemakaian</b>.</p>
          <p>Model layanan:</p>
          <ul>
            <li><b>IaaS</b>: sewa server virtual, jaringan, disk (mis. Amazon EC2).</li>
            <li><b>PaaS</b>: unggah kode, platform yang mengurus server (mis. AWS Elastic Beanstalk).</li>
            <li><b>SaaS</b>: langsung pakai aplikasinya (mis. Gmail).</li>
          </ul>
          <p>Model penerapan: <b>cloud publik</b>, <b>on-premises</b> (private cloud), dan <b>hybrid</b>.</p>
          <p>Enam keunggulan cloud: biaya modal jadi biaya operasional, hemat skala besar, tidak perlu menebak kapasitas, lebih cepat dan gesit, tidak perlu mengurus data center sendiri, dan go global dalam hitungan menit.</p>`,
        quiz: {
          q: "Mahasiswa menyewa server virtual lalu memasang sendiri sistem operasi dan aplikasinya. Ini model layanan…",
          options: ["IaaS", "PaaS", "SaaS", "On-premises"],
          answer: 0,
        },
      },
      {
        title: "Ekonomi Cloud & Penagihan",
        rack: null,
        say:
          "Di cloud, kita membayar seperti listrik: sesuai pemakaian. Mari kita lihat cara AWS menghitung biaya dan cara menghematnya.",
        body: `
          <p>Tiga hal yang ditagih di cloud: <b>compute</b> (per jam/detik), <b>storage</b> (per GB), dan <b>transfer data keluar</b> (data masuk gratis).</p>
          <p>Cara membayar EC2:</p>
          <ul>
            <li><b>On-Demand</b>: bayar per detik/jam, tanpa kontrak.</li>
            <li><b>Reserved Instance / Savings Plans</b>: komitmen 1 atau 3 tahun, hemat hingga ±72%.</li>
            <li><b>Spot Instance</b>: kapasitas sisa, sangat murah tetapi bisa dihentikan kapan saja.</li>
          </ul>
          <p><b>TCO</b> (Total Cost of Ownership) membandingkan biaya total data center sendiri dengan cloud. <b>AWS Pricing Calculator</b> dipakai untuk memperkirakan biaya, dan <b>Free Tier</b> memberi kuota gratis untuk belajar.</p>
          <p>Beberapa layanan tidak dikenai biaya sendiri, mis. <b>VPC</b>, <b>IAM</b>, dan <b>Auto Scaling</b>; yang dibayar adalah sumber daya yang dibuatnya.</p>`,
        quiz: {
          q: "Proses analisis data yang boleh terhenti di tengah jalan dan ingin semurah mungkin, paling cocok memakai…",
          options: ["On-Demand", "Reserved Instance 3 tahun", "Spot Instance", "Dedicated Host"],
          answer: 2,
        },
      },
      {
        title: "Infrastruktur Global AWS",
        rack: "support",
        say:
          "Ruangan tempat kita berdiri adalah satu data center. Beberapa data center membentuk Availability Zone, dan beberapa Availability Zone membentuk satu Region.",
        body: `
          <p>Infrastruktur AWS tersusun bertingkat:</p>
          <ol>
            <li><b>Data center</b>: gedung berisi ribuan server, seperti ruangan ini.</li>
            <li><b>Availability Zone (AZ)</b>: satu atau lebih data center dengan listrik, pendingin, dan jaringan terpisah. Contoh: <code>ap-southeast-3a</code>.</li>
            <li><b>Region</b>: wilayah geografis berisi minimal 3 AZ yang saling terhubung jaringan cepat. Contoh: <code>ap-southeast-3</code> (Jakarta).</li>
            <li><b>Edge location</b>: titik cache dekat pengguna untuk CloudFront dan Route 53.</li>
          </ol>
          <p>Memilih Region mempertimbangkan: aturan data (kedaulatan data), jarak ke pengguna (latensi), layanan yang tersedia, dan harga.</p>
          <p>Aplikasi yang tahan gangguan dijalankan di <b>beberapa AZ</b>, sehingga tetap hidup bila satu data center padam.</p>`,
        quiz: {
          q: "Agar aplikasi tetap berjalan saat satu data center padam, server sebaiknya disebar ke…",
          options: ["Beberapa Availability Zone", "Satu rak yang sama", "Beberapa edge location", "Satu subnet privat"],
          answer: 0,
        },
      },
      {
        title: "Keamanan Cloud & IAM",
        rack: "controller",
        say:
          "Keamanan di cloud adalah tanggung jawab bersama. AWS menjaga ruangan dan perangkat keras ini, sedangkan kita menjaga data dan akun kita sendiri.",
        body: `
          <p><b>Shared Responsibility Model</b>:</p>
          <ul>
            <li><b>AWS</b> bertanggung jawab atas keamanan <i>dari</i> cloud: gedung data center, server, jaringan fisik, hypervisor.</li>
            <li><b>Pelanggan</b> bertanggung jawab atas keamanan <i>di dalam</i> cloud: data, akun, sistem operasi EC2, security group, enkripsi.</li>
          </ul>
          <p><b>IAM</b> (Identity and Access Management) mengatur siapa boleh melakukan apa:</p>
          <ul>
            <li><b>User</b>: orang atau aplikasi. <b>Group</b>: kumpulan user. <b>Role</b>: hak sementara untuk layanan.</li>
            <li><b>Policy</b>: dokumen JSON berisi izin. Terapkan <b>least privilege</b>: beri hak seminimal mungkin.</li>
          </ul>
          <p>Akun <b>root</b> jangan dipakai sehari-hari; aktifkan <b>MFA</b> dan buat user IAM untuk bekerja.</p>`,
        quiz: {
          q: "Siapa yang bertanggung jawab memperbarui sistem operasi di dalam instans EC2?",
          options: ["AWS", "Pelanggan", "Penyedia listrik", "Tidak ada"],
          answer: 1,
        },
      },
      {
        title: "Jaringan: VPC & Security Group",
        rack: "network",
        say:
          "Rak oranye ini menghubungkan semua rak dan menjadi pintu ke internet. Di AWS, kita membuat jaringan pribadi sendiri di atasnya, namanya VPC.",
        body: `
          <p><b>Amazon VPC</b> (Virtual Private Cloud) adalah jaringan pribadi milikmu di dalam AWS, dengan rentang IP sendiri, mis. <code>10.0.0.0/16</code>.</p>
          <ul>
            <li><b>Subnet</b>: potongan VPC di satu AZ. <b>Subnet publik</b> punya rute ke internet, <b>subnet privat</b> tidak.</li>
            <li><b>Internet Gateway (IGW)</b>: pintu VPC ke internet.</li>
            <li><b>Route table</b>: aturan arah lalu lintas, mis. <code>0.0.0.0/0 → igw</code>.</li>
            <li><b>Security group</b>: firewall per instans, <i>stateful</i>, hanya aturan izin.</li>
            <li><b>Network ACL</b>: firewall per subnet, <i>stateless</i>, ada aturan izin dan tolak.</li>
          </ul>
          <p>Layanan pendukung: <b>Route 53</b> (DNS) dan <b>CloudFront</b> (CDN di edge location).</p>`,
        quiz: {
          q: "Komponen yang membuat sebuah subnet bisa terhubung ke internet adalah…",
          options: ["Internet Gateway + route 0.0.0.0/0", "Network ACL saja", "Volume EBS", "IAM role"],
          answer: 0,
        },
      },
      {
        title: "Compute: Amazon EC2",
        rack: "compute",
        say:
          "Ini rak compute. Setiap kali kalian meluncurkan instans EC2, hypervisor di salah satu server ini menyalakan sebuah mesin virtual untuk kalian.",
        body: `
          <p><b>Amazon EC2</b> menyediakan server virtual yang disebut <b>instans</b>. Saat meluncurkan instans, kita memilih:</p>
          <ol>
            <li><b>AMI</b> (Amazon Machine Image): templat OS, mis. Amazon Linux atau Windows Server.</li>
            <li><b>Tipe instans</b>: ukuran CPU/RAM, mis. <code>t2.micro</code> (1 vCPU, 1 GB).</li>
            <li><b>Jaringan</b>: VPC dan subnet, serta <b>security group</b>.</li>
            <li><b>Key pair</b>: kunci publik/privat (.pem) untuk login SSH.</li>
          </ol>
          <p>IP publik biasa berubah saat instans di-<i>stop</i> lalu di-<i>start</i>. <b>Elastic IP</b> adalah IP publik statis yang tetap melekat.</p>
          <p>Pilihan compute lain: <b>Lambda</b> (serverless, bayar per eksekusi), <b>Elastic Beanstalk</b> (PaaS), <b>ECS/EKS</b> (container).</p>`,
        quiz: {
          q: "Agar alamat IP publik server web tidak berubah setelah instans di-stop dan di-start, gunakan…",
          options: ["Key pair", "Elastic IP", "Security group", "AMI"],
          answer: 1,
        },
      },
      {
        title: "Storage: EBS, S3, EFS",
        rack: "storage",
        say:
          "Rak hijau ini menyimpan data. Di AWS ada beberapa jenis penyimpanan, dan masing-masing cocok untuk kebutuhan yang berbeda.",
        body: `
          <ul>
            <li><b>Amazon EBS</b>: <i>block storage</i>, seperti hard disk untuk satu instans EC2. Harus berada di <b>AZ yang sama</b> dengan instansnya. Bisa dibuat <b>snapshot</b>.</li>
            <li><b>Amazon S3</b>: <i>object storage</i>. File disimpan sebagai objek di dalam <b>bucket</b>, diakses lewat URL, daya tahan 99,999999999%. Bisa untuk hosting website statis.</li>
            <li><b>Kelas S3</b>: Standard, Intelligent-Tiering, Standard-IA, dan <b>Glacier</b> untuk arsip jangka panjang yang murah.</li>
            <li><b>Amazon EFS</b>: <i>file storage</i> bersama yang bisa dipasang ke banyak instans Linux sekaligus.</li>
          </ul>
          <p>Volume EBS baru harus di-<b>format</b> dan di-<b>mount</b> dulu di dalam sistem operasi sebelum bisa dipakai.</p>`,
        quiz: {
          q: "Volume EBS tidak bisa dipasang ke sebuah instans. Penyebab paling mungkin adalah…",
          options: ["Volume dan instans berbeda Availability Zone", "Bucket S3 belum dibuat", "Instans memakai Elastic IP", "IAM user belum punya MFA"],
          answer: 0,
        },
      },
      {
        title: "Database di Cloud",
        rack: "storage",
        say:
          "Data aplikasi biasanya disimpan di database. AWS menyediakan database terkelola, jadi kita tidak perlu memasang dan merawat server database sendiri.",
        body: `
          <ul>
            <li><b>Amazon RDS</b>: database relasional terkelola (MySQL, PostgreSQL, MariaDB, Oracle, SQL Server). AWS mengurus backup, patch, dan <b>Multi-AZ</b> untuk cadangan otomatis di AZ lain.</li>
            <li><b>Amazon Aurora</b>: database relasional buatan AWS yang kompatibel MySQL/PostgreSQL dan lebih cepat.</li>
            <li><b>Amazon DynamoDB</b>: database NoSQL key-value, sangat cepat dan serverless.</li>
            <li><b>Amazon Redshift</b>: data warehouse untuk analisis data dalam jumlah besar.</li>
          </ul>
          <p>Pilih <b>relasional</b> bila data berbentuk tabel yang saling berelasi (mis. KRS mahasiswa), dan <b>NoSQL</b> bila butuh skala sangat besar dengan struktur fleksibel (mis. keranjang belanja).</p>`,
        quiz: {
          q: "Database relasional MySQL yang backup dan patch-nya diurus AWS adalah…",
          options: ["Amazon RDS", "Amazon S3", "Amazon DynamoDB", "Amazon EFS"],
          answer: 0,
        },
      },
      {
        title: "Arsitektur Cloud yang Baik",
        rack: "flow",
        say:
          "Ikuti bola cahaya kuning. Arsitektur yang baik memastikan permintaan pengguna selalu sampai, aman, cepat, dan hemat biaya.",
        body: `
          <p><b>AWS Well-Architected Framework</b> punya enam pilar:</p>
          <ol>
            <li><b>Operational Excellence</b>: otomasi dan perbaikan berkelanjutan.</li>
            <li><b>Security</b>: lindungi data dan akses di setiap lapisan.</li>
            <li><b>Reliability</b>: pulih dari gangguan, sebar ke beberapa AZ.</li>
            <li><b>Performance Efficiency</b>: pilih sumber daya yang tepat.</li>
            <li><b>Cost Optimization</b>: hindari biaya yang tidak perlu.</li>
            <li><b>Sustainability</b>: kurangi dampak lingkungan.</li>
          </ol>
          <p>Prinsip penting: hindari <b>single point of failure</b>, rancang agar <b>elastis</b>, dan anggap semua komponen bisa gagal.</p>`,
        quiz: {
          q: "Menjalankan server di dua Availability Zone agar tidak ada single point of failure termasuk pilar…",
          options: ["Reliability", "Cost Optimization", "Sustainability", "Operational Excellence"],
          answer: 0,
        },
      },
      {
        title: "Auto Scaling & Monitoring",
        rack: "compute",
        say:
          "Materi terakhir. Saat pengunjung website melonjak, Auto Scaling menambah server secara otomatis di rak compute ini, lalu menguranginya lagi saat sepi.",
        body: `
          <ul>
            <li><b>Elastic Load Balancing (ELB)</b>: membagi lalu lintas ke beberapa instans, bisa lintas AZ. Jenisnya Application, Network, dan Gateway Load Balancer.</li>
            <li><b>Amazon CloudWatch</b>: memantau metrik (mis. CPU), menyimpan log, dan membuat <b>alarm</b> bila melewati ambang.</li>
            <li><b>Amazon EC2 Auto Scaling</b>: kelompok instans (<b>Auto Scaling group</b>) dengan kapasitas minimum, diinginkan, dan maksimum.</li>
          </ul>
          <p><b>Scale out</b> = menambah instans, <b>scale in</b> = mengurangi instans. Contoh: alarm CloudWatch "CPU di atas 70%" memicu Auto Scaling menambah satu instans dari AMI yang sama.</p>`,
        quiz: {
          q: "Layanan yang memantau CPU instans dan membunyikan alarm saat melewati 70% adalah…",
          options: ["Amazon CloudWatch", "AWS IAM", "Amazon S3", "Amazon Route 53"],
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
