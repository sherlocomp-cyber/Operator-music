/* ===== 08-import-files.js: Impor file lokal / ZIP, simpan ke IndexedDB, drag & drop ===== */
async function processImportedFiles(fileList, targetRole = 'main') {
  const files = Array.from(fileList);
  if (!files.length) return;
  let addedCount = 0;

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip') || file.type.includes('zip')) {
      if (typeof JSZip === 'undefined') {
        showToast('Gagal membuka ZIP (butuh internet saat pertama buka halaman). Silakan extract manual.', 'error');
        continue;
      }
      showToast(`📦 Membongkar file ZIP: ${file.name}...`, 'warn');
      try {
        const zip = await JSZip.loadAsync(file);
        const entries = [];
        zip.forEach((relPath, entry) => {
          if (!entry.dir && !relPath.includes('__MACOSX') && isSupportedMediaName(entry.name)) {
            entries.push(entry);
          }
        });
        entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

        if (entries.length === 0) {
          showToast(`Tidak ada file lagu/video di dalam ${file.name}.`, 'warn');
          continue;
        }

        for (const entry of entries) {
          const pureName = entry.name.split('/').pop();
          const rawBlob = await entry.async('blob');
          const mime = inferMimeFromName(pureName);
          const typedBlob = new Blob([rawBlob], { type: mime });
          if (await importMedia(typedBlob, pureName, mime, 'Dari ZIP GDrive', targetRole)) addedCount++;
        }
      } catch (err) {
        showToast(`Error membaca ZIP ${file.name}: ${err.message}`, 'error');
      }
      continue;
    }

    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/') && !isSupportedMediaName(file.name)) {
      showToast(`Format tidak didukung: ${file.name}`, 'warn');
      continue;
    }
    if (await importMedia(file, file.name, file.type || inferMimeFromName(file.name), '', targetRole)) addedCount++;
  }

  if (addedCount > 0) {
    renderCueList();
    renderBacksoundPads();
    updateHeaderStats();
    showToast(`✅ ${addedCount} lagu berhasil ditambahkan!`, 'success');
  }
}

// satu file gagal disimpan tidak boleh menghentikan impor lainnya, dan operator harus diberi tahu
async function importMedia(blob, filename, mimeType, note, targetRole) {
  try {
    await addMediaBlob(blob, filename, mimeType, note, targetRole);
    return true;
  } catch (err) {
    showToast(`Gagal menyimpan "${filename}": ${err?.name === 'QuotaExceededError' || !err?.message ? 'penyimpanan penuh' : err.message}. Kosongkan ruang lalu impor ulang.`, 'error');
    return false;
  }
}

async function addMediaBlob(blob, filename, mimeType, note = '', targetRole = 'main') {
  const ph = [...cuesMap.values()].find(x => x.sourceType === 'local' && !x.objectUrl && (x.originalName || '').toLowerCase() === filename.toLowerCase());
  if (ph) {
    ph.blob = blob; ph.objectUrl = URL.createObjectURL(blob); ph.mimeType = mimeType || blob.type || ph.mimeType;
    const d = await probeDuration(ph.objectUrl); if (d) ph.duration = d;
    await saveCueMetadata(ph); return;
  }
  const id = generateId();
  const objectUrl = URL.createObjectURL(blob);
  const duration = await probeDuration(objectUrl);

  const cueObj = {
    id,
    sourceType: 'local',
    title: cleanBaseName(filename),
    originalName: filename,
    teacherNote: note,
    mimeType: mimeType || blob.type || '',
    duration,
    autoNext: false,
    isPlayed: false,
    inMain: targetRole === 'main',
    inBacksound: targetRole === 'backsound',
    cuePoints: [],
    blob
  };

  await dbPutCue(cueObj);
  cueObj.objectUrl = objectUrl;
  cuesMap.set(id, cueObj);
  if (cueObj.inMain) mainOrder.push(id);
  if (cueObj.inBacksound) bgOrder.push(id);
  saveOrders();
}

function probeDuration(url) {
  return new Promise((resolve) => {
    const temp = document.createElement('video');
    temp.preload = 'metadata';
    temp.src = url;
    temp.onloadedmetadata = () => resolve(isFinite(temp.duration) ? temp.duration : 0);
    temp.onerror = () => resolve(0);
  });
}

document.getElementById('btnAddFiles').addEventListener('click', () => document.getElementById('fileInput').click());
document.getElementById('fileInput').addEventListener('change', (e) => { processImportedFiles(e.target.files, 'main'); e.target.value = ''; });

document.getElementById('btnAddBgFiles').addEventListener('click', () => document.getElementById('bgFileInput').click());
document.getElementById('bgFileInput').addEventListener('change', (e) => { processImportedFiles(e.target.files, 'backsound'); e.target.value = ''; });

rundownPanel.addEventListener('dragover', (e) => {
  if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) {
    e.preventDefault();
    rundownPanel.classList.add('drag-over-zone');
  }
});
rundownPanel.addEventListener('dragleave', (e) => {
  if (!rundownPanel.contains(e.relatedTarget)) rundownPanel.classList.remove('drag-over-zone');
});
rundownPanel.addEventListener('drop', (e) => {
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
    e.preventDefault();
    rundownPanel.classList.remove('drag-over-zone');
    processImportedFiles(e.dataTransfer.files, 'main');
  }
});
