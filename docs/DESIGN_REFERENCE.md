# Referensi Desain: Warm Minimalist (clay & paper)

Gambar asli dikirim pemilik lewat chat dan tidak disimpan di repo. Isinya: langit krem bertekstur kertas, matahari bulat terracotta, bukit arang berlapis, pohon dan burung siluet, satu pohon jingga, bayangan lembut. Banyak ruang kosong.

Warna sampel dari gambar: langit #E9DABB, matahari #D8783E, bukit #444547, daun jingga #98502E, pasir #DDC9A9.

## Terjemahan ke antarmuka
Warna dan kedalaman saja; jangan salin ilustrasi ke layar operator.

## Koreksi kontras terhadap palet master prompt
- Teks sekunder #777166 di #F3E8D0 = 3.98 (kurang dari 4.5). Pakai #5F5A50 (5.63).
- Putih di #C96B36 = 3.72. Isi tombol pakai #AE5428 (5.12).
- Teks di atas amber harus gelap (#292A2D).
- Terracotta berdekatan dengan merah: STOP harus merah solid.

## Status
Prototipe tema cerah diuji lokal (smoke test lulus, 1440x900 dan 390x844). Belum di-push ke kode aplikasi.
Perubahan: token blok `:root[data-theme="light"]` di `css/00-base.css` (ditambah `--on-solid: #FFFFFF`), plus aturan di akhir `css/95-agenda.css`:

```css
:root[data-theme="light"] :is(.btn-play-row, .btn-giant-play) { color: #fff; }
:root[data-theme="light"] :is(.active-cue .btn-play-row, .btn-giant-play.is-playing) { color: #292A2D; }
:root[data-theme="light"] :is(#btnPanic, .live-bar .lb-stop) { background: var(--red-solid); border-color: var(--red-solid); color: #fff; }
```

Nilai token: bg-app #F3E8D0, panel/card #FFF9ED, border #DFD2BC, text #292A2D, text-secondary #414246, text-muted #5F5A50, accent #AE5428, accent-hover #92441F, green #557B5B, amber #C18A3D, red #B94C42, red-solid #A63F36.
