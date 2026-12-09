# HANDOFF — Redesign UI/UX StageCue Pro

> Cara lanjut dari akun lain: katakan **"lanjut dari HANDOFF-UIUX.md"**.
> Baca file ini + `CLAUDE.md` + `CATATAN.md`, kerjakan **satu langkah** dari "Rencana", push file-nya, lalu perbarui bagian "Progres" di bawah.

## STATUS: REDESIGN SELESAI (langkah 1–13). Sisa hanya item opsional di "Temuan yang ditunda".

## Tujuan
Naikkan tampilan & pengalaman pakai ke standar profesional/premium (acuan: Linear, Notion, Stripe, Apple, Material 3) **tanpa mengubah fungsi, data, ID elemen, atau urutan file**. Aplikasi dipakai LIVE: kestabilan > gaya.

## Aturan khusus redesign
1. **Jangan ubah/hapus `id` dan `data-*`** di `index.html` — dipakai JS. Jangan ganti urutan `<link>`/`<script>`.
2. Prioritaskan **CSS saja**. Sentuh `index.html` hanya untuk atribut aksesibilitas (`aria-*`, `role`) dan hanya setelah memeriksa JS yang menulis ulang tombol (`textContent`/`innerHTML` pada `#btnEvent`, `#btnToggleLock`, `#btnLoop`, `#btnPlayPause`, `#btnAutoReady`, `#btnToggleVideo`, `#btnDuck`).
3. Pakai **token** dari `css/00-base.css` (`--accent`, `--r-md`, `--shadow-md`, dst.). Dilarang menambah warna hex baru di file lain; tambahkan token di `00-base.css` bila perlu.
4. Nama token lama dipertahankan (dipakai inline oleh template JS): `--bg-card`, `--text-muted`, `--amber-bg`, dst.
5. Kelas yang dipakai JS jangan diganti nama (cari dulu di `js/` sebelum mengubah selector).
6. `dist/stagecue-pro.html` **tidak praktis di-push lewat `put_file`** (satu file per commit, ±300 KB). **GitHub Pages & APK sudah membangun HTML dari sumber sendiri di CI** (`python3 build.py -o _site/index.html` di `pages.yml`), jadi `dist/` di repo hanya salinan lokal. Perbarui `dist/` di komputer lokal: `python3 tests/smoke.py` → `python3 build.py` → commit `dist/`. Sampai itu dilakukan, `dist/` di repo masih tampilan lama (tidak memengaruhi Pages/APK).
7. Gaya penulisan CSS: header komentar file, selector lama dipertahankan, target sentuh ≥40 px lewat `@media (pointer: coarse)`, `font-variant-numeric: tabular-nums` untuk angka/waktu, `var(--font-mono)` untuk jam/kode, transisi hanya pada properti yang berubah (bukan `all`).
8. Skala tombol yang berlaku (sudah di `20-buttons.css`): `.btn` (md) · `.btn-sm` · `.btn-lg`; varian `.btn-primary`, `.btn-yt`, `.btn-gdrive`, `.btn-lock-active`, `.btn-danger-outline`.

## Aturan kerja bertahap (WAJIB, supaya aman saat kuota habis / pindah akun)
1. **Satu langkah per giliran.** Kerjakan hanya satu baris dari tabel "Rencana". Jangan menggabung beberapa file dalam satu giliran, walaupun pengguna meminta "perbaiki semuanya": sisanya dicatat sebagai langkah berikutnya.
2. **Urutan tiap langkah:** baca file target + token → review kritis (standar di bawah) → ubah dengan potongan kecil (Edit, bukan tulis ulang) → uji → **commit & push segera** → perbarui "Progres" di file ini → push lagi → tutup dengan blok CHECKPOINT.
3. **Push segera.** Jangan menunda push ke akhir sesi. Satu langkah = satu commit, pesan commit memuat nomor langkah (contoh: `ui: langkah 4 — css/30-layout.css`).
4. **Update handoff di commit yang sama atau segera sesudahnya.** Centang langkah di "Progres", tulis keputusan baru, dan isi satu "Langkah berikutnya" yang konkret. Jika handoff tidak diperbarui, langkah dianggap belum selesai.
5. **Jika kuota hampir habis:** hentikan pekerjaan baru, push apa yang sudah jadi, perbarui handoff, lalu kirim CHECKPOINT.

