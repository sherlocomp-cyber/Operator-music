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
6. `dist/stagecue-pro.html` **tidak bisa dibangun lewat push file**. Setelah serangkaian langkah selesai, jalankan di lokal/CI: `python3 tests/smoke.py` lalu `python3 build.py` dan commit `dist/`. Sampai itu dilakukan, `dist/` masih tampilan lama.
7. Gaya penulisan CSS: header komentar file, selector lama dipertahankan, target sentuh ≥40 px lewat `@media (pointer: coarse)`, `font-variant-numeric: tabular-nums` untuk angka/waktu, `var(--font-mono)` untuk jam/kode, transisi hanya pada properti yang berubah (bukan `all`).
8. Skala tombol yang berlaku (sudah di `20-buttons.css`): `.btn` (md) · `.btn-sm` · `.btn-lg`; varian `.btn-primary`, `.btn-yt`, `.btn-gdrive`, `.btn-lock-active`, `.btn-danger-outline`. Kelas `-sm`/`-lg` belum dipakai di HTML — bisa menggantikan inline `padding/font-size` pada langkah 12.

## Aturan kerja bertahap (WAJIB, supaya aman saat kuota habis / pindah akun)
1. **Satu langkah per giliran.** Kerjakan hanya satu baris dari tabel "Rencana". Jangan menggabung beberapa file dalam satu giliran, walaupun pengguna meminta "perbaiki semuanya": sisanya dicatat sebagai langkah berikutnya.
2. **Urutan tiap langkah:** baca file target + token → review kritis (standar di bawah) → ubah dengan potongan kecil (Edit, bukan tulis ulang) → uji → **commit & push segera** → perbarui "Progres" di file ini → push lagi → tutup dengan blok CHECKPOINT.
3. **Push segera.** Jangan menunda push ke akhir sesi. Satu langkah = satu commit, pesan commit memuat nomor langkah (contoh: `ui: langkah 4 — css/30-layout.css`).
4. **Update handoff di commit yang sama atau segera sesudahnya.** Centang langkah di "Progres", tulis keputusan baru, dan isi satu "Langkah berikutnya" yang konkret. Jika handoff tidak diperbarui, langkah dianggap belum selesai.
5. **Jika kuota hampir habis:** hentikan pekerjaan baru, push apa yang sudah jadi, perbarui handoff, lalu kirim CHECKPOINT.
6. Setelah langkah 13 selesai: `python3 tests/smoke.py`, `python3 build.py`, commit `dist/`.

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
1. **Token belum dipakai merata.** `30`–`95` dan `90-overrides.css` masih memakai warna hard-code lama. Contoh di `50-deck-a.css`: `#152136/#0c121f` (kartu deck), `#34d399`, `#fde68a`, `#fecaca`, `#f87171`, `#fca5a5`, `#67e8f9`, gradasi hijau `#10b981→#059669`, `'JetBrains Mono'`. (`10`, `20` sudah bersih.)
2. **Header terlalu padat:** ±15 kontrol. Sebagian dibantu CSS (STOP menonjol, tombol hapus dipisah, strip geser di ponsel). Pengelompokan sebenarnya (menu "Lainnya") butuh ubah `index.html` + JS → langkah 12 bila perlu.
3. **`90-overrides.css` menimpa file sebelumnya** (`:focus-visible` cyan vs aksen di base, `.btn-icon`, `.cue-title`, `.np-title`, `.btn-giant-play`, `.workspace`, `body.on-air header` dan blok `@media 700px` untuk `header`/`.event-title-input`) dan mematikan semua animasi lewat `prefers-reduced-motion` secara kasar.
4. **`@keyframes pulseAlert` didefinisikan dua kali** (`00-base.css` dan `50-deck-a.css`, nilai opacity beda: .55 vs .6). Hapus salah satu (pertahankan di base) saat langkah 6.
5. **Gaya inline banyak di `index.html`** (ukuran tombol panel, daftar pintasan, grid modal, warna cyan Deck B, `#btnPanic`) → pindahkan ke kelas.
6. **Ikon = emoji** (render beda tiap OS). Kelas `.ico` (SVG stroke) sudah ada tapi belum dipakai.
7. **Aksesibilitas:** modal belum `role="dialog" aria-modal="true" aria-labelledby`; tombol tutup `✕` tanpa `aria-label`; status deck tanpa `aria-live`.
8. **Target sentuh:** transport & pad Deck B perlu ≥44 px di layar sentuh/tablet (tombol `.btn` sudah ditangani di langkah 3).
9. **Responsif:** hanya breakpoint 1050 px dan 700 px; belum ada penanganan landscape ponsel.
10. **State kosong/loading/error** belum seragam (daftar rundown kosong, GDrive scan, YouTube error).

