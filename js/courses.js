import { analyze, peerMap } from "./hardware.js";
// Data mata kuliah. Untuk menambah mata kuliah baru, salin satu objek di bawah
// lalu ganti isinya. Setiap materi punya: judul, ringkasan (diucapkan guru),
// isi (HTML sederhana), dan kuis singkat. Materi berikutnya terbuka setelah
// kuis materi sebelumnya dijawab benar.


// ---------- Bantuan pengecekan praktikum Jaringan Komputer ----------
// s = status simulator jaringan, s.$ = API simulator (lihat js/netsim.js)
const linkBetween = (s, a, b, cable) => s.links.find((l) => ((l.a.dev === a && l.b.dev === b) || (l.a.dev === b && l.b.dev === a)) && (!cable || l.cable === cable) && s.$.cableOk(l));
const linked = (s, a, b, cable) => !!linkBetween(s, a, b, cable);
const linkedPort = (s, a, pa, b, pb) => s.links.some((l) => s.$.cableOk(l) && [[l.a, l.b], [l.b, l.a]].some(([x, y]) => x.dev === a && x.port === pa && y.dev === b && (!pb || y.port === pb)));
const pcIp = (s, pc, ip) => s.devices[pc].ip === ip && s.devices[pc].mask === "255.255.255.0";
const ifIp = (s, d, i, ip, mask) => s.devices[d].ifaces[i]?.ip === ip && s.devices[d].ifaces[i]?.mask === mask;
const ifUp = (s, d, i, ip, mask) => ifIp(s, d, i, ip, mask) && s.$.portState(d, i) === "up";
const hasRoute = (s, r, net, type) => s.$.routes(r).some((x) => x.net === net && x.type[0] === type);
const pcVlan = (s, pc) => { const p = s.$.peerOf(pc, "Fa0"); const i = p && s.devices[p.dev].ifaces[p.port]; return i && i.mode !== "trunk" ? i.vlan : null; };
const sub = (s, name, vlan, ip) => { const i = s.devices.R1.ifaces[name]; return !!i && i.encap === vlan && i.ip === ip && i.mask === "255.255.255.0" && !i.shutdown; };

