# Ruang Data Center (Cloud Computing)

Mata kuliah dengan `room: "datacenter"` di `js/courses.js` memakai ruang data center 3D (`js/datacenter.js`):

- **Rak compute** (biru), **rak storage** (hijau), **rak jaringan inti** (oranye: spine + router/firewall border),
  **rak controller** (ungu: control plane, mis. OpenStack/Kubernetes), dan **pendingin CRAC**.
- Setiap rak punya switch Top-of-Rack di atasnya; bola cahaya di rak kabel menggambarkan lalu lintas data
  (biru = data ke spine, ungu = perintah dari controller, kuning = alur membuat VM).
- Kolom `rack` pada tiap materi menentukan rak yang disorot dan dibuka. Rak materi yang belum terbuka tampil gelap dan terkunci.
- Klik rak untuk melihat penjelasannya (teks diatur di `racks` pada data mata kuliah).
- **Perangkat & port** (`js/hardware.js`, tampilan `js/rackview.js`): setiap rak berisi perangkat bermerek nyata
  (Arista 7050SX3 leaf, Cisco Nexus 9336C-FX2 spine, Juniper MX204, Palo Alto PA-5220, Dell PowerEdge R750,
  HPE ProLiant DL380, Supermicro SuperStorage, Vertiv Liebert) lengkap dengan posisi U dan port (RJ45, SFP+, SFP28,
  QSFP28). Daftar port disederhanakan untuk belajar. Di sesi Praktikum kabel bisa dicabut/dipasang; konektor harus
  cocok, dan dampaknya dihitung: rak tanpa uplink terputus dari spine (EC2 tidak memakai host-nya), kuorum
  controller (min. 2 dari 3), replikasi S3 (min. 2 rak storage), dan jalur internet ODF → router → firewall → spine.

## Materi & praktikum Cloud Computing (berbasis AWS)

- **Sesi Materi** (`#kelas-cloud-computing`): 10 materi mengikuti urutan topik AWS Cloud Foundations / AWS Certified
  Cloud Practitioner (konsep cloud, ekonomi & penagihan, infrastruktur global, keamanan & IAM, VPC, EC2, storage,
  database, arsitektur, Auto Scaling & monitoring). Teks ditulis ulang dalam Bahasa Indonesia.
- **Sesi Praktikum** (`#praktikum-cloud-computing`): 8 praktikum dikerjakan lewat **laptop di rak laptop geser pada rak CTRL-01** ruang
  data center yang membuka *Konsol Cloud Simulasi* (`js/console.js`, logika di `js/cloudsim.js`): menyalakan data
  center, kabel & port (redundansi uplink, jalur ISP cadangan), IAM, VPC, EC2 + key pair + security group + SSH, Apache + Elastic IP, EBS + S3 website, AMI + Auto Scaling +
  CloudWatch. Setiap langkah dicek otomatis; praktikum terbuka setelah materi terkait selesai.
- Rak di ruangan 3D ikut bereaksi: rak mati tampak gelap, pendingin CRAC dan aliran udara mengikuti status, jumlah
  instans/volume tampil di label rak, dan bola cahaya menunjukkan alur setiap aksi.
- Ini simulasi untuk belajar, bukan konsol AWS asli; tidak ada sumber daya cloud sungguhan yang dibuat.
- Kerangka topik diadaptasi dari repositori [Amey-Thakur/AWS-CERTIFIED-CLOUD-PRACTITIONER-CLF-C01](https://github.com/Amey-Thakur/AWS-CERTIFIED-CLOUD-PRACTITIONER-CLF-C01) (CC BY 4.0).
  Slide AWS Academy, buku, dan kumpulan soal ujian di repositori itu tidak disalin.

---

[← Kembali ke README](../README.md)
