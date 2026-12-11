/* ===== 15-keyboard.js: Pintasan keyboard utama ===== */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const ae = document.activeElement, tag = ae.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && ae.type !== 'range')) return;
  if (tag === 'INPUT' && ae.type === 'range') ae.blur();
  // modal terbuka: pintasan diam agar lagu tidak berubah di balik dialog ('?' tetap bisa menutup bantuan)
  if (document.querySelector('.modal-backdrop.open') && e.key !== '?') return;
  // tombol ditahan: hanya geser waktu (panah) yang boleh berulang
  if (e.repeat && !['ArrowLeft', 'ArrowRight', 'KeyZ', 'KeyM'].includes(e.code)) { if (e.code === 'Space') e.preventDefault(); return; }
  if (tag === 'BUTTON' && (e.code === 'Space' || e.key === 'Enter')) ae.blur();

  if (e.code === 'Space') { e.preventDefault(); togglePlayPause(); }
  // Klaster baris bawah (satu tangan, di atas Spasi): Z mundur • X crossfade • C fade jeda/lanjut • V MC bicara • B fade pengiring • N berikutnya • M maju
  else if (e.code === 'KeyZ') { e.preventDefault(); seekRelative(-5); }
  else if (e.code === 'KeyM') { e.preventDefault(); seekRelative(5); }
  else if (e.key === 'c' || e.key === 'C') { e.preventDefault(); toggleFadePauseResume(); }
  else if (e.key === 'v' || e.key === 'V') { e.preventDefault(); toggleDuck(); }
  else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFadePauseResume(); }
  else if (e.key === 'd' || e.key === 'D') { e.preventDefault(); toggleDuck(); }
  else if (e.key === 'b' || e.key === 'B') { e.preventDefault(); fadeOutBacksound(); }
  else if (e.key === 'x' || e.key === 'X') { e.preventDefault(); crossfadeToMain(); }
  else if (e.key === 'l' || e.key === 'L') { if (currentCueId) { e.preventDefault(); document.getElementById('btnLoop').click(); } }
  else if (['1', '2', '3', '4'].includes(e.key)) {
    const idx = parseInt(e.key) - 1;
    if (bgOrder[idx]) { e.preventDefault(); toggleBacksoundPad(bgOrder[idx]); }
  }
  else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); document.getElementById('btnPlayNext').click(); }
  else if (e.key === '?') { document.getElementById('shortcutsModal').classList.toggle('open'); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); seekRelative(5); }
  else if (e.code === 'ArrowLeft') { e.preventDefault(); seekRelative(-5); }
});
