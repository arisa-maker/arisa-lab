# Virtual Lab

Prototipe virtual lab mata kuliah: kelas 3D dengan guru dan mahasiswa virtual,
materi terbuka bertahap (satu per satu), dan identitas minimal (Google atau nama + email).

Situs statis murni (HTML, CSS, JavaScript + Three.js yang sudah disertakan di `vendor/`),
tanpa proses build, sehingga bisa langsung di-deploy ke GitHub Pages.

## Cara kerja

- Pengunjung memilih kelas dan langsung bisa membuka **materi 1** tanpa identitas.
- Setiap materi diakhiri satu pertanyaan dari "teman sekelas". Materi berikutnya terbuka setelah dijawab benar.
- Untuk membuka materi ke-2 dan seterusnya, pengunjung mengisi **nama + email** atau **masuk dengan Google** (sekali saja, tanpa absensi).
- Guru virtual "berbicara" lewat balon teks; suara (text-to-speech bahasa Indonesia) bisa diaktifkan.
- Progres dan identitas disimpan di browser pengunjung (localStorage).

## Mengubah isi

- **Mata kuliah & materi**: `js/courses.js`. Salin satu objek kursus untuk menambah kelas baru.
- **Pengaturan**: `js/config.js`
  - `googleClientId`: isi Client ID OAuth Google (tipe *Web application*, tambahkan domain GitHub Pages di *Authorized JavaScript origins*) untuk memunculkan tombol Google.
  - `askIdentityAfter`: `1` = identitas diminta setelah materi pertama, `0` = sebelum mulai.

## Menjalankan lokal

```bash
python3 -m http.server 8000
# buka http://localhost:8000
```

## Deploy

GitHub Pages: Settings → Pages → Source: *GitHub Actions* (workflow `.github/workflows/pages.yml` sudah tersedia).
