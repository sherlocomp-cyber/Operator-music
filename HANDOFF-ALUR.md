# HANDOFF — Alur baru StageCue Pro

Cara lanjut: katakan "lanjut dari HANDOFF-ALUR.md". Baca juga CLAUDE.md. Satu langkah per giliran, lulus `python3 tests/smoke.py`.

## Progres
- [x] 1. Pencegahan salah tekan: Urungkan (keluarkan pengiring, reset status putar), peringatan Loop & MC Bicara.
- [x] 2. Bar kontrol cepat (Putar, Fade, STOP, MC, pengiring) di ponsel, tablet, dan layar pendek. Kode: akhir `js/24-misc.js` dan `css/30-layout.css`.
- [x] 3. Perjelas label (Bahasa Indonesia) dan kelompokkan tombol header ke menu "Lainnya" (js/26-header-menu.js, 10 Des 2026).
- [x] 4. (versi ringkas, keputusan Claude 10 Des 2026: sakelar tampilan, bukan dua layar terpisah; default Siapkan)  Pisahkan layar "Siapkan" dan "Tampil".

Catatan: `dist/` belum dibangun ulang (Pages & APK membangun sendiri dari sumber).