// Teks langkah praktikum jaringan: perintah ditulis lengkap satu per baris, diikuti artinya
const cmd = (...lines) => "<br>" + lines.map((l) => `<code>${l}</code>`).join("<br>");
const why = (t) => `<br><small>💡 ${t}</small>`;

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
        videos: [
          { id: "Omm7SUrwGys", title: "1.1 Pengenalan Cloud Computing", len: "1:29" },
          { id: "bS15oyaZZwg", title: "1.3 Memilih Layanan Cloud", len: "1:04" },
        ],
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
        videos: [
          { id: "NSmIBQT0Kvo", title: "1.2 Menghitung Biaya Sewa Server", len: "1:15" },
        ],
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
        videos: [
          { id: "Ykie8IjMbiQ", title: "3.1 Arsitektur dan Infrastruktur Cloud", len: "1:34" },
          { id: "fHkoSLXfa5w", title: "3.2 Menghitung PUE dan Beban Jaringan", len: "1:12" },
        ],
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
        videos: [
          { id: "PH-035U6kxg", title: "3.4 Enkripsi Data", len: "0:59" },
        ],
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
        videos: [
          { id: "wnPlg20xOjU", title: "3.3 Jaringan dan Keamanan Cloud", len: "1:35" },
        ],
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
        videos: [
          { id: "3C4nUvXe4uw", title: "2.1 Virtualisasi dan Kontainer", len: "1:42" },
          { id: "__GwAlDcIUc", title: "2.2 Menghitung VM dan Kontainer", len: "1:06" },
          { id: "9iggOgmUwVM", title: "2.3 Docker Langkah demi Langkah", len: "0:55" },
          { id: "Ep46lc2XBnk", title: "7.1 Kubernetes", len: "1:22" },
          { id: "9ctUvEZxick", title: "7.2 Menghitung Pod dan etcd", len: "0:54" },
          { id: "oq8Vf5VcWsI", title: "7.3 Deployment dan Service", len: "0:56" },
          { id: "DTIyyYn2ttE", title: "10.1 Serverless dan Cloud-Native", len: "1:44" },
          { id: "Hc7cDAqmfzE", title: "10.2 Menghitung Salinan dan Biaya Fungsi", len: "1:10" },
          { id: "QHiKLGSsFMA", title: "10.3 Menulis Fungsi Pertama", len: "0:59" },
        ],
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
        videos: [
          { id: "soPMYYqBvU0", title: "4.1 Penyimpanan Cloud", len: "1:30" },
          { id: "4D9iGOEZGqM", title: "4.2 Menghitung Blok, Salinan, dan Biaya", len: "1:11" },
        ],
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
        videos: [
          { id: "weC53SOjF68", title: "5.1 Basis Data Cloud", len: "2:02" },
          { id: "bl-YSDVbqOw", title: "5.2 Menghitung Kuorum dan Pemindahan Data", len: "1:06" },
          { id: "qv7Ali6raP0", title: "6.1 Pemrosesan Big Data", len: "1:26" },
          { id: "WkFAWwhUjEo", title: "6.2 Menghitung Waktu Proses", len: "1:10" },
          { id: "glcea9iyr74", title: "6.3 Bagian Spark", len: "0:58" },
          { id: "TbQVNi8mViQ", title: "9.1 Big Data dan Analitik", len: "1:33" },
          { id: "afc4BVAjtIw", title: "9.2 Menghitung Jumlah Data", len: "1:17" },
          { id: "ljKG1tfBWhI", title: "9.3 Membersihkan dan Menyimpan Data", len: "0:59" },
        ],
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
        videos: [
          { id: "ExxLA1hjOX8", title: "11.1 Kinerja, Ketersediaan, dan Keandalan", len: "1:42" },
          { id: "ReZOZgPIg6g", title: "11.2 Menghitung Ketersediaan", len: "1:43" },
        ],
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
        videos: [
          { id: "Gf27xrFUDsk", title: "11.3 Kenapa Layanan Jadi Lambat", len: "1:26" },
          { id: "TydzvYIjRXI", title: "11.4 Penjadwalan dan Autoscaling", len: "1:30" },
        ],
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
  {
    id: "jaringan-komputer",
    title: "Jaringan Komputer",
    code: "JK302",
    teacher: "Bu Arisa",
    color: "#0369a1",
    // Ruang 3D: kelas dengan rak router/switch dan meja praktik (simulator jaringan di laptop)
    room: "netlab",
    description:
      "Belajar jaringan komputer dari kabel sampai routing, lalu praktik merangkai kabel dan mengonfigurasi router & switch ala Cisco lewat laptop di lab jaringan.",
    resetText: "Semua kabel dicabut, WiFi diputus, dan semua konfigurasi PC, laptop, switch, router, serta access point kembali ke kondisi pabrik.",
    // Praktikum: dikerjakan di Simulator Jaringan (laptop di meja praktik). Urutan lab
    // mengikuti alur CCNA dasar. Pengecekan otomatis memakai s.$ (API simulator).
    practicums: [
      {
        title: "Merangkai LAN Sederhana",
        after: 2,
        say: "Praktikum pertama: merangkai jaringan lokal. Sambungkan dua PC ke switch dengan kabel yang tepat, beri alamat IP, lalu uji dengan ping. Buka laptop di meja praktik.",
        intro: "Rangkai LAN dengan satu switch dan dua PC. Pilih jenis kabel di toolbar, klik perangkat pertama lalu pilih port, kemudian klik perangkat kedua.",
        steps: [
          { text: `Pilih kabel <b>Straight-through</b> di toolbar, lalu sambungkan <b>PC1 Fa0 → SW1 Fa0/1</b> dan <b>PC2 Fa0 → SW1 Fa0/2</b>.${why("PC dan switch adalah perangkat berbeda jenis, jadi memakai kabel UTP straight-through (T568B di kedua ujung).")}`, check: (s) => linked(s, "PC1", "SW1") && linked(s, "PC2", "SW1") },
          { text: `Klik <b>PC1</b> → tab <b>Desktop</b> → <b>IP Configuration</b> → pilih Static, isi IPv4 Address <code>192.168.1.10</code> dan Subnet Mask <code>255.255.255.0</code>. Ulangi untuk <b>PC2</b> dengan <code>192.168.1.11</code>.${why("Dua PC hanya bisa saling bicara langsung bila berada di jaringan yang sama (192.168.1.x dengan mask yang sama).")}`, dev: "PC1", tab: "ip", check: (s) => pcIp(s, "PC1", "192.168.1.10") && pcIp(s, "PC2", "192.168.1.11") },
          { text: `Buka <b>PC1</b> → Desktop → <b>Command Prompt</b>, ketik:${cmd("ping 192.168.1.11")}${why("ping mengirim paket ICMP. Bila muncul Reply from 192.168.1.11, kabel dan IP sudah benar.")}`, dev: "PC1", tab: "cmd", check: (s) => s.$.pinged("PC1", "192.168.1.11") },
        ],
      },
      {
        title: "Konfigurasi Dasar Router",
        after: 5,
        say: "Sekarang kita mengonfigurasi router lewat CLI. Ingat urutannya: enable, configure terminal, lalu konfigurasi, dan jangan lupa disimpan.",
        intro: "Hubungkan router R1 ke LAN, lalu konfigurasi dasar: nama, password, alamat IP interface, dan simpan konfigurasi.",
        steps: [
          { text: `Pilih kabel <b>Console</b>, sambungkan <b>PC1 RS232</b> ke port <b>Console R1</b>.${why("Router baru belum punya IP, jadi admin mengaksesnya pertama kali lewat kabel console biru muda.")}`, check: (s) => linked(s, "PC1", "R1", "console") },
          { text: `Pilih kabel <b>Straight-through</b>, sambungkan <b>R1 Gi0/0 → SW1 Fa0/24</b>.${why("Router dan switch berbeda jenis, jadi memakai straight-through.")}`, check: (s) => linkedPort(s, "R1", "Gi0/0", "SW1") },
          { text: `Klik <b>R1</b> (tab CLI), lalu ketik baris per baris:${cmd("enable", "configure terminal", "hostname R1", "enable secret kelas123", "line console 0", "password cisco123", "login", "end")}${why("hostname memberi nama router; enable secret membuat password (terenkripsi) untuk masuk mode admin; password + login di line console 0 membuat akses lewat kabel console wajib memakai password. Password boleh diganti.")}`, dev: "R1", check: (s) => { const d = s.devices.R1; return d.hostname === "R1" && !!d.enableSecret && !!d.consolePassword && d.consoleLogin; } },
          { text: `Masih di CLI R1, beri alamat pada port yang menuju SW1:${cmd("configure terminal", "interface g0/0", "ip address 192.168.1.1 255.255.255.0", "no shutdown", "end")}${why("Port router mati secara bawaan. no shutdown menyalakannya, dan 192.168.1.1 akan menjadi gateway bagi PC di LAN ini.")}`, dev: "R1", check: (s) => ifIp(s, "R1", "Gi0/0", "192.168.1.1", "255.255.255.0") && !s.devices.R1.ifaces["Gi0/0"].shutdown },
          { text: `Di IP Configuration <b>PC1</b> dan <b>PC2</b>, isi Default Gateway <code>192.168.1.1</code>. Lalu dari Command Prompt PC1:${cmd("ping 192.168.1.1")}${why("Default gateway adalah pintu keluar PC menuju jaringan lain, yaitu alamat router.")}`, dev: "PC1", tab: "ip", check: (s) => s.devices.PC1.gw === "192.168.1.1" && s.devices.PC2.gw === "192.168.1.1" && s.$.pinged("PC1", "192.168.1.1") },
          { text: `Simpan konfigurasi R1 (tekan Enter saat ditanya nama file):${cmd("copy running-config startup-config")}${why("running-config hanya ada di RAM dan hilang saat router mati. Perintah ini menyalinnya ke NVRAM.")}`, dev: "R1", check: (s) => s.$.isSaved("R1") },
        ],
      },
      {
        title: "Remote Akses: Telnet & SSH",
        after: 5,
        say: "Admin jaringan jarang datang ke ruang server. Mereka masuk ke router dari jauh lewat Telnet atau SSH. SSH lebih aman karena terenkripsi.",
        intro: "Siapkan akses jarak jauh ke R1. Mulai dengan Telnet, lalu ganti ke SSH yang terenkripsi.",
        steps: [
          { text: `Di CLI R1, siapkan akses jarak jauh:${cmd("configure terminal", "line vty 0 4", "password remote123", "login", "end")}${why("VTY adalah jalur login lewat jaringan (Telnet/SSH). 0 4 berarti 5 sesi sekaligus.")}`, dev: "R1", check: (s) => !!s.devices.R1.vtyPassword || s.devices.R1.vtyLogin === "local" },
          { text: `Dari Command Prompt <b>PC2</b>:${cmd("telnet 192.168.1.1")}lalu masukkan password VTY sampai muncul prompt <code>R1&gt;</code>. Ketik <code>exit</code> untuk keluar.${why("Telnet mengirim semua data, termasuk password, tanpa enkripsi.")}`, dev: "PC2", tab: "cmd", check: (s) => s.$.did("telnet", "PC2", "192.168.1.1") },
          { text: `Ganti Telnet dengan SSH yang terenkripsi. Di CLI R1:${cmd("configure terminal", "ip domain-name lab.local", "username admin secret rahasia123", "crypto key generate rsa", "1024", "line vty 0 4", "login local", "transport input ssh", "end")}${why("SSH butuh nama domain dan kunci RSA. login local memakai akun username; transport input ssh menolak Telnet.")}`, dev: "R1", check: (s) => { const d = s.devices.R1; return d.rsa && Object.keys(d.users).length > 0 && d.vtyLogin === "local" && d.vtyTransport === "ssh"; } },
          { text: `Dari Command Prompt <b>PC1</b>:${cmd("ssh -l admin 192.168.1.1")}lalu masukkan password akun admin.${why("-l admin artinya login sebagai user admin.")}`, dev: "PC1", tab: "cmd", check: (s) => s.$.did("ssh", "PC1", "192.168.1.1") },
          { text: `Simpan konfigurasi R1:${cmd("copy running-config startup-config")}`, dev: "R1", check: (s) => s.$.isSaved("R1") },
        ],
      },
      {
        title: "Routing Statis",
        after: 6,
        say: "Router hanya tahu jaringan yang terhubung langsung. Untuk jaringan lain, kita harus memberi tahu jalannya. Itulah routing statis.",
        intro: "Tambahkan jaringan kedua (LAN2 = 192.168.2.0/24) di belakang R2, sambungkan R1–R2 lewat kabel serial, lalu buat rute statis di kedua router.",
        steps: [
          { text: `Pasang kabel: <b>Serial</b> R1 Se0/0/0 → R2 Se0/0/0; <b>Straight-through</b> R2 Gi0/0 → SW2 Fa0/24; <b>Straight-through</b> PC3 Fa0 → SW2 Fa0/1.${why("Kabel serial (Smart Serial – V.35) mensimulasikan link WAN antar kota.")}`, check: (s) => linkedPort(s, "R1", "Se0/0/0", "R2", "Se0/0/0") && linkedPort(s, "R2", "Gi0/0", "SW2") && linked(s, "PC3", "SW2") },
          { text: `Beri IP link serial. Di R1:${cmd("configure terminal", "interface s0/0/0", "ip address 10.0.0.1 255.255.255.252", "no shutdown", "end")}Di R2 (masuk dulu dengan <code>enable</code>):${cmd("configure terminal", "interface s0/0/0", "ip address 10.0.0.2 255.255.255.252", "no shutdown", "end")}${why("Mask /30 (255.255.255.252) hanya punya 2 alamat host, pas untuk link antar dua router.")}`, dev: "R2", check: (s) => ifUp(s, "R1", "Se0/0/0", "10.0.0.1", "255.255.255.252") && ifUp(s, "R2", "Se0/0/0", "10.0.0.2", "255.255.255.252") },
          { text: `Di R2:${cmd("configure terminal", "interface g0/0", "ip address 192.168.2.1 255.255.255.0", "no shutdown", "end")}Lalu PC3: IP <code>192.168.2.10</code>, mask <code>255.255.255.0</code>, gateway <code>192.168.2.1</code>.`, dev: "PC3", tab: "ip", check: (s) => ifUp(s, "R2", "Gi0/0", "192.168.2.1", "255.255.255.0") && pcIp(s, "PC3", "192.168.2.10") && s.devices.PC3.gw === "192.168.2.1" },
          { text: `Ajari kedua router jalan ke LAN seberang. Di R1:${cmd("configure terminal", "ip route 192.168.2.0 255.255.255.0 10.0.0.2", "end")}Di R2:${cmd("configure terminal", "ip route 192.168.1.0 255.255.255.0 10.0.0.1", "end")}${why("Format: ip route [jaringan tujuan] [mask] [next hop]. Cek hasilnya dengan show ip route (rute bertanda S).")}`, dev: "R1", check: (s) => hasRoute(s, "R1", "192.168.2.0", "S") && hasRoute(s, "R2", "192.168.1.0", "S") },
          { text: `Dari Command Prompt PC1:${cmd("ping 192.168.2.10", "tracert 192.168.2.10")}${why("tracert memperlihatkan router yang dilewati paket: 192.168.1.1 lalu 10.0.0.2.")}`, dev: "PC1", tab: "cmd", check: (s) => s.$.pinged("PC1", "192.168.2.10") },
        ],
      },
      {
        title: "Routing Dinamis OSPF",
        after: 6,
        say: "Bayangkan ratusan router. Menulis rute statis satu per satu tidak mungkin. Dengan OSPF, router saling berkenalan dan bertukar informasi rute secara otomatis.",
        intro: "Tambahkan R3 dengan LAN3 (192.168.3.0/24, PC4 langsung ke router). Ganti rute statis dengan OSPF area 0 di ketiga router.",
        steps: [
          { text: `Pasang <b>Serial</b> R2 Se0/0/1 → R3 Se0/0/0, dan <b>Crossover</b> PC4 Fa0 → R3 Gi0/0.${why("PC langsung ke router memakai crossover karena keduanya sama-sama perangkat ujung (bukan switch).")}`, check: (s) => linkedPort(s, "R2", "Se0/0/1", "R3", "Se0/0/0") && linkedPort(s, "R3", "Gi0/0", "PC4") },
          { text: `Di R2:${cmd("configure terminal", "interface s0/0/1", "ip address 10.0.0.5 255.255.255.252", "no shutdown", "end")}Di R3:${cmd("enable", "configure terminal", "interface s0/0/0", "ip address 10.0.0.6 255.255.255.252", "no shutdown", "interface g0/0", "ip address 192.168.3.1 255.255.255.0", "no shutdown", "end")}PC4: IP <code>192.168.3.10</code>, mask <code>255.255.255.0</code>, gateway <code>192.168.3.1</code>.`, dev: "R3", check: (s) => ifUp(s, "R2", "Se0/0/1", "10.0.0.5", "255.255.255.252") && ifUp(s, "R3", "Se0/0/0", "10.0.0.6", "255.255.255.252") && ifUp(s, "R3", "Gi0/0", "192.168.3.1", "255.255.255.0") && pcIp(s, "PC4", "192.168.3.10") && s.devices.PC4.gw === "192.168.3.1" },
          { text: `Hapus rute statis agar routing diambil alih OSPF. Di R1:${cmd("configure terminal", "no ip route 192.168.2.0 255.255.255.0 10.0.0.2", "end")}Di R2:${cmd("configure terminal", "no ip route 192.168.1.0 255.255.255.0 10.0.0.1", "end")}${why("Awalan no membatalkan perintah konfigurasi.")}`, dev: "R1", check: (s) => !s.devices.R1.routes.length && !s.devices.R2.routes.length },
          { text: `Aktifkan OSPF. Di R1:${cmd("configure terminal", "router ospf 1", "network 192.168.1.0 0.0.0.255 area 0", "network 10.0.0.0 0.0.0.3 area 0", "end")}Di R2:${cmd("configure terminal", "router ospf 1", "network 192.168.2.0 0.0.0.255 area 0", "network 10.0.0.0 0.0.0.3 area 0", "network 10.0.0.4 0.0.0.3 area 0", "end")}Di R3:${cmd("configure terminal", "router ospf 1", "network 192.168.3.0 0.0.0.255 area 0", "network 10.0.0.4 0.0.0.3 area 0", "end")}Cek di R2: <code>show ip ospf neighbor</code>.${why("network [alamat] [wildcard] area 0 mengiklankan jaringan itu ke tetangga OSPF. Wildcard adalah kebalikan mask: 0.0.0.255 untuk /24, 0.0.0.3 untuk /30.")}`, dev: "R2", check: (s) => s.$.neighbors("R2", "ospf").length >= 2 && hasRoute(s, "R1", "192.168.3.0", "O") && hasRoute(s, "R3", "192.168.1.0", "O") },
          { text: `Dari Command Prompt PC1:${cmd("ping 192.168.3.10")}${why("Rute ke 192.168.3.0 dipelajari otomatis lewat OSPF (tanda O di show ip route).")}`, dev: "PC1", tab: "cmd", check: (s) => s.$.pinged("PC1", "192.168.3.10") },
        ],
      },
      {
        title: "VLAN & Trunk",
        after: 7,
        say: "Satu switch bisa dibagi menjadi beberapa jaringan terpisah dengan VLAN. Hari ini kita memisahkan jaringan staf dan tamu.",
        intro: "Buat VLAN 10 (STAFF, 192.168.10.0/24) dan VLAN 20 (TAMU, 192.168.20.0/24) di SW1 dan SW2, lalu hubungkan kedua switch dengan trunk. PC4 dipindah dari R3 ke SW2.",
        steps: [
          { text: `Di CLI <b>SW1</b>, lalu ulangi di <b>SW2</b>:${cmd("enable", "configure terminal", "vlan 10", "name STAFF", "vlan 20", "name TAMU", "end")}${why("VLAN memecah satu switch fisik menjadi beberapa jaringan terpisah.")}`, dev: "SW1", check: (s) => ["SW1", "SW2"].every((sw) => s.devices[sw].vlans[10] && s.devices[sw].vlans[20]) },
          { text: `Dengan ✂️ Cabut lepaskan kabel PC4 dari R3, lalu pasang <b>Straight-through</b> PC4 Fa0 → SW2 Fa0/2. Pastikan PC1 (Fa0/1), PC2 (Fa0/2) di SW1 dan PC3 (Fa0/1) di SW2.`, check: (s) => linked(s, "PC1", "SW1") && linked(s, "PC2", "SW1") && linked(s, "PC3", "SW2") && linked(s, "PC4", "SW2") },
          { text: `Masukkan port ke VLAN. Di SW1 dan juga di SW2 (port Fa0/1 = PC1/PC3, Fa0/2 = PC2/PC4):${cmd("configure terminal", "interface f0/1", "switchport mode access", "switchport access vlan 10", "interface f0/2", "switchport mode access", "switchport access vlan 20", "end")}${why("Port akses hanya membawa satu VLAN, cocok untuk port yang ke PC. Cek dengan show vlan brief.")}`, dev: "SW1", check: (s) => pcVlan(s, "PC1") === 10 && pcVlan(s, "PC3") === 10 && pcVlan(s, "PC2") === 20 && pcVlan(s, "PC4") === 20 },
          { text: `Pasang <b>Crossover</b> SW1 Gi0/1 → SW2 Gi0/1, lalu di SW1 dan SW2:${cmd("configure terminal", "interface g0/1", "switchport mode trunk", "end")}${why("Trunk membawa banyak VLAN dalam satu kabel dengan memberi tag 802.1Q pada setiap frame.")}`, dev: "SW2", check: (s) => linkedPort(s, "SW1", "Gi0/1", "SW2", "Gi0/1") && s.devices.SW1.ifaces["Gi0/1"].mode === "trunk" && s.devices.SW2.ifaces["Gi0/1"].mode === "trunk" },
          { text: `Ubah IP di IP Configuration (mask <code>255.255.255.0</code>): PC1 <code>192.168.10.11</code>, PC3 <code>192.168.10.13</code>, PC2 <code>192.168.20.12</code>, PC4 <code>192.168.20.14</code>.${why("Setiap VLAN biasanya memakai subnet IP sendiri.")}`, dev: "PC1", tab: "ip", check: (s) => pcIp(s, "PC1", "192.168.10.11") && pcIp(s, "PC3", "192.168.10.13") && pcIp(s, "PC2", "192.168.20.12") && pcIp(s, "PC4", "192.168.20.14") },
          { text: `Dari Command Prompt PC1:${cmd("ping 192.168.10.13", "ping 192.168.20.12")}Yang pertama berhasil (sama-sama VLAN 10, lewat trunk), yang kedua gagal karena beda VLAN.`, dev: "PC1", tab: "cmd", check: (s) => s.$.pinged("PC1", "192.168.10.13") && s.pings.some((p) => p.from === "PC1" && p.to === "192.168.20.12" && !p.ok) },
        ],
      },
      {
        title: "Inter-VLAN Routing (Router-on-a-Stick)",
        after: 7,
        say: "VLAN memisahkan jaringan, tetapi kadang staf dan tamu tetap perlu berkomunikasi. Router menjembatani antar-VLAN lewat satu kabel trunk, disebut router-on-a-stick.",
        intro: "Gunakan R1 sebagai router antar-VLAN. Satu kabel trunk dari SW1 ke R1 Gi0/0 membawa VLAN 10 dan 20, dan setiap VLAN punya subinterface sendiri.",
        steps: [
          { text: `<b>R1 Gi0/0</b> sudah tersambung ke <b>SW1 Fa0/24</b> sejak praktikum 2. Jadikan port itu trunk di SW1:${cmd("configure terminal", "interface f0/24", "switchport mode trunk", "end")}${why("Router perlu menerima frame dari kedua VLAN lewat satu kabel.")}`, dev: "SW1", check: (s) => { const p = s.$.peerOf("R1", "Gi0/0"); return !!p && p.dev === "SW1" && s.$.portState("R1", "Gi0/0") !== "bad" && s.devices.SW1.ifaces[p.port]?.mode === "trunk"; } },
          { text: `Di R1 buat subinterface untuk VLAN 10:${cmd("configure terminal", "no router ospf 1", "interface g0/0", "no ip address", "no shutdown", "interface g0/0.10", "encapsulation dot1Q 10", "ip address 192.168.10.1 255.255.255.0", "end")}${why("Satu port fisik dibagi menjadi subinterface virtual; encapsulation dot1Q 10 berarti subinterface ini melayani frame bertag VLAN 10.")}`, dev: "R1", check: (s) => !s.devices.R1.ifaces["Gi0/0"].shutdown && sub(s, "Gi0/0.10", 10, "192.168.10.1") },
          { text: `Lanjutkan untuk VLAN 20:${cmd("configure terminal", "interface g0/0.20", "encapsulation dot1Q 20", "ip address 192.168.20.1 255.255.255.0", "end")}`, dev: "R1", check: (s) => sub(s, "Gi0/0.20", 20, "192.168.20.1") },
          { text: `Isi Default Gateway: PC1 dan PC3 = <code>192.168.10.1</code>, PC2 dan PC4 = <code>192.168.20.1</code>.${why("Gateway tiap VLAN adalah subinterface router di VLAN itu.")}`, dev: "PC2", tab: "ip", check: (s) => s.devices.PC1.gw === "192.168.10.1" && s.devices.PC3.gw === "192.168.10.1" && s.devices.PC2.gw === "192.168.20.1" && s.devices.PC4.gw === "192.168.20.1" },
          { text: `Dari Command Prompt PC1:${cmd("ping 192.168.20.14")}${why("Sekarang berhasil karena router meneruskan paket antar-VLAN (inter-VLAN routing).")}`, dev: "PC1", tab: "cmd", check: (s) => s.$.pinged("PC1", "192.168.20.14") },
        ],
      },
      {
        title: "Layanan Jaringan: DHCP & ACL",
        after: 8,
        say: "Praktikum terakhir. Router bisa membagikan alamat IP otomatis dengan DHCP dan menyaring lalu lintas dengan ACL.",
        intro: "Jadikan R1 server DHCP untuk VLAN 10, lalu buat ACL standar agar jaringan TAMU (VLAN 20) tidak bisa mengakses jaringan STAFF (VLAN 10).",
        steps: [
          { text: `Jadikan R1 server DHCP untuk VLAN 10:${cmd("configure terminal", "ip dhcp excluded-address 192.168.10.1 192.168.10.10", "ip dhcp pool STAFF", "network 192.168.10.0 255.255.255.0", "default-router 192.168.10.1", "end")}${why("excluded-address mencadangkan alamat .1 sampai .10 agar tidak dibagikan; pool berisi rentang alamat dan gateway untuk klien.")}`, dev: "R1", check: (s) => Object.values(s.devices.R1.dhcpPools).some((p) => p.net === "192.168.10.0" && p.mask === "255.255.255.0" && p.gw === "192.168.10.1") && s.devices.R1.dhcpExcluded.length > 0 },
          { text: `Buka <b>PC3</b> → Desktop → IP Configuration → pilih <b>DHCP</b>. PC3 akan mendapat alamat 192.168.10.x secara otomatis.${why("Proses DHCP: Discover, Offer, Request, Acknowledge (DORA).")}`, dev: "PC3", tab: "ip", check: (s) => { const d = s.devices.PC3; return d.dhcp && /^192\.168\.10\.\d+$/.test(d.ip) && Object.values(s.leases).some((l) => Object.values(l).includes("PC3")); } },
          { text: `Blokir jaringan TAMU masuk ke STAFF. Di R1:${cmd("configure terminal", "access-list 10 deny 192.168.20.0 0.0.0.255", "access-list 10 permit any", "interface g0/0.10", "ip access-group 10 out", "end")}${why("ACL dibaca dari atas; di akhir ada deny any tersembunyi, jadi permit any wajib. out berarti diperiksa saat paket keluar ke VLAN 10.")}`, dev: "R1", check: (s) => { const r = s.devices.R1.acls["10"]; const i = s.devices.R1.ifaces["Gi0/0.10"]; return !!r && r.some((x) => x.action === "deny" && x.src === "192.168.20.0") && r.some((x) => x.action === "permit" && x.src === "any") && i?.aclOut === "10"; } },
          { text: `Dari Command Prompt PC2 (VLAN TAMU):${cmd("ping 192.168.10.11")}Hasilnya harus <b>gagal</b> karena diblokir ACL.`, dev: "PC2", tab: "cmd", check: (s) => s.pings.some((p) => p.from === "PC2" && p.to === "192.168.10.11" && !p.ok) && !s.$.ping("PC2", "192.168.10.11").ok && !!s.devices.R1.acls["10"] },
          { text: `Dari Command Prompt PC3:${cmd("ping 192.168.10.11")}Hasilnya tetap <b>berhasil</b> karena PC3 berada di VLAN STAFF yang sama.`, dev: "PC3", tab: "cmd", check: (s) => s.$.pinged("PC3", "192.168.10.11") },
        ],
      },
      {
        title: "Jaringan WiFi dengan Access Point",
        after: 9,
        say: "Praktikum terakhir: pasang access point TP-Link di VLAN STAFF, amankan dengan WPA2, lalu sambungkan laptop lewat WiFi.",
        intro: "Access point TP-Link EAP225 dipasang ke switch dengan kabel LAN. Laptop ThinkPad tersambung tanpa kabel lalu mendapat IP dari DHCP router.",
        steps: [
          { text: `Pasang <b>Straight-through</b> AP1 ETH/PoE (Gi0) → <b>SW1 Fa0/3</b>, lalu masukkan port itu ke VLAN 10 di SW1:${cmd("configure terminal", "interface f0/3", "switchport mode access", "switchport access vlan 10", "end")}${why("AP adalah perangkat ujung seperti PC, jadi kabelnya straight-through. Di dunia nyata AP mendapat listrik dari switch PoE lewat kabel yang sama.")}`, dev: "SW1", check: (s) => { const p = s.$.peerOf("AP1", "Gi0"); const i = p && p.dev === "SW1" && s.devices.SW1.ifaces[p.port]; return !!i && s.$.portState("AP1", "Gi0") === "up" && i.mode !== "trunk" && i.vlan === 10; } },
          { text: `Klik <b>AP1</b> → tab <b>Config</b>. Isi SSID <code>LAB-JK</code>, Authentication <b>WPA2-PSK</b>, PSK Pass Phrase minimal 8 karakter (mis. <code>jaringan2026</code>), tekan Enter.${why("SSID adalah nama jaringan yang terlihat di laptop. WPA2-PSK mengenkripsi lalu lintas WiFi dengan password bersama.")}`, dev: "AP1", check: (s) => s.devices.AP1.ssid === "LAB-JK" && s.devices.AP1.security === "wpa2" && s.devices.AP1.pass.length >= 8 },
          { text: `Klik <b>LAPTOP1</b> → Desktop → <b>PC Wireless</b>. Pilih <code>LAB-JK</code>, isi password, lalu <b>Connect</b>.`, dev: "LAPTOP1", tab: "wifi", check: (s) => s.$.assocOf("LAPTOP1") === "AP1" },
          { text: `Di LAPTOP1 → Desktop → IP Configuration pilih <b>DHCP</b> sampai mendapat alamat <code>192.168.10.x</code>.${why("Permintaan DHCP laptop lewat AP, switch, trunk, lalu sampai ke pool STAFF di R1.")}`, dev: "LAPTOP1", tab: "ip", check: (s) => { const d = s.devices.LAPTOP1; return d.dhcp && /^192\.168\.10\.\d+$/.test(d.ip); } },
          { text: `Dari Command Prompt LAPTOP1:${cmd("ping 192.168.10.11")}Laptop WiFi dan PC1 berkabel kini satu jaringan.`, dev: "LAPTOP1", tab: "cmd", check: (s) => s.$.pinged("LAPTOP1", "192.168.10.11") },
        ],
      },
    ],
    modules: [
      {
        title: "Konsep Jaringan & Model OSI/TCP-IP",
        say: "Selamat datang di Network Operation Center. Kita mulai dari dasar: apa itu jaringan komputer dan bagaimana data berjalan berlapis-lapis.",
        body: `
          <p><b>Jaringan komputer</b> adalah kumpulan perangkat yang saling terhubung untuk berbagi data dan sumber daya. Berdasarkan cakupannya: <b>LAN</b> (satu gedung), <b>MAN</b> (satu kota), dan <b>WAN</b> (antarkota, misalnya internet).</p>
          <p><b>Model OSI</b> membagi komunikasi menjadi 7 lapisan: 7 Application, 6 Presentation, 5 Session, 4 Transport, 3 Network, 2 Data Link, 1 Physical.</p>
          <p><b>Model TCP/IP</b> lebih ringkas: Application, Transport (TCP/UDP), Internet (IP), Network Access.</p>
          <ul>
            <li>Lapisan 1: kabel dan sinyal. Lapisan 2: <b>alamat MAC</b> dan switch.</li>
            <li>Lapisan 3: <b>alamat IP</b> dan router. Lapisan 4: <b>port</b> (TCP andal, UDP cepat).</li>
          </ul>
          <p>Saat dikirim, data dibungkus lapis demi lapis (<b>enkapsulasi</b>): segment → packet → frame → bit.</p>`,
        quiz: { q: "Perangkat yang bekerja di lapisan 3 (Network) dan memakai alamat IP untuk meneruskan paket adalah…", options: ["Hub", "Switch", "Router", "Kabel UTP"], answer: 2 },
      },
      {
        title: "Media & Kabel Jaringan",
        say: "Sebelum konfigurasi, jaringan harus tersambung dengan benar. Salah memilih kabel membuat lampu port tetap mati.",
        body: `
          <p>Kabel <b>UTP</b> (Cat5e/Cat6) dengan konektor <b>RJ45</b> adalah media paling umum di LAN. Susunan warnanya mengikuti standar <b>T568A</b> dan <b>T568B</b>.</p>
          <ul>
            <li><b>Straight-through</b> (B–B): menghubungkan perangkat <i>berbeda kelompok</i>: PC ↔ switch, router ↔ switch.</li>
            <li><b>Crossover</b> (A–B): menghubungkan perangkat <i>sekelompok</i>: switch ↔ switch, PC ↔ PC, PC ↔ router, router ↔ router.</li>
            <li><b>Console / rollover</b>: dari port RS232/USB laptop ke port <i>Console</i> router/switch untuk konfigurasi awal.</li>
            <li><b>Serial</b>: menghubungkan dua router lewat link WAN.</li>
            <li><b>Fiber optik</b>: jarak jauh dan kecepatan tinggi, kebal gangguan listrik.</li>
          </ul>
          <p>Perangkat di lab ini mengikuti yang dijual di pasaran: router <b>Cisco 1941</b> dengan modul serial <b>HWIC-2T</b>, switch <b>Cisco Catalyst 2960-24TT-L</b>, PC <b>Dell OptiPlex 7010</b>, access point <b>TP-Link EAP225</b>, kabel <b>Belden Cat6</b>, kabel console <b>Cisco CAB-CONSOLE-RJ45</b>, dan kabel serial <b>Cisco Smart Serial – V.35</b>. Lihat bentuknya di tombol 🔧 Fisik dan 📦 Katalog pada Simulator Jaringan.</p>
          <p>Banyak perangkat modern punya <b>Auto-MDIX</b> sehingga tidak terlalu peduli jenis kabel. Namun di lab ini kita berlatih memilih kabel yang benar.</p>`,
        quiz: { q: "Kabel yang tepat untuk menghubungkan switch ke switch adalah…", options: ["Straight-through", "Crossover", "Console", "Serial"], answer: 1 },
      },
      {
        title: "Ethernet & Cara Kerja Switch",
        say: "Switch adalah jantung LAN. Ia belajar siapa terhubung di port mana, lalu mengirim frame hanya ke port yang tepat.",
        body: `
          <p><b>Ethernet</b> mengirim data dalam bentuk <b>frame</b> yang berisi MAC tujuan, MAC sumber, dan data. Alamat MAC 48 bit, contoh <code>0001.4296.A1B2</code>.</p>
          <p><b>Switch</b> bekerja di lapisan 2:</p>
          <ol>
            <li><b>Learning</b>: mencatat MAC sumber dan port asalnya di <b>MAC address table</b>.</li>
            <li><b>Forwarding</b>: bila MAC tujuan dikenal, frame dikirim hanya ke port itu.</li>
            <li><b>Flooding</b>: bila belum dikenal atau broadcast, frame dikirim ke semua port lain.</li>
          </ol>
          <p>Semua perangkat yang menerima broadcast yang sama berada dalam satu <b>broadcast domain</b>. Router memisahkan broadcast domain. <b>ARP</b> dipakai untuk mencari MAC dari sebuah alamat IP.</p>`,
        quiz: { q: "Apa yang dilakukan switch bila MAC tujuan sebuah frame belum ada di tabelnya?", options: ["Membuang frame", "Mengirim ke semua port lain (flooding)", "Mengirim ke router", "Mengubah alamat IP"], answer: 1 },
      },
      {
        title: "Alamat IP & Subnetting",
        say: "Setiap perangkat di jaringan butuh alamat. Kita belajar membaca alamat IP, subnet mask, dan membagi jaringan menjadi subnet.",
        body: `
          <p><b>IPv4</b> terdiri dari 32 bit, ditulis 4 oktet: <code>192.168.1.10</code>. <b>Subnet mask</b> menunjukkan bagian jaringan: <code>255.255.255.0</code> = <code>/24</code>.</p>
          <ul>
            <li><b>Network address</b>: host bit semua 0, mis. <code>192.168.1.0</code>.</li>
            <li><b>Broadcast</b>: host bit semua 1, mis. <code>192.168.1.255</code>.</li>
            <li>Jumlah host = 2<sup>host bit</sup> − 2. Contoh /24 = 254 host, /30 = 2 host (cocok untuk link antar-router).</li>
          </ul>
          <p>IP privat: <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code>, <code>192.168.0.0/16</code>.</p>
          <p><b>Default gateway</b> adalah alamat router di jaringan lokal, tempat PC mengirim paket ke jaringan lain. Dua PC hanya bisa langsung berkomunikasi bila berada di subnet yang sama.</p>`,
        quiz: { q: "Berapa jumlah host yang bisa dipakai pada subnet /30 (255.255.255.252)?", options: ["2", "4", "30", "254"], answer: 0 },
      },
      {
        title: "Dasar Cisco IOS",
        say: "Router dan switch Cisco dikonfigurasi lewat baris perintah IOS. Kunci utamanya adalah memahami mode-mode CLI.",
        body: `
          <p>Mode CLI Cisco IOS:</p>
          <ul>
            <li><code>Router&gt;</code> <b>user EXEC</b>: hanya melihat. Ketik <code>enable</code>.</li>
            <li><code>Router#</code> <b>privileged EXEC</b>: show, ping, simpan. Ketik <code>configure terminal</code>.</li>
            <li><code>Router(config)#</code> <b>global config</b>: <code>hostname</code>, <code>enable secret</code>, <code>interface</code>, <code>line</code>.</li>
            <li><code>Router(config-if)#</code> <b>interface config</b>: <code>ip address</code>, <code>no shutdown</code>.</li>
          </ul>
<pre>enable
configure terminal
hostname R1
enable secret rahasia
interface g0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
end
copy running-config startup-config</pre>
          <p><b>running-config</b> ada di RAM (hilang saat mati), <b>startup-config</b> di NVRAM. Perintah bisa disingkat (<code>conf t</code>, <code>sh ip int br</code>) dan <code>?</code> menampilkan bantuan. Untuk akses jarak jauh dipakai <b>Telnet</b> (tidak terenkripsi) atau <b>SSH</b> (terenkripsi).</p>`,
        quiz: { q: "Perintah untuk menyimpan konfigurasi agar tidak hilang saat router dinyalakan ulang adalah…", options: ["show running-config", "copy running-config startup-config", "no shutdown", "enable secret"], answer: 1 },
      },
      {
        title: "Routing Statis & Dinamis",
        say: "Router meneruskan paket berdasarkan tabel routing. Isinya bisa kita tulis manual, atau dipelajari otomatis dengan protokol routing.",
        body: `
          <p><b>Tabel routing</b> (<code>show ip route</code>) berisi jaringan tujuan dan arah keluarnya. Kode: <b>C</b> connected, <b>S</b> static, <b>O</b> OSPF, <b>R</b> RIP.</p>
          <p><b>Routing statis</b> ditulis admin:</p>
<pre>ip route 192.168.2.0 255.255.255.0 10.0.0.2
ip route 0.0.0.0 0.0.0.0 10.0.0.2   ! default route</pre>
          <p><b>Routing dinamis</b>: router bertukar informasi rute.</p>
          <ul>
            <li><b>RIPv2</b>: distance vector, metrik hop count (maks 15).</li>
            <li><b>OSPF</b>: link state, metrik cost, cepat konvergen, memakai <b>area</b> (area 0 = backbone).</li>
            <li><b>EIGRP</b>: buatan Cisco, gabungan keduanya.</li>
          </ul>
<pre>router ospf 1
 network 192.168.1.0 0.0.0.255 area 0
 network 10.0.0.0 0.0.0.3 area 0</pre>
          <p>Bila ada beberapa sumber rute, router memilih <b>administrative distance</b> terkecil: connected 0, static 1, OSPF 110, RIP 120.</p>`,
        quiz: { q: "Pada OSPF, wildcard mask untuk jaringan 192.168.1.0/24 adalah…", options: ["255.255.255.0", "0.0.0.255", "0.0.0.0", "255.255.255.255"], answer: 1 },
      },
      {
        title: "VLAN & Trunking",
        say: "VLAN membagi satu switch fisik menjadi beberapa jaringan logis. Lebih aman, lebih rapi, dan broadcast tidak menyebar ke mana-mana.",
        body: `
          <p><b>VLAN</b> (Virtual LAN) memisahkan broadcast domain di lapisan 2. Contoh: VLAN 10 untuk staf, VLAN 20 untuk tamu. Perangkat beda VLAN tidak bisa berkomunikasi tanpa router.</p>
<pre>vlan 10
 name STAFF
interface fa0/1
 switchport mode access
 switchport access vlan 10</pre>
          <ul>
            <li><b>Access port</b>: membawa satu VLAN, untuk PC.</li>
            <li><b>Trunk port</b>: membawa banyak VLAN antar-switch, setiap frame diberi <b>tag 802.1Q</b>. Frame VLAN native (default VLAN 1) tidak diberi tag.</li>
          </ul>
          <p><b>Inter-VLAN routing</b> dengan <b>router-on-a-stick</b>: satu port router dibagi menjadi subinterface, misalnya <code>g0/0.10</code> dengan <code>encapsulation dot1Q 10</code>, dan masing-masing menjadi gateway VLAN-nya. Cek dengan <code>show vlan brief</code> dan <code>show interfaces trunk</code>.</p>`,
        quiz: { q: "Port switch yang membawa beberapa VLAN sekaligus ke switch lain disebut…", options: ["Access port", "Trunk port", "Console port", "Serial port"], answer: 1 },
      },
      {
        title: "Layanan Jaringan: DHCP, NAT & ACL",
        say: "Materi terakhir: layanan yang membuat jaringan praktis dan aman, yaitu DHCP, NAT, dan ACL.",
        body: `
          <ul>
            <li><b>DHCP</b> membagikan IP, mask, gateway, dan DNS secara otomatis. Prosesnya <b>DORA</b>: Discover, Offer, Request, Acknowledge.</li>
          </ul>
<pre>ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool STAFF
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1</pre>
          <ul>
            <li><b>NAT</b> menerjemahkan IP privat ke IP publik agar bisa ke internet. <b>PAT</b> (overload) membuat banyak PC berbagi satu IP publik.</li>
            <li><b>ACL</b> menyaring paket. <b>Standar</b> (1–99) hanya melihat IP sumber, pasang dekat tujuan. <b>Extended</b> (100–199) melihat sumber, tujuan, protokol, dan port, pasang dekat sumber.</li>
          </ul>
<pre>access-list 10 deny 192.168.20.0 0.0.0.255
access-list 10 permit any
interface g0/0.10
 ip access-group 10 out</pre>
          <p>Di akhir setiap ACL ada <b>deny any</b> implisit, jadi jangan lupa aturan <code>permit</code>.</p>`,
        quiz: { q: "Mengapa ACL di atas memerlukan baris 'access-list 10 permit any'?", options: ["Agar DHCP aktif", "Karena di akhir ACL ada deny any implisit", "Agar VLAN terbentuk", "Untuk menyimpan konfigurasi"], answer: 1 },
      },
      {
        title: "Jaringan Nirkabel (WiFi)",
        say: "Materi terakhir: jaringan tanpa kabel. Kita kenali standar WiFi, access point, dan cara mengamankannya.",
        body: `
          <p><b>WLAN</b> (WiFi) memakai gelombang radio sesuai standar <b>IEEE 802.11</b>: 802.11n (WiFi 4), 802.11ac (WiFi 5), dan 802.11ax (WiFi 6).</p>
          <ul>
            <li><b>Pita frekuensi</b>: 2,4 GHz (jangkauan jauh, lebih padat; kanal yang tidak saling tumpang tindih adalah 1, 6, 11) dan 5 GHz (lebih cepat, jangkauan lebih pendek).</li>
            <li><b>Access point (AP)</b> menjembatani klien nirkabel ke jaringan kabel. Contoh di pasaran: <b>TP-Link Omada EAP225</b>, Ubiquiti UniFi, Cisco Aironet/Catalyst. AP biasanya mendapat daya lewat kabel LAN (<b>PoE</b>).</li>
            <li><b>Wireless router</b> rumahan menggabungkan router, switch, AP, dan DHCP dalam satu perangkat; di kantor fungsi itu dipisah.</li>
            <li><b>SSID</b> adalah nama jaringan WiFi. Keamanan: <b>WPA2-PSK</b> (password bersama, minimal 8 karakter) atau <b>WPA3</b>; untuk kantor dipakai WPA2/WPA3-Enterprise dengan akun per pengguna.</li>
          </ul>
          <p>AP tidak membagikan IP. Klien WiFi tetap meminta IP ke server <b>DHCP</b> di jaringannya, misalnya router.</p>`,
        quiz: { q: "Di pita 2,4 GHz, kanal mana saja yang tidak saling tumpang tindih?", options: ["1, 2, 3", "1, 6, 11", "36, 40, 44", "Semua kanal sama saja"], answer: 1 },
      },
    ],
  },
  {
    id: "kecerdasan-buatan",
    title: "Kecerdasan Buatan",
    code: "AI401",
    teacher: "Bu Arisa",
    color: "#be185d",
    // Ruang 3D: kelas dengan klaster GPU, robot inspeksi, dan meja praktik (AI Workbench di laptop)
    room: "ailab",
    description:
      "Dari pencarian, permainan, dan logika sampai machine learning dan reinforcement learning, dengan contoh kasus sistem tenaga listrik. Praktik langsung di AI Workbench.",
    resetText: "Semua hasil percobaan, aturan tambahan sistem pakar, model yang dilatih, dan tabel Q robot dihapus.",
    // Praktikum: dikerjakan di AI Workbench (laptop di meja praktik). s = status lab AI, s.$ = API (js/aisim.js)
    practicums: [
      {
        title: "Pencarian Buta: BFS, DFS, UCS",
        tool: "search",
        after: 2,
        say: "Praktikum pertama: ada gangguan di GI Sukamaju. Bantu teknisi mencari rute dari depot dengan tiga algoritma pencarian buta, lalu bandingkan hasilnya.",
        intro: "Teknisi harus berangkat dari Depot PLN ke GI Sukamaju. Jalankan tiga algoritma pencarian tanpa informasi tambahan dan perhatikan urutan simpul yang dibuka.",
        steps: [
          { text: "Jalankan <b>BFS</b> dan catat rutenya (BFS mencari jumlah ruas jalan paling sedikit)", tool: "search", check: (s) => s.$.ran("bfs") },
          { text: "Jalankan <b>DFS</b>. Perhatikan DFS terus menyusuri satu cabang sedalam mungkin", tool: "search", check: (s) => s.$.ran("dfs") },
          { text: "Jalankan <b>UCS</b> yang selalu membuka simpul dengan jarak tempuh terkecil", tool: "search", check: (s) => s.$.ran("ucs") },
          { text: "Jawab pertanyaan kesimpulan: algoritma mana yang menemukan rute terpendek?", tool: "search", check: (s) => s.$.answered("search1") },
        ],
      },
      {
        title: "Pencarian Heuristik: Greedy & A*",
        tool: "search",
        after: 3,
        say: "Sekarang kita beri AI petunjuk: jarak garis lurus ke tujuan. Bandingkan Greedy dan A star dengan UCS.",
        intro: "Heuristik h(n) = jarak garis lurus dari gardu ke GI Sukamaju. Greedy hanya melihat h(n), sedangkan A* memakai g(n) + h(n).",
        steps: [
          { text: "Jalankan <b>Greedy Best-First</b>. Apakah rutenya terpendek?", tool: "search", check: (s) => s.$.ran("greedy") },
          { text: "Jalankan <b>A*</b>", tool: "search", check: (s) => s.$.ran("astar") },
          { text: "Pastikan <b>UCS</b> juga ada di tabel, lalu bandingkan: A* sama pendek dengan UCS tetapi membuka lebih sedikit simpul", tool: "search", check: (s) => s.$.ran("ucs") && s.$.ran("astar") && s.$.runOf("astar").expanded < s.$.runOf("ucs").expanded },
          { text: "Jawab pertanyaan kesimpulan tentang heuristik <i>admissible</i>", tool: "search", check: (s) => s.$.answered("search2") },
        ],
      },
      {
        title: "Minimax & Alpha-Beta Pruning",
        tool: "ttt",
        after: 4,
        say: "Saatnya melawan AI yang memakai minimax. Coba kalahkan, lalu lihat bagaimana alpha-beta memangkas pencarian.",
        intro: "AI (O) memeriksa semua kemungkinan langkah sampai permainan selesai lalu memilih langkah dengan nilai terbaik untuknya.",
        steps: [
          { text: "Mainkan satu permainan sampai selesai melawan AI dengan <b>minimax biasa</b>", tool: "ttt", check: (s) => s.ttt.games.some((g) => !g.ab) },
          { text: "Centang <b>alpha-beta pruning</b>, tekan Main lagi, dan mainkan satu permainan lagi", tool: "ttt", check: (s) => s.ttt.games.some((g) => g.ab) },
          { text: "Tekan <b>⚖️ Bandingkan</b> untuk melihat selisih jumlah simpul minimax vs alpha-beta", tool: "ttt", check: (s) => !!s.ttt.compare && s.ttt.compare.ab < s.ttt.compare.plain },
          { text: "Jawab pertanyaan kesimpulan", tool: "ttt", check: (s) => s.$.answered("ttt") },
        ],
      },
      {
        title: "CSP: Jadwal Pemeliharaan Gardu",
        tool: "csp",
        after: 5,
        say: "Tujuh gardu harus dipelihara minggu ini. Gardu yang berbagi penyulang tidak boleh padam di hari yang sama. Susun jadwalnya, lalu bandingkan dengan solver.",
        intro: "Masalah ini adalah Constraint Satisfaction Problem: variabel = gardu, domain = hari, kendala = gardu bertetangga harus beda hari.",
        steps: [
          { text: "Susun jadwal <b>secara manual</b> dengan mengklik gardu sampai ketujuhnya terjadwal tanpa garis merah", tool: "csp", check: (s) => s.csp.manualOk },
          { text: "Jalankan solver <b>3 hari tanpa forward checking</b> dan catat jumlah penugasan yang dicoba", tool: "csp", check: (s) => s.csp.runs.some((r) => r.nDays === 3 && !r.fc && r.solved) },
          { text: "Jalankan lagi <b>dengan forward checking</b>. Berapa penugasan yang dihemat?", tool: "csp", check: (s) => s.csp.runs.some((r) => r.nDays === 3 && r.fc && r.solved) },
          { text: "Ubah menjadi <b>2 hari</b> dan jalankan solver, lalu jawab pertanyaan kesimpulan", tool: "csp", check: (s) => s.csp.runs.some((r) => r.nDays === 2 && !r.solved) && s.$.answered("csp") },
        ],
      },
      {
        title: "Sistem Pakar Diagnosis Trafo",
        tool: "expert",
        after: 6,
        say: "Kita membangun sistem pakar sederhana untuk mendiagnosis gangguan trafo dari hasil uji gas terlarut di minyaknya.",
        intro: "Basis aturan berisi pengetahuan ahli dalam bentuk JIKA … MAKA …. Mesin inferensi forward chaining menerapkan aturan sampai tidak ada fakta baru.",
        steps: [
          { text: "Pilih <b>Trafo A</b> lalu jalankan inferensi. Diagnosisnya harus busur api", tool: "expert", check: (s) => s.$.kbSolved("A") },
          { text: "Pilih <b>Trafo B</b> dan jalankan inferensi", tool: "expert", check: (s) => s.$.kbSolved("B") },
          { text: "Trafo C belum terdiagnosis lengkap. Tambahkan aturan: JIKA <i>gangguan termal minyak</i> DAN <i>isolasi kertas mulai rusak</i> MAKA <i>overheating yang merusak isolasi kertas</i>", tool: "expert", check: (s) => s.kb.rules.some((r) => r.user && r.then === "kritis" && r.if.includes("thermal") && r.if.includes("kertas")) },
          { text: "Jalankan inferensi <b>Trafo C</b> sampai muncul rekomendasi padamkan trafo, lalu jawab pertanyaan kesimpulan", tool: "expert", check: (s) => s.$.kbSolved("C") && s.$.answered("expert") },
        ],
      },
      {
        title: "Klasifikasi Gangguan Inverter (k-NN)",
        tool: "knn",
        after: 7,
        say: "Inverter panel surya bisa rusak dengan berbagai cara. Kita latih k nearest neighbor untuk mengenalinya dari dua fitur pengukuran.",
        intro: "Data berisi pengukuran THD arus dan suhu IGBT dari inverter normal, inverter dengan saklar terbuka, dan inverter dengan kapasitor DC yang menua.",
        steps: [
          { text: "Latih & uji dengan <b>k = 1 tanpa normalisasi</b>. Catat akurasinya", tool: "knn", check: (s) => s.knn.runs.some((r) => r.k === 1 && !r.scale) },
          { text: "Centang <b>normalisasi fitur</b> lalu cari nilai k dengan akurasi uji <b>≥ 90%</b>", tool: "knn", check: (s) => s.knn.runs.some((r) => r.scale && r.acc >= 0.9) },
          { text: "Dengan model ternormalisasi, klasifikasikan pengukuran baru: THD <code>9.8</code>% dan suhu <code>64</code>°C", tool: "knn", check: (s) => s.knn.preds.some((p) => p.scale && Math.abs(p.thd - 9.8) < 1e-6 && Math.abs(p.temp - 64) < 1e-6) },
          { text: "Jawab pertanyaan kesimpulan tentang normalisasi", tool: "knn", check: (s) => s.$.answered("knn") },
        ],
      },
      {
        title: "Regresi Prakiraan Beban Listrik",
        tool: "reg",
        after: 8,
        say: "Operator sistem perlu tahu beban puncak besok. Kita latih regresi linear dengan gradient descent dari data suhu.",
        intro: "Model: beban = w × suhu + b. Learning rate α menentukan sebesar apa langkah perbaikan setiap epoch.",
        steps: [
          { text: "Coba learning rate terlalu besar: <b>α = 1.5</b>, 50 epoch. Amati loss yang meledak", tool: "reg", check: (s) => s.reg.runs.some((r) => r.alpha > 1 && r.diverged) },
          { text: "Pilih α yang wajar (mis. <code>0.1</code>) dan latih sampai <b>MSE &lt; 20</b>", tool: "reg", check: (s) => s.reg.runs.some((r) => !r.diverged && r.mse < 20) },
          { text: "Prakirakan beban puncak saat suhu <code>34</code>°C", tool: "reg", check: (s) => s.reg.preds.some((p) => p.t === 34 && p.mse < 20) },
          { text: "Jawab pertanyaan kesimpulan tentang learning rate", tool: "reg", check: (s) => s.$.answered("reg") },
        ],
      },
      {
        title: "Q-learning Robot Inspeksi Gardu",
        tool: "rl",
        after: 10,
        say: "Praktikum terakhir: robot inspeksi harus belajar sendiri mencapai panel tanpa melewati area tegangan tinggi, hanya dari hadiah dan hukuman.",
        intro: "Robot tidak diberi peta. Ia mencoba-coba, menerima hadiah atau hukuman, lalu memperbarui tabel Q sampai tahu aksi terbaik di setiap kotak.",
        steps: [
          { text: "Tekan <b>🧭 Uji kebijakan</b> sebelum robot belajar. Apa yang terjadi?", tool: "rl", check: (s) => s.rl.evals.length > 0 },
          { text: "Latih robot (α 0.5, γ 0.9, ε 0.1) sampai totalnya minimal <b>100 episode</b>", tool: "rl", check: (s) => s.rl.episodes >= 100 },
          { text: "Uji kebijakan lagi sampai robot <b>sampai di panel</b> dengan selamat", tool: "rl", check: (s) => s.rl.evals.some((e) => e.success) },
          { text: "Jawab pertanyaan kesimpulan tentang γ", tool: "rl", check: (s) => s.$.answered("rl") },
        ],
      },
    ],
    modules: [
      {
        title: "Pengantar AI & Agen Cerdas",
        say: "Selamat datang di lab Kecerdasan Buatan. Kita mulai dari pertanyaan dasar: apa itu AI, dan apa yang dimaksud agen cerdas.",
        body: `
          <p><b>Kecerdasan Buatan (AI)</b> adalah bidang ilmu yang membuat komputer mampu mengerjakan tugas yang biasanya butuh kecerdasan manusia: mencari solusi, menalar, belajar dari data, dan mengambil keputusan.</p>
          <p>Cara pandang yang kita pakai: AI sebagai <b>agen rasional</b>, yaitu sesuatu yang <b>mengamati lingkungan</b> lewat sensor dan <b>bertindak</b> lewat aktuator untuk mencapai hasil terbaik.</p>
          <ul>
            <li><b>PEAS</b> untuk merancang agen: <i>Performance</i>, <i>Environment</i>, <i>Actuators</i>, <i>Sensors</i>. Contoh robot inspeksi gardu: kinerja = panel diperiksa dengan aman; lingkungan = area gardu; aktuator = roda; sensor = kamera dan lidar.</li>
            <li>Jenis agen: <b>refleks sederhana</b> (aturan kondisi→aksi), <b>berbasis model</b>, <b>berbasis tujuan</b>, <b>berbasis utilitas</b>, dan <b>agen yang belajar</b>.</li>
            <li>Sifat lingkungan: teramati penuh/sebagian, deterministik/stokastik, statis/dinamis, diskrit/kontinu.</li>
          </ul>
          <p>Di sektor energi AI dipakai untuk prakiraan beban dan produksi PLTS, deteksi gangguan peralatan, pengaturan jaringan pintar (<i>smart grid</i>), dan robot inspeksi.</p>`,
        quiz: { q: "Pada robot inspeksi gardu, kamera dan sensor suhu termasuk komponen PEAS yang mana?", options: ["Performance", "Environment", "Actuators", "Sensors"], answer: 3 },
      },
      {
        title: "Pencarian Tanpa Informasi",
        say: "Banyak masalah AI bisa dirumuskan sebagai pencarian jalan dari keadaan awal ke tujuan. Kita mulai dengan pencarian yang tidak punya petunjuk.",
        body: `
          <p>Sebuah <b>masalah pencarian</b> terdiri dari: keadaan awal, aksi yang bisa dilakukan, model transisi, uji tujuan, dan biaya langkah. Contoh: rute teknisi dari depot ke gardu yang mengalami gangguan.</p>
          <ul>
            <li><b>BFS (Breadth-First Search)</b>: membuka simpul lapis demi lapis memakai antrean FIFO. Menemukan jalur dengan <i>jumlah langkah</i> paling sedikit, belum tentu jarak terpendek.</li>
            <li><b>DFS (Depth-First Search)</b>: menyusuri satu cabang sedalam mungkin (tumpukan LIFO). Hemat memori, tetapi tidak menjamin solusi terbaik.</li>
            <li><b>UCS (Uniform-Cost Search)</b>: selalu membuka simpul dengan biaya tempuh <b>g(n)</b> terkecil. Optimal bila semua biaya positif.</li>
          </ul>
          <p>Kriteria menilai algoritma: <b>lengkap</b> (pasti menemukan solusi bila ada), <b>optimal</b>, kompleksitas <b>waktu</b> dan <b>memori</b>.</p>
          <p>Contoh klasik lain: teka-teki ember air (mengukur 1 liter dengan ember 12, 8, dan 3 liter) juga bisa diselesaikan dengan BFS.</p>`,
        quiz: { q: "Algoritma yang menjamin rute dengan total jarak terkecil pada graf berbobot adalah…", options: ["BFS", "DFS", "UCS", "Semua sama saja"], answer: 2 },
      },
      {
        title: "Pencarian Heuristik: Greedy & A*",
        say: "Kalau AI punya perkiraan seberapa dekat ia dengan tujuan, pencarian bisa jauh lebih cepat. Perkiraan itu disebut heuristik.",
        body: `
          <p><b>Heuristik h(n)</b> adalah perkiraan biaya dari simpul n ke tujuan. Untuk peta jalan, contoh yang umum adalah <b>jarak garis lurus</b>.</p>
          <ul>
            <li><b>Greedy Best-First</b>: memilih simpul dengan h(n) terkecil. Cepat, tetapi bisa terjebak rute yang tampak dekat padahal mahal.</li>
            <li><b>A*</b>: memilih simpul dengan <b>f(n) = g(n) + h(n)</b>, yaitu biaya yang sudah ditempuh ditambah perkiraan sisa.</li>
          </ul>
          <p>A* dijamin optimal bila heuristiknya <b>admissible</b>: tidak pernah melebihi biaya sebenarnya. Jarak garis lurus admissible karena tidak ada jalan yang lebih pendek dari garis lurus.</p>
          <p>Heuristik juga <b>konsisten</b> bila h(n) ≤ biaya(n, n') + h(n') untuk setiap tetangga n'. Contoh lain: pada teka-teki 8-puzzle, jumlah kotak yang salah tempat dan <i>jarak Manhattan</i> keduanya admissible.</p>`,
        quiz: { q: "Pada A*, nilai f(n) dihitung dengan…", options: ["h(n) saja", "g(n) saja", "g(n) + h(n)", "g(n) × h(n)"], answer: 2 },
      },
      {
        title: "Pencarian Adversarial: Minimax",
        say: "Bagaimana kalau ada lawan yang juga berpikir? Kita belajar minimax, dasar AI permainan seperti catur dan tic-tac-toe.",
        body: `
          <p>Pada permainan dua pemain bergiliran, satu pemain (<b>MAX</b>) ingin nilai setinggi mungkin, lawannya (<b>MIN</b>) ingin serendah mungkin.</p>
          <ul>
            <li><b>Minimax</b> menelusuri pohon permainan sampai akhir, memberi nilai di daun (menang +, kalah −, seri 0), lalu menaikkan nilai: MAX memilih nilai terbesar, MIN memilih terkecil.</li>
            <li><b>Alpha-beta pruning</b> memangkas cabang yang pasti tidak akan dipilih. Hasilnya sama dengan minimax, tetapi simpul yang diperiksa jauh lebih sedikit.</li>
            <li>Untuk permainan besar dipakai <b>batas kedalaman</b> dan <b>fungsi evaluasi</b>, atau <b>Monte Carlo Tree Search</b> yang mensimulasikan banyak permainan acak.</li>
          </ul>
          <p>Tic-tac-toe cukup kecil sehingga minimax bisa menelusuri seluruh pohonnya: pemain sempurna tidak pernah kalah.</p>`,
        quiz: { q: "Apa keuntungan alpha-beta pruning dibanding minimax biasa?", options: ["Hasilnya lebih baik", "Memeriksa lebih sedikit simpul dengan hasil yang sama", "Bisa menang di setiap permainan", "Tidak butuh pohon permainan"], answer: 1 },
      },
      {
        title: "Constraint Satisfaction Problem",
        say: "Penjadwalan, pewarnaan peta, dan teka-teki N-Queens punya bentuk yang sama: memberi nilai ke variabel tanpa melanggar kendala.",
        body: `
          <p>Sebuah <b>CSP</b> terdiri dari <b>variabel</b>, <b>domain</b> nilai tiap variabel, dan <b>kendala</b>. Contoh: jadwal pemeliharaan gardu, variabelnya gardu, domainnya hari, kendalanya gardu yang berbagi penyulang tidak boleh padam bersamaan.</p>
          <ul>
            <li><b>Backtracking</b>: isi variabel satu per satu; bila terjadi pelanggaran, mundur dan coba nilai lain.</li>
            <li><b>Forward checking</b>: setelah memberi nilai, langsung hapus nilai yang bentrok dari domain tetangga. Bila ada domain kosong, mundur lebih awal.</li>
            <li><b>MRV</b> (<i>minimum remaining values</i>): pilih dulu variabel dengan sisa pilihan paling sedikit. <b>LCV</b>: coba dulu nilai yang paling sedikit membatasi tetangga.</li>
            <li><b>AC-3</b> menjaga konsistensi busur antar pasangan variabel sebelum dan selama pencarian.</li>
          </ul>
          <p>Bila tiga gardu saling bertetangga semua, jelas butuh minimal tiga hari berbeda.</p>`,
        quiz: { q: "Apa yang dilakukan forward checking?", options: ["Mengacak urutan variabel", "Menghapus nilai yang bentrok dari domain tetangga setelah satu variabel diisi", "Mencoba semua kombinasi sekaligus", "Mengubah kendala"], answer: 1 },
      },
      {
        title: "Logika & Sistem Pakar",
        say: "AI juga bisa menalar dari pengetahuan yang ditulis sebagai logika. Sistem pakar memakai aturan dari para ahli.",
        body: `
          <p><b>Logika proposisi</b> menyatakan fakta dengan simbol benar/salah dan operator DAN (∧), ATAU (∨), TIDAK (¬), JIKA-MAKA (→). Untuk pembuktian otomatis, kalimat diubah ke <b>CNF</b> lalu dipakai <b>resolusi</b> atau algoritma <b>DPLL</b>.</p>
          <p><b>Sistem pakar</b> terdiri dari:</p>
          <ul>
            <li><b>Basis pengetahuan</b>: aturan JIKA kondisi MAKA kesimpulan, misalnya dari ahli trafo.</li>
            <li><b>Mesin inferensi</b>: <b>forward chaining</b> berangkat dari fakta menuju kesimpulan; <b>backward chaining</b> berangkat dari hipotesis lalu mencari fakta pendukung.</li>
            <li><b>Memori kerja</b>: fakta kasus yang sedang diperiksa.</li>
          </ul>
          <p>Contoh di kelistrikan: <b>analisis gas terlarut</b> pada minyak trafo. Gas tertentu muncul saat ada busur api, peluahan sebagian, atau panas berlebih, sehingga cocok dibuat aturan diagnosis.</p>`,
        quiz: { q: "Forward chaining bekerja dengan cara…", options: ["Mulai dari kesimpulan lalu mencari bukti", "Mulai dari fakta yang diketahui lalu menerapkan aturan sampai tidak ada fakta baru", "Menebak acak", "Melatih jaringan saraf"], answer: 1 },
      },
      {
        title: "Machine Learning & Klasifikasi",
        // Video dari channel YouTube dosen (id = bagian setelah watch?v=)
        videos: [
          { id: "b7FqqT6lm_4", title: "Cara Memilih Metode Machine Learning yang Cocok untuk Skripsi", len: "2:20" },
          { id: "oKtOTCnjZNs", title: "KNN: Cara Kerja K-Nearest Neighbors dan Memilih Nilai K", len: "1:34" },
          { id: "TMecR8JBge8", title: "Random Forest: Cara Kerja dan Kapan Cocok Dipakai", len: "1:49" },
          { id: "FJOCPrMRbRI", title: "XGBoost: Pohon Kecil yang Saling Memperbaiki", len: "1:37" },
          { id: "c-MaaIeownw", title: "SVM: Margin, Support Vector, dan Nilai C", len: "1:31" },
          { id: "LvGxTxwj5Is", title: "K-Means: Mengelompokkan Data Tanpa Label", len: "1:30" },
          { id: "1jNe20zhQHs", title: "Confusion Matrix: Akurasi, Precision, Recall, dan F1", len: "1:37" },
          { id: "_ICav7A_X0A", title: "Memilih Ukuran Evaluasi untuk Setiap Metode Machine Learning", len: "1:26" },
        ],
        say: "Kalau aturan sulit ditulis, biarkan komputer belajar dari contoh. Inilah machine learning.",
        body: `
          <p><b>Machine learning</b> membuat model dari data. Tiga jenis utama: <b>supervised</b> (data berlabel), <b>unsupervised</b> (mencari pola tanpa label, misalnya k-means), dan <b>reinforcement learning</b> (belajar dari hadiah).</p>
          <ul>
            <li><b>Klasifikasi</b> memprediksi kategori, misalnya inverter normal / rusak.</li>
            <li><b>k-Nearest Neighbor</b>: label data baru = mayoritas label dari k data latih terdekat. k kecil peka derau, k besar terlalu halus.</li>
            <li><b>Pohon keputusan</b> dan <b>Naive Bayes</b> adalah pengklasifikasi populer lainnya.</li>
            <li>Data dibagi <b>latih</b> dan <b>uji</b>; kinerja diukur dengan <b>akurasi</b>, <i>precision</i>, <i>recall</i>, dan <b>confusion matrix</b>.</li>
            <li><b>Normalisasi fitur</b> penting untuk metode berbasis jarak: fitur dengan rentang besar tidak boleh mendominasi.</li>
            <li>Data tidak seimbang (gangguan jarang terjadi) bisa ditangani dengan teknik seperti <b>SMOTE</b>.</li>
          </ul>`,
        quiz: { q: "Mengapa normalisasi fitur penting untuk k-NN?", options: ["Agar data latih bertambah", "Agar fitur dengan rentang angka besar tidak mendominasi perhitungan jarak", "Agar k selalu ganjil", "Agar model tidak perlu data uji"], answer: 1 },
      },
      {
        title: "Regresi & Prakiraan Beban",
        // Video dari channel YouTube dosen (id = bagian setelah watch?v=)
        videos: [
          { id: "-EKT7H51fkY", title: "MAE dan MAPE: Mengukur Kesalahan Prediksi Angka", len: "1:26" },
        ],
        say: "Regresi memprediksi angka, misalnya beban listrik besok. Kita belajar bagaimana model memperbaiki dirinya dengan gradient descent.",
        body: `
          <p><b>Regresi linear</b> memodelkan hubungan y = w·x + b. Contoh: beban puncak (MW) naik saat suhu tinggi karena pemakaian pendingin ruangan.</p>
          <ul>
            <li><b>Fungsi loss</b> MSE = rata-rata (prediksi − aktual)². Tujuan belajar: membuat MSE sekecil mungkin.</li>
            <li><b>Gradient descent</b>: hitung kemiringan loss terhadap w dan b, lalu geser w dan b sedikit ke arah yang menurunkan loss: w ← w − α·∂L/∂w.</li>
            <li><b>Learning rate α</b> terlalu kecil membuat belajar lambat; terlalu besar membuat loss melonjak (<b>divergen</b>).</li>
            <li><b>Epoch</b> = satu kali seluruh data dipakai untuk memperbarui model.</li>
          </ul>
          <p>Prakiraan beban, produksi PLTS dan PLTB adalah aplikasi AI paling banyak di sistem tenaga. Model lanjutan memakai deret waktu, LSTM, atau transformer.</p>`,
        quiz: { q: "Jika learning rate terlalu besar, yang biasanya terjadi adalah…", options: ["Loss turun sangat mulus", "Loss melonjak dan model divergen", "Model tidak berubah sama sekali", "Data uji bertambah"], answer: 1 },
      },
      {
        title: "Jaringan Saraf & Diagnosis Sinyal",
        // Video dari channel YouTube dosen (id = bagian setelah watch?v=)
        videos: [
          { id: "Su6rsLT541A", title: "YOLO untuk Pemula: Deteksi Objek, Label, IoU, dan mAP", len: "1:58" },
        ],
        say: "Jaringan saraf tiruan adalah dasar deep learning. Kita lihat cara kerjanya dan pemakaiannya untuk mendiagnosis gangguan dari sinyal listrik.",
        body: `
          <p><b>Neuron tiruan</b> menjumlahkan masukan berbobot, menambah bias, lalu melewati <b>fungsi aktivasi</b> (sigmoid, ReLU). <b>Perceptron</b> satu lapis hanya bisa memisahkan data yang terpisah garis lurus.</p>
          <ul>
            <li><b>Multilayer perceptron</b> menumpuk beberapa lapisan tersembunyi sehingga bisa mempelajari pola tidak linear.</li>
            <li>Bobot dilatih dengan <b>backpropagation</b> + gradient descent.</li>
            <li><b>CNN</b> cocok untuk gambar atau spektrogram; <b>LSTM</b>/<b>transformer</b> untuk deret waktu.</li>
          </ul>
          <p>Contoh diagnosis inverter dan motor listrik: sinyal arus diolah dulu dengan <b>FFT</b> (melihat harmonik dan <b>THD</b>), <b>STFT</b> (spektrogram), atau <b>wavelet</b>, lalu fitur atau gambarnya dimasukkan ke jaringan saraf. <b>Autoencoder</b> bisa mendeteksi kondisi tidak normal hanya dari data normal.</p>`,
        quiz: { q: "Teknik yang mengubah sinyal arus menjadi komponen frekuensi untuk melihat harmonik adalah…", options: ["FFT", "Backtracking", "Minimax", "k-means"], answer: 0 },
      },
      {
        title: "Reinforcement Learning & AI untuk Energi",
        say: "Materi terakhir: agen yang belajar dari pengalaman, dan bagaimana AI dipakai secara bertanggung jawab di sistem energi.",
        body: `
          <p>Pada <b>reinforcement learning</b>, agen berada di suatu <b>state</b>, memilih <b>aksi</b>, lalu menerima <b>reward</b>. Tujuannya memaksimalkan total reward jangka panjang.</p>
          <ul>
            <li><b>Q-learning</b> menyimpan nilai Q(s, a) dan memperbaruinya: Q ← Q + α [r + γ·max Q(s', a') − Q].</li>
            <li><b>γ (gamma)</b> mengatur seberapa penting hadiah masa depan; <b>ε (epsilon)</b> mengatur seberapa sering agen mencoba aksi acak (<b>eksplorasi</b>) dibanding memakai pengetahuan (<b>eksploitasi</b>).</li>
            <li>Untuk masalah besar dipakai <b>deep RL</b> (misalnya DQN), di mana tabel Q diganti jaringan saraf.</li>
          </ul>
          <p>Riset AI energi saat ini: RL untuk pengaturan topologi jaringan dan <i>demand response</i>, graph neural network untuk mengatasi kemacetan aliran daya, dan LLM untuk dokumen kontrak listrik.</p>
          <p><b>Etika</b>: keputusan AI di sistem kritis harus dapat dijelaskan, diuji keamanannya, menjaga privasi data pelanggan, dan tetap diawasi manusia.</p>`,
        quiz: { q: "Pada Q-learning, parameter ε (epsilon) mengatur…", options: ["Seberapa sering agen mencoba aksi acak", "Besarnya hadiah", "Jumlah kotak di grid", "Kecepatan komputer"], answer: 0 },
      },
    ],
  },
  {
    id: "struktur-data",
    title: "Struktur Data & Algoritma",
    code: "SD201",
    teacher: "Bu Arisa",
    color: "#0f9b8e",
    // Ruang 3D: kelas dengan patung pohon BST, menara stack, rak array, dan meja praktik (DSA Workbench di laptop)
    room: "dsalab",
    description:
      "Array, pencarian, pengurutan, stack, queue, linked list, pohon, hashing, dan graf. Setiap algoritma bisa dilihat berjalan langkah demi langkah di DSA Workbench, lengkap dengan kode C-nya.",
    resetText: "Semua isi stack, queue, linked list, pohon, tabel hash, dan riwayat percobaan dihapus.",
    // Praktikum: dikerjakan di DSA Workbench (laptop di meja praktik). s = status lab, s.$ = API (js/dsasim.js)
    practicums: [
      {
        title: "Linear Search vs Binary Search",
        tool: "search",
        after: 2,
        say: "Praktikum pertama: mencari NIM di daftar mahasiswa. Bandingkan berapa kali komputer harus membandingkan data dengan linear search dan binary search.",
        intro: "Daftar berisi 16 NIM yang sudah terurut. Jalankan kedua algoritma dan perhatikan jumlah perbandingannya.",
        steps: [
          { text: "Isi NIM <code>226</code>, lalu tekan <b>▶ Linear Search</b>. Hitung berapa sel yang diperiksa satu per satu dari indeks 0", tool: "search", check: (s) => s.$.searched("linear", true) },
          { text: "Dengan NIM yang sama, tekan <b>▶ Binary Search</b>. Perhatikan <code>low</code>, <code>high</code>, dan <code>mid</code>: setiap langkah membuang separuh data<br><small>💡 mid = (low + high) / 2. Bila a[mid] lebih kecil dari yang dicari, cari di kanan (low = mid + 1); bila lebih besar, cari di kiri (high = mid − 1).</small>", tool: "search", check: (s) => s.$.searched("binary", true) },
          { text: "Cari NIM yang <b>tidak ada</b>, misalnya <code>180</code>, dengan binary search. Lihat kapan pencarian berhenti (low &gt; high)", tool: "search", check: (s) => s.$.searched("binary", false) },
          { text: "Jawab pertanyaan kesimpulan di bawah alat", tool: "search", check: (s) => s.$.answered("search") },
        ],
      },
      {
        title: "Sorting Dasar: Bubble, Selection, Insertion",
        tool: "sort",
        after: 3,
        say: "Sekarang kita mengurutkan nilai ujian. Jalankan tiga algoritma sorting dasar pada data yang sama dan bandingkan jumlah perbandingan dan pertukarannya.",
        intro: "Gunakan n = 16 dan data yang sama untuk ketiga algoritma, supaya perbandingannya adil.",
        steps: [
          { text: "Pastikan jumlah data <b>n = 16</b>, lalu jalankan <b>▶ Bubble Sort</b>. Perhatikan elemen terbesar \"menggelembung\" ke kanan di setiap putaran", tool: "sort", check: (s) => s.sort.runs.some((r) => r.algo === "bubble" && r.n === 16) },
          { text: "Pada data yang sama jalankan <b>▶ Selection Sort</b>. Jumlah pertukarannya jauh lebih sedikit, karena setiap putaran hanya menukar minimum ke depan", tool: "sort", check: (s) => s.$.sortedSame(["bubble", "selection"], 16) },
          { text: "Jalankan <b>▶ Insertion Sort</b> pada data yang sama, lalu bandingkan ketiganya di tabel <b>Perbandingan kinerja</b>", tool: "sort", check: (s) => s.$.sortedSame(["bubble", "selection", "insertion"], 16) },
          { text: "Jawab pertanyaan kesimpulan pertama (insertion sort)", tool: "sort", check: (s) => s.$.answered("sort1") },
        ],
      },
      {
        title: "Merge Sort & Quick Sort",
        tool: "sort",
        after: 4,
        say: "Algoritma sorting yang cepat memakai strategi divide and conquer: pecah masalah menjadi bagian kecil, selesaikan, lalu gabungkan.",
        intro: "Pakai n = 32 supaya perbedaan O(n²) dan O(n log n) terlihat jelas.",
        steps: [
          { text: "Ubah jumlah data menjadi <b>n = 32</b>, lalu jalankan <b>▶ Bubble Sort</b> sebagai pembanding", tool: "sort", check: (s) => s.sort.runs.some((r) => r.algo === "bubble" && r.n === 32) },
          { text: "Pada data yang sama jalankan <b>▶ Merge Sort</b>. Perhatikan bagian-bagian kecil yang digabung menjadi bagian terurut yang makin besar", tool: "sort", check: (s) => s.$.mergeBeatsBubble() },
          { text: "Jalankan <b>▶ Quick Sort</b>. Pivot (elemen terakhir) dipindah ke posisi akhirnya, lalu kiri dan kanannya diurutkan secara rekursif", tool: "sort", check: (s) => s.$.sortedSame(["bubble", "merge", "quick"], 32) },
          { text: "Jawab pertanyaan kesimpulan kedua (merge sort)", tool: "sort", check: (s) => s.$.answered("sort2") },
        ],
      },
      {
        title: "Stack: Push, Pop, dan Notasi Postfix",
        tool: "stack",
        after: 5,
        say: "Stack seperti tumpukan piring. Kita coba operasi dasarnya, lalu memakainya untuk mengubah ekspresi matematika menjadi postfix.",
        intro: "Kapasitas stack 6. Coba sampai terjadi overflow, lalu pakai stack untuk menghitung ekspresi.",
        steps: [
          { text: "<b>Push</b> minimal 3 nilai (misalnya A, B, C), lalu <b>Pop</b> satu kali. Nilai mana yang keluar?", tool: "stack", check: (s) => s.stack.ops.push >= 3 && s.stack.ops.pop >= 1 },
          { text: "Terus <b>Push</b> sampai stack penuh, lalu push sekali lagi sampai muncul pesan <b>Stack overflow</b><br><small>💡 Di C: <code>if (top == MAX - 1)</code> berarti stack penuh.</small>", tool: "stack", check: (s) => s.stack.overflow },
          { text: "Konversi ekspresi <code>(3+4)*2-5</code> ke postfix dan hitung hasilnya dengan tombol <b>▶ Konversi &amp; hitung</b>. Hasilnya harus <code>3 4 + 2 * 5 -</code> = 9", tool: "stack", check: (s) => s.$.convertedWithParens() },
          { text: "Jawab pertanyaan kesimpulan", tool: "stack", check: (s) => s.$.answered("stack") },
        ],
      },
      {
        title: "Queue Linear & Circular Queue",
        tool: "queue",
        after: 6,
        say: "Antrian loket akademik adalah queue: yang datang pertama dilayani pertama. Kita lihat kelemahan queue linear dan bagaimana circular queue mengatasinya.",
        intro: "Kapasitas queue 5. Mulai dari mode Queue linear.",
        steps: [
          { text: "Di mode <b>Queue linear</b>: <b>Enqueue</b> 5 kali sampai penuh, lalu <b>Dequeue</b> 2 kali", tool: "queue", check: (s) => s.queue.ops.enq >= 5 && s.queue.ops.deq >= 2 },
          { text: "Coba <b>Enqueue</b> lagi. Queue mengaku penuh padahal 2 slot depan kosong. Inilah <b>penuh semu</b>", tool: "queue", check: (s) => s.queue.falseFull },
          { text: "Pindah ke <b>Circular queue</b>. Enqueue 5 kali, dequeue 1 kali, lalu enqueue lagi sampai <code>rear</code> berputar ke indeks 0<br><small>💡 rear = (rear + 1) % MAX</small>", tool: "queue", check: (s) => s.queue.wrapped },
          { text: "Jawab pertanyaan kesimpulan", tool: "queue", check: (s) => s.$.answered("queue") },
        ],
      },
      {
        title: "Singly Linked List",
        tool: "list",
        after: 7,
        say: "Linked list menyimpan data di node-node yang saling menunjuk. Kita sisipkan dan hapus node hanya dengan mengubah pointer.",
        intro: "Perhatikan kolom alamat (0x…) dan pointer next di setiap node.",
        steps: [
          { text: "Buat list <code>10 → 30</code>: isi 10 lalu <b>Insert di head</b>, kemudian isi 30 lalu <b>Insert di tail</b>", tool: "list", check: (s) => s.list.ops.head >= 1 && s.list.ops.tail >= 1 },
          { text: "Isi nilai <code>20</code> dan kolom <b>Sisip setelah</b> = <code>10</code>, lalu tekan <b>Insert setelah</b>. List menjadi <code>10 → 20 → 30</code><br><small>💡 new->next = p->next; p->next = new; tidak ada elemen yang digeser.</small>", tool: "list", check: (s) => s.list.ops.after >= 1 },
          { text: "Hapus node di <b>tengah</b> (misalnya 20) dengan <b>Delete</b>, lalu cari sebuah nilai dengan <b>Search</b>", tool: "list", check: (s) => s.list.ops.delMid >= 1 && s.list.ops.search >= 1 },
          { text: "Jawab pertanyaan kesimpulan", tool: "list", check: (s) => s.$.answered("list") },
        ],
      },
      {
        title: "Binary Search Tree & Traversal",
        tool: "bst",
        after: 8,
        say: "Kita bangun pohon pencarian biner, lalu menelusurinya dengan tiga cara. Lihat juga patung pohon di sebelah kanan kelas.",
        intro: "Masukkan kunci satu per satu atau pakai contoh 50, 30, 70, 20, 40, 60, 80.",
        steps: [
          { text: "Bangun pohon dengan minimal 7 kunci: <b>Insert</b> satu per satu (50, 30, 70, 20, 40, 60, 80) atau tekan <b>Isi contoh</b>", tool: "bst", check: (s) => (s.bst.maxSize || 0) >= 7 },
          { text: "<b>Search</b> kunci <code>60</code>. Perhatikan jalurnya: 50 → 70 → 60, cukup 3 perbandingan", tool: "bst", check: (s) => s.bst.ops.search >= 1 },
          { text: "Jalankan <b>Inorder</b>, <b>Preorder</b>, dan <b>Postorder</b>. Mana yang hasilnya terurut?", tool: "bst", check: (s) => !!(s.bst.trav.in && s.bst.trav.pre && s.bst.trav.post) },
          { text: "<b>Delete</b> node yang punya <b>dua anak</b> (misalnya 30) dan lihat penggantinya (successor inorder)", tool: "bst", check: (s) => s.bst.ops.del2 >= 1 },
          { text: "Jawab pertanyaan kesimpulan", tool: "bst", check: (s) => s.$.answered("bst") },
        ],
      },
      {
        title: "Hash Table: Linear Probing & Chaining",
        tool: "hash",
        after: 9,
        say: "Hash table bisa menemukan data hampir seketika. Tantangannya: dua kunci bisa jatuh ke slot yang sama. Kita coba dua cara mengatasinya.",
        intro: "Fungsi hash h(k) = k mod 11. Kunci 22, 33, dan 44 semuanya jatuh ke slot 0.",
        steps: [
          { text: "Mode <b>Linear probing</b>: insert <code>22</code>, <code>33</code>, <code>44</code>. Ketiganya bentrok di slot 0 sehingga maju ke slot berikutnya", tool: "hash", check: (s) => s.hash.linCollisions >= 2 },
          { text: "<b>Search</b> kunci <code>44</code>. Berapa slot yang diperiksa?", tool: "hash", check: (s) => s.hash.searches >= 1 },
          { text: "Pindah ke <b>Chaining</b> dan insert lagi <code>22</code> dan <code>33</code>. Collision disimpan sebagai rantai (linked list) di slot yang sama", tool: "hash", check: (s) => s.hash.chainCollisions >= 1 },
          { text: "Jawab pertanyaan kesimpulan", tool: "hash", check: (s) => s.$.answered("hash") },
        ],
      },
      {
        title: "Graf: BFS, DFS, dan Dijkstra",
        tool: "graph",
        after: 10,
        say: "Praktikum terakhir: peta kampus sebagai graf. Telusuri dengan BFS dan DFS, lalu cari rute terpendek dari gerbang ke asrama dengan Dijkstra.",
        intro: "Simpul = gedung, sisi = jalan dengan jarak. Mulai dari Gerbang (G).",
        steps: [
          { text: "Jalankan <b>BFS</b>. BFS memakai <b>queue</b>: semua tetangga dekat dikunjungi dulu, lapis demi lapis", tool: "graph", check: (s) => s.$.graphRan("bfs") },
          { text: "Jalankan <b>DFS</b>. DFS memakai <b>stack</b>: menyusuri satu jalur sedalam mungkin sebelum mundur", tool: "graph", check: (s) => s.$.graphRan("dfs") },
          { text: "Jalankan <b>Dijkstra</b> untuk mencari rute terpendek dari Gerbang ke Asrama. Bandingkan dengan rute yang paling sedikit ruasnya (G → K → A)", tool: "graph", check: (s) => s.$.graphRan("dijkstra") },
          { text: "Jawab pertanyaan kesimpulan", tool: "graph", check: (s) => s.$.answered("graph") },
        ],
      },
    ],
    modules: [
      {
        title: "Pengantar Struktur Data & Kompleksitas",
        say: "Selamat datang di Struktur Data dan Algoritma. Kita mulai dari pertanyaan penting: seberapa cepat sebuah algoritma, dan bagaimana mengukurnya.",
        body: `
          <p><b>Struktur data</b> adalah cara menyimpan dan mengatur data di memori supaya mudah dipakai. <b>Algoritma</b> adalah langkah-langkah yang jelas untuk menyelesaikan masalah.</p>
          <p>Kecepatan algoritma diukur dengan <b>notasi Big-O</b>: bagaimana jumlah langkah bertambah saat ukuran data <i>n</i> bertambah.</p>
          <ul>
            <li><b>O(1)</b>: konstan, misalnya mengambil a[5].</li>
            <li><b>O(log n)</b>: binary search. Data 1.000 cukup sekitar 10 langkah.</li>
            <li><b>O(n)</b>: memeriksa semua data satu per satu.</li>
            <li><b>O(n log n)</b>: merge sort, quick sort.</li>
            <li><b>O(n²)</b>: dua perulangan bersarang, misalnya bubble sort.</li>
          </ul>
          <p><b>Rekursi</b> adalah fungsi yang memanggil dirinya sendiri dengan masalah yang lebih kecil, sampai bertemu <b>kasus dasar</b>. Contoh: faktorial n! = n × (n−1)!, dengan 0! = 1, dan Menara Hanoi.</p>`,
        quiz: { q: "Algoritma dengan dua perulangan bersarang yang masing-masing berjalan n kali umumnya berkompleksitas…", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"], answer: 3 },
      },
      {
        title: "Array & Pencarian",
        say: "Array adalah struktur data paling dasar. Kita belajar mencari data di dalamnya dengan linear search dan binary search.",
        body: `
          <p><b>Array</b> menyimpan elemen bertipe sama di memori yang berurutan, sehingga a[i] bisa diakses langsung dalam O(1). Kekurangannya, ukurannya tetap dan menyisipkan di tengah harus menggeser elemen lain.</p>
          <ul>
            <li><b>Linear search</b>: periksa a[0], a[1], … sampai ketemu. Tidak perlu data terurut. Kompleksitas O(n).</li>
            <li><b>Binary search</b>: data <b>harus terurut</b>. Bandingkan dengan elemen tengah; bila lebih kecil cari di kiri, bila lebih besar cari di kanan. Setiap langkah membuang separuh data, sehingga O(log n).</li>
          </ul>
          <p>Contoh: mencari NIM di daftar 16 mahasiswa. Linear search bisa butuh 16 perbandingan, binary search paling banyak 5.</p>`,
        quiz: { q: "Syarat utama agar binary search bisa dipakai adalah…", options: ["Data harus terurut", "Data harus berjumlah genap", "Data harus berupa huruf", "Data harus disimpan di linked list"], answer: 0 },
      },
      {
        title: "Sorting Dasar",
        say: "Mengurutkan data adalah pekerjaan yang sangat sering dilakukan komputer. Kita mulai dari tiga algoritma sederhana.",
        body: `
          <ul>
            <li><b>Bubble sort</b>: bandingkan dua elemen bersebelahan dan tukar bila urutannya salah. Elemen terbesar \"menggelembung\" ke kanan di setiap putaran.</li>
            <li><b>Selection sort</b>: cari elemen terkecil di bagian yang belum terurut, lalu tukar ke depan. Jumlah pertukarannya paling banyak n−1.</li>
            <li><b>Insertion sort</b>: ambil elemen berikutnya dan sisipkan ke posisi yang tepat di bagian kiri yang sudah terurut, seperti menyusun kartu di tangan.</li>
          </ul>
          <p>Ketiganya berkompleksitas <b>O(n²)</b>. Insertion sort sangat cepat (mendekati O(n)) bila data sudah hampir terurut.</p>
          <p>Sebuah algoritma disebut <b>stabil</b> bila data bernilai sama tetap mempertahankan urutan aslinya. Bubble dan insertion sort stabil, selection sort tidak.</p>`,
        quiz: { q: "Algoritma mana yang bekerja seperti menyusun kartu di tangan satu per satu?", options: ["Bubble sort", "Selection sort", "Insertion sort", "Binary search"], answer: 2 },
      },
      {
        title: "Sorting Efisien: Merge Sort & Quick Sort",
        say: "Untuk data besar, kita butuh sorting yang lebih cepat. Kuncinya adalah divide and conquer.",
        body: `
          <p><b>Divide and conquer</b>: pecah masalah menjadi bagian lebih kecil, selesaikan masing-masing (biasanya dengan rekursi), lalu gabungkan hasilnya.</p>
          <ul>
            <li><b>Merge sort</b>: bagi array dua sampai tiap bagian berisi 1 elemen, lalu <b>gabungkan</b> dua bagian terurut menjadi satu. Selalu O(n log n), stabil, tetapi butuh memori tambahan.</li>
            <li><b>Quick sort</b>: pilih <b>pivot</b>, pindahkan elemen yang lebih kecil ke kiri dan yang lebih besar ke kanan (<i>partition</i>), lalu urutkan kedua sisi. Rata-rata O(n log n), tetapi O(n²) bila pivot selalu buruk, misalnya data sudah terurut dan pivot elemen terakhir.</li>
            <li><b>Heap sort</b> memakai struktur heap, juga O(n log n).</li>
          </ul>
          <p>Untuk n = 1.000, n² = 1.000.000 sedangkan n log n ≈ 10.000.</p>`,
        quiz: { q: "Langkah utama quick sort yang memisahkan elemen kecil dan besar terhadap pivot disebut…", options: ["Merge", "Partition", "Hashing", "Traversal"], answer: 1 },
      },
      {
        title: "Stack",
        say: "Stack bekerja seperti tumpukan piring: yang terakhir diletakkan, pertama diambil.",
        body: `
          <p><b>Stack</b> adalah struktur <b>LIFO</b> (<i>Last In First Out</i>). Operasinya:</p>
          <ul>
            <li><b>push(x)</b>: taruh x di atas (top).</li>
            <li><b>pop()</b>: ambil elemen teratas.</li>
            <li><b>peek()</b>: lihat elemen teratas tanpa mengambil.</li>
          </ul>
          <p>Dengan array, stack penuh bila <code>top == MAX−1</code> (<b>overflow</b>) dan kosong bila <code>top == −1</code> (<b>underflow</b>). Stack juga bisa dibuat dengan linked list sehingga ukurannya tidak terbatas.</p>
          <p>Kegunaan: tombol <b>Undo/Redo</b>, riwayat <b>Back</b> di browser, pemanggilan fungsi (<i>call stack</i>) termasuk rekursi, pengecekan kurung seimbang, dan mengubah ekspresi <b>infix</b> (3+4)*2 menjadi <b>postfix</b> 3 4 + 2 * yang mudah dihitung komputer.</p>`,
        quiz: { q: "Setelah push(1), push(2), push(3), lalu pop(), elemen di top adalah…", options: ["1", "2", "3", "Stack kosong"], answer: 1 },
      },
      {
        title: "Queue",
        say: "Queue adalah antrian: yang datang pertama dilayani pertama.",
        body: `
          <p><b>Queue</b> adalah struktur <b>FIFO</b> (<i>First In First Out</i>). Elemen masuk di belakang (<b>rear</b>) dengan <b>enqueue</b> dan keluar dari depan (<b>front</b>) dengan <b>dequeue</b>.</p>
          <ul>
            <li><b>Queue linear</b> berbasis array: setelah rear mencapai ujung array, queue dianggap penuh walaupun slot depan sudah kosong (<b>penuh semu</b>).</li>
            <li><b>Circular queue</b>: indeks berputar dengan <code>rear = (rear + 1) % MAX</code>, sehingga slot depan bisa dipakai ulang.</li>
            <li><b>Deque</b>: bisa masuk/keluar di kedua ujung. <b>Priority queue</b>: yang keluar dulu adalah prioritas tertinggi, biasanya dibuat dengan heap.</li>
          </ul>
          <p>Kegunaan: antrian loket dan call center, antrian cetak printer, penjadwalan proses di sistem operasi, buffer jaringan, dan BFS pada graf.</p>`,
        quiz: { q: "Pada circular queue berkapasitas 5, bila rear = 4 lalu enqueue berhasil, rear menjadi…", options: ["5", "0", "4", "−1"], answer: 1 },
      },
      {
        title: "Linked List",
        say: "Linked list menyimpan data di node yang tersebar di memori dan saling terhubung lewat pointer.",
        body: `
          <p>Setiap <b>node</b> berisi <b>data</b> dan <b>pointer next</b> ke node berikutnya. Node pertama ditunjuk oleh <b>head</b>; node terakhir menunjuk <code>NULL</code>.</p>
          <ul>
            <li><b>Singly linked list</b>: satu arah (next).</li>
            <li><b>Doubly linked list</b>: punya next dan prev, bisa ditelusuri dua arah.</li>
            <li><b>Circular linked list</b>: node terakhir menunjuk kembali ke head.</li>
          </ul>
          <p><b>Kelebihan</b> dibanding array: ukuran dinamis (malloc/free) dan sisip/hapus cukup mengubah pointer, O(1) bila posisinya sudah diketahui. <b>Kekurangan</b>: tidak bisa akses langsung a[i]; mencari elemen ke-i harus menelusuri dari head, O(n), dan butuh memori tambahan untuk pointer.</p>`,
        quiz: { q: "Pada singly linked list, node terakhir ditandai dengan…", options: ["next = NULL", "next = head", "data = 0", "prev = NULL"], answer: 0 },
      },
      {
        title: "Tree & Binary Search Tree",
        say: "Tree adalah struktur bercabang seperti silsilah keluarga atau folder di komputer. Lihat patung pohon di sebelah kanan kelas.",
        body: `
          <p><b>Tree</b> terdiri dari node dengan satu <b>root</b>, dan setiap node punya <b>anak</b>. Node tanpa anak disebut <b>daun</b>. <b>Binary tree</b>: setiap node maksimal dua anak (kiri dan kanan).</p>
          <p><b>Binary Search Tree (BST)</b>: semua kunci di subpohon kiri lebih kecil dari node, semua di kanan lebih besar. Pencarian, sisip, dan hapus rata-rata O(log n), tetapi O(n) bila pohon berat sebelah. AVL dan red-black tree menjaga pohon tetap seimbang.</p>
          <ul>
            <li><b>Inorder</b> (kiri, akar, kanan) menghasilkan kunci terurut.</li>
            <li><b>Preorder</b> (akar, kiri, kanan) dipakai untuk menyalin pohon.</li>
            <li><b>Postorder</b> (kiri, kanan, akar) dipakai untuk menghapus pohon dan menghitung <b>expression tree</b>.</li>
          </ul>
          <p>Menghapus node dengan dua anak: ganti nilainya dengan <b>successor inorder</b> (nilai terkecil di subpohon kanan). <b>Heap</b> adalah binary tree lengkap dengan induk selalu ≥ anaknya (max-heap), dasar priority queue dan heap sort.</p>`,
        quiz: { q: "Di BST, nilai terkecil selalu berada di…", options: ["Node paling kiri", "Root", "Node paling kanan", "Daun mana saja"], answer: 0 },
      },
      {
        title: "Hashing",
        say: "Bagaimana mesin pencari dan database menemukan data hampir seketika? Salah satu kuncinya adalah hashing.",
        body: `
          <p><b>Hash table</b> menyimpan data di slot yang ditentukan oleh <b>fungsi hash</b>. Contoh metode pembagian: <code>h(k) = k mod m</code>, dengan m sebaiknya bilangan prima.</p>
          <p>Bila dua kunci menghasilkan slot yang sama, terjadi <b>collision</b>. Cara mengatasinya:</p>
          <ul>
            <li><b>Chaining</b>: setiap slot berisi linked list; kunci yang bentrok ditambahkan ke rantai.</li>
            <li><b>Open addressing</b>: cari slot kosong lain. <b>Linear probing</b> mencoba h, h+1, h+2, …; <b>quadratic probing</b> h+1², h+2², …; <b>double hashing</b> memakai fungsi hash kedua.</li>
          </ul>
          <p>Rata-rata pencarian O(1). <b>Load factor</b> α = jumlah data / ukuran tabel; bila terlalu tinggi, collision makin sering dan tabel perlu diperbesar (<i>rehashing</i>).</p>`,
        quiz: { q: "Dengan h(k) = k mod 10, kunci 25 dan 35 akan…", options: ["Masuk slot berbeda", "Bentrok di slot 5", "Bentrok di slot 2", "Ditolak"], answer: 1 },
      },
      {
        title: "Graf",
        say: "Materi terakhir: graf. Peta jalan, jaringan komputer, dan media sosial semuanya bisa dimodelkan sebagai graf.",
        body: `
          <p><b>Graf</b> G = (V, E) terdiri dari <b>simpul</b> (vertex) dan <b>sisi</b> (edge). Graf bisa <b>berarah</b> atau tidak, dan <b>berbobot</b> (misalnya jarak) atau tidak.</p>
          <p>Representasi: <b>matriks ketetanggaan</b> (array 2D, cocok untuk graf padat) dan <b>daftar ketetanggaan</b> (array of linked list, hemat untuk graf jarang).</p>
          <ul>
            <li><b>BFS</b> (Breadth-First Search) memakai <b>queue</b>, mengunjungi lapis demi lapis. Menemukan rute dengan jumlah sisi paling sedikit.</li>
            <li><b>DFS</b> (Depth-First Search) memakai <b>stack</b> atau rekursi, menyusuri sedalam mungkin. Dipakai untuk mendeteksi siklus dan <i>topological sort</i>.</li>
            <li><b>Dijkstra</b> mencari rute terpendek pada graf berbobot non-negatif: selalu ambil simpul dengan jarak sementara terkecil, lalu perbarui jarak tetangganya.</li>
            <li><b>Minimum spanning tree</b> (Prim, Kruskal) menghubungkan semua simpul dengan total bobot minimum.</li>
          </ul>`,
        quiz: { q: "Struktur data pembantu yang dipakai BFS adalah…", options: ["Stack", "Queue", "Hash table", "Heap"], answer: 1 },
      },
    ],
  },
  // Kelas berikut masih contoh nama (belum ada materi). Hapus "comingSoon"
  // dan isi "modules" untuk membukanya.
  ...[
    ["basis-data", "Basis Data", "BD202", "#c2410c"],
    ["pemrograman-web", "Pemrograman Web", "PW301", "#7c3aed"],
  ].map(([id, title, code, color]) => ({
    id, title, code, color, teacher: "Bu Arisa", comingSoon: true,
    description: "Kelas ini segera dibuka.", modules: [],
  })),
];
