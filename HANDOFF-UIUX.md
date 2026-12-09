# HANDOFF — Redesign UI/UX StageCue Pro

> Cara lanjut dari akun lain: katakan **"lanjut dari HANDOFF-UIUX.md"**.
> Baca file ini + `CLAUDE.md` + `CATATAN.md`, kerjakan **satu langkah** dari "Rencana", push file-nya, lalu perbarui bagian "Progres" di bawah.

## Tujuan
Naikkan tampilan & pengalaman pakai ke standar profesional/premium (acuan: Linear, Notion, Stripe, Apple, Material 3) **tanpa mengubah fungsi, data, ID elemen, atau urutan file**. Aplikasi dipakai LIVE: kestabilan > gaya.

## Aturan khusus redesign
1. **Jangan ubah/hapus `id` dan `data-*`** di `index.html` — dipakai JS. Jangan ganti urutan `<link>`/`<script>`.
2. Prioritaskan **CSS saja**. Sentuh `index.html` hanya untuk atribut aksesibilitas (`aria-*`, `role`) dan hanya setelah memeriksa JS yang menulis ulang tombol (`textContent`/`innerHTML` pada `#btnEvent`, `#btnToggleLock`, `#btnLoop`, `#btnPlayPause`, `#btnAutoReady`, `#btnToggleVideo`, `#btnDuck`).
3. Pakai **token** dari `css/00-base.css` (`--accent`, `--r-md`, `--shadow-md`, dst.). Dilarang menambah warna hex baru di file lain; tambahkan token di `00-base.css` bila perlu.
4. Nama token lama dipertahankan (dipakai inline oleh template JS): `--bg-card`, `--text-muted`, `--amber-bg`, dst.
5. Kelas yang dipakai JS jangan diganti nama (cari dulu di `js/` sebelum mengubah selector).
6. `dist/stagecue-pro.html` **tidak bisa dibangun lewat push file** (alat `put_file` hanya satu file per commit). Setelah serangkaian langkah selesai, jalankan di lokal/CI: `python3 tests/smoke.py` lalu `python3 build.py` dan commit `dist/`. Sampai itu dilakukan, `dist/` masih tampilan lama.
7. Gaya penulisan CSS: header komentar file, selector lama dipertahankan, target sentuh ≥40 px lewat `@media (pointer: coarse)`, `font-variant-numeric: tabular-nums` untuk angka/waktu, `var(--font-mono)` untuk jam/kode, transisi hanya pada properti yang berubah (bukan `all`).
8. Skala tombol yang berlaku (sudah di `20-buttons.css`): `.btn` (md) · `.btn-sm` · `.btn-lg`; varian `.btn-primary`, `.btn-yt`, `.btn-gdrive`, `.btn-lock-active`, `.btn-danger-outline`. Kelas `-sm`/`-lg` belum dipakai di HTML — bisa menggantikan inline `padding/font-size` pada langkah 12.

## Aturan kerja bertahap (WAJIB, supaya aman saat kuota habis / pindah akun)
1. **Satu langkah per giliran.** Kerjakan hanya satu baris dari tabel "Rencana". Jangan menggabung beberapa file dalam satu giliran, walaupun pengguna meminta "perbaiki semuanya": sisanya dicatat sebagai langkah berikutnya.
2. **Urutan tiap langkah:** baca file target + token → review kritis (standar di bawah) → ubah dengan potongan kecil (Edit, bukan tulis ulang) → uji → **commit & push segera** → perbarui "Progres" di file ini → push lagi → tutup dengan blok CHECKPOINT.
3. **Push segera.** Jangan menunda push ke akhir sesi. Satu langkah = satu commit, pesan commit memuat nomor langkah (contoh: `ui: langkah 4 — css/30-layout.css`).
4. **Update handoff di commit yang sama atau segera sesudahnya.** Centang langkah di "Progres", tulis keputusan baru, dan isi satu "Langkah berikutnya" yang konkret. Jika handoff tidak diperbarui, langkah dianggap belum selesai.
5. **Jika kuota hampir habis:** hentikan pekerjaan baru, push apa yang sudah jadi, perbarui handoff, lalu kirim CHECKPOINT.
6. Setelah langkah 13 selesai: `python3 tests/smoke.py`, `python3 build.py`, commit `dist/`.

