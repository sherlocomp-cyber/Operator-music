/* ===== 07-deck-b.js: Deck B: lagu pengiring (pad, fade, crossfade ke lagu utama) ===== */
function renderBacksoundPads() {
  const grid = document.getElementById('bgPadsGrid');
  grid.innerHTML = '';

  if (bgOrder.length === 0) {
    grid.innerHTML = `<div class="empty-note empty-note-sm">Belum ada lagu pengiring. Klik <b>+ Tambah Pengiring</b> atau tekan ikon 🎹 pada lagu di Rundown untuk menyematkan lagu pengiring naik panggung.</div>`;
    updateBgButtons();
    return;
  }

  bgOrder.forEach((id, idx) => {
    const c = cuesMap.get(id);
    if (!c) return;
    const isPlaying = (activeBgId === id && !bgMedia.paused);
    const pad = document.createElement('div');
    pad.className = `bg-pad ${isPlaying ? 'bg-playing' : ''}`;
    pad.innerHTML = `
      <div style="min-width:0; flex:1;">
        <div class="bg-pad-name">${idx < 4 ? `[${idx + 1}] ` : ''}${isPlaying ? '🔊 ' : '▶ '}${escapeHtml(c.title)}</div>
        <div class="bg-pad-sub">${isPlaying ? 'Berputar (Loop Aktif)' : 'Klik untuk putar pengiring'}</div>
      </div>
      <span class="bg-pad-del" title="Keluarkan dari Pengiring">✕</span>
    `;

    pad.addEventListener('click', (e) => {
      if (e.target.classList.contains('bg-pad-del')) {
        removeFromBacksound(id);
        return;
      }
      toggleBacksoundPad(id);
    });
    grid.appendChild(pad);
  });
  updateBgButtons();
}

function toggleBacksoundPad(id) {
  const c = cuesMap.get(id);
  if (!c) return;
  if (!c.objectUrl) { showToast('File pengiring belum ada.', 'error'); return; }
  clearBgFade();

  if (activeBgId === id && !bgMedia.paused) {
    fadeOutBacksound();
    return;
  }

  activeBgId = id;
  bgMedia.src = c.objectUrl;
  bgMedia.currentTime = 0;
  bgMedia.loop = true;
  bgFadeMultiplier = 0;
  applyBgVolume();
  bgMedia.play().catch(err => showToast('Gagal memutar pengiring: ' + err.message, 'error'));

  let step = 0;
  bgFadeTimer = setInterval(() => {
    step++;
    bgFadeMultiplier = Math.min(1, step / 12);
    applyBgVolume();
    if (step >= 12) clearBgFade();
  }, 50);

  renderBacksoundPads();
}

function clearBgFade() { if (bgFadeTimer) { clearInterval(bgFadeTimer); bgFadeTimer = null; } }

function fadeOutBacksound(onComplete) {
  if (bgMedia.paused) {
    if (onComplete) onComplete();
    return;
  }
  clearBgFade();
  let step = 0;
  const startMult = bgFadeMultiplier;
  bgFadeTimer = setInterval(() => {
    step++;
    bgFadeMultiplier = Math.max(0, startMult * (1 - step / 18));
    applyBgVolume();
    if (step >= 18) {
      clearBgFade();
      bgMedia.pause();
      bgMedia.currentTime = 0;
      bgFadeMultiplier = 1;
      applyBgVolume();
      activeBgId = null;
      renderBacksoundPads();
      if (onComplete) onComplete();
    }
  }, 50);
}

async function removeFromBacksound(id) {
  const c = cuesMap.get(id);
  if (!c) return;
  if (activeBgId === id) { bgMedia.pause(); activeBgId = null; }
  const pos = bgOrder.indexOf(id);
  c.inBacksound = false;
  bgOrder = bgOrder.filter(x => x !== id);
  if (!c.inMain) {
    if (c.objectUrl) URL.revokeObjectURL(c.objectUrl);
    cuesMap.delete(id);
    await dbDeleteCue(id);
  } else {
    await saveCueMetadata(c);
  }
  saveOrders();
  renderCueList();
  renderBacksoundPads();
  updateHeaderStats();
  showUndoToast(`"${c.title}" dikeluarkan dari Pengiring.`, async () => {
    c.inBacksound = true;
    if (!cuesMap.has(id)) { // sudah terhapus dari penyimpanan: pulihkan dari blob di memori
      c.inMain = false;
      if (c.blob) c.objectUrl = URL.createObjectURL(c.blob);
      cuesMap.set(id, c);
    }
    if (!bgOrder.includes(id)) bgOrder.splice(pos < 0 ? bgOrder.length : pos, 0, id);
    saveOrders();
    await saveCueMetadata(c);
    renderCueList();
    renderBacksoundPads();
    updateHeaderStats();
  });
}

function updateBgButtons() {
  const bgPlaying = Boolean(activeBgId && !bgMedia.paused);
  document.getElementById('btnBgFadeStop').disabled = !bgPlaying;
  document.getElementById('btnCrossfade').disabled = !(bgPlaying && mainOrder.length > 0);
}

bgMedia.addEventListener('play', () => { renderBacksoundPads(); updateBgButtons(); });
bgMedia.addEventListener('pause', () => { renderBacksoundPads(); updateBgButtons(); });

document.getElementById('bgVolumeSlider').addEventListener('input', (e) => {
  bgMasterVolume = parseFloat(e.target.value);
  document.getElementById('bgVolumeText').textContent = `${Math.round(bgMasterVolume * 100)}%`;
  applyBgVolume();
});

document.getElementById('btnBgFadeStop').addEventListener('click', () => fadeOutBacksound());

function crossfadeToMain() {
  let targetId = currentCueId;
  if (!targetId && mainOrder.length > 0) targetId = mainOrder[0];
  else if (targetId) {
    const c = cuesMap.get(targetId);
    const curPlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;
    if (!curPlaying && c && c.isPlayed) {
      const idx = mainOrder.indexOf(targetId);
      if (idx >= 0 && idx + 1 < mainOrder.length) targetId = mainOrder[idx + 1];
    }
  }
  if (!targetId) return;

  fadeOutBacksound();
  setTimeout(() => {
    if (currentCueId === targetId) {
      const curPlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;
      if (!curPlaying) togglePlayPause();
    } else {
      loadCue(targetId, true);
    }
  }, 350);
}
document.getElementById('btnCrossfade').addEventListener('click', crossfadeToMain);
