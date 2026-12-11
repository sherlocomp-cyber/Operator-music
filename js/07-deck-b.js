/* ===== 07-deck-b.js: Deck B: lagu pengiring (pad, fade, crossfade ke lagu utama) =====
   v3.7:
   - Pengiring ikut titik MULAI / PAUSE / BERHENTI yang sudah diset pada lagu (sama dengan Deck A).
     * Titik Mulai   : pengiring mulai & selalu kembali (loop) ke detik ini.
     * Titik Pause   : pengiring jeda di detik itu, klik pad lagi untuk lanjut.
     * Titik Berhenti: yang TERAKHIR = batas loop (lompat balik ke titik mulai, tetap berputar);
                       titik berhenti sebelumnya = jeda yang bisa dilanjutkan.
   - Saat lagu utama (Deck A) mulai diputar, pengiring otomatis fade-out & berhenti.
*/
let bgAwaiting = false;   // pengiring sedang jeda di titik pause/berhenti (siap dilanjutkan)
let bgFadingOut = false;  // sedang fade-out untuk berhenti
const bgFired = new Set(); // titik yang sudah dilewati pada putaran pengiring ini

function bgPoints(c) {
  const start = c?.startAt || 0;
  return (c?.cuePoints || []).filter(p => (p.stop || p.pause) && p.time > start + 0.3).sort((a, b) => a.time - b.time);
}
function bgLoopEnd(c) {
  const s = bgPoints(c).filter(p => p.stop);
  return s.length ? s[s.length - 1] : null;
}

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
    const isWaiting = (activeBgId === id && bgAwaiting && bgMedia.paused);
    const loopEnd = bgLoopEnd(c);
    const start = c.startAt || 0;
    let sub;
    if (isWaiting) sub = `⏸ Dijeda di ${formatTime(bgMedia.currentTime)} — klik untuk lanjut`;
    else if (isPlaying) sub = 'Berputar (Loop Aktif)' + (loopEnd ? ` • ${formatTime(start)}–${formatTime(loopEnd.time)}` : (start ? ` • mulai ${formatTime(start)}` : ''));
    else sub = 'Klik untuk putar pengiring' + (start ? ` • mulai ${formatTime(start)}` : '');
    const pad = document.createElement('div');
    pad.className = `bg-pad ${isPlaying ? 'bg-playing' : ''}`;
    pad.innerHTML = `
      <div style="min-width:0; flex:1;">
        <div class="bg-pad-name">${idx < 4 ? `[${idx + 1}] ` : ''}${isPlaying ? '🔊 ' : isWaiting ? '⏸ ' : '▶ '}${escapeHtml(c.title)}</div>
        <div class="bg-pad-sub">${sub}</div>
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

function bgFadeIn() {
  let step = 0;
  clearBgFade();
  bgFadeTimer = setInterval(() => {
    step++;
    bgFadeMultiplier = Math.min(1, step / 12);
    applyBgVolume();
    if (step >= 12) clearBgFade();
  }, 50);
}

function resumeBacksound() {
  bgAwaiting = false;
  bgFadeMultiplier = 0;
  applyBgVolume();
  bgMedia.play().catch(err => showToast('Gagal melanjutkan pengiring: ' + err.message, 'error'));
  bgFadeIn();
  renderBacksoundPads();
}

function toggleBacksoundPad(id) {
  const c = cuesMap.get(id);
  if (!c) return;
  if (!c.objectUrl) { showToast('File pengiring belum ada.', 'error'); return; }
  clearBgFade();

  // sedang jeda di titik pause/berhenti: lanjutkan dari posisi itu
  if (activeBgId === id && bgAwaiting && bgMedia.paused) {
    resumeBacksound();
    return;
  }

  if (activeBgId === id && !bgMedia.paused) {
    fadeOutBacksound();
    return;
  }

  activeBgId = id;
  bgAwaiting = false;
  bgFired.clear();
  const start = c.startAt || 0;
  bgMedia.src = c.objectUrl;
  bgMedia.currentTime = start;
  if (start > 0) {
    bgMedia.addEventListener('loadedmetadata', () => {
      if (activeBgId === id && bgMedia.currentTime < start) bgMedia.currentTime = start;
    }, { once: true });
  }
  // loop bawaan browser hanya bila lagu murni diulang dari detik 0 tanpa batas akhir;
  // selain itu loop diatur manual (kembali ke titik mulai / titik berhenti terakhir)
  bgMedia.loop = !(start > 0 || bgLoopEnd(c));
  bgFadeMultiplier = 0;
  applyBgVolume();
  bgMedia.play().catch(err => showToast('Gagal memutar pengiring: ' + err.message, 'error'));
  bgFadeIn();

  renderBacksoundPads();
}

function clearBgFade() { if (bgFadeTimer) { clearInterval(bgFadeTimer); bgFadeTimer = null; } bgFadingOut = false; }

function fadeOutBacksound(onComplete) {
  if (bgFadingOut) return; // sudah proses berhenti
  if (bgMedia.paused) {
    if (activeBgId) { // jeda di titik pause: tutup sepenuhnya
      bgAwaiting = false; bgFired.clear();
      bgMedia.currentTime = 0; activeBgId = null;
      renderBacksoundPads();
    }
    if (onComplete) onComplete();
    return;
  }
  clearBgFade();
  bgFadingOut = true;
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
      bgAwaiting = false;
      bgFired.clear();
      renderBacksoundPads();
      if (onComplete) onComplete();
    }
  }, 50);
}

// jeda halus di titik pause / titik berhenti non-final
function bgPauseAt(p) {
  clearBgFade();
  const base = bgFadeMultiplier;
  let n = 0;
  bgFadeTimer = setInterval(() => {
    n++;
    bgFadeMultiplier = Math.max(0, base * (1 - n / 6));
    applyBgVolume();
    if (n < 6) return;
    clearBgFade();
    bgAwaiting = true;
    bgMedia.pause();
    bgMedia.currentTime = p.time;
    bgFadeMultiplier = 1;
    applyBgVolume();
    showToast(`⏸ Pengiring jeda di ${formatTime(p.time)}${p.label ? ' — ' + p.label : ''}. Klik pad untuk lanjut.`, 'warn');
    renderBacksoundPads();
  }, 25);
}

// pantau titik pada pengiring: loop ke titik mulai di titik berhenti terakhir, jeda di titik pause
function checkBgPoints() {
  if (!activeBgId || bgMedia.paused || bgAwaiting || bgFadingOut) return;
  const c = cuesMap.get(activeBgId);
  if (!c) return;
  const pts = bgPoints(c);
  if (!pts.length) return;
  const lastStop = bgLoopEnd(c);
  const cur = bgMedia.currentTime;
  const lead = (p) => (p === lastStop ? 0.03 : 0.15);
  const hit = pts.find(p => !bgFired.has(p.time) && cur >= p.time - lead(p) && cur < p.time + 1.5);
  if (hit) {
    bgFired.add(hit.time);
    if (hit === lastStop) { bgMedia.currentTime = c.startAt || 0; return; } // batas loop
    bgPauseAt(hit);
    return;
  }
  // sudah melewati titik berhenti terakhir (mis. karena lompat): kembali ke titik mulai
  if (lastStop && cur >= lastStop.time + 1.5) bgMedia.currentTime = c.startAt || 0;
}
setInterval(checkBgPoints, 30);

// lagu habis (loop manual): ulang dari titik mulai
bgMedia.addEventListener('ended', () => {
  if (!activeBgId || bgFadingOut) return;
  const c = cuesMap.get(activeBgId);
  bgMedia.currentTime = c?.startAt || 0;
  bgMedia.play().catch(() => {});
});

async function removeFromBacksound(id) {
  const c = cuesMap.get(id);
  if (!c) return;
  if (activeBgId === id) { bgMedia.pause(); activeBgId = null; bgAwaiting = false; bgFired.clear(); }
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
  const bgOn = Boolean(activeBgId && (!bgMedia.paused || bgAwaiting));
  document.getElementById('btnBgFadeStop').disabled = !bgOn;
  document.getElementById('btnCrossfade').disabled = !(bgOn && mainOrder.length > 0);
}

bgMedia.addEventListener('play', () => { renderBacksoundPads(); updateBgButtons(); });
bgMedia.addEventListener('pause', () => { renderBacksoundPads(); updateBgButtons(); });

document.getElementById('bgVolumeSlider').addEventListener('input', (e) => {
  bgMasterVolume = parseFloat(e.target.value);
  document.getElementById('bgVolumeText').textContent = `${Math.round(bgMasterVolume * 100)}%`;
  applyBgVolume();
});

document.getElementById('btnBgFadeStop').addEventListener('click', () => fadeOutBacksound());

// ===== lagu utama diputar => pengiring otomatis berhenti (fade-out) =====
function stopBacksoundForMain() {
  if (!activeBgId) return;
  if (bgMedia.paused && !bgAwaiting) return;
  fadeOutBacksound();
}
// deteksi saat Deck A berpindah dari tidak-main ke main (lokal maupun YouTube).
// Pengiring yang sengaja dinyalakan saat lagu utama sudah berjalan tidak ikut dimatikan.
let _mainWasPlaying = false;
setInterval(() => {
  const playing = currentCueId ? (isCurrentYouTube() ? ytState === 1 : !media.paused) : false;
  if (playing && !_mainWasPlaying) stopBacksoundForMain();
  _mainWasPlaying = playing;
}, 60);
media.addEventListener('play', stopBacksoundForMain);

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