## Cara menguji di sesi Claude (ditemukan di langkah 8 — pakai ini!)
Sesi dengan alat bash **bisa** menguji sungguhan (sebelum langkah 8 dikira tidak bisa):
```
cd /tmp && git clone -q --depth 1 https://github.com/sherlocomp-cyber/Operator-music repo && cd repo
python3 tests/smoke.py                       # Chromium headless + Playwright sudah terpasang; lulus = "SEMUA LULUS"
# tangkapan layar: Playwright chromium, viewport 1440×900 dan 390×844 (has_touch/is_mobile untuk ponsel),
# page.goto("file://…/index.html"); cek document.documentElement.scrollWidth > clientWidth (overflow X)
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

**Masalah**
1. **Token belum dipakai merata.** `80`–`95` dan `90-overrides.css` masih memakai warna hard-code lama. (`10`–`70` sudah bersih.)
2. **Header terlalu padat:** ±15 kontrol. Sebagian dibantu CSS (STOP menonjol, tombol hapus dipisah, strip geser di ponsel). Pengelompokan sebenarnya (menu "Lainnya") butuh ubah `index.html` + JS → langkah 12 bila perlu.
3. **`90-overrides.css` menimpa file sebelumnya** (`:focus-visible` cyan vs aksen di base, `.btn-icon`, `.cue-title`, `.np-title`, `.btn-giant-play`, `.toast-container`, `.workspace`, `body.on-air header` dan blok `@media 700px` untuk `header`/`.event-title-input`) dan mematikan semua animasi lewat `prefers-reduced-motion` secara kasar.
4. ~~`@keyframes pulseAlert` dobel~~ — selesai di langkah 6 (hanya tersisa di `00-base.css`, opacity .55).
5. **Gaya inline banyak di `index.html`** (ukuran tombol panel, daftar pintasan, grid modal, warna cyan Deck B, `#btnPanic`) → pindahkan ke kelas.
6. **Ikon = emoji** (render beda tiap OS). Kelas `.ico` (SVG stroke) sudah ada tapi belum dipakai.
7. **Aksesibilitas:** modal belum `role="dialog" aria-modal="true" aria-labelledby`; tombol tutup `✕` tanpa `aria-label`; status deck & toast tanpa `aria-live`.
8. **Target sentuh:** tombol `.btn` (langkah 3), transport Deck A (6), pad Deck B (7) sudah ≥40–48 px di layar sentuh. Sisa: tombol `.btn-*pt` (langkah 10) dan kontrol di modal (langkah 9).
9. **Responsif:** hanya breakpoint 1050 px dan 700 px; belum ada penanganan landscape ponsel.
10. **State kosong/loading/error** belum seragam (daftar rundown kosong, GDrive scan, YouTube error).

