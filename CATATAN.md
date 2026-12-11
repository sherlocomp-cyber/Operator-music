# CATATAN — StageCue Pro (Operator Music)

## Status
Versi sumber: StageCue Pro v3.6 (judul di `index.html`; berkas asal bernama `stagecue-pro-v3_3.html`).
Refactor terakhir: file tunggal 3195 baris dipecah menjadi 11 file CSS + 28 file JS (sejak Phase 2, 10 Des 2026). **Perilaku tidak diubah.**
Satu-satunya kode yang dihapus: 78 baris fungsi duplikat yang tidak pernah berjalan (lihat "Dibuang").

## Peta kode (urutan muat)

| File | Isi |
|---|---|
| `js/01-db.js` | IndexedDB: `openDB`, `dbPutCue`, `dbGetAllCues`, `dbDeleteCue`, `dbClearAll`, `saveCueMetadata` |
| `js/02-state.js` | State global (`cuesMap`, `mainOrder`, `bgOrder`, volume, player YouTube, `agenda*`, `firedStops`) |
| `js/03-utils.js` | `$`, `showToast`, `formatTime`, `escapeHtml`, `generateId`, deteksi tipe file |
| `js/04-audio-engine.js` | Web Audio, visualizer, `applyEffectiveVolume`, `applyBgVolume` |
| `js/05-header-status.js` | `saveOrders`, `updateHeaderStats`, jam digital |
| `js/06-rundown.js` | `renderCueList`, `moveCue`, `deleteMainCue` |
| `js/07-deck-b.js` | Deck B: pad pengiring, fade, `crossfadeToMain` |
| `js/08-import-files.js` | `processImportedFiles` (file/ZIP), `addMediaBlob`, drag & drop |
| `js/09-youtube.js` | IFrame API, `loadYouTubeCue`, modal tambah link |
| `js/10-deck-a-player.js` | `loadCue`, play/pause/fade/stop/seek, `updateStatusUI`, `updateTimeUI`, `handleCueEnded`, loop, volume, duck |
| `js/11-cuepoints.js` | Penanda detik, titik mulai/jeda/berhenti (`checkStopPoints`, `fireStop`, `addPoint`), `renderCuePoints` |
| `js/12-modals.js` | Edit lagu, `closeModal`, klik backdrop |
| `js/13-toolbar.js` | Kunci edit, filter, cari, reset status, hapus semua |
| `js/14-gdrive.js` | Modal GDrive (scan/impor via API) |
| `js/15-keyboard.js` | Pintasan keyboard. Klaster baris bawah: Z mundur, X crossfade, C fade jeda/lanjut, V MC bicara, B fade pengiring, N berikutnya, M maju; F/D/L/←/→ tetap |
| `js/16-settings-json.js` | `buildSettings`, `importSettings` |
| `js/17-agenda-timing.js` | `hm/hmss/fmtDur/tmin`, `logAg`, `agStats`, `startSeg/endSeg`, `autoSegStart`, `shiftFrom` |
| `js/18-agenda-matching.js` | `matchScore`, `linkCue`, `autoMatch`, `syncOrderFromAgenda` |
| `js/19-agenda-view.js` | `renderAgenda` (versi aktif), aksi per segmen |
| `js/20-agenda-edit.js` | `openAgEdit`, tambah/edit segmen, catatan manual |
| `js/21-agenda-ai-import.js` | `AI_PROMPT`, tempel JSON dari AI |
| `js/22-report-pdf.js` | `buildReportHtml`, `exportReportPdf` |
| `js/23-event-clock.js` | `startEvent`, `endEvent`, `resetEvent`, `updEventBtn` |
| `js/24-misc.js` | beforeunload, cegah drop file liar, error media, salin rundown, bar kontrol cepat (di layar lebar hanya muncul bila konsol tak muat: kelas `body.live-bar-on`) |
| `js/25-operator-tools.js` | auto-siap, volume per lagu, STOP darurat, layar penuh, wake lock/baterai, cek kesiapan |
| `js/26-header-menu.js` | menu "Lainnya" di header (buka/tutup, Esc, klik luar, Enter/Spasi); di ponsel memindahkan `#btnAddFiles`, `#btnOpenYT`, `#btnToggleLock`, `#btnAgenda` ke menu |
| `js/27-mode-show.js` | sakelar Mode Siapkan/Tampil (`#btnMode`): Tampil = `isLocked` true + kelas `body.mode-show`; kunci sebelumnya dipulihkan saat kembali; disimpan di `localStorage` `stagecue_mode`. Gaya di `css/96-mode-show.css` |
| `manifest.webmanifest`, `icons/` | manifest PWA dan ikon (dibuat dari logo SC); ditautkan di `<head>` `index.html`, disalin ke `_site/` oleh `pages.yml` |
| `sw.js` (akar repo) | service worker network-first; didaftarkan di akhir `js/99-main.js` hanya untuk http/https tanpa Capacitor; disalin ke `_site/` oleh `pages.yml` |
| (agenda: sampai tiga lagu) | segmen agenda punya `cueId` (lagu 1) + `cueId2`, `cueId3` (opsional, field aditif tanpa migrasi). Helper `agCueIds(a)`, `agSlotKey(slot)`, `AG_SLOTS` di `03-utils.js`; dipakai 11, 16, 17, 18, 19, 22. `linkCue(it, id, save, slot)` merapatkan slot (lagu yang dilepas membuat lagu berikutnya naik) dan menolak lagu dobel; pilihan lagu ke-2/ke-3 di modal Rundown Acara, tombol Muat Lagu 1/2/3 |
| `js/99-main.js` | `initApp`, pemulihan lagu terakhir |

