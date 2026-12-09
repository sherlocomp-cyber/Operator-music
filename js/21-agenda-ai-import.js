/* ===== 21-agenda-ai-import.js: Rundown Acara: impor rundown dari AI (prompt + JSON) ===== */
const AI_PROMPT = `Kamu adalah asisten perapih rundown acara sekolah/madrasah. Saya akan memberikan rundown mentah (teks/tabel/foto). Rapikan menjadi SATU blok JSON valid (tanpa penjelasan, tanpa markdown) dengan format persis ini:
{
  "event": {"title": "Nama acara", "date": "YYYY-MM-DD", "venue": "Lokasi", "start_time": "HH:MM"},
  "warnings": ["hal yang tidak jelas atau asumsi yang kamu buat"],
  "items": [
    {"no": 1, "time": "08:00", "duration_min": 10, "type": "mc | performance | ceremony | break | other",
     "title": "Nama segmen", "performer": "Kelas/grup/pengisi", "pic": "Guru penanggung jawab",
     "needs_music": true, "needs_backsound": false,
     "song_hint": "judul lagu atau nama file yang diharapkan, mis. 04 Tari Kreasi 4B",
     "music_note": "kapan musik masuk dan berhenti",
     "notes": "catatan lain untuk operator"}
  ]
}
Aturan:
1. Urutkan sesuai urutan acara; "no" berurutan mulai 1.
2. Jam hanyalah PERKIRAAN karena bisa berubah. Isi time sesuai rundown; jika hanya ada durasi, hitung berurutan dari start_time; jika tidak ada keduanya isi "" (jangan mengarang).
3. duration_min berupa angka menit (0 jika tidak diketahui).
4. type: mc = pembawa acara, performance = penampilan siswa/kelas, ceremony = sambutan/doa/pengumuman/penyerahan hadiah, break = istirahat, other = lainnya.
5. needs_music = true untuk SEMUA type performance kecuali tertulis tanpa musik; true juga bila ada lagu pembuka/penutup/ilustrasi; selain itu false.
6. needs_backsound = true jika ada musik pengiring saat peserta naik/turun panggung atau siap-siap.
7. song_hint: judul lagu/nama file yang disebut di rundown; jika tidak ada, tulis "jenis penampilan + nama kelas" (mis. "Tari Kreasi Kelas 4B").
8. music_note: instruksi operator singkat (mis. "Masuk saat siswa siap, berhenti saat MC maju"); "" jika tidak ada.
9. Jika satu segmen memakai beberapa lagu, pecah menjadi beberapa item berurutan.
10. Jangan menambah/menghapus segmen. Teks Bahasa Indonesia, singkat.
11. Tulis semua ketidakjelasan dan asumsi di "warnings" (array kosong jika tidak ada).
12. Keluarkan JSON saja.`;
$('agPrompt').value = AI_PROMPT;


$('btnAgCopyPrompt').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(AI_PROMPT); showToast('Prompt disalin. Tempel ke AI bersama rundown Anda.'); }
  catch (_) { $('agPrompt').select(); showToast('Salin manual dari kotak prompt.', 'warn'); }
});
$('btnAgApply').addEventListener('click', () => {
  try {
    let t = $('agInput').value.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim(), o;
    try { o = JSON.parse(t); } catch (_) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); o = JSON.parse(t.slice(a, b + 1)); }
    const raw = Array.isArray(o) ? o : o.items;
    if (!Array.isArray(raw) || !raw.length) throw new Error('daftar "items" kosong');
    if (agenda.length && !confirm('Ganti rundown acara yang ada?')) return;
    agenda = raw.map((x, i) => ({ id: 'ag' + i + Math.random().toString(36).slice(2, 6), no: x.no ?? i + 1, time: String(x.time || ''), durationMin: +x.duration_min || 0, type: x.type || 'other', title: x.title || '(tanpa judul)', performer: x.performer || '', pic: x.pic || '', needsMusic: x.needs_music != null ? !!x.needs_music : x.type === 'performance', needsBacksound: !!x.needs_backsound, songHint: x.song_hint || '', musicNote: x.music_note || '', notes: x.notes || '', cueId: null, done: false }));
    agendaMeta = Object.assign({}, (!Array.isArray(o) && o.event) || {}, { warnings: (!Array.isArray(o) && o.warnings) || [] }); logAg('Rundown acara diimpor (' + agenda.length + ' segmen)');
    if (agendaMeta.title) { $('eventTitleInput').value = agendaMeta.title; localStorage.setItem('stagecue_event_title', agendaMeta.title); }
    $('agInput').value = '';
    autoMatch(true); document.querySelector('.agtab[data-pane="agView"]').click();
    showToast(`${agenda.length} segmen rundown diterapkan.`);
  } catch (err) { showToast('JSON tidak valid: ' + err.message, 'error'); }
});
$('btnAgClear').addEventListener('click', () => { if (!confirm('Hapus rundown acara? (lagu tidak ikut terhapus)')) return; agenda = []; agendaMeta = {}; saveAgenda(); renderAgenda(); renderCueList(); });
