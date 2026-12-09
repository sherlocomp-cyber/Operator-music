# HANDOFF — Tema Cerah StageCue Pro (tambahan setelah redesign UI/UX langkah 1–13)

> Lanjutan dari `HANDOFF-UIUX.md` (redesign selesai). File ini hanya mencatat fitur tema cerah.

## Status: SELESAI & di-push (commit "ui: tema cerah ...")
- `css/00-base.css`: blok `:root[data-theme="light"]` yang menimpa **hanya token** (permukaan, garis, teks, aksen, semantik hijau/amber/merah/cyan, bayangan, scrollbar, `color-scheme: light`). Token baru di `:root`: `--on-solid` (#0a0c12, teks di atas isi hijau/amber/cyan), `--on-accent` (#fff, teks di atas isi merah/aksen), `--scroll`, `--scroll-hover` (scrollbar tidak lagi hex).
- Karena file lain memakai `color: var(--bg-app)` untuk teks di atas isi solid (gelap di tema gelap, terang di tema cerah = kontras buruk), ada daftar override ber-spesifisitas lebih tinggi di bawah blok tema: `.btn-play-row`, `.active-cue .btn-play-row/.cue-num`, `.btn-giant-play(.is-playing)`, `.btn-duck.ducked`, `.btn-crossfade` → `--on-solid`; `.logo-badge`, `header #btnPanic`, `.btn-stop:hover`, `.tab-btn.active` → `--on-accent`. **Tombol/isi solid baru yang teksnya memakai `--bg-app` atau `--text-main` harus ditambahkan ke daftar ini.**
- `js/25-operator-tools.js`: `initTheme()` membuat tombol `#btnTheme` (🌓) tepat setelah `#btnFull`, mengganti atribut `data-theme="light"` di `<html>`, menyimpan pilihan di `localStorage` kunci **`stagecue_theme`** (nilai `light`/`dark`; kunci baru, tidak mengubah data lama), `aria-pressed` + `title`. `index.html` TIDAK diubah (tombol dibuat lewat JS agar tidak menyentuh urutan/ID).
- Diuji: `tests/smoke.py` SEMUA LULUS; screenshot tema cerah 1440×900 (lagu berputar, kartu aktif/berikutnya, modal Data) dan 390×844: tanpa overflow X, tanpa error JS, pilihan bertahan setelah reload.

## Keterbatasan / ide lanjutan (opsional, satu per giliran)
1. Kilatan tema gelap sesaat saat muat bila pilihan = cerah (JS dijalankan di akhir `<body>`). Perbaikan: skrip inline kecil di `<head>` `index.html` yang memasang `data-theme` dari localStorage (`build.py` tidak menyentuh `<script>` inline).
2. Track scrubber Deck A tampak gelap pekat di tema cerah (track bawaan Chromium dengan `accent-color`); volume slider normal. Pertimbangkan range kustom (menyentuh pemutaran — hati-hati).
3. Ikut tema sistem (`prefers-color-scheme`) bila belum ada pilihan tersimpan.
4. Visualizer batang (`js/04-audio-engine.js:53`, `#f87171`) dan CSS cetak laporan PDF (`js/22-report-pdf.js`) sengaja tidak disentuh.
5. Cek visual manual: Deck B berputar, modal YouTube/GDrive/Agenda/Cek Kesiapan, dan tab Agenda di tema cerah (hanya modal Data & layar utama yang sudah di-screenshot).
6. `dist/` di repo belum diperbarui (Pages & APK dibangun dari sumber oleh CI; perbarui lokal dengan `python3 build.py` bila ada yang memakai file `dist/` langsung).
