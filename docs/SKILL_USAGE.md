# Pemakaian Skill

| Skill | Lokasi di sesi Claude | Fase | Yang diterapkan | Hasil |
|---|---|---|---|---|
| superpowers:using-superpowers | /mnt/skills/plugins/ | 0 | Cek skill sebelum bertindak | Pemilihan skill di bawah |
| superpowers:verification-before-completion | /mnt/skills/plugins/ | 0 | Klaim hanya dari bukti uji | Status "Teruji" dan "Dibaca" dipisah di audit |
| impeccable | /mnt/skills/plugins/ | 0 | Hanya SKILL.md dibaca; mode "Operate" untuk aplikasi operator | Launcher dan command audit belum dijalankan (belum ada perubahan UI) |

Perlu dipakai berikutnya: superpowers:systematic-debugging dan test-driven-development (perbaikan 3 bug), impeccable (Phase 1-2, jalankan launcher dulu).

Tidak ada skill yang diketahui tidak tersedia. Alat pengujian: Playwright Chromium.

## Sesi lanjut (10 Des 2026, Phase 2)
| Skill | Fase | Yang diterapkan | Hasil |
|---|---|---|---|
| anthropic-skills:handoff-proyek | 2 | Baca catatan dulu, satu langkah kecil, simpan hasil ke repo | HANDOFF diperbarui |
| superpowers:systematic-debugging | 2 | Ukur dulu (Playwright) sebelum mengubah CSS | Akar masalah: terlalu banyak kontrol di header + bar duplikat |
| superpowers:test-driven-development | 2 | Tes RED lebih dulu untuk YouTube dan tata letak, lalu GREEN | Semua tes baru gagal dulu, lalu lulus |
| impeccable (mode Operate) | 2 | Referensi layout/craft-floor/operate dibaca; verifikasi visual dua tema dan dua ukuran. Launcher `impeccable context` gagal (Permission denied), dilanjutkan dengan membaca konteks proyek langsung | Menu berlabel teks, tanpa dekorasi baru |
| superpowers:using-superpowers | 2 | Cek skill sebelum bertindak | - |
| superpowers:brainstorming | 2 | Diinvokasi; pengguna memilih "lanjut" tanpa tanya-jawab, jadi keputusan dicatat sebagai keputusan Claude | Mode Siapkan/Tampil versi ringkas |