## Cara menguji di sesi Claude (pakai ini!)
Sesi dengan alat bash **bisa** menguji sungguhan:
```
cd /tmp && git clone -q --depth 1 https://github.com/sherlocomp-cyber/Operator-music repo && cd repo
python3 tests/smoke.py                       # Chromium headless + Playwright sudah terpasang; lulus = "SEMUA LULUS"
python3 build.py                             # hasil: dist/stagecue-pro.html (10 CSS + 26 JS)
# tangkapan layar: Playwright chromium, viewport 1440×900, 1024×768, 768×1024 dan 390×844 (has_touch/is_mobile untuk ponsel);
# impor 3 WAV lewat page.set_input_files('#fileInput', [...]) (pakai make_wav dari tests/smoke.py), klik .btn-play-row pertama;
# cek document.documentElement.scrollWidth > clientWidth (overflow X)
```
Repo publik, jadi `git clone` jalan; `git push` **tidak** (tanpa kredensial) — kirim perubahan lewat `put_file` (satu file per commit), lalu `git pull` di klon untuk menguji versi yang sudah di-push. Gambar bisa dilihat dengan alat `view`.

## Standar review (berlaku di setiap langkah)
Bertindaklah sebagai reviewer desain produk senior yang ketat, seolah aplikasi dinilai sebagai produk komersial papan atas. Untuk file yang sedang dikerjakan, cari dan **perbaiki**, jangan hanya mencatat:
- Keputusan desain yang terlihat amatir
- Spasi dan tipografi yang tidak konsisten
- Hierarki visual yang lemah
- Elemen UI yang tidak perlu
- Pola navigasi yang lemah
- Pengalaman mobile yang buruk

Fokus perbaikan: hierarki visual, pasangan tipografi, sistem spasi yang konsisten (skala tetap, bukan angka acak), keselarasan warna, proporsi komponen, mikro-interaksi, detail halus (selection, scrollbar, fokus, angka tabular).
Hindari tampilan "dashboard buatan AI" yang generik: tiap keputusan harus punya alasan jelas. Jangan puas dengan hasil sekadar "cukup". Batasan tetap berlaku: kestabilan LIVE > gaya, tidak mengubah ID/kelas yang dipakai JS, hanya token dari `00-base.css`.

## Hasil audit (awal)
**Sudah baik**
- `00-base.css` sudah memuat sistem token "Stage Dark" (permukaan berlapis, semantik hijau/amber/merah/cyan, radius, bayangan, font sistem offline, `:focus-visible`, `.sr-only`, `.ico`).

**Masalah (status akhir)**
1. ~~Token belum dipakai merata~~ — selesai (langkah 2–10; sisa hex disengaja, lihat langkah 12b dan "Temuan yang ditunda").
2. **Header terlalu padat:** ±15 kontrol. Sebagian dibantu CSS (STOP menonjol, tombol hapus dipisah, strip geser di ponsel). Pengelompokan sebenarnya (menu "Lainnya") butuh ubah `index.html` + JS → opsional.
3. ~~`90-overrides.css` menimpa file sebelumnya~~ — dilebur di langkah 11.
4. ~~`@keyframes pulseAlert` dobel~~ — selesai di langkah 6.
5. ~~Gaya inline banyak di `index.html`~~ — selesai di langkah 12c/12d (sisa kecil: modal `max-width` inline dipertahankan sengaja).
6. **Ikon = emoji** (render beda tiap OS). Kelas `.ico` (SVG stroke) sudah ada tapi belum dipakai → opsional.
7. ~~Aksesibilitas modal/toast~~ — selesai di 12a. Sisa: focus trap modal (opsional).
8. ~~Target sentuh~~ — selesai (langkah 3, 6, 7, 9, 10).
9. **Responsif:** belum ada penanganan landscape ponsel (tinggi ≤500 px) → opsional.
10. **State kosong/loading/error** rundown & Deck B sudah seragam (12d); GDrive scan & YouTube error belum diaudit → opsional.

