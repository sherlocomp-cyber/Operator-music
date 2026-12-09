/* ===== 14-gdrive.js: Modal GDrive: tab, scan folder, impor via API ===== */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

let scannedGDriveFiles = [];
document.getElementById('btnFetchGDrive').addEventListener('click', async () => {
  const folderInput = document.getElementById('gdFolderInput').value.trim();
  const apiKey = document.getElementById('gdApiKeyInput').value.trim();
  const statusEl = document.getElementById('gdStatus');
  const listEl = document.getElementById('gdFileList');
  const importWrap = document.getElementById('gdImportWrap');

  if (!folderInput || !apiKey) { statusEl.textContent = '⚠️ Masukkan Link Folder & API Key.'; return; }
  localStorage.setItem('stagecue_gd_apikey', apiKey);
  const match = folderInput.match(/folders\/([a-zA-Z0-9_-]+)/);
  const folderId = match ? match[1] : folderInput;

  statusEl.textContent = '⏳ Memeriksa folder...';
  listEl.style.display = 'none'; importWrap.style.display = 'none';

  try {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size)&pageSize=100&key=${encodeURIComponent(apiKey)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Gagal membaca folder.');

    scannedGDriveFiles = (data.files || []).filter(f =>
      f.mimeType.startsWith('audio/') || f.mimeType.startsWith('video/') || isSupportedMediaName(f.name)
    );
    if (!scannedGDriveFiles.length) { statusEl.textContent = 'Tidak ada file audio/video di folder tersebut.'; return; }

    statusEl.textContent = `✅ Ditemukan ${scannedGDriveFiles.length} file:`;
    listEl.innerHTML = '';
    scannedGDriveFiles.forEach((f, idx) => {
      const mb = f.size ? (f.size / (1024 * 1024)).toFixed(1) + ' MB' : '';
      const row = document.createElement('label');
      row.className = 'gdrive-file-item';
      row.innerHTML = `<input type="checkbox" checked value="${idx}" /><span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(f.name)}</span><span style="color:var(--text-muted); font-size:11px;">${mb}</span>`;
      listEl.appendChild(row);
    });
    listEl.style.display = 'flex'; importWrap.style.display = 'block';
  } catch (err) { statusEl.textContent = `❌ ${err.message}`; }
});

document.getElementById('btnImportGDrive').addEventListener('click', async () => {
  const apiKey = document.getElementById('gdApiKeyInput').value.trim();
  const statusEl = document.getElementById('gdStatus');
  const checked = Array.from(document.querySelectorAll('#gdFileList input:checked')).map(el => scannedGDriveFiles[parseInt(el.value)]);
  if (!checked.length) return;
  document.getElementById('btnImportGDrive').disabled = true;

  for (let i = 0; i < checked.length; i++) {
    const f = checked[i];
    statusEl.textContent = `⬇️ Mengunduh (${i + 1}/${checked.length}): ${f.name}...`;
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media&key=${encodeURIComponent(apiKey)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      await addMediaBlob(blob, f.name, f.mimeType || inferMimeFromName(f.name), 'Dari Google Drive', 'main');
    } catch (err) { showToast(`Gagal unduh ${f.name}: ${err.message}`, 'error'); }
  }
  document.getElementById('btnImportGDrive').disabled = false;
  statusEl.textContent = `✅ Selesai! Tersimpan offline.`;
  renderCueList(); updateHeaderStats();
});
