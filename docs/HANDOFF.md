# HANDOFF — StageCue Pro

Perintah lanjut: **"Lanjut dari HANDOFF.md"**. Jika dokumen berbeda dengan kode, kode yang benar.

## Identitas
- Repo: https://github.com/sherlocomp-cyber/Operator-music
- Produksi: https://sherlocomp-cyber.github.io/Operator-music/
- Tujuan: operator musik/media acara sekolah. HTML/CSS/JS tanpa framework, APK Capacitor.

## Baca berurutan
1. `CLAUDE.md` (aturan wajib), `CATATAN.md` (arsitektur dan peta file)
2. `docs/INITIAL_AUDIT.md`, `docs/DEVELOPMENT_LOG.md`, `docs/DESIGN_REFERENCE.md`, `docs/SKILL_USAGE.md`
3. Riwayat lama: `HANDOFF-UIUX.md`, `HANDOFF-TEMA-CERAH.md`, `HANDOFF-ALUR.md`

`ARCHITECTURE.md`, `TESTING_GUIDE.md`, `FEATURE_STATUS.md`, `CHANGELOG.md` belum dibuat.

## Progres
- Phase 0 (audit): selesai.
- Phase 1 (design system): sebagian. Token warna tema cerah selesai; tipografi, komponen, spacing, dan tema gelap bergaya hangat belum diubah.
- Perbaikan bug audit 1-3: selesai.
- Phase 2 (tata letak): sebagian. Selesai: Deck B tidak terpotong di 1440x900, header ponsel satu baris, pil On Air satu baris, menu "Lainnya" (langkah 3 `HANDOFF-ALUR.md`), simpan YouTube gagal. Mode Siapkan/Tampil (`js/27-mode-show.js`, keputusan Claude tanpa wawancara: sakelar tampilan di atas kunci edit yang ada, bukan dua layar terpisah). Belum: layar Tampil khusus yang lebih ringkas/besar bila operator menginginkannya.
- Fitur permintaan pengguna (10 Des 2026): satu segmen/kelas bisa punya dua lagu (`cueId2`). Lagu 2 dipilih di modal Rundown Acara; memutar salah satu lagu memulai segmen; urutan Rundown Utama menaruh lagu 1 lalu 2 berdampingan; laporan PDF dan ekspor/impor JSON ikut. Belum: impor AI belum mengisi lagu ke-2 otomatis; modal Edit segmen tidak punya kolom lagu; maksimal 2 lagu.
- Phase 3-6: belum.

## Status GitHub
- Branch `main`; `git push origin main` berfungsi (sesi 10 Des 2026, tanpa `put_file`).
- Commit kode terakhir: lihat `git log` (fix YouTube, lalu feat menu Lainnya + tata letak). `dist/` dibangun ulang bersama kode.
- Sebelum sesi ini: Actions hijau (2a3b5b9). Commit feat pertama GAGAL di CI (tes tata letak bergantung font runner); diperbaiki di commit "fix: tata letak tahan font lebar". Hasil: Pages dan APK SUKSES di 342d7bc (diverifikasi lewat `gh run list`). Halaman produksi belum dibuka (diblokir proxy).
- Halaman produksi tidak bisa dibuka dari sandbox (proxy memblokir github.io); verifikasi lewat Actions atau browser sendiri.

## Uji
- PASS: `python3 tests/smoke.py` (sumber dan build; tes tata letak memaku font Liberation = metrik Arial, plus uji tekanan DejaVu yang terlebar; ukuran bergantung font, jangan hapus pemakuan): alur inti, pintasan, gagal simpan (impor dan YouTube), tata letak 1440x900 / 1440x700 / 390x844 dengan 0 dan 4 pengiring, menu Lainnya (buka, Esc + fokus, klik luar, pilih aksi, relokasi ponsel <-> desktop, tidak tertutup bar bawah).
- PASS (visual): desktop dan ponsel, tema gelap dan cerah, menu terbuka.
- PASS (tambahan): service worker lewat server HTTP lokal: aktif, terbuka offline, versi baru terambil saat online.
- NOT TESTED: kuota penuh asli di perangkat, YouTube sungguhan, Google Drive, ZIP, ekspor JSON, cetak PDF, APK di perangkat, Safari/iOS, layar 1366x768 secara visual (hanya dihitung lewat tes 1440x700).

## Batasan
- Jangan ubah bentuk data tersimpan tanpa migrasi; jangan ubah urutan `js/`; tanpa CDN; jangan edit `dist/` manual (jalankan `python3 build.py`).
- Tombol header dipindah antara `.top-actions` dan `#moreExtra` oleh `js/26-header-menu.js`; jangan menyalin/menggandakan elemen (ID harus unik).

## Known issues
- PWA: `manifest.webmanifest` + `icons/` (ikon dari logo SC; diterbitkan oleh `pages.yml`). Opsi "Pasang aplikasi / Tambahkan ke layar utama" belum diuji di perangkat. Manifest hanya efektif di Pages (http/https), bukan `file://`/APK.
- Offline: `sw.js` (network-first, cadangan cache) hanya aktif di http/https (Pages), tidak di `file://`/APK. Hanya `index.html` yang di-cache; tombol YouTube/GDrive tetap butuh internet. Belum diuji di perangkat sungguhan/Safari.
- Pintasan global (`js/15-keyboard.js`) melepas fokus tombol saat Enter/Spasi sehingga tombol lain di header tak bisa diaktifkan dengan Enter dari keyboard (menu Lainnya sudah menanganinya sendiri).
- Tata letak bergantung font: runner CI tanpa Inter/Segoe jatuh ke DejaVu (lebar). Header kini satu baris-status (info terakhir terpotong, jadwal didahulukan). Jangan andalkan ukuran piksel dari sandbox tanpa memaku font.
- Mode Tampil di ponsel: sakelar ada di menu Lainnya. Kunci rundown sebelum Tampil tidak diingat setelah reload (kunci memang tidak disimpan).
- Dengan 4 pengiring di 1440x900, konsol tetap menggulung; bar kontrol cepat otomatis muncul membawa pad pengiring.
- Label kecil "Fade Pengiring & Putar Utama (X)" membungkus dua baris di Deck B.
- API key Google Drive disimpan polos di localStorage; `renderCueList()` render penuh tiap perubahan status (lihat INITIAL_AUDIT).

## Next Actions
1. Cek tab Actions untuk commit terbaru (Pages + APK) dan buka halaman produksi.
2. Minta masukan operator tentang mode Tampil (apa lagi yang perlu disembunyikan/diperbesar); uji di perangkat sungguhan.
3. Phase 1 lanjutan: tipografi, komponen, dan tema gelap Warm Minimalist.
4. Rapikan pintasan keyboard Enter/Spasi pada tombol; Phase 1 lanjutan (tipografi, komponen, tema gelap).
