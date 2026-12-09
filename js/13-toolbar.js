/* ===== 13-toolbar.js: Toolbar: kunci edit, filter, cari, reset status, hapus semua, pintasan, GDrive ===== */
document.getElementById('btnToggleLock').addEventListener('click', () => {
  isLocked = !isLocked;
  const btn = document.getElementById('btnToggleLock');
  btn.classList.toggle('btn-lock-active', isLocked);
  btn.textContent = isLocked ? '🔒 Terkunci' : '🔓 Edit';
  renderCueList();
  showToast(isLocked ? 'Mode Kunci Acara AKTIF' : 'Mode Edit dibuka', isLocked ? 'warn' : 'success');
});

document.querySelectorAll('.filter-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    filterMode = pill.dataset.filter;
    renderCueList();
  });
});

document.getElementById('btnResetPlayed').addEventListener('click', async () => {
  const played = mainOrder.map(id => cuesMap.get(id)).filter(c => c && c.isPlayed);
  if (!played.length) return showToast('Belum ada lagu yang berstatus Selesai.', 'warn');
  const setPlayed = async (value) => {
    for (const c of played) { if (!cuesMap.has(c.id)) continue; c.isPlayed = value; await saveCueMetadata(c); }
    updateHeaderStats();
    renderCueList();
  };
  await setPlayed(false);
  showUndoToast(`Status ${played.length} lagu direset.`, () => setPlayed(true));
});

document.getElementById('searchInput').addEventListener('input', (e) => { searchQuery = e.target.value; renderCueList(); });
document.getElementById('eventTitleInput').addEventListener('input', (e) => localStorage.setItem('stagecue_event_title', e.target.value));

document.getElementById('btnClearAll').addEventListener('click', async () => {
  if (isLocked) return showToast('Matikan dulu Kunci Acara untuk menghapus semua.', 'warn');
  if (cuesMap.size === 0) return;
  if (!confirm('Hapus SEMUA lagu (Utama & Pengiring) untuk memulai acara baru?')) return;
  stopPlayback();
  bgMedia.pause();
  currentCueId = null; activeBgId = null;
  cuesMap.forEach(c => { if (c.objectUrl) URL.revokeObjectURL(c.objectUrl); });
  cuesMap.clear(); mainOrder = []; bgOrder = [];
  saveOrders(); await dbClearAll();
  resetConsoleUI(); renderCueList(); renderBacksoundPads(); updateHeaderStats();
  showToast('Semua data acara dikosongkan.', 'warn');
});

document.getElementById('btnShortcuts').addEventListener('click', () => document.getElementById('shortcutsModal').classList.add('open'));
document.getElementById('btnOpenGDrive').addEventListener('click', () => document.getElementById('gdriveModal').classList.add('open'));