CSS: `00-base` → `10-header` → `20-buttons` → `30-layout` → `40-rundown` → `50-deck-a` → `60-deck-b` → `70-toast` → `80-modals` → `95-agenda` (`90-overrides` sudah dilebur ke file asalnya, redesign langkah 11).

## Keputusan
- Skrip klasik berbagi satu cakupan (bukan ES module) agar tetap jalan dari `file://` dan identik dengan aslinya.
- `dist/stagecue-pro.html` ikut di-commit supaya operator tinggal mengunduh satu file.
- Hanya urutan kode yang dipindah; `const`/`let` yang dipakai saat muat dipindah ke file awal (`$` ke `03-utils`, `agenda*`, `firedStops`, `ytStartDone` ke `02-state`).

## Dibuang (duplikat mati)
Fungsi dideklarasikan dua kali dan versi pertama tidak pernah dipakai (yang terakhir menang): `renderScrubberPins` dan `renderCuePoints` (versi lama tanpa titik mulai/jeda/berhenti), serta `renderAgenda` (versi lama sebelum jam aktual). Versi aktif ada di `11-cuepoints.js` dan `19-agenda-view.js`.

## Hasil uji
- `node --check` lulus untuk semua file JS.
- Isi JS hasil pecah dibandingkan baris per baris dengan aslinya: tidak ada yang hilang selain 78 baris duplikat di atas.
- Chromium headless: asli, `index.html`, dan `dist/` memuat tanpa error; impor rundown AI, render agenda, dan laporan PDF memberi hasil sama.
- **Belum diuji**: pemutaran audio nyata, YouTube, ZIP, dan Google Drive (butuh file/akun/internet).

## Kandidat perbaikan (usulan, belum dikerjakan)
1. `updateStatusUI()` memanggil `renderCueList()` penuh tiap perubahan status; bisa berat jika lagu ratusan.
2. Dua listener `click` pada `#agList` (`19-agenda-view.js`: satu untuk `data-load`, satu untuk `data-act`); bisa digabung jadi satu.
3. ~~`css/90-overrides.css` dilebur~~ — selesai (redesign UI/UX langkah 11).
4. Kunci `localStorage` (`stagecue_*`) tersebar; satu modul penyimpanan akan memudahkan migrasi.
5. Penamaan campur Indonesia/Inggris dan versi di komentar (`v3.1`, `v3.2`, `v3.5`) bisa dirapikan.
6. Tambah tes otomatis untuk fungsi murni (`matchScore`, `syncOrderFromAgenda`, `agStats`).

## Tes & aturan kerja (ditambahkan)
- `CLAUDE.md` memuat aturan untuk sesi Claude berikutnya (urutan file, jangan edit dist/, data tersimpan, dst.).
- `tests/smoke.py` (Chromium headless): muat tanpa error, impor rundown AI, impor WAV nyata, putar, titik berhenti, bertahan setelah reload; dijalankan untuk `index.html` dan hasil build.
- `build.py` menolak jika `index.html` tidak cocok dengan isi `css/`/`js/` atau urutannya salah.
- CI: `pages.yml` dan `apk.yml` menjalankan tes sebelum publish; `check.yml` untuk pull request (termasuk cek `dist/` terbaru).
- Dari "Kandidat perbaikan", tes no. 6 baru sebagian (jalur utama); fungsi murni belum dites satu per satu.

## Langkah berikutnya
Pilih satu dari "Kandidat perbaikan" (usul: no. 2 lalu no. 3, risikonya kecil), kerjakan di `index.html`, jalankan `python3 tests/smoke.py`, lalu `python3 build.py`.

## Publish (ditambahkan setelah refactor)
- `vendor/jszip.min.js` menggantikan CDN jsdelivr; `build.py` meng-inline-kan `vendor/*` sebagai blok `<script>` sendiri.
- `pages.yml`: GitHub Pages. **Belum aktif** sampai Settings → Pages → Source diset ke "GitHub Actions" (tidak bisa diatur dari sini), lalu jalankan ulang workflow.
- `apk.yml`: Capacitor 7 + Java 21 → `StageCue-Pro.apk` di Release `apk-latest`. Build pertama sukses (4,1 MB). APK belum diuji di perangkat: izin penyimpanan/pemilih file, audio, YouTube.
