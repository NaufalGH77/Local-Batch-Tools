# LocalBatch — Local-First Batch Utility Tool

Aplikasi web sederhana untuk memproses file dokumen dan gambar secara massal (**batch processing**) yang berjalan **100% secara lokal**, responsif untuk **desktop dan mobile**, serta menjaga privasi file karena tidak mengunggah dokumen ke server eksternal.

---

## 1. Konsep Pengembangan

### Prinsip Utama
1. **Privacy-First & Lokal Sepenuhnya**
   - Pemrosesan utama dilakukan langsung di browser (**Client-Side Processing** via Web APIs, WebAssembly, dan Web Workers), sehingga file tidak pernah meninggalkan perangkat pengguna.
   - Untuk fitur berat di tahap lanjut (seperti konversi `DOCX/XLSX -> PDF`), tersedia opsi **Local Companion Server** yang hanya berjalan di jaringan lokal (`localhost` / LAN) dan otomatis menghapus file sementara setelah selesai.
2. **Batch-First Workflow**
   - Mendukung upload banyak file sekaligus, antrean pemrosesan (*processing queue*), progress per file, ringkasan penghematan ukuran (*before vs after*), serta unduh satuan atau sekaligus dalam satu arsip `.zip`.
3. **Desktop & Mobile Friendly (Cross-Device)**
   - Antarmuka responsif (*mobile-first* dengan kontrol ramah sentuhan, *drag-and-drop* di desktop, serta tombol naik/turun untuk pengurutan file di layar sentuh).
   - Dapat dijalankan di laptop/PC lalu diakses dari HP dalam jaringan Wi-Fi yang sama (`http://<IP-Lokal>:<Port>`), serta mendukung **PWA** agar dapat di-install layaknya aplikasi native dan bekerja secara offline.

---

## 2. Cakupan Fitur

### A. Image Utility (Batch)
- **Kompresi Foto Massal**: Atur persentase kualitas, batas dimensi maksimum (width/height), serta opsi hapus metadata EXIF.
- **Konversi Format Gambar**: `JPG ↔ PNG ↔ WebP ↔ AVIF`, dukungan input `HEIC` (foto iPhone), serta konversi **Images → PDF**.

### B. PDF Utility (Batch & Multi-Page)
- **Gabung PDF (Merge)**: Gabungkan beberapa file PDF sekaligus dengan pengaturan urutan file.
- **Pisah PDF (Split)**: Pisah per halaman, berdasarkan rentang halaman (`1-3, 5, 8-10`), atau pilih halaman tertentu melalui preview thumbnail.
- **Atur Halaman (Organize)**: Rotasi, hapus, atau susun ulang halaman PDF.
- **PDF → Images**: Ekspor halaman PDF menjadi gambar `PNG` atau `JPG` dalam paket `.zip`.
- **Kompresi PDF**: Optimasi ukuran file PDF secara lokal.

### C. Utilitas Tambahan (Tahap Lanjutan)
- **Batch Rename**: Ubah nama banyak file sekaligus (prefix, suffix, penomoran otomatis, find & replace).
- **Dokumen Ringan**: Konversi `Markdown / TXT → PDF` dan arsip `.zip`.

---

## 3. Rekomendasi Tech Stack

| Komponen | Teknologi yang Disarankan | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework Frontend** | Next.js (Static/App Router) atau Vite + React + TypeScript | Cepat, modern, mudah diatur responsif dan PWA |
| **Styling & UI** | Tailwind CSS + Lucide Icons | Ringan, konsisten untuk tampilan desktop & mobile |
| **Image Processing** | HTML5 Canvas API, `browser-image-compression`, `heic2any` | Kompresi dan konversi langsung di browser |
| **PDF Processing** | `pdf-lib` & `pdfjs-dist` | Manipulasi PDF (merge/split/rotate) & render thumbnail halaman |
| **Batch & Performa** | `jszip` + Web Workers | Export massal ke `.zip` tanpa membuat UI macet (*freeze*) |
| **Local Backend (Opsional)** | Node.js (Hono/Express) atau Python (FastAPI) | Hanya untuk konversi berat (misal LibreOffice / Ghostscript) |

---

## 4. Rencana Struktur Folder Proyek

```text
Batch Utility Tool/
├── docs/
│   └── ROADMAP.md              # Detail tahapan pengembangan & deliverable
├── public/
│   ├── manifest.json           # Konfigurasi PWA (installable di HP & Desktop)
│   └── icons/                  # Ikon aplikasi
├── src/
│   ├── app/                    # Routing & halaman per utilitas (Home, Image, PDF, dll.)
│   ├── components/
│   │   ├── layout/             # Navbar, sidebar/bottom-nav responsif
│   │   ├── shared/             # BatchDropzone, FileQueueList, ProgressBar, ResultCard
│   │   └── tools/              # Komponen khusus tiap tool
│   ├── workers/                # Web Workers untuk proses gambar & PDF di background
│   ├── lib/
│   │   ├── image/              # Logika kompresi & konversi gambar
│   │   ├── pdf/                # Logika merge, split, organize, PDF-to-image
│   │   └── zip/                # Helper bundling hasil batch ke .zip
│   └── types/                  # Definisi tipe data antrean file & konfigurasi tool
└── README.md
```

---

## 5. Ringkasan Tahap Pengembangan

Detail checklist dan spesifikasi tiap tahap dapat dilihat di [docs/ROADMAP.md](./docs/ROADMAP.md).

1. **Tahap 1 — Fondasi Proyek & UI Core**: Setup proyek, tema responsif desktop/mobile, komponen Dropzone & File Queue seragam.
2. **Tahap 2 — Batch Image Utility**: Kompresi foto, konversi format gambar, preview before/after, dan download `.zip`.
3. **Tahap 3 — PDF Utility**: Merge PDF, Split PDF (dengan preview thumbnail), Images-to-PDF, dan PDF-to-Images.
4. **Tahap 4 — Optimasi Mobile, Akses LAN & PWA**: Dukungan offline (PWA), tuning UX layar sentuh, dan skrip akses LAN (+ QR Code untuk HP).
5. **Tahap 5 — Utilitas Tambahan & Local Engine Lanjutan (Opsional)**: Batch rename, kompresi PDF lanjut, dan local backend opsional untuk dokumen Office.
6. **Tahap 6 — Pengujian, Manajemen Memori & Rilis Lokal**: Stress test banyak file, pembersihan memori browser (`URL.revokeObjectURL`), dan panduan penggunaan.
