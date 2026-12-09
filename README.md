# StageCue Pro — Operator Music

Aplikasi operator musik panggung (dual-deck) untuk acara sekolah/madrasah. Murni HTML + CSS + JS, tanpa framework dan tanpa build wajib. Data lagu disimpan di browser (IndexedDB), jadi bisa dipakai offline.

## Cara pakai

| Tujuan | Cara |
|---|---|
| Dipakai saat acara (1 file, offline) | Buka `dist/stagecue-pro.html` |
| Mengembangkan / debug | Buka `index.html` langsung di browser (file CSS/JS dimuat terpisah) |
| Membuat ulang file tunggal | `python3 build.py` → `dist/stagecue-pro.html` |

Catatan: pustaka JSZip dimuat dari CDN (dibutuhkan hanya untuk membuka `.zip`); lagu YouTube butuh internet.

## Struktur

```
index.html          kerangka HTML (markup + daftar <link>/<script>)
css/                gaya, satu file per area layar (urutan nomor = urutan cascade)
js/                 logika, satu file per fitur (urutan nomor = urutan muat, JANGAN diacak)
build.py            gabung semuanya jadi satu HTML
dist/               hasil build (dipakai operator)
CATATAN.md          peta kode, keputusan, dan daftar perbaikan berikutnya
```

Semua file `js/` adalah skrip klasik (bukan ES module) yang berbagi satu cakupan global, sama seperti aslinya yang satu file. Itu disengaja supaya tetap jalan dari `file://` tanpa server. Karena itu **urutan file penting**: file bernomor lebih kecil harus sudah memuat `let/const` yang dipakai kode di file berikutnya saat dimuat (mis. `$` ada di `03-utils.js`, state di `02-state.js`).

## Debug cepat

- Error di Console menyebut nama file dan baris, mis. `19-agenda-view.js:42`. Di versi `dist/` semua JS satu blok, jadi pakai `index.html` saat debug.
- Cari fitur lewat nama file di `js/` (peta lengkap ada di `CATATAN.md`).
- Setelah mengubah `css/` atau `js/`, jalankan `python3 build.py` sebelum acara agar `dist/` ikut terbarui.
