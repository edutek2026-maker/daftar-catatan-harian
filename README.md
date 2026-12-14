# Daftar Catatan Harian

Aplikasi pencatatan tugas dan aktivitas harian berbasis React, TypeScript, dan Vite. Data disimpan secara lokal di browser menggunakan `localStorage`; aplikasi tidak memerlukan backend atau API key.

## Fitur

- Tambah, edit, dan hapus catatan/tugas.
- Tandai catatan selesai atau aktif.
- Atur kategori, prioritas, dan tanggal target.
- Cari catatan serta filter berdasarkan status dan kategori.
- Ringkasan jumlah catatan, tugas aktif, selesai, dan terlambat.
- Penyimpanan otomatis di browser yang digunakan.

## Menjalankan secara lokal

Membutuhkan Node.js 22 atau versi kompatibel.

```bash
npm install
npm run dev
```

Untuk membuat build produksi:

```bash
npm run build
npm run preview
```

Hasil build berada di folder `dist`.

## Deploy ke Cloudflare Pages

- Framework preset: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `NODE_VERSION` = `22`
- Production branch: `main`

Hubungkan repository GitHub ini ke Cloudflare Pages. Setiap commit baru pada branch `main` dapat memicu deployment otomatis sesuai pengaturan proyek Cloudflare.

## Catatan data

Catatan disimpan di `localStorage` pada browser/perangkat masing-masing. Data tidak otomatis tersinkron antarperangkat dan dapat hilang jika data situs/browser dihapus.