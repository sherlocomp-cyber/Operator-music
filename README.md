# StageCue Pro — Operator Music

Aplikasi operator musik panggung (dual-deck) untuk acara sekolah/madrasah. Murni HTML + CSS + JS, tanpa framework dan tanpa build wajib. Data lagu disimpan di browser (IndexedDB), jadi bisa dipakai offline.

## Cara pakai

| Tujuan | Cara |
|---|---|
| Dipakai saat acara (1 file, offline) | Buka `dist/stagecue-pro.html` |
| Mengembangkan / debug | Buka `index.html` langsung di browser (file CSS/JS dimuat terpisah) |
| Membuat ulang file tunggal | `python3 build.py` → `dist/stagecue-pro.html` |

Catatan: JSZip sudah tertanam (offline); hanya lagu YouTube yang butuh internet.

## Publish (otomatis lewat GitHub Actions)

| Hasil | Alamat | Workflow |
|---|---|---|
| Halaman web | `https://sherlocomp-cyber.github.io/Operator-music/` | `.github/workflows/pages.yml` |
| APK Android | [Release `apk-latest`](https://github.com/sherlocomp-cyber/Operator-music/releases/tag/apk-latest) → `StageCue-Pro.apk` | `.github/workflows/apk.yml` |

- **Aktifkan Pages sekali saja:** repo → Settings → Pages → Source: **GitHub Actions**, lalu jalankan ulang workflow "Publish Page" (Actions → Run workflow).
- Setiap push ke `main` membangun ulang keduanya. APK dibuat dengan Capacitor (`android-app/`), berupa APK *debug*: install langsung di Android dengan mengizinkan "sumber tidak dikenal".
- Di APK, layar dijaga tetap menyala dan audio boleh diputar tanpa gesture ulang (`android-app/patch-android.py`).
- Link YouTube di APK belum diuji; YouTube kadang menolak diputar dari aplikasi pembungkus. Lagu lokal/ZIP tidak terpengaruh.

## Struktur

```
index.html          kerangka HTML (markup + daftar <link>/<script>)
css/                gaya, satu file per area layar (urutan nomor = urutan cascade)
js/                 logika, satu file per fitur (urutan nomor = urutan muat, JANGAN diacak)
build.py            gabung semuanya jadi satu HTML (JSZip dari vendor/ ikut tertanam, ZIP bisa offline)
vendor/             pustaka pihak ketiga (JSZip)
android-app/        pembungkus Android (Capacitor), dibangun oleh workflow apk.yml
.github/workflows/  publish Pages + build APK
dist/               hasil build (dipakai operator)
CATATAN.md          peta kode, keputusan, dan daftar perbaikan berikutnya
```

Semua file `js/` adalah skrip klasik (bukan ES module) yang berbagi satu cakupan global, sama seperti aslinya yang satu file. Itu disengaja supaya tetap jalan dari `file://` tanpa server. Karena itu **urutan file penting**: file bernomor lebih kecil harus sudah memuat `let/const` yang dipakai kode di file berikutnya saat dimuat (mis. `$` ada di `03-utils.js`, state di `02-state.js`).

## Debug cepat

- Error di Console menyebut nama file dan baris, mis. `19-agenda-view.js:42`. Di versi `dist/` semua JS satu blok, jadi pakai `index.html` saat debug.
- Cari fitur lewat nama file di `js/` (peta lengkap ada di `CATATAN.md`).
- Setelah mengubah `css/` atau `js/`, jalankan `python3 build.py` sebelum acara agar `dist/` ikut terbarui.
