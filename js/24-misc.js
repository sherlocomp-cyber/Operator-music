/* ===== 24-misc.js: Pengaman & kenyamanan (v3.1): beforeunload, drop file, error media, salin rundown ===== */
// --- v3.1 additions ---
navigator.storage?.persist?.();
window.addEventListener('beforeunload', (e) => {
  if (currentCueId && (isCurrentYouTube() ? ytState === 1 : !media.paused)) { e.preventDefault(); e.returnValue = ''; }
});
// klik tombol tidak menahan fokus (Spasi tidak lagi menekan tombol dua kali)
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) b.blur(); });
// file yang terlepas di luar area drop tidak lagi membuka/menutup aplikasi
['dragover', 'drop'].forEach(ev => window.addEventListener(ev, (e) => {
  if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) e.preventDefault();
}));
document.querySelector('.deck-b-card').addEventListener('drop', (e) => {
  if (e.dataTransfer?.files?.length) processImportedFiles(e.dataTransfer.files, 'backsound');
});
media.addEventListener('error', () => showToast('File utama gagal diputar (format/rusak).', 'error'));
bgMedia.addEventListener('error', () => showToast('File pengiring gagal diputar.', 'error'));
document.getElementById('ytUrlInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('btnSaveYT').click(); });
document.getElementById('btnCopyRundown').addEventListener('click', async () => {
  if (!mainOrder.length) return showToast('Rundown masih kosong.', 'warn');
  const txt = document.getElementById('eventTitleInput').value + '\n' + mainOrder.map((id, i) => {
    const c = cuesMap.get(id);
    return `${String(i + 1).padStart(2, '0')}. ${c.title}${c.duration ? ' [' + formatTime(c.duration) + ']' : ''}${c.teacherNote ? ' — ' + c.teacherNote : ''}`;
  }).join('\n');
  try { await navigator.clipboard.writeText(txt); showToast('Rundown disalin ke clipboard.'); }
  catch (_) { showToast('Gagal menyalin rundown.', 'error'); }
});

// peringatan menetap di Deck A selama Loop atau MC Bicara aktif
const liveWarn = document.createElement('div');
liveWarn.className = 'live-warn'; liveWarn.hidden = true;
liveWarn.setAttribute('role', 'status');
document.querySelector('.transport-grid').before(liveWarn);
function updLiveWarn() {
  const msg = [];
  if ($('btnDuck').classList.contains('ducked')) msg.push('🎤 Volume masih dikecilkan untuk MC (D untuk kembali)');
  if ($('btnLoop').classList.contains('loop-active')) msg.push('🔁 Loop aktif: titik jeda & berhenti tidak berjalan');
  liveWarn.textContent = msg.join('\n');
  liveWarn.hidden = !msg.length;
}
['btnDuck', 'btnLoop'].forEach(id => new MutationObserver(updLiveWarn).observe($(id), { attributes: true, attributeFilter: ['class'] }));
