/* ===== 06-rundown.js: Panel kiri: render Rundown Utama, geser urutan, hapus lagu ===== */
function renderCueList() {
  const _st = cueListEl.scrollTop;
  requestAnimationFrame(() => { cueListEl.scrollTop = _st; });
  cueListEl.innerHTML = '';
  rundownPanel.classList.toggle('locked', isLocked);

  const filteredIds = mainOrder.filter(id => {
    const c = cuesMap.get(id);
    if (!c) return false;
    if (filterMode === 'unplayed' && c.isPlayed) return false;
    if (filterMode === 'played' && !c.isPlayed) return false;
    if (searchQuery) {
      const hay = `${c.title} ${c.originalName} ${c.teacherNote}`.toLowerCase();
      if (!hay.includes(searchQuery.toLowerCase())) return false;
    }
    return true;
  });

  if (mainOrder.length === 0) {
    cueListEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">🎶</div>
        <h3>Siap Mengatur Acara Anda</h3>
        <p>Tarik & lepaskan file <b>MP3, MP4, WAV, atau file .ZIP hasil download Google Drive</b> ke sini, atau tambahkan <b>Link YouTube</b> dari guru.</p>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="document.getElementById('fileInput').click()">📂 Pilih File / ZIP</button>
          <button class="btn btn-yt" onclick="document.getElementById('btnOpenYT').click()">▶️ Link YouTube</button>
        </div>
      </div>
    `;
    updateUpNext();
    return;
  }

  if (filteredIds.length === 0) {
    cueListEl.innerHTML = `<div class="empty-note">Tidak ada lagu di kategori/pencarian ini.</div>`;
    updateUpNext();
    return;
  }

  const currentIdx = mainOrder.indexOf(currentCueId);
  let nextId = (currentIdx >= 0 && currentIdx + 1 < mainOrder.length) ? mainOrder[currentIdx + 1] : null;
  if (currentIdx < 0) nextId = mainOrder.find(i => !cuesMap.get(i)?.isPlayed) || null;

  filteredIds.forEach((id) => {
    const c = cuesMap.get(id);
    const realIdx = mainOrder.indexOf(id);
    const isCurrent = id === currentCueId;
    const isNext = id === nextId;
    const isYT = c.sourceType === 'youtube';
    const isVid = !isYT && isVideoFile(c.mimeType, c.originalName);
    const isCurrentlyPlaying = isCurrent && (isYT ? ytState === 1 : !media.paused);

    let formatBadge = `<span class="badge ${isVid ? 'badge-video' : 'badge-audio'}">${getExt(c.originalName)}</span>`;
    if (isYT) formatBadge = `<span class="badge badge-yt">YOUTUBE</span>`;

    const card = document.createElement('div');
    card.className = `cue-card ${isCurrent ? 'active-cue' : ''} ${isNext ? 'next-cue' : ''} ${c.isPlayed && !isCurrent ? 'played-cue' : ''}`;
    card.draggable = !isLocked;
    card.dataset.id = id;

    card.innerHTML = `
      <div class="cue-left">
        <span class="drag-handle" title="Geser untuk ubah urutan">⠿</span>
        <span class="cue-num" title="Klik untuk tandai Selesai / Belum">${c.isPlayed && !isCurrent ? '✓' : '#' + String(realIdx + 1).padStart(2, '0')}</span>
      </div>

      <div class="cue-info">
        <div class="cue-title-row">
          <span class="cue-title">${escapeHtml(c.title)}</span>
          ${formatBadge}
          ${isNext && !isCurrent ? '<span class="badge badge-next">BERIKUTNYA</span>' : ''}
          ${c.autoNext ? '<span class="badge badge-autonext">Auto-Next</span>' : ''}
          ${c.isPlayed ? '<span class="badge badge-done">Selesai</span>' : ''}
        </div>
        <div class="cue-meta">
          <span>⏱ ${c.duration ? formatTime(c.duration) : (isYT ? 'YouTube' : '--:--')}</span>
          <span style="opacity:0.7;">${isYT ? '🔗 Link YouTube' : '📄 ' + escapeHtml(c.originalName)}</span>
          ${c.teacherNote ? `<span class="cue-note-pill">📌 ${escapeHtml(c.teacherNote)}</span>` : ''}${stopBadge(c)}${agendaPill(id)}
        </div>
      </div>

      <div class="cue-actions">
        ${!isYT ? `<button class="btn-icon btn-pin ${c.inBacksound ? 'btn-pin-active' : ''}" aria-label="Lagu pengiring naik panggung" aria-pressed="${c.inBacksound ? 'true' : 'false'}" title="${c.inBacksound ? 'Tersemat di Lagu Pengiring' : 'Jadikan Lagu Pengiring Naik Panggung'}">🎹</button>` : ''}
        <button class="btn-play-row">${isCurrentlyPlaying ? '❚❚ PAUSE' : '▶ PLAY'}</button>
        ${!isLocked ? `
          <button class="btn-icon btn-up" aria-label="Naikkan urutan" title="Naik" ${realIdx === 0 ? 'disabled' : ''}>▲</button>
          <button class="btn-icon btn-down" aria-label="Turunkan urutan" title="Turun" ${realIdx === mainOrder.length - 1 ? 'disabled' : ''}>▼</button>
          <button class="btn-icon btn-edit" aria-label="Edit detail lagu" title="Edit">✏️</button>
          <button class="btn-icon btn-del" aria-label="Hapus lagu dari rundown" title="Hapus">✕</button>
        ` : ''}
      </div>
    `;

    card.querySelector('.cue-num').addEventListener('click', (e) => {
      e.stopPropagation();
      c.isPlayed = !c.isPlayed;
      saveCueMetadata(c);
      updateHeaderStats();
      renderCueList();
    });

    if (!isYT) {
      card.querySelector('.btn-pin').addEventListener('click', async (e) => {
        e.stopPropagation();
        c.inBacksound = !c.inBacksound;
        if (c.inBacksound && !bgOrder.includes(id)) bgOrder.push(id);
        if (!c.inBacksound) bgOrder = bgOrder.filter(x => x !== id);
        saveOrders();
        await saveCueMetadata(c);
        renderCueList();
        renderBacksoundPads();
        showToast(c.inBacksound ? `"${c.title}" disematkan ke Deck B (Pengiring)` : 'Dihapus dari Deck Pengiring');
      });
    }

    card.querySelector('.btn-play-row').addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentCueId === id) togglePlayPause();
      else {
        const live = isCurrentYouTube() ? ytState === 1 : !media.paused;
        if (live && !confirm('Lagu utama sedang berputar. Ganti ke lagu ini sekarang?')) return;
        loadCue(id, true);
      }
    });

    card.querySelector('.cue-info').addEventListener('click', () => {
      if (currentCueId === id) return;
      const activePlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;
      if (activePlaying) {
        showToast('Pause dulu lagu yang sedang berputar sebelum memuat lagu lain, atau klik ▶ PLAY langsung.', 'warn');
        return;
      }
      loadCue(id, false);
    });

    if (!isLocked) {
      card.querySelector('.btn-up').addEventListener('click', () => moveCue(realIdx, realIdx - 1));
      card.querySelector('.btn-down').addEventListener('click', () => moveCue(realIdx, realIdx + 1));
      card.querySelector('.btn-edit').addEventListener('click', () => openEditModal(id));
      card.querySelector('.btn-del').addEventListener('click', () => deleteMainCue(id));

      card.addEventListener('dragstart', (e) => { card.classList.add('dragging'); e.dataTransfer.setData('text/plain', id); });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
      card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('drop-above'); });
      card.addEventListener('dragleave', () => card.classList.remove('drop-above'));
      card.addEventListener('drop', (e) => {
        e.preventDefault(); card.classList.remove('drop-above');
        const draggedId = e.dataTransfer.getData('text/plain');
        if (!draggedId || draggedId === id) return;
        moveCue(mainOrder.indexOf(draggedId), mainOrder.indexOf(id));
      });
    }
    cueListEl.appendChild(card);
  });

  updateUpNext();
}

function moveCue(fromIdx, toIdx) {
  if (toIdx < 0 || toIdx >= mainOrder.length) return;
  const [moved] = mainOrder.splice(fromIdx, 1);
  mainOrder.splice(toIdx, 0, moved);
  saveOrders();
  renderCueList();
}

async function deleteMainCue(id) {
  const c = cuesMap.get(id);
  if (!confirm(`Hapus "${c.title}" dari rundown utama?`)) return;
  if (currentCueId === id) { stopPlayback(); currentCueId = null; resetConsoleUI(); }
  c.inMain = false;
  mainOrder = mainOrder.filter(x => x !== id);
  if (!c.inBacksound) {
    if (c.objectUrl) URL.revokeObjectURL(c.objectUrl);
    cuesMap.delete(id);
    await dbDeleteCue(id);
  } else {
    await saveCueMetadata(c);
  }
  saveOrders();
  renderCueList();
  updateHeaderStats();
  showToast(`"${c.title}" dihapus dari rundown.`, 'warn');
}