## Rencana (satu file per langkah, urut)
| # | File | Isi pekerjaan |
|---|---|---|
| 1 | `HANDOFF-UIUX.md` | audit + rencana ✅ |
| 2 | `css/10-header.css` | header berbasis token ✅ |
| 3 | `css/20-buttons.css` | skala & varian tombol ✅ |
| 4 | `css/30-layout.css` | grid workspace, panel, header panel, breakpoint desktop/tablet/mobile ✅ |
| 5 | `css/40-rundown.css` | kartu cue, filter pill, pencarian, state kosong, status aktif/berikutnya/selesai ✅ |
| 6 | `css/50-deck-a.css` | pemutar utama, readout waktu, scrubber, transport, volume ✅ |
| 7 | `css/60-deck-b.css` | pad pengiring, crossfade, footer, `.up-next-card` ✅ |
| 8 | `css/70-toast.css` | toast (sukses/error/warn) ✅ |
| 9 | `css/80-modals.css` | dialog, form, tab, info-box, fokus ✅ |
| 10 | `css/95-agenda.css` | rundown acara, statistik, log + semua hex tersisa ✅ |
| 11 | `css/90-overrides.css` | lebur ke file asal, hapus duplikat ✅ |
| 12 | `index.html` | aria/role, rapikan inline-style → kelas ✅ |
| 13 | build & uji | smoke, build, cek visual 1440/1024/768/390 px ✅ |

