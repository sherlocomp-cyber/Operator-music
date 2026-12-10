/* ===== 27-mode-show.js: sakelar Mode Siapkan / Tampil =====
   Tampil = rundown terkunci (memakai isLocked yang sudah ada) + kontrol persiapan disembunyikan (css/96-mode-show.css).
   Hanya tampilan: data tersimpan tidak berubah. Pilihan mode diingat di localStorage "stagecue_mode". */
(function initModeShow() {
  const KEY = 'stagecue_mode';
  const btn = $('btnMode'), lockBtn = $('btnToggleLock');
  let lockBefore = false;

  const apply = (show, silent) => {
    if (document.body.classList.contains('mode-show') === show) return;
    document.body.classList.toggle('mode-show', show);
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    btn.textContent = show ? '🛠 Mode Siapkan' : '🎬 Mode Tampil';
    if (show) { lockBefore = isLocked; isLocked = true; } else { isLocked = lockBefore; }
    lockBtn.classList.toggle('btn-lock-active', isLocked);
    lockBtn.textContent = isLocked ? '🔒 Terkunci' : '🔓 Edit';
    renderCueList();
    try { localStorage.setItem(KEY, show ? 'show' : 'prep'); } catch (e) { /* mode tetap berlaku di sesi ini */ }
    if (!silent) showToast(show ? 'Mode Tampil: kontrol persiapan disembunyikan, rundown terkunci.' : 'Mode Siapkan: semua kontrol tersedia.', show ? 'warn' : 'success');
  };

  btn.addEventListener('click', () => apply(!document.body.classList.contains('mode-show')));
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* abaikan */ }
  if (saved === 'show') apply(true, true);
})();
