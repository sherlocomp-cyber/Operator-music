/* ===== 12-modals.js: Modal umum: edit lagu, closeModal, klik backdrop ===== */
function openEditModal(id) {
  const c = cuesMap.get(id);
  if (!c) return;
  document.getElementById('editCueId').value = id;
  document.getElementById('editTitle').value = c.title;
  document.getElementById('editNote').value = c.teacherNote || '';
  document.getElementById('editAutoNext').value = c.autoNext ? 'true' : 'false';
  document.getElementById('editOriginalName').textContent = c.originalName;
  document.getElementById('editModal').classList.add('open');
}
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.remove('open');
  });
});

document.getElementById('btnSaveEdit').addEventListener('click', async () => {
  const id = document.getElementById('editCueId').value;
  const c = cuesMap.get(id);
  if (!c) return;
  c.title = document.getElementById('editTitle').value.trim() || c.originalName;
  c.teacherNote = document.getElementById('editNote').value.trim();
  c.autoNext = document.getElementById('editAutoNext').value === 'true';
  await saveCueMetadata(c);
  if (currentCueId === id) {
    document.getElementById('npTitle').textContent = c.title;
    document.getElementById('npSub').textContent = `${c.sourceType === 'youtube' ? 'Link YouTube' : 'File: ' + c.originalName} • ${c.autoNext ? 'Auto-Next' : 'Auto-Stop'}`;
    const alertEl = document.getElementById('npAlert');
    if (c.teacherNote) { alertEl.style.display = 'block'; alertEl.textContent = `⚠️ CATATAN GURU: ${c.teacherNote}`; }
    else alertEl.style.display = 'none';
  }
  closeModal('editModal');
  renderCueList();
  renderBacksoundPads();
  showToast('Perubahan disimpan!');
});
