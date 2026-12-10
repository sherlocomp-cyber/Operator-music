# Development Log

## 2026-12-10 — Phase 0: audit repository
- Basis: branch `main`, commit c26d031, working tree bersih.
- `python3 tests/smoke.py`: SEMUA LULUS (index.html dan hasil build).
- `node --check js/*.js`: lulus.
- `python3 build.py`: berhasil, tetapi hasilnya berbeda dari `dist/` di repo.
- Uji tambahan di Chromium: 3 bug direproduksi (lihat `INITIAL_AUDIT.md`).
- Halaman produksi dapat dibuka (v3.6). Status run GitHub Actions tidak terbaca (batas API tanpa login).
- Perubahan: hanya dokumentasi di `docs/`. Kode aplikasi tidak diubah.
- Cara push: `put_file` (satu file per commit, langsung ke `main`); `git push` tidak tersedia karena tanpa kredensial.

## 2026-12-10 (sesi lanjut) — Phase 2: tata letak dan menu Lainnya
- Basis: `main` di 2a3b5b9, Actions hijau. Baseline `tests/smoke.py` lulus.
- Diagnosis (bukti ukur Playwright): 1440x900 isi konsol 778 px > area 638 px (header 115 px + bar kontrol cepat 65 px); 390x844 `.top-actions` 1244 px dalam 370 px dan pil On Air 41 px (membungkus).
- fix: simpan YouTube gagal -> toast, tombol pulih (tes RED dulu, lalu hijau). Commit efbda9b.
- feat: menu Lainnya (`js/26-header-menu.js`), bar kontrol cepat adaptif (`js/24-misc.js`), pemadatan jarak layar pendek, pil On Air nowrap, status header ponsel satu baris. Commit f4367ce.
- Tes baru: `run_layout` di `tests/smoke.py`. Semua lulus untuk sumber dan build.
- Cara push: `git push origin main` berfungsi (catatan Phase 0 tentang `put_file` sudah usang).
- CI pada f4367ce GAGAL (hanya tes tata letak; alur inti lulus): runner memakai font DejaVu yang lebih lebar daripada Inter di sandbox, baris status header membungkus (93 px) dan isi konsol 792 px. Direproduksi lokal dengan DejaVu. Akar masalah: baris status boleh membungkus. Perbaikan: baris status satu baris (jadwal didahulukan), tes memaku font Liberation + uji tekanan DejaVu (invarian).

## 2026-12-10 (lanjutan) — Mode Siapkan / Tampil
- Pengguna memilih lanjut tanpa wawancara; keputusan desain diambil Claude: sakelar tampilan (bukan layar terpisah) agar risiko rendah untuk aplikasi live. Default Siapkan = perilaku lama.
- Tampil: kunci edit (`isLocked`) + sembunyikan +File, +YouTube, Edit, GDrive, Hapus Semua, Reset Status, Tambah Pengiring, input tanda detik.
- Tes RED menemukan celah: di ponsel sakelar berada di wadah yang ikut disembunyikan sehingga tak bisa kembali; diperbaiki, tes ditambahkan.
- Tes baru: `run_mode` di `tests/smoke.py` (sumber dan build).

## 2026-12-10 (lanjutan) — Offline
- `sw.js` network-first (online selalu versi terbaru; cache hanya cadangan). Didaftarkan dari `js/99-main.js` untuk http/https non-Capacitor. `pages.yml` menyalin `sw.js` ke `_site`.
- Tes baru `run_offline` (server HTTP lokal + mode offline Playwright): terdaftar, terbuka offline, tidak menyajikan versi lama saat online.

## 2026-12-10 (lanjutan) — Manifest PWA
- `manifest.webmanifest` + ikon 192/512/maskable dari logo SC; `theme-color`, apple-touch-icon; `pages.yml` menerbitkan keduanya. Tes statis `run_pwa`.
- Regresi tertangkap tes offline: `cache.addAll` di service worker gagal total bila satu berkas gagal; diganti: halaman utama wajib, manifest upaya terbaik.

## 2026-12-10 (lanjutan) — Dua lagu per segmen
- Permintaan: "sebagian kelas bisa dua lagu". Dibuat aditif: field opsional `cueId2` (data lama valid, tanpa migrasi; aturan 5 CLAUDE.md terjaga).
- Tes RED dulu (`run_two_songs`): UI dua pilihan, urutan rundown, durasi total, segmen mulai otomatis dari lagu ke-2, pill kartu, laporan, ekspor/impor ke perangkat baru (ID dipetakan ulang), data lama tanpa `cueId2`.
- Perilaku: melepas lagu 1 menaikkan lagu 2; memilih lagu yang sama di kedua slot ditolak/dipindah.