## Progres
- [x] 1. HANDOFF-UIUX.md dibuat
- [x] 2. css/10-header.css — token penuh, `position:sticky` ≤1050 px, strip aksi geser ≤700 px, `#btnPanic` & `#btnClearAll` diberi perlakuan khusus lewat selector ID (inline style STOP tetap berlaku)
- [x] 3. css/20-buttons.css — transisi per-properti, hover primer pakai `--accent-hover`, varian YT/GDrive/lock/danger pakai token, `.btn-sm/.btn-lg`, `min-height:40px` hanya untuk `pointer: coarse`
- [x] 4. css/30-layout.css — grid `minmax(0, …)`, `.panel` pakai `--shadow-md`, drag-zone token, header panel seragam 48 px, judul panel 12px/650/tracking .08em, `#cueCount` mono tabular, segmented control filter, pencarian fokus ring `--accent-bg`, safe-area APK, sentuh ≥34/40 px (input 16px anti-zoom iOS). **Token baru di `00-base.css`: `--sp-1..--sp-5` (skala spasi 4/8/12/16/24).**
- [x] 5. css/40-rundown.css — hex → token; status kartu: **aktif** = border hijau + bar kiri inset + cincin `--green-bg`, **berikutnya** = bar kiri amber (inset box-shadow), **selesai** = redup; badge disederhanakan; `.cue-num` mono tabular; hover dibungkus `@media (hover: hover)`; teks PLAY di atas hijau/amber pakai `--bg-app`; **bug lama diperbaiki:** penanda `drop-above` tidak terlihat di kartu aktif/berikutnya; sentuh 40 px.
- [x] 6. css/50-deck-a.css — tanpa hex/rgba; `pulseAlert` dobel dihapus; kartu Deck A gradien + `--shadow-sm`; pil status border transparan; elapsed 28px mono tabular, remaining 20px; scrubber native + pin token; transport PLAY min 56px (64px sentuh), kontrol lain 40/48px; aktif-main amber solid; `:disabled` seragam; `.btn-duck` 36/44px.
- [x] 7. css/60-deck-b.css — tanpa hex/rgba; kartu Deck B border netral, identitas cyan dari gradien halus + judul + pad aktif; pad min 44/48px; pad berputar = cyan-bg + cincin; ✕ pad 28/40px; crossfade gradien cyan→hijau; `.up-next-card` amber + bar kiri.
- [x] 8. css/70-toast.css — bar status inset box-shadow + ikon bulat `::before` (✓ ! ✕); teks 13px/500; `safe-area`; `slideUp` dipertahankan; `.toast` sengaja tanpa `transition` (JS menutup via inline).
- [x] 9. css/80-modals.css — semua token; backdrop `--bg-overlay` + blur; animasi `modalFade/modalRise`; `.modal` `--r-xl` + `--shadow-lg`; form fokus ring 3px `--accent-bg`; `.tab-btn` jadi segmented control; `.info-box` aksen + bar kiri; ≤700px modal = bottom-sheet.
- [x] 10. css/95-agenda.css — tanpa hex/rgba; `.btn-startpt/-pausept/-stoppt` skala `.btn-sm` (color-mix + fallback token); baris penanda grid 2×2 di ≤700px; `.agtab` pill; `.ag-item.now` border cyan + cincin; `.info-box` bar kiri `currentColor`.
- [x] 11. css/90-overrides.css **dihapus** (file + `<link>`), aturan unik dipindah ke 00/10/30/40/50. Keputusan: `:focus-visible` cincin aksen (bukan cyan); reduced-motion = durasi 0.01ms + 1 iterasi; `.cue-left` tetap disembunyikan di ponsel; glow ON AIR header `color-mix()` 28% (fallback token). Diuji: snapshot gaya komputasi 23 selektor × 26 properti di 4 viewport, sebelum vs sesudah.
- [x] 12. index.html & template JS (12a–12d):
  - **12a:** 8 modal `role="dialog" aria-modal="true" aria-labelledby`, ✕ `aria-label="Tutup"`; `#toastContainer` `role="status" aria-live="polite"`; toast `error` `role="alert"` (`js/03-utils.js`). Tes smoke baru.
  - **12b:** `.info-box.is-warn/.is-ok`; inline hex di `js/19-agenda-view.js`, `agendaPill()`, `#upNextNote`, `js/25-operator-tools.js` → token. Regresi langkah 9 diperbaiki (`.ag-toolbar .form-control{width:auto}`). Sengaja TIDAK disentuh: `js/04-audio-engine.js:53` (`#f87171`, batang visualizer) dan CSS cetak di `js/22-report-pdf.js`.
  - **12c:** inline style → kelas: `#btnPanic`, `#btnAddCuePoint`, `.btn-deckb`, `.bg-volume*`, `.deck-b-footer .btn`. Judul Deck B → "🎹 Deck B · Pengiring".
  - **12d:** tombol ikon kartu cue ber-`aria-label` (pin 🎹 `aria-pressed`); state kosong → `.empty-ico/.empty-note/.empty-note-sm`. Tes smoke baru.