## Rencana (satu file per langkah, urut)
| # | File | Isi pekerjaan |
|---|---|---|
| 1 | `HANDOFF-UIUX.md` | audit + rencana ✅ |
| 2 | `css/10-header.css` | header berbasis token ✅ |
| 3 | `css/20-buttons.css` | skala & varian tombol ✅ |
| 4 | `css/30-layout.css` | grid workspace, panel, header panel, breakpoint desktop/tablet/mobile ✅ |
| 5 | `css/40-rundown.css` | kartu cue, filter pill, pencarian, state kosong, status aktif/berikutnya/selesai ✅ |
| 6 | `css/50-deck-a.css` | pemutar utama, readout waktu, scrubber, transport (≥44 px sentuh), volume; ganti hex ke token; hapus `pulseAlert` dobel ✅ |
| 7 | `css/60-deck-b.css` | pad pengiring, crossfade, footer, `.up-next-card` ✅ |
| 8 | `css/70-toast.css` | toast (sukses/error/warn) ✅ |
| 9 | `css/80-modals.css` | dialog, form, tab, info-box, fokus ✅ |
| 10 | `css/95-agenda.css` | rundown acara, statistik, log + **semua hex yang tersisa** ✅ |
| 11 | `css/90-overrides.css` | lebur ke file asal, hapus duplikat (kandidat #3 di CATATAN) ✅ |
| 12 | `index.html` | aria/role, rapikan inline-style → kelas, pastikan tidak ada ID berubah |
| 13 | build & uji | `tests/smoke.py`, `build.py`, commit `dist/`, cek visual 1440/1024/768/390 px |

## Progres
- [x] 1. HANDOFF-UIUX.md dibuat
- [x] 2. css/10-header.css — token penuh, `position:sticky` ≤1050 px, strip aksi geser ≤700 px, `#btnPanic` & `#btnClearAll` diberi perlakuan khusus lewat selector ID (inline style STOP tetap berlaku)
- [x] 3. css/20-buttons.css — transisi per-properti, hover primer pakai `--accent-hover` (bukan `#2563eb`), varian YT/GDrive/lock/danger pakai token, `.btn-sm/.btn-lg`, `min-height:40px` hanya untuk `pointer: coarse`
- [x] 4. css/30-layout.css — grid `minmax(0, …)` (kolom tak melebar), `.panel` pakai `--shadow-md`, drag-zone pakai token (bukan biru lama), header panel seragam 48 px, judul panel 12px/650/tracking .08em (tidak berteriak), `#cueCount` mono tabular, judul `display:block` (memperbaiki "( 0 )" bercelah), segmented control filter dengan hover/active berkedalaman, pencarian fokus dengan ring `--accent-bg`, safe-area untuk APK, sentuh ≥34/40 px (input 16px anti-zoom iOS), ≤700 px filter & pencarian selebar penuh. **Token baru di `00-base.css`: `--sp-1..--sp-5` (skala spasi 4/8/12/16/24)** — pakai di langkah berikutnya. Diuji: `tests/smoke.py` lulus; screenshot 1440/1024/768/390 tanpa overflow horizontal.
- [x] 5. css/40-rundown.css — semua hex lama diganti token (tanpa hex baru); spasi pakai `--sp-*`; status kartu: **aktif** = border hijau + bar kiri inset + cincin `--green-bg`, **berikutnya** = bar kiri amber (inset box-shadow, bukan `border-left` 4px, jadi isi kartu tidak bergeser), **selesai** = redup `--bg-panel`; badge disederhanakan (tipe file audio netral, video aksen, YouTube merah; hijau/amber hanya untuk status Auto-Next/Berikutnya; semua badge `border:1px solid transparent` agar tinggi sama); `.cue-num` mono tabular; hover dibungkus `@media (hover: hover)` (tidak lengket di layar sentuh); teks tombol PLAY di atas hijau/amber pakai `--bg-app` (hover hijau tidak lagi putih di atas hijau, kontras buruk); `.btn-icon:disabled` diberi gaya (▲/▼ di ujung daftar); `.cue-meta` tabular + ellipsis; **bug lama diperbaiki:** penanda `drop-above` tidak terlihat di kartu aktif/berikutnya karena kalah spesifisitas; sentuh: `.cue-actions .btn-icon` & tombol PLAY 40 px (spesifisitas dinaikkan agar menang atas `90-overrides.css`), padding bawah daftar `env(safe-area-inset-bottom)`. Nilai `.btn-icon` 32px, `.btn-play-row` 82×34, `.cue-title` 14px sengaja disamakan dengan `90-overrides.css`. Kelas dan struktur DOM `js/06-rundown.js` tidak diubah.
- [x] 6. css/50-deck-a.css — tanpa hex (termasuk `#000` → `--bg-app`, `#fff` → `--text-main`) dan tanpa `rgba()` mentah; `'JetBrains Mono'`/`monospace` → `var(--font-mono)`; **`@keyframes pulseAlert` dobel dihapus** (sumber tunggal di `00-base.css`); kartu Deck A gradien `--bg-card→--bg-panel` + `--shadow-sm`; pil status: border transparan default agar tinggi tidak melompat antar STANDBY/ON AIR/DIJEDA, warna pakai pasangan `*-bg/*-text`; batang visualizer hijau saat `body.on-air`; judul lagu 20px/700 tracking −.015em (`text-wrap: balance`); catatan guru & peringatan titik otomatis memakai bar kiri amber / border merah; **readout waktu**: elapsed 28px mono tabular (sebelumnya 24px), remaining 20px, `ending-soon` pakai `--red-text`; scrubber tetap native (`accent-color`, jadi isi progres tetap tampil) — pin ditokenkan (`--text-main` border, hover memanjang), layer pin `left/right` 7→8px (thumb native 16px); input penanda fokus ring `--accent-bg`; chip penanda `--font-mono` tabular; **transport**: tombol PLAY utama min 56px (64px sentuh), fade/seek/stop/loop min 40px (48px sentuh), hover tidak lagi memutihkan teks di atas hijau (kontras buruk), aktif-main = amber solid `--amber` dengan teks `--bg-app`, `:disabled` seragam (opacity .4), `:active` scale .98; `.btn-duck` min 36px (44px sentuh); volume-bar `--bg-app`, badge mono tabular; sentuh: pin 14px, padding scrubber 12px (pin `top:8px` agar tetap sejajar thumb), input penanda 16px anti-zoom, slider volume 28px. Kelas/ID tidak diubah; JS Deck A/B tidak disentuh.
- [x] 7. css/60-deck-b.css — tanpa hex/`rgba()` mentah (cyan `#67e8f9`, `rgba(6,182,212,…)`, `#0d1524`, `#022026`, `#000` → token); kartu Deck B memakai **border netral `--border-light`** (sama dengan Deck A, sebelumnya border cyan tebal) — identitas cyan hanya dari gradien halus `--cyan-bg→--bg-panel`, judul `--cyan-text` dan pad aktif; judul 12px/700 tracking .05em (sebelumnya 800/.6px, terlalu berteriak); **pad**: `min-height:44px` (48px sentuh), hover hanya di `@media (hover: hover)`, `:active` scale .985, **berputar** = latar `--cyan-bg` + border cyan + cincin 3px `--cyan-bg` (pola sama dengan kartu aktif Deck A) + nama `--cyan-text`; tombol ✕ pad (`.bg-pad-del`, dideteksi JS lewat `classList`) diperbesar 28px (40px sentuh, margin negatif agar tidak menambah tinggi pad) dengan hover `--red-bg/--red-text`; **crossfade**: gradien cyan→hijau token, teks `--bg-app` (hover tidak lagi hitam pekat), `flex:1 1 220px` agar wrap rapi di sempit, disabled opacity .4, min 40px (48px sentuh); **`.up-next-card`** = `--amber-bg` + bar kiri amber (pola "berikutnya" konsisten dengan kartu cue); sentuh: `.deck-b-footer .btn`, `.deck-b-controls .btn`, `.up-next-card .btn` min 44px (menang atas padding inline karena `min-height`), slider volume pengiring 28px. Kelas/ID tidak diubah; `js/07-deck-b.js` tidak disentuh.
- [x] 8. css/70-toast.css — tanpa `rgba()`/hex; **bar status kiri lewat inset box-shadow** (sebelumnya `border-left:4px` yang menggeser isi dan merusak sudut membulat) + **ikon bulat kecil via `::before`** (✓ sukses, ! peringatan, ✕ galat; pasangan `*-bg/*-text`, tanpa ubah JS); teks 13px/500 (sebelumnya 600 — terlalu tebal untuk kalimat), `line-height:1.45`, `overflow-wrap:anywhere`, bayangan `--shadow-md`, radius `--r-lg`; posisi pakai `env(safe-area-inset-bottom/right)` (APK); `align-items:flex-end` agar toast pendek tidak melebar. Toast tanpa tipe (netral) tetap tanpa ikon. **`@keyframes slideUp` dipertahankan di sini (tidak dipakai file lain)**; JS menutup toast dengan opacity/transform inline 0.2s, jadi `.toast` sengaja tanpa `transition`. Blok ponsel yang sempat ditulis dihapus karena `90-overrides.css` (`max-width:min(92vw,380px)`) menimpanya dan akan menempelkan toast ke kiri. **Diuji nyata:** `tests/smoke.py` SEMUA LULUS (index.html + hasil build); screenshot 1440×900 & 390×844 dengan 4 toast bertumpuk — tanpa overflow horizontal, tanpa error JS, posisi benar.
- [x] 9. css/80-modals.css — tanpa hex/`rgba()` mentah (semua token); backdrop `--bg-overlay` + blur, animasi masuk `modalFade`/`modalRise` (hanya di file ini; reduced-motion sudah ditangani `90-overrides`); `.modal` `--r-xl` + `--shadow-lg`, `max-height` 90dvh; header 56px (judul 15px/650), body padding `--sp-5` gap `--sp-4`, footer `--bg-app` + safe-area; **form**: `.form-control` fokus = border aksen + ring 3px `--accent-bg` (sebelumnya hanya ganti border), hover `--border-strong`, placeholder, `readonly` netral, `user-select:text` (body `user-select:none` bisa mengganggu input di Safari); `.tab-btn` hanya mewarisi `button` global dari 20 → kini segmented control (`.tabs` berlatar `--bg-app`, tab aktif aksen, geser horizontal di sempit); `.info-box` = `--accent-bg` + bar kiri aksen (pola sama kartu cue), `<b>` terang; `.gdrive-file-list/-item` ber-token, `kbd` gaya keycap mono (`--cyan-text`); sentuh: input 44px/16px anti-zoom, tab/baris/tombol footer ≥40–44px, tombol ✕ 40px; ≤700px modal jadi bottom-sheet (`align-items:flex-end`, 94dvh), tombol footer melebar. **Diuji nyata:** `tests/smoke.py` SEMUA LULUS; screenshot 5 modal (edit, YouTube, GDrive, data, agenda) di 1440×900 & 390×844 — tanpa overflow horizontal, tanpa error JS. Kelas/ID/JS tidak diubah.
- [x] 10. css/95-agenda.css — tanpa hex/rgba mentah; `.btn-startpt/-pausept/-stoppt` skala `.btn-sm` (34px, 44px sentuh) pakai pasangan `*-bg/*-text` + border `color-mix()` dengan **fallback token solid** (baris color-mix diabaikan WebView lama), hover `brightness`; **baris penanda: input penuh + 4 tombol sama lebar, grid 2×2 di ≤700px** (diukur: 149×44px); chip waktu `--red-text/--green-text/--cyan-text` mono tabular; `.btn-giant-play.awaiting` pakai `--shadow-md`; `.badge-miss/-warn` pasangan `*-text`; `.agtab` pill ber-token (tiga tab sebaris & membungkus teks di ponsel); `.ag-item.now` = border cyan + cincin 3px `--cyan-bg` (pola kartu aktif); `.ag-time/.ag-stat b` `--font-mono` tabular; skala `--sp-*`; textarea impor 16px di sentuh. Bonus: bar kiri `.info-box` di 80 diganti `currentColor` (varian amber/hijau inline dari JS tidak lagi berbar biru). **Diuji nyata:** smoke SEMUA LULUS; screenshot agenda (2 segmen) & baris penanda 1440/390, tanpa overflow/error JS.
- [x] 11. css/90-overrides.css **dihapus** (file + `<link>` di `index.html`; `build.py` membaca daftar dari `index.html` jadi tanpa ubahan). Hampir semua aturannya sudah identik dengan file asal (`.btn-icon`, `.btn-play-row`, `.cue-title`, `.np-title`, `.btn-giant-play`, `.toast-container`, `.next-cue`, transisi header) → dibuang. Yang unik dipindah: `body.on-air .logo-badge` pulse → 10; padding/`width:100%` header ponsel (+safe-area) → 10; `grid-template-rows`/`min-height:0` workspace, `.panel{min-height:0}`, aturan tablet `body min-height:100dvh`, `.workspace{rows:none}`, `.panel{overflow:visible}` → 30; `scroll-margin`, `min-height:0/overscroll/touch-action` daftar cue, blok ≤1050 (`overflow:visible`, min 280px) & ≤700 (`.cue-left` hilang, `.cue-actions` wrap 150px, grid kartu) → 40; `.console-body` scroll + padding bawah 28px, `.transport-grid` 2 kolom ≤700 → 50; reduced-motion → 00. **Keputusan:** (a) `:focus-visible` kini cincin aksen dari base (bukan cyan: cyan tak terlihat di atas elemen Deck B); (b) reduced-motion = durasi 0.01ms + 1 iterasi (bukan `animation:none`, agar keadaan akhir animasi tetap tercapai); (c) `.cue-left` tetap disembunyikan di ponsel (perilaku lama dipertahankan); (d) glow ON AIR header memakai `color-mix()` 28% (fallback token) agar sekuat sebelumnya. **Diuji nyata:** snapshot gaya komputasi 23 selektor × 26 properti di 1440/1024/768/390 px dengan lagu termuat & ON AIR, sebelum vs sesudah → hanya beda: urutan `transition-property` header (tak berefek) dan sintaks warna glow; tanpa overflow X; smoke SEMUA LULUS. CATATAN.md & CLAUDE.md diperbarui.
- [~] 12. index.html — dikerjakan per kelompok. **12a ✅ aksesibilitas modal & toast:** 8 modal (`yt, edit, gdrive, data, agenda, agEdit, check, shortcuts`) kini `role="dialog" aria-modal="true" aria-labelledby` (h3 diberi id `<modal>Title`; `agEditHead` yang sudah ada dipakai ulang), tombol ✕ `aria-label="Tutup"`; `#toastContainer` `role="status" aria-live="polite"`; `showToast` (js/03-utils.js) memberi `role="alert"` pada toast `error`. Tidak ada ID lama berubah (diverifikasi diff). **Tes baru di `tests/smoke.py`** (modal ber-dialog/judul/Tutup, toast live) — lulus di index.html & build. Belum: fokus masuk/keluar modal (focus trap, kembalikan fokus ke pemicu) dan Esc sudah ada di `15-keyboard.js` — focus trap butuh JS di `12-modals.js` (opsional, uji manual).
  - **12b ✅:** `.info-box.is-warn/.is-ok` di `80-modals.css` (border `color-mix` + fallback token); `js/19-agenda-view.js` pakai kelas itu (inline `#fde68a`/`rgba(...)` dihapus) dan `var(--red-text/--green-text)` untuk selisih & jam aktual; `agendaPill()` → `var(--cyan-text)`; `#upNextNote` → `var(--amber-text)`; modal Cek Kesiapan (`js/25-operator-tools.js`) `var(--green/--amber/--red)`. **Regresi langkah 9 ditemukan & diperbaiki:** `.form-control{width:100%}` melebarkan dropdown `#agFilter` di toolbar agenda → `.ag-toolbar .form-control{width:auto}` di 95 (diukur 122px). Sengaja TIDAK disentuh: `js/04-audio-engine.js:53` (`#f87171`, warna batang visualizer — file audio engine, risiko pemutaran) dan CSS cetak laporan di `js/22-report-pdf.js` (dokumen terpisah, putih untuk cetak). Smoke lulus.
  - **12c ← berikutnya:** (lihat di bawah)
  - 12c (detail): inline style Deck B (`#btnAddBgFiles`, `#bgVolumeText`, `#bgVolumeSlider`, `#btnBgFadeStop`) & `#btnPanic`, tombol penanda `#btnAddCuePoint` → kelas; judul Deck B dipersingkat.
  - 12d: emoji → SVG `.ico` (judul panel/pencarian), `.empty-note`, pad Deck B `role=button`/`tabindex` (hati-hati Spasi = play/pause global), `aria-label` tombol kartu cue (✕/▲/▼/✏️/🎹) di `js/06-rundown.js`.
- [ ] 13 belum

## Temuan yang ditunda (jangan lupa)
Dari langkah 4:
- Emoji 🔍 / 🎵 / 🎛️ di judul panel & pencarian masih emoji → ganti ke SVG `.ico` di langkah 12 (butuh ubah `index.html`).
- Header panel di ponsel (≤700 px): tombol "Reset Status Putar" / "Auto-siap" turun baris di bawah judul (tinggi ±81 px; terlihat di screenshot 390 px). Pertimbangkan menu aksi ringkas di langkah 12.
- Belum ada penanganan landscape ponsel (tinggi ≤500 px).
- ~~`90-overrides.css` menimpa `.workspace`/`.panel`~~ — dilebur di langkah 11.

Dari langkah 5:
- Ikon di kartu cue (🎹 ✏️ ✕ ⏱ 📄 📌 🔗 ▲ ▼ ⠿) dan state kosong (🎶 📂 ▶️) ditulis di template `js/06-rundown.js` sebagai emoji/teks. Mengganti ke SVG `.ico` butuh ubah JS (bukan CSS) — putuskan di langkah 12 (risiko: kecil, tetapi menyentuh render daftar yang dipakai LIVE; uji lewat smoke test). Tombol ✕/▲/▼/✏️/🎹 juga belum punya `aria-label` (hanya `title`).
- Pesan "Tidak ada lagu di kategori/pencarian ini." dan ikon 🎶 pada state kosong memakai gaya inline di JS; tidak bisa dirapikan lewat CSS tanpa ubah JS (kelas baru mis. `.empty-note`).
- `90-overrides.css` di ≤700 px menyembunyikan `.cue-left` (nomor urut & handle hilang di ponsel) dan membatasi `.cue-actions` ke 150 px; dengan tombol 40 px aksi wrap ke ±2 baris. Putuskan di langkah 11: tampilkan nomor kecil di ponsel atau pindahkan aksi sekunder (▲▼✏️✕) ke menu ringkas.
- `.btn-icon` dipakai global — **sudah dipastikan** dipakai juga sebagai tombol tutup ✕ di semua modal (`index.html`, `onclick="closeModal(...)"`). Tetap 32px/`inline-flex`, aman; tambahkan `aria-label="Tutup"` di langkah 12.
- HTML5 drag & drop tidak jalan di layar sentuh; handle ⠿ hanya berguna di desktop. Pengurutan di ponsel lewat ▲/▼.

Dari langkah 6:
- **`95-agenda.css` memuat gaya komponen Deck A yang masih hex/rgba — kerjakan di langkah 10 (bukan di 50):** `.btn-stoppt` (`#fca5a5`), `.btn-startpt` (`#6ee7b7`, `rgba(16,185,129,…)`), `.btn-pausept` (`#67e8f9`, `rgba(6,182,212,…)`), `.cp-chip.stop .cp-time` (`#f87171`), `.cp-chip.pause .cp-time` (`#67e8f9`), `.badge-miss` (`#fca5a5`), `.ag-music` (`#fbbf24`), `.btn-giant-play.awaiting` (`rgba(6,182,212,.4)`), `.agtab.active` (`#fff`). Tiga tombol `.btn-*pt` juga tidak punya `border-radius`/`min-height`/hover/disabled/target sentuh sendiri (hanya padding 5×10, ±26px tinggi) → beri skala seperti `.btn-sm` + ≥40px sentuh. `.badge-warn/.badge-miss` ditimpa di 95 setelah `.badge` di 40 (pasangan `*-bg/*-text` + `border:1px solid transparent` dari 40 tetap berlaku).
- `agendaPill()` di `js/11-cuepoints.js` memakai inline `color:#67e8f9` (hex di JS): ganti ke `var(--cyan-text)` bersama perubahan JS kecil di langkah 12 (atau beri kelas `.cue-note-pill.is-agenda`).
- `.btn-pausept/.btn-stoppt/.btn-startpt` dan `#btnAddCuePoint` berada dalam `.cuepoints-input-row` tanpa kelas bersama; di ponsel keempat tombol + input wrap tak rapi (input sudah `flex-basis:100%` dari 95). Rapikan jadi grid 2×2 di langkah 10. (Di screenshot 1440 px sudah tampak rapi satu baris.)
- Scrubber native: isi progres hanya ada di Chromium/Safari (lewat `accent-color`); Firefox menampilkan thumb saja. Penggantian ke range kustom (butuh JS untuk variabel progres) sengaja ditunda karena menyentuh pemutaran.
- `.awaiting` (kelas yang diberikan JS saat jeda otomatis) hanya memengaruhi `.btn-giant-play`; teks tombol belum berubah (masih "▶ LANJUTKAN"): pertimbangkan penanda tambahan di langkah 12.
- Teks inline `color:#fcd34d` di `#upNextNote` (`index.html`) → langkah 12 (`var(--amber-text)`).

Dari langkah 7:
- Gaya inline Deck B di `index.html` (tidak bisa ditimpa CSS tanpa `!important`) → langkah 12: `#btnAddBgFiles` (`border-color:rgba(6,182,212,0.4); color:#67e8f9; padding:4px 9px; font-size:11px`), `#bgVolumeText` (`color:#67e8f9; font-family:monospace`), `#bgVolumeSlider` (lebar 90px), `#btnBgFadeStop` (`padding:8px 10px`), wadah volume pengiring (flex inline). Buat kelas `.btn-deckb`/`.bg-volume` di `60-deck-b.css` lalu ganti inline-nya.
- Pad Deck B adalah `<div>` (bukan tombol) dibuat di `js/07-deck-b.js`: tidak bisa difokus keyboard dan tanpa `role="button"`/`aria-pressed` (pad aktif tanpa penanda non-warna selain emoji 🔊/▶). Perbaikan butuh ubah JS (`role="button" tabindex="0"` + handler Enter/Spasi — hati-hati: Spasi sudah dipakai global untuk play/pause di `15-keyboard.js`). Putuskan di langkah 12.
- State kosong Deck B ("Belum ada lagu pengiring…") memakai gaya inline di JS; sama seperti state kosong rundown (kelas `.empty-note` bersama, langkah 12).
- Judul Deck B di `index.html` panjang ("🎹 Deck B: Pengiring Siswa Naik Panggung & Siap-Siap (Auto-Loop)") dan semuanya huruf besar (terlihat terpotong/membungkus di screenshot 1440 px): dipersingkat di langkah 12 (mis. "Deck B · Pengiring").

Dari langkah 8:
- Toast tidak punya `role="status"`/`aria-live="polite"` di `#toastContainer` (`index.html`) → langkah 12 (toast `error` idealnya `assertive`; butuh JS kecil di `showToast`).
- Durasi toast tetap 3 detik di JS (`js/03-utils.js`); pesan peringatan panjang (mis. "Pause dulu lagu yang sedang berputar…") cukup lama dibaca? Pertimbangkan 5 detik untuk `warn`/`error` (ubah JS, opsional, langkah 12).
- Di ≤700 px toast menumpuk di atas panel konsol (bukan menutup tombol transport karena transport di bawah-lipat); tidak ada masalah terlihat di screenshot 390 px. Cek ulang saat langkah 13 dengan lagu termuat (tombol transport terlihat).

## Catatan untuk sesi berikutnya
- **Validasi awal langkah 9:** `tests/smoke.py` lulus. Masih ada `#fff` di `css/20-buttons.css` (baris ±49/67/78/99: teks tombol di atas isi berwarna) dan hex scrollbar `#2a3350/#3b4666` di `00-base.css` → bereskan (token `--text-main`/`--border-strong`) di langkah 11 atau 13; bukan blocker.
- Info-box di JS (`js/19-agenda-view.js`) memakai inline `color:#fde68a`, `rgba(245,158,11,…)`, `#6ee7b7` → ganti ke kelas varian `.info-box.is-warn/.is-ok` (CSS di 80) + ubah JS kecil di langkah 12.
- Modal `style="max-width:…"` inline di `index.html` dipertahankan (menang atas `.modal`); dialog belum `role="dialog" aria-modal="true" aria-labelledby` dan tombol ✕ belum `aria-label` → langkah 12.
- **Sesi bash bisa menguji sungguhan** (lihat bagian "Cara menguji di sesi Claude"). Langkah 5–7 baru dibaca dari kode lalu diuji lewat smoke test + screenshot kosong; **cek visual dengan lagu termuat (kartu aktif/berikutnya/selesai, Deck B berputar) belum dilakukan** — lakukan di langkah 13: impor WAV lewat Playwright seperti `tests/smoke.py`, screenshot 1440/1024/768/390.
- Tombol transport/Deck (`.btn-fade`, `.btn-seek`, `.btn-stop`, `.btn-loop`, `.btn-duck`, `.btn-giant-play`) kini didefinisikan di `50`; `.btn-pausept`, `.btn-stoppt`, `.btn-startpt` di `95`; `.btn-crossfade` di `60`. Jangan diulang di `20`.
- Di header ponsel, `.top-actions .btn` diberi `min-height:40px` di `10-header.css` (tumpang tindih aman dengan langkah 3).
- Jangan sentuh JS pemutaran (Deck A/B, fade, titik berhenti) dalam redesign ini.
- Token yang tersedia untuk teks/latar status: `--green/--green-text/--green-bg`, `--amber/--amber-text/--amber-bg`, `--red/--red-solid/--red-text/--red-bg`, `--cyan/--cyan-text/--cyan-bg`, `--accent/--accent-hover/--accent-text/--accent-bg`. Teks gelap di atas isi hijau/amber/cyan: `var(--bg-app)`. Skala spasi `--sp-1..5` (4/8/12/16/24). Tidak ada token "hitam murni"; latar video memakai `--bg-app`.
- Pola yang dipakai konsisten sejak langkah 5: bar status kiri lewat `inset box-shadow` (tanpa border yang menggeser isi), cincin status `0 0 0 3px var(--*-bg)` untuk elemen yang sedang tayang/berputar, badge/pil dengan `border:1px solid transparent`, hover dibungkus `@media (hover: hover)`, kelas sentuh dinaikkan spesifisitasnya (`.parent .child`) agar menang atas `90-overrides.css`. Aturan yang ditimpa `90-overrides.css` (urutan muat: 90 setelah 80, sebelum 95) tidak bisa dikalahkan oleh blok media di file bernomor kecil kecuali spesifisitasnya lebih tinggi — uji di browser, jangan hanya membaca.
