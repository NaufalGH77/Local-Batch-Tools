# Roadmap & Tahapan Pengembangan — LocalBatch

Dokumen ini menjabarkan rincian konsep arsitektur, alur kerja pengguna (*user flow*), dan pembagian fase pengembangan untuk proyek **Batch Utility Tool**.

---

## Arsitektur Alur Pemrosesan Lokal

```text
[Perangkat Pengguna: Desktop / Mobile Browser]
   │
   ├── 1. Pilih Banyak File (Dropzone / Galeri HP)
   ├── 2. Masuk ke File Queue (Client State + Thumbnail Preview)
   ├── 3. Atur Parameter Batch (Kualitas, Format, Rentang Halaman)
   ├── 4. Eksekusi di Web Worker (Non-blocking UI, 100% di RAM perangkat)
   │       ├── Image Engine (Canvas / browser-image-compression)
   │       └── PDF Engine (pdf-lib / pdfjs-dist)
   └── 5. Hasil:
           ├── Unduh per file
           └── Bundling otomatis ke .zip (jszip)
```

> **Catatan Akses Lintas Perangkat (Desktop ↔ Mobile):**
> Aplikasi dijalankan secara lokal di PC (misalnya pada `0.0.0.0:3000`). Selama HP berada di jaringan Wi-Fi yang sama, pengguna dapat membuka alamat IP lokal PC dari browser HP. Karena pemrosesan berjalan di browser (*client-side*), file yang dipilih dari HP tetap diproses langsung di HP tanpa dikirim melalui jaringan.

---

## Tahap 1: Fondasi Proyek & UI Core (MVP Setup)
**Tujuan:** Menyiapkan kerangka aplikasi yang bersih, responsif untuk desktop dan mobile, serta komponen inti yang dipakai bersama oleh semua tool.

- **Deliverables:**
  - Inisialisasi proyek (React + TypeScript + Tailwind CSS / Next.js).
  - Desain *Tool Hub* (halaman utama berisi kartu menu: Compress Image, Convert Image, Merge PDF, Split PDF, Images to PDF).
  - Komponen **Batch Dropzone** (support drag-and-drop di desktop, multi-file picker di mobile, validasi tipe & batas ukuran peringatan).
  - Komponen **File Queue Manager** (tampilan daftar antrean file, ukuran awal, status `waiting / processing / done / error`, hapus item, clear all).
  - Layout responsif: sidebar/header rapi di desktop, navigasi ringkas & panel pengaturan ramah sentuhan di mobile.

---

## Tahap 2: Batch Image Utility
**Tujuan:** Menyelesaikan fitur pengolahan gambar massal sebagai modul fungsional pertama.

- **Deliverables:**
  - **Batch Image Compression**:
    - Slider kualitas (10% – 100%) dan opsi *Max Width/Height*.
    - Perbandingan ukuran (*Before → After* dan persentase penghematan total).
    - Opsi hapus metadata EXIF (lokasi, kamera) untuk privasi ekstra.
  - **Batch Image Format Converter**:
    - Konversi antar format `JPG`, `PNG`, `WebP` (dan `HEIC` ke `JPG/PNG` jika dibutuhkan untuk foto iPhone).
    - Pengaturan warna latar belakang untuk konversi gambar transparan (`PNG → JPG`).
  - **Web Worker & Export ZIP**:
    - Proses berjalan di background thread agar UI tetap lancar saat mengolah 20–50+ foto.
    - Tombol **Download All (.zip)** dan tombol unduh per file.

---

## Tahap 3: PDF Utility (Merge, Split, Organize & Image ↔ PDF)
**Tujuan:** Menghadirkan alat pengelolaan dokumen PDF yang aman tanpa upload ke layanan cloud.

- **Deliverables:**
  - **Merge PDF**:
    - Gabung beberapa PDF sekaligus.
    - Pengaturan urutan file (drag-and-drop di desktop + tombol panah atas/bawah yang nyaman di layar HP).
  - **Split & Organize PDF**:
    - Render thumbnail tiap halaman menggunakan `pdfjs-dist`.
    - Mode pisah: *Extract semua halaman menjadi file terpisah*, *Rentang halaman* (misal `1-3, 5`), atau *Klik/pilih halaman tertentu*.
    - Tambahan fitur rotasi halaman (`90°`, `180°`) dan hapus halaman sebelum ekspor.
  - **Images ↔ PDF**:
    - Gabungkan banyak foto menjadi satu dokumen PDF (pengaturan orientasi Portrait/Landscape & margin).
    - Konversi halaman PDF menjadi gambar `PNG/JPG` secara batch dalam file `.zip`.

---

## Tahap 4: Optimasi Mobile, Akses LAN & PWA
**Tujuan:** Membuat aplikasi terasa seperti aplikasi native baik di desktop maupun di ponsel, serta mudah dijalankan sehari-hari secara lokal.

- **Deliverables:**
  - **Progressive Web App (PWA)**:
    - Tambah `manifest.json` dan Service Worker agar aplikasi bisa di-install (*Add to Home Screen* di Android/iOS maupun Desktop) dan tetap berjalan saat offline.
  - **Mobile UX Polish**:
    - Gunakan *bottom action bar* untuk tombol aksi utama (`Proses` / `Download`) agar mudah dijangkau ibu jari.
    - Pastikan area sentuh tombol minimal `44x44px` dan tidak ada horizontal scroll.
  - **Launcher Lokal & QR Code**:
    - Skrip start lokal yang otomatis mendeteksi IP LAN komputer dan menampilkan URL / QR Code di terminal atau halaman pengaturan agar HP dapat langsung terhubung.

---

## Tahap 5: Utilitas Tambahan & Local Engine Lanjutan (Opsional)
**Tujuan:** Menambah fitur produktivitas ekstra setelah utilitas utama stabil.

- **Deliverables:**
  - **Batch File Renamer**:
    - Tambah prefix/suffix, penomoran berurutan, ubah huruf besar/kecil, find & replace, dengan preview nama baru sebelum diunduh dalam `.zip`.
  - **Kompresi PDF Ringan**:
    - Optimasi ulang gambar di dalam PDF atau rasterisasi terkontrol untuk memperkecil ukuran PDF hasil scan.
  - **Local Companion Server (Opsional)**:
    - Server lokal ringan (Python FastAPI / Node.js) yang hanya diaktifkan jika pengguna butuh konversi dokumen Office (`DOCX / XLSX / PPTX → PDF` via LibreOffice lokal) dengan penghapusan file sementara otomatis setelah respons terkirim.

---

## Tahap 6: Pengujian, Manajemen Memori & Dokumentasi
**Tujuan:** Memastikan aplikasi stabil saat menangani banyak file berukuran besar di berbagai perangkat.

- **Deliverables:**
  - **Memory Management**:
    - Pembersihan `URL.createObjectURL` secara disiplin (`revokeObjectURL`), pemrosesan antrean secara sekuensial/terbatas (*concurrency limit* misalnya 2–4 file per waktu) agar RAM HP tidak penuh (*crash*).
  - **Uji Lintas Perangkat**:
    - Pengujian di browser desktop (Chrome/Edge/Firefox) dan browser mobile (Chrome Android / Safari iOS).
  - **Dokumentasi Pengguna**:
    - Panduan singkat cara menjalankan secara lokal, cara akses dari HP, dan batasan format yang didukung.
