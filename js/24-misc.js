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

// bar kontrol cepat (ponsel, tablet, layar pendek): tombol penting & pengiring selalu terlihat
const liveBar = document.createElement('nav');
liveBar.className = 'live-bar';
liveBar.setAttribute('aria-label', 'Kontrol cepat');
liveBar.innerHTML = `
  <div class="lb-now"><span id="lbTitle"></span><span id="lbNext" style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--amber-text)"></span><span id="lbTime"></span></div>
  <div class="lb-row">
    <button class="btn btn-primary lb-play" id="lbPlay">▶ Putar</button>
    <button class="btn" id="lbSkip">⏭ Berikut</button>
    <button class="btn" id="lbFade">🔉 Fade</button>
    <button class="btn lb-stop" id="lbStop">🛑 STOP</button>
    <button class="btn" id="lbDuck">🎤 MC</button>
  </div>
  <div class="lb-row lb-pads" id="lbPads"></div>`;
document.querySelector('main.workspace').after(liveBar);
$('lbPlay').addEventListener('click', () => togglePlayPause());
$('lbSkip').addEventListener('click', () => {
  const live = isCurrentYouTube() ? ytState === 1 : !media.paused;
  if (live && !confirm('Lagu utama sedang berputar. Ganti ke lagu berikutnya sekarang?')) return;
  $('btnPlayNext').click();
});
$('lbFade').addEventListener('click', () => toggleFadePauseResume());
$('lbStop').addEventListener('click', () => panicStop());
$('lbDuck').addEventListener('click', () => toggleDuck());

function updLiveBar() {
  $('lbTitle').textContent = $('npTitle').textContent;
  $('lbTime').textContent = $('timeRemaining').textContent;
  $('lbPlay').textContent = $('btnPlayPause').classList.contains('is-playing') ? '❚❚ Jeda' : '▶ Putar';
  $('lbPlay').disabled = !mainOrder.length;
  const hasNext = $('upNextCard').style.display !== 'none';
  $('lbSkip').disabled = !hasNext;
  $('lbNext').textContent = hasNext ? 'Berikutnya: ' + $('upNextTitle').textContent : '';
  $('lbFade').disabled = $('btnFadePause').disabled;
  $('lbDuck').classList.toggle('ducked', $('btnDuck').classList.contains('ducked'));
}
function updLivePads() {
  $('lbPads').replaceChildren(...bgOrder.filter(id => cuesMap.has(id)).map((id, i) => {
    const b = document.createElement('button');
    b.className = 'btn' + (activeBgId === id && !bgMedia.paused ? ' lb-on' : '');
    b.textContent = `🎹 ${i + 1} · ${cuesMap.get(id).title}`;
    b.addEventListener('click', () => toggleBacksoundPad(id));
    return b;
  }));
}
const lbWatch = new MutationObserver(updLiveBar);
['btnPlayPause', 'btnFadePause', 'btnDuck', 'npTitle', 'timeRemaining', 'cueList', 'upNextCard', 'upNextTitle'].forEach(id =>
  lbWatch.observe($(id), { attributes: true, childList: true }));
new MutationObserver(updLivePads).observe($('bgPadsGrid'), { childList: true });
updLiveBar();

// layar lebar: bar kontrol cepat muncul hanya bila konsol (Deck A + B) tidak muat tanpa menggulung
(function autoLiveBar() {
  const cb = document.querySelector('.console-body');
  const sync = () => {
    const on = document.body.classList.contains('live-bar-on');
    const barH = on ? liveBar.offsetHeight : 0; // tinggi total (konsol + bar) konstan -> tidak berkedip
    const need = cb.scrollHeight > cb.clientHeight + barH + 1;
    if (need !== on) document.body.classList.toggle('live-bar-on', need);
  };
  const later = () => requestAnimationFrame(sync);
  const ro = new ResizeObserver(later);
  ro.observe(cb); [...cb.children].forEach(c => ro.observe(c));
  window.addEventListener('resize', later);
  sync();
})();
