/* ===== 20-agenda-edit.js: Rundown Acara: edit/tambah segmen, catatan manual ===== */
let aeIdx = -1;
function openAgEdit(i) {
  aeIdx = i;
  const a = i >= 0 ? agenda[i] : { title: '', time: '', durationMin: 10, type: 'performance', performer: '', pic: '', musicNote: '', notes: '', needsMusic: true };
  $('agEditHead').textContent = i >= 0 ? '✏️ Edit Segmen' : '＋ Segmen Baru';
  $('aeTitle').value = a.title; $('aeTime').value = a.time || ''; $('aeDur').value = a.durationMin || ''; $('aeType').value = a.type || 'other';
  $('aePerf').value = a.performer || ''; $('aePic').value = a.pic || ''; $('aeMusic').value = a.musicNote || ''; $('aeNotes').value = a.notes || ''; $('aeNeedMusic').checked = !!a.needsMusic;
  $('agEditModal').classList.add('open');
}
$('btnAeSave').addEventListener('click', () => {
  const v = { title: $('aeTitle').value.trim(), time: $('aeTime').value.trim(), durationMin: +$('aeDur').value || 0, type: $('aeType').value, performer: $('aePerf').value.trim(), pic: $('aePic').value.trim(), musicNote: $('aeMusic').value.trim(), notes: $('aeNotes').value.trim(), needsMusic: $('aeNeedMusic').checked };
  if (!v.title) return showToast('Nama segmen wajib diisi.', 'warn');
  if (aeIdx < 0) { agenda.push({ id: 'ag' + Date.now(), no: agenda.length + 1, songHint: '', cueId: null, done: false, ...v }); logAg(`Segmen ditambah: "${v.title}"`); }
  else {
    const a = agenda[aeIdx], ch = [];
    if (a.time !== v.time) ch.push(`jam ${a.time || '-'} → ${v.time || '-'}`);
    if ((+a.durationMin || 0) !== v.durationMin) ch.push(`durasi ${a.durationMin || 0} → ${v.durationMin} mnt`);
    if (a.title !== v.title) ch.push(`nama "${a.title}" → "${v.title}"`);
    if ((a.performer || '') !== v.performer) ch.push(`penampil ${a.performer || '-'} → ${v.performer || '-'}`);
    Object.assign(a, v); if (ch.length) logAg(`Diubah "${v.title}": ${ch.join('; ')}`);
  }
  saveAgenda(); closeModal('agEditModal'); renderAgenda(); renderCueList();
});
$('btnAgAdd').addEventListener('click', () => openAgEdit(-1));
$('btnAgMusicAll').addEventListener('click', () => {
  let n = 0; agenda.forEach(a => { if (a.type === 'performance' && !a.needsMusic) { a.needsMusic = true; n++; } });
  saveAgenda(); renderAgenda(); showToast(`${n} penampilan ditandai pakai musik.`);
});
$('btnLogCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(agendaLog.map(l => `[${hmss(l.t)}] ${l.text}`).join('\n')); showToast('Catatan disalin.'); } catch (_) { showToast('Gagal menyalin.', 'error'); }
});
$('btnLogNote').addEventListener('click', () => { const t = prompt('Tulis catatan (mis. "Listrik padam 5 menit"):'); if (t && t.trim()) logAg('📝 ' + t.trim()); });
$('btnLogClear').addEventListener('click', () => { if (confirm('Hapus semua catatan perubahan?')) { agendaLog = []; saveAgenda(); renderAgLog(); } });
