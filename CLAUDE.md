# CLAUDE.md — StageCue Pro (Operator Music)

Aplikasi operator musik panggung (dual-deck) untuk acara sekolah/madrasah. HTML + CSS + JS biasa, tanpa framework. Pengguna berbahasa Indonesia: balas dan tulis teks UI dalam Bahasa Indonesia. Dipakai LIVE di acara, jadi **kestabilan lebih penting daripada fitur baru**.

## Baca dulu
- `CATATAN.md`: peta fungsi per file, keputusan, daftar perbaikan. Baca ini, jangan membuka semua file `js/`.
- Ubah hanya file yang relevan dengan fitur; jangan menulis ulang seluruh file.

## Aturan yang tidak boleh dilanggar
1. **Urutan file `js/` = urutan muat** (nomor di nama file). Semua skrip klasik berbagi satu cakupan global. `let/const` yang dipakai saat muat harus sudah dideklarasikan di file bernomor lebih kecil (`$` di `03-utils.js`, state di `02-state.js`). Jangan ubah ke ES module (harus jalan dari `file://`).
2. File baru di `css/` atau `js/` harus didaftarkan di `index.html` dengan urutan sesuai nomor; `build.py` menolak jika tidak cocok.
3. **Jangan edit `dist/stagecue-pro.html` manual.** Ubah sumbernya lalu `python3 build.py`, dan commit `dist/` bersama perubahan.
4. Jangan menambah dependensi dari CDN: aplikasi harus jalan offline (pustaka pihak ketiga ditaruh di `vendor/`).
5. Jangan mengubah bentuk data yang disimpan (IndexedDB `StageCueProDB_v3`, kunci `localStorage` `stagecue_*`, format JSON pengaturan): data operator di perangkat bisa hilang. Jika harus, buat migrasi.
6. Perubahan yang menyentuh pemutaran (Deck A/B, fade, titik berhenti) harus diuji lewat tes di bawah, bukan hanya dibaca.

## Alur kerja
```
python3 tests/smoke.py     # wajib lulus sebelum commit (butuh: pip install playwright && playwright install chromium)
python3 build.py           # perbarui dist/
```
`tests/smoke.py` menguji `index.html` dan hasil build: muat tanpa error, impor rundown AI, impor audio nyata, putar, titik berhenti, persistensi setelah reload. Tambahkan pemeriksaan baru di sana saat menambah fitur.

## Publish (otomatis saat push ke `main`)
- `.github/workflows/pages.yml`: tes dulu, lalu GitHub Pages.
- `.github/workflows/apk.yml`: tes dulu, lalu APK debug (Capacitor) ke Release `apk-latest`.
- `.github/workflows/check.yml`: tes untuk pull request.

## Catatan teknis
- Fungsi bernama sama tidak boleh dideklarasikan dua kali (yang terakhir diam-diam menang). Itu sumber kode mati yang sudah dibersihkan sekali.
- `css/90-overrides.css` sudah dihapus (dilebur ke file asal). `css/95-agenda.css` dimuat terakhir dan menimpa gaya penanda detik/Deck A; cek di sana jika perubahan gaya tidak berefek.
- Hal yang belum bisa diuji otomatis: YouTube, Google Drive API, perilaku APK di perangkat. Beri tahu pengguna bila perubahan menyentuhnya.
