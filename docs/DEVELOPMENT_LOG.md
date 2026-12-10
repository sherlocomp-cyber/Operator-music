# Development Log

## 2026-12-10 — Phase 0: audit repository
- Basis: branch `main`, commit c26d031, working tree bersih.
- `python3 tests/smoke.py`: SEMUA LULUS (index.html dan hasil build).
- `node --check js/*.js`: lulus.
- `python3 build.py`: berhasil, tetapi hasilnya berbeda dari `dist/` di repo.
- Uji tambahan di Chromium: 3 bug direproduksi (lihat `INITIAL_AUDIT.md`).
- Halaman produksi dapat dibuka (v3.6). Status run GitHub Actions tidak terbaca (batas API tanpa login).
- Perubahan: hanya dokumentasi di `docs/`. Kode aplikasi tidak diubah.
- Cara push: `put_file` (satu file per commit, langsung ke `main`); `git push` tidak tersedia karena tanpa kredensial.
