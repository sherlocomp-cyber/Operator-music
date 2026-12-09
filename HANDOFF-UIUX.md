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

## Hasil audit (awal)
**Sudah baik**
- `00-base.css` sudah memuat sistem token "Stage Dark" (permukaan berlapis, semantik hijau/amber/merah/cyan, radius, bayangan, font sistem offline, `:focus-visible`, `.sr-only`, `.ico`).

**Masalah**
1. **Token belum dipakai merata.** `10-header.css` s.d. `95-agenda.css` masih memakai warna hard-code lama (mis. header `rgba(13,19,32,.96)`, hover primer `#2563eb` ≠ `--accent #4361ee`, teks `#fca5a5`, `#93c5fd`, `#67e8f9`; font `'JetBrains Mono'` tanpa fallback token). Hasilnya dua "bahasa warna" bercampur.
2. **Header terlalu padat:** ±15 kontrol sejajar tanpa hierarki (tambah file, YouTube, GDrive, kunci, mulai acara, STOP, cek, layar penuh, agenda, data, salin, PDF, pintasan, hapus semua). Tombol destruktif 🗑️ berdampingan dengan utilitas. STOP memakai `style` inline.
3. **`90-overrides.css` menimpa file sebelumnya** (`:focus-visible` cyan vs aksen di base, `.btn-icon`, `.cue-title`, `.np-title`, `.workspace`) dan mematikan semua animasi lewat `prefers-reduced-motion` secara kasar (`* {animation:none}`).
4. **Gaya inline banyak di `index.html`** (ukuran tombol panel, daftar pintasan, grid modal, warna cyan Deck B) → sulit konsisten; sebagian bisa dipindah ke kelas.
5. **Ikon = emoji** (render beda tiap OS). Kelas `.ico` (SVG stroke) sudah ada tapi belum dipakai.
6. **Aksesibilitas:** modal belum `role="dialog" aria-modal="true" aria-labelledby`; tombol tutup `✕` tanpa `aria-label`; status deck tanpa `aria-live`.
7. **Target sentuh:** `.btn` ±34 px tinggi; transport & pad Deck B perlu ≥44 px di layar sentuh/tablet.
8. **Responsif:** satu breakpoint (1050 px, 700 px); header membungkus acak; belum ada penanganan tablet/landscape.
9. **State kosong/loading/error** belum seragam (daftar rundown kosong, GDrive scan, YouTube error).

## Rencana (satu file per langkah, urut)
| # | File | Isi pekerjaan |
|---|---|---|
| 1 | `HANDOFF-UIUX.md` | audit + rencana (ini) |
| 2 | `css/10-header.css` | header berbasis token; hierarki visual; grup tombol; STOP & destruktif jelas; responsif |
| 3 | `css/20-buttons.css` | satu skala tombol (sm/md/lg), varian primer/sekunder/ghost/bahaya, state hover/active/disabled/fokus, target sentuh |
| 4 | `css/30-layout.css` | grid workspace, panel, header panel, breakpoint desktop/tablet/mobile |
| 5 | `css/40-rundown.css` | kartu cue, filter pill, pencarian, state kosong, status aktif/berikutnya/selesai |
| 6 | `css/50-deck-a.css` | pemutar utama, readout waktu, scrubber, transport, volume |
| 7 | `css/60-deck-b.css` | pad pengiring, crossfade, footer |
| 8 | `css/70-toast.css` | toast (sukses/error/info) |
| 9 | `css/80-modals.css` | dialog, form, tab, info-box, fokus |
| 10 | `css/95-agenda.css` | rundown acara, statistik, log |
| 11 | `css/90-overrides.css` | lebur ke file asal, hapus duplikat (kandidat #3 di CATATAN) — **terakhir** |
| 12 | `index.html` | aria/role, rapikan inline-style → kelas, pastikan tidak ada ID berubah |
| 13 | build & uji | `tests/smoke.py`, `build.py`, commit `dist/`, cek visual 1440/1024/768/390 px |

## Progres
- [x] 1. HANDOFF-UIUX.md dibuat
- [ ] 2. css/10-header.css
- [ ] 3–13 belum

## Catatan untuk sesi berikutnya
- Belum ada pengujian visual; semua perubahan baru dibaca dari kode.
- Jangan sentuh JS pemutaran (Deck A/B, fade, titik berhenti) dalam redesign ini.
