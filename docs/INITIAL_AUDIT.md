# Audit Awal StageCue Pro (Phase 0, 10 Des 2026, basis commit c26d031)

## Arsitektur
HTML + CSS + JS klasik tanpa framework. `index.html` memuat 10 CSS dan 26 JS berurutan (satu cakupan global). `build.py` menggabungkan menjadi `dist/stagecue-pro.html`. JSZip di `vendor/`. APK lewat Capacitor (`android-app/`).

- Data: blob + metadata lagu di IndexedDB `StageCueProDB_v3`; urutan, agenda, preferensi di `localStorage` (`stagecue_*`).
- Audio: Deck A `<video id=mainMedia>` (Web Audio gain + analyser) atau YouTube IFrame; Deck B `<video id=bgMedia>` loop.
- Peta file lengkap: `CATATAN.md`. Aturan wajib: `CLAUDE.md`.

## Fitur existing (WAJIB dipertahankan)
Status "Teruji" = dijalankan di Chromium headless pada audit ini. "Dibaca" = hanya telaah kode.

| Fitur | Lokasi | Status |
|---|---|---|
| Impor audio, putar, persisten setelah reload | 08, 10, 01 | Teruji |
| Titik berhenti otomatis | 11 | Teruji |
| Titik jeda/mulai, penanda detik | 11 | Dibaca |
| Impor rundown acara (JSON dari AI), cocokkan lagu | 18, 21 | Teruji |
| Penyusunan laporan PDF (HTML) | 22 | Teruji (hasil cetak PDF belum) |
| Deck B, crossfade, STOP darurat | 07, 25 | Teruji sebagian (crossfade lalu STOP) |
| Impor ZIP, YouTube, Google Drive | 08, 09, 14 | Dibaca |
| Cadangan/muat JSON | 16 | Muat teruji, ekspor dibaca |
| Fade, MC (duck), loop, volume per lagu | 10, 25 | Dibaca |
| Cek kesiapan, wake lock, layar penuh, tema gelap/cerah, pintasan, Urungkan | 25, 15, 03 | Dibaca |

## Temuan yang sudah direproduksi
1. **Tinggi:** menahan Spasi (key repeat) membalik play/pause berulang. `js/15-keyboard.js` tidak memeriksa `e.repeat`.
2. **Tinggi:** pintasan tetap aktif saat modal terbuka; Spasi memutar lagu di balik modal. `js/15-keyboard.js`.
3. **Tinggi:** jika penyimpanan penuh (`QuotaExceededError`), impor gagal diam-diam: error tak tertangani, tanpa toast. `js/08-import-files.js`.

## Temuan dari telaah kode (belum direproduksi)
- Tidak ada service worker/manifest: versi web belum tentu bisa dimuat ulang tanpa internet, walau header menulis siap offline.
- `dist/stagecue-pro.html` tidak sama dengan hasil build sumber, sehingga `check.yml` akan gagal pada pull request.
- `renderCueList()` merender ulang penuh pada tiap perubahan status.
- `saveAgenda`/`saveOrders` perlu diperiksa penanganan kuota localStorage.
- API key Google Drive disimpan polos di localStorage.

## Diperiksa dan tidak bermasalah
- Crossfade lalu langsung STOP: lagu utama tidak tertinggal berputar.
- Muat JSON dengan muatan `<img onerror>` di agenda/log: skrip tidak berjalan.
- Tidak ada overflow horizontal di 1440 px dan 390 px, tanpa error JS.

## UI/UX
- Header memuat sekitar 15 kontrol; ikon masih emoji.
- Belum ada mode Persiapan/Live terpisah.
- Pada 1440x900, Deck B terpotong di bawah layar saat bar kontrol cepat tampil. Ini penting untuk operasional live.

## Risiko regresi
Mengubah ID/kelas yang dipakai JS, urutan file, bentuk data tersimpan, atau logika fade/titik berhenti.

## Konflik master prompt dengan kondisi repo
- Redesign "Backstage" + tema cerah baru selesai; Warm Minimalist akan mengganti token di `css/00-base.css`.
- Mode Persiapan/Live sama dengan langkah 3-4 di `HANDOFF-ALUR.md`; kerjakan sekali saja.

## Urutan rekomendasi
Perbaiki temuan 1-3 (dengan tes), lalu Phase 1 (token Warm Minimalist), lalu Phase 2.
