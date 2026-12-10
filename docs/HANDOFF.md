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
- Phase 2-6: belum.

## Status GitHub
- Branch `main`, push lewat `put_file` (satu file per commit). Commit kode terakhir: c6be1f6.
- Status CI dan deploy: belum terverifikasi (batas API).

## Uji (clone bersih, c6be1f6)
- PASS: `tests/smoke.py` (sumber dan build), termasuk Spasi ditahan, Spasi saat modal, gagal simpan (disimulasikan dengan membatalkan transaksi).
- PASS: tema cerah dicek visual di 1440x900 dan 390x844.
- NOT TESTED: kuota penuh asli di perangkat, YouTube, Google Drive, ZIP, ekspor JSON, cetak PDF, APK.

## Batasan
- Jangan ubah bentuk data tersimpan tanpa migrasi; jangan ubah urutan `js/`; tanpa CDN; jangan edit `dist/` manual.
- `dist/` di repo masih lama (build di komputer lokal: `python3 build.py`). Pages dan APK membangun dari sumber.

## Known issues
- Deck B terpotong oleh bar kontrol cepat di 1440x900.
- Ponsel: header tergeser dan tulisan status On Air membungkus/terpotong.
- Tombol tambah YouTube: bila simpan gagal, tombol tetap nonaktif dan tanpa pesan (`js/09-youtube.js`).
- Tidak ada service worker (muat ulang tanpa internet belum terjamin).

## Next Actions
1. Cek tab Actions dan halaman produksi.
2. Phase 2: perbaiki dua masalah tata letak di atas, gabungkan dengan langkah 3-4 `HANDOFF-ALUR.md`.
3. Perbaiki simpan YouTube dan service worker.