## Rencana (satu file per langkah, urut)
| # | File | Isi pekerjaan |
|---|---|---|
| 1 | `HANDOFF-UIUX.md` | audit + rencana ✅ |
| 2 | `css/10-header.css` | header berbasis token ✅ |
| 3 | `css/20-buttons.css` | skala & varian tombol ✅ |
| 4 | `css/30-layout.css` | grid workspace, panel, header panel, breakpoint desktop/tablet/mobile |
| 5 | `css/40-rundown.css` | kartu cue, filter pill, pencarian, state kosong, status aktif/berikutnya/selesai |
| 6 | `css/50-deck-a.css` | pemutar utama, readout waktu, scrubber, transport (≥44 px sentuh), volume; ganti hex ke token; hapus `pulseAlert` dobel |
| 7 | `css/60-deck-b.css` | pad pengiring, crossfade, footer |
| 8 | `css/70-toast.css` | toast (sukses/error/info) |
| 9 | `css/80-modals.css` | dialog, form, tab, info-box, fokus |
| 10 | `css/95-agenda.css` | rundown acara, statistik, log |
| 11 | `css/90-overrides.css` | lebur ke file asal, hapus duplikat (kandidat #3 di CATATAN) — **terakhir** |
| 12 | `index.html` | aria/role, rapikan inline-style → kelas, pastikan tidak ada ID berubah |
| 13 | build & uji | `tests/smoke.py`, `build.py`, commit `dist/`, cek visual 1440/1024/768/390 px |

## Progres
- [x] 1. HANDOFF-UIUX.md dibuat
- [x] 2. css/10-header.css — token penuh, `position:sticky` ≤1050 px, strip aksi geser ≤700 px, `#btnPanic` & `#btnClearAll` diberi perlakuan khusus lewat selector ID (inline style STOP tetap berlaku)
- [x] 3. css/20-buttons.css — transisi per-properti, hover primer pakai `--accent-hover` (bukan `#2563eb`), varian YT/GDrive/lock/danger pakai token, `.btn-sm/.btn-lg`, `min-height:40px` hanya untuk `pointer: coarse`
- [x] 4. css/30-layout.css — grid `minmax(0, …)` (kolom tak melebar), `.panel` pakai `--shadow-md`, drag-zone pakai token (bukan biru lama), header panel seragam 48 px, judul panel 12px/650/tracking .08em (tidak berteriak), `#cueCount` mono tabular, judul `display:block` (memperbaiki "( 0 )" bercelah), segmented control filter dengan hover/active berkedalaman, pencarian fokus dengan ring `--accent-bg`, safe-area untuk APK, sentuh ≥34/40 px (input 16px anti-zoom iOS), ≤700 px filter & pencarian selebar penuh. **Token baru di `00-base.css`: `--sp-1..--sp-5` (skala spasi 4/8/12/16/24)** — pakai di langkah berikutnya. Diuji: `tests/smoke.py` lulus; screenshot 1440/1024/768/390 tanpa overflow horizontal.
- [ ] 5. css/40-rundown.css ← **berikutnya** (kartu cue, filter, state kosong, status aktif/berikutnya/selesai; ganti hex ke token, pakai `--sp-*`)
- [ ] 6–13 belum

## Temuan yang ditunda dari langkah 4 (jangan lupa)
- Emoji 🔍 / 🎵 / 🎛️ di judul panel & pencarian masih emoji → ganti ke SVG `.ico` di langkah 12 (butuh ubah `index.html`).
- Header panel di ponsel (≤700 px): tombol "Reset Status Putar" / "Auto-siap" turun baris di bawah judul (tinggi ±81 px). Pertimbangkan menu aksi ringkas di langkah 12.
- Belum ada penanganan landscape ponsel (tinggi ≤500 px).
- `90-overrides.css` baris 28–38 masih menimpa `.workspace`/`.panel`; lebur di langkah 11.

## Catatan untuk sesi berikutnya
- Belum ada pengujian visual; semua perubahan baru dibaca dari kode (tidak ada browser di sesi ini).
- Tombol transport/Deck (`.btn-fade`, `.btn-seek`, `.btn-stop`, `.btn-loop`, `.btn-duck`, `.btn-giant-play`, `.btn-pausept`, `.btn-stoppt`, `.btn-startpt`, `.btn-crossfade`) didefinisikan di `50`/`60`; jangan diulang di `20`.
- Di header ponsel, `.top-actions .btn` diberi `min-height:40px` di `10-header.css` (tumpang tindih aman dengan langkah 3).
- Jangan sentuh JS pemutaran (Deck A/B, fade, titik berhenti) dalam redesign ini.