- [x] 13. **build & uji — SELESAI (sesi ini).**
  - `python3 tests/smoke.py` → **SEMUA LULUS** (index.html **dan** hasil build; termasuk tes modal/toast/aria).
  - `python3 build.py` → `OK: 10 css + 26 js → dist/stagecue-pro.html (294 KB)`. **Koreksi handoff lama: jumlah CSS = 10 (00,10,20,30,40,50,60,70,80,95), bukan 11.** `90-overrides.css` hanya muncul di komentar, bukan sebagai file/`<link>`.
  - **Cek visual dengan lagu termuat** (3 WAV, lagu #1 diputar → ON AIR) di **1440×900, 1024×768, 768×1024, 390×844**: tanpa overflow horizontal, tanpa error JS, 3 kartu tampil. Terlihat benar di 1440 & 390: kartu aktif (hijau + PAUSE amber), berikutnya (bar kiri amber + badge BERIKUTNYA), kartu ke-3 normal, tombol ▲ nonaktif di kartu pertama & ▼ nonaktif di kartu terakhir, Deck A (ON AIR, 00:01/00:06, -00:04, scrubber), Deck B state kosong, toast sukses dengan ikon.
  - **`dist/` TIDAK di-push** (lihat aturan 6): build lokal berhasil tetapi `put_file` ±300 KB tidak praktis. Pages/APK dibangun dari sumber oleh CI, jadi tidak berdampak ke pengguna. Commit `dist/` bila perlu dari komputer lokal.

## Langkah berikutnya (semuanya opsional — putuskan pengguna)
Redesign inti sudah selesai. Jika ingin lanjut, pilih **satu** per giliran:
1. Emoji → SVG `.ico` di judul panel/pencarian/kartu cue (ubah `index.html` + `js/06-rundown.js`; risiko kecil, uji smoke).
2. Menu "Lainnya" untuk merapikan header (±15 kontrol) — ubah `index.html` + JS.
3. Focus trap modal + kembalikan fokus ke pemicu (`js/12-modals.js`).
4. Pad Deck B `role="button" tabindex="0"` (hati-hati: Spasi dipakai global di `15-keyboard.js`).
5. Penanganan landscape ponsel (tinggi ≤500 px) di `30-layout.css`.
6. Header panel ponsel: "Reset Status Putar"/"Auto-siap" turun baris (tinggi ±81 px, terlihat di screenshot 390 px) — pertimbangkan menu aksi ringkas.
7. Durasi toast `warn/error` 3 dtk → 5 dtk (`js/03-utils.js`).
8. Ganti scrubber native ke range kustom (Firefox tidak menampilkan isi progres) — menyentuh pemutaran, hati-hati.
9. Teks tombol saat `.awaiting` (jeda otomatis) masih "▶ LANJUTKAN": pertimbangkan penanda tambahan.
10. Bersihkan sisa kecil: `#fff` di `20-buttons.css` (teks tombol di atas isi berwarna) dan hex scrollbar `#2a3350/#3b4666` di `00-base.css` → token (`--text-main`/`--border-strong`).
11. Audit state loading/error GDrive scan & YouTube.

## Temuan yang ditunda (jangan lupa)
- Ikon kartu cue (🎹 ✏️ ✕ ⏱ 📄 📌 🔗 ▲ ▼ ⠿) dan state kosong (🎶 📂 ▶️) masih emoji/teks di template JS.
- HTML5 drag & drop tidak jalan di layar sentuh; handle ⠿ hanya berguna di desktop. Pengurutan di ponsel lewat ▲/▼.
- `.cue-left` (nomor urut & handle) disembunyikan di ≤700 px (perilaku lama dipertahankan); `.cue-actions` wrap ±2 baris di ponsel (terlihat rapi di screenshot 390 px).
- Scrubber native: isi progres hanya di Chromium/Safari (lewat `accent-color`).
- Hal yang tidak bisa diuji otomatis: YouTube, Google Drive API, perilaku APK di perangkat nyata.

## Catatan teknis untuk sesi berikutnya
- Jangan sentuh JS pemutaran (Deck A/B, fade, titik berhenti) dalam redesign ini.
- Token status: `--green/--green-text/--green-bg`, `--amber/--amber-text/--amber-bg`, `--red/--red-solid/--red-text/--red-bg`, `--cyan/--cyan-text/--cyan-bg`, `--accent/--accent-hover/--accent-text/--accent-bg`. Teks gelap di atas isi hijau/amber/cyan: `var(--bg-app)`. Skala spasi `--sp-1..5` (4/8/12/16/24). Tidak ada token "hitam murni".
- Pola konsisten: bar status kiri lewat `inset box-shadow` (tanpa border yang menggeser isi), cincin status `0 0 0 3px var(--*-bg)` untuk elemen tayang/berputar, badge/pil `border:1px solid transparent`, hover dibungkus `@media (hover: hover)`, `color-mix()` selalu dengan fallback token solid di baris sebelumnya (WebView lama).
- Tombol transport/Deck (`.btn-fade`, `.btn-seek`, `.btn-stop`, `.btn-loop`, `.btn-duck`, `.btn-giant-play`) didefinisikan di `50`; `.btn-pausept/.btn-stoppt/.btn-startpt` di `95`; `.btn-crossfade` di `60`. Jangan diulang di `20`.
- `css/95-agenda.css` dimuat terakhir dan menimpa gaya penanda detik/Deck A; cek di sana bila perubahan gaya tidak berefek. Uji di browser, jangan hanya membaca kode.
