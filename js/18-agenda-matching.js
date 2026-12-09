/* ===== 18-agenda-matching.js: Rundown Acara: cocokkan lagu ke segmen, urutkan Rundown Utama ===== */
// --- rundown acara ---
const tok = (s) => String(s || '').toLowerCase().match(/[a-z0-9]{2,}/g) || [];
function matchScore(it, c) {
  const hay = new Set(tok(c.title + ' ' + c.originalName)), q = tok(it.songHint || (it.title + ' ' + it.performer));
  if (!q.length) return 0;
  let s = q.filter(w => hay.has(w)).length / q.length;
  const n = (c.originalName || '').match(/^\s*0*(\d+)/);
  if (n && +n[1] === +it.no) s += 0.4;
  return s;
}
function linkCue(it, cueId, doSave = true) {
  it.cueId = cueId || null;
  if (cueId) it.needsMusic = true;
  const c = cueId && cuesMap.get(cueId);
  if (c && !c.teacherNote) { c.teacherNote = [it.performer, it.pic, it.musicNote].filter(Boolean).join(' • '); saveCueMetadata(c); }
  if (doSave) { logAg(c ? `Lagu "${c.title}" dihubungkan ke segmen "${it.title}"` : `Lagu dilepas dari segmen "${it.title}"`); syncOrderFromAgenda(); renderAgenda(); renderCueList(); }
}
function autoMatch(silent) {
  const used = new Set(agenda.map(a => a.cueId).filter(Boolean)); let n = 0;
  agenda.forEach(it => {
    if (it.cueId || !it.needsMusic) return;
    let best = null, bs = 0.45;
    mainOrder.concat(bgOrder).forEach(id => { const c = cuesMap.get(id); if (!c || used.has(id)) return; const s = matchScore(it, c); if (s > bs) { bs = s; best = id; } });
    if (best) { linkCue(it, best, false); used.add(best); n++; }
  });
  syncOrderFromAgenda(true);
  saveAgenda(); renderAgenda(); renderCueList();
  if (!silent) showToast(n ? `${n} lagu berhasil dicocokkan.` : 'Tidak ada lagu yang cocok otomatis. Pilih manual lewat menu.', n ? 'success' : 'warn');
}

$('btnAgMatch').addEventListener('click', () => autoMatch(false));
// Urutan lagu di Rundown Utama otomatis mengikuti urutan segmen Rundown Acara (untuk lagu yang sudah terhubung).
// Dipanggil saat: lagu dihubungkan/dilepas, cocok otomatis, impor rundown, segmen dinaik/turunkan atau dihapus.
function syncOrderFromAgenda(quiet) {
  const ord = [...new Set(agenda.map(a => a.cueId).filter(id => id && mainOrder.includes(id)))];
  if (!ord.length) return false;
  const next = ord.concat(mainOrder.filter(id => !ord.includes(id)));
  if (next.length === mainOrder.length && next.every((id, i) => id === mainOrder[i])) return false;
  mainOrder = next;
  saveOrders(); renderCueList();
  if (!quiet) showToast('Urutan lagu mengikuti rundown acara.');
  return true;
}
$('btnAgSort').addEventListener('click', () => {
  if (!agenda.some(a => a.cueId && mainOrder.includes(a.cueId))) return showToast('Belum ada lagu yang terhubung ke rundown acara.', 'warn');
  if (!syncOrderFromAgenda(true)) return showToast('Urutan sudah sesuai rundown acara.');
  showToast('Rundown utama diurutkan sesuai rundown acara.');
});
