# HANDOFF — StageCue Pro

Perintah lanjut: **"Lanjut dari HANDOFF.md"**. Jika dokumen berbeda dengan kode, kode yang benar.

## Identitas
- Repo: https://github.com/sherlocomp-cyber/Operator-music
- Produksi: https://sherlocomp-cyber.github.io/Operator-music/
- Tujuan: operator musik/media acara sekolah. HTML/CSS/JS tanpa framework, APK Capacitor.

## Baca berurutan
1. `CLAUDE.md` (aturan wajib), `CATATAN.md` (arsitektur dan peta file)
2. `docs/INITIAL_AUDIT.md` (fitur, status, temuan), `docs/DEVELOPMENT_LOG.md`, `docs/SKILL_USAGE.md`
3. Riwayat lama: `HANDOFF-UIUX.md`, `HANDOFF-TEMA-CERAH.md`, `HANDOFF-ALUR.md`

`ARCHITECTURE.md`, `TESTING_GUIDE.md`, `FEATURE_STATUS.md`, `CHANGELOG.md` belum dibuat; sementara gunakan CATATAN.md, CLAUDE.md, dan INITIAL_AUDIT.md.

## Progres
- Phase 0 (audit): selesai.
- Phase 1-6: belum dimulai. Perkiraan progres terhadap master prompt: sekitar 10% (fitur existing sudah banyak).

## Status GitHub
- Branch: `main`. Kode aplikasi terakhir: c26d031. Commit Phase 0: commit `docs:` setelahnya.
- Push lewat `put_file` langsung ke `main` (tanpa branch). Setiap push ke `main` memicu publish Pages; `apk.yml` hanya untuk perubahan kode.
- Status CI untuk commit Phase 0: belum diperiksa.

## Uji
- PASS: smoke test, sintaks JS, build, overflow 1440/390 px, muat JSON berisi skrip, crossfade lalu STOP.
- FAIL: Spasi ditahan; Spasi saat modal terbuka; impor saat penyimpanan penuh.
- NOT TESTED: YouTube, Google Drive, ZIP, ekspor JSON, hasil cetak PDF, suara fade/crossfade, APK.
- BLOCKED: status GitHub Actions (batas API).

## Keputusan dan batasan
- Jangan ubah bentuk data IndexedDB/localStorage/JSON tanpa migrasi.
- Jangan ubah urutan file `js/`, jangan jadikan ES module, tanpa dependensi CDN.
- Jangan edit `dist/` manual.

## Next Actions
1. Putuskan cara kirim kode: langsung ke `main` atau berkas/patch untuk di-push pemilik ke branch kerja (`put_file` tidak bisa membuat branch).
2. Perbaiki 3 bug di INITIAL_AUDIT, tambahkan tes di `tests/smoke.py`.
3. Phase 1: token Warm Minimalist di `css/00-base.css`, tema gelap tetap ada.
4. Phase 2: gabungkan dengan langkah 3-4 `HANDOFF-ALUR.md`.
