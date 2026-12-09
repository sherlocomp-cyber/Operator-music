/* ===== 10-deck-a-player.js: Deck A: muat lagu, play/pause/fade/stop/seek, status, waktu, loop, volume, duck ===== */
function loadCue(id, autoPlay = false) {
  const c = cuesMap.get(id);
  if (!c) return;
  if (c.sourceType !== 'youtube' && !c.objectUrl) { showToast('File belum ada. Tambahkan file/ZIP bernama "' + c.originalName + '".', 'error'); return; }
  ytStartDone = false;
  document.getElementById('btnPlayPause').classList.remove('awaiting');
  localStorage.setItem('stagecue_last_cue', id);
  if (c.vol != null) setMasterVol(c.vol);

  clearFade();
  fadeMultiplier = 1.0;
  stopYtPolling();

  media.pause();
  if (ytPlayer && ytReady) { try { ytPlayer.pauseVideo(); } catch (_) {} }
  ytState = -1;

  currentCueId = id;
  isLooping = false;
  media.loop = false;
  updateLoopBtn();

  document.getElementById('npTitle').textContent = c.title;
  document.getElementById('npSub').textContent = `${c.sourceType === 'youtube' ? 'Link YouTube' : 'File: ' + c.originalName} • ${c.autoNext ? 'Auto-Next' : 'Auto-Stop'}`;

  const alertEl = document.getElementById('npAlert');
  if (c.teacherNote) {
    alertEl.style.display = 'block';
    alertEl.textContent = `⚠️ CATATAN GURU: ${c.teacherNote}`;
  } else {
    alertEl.style.display = 'none';
  }

  ['scrubber', 'btnPlayPause', 'btnFadePause', 'btnStop', 'btnRewind', 'btnForward', 'btnLoop', 'btnAddCuePoint', 'btnAddStop', 'btnAddStart', 'btnAddPause']
    .forEach(elId => document.getElementById(elId).disabled = false);

  document.getElementById('approachingCueAlert').style.display = 'none';
  document.getElementById('ytErrorBox').style.display = 'none';

  const knownDur = c.duration || 0;
  document.getElementById('scrubber').max = knownDur || 100;
  document.getElementById('timeTotal').textContent = ` / ${formatTime(knownDur)}`;
  updateTimeUI(0, knownDur);

  if (c.sourceType === 'youtube') {
    loadYouTubeCue(c.youtubeId, autoPlay);
  } else {
    document.getElementById('ytPlayerWrap').style.display = 'none';
    document.getElementById('mainMedia').style.display = 'block';
    if (!isVideoFile(c.mimeType, c.originalName)) {
      document.getElementById('videoWrap').classList.remove('visible');
      document.getElementById('btnToggleVideo').textContent = '🎬 Video Preview';
    }
    media.src = c.objectUrl;
    media.currentTime = c.startAt || 0;
    applyEffectiveVolume();
    if (autoPlay) {
      initAudioEngine();
      media.play().catch(err => console.warn(err));
    }
  }

  renderCuePoints();
  renderCueList();
  updateStatusUI();
  updateBgButtons();
  setTimeout(() => document.querySelector('.cue-card.active-cue')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
}

function resetConsoleUI() {
  stopYtPolling();
  document.getElementById('npTitle').textContent = 'Belum ada lagu dipilih';
  document.getElementById('npSub').textContent = 'Klik ▶ PLAY di Rundown sebelah kiri';
  document.getElementById('npAlert').style.display = 'none';
  document.getElementById('ytErrorBox').style.display = 'none';
  document.getElementById('approachingCueAlert').style.display = 'none';
  document.getElementById('timeElapsed').textContent = '00:00';
  document.getElementById('timeTotal').textContent = ' / 00:00';
  document.getElementById('timeRemaining').textContent = '-00:00';
  document.getElementById('timeRemaining').classList.remove('ending-soon');
  document.getElementById('scrubber').value = 0;
  document.getElementById('scrubberPins').innerHTML = '';

  ['scrubber', 'btnPlayPause', 'btnFadePause', 'btnStop', 'btnRewind', 'btnForward', 'btnLoop', 'btnAddCuePoint', 'btnAddStop', 'btnAddStart', 'btnAddPause']
    .forEach(elId => document.getElementById(elId).disabled = true);

  document.getElementById('cuePointsList').innerHTML = '<span style="font-size:11px; color:var(--text-muted);">Belum ada penanda detik pada lagu ini.</span>';
  updateStatusUI();
}

function togglePlayPause() {
  if (!currentCueId) {
    if (mainOrder.length > 0) loadCue(mainOrder[0], true);
    return;
  }
  clearFade();
  fadeMultiplier = 1.0;
  applyEffectiveVolume();

  if (isCurrentYouTube()) {
    if (!ytPlayer || !ytReady) return;
    if (ytState === 1) ytPlayer.pauseVideo();
    else ytPlayer.playVideo();
  } else {
    initAudioEngine();
    if (media.paused) media.play();
    else media.pause();
  }
}

function clearFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; } }

function toggleFadePauseResume() {
  if (!currentCueId) return;
  clearFade();
  const isPlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;

  if (isPlaying) {
    const steps = 20;
    let count = 0;
    const startMult = fadeMultiplier;
    fadeTimer = setInterval(() => {
      count++;
      fadeMultiplier = Math.max(0, startMult * (1 - count / steps));
      applyEffectiveVolume();
      if (count >= steps) {
        clearFade();
        if (isCurrentYouTube() && ytPlayer && ytReady) ytPlayer.pauseVideo();
        else media.pause();
        fadeMultiplier = 1.0;
        applyEffectiveVolume();
      }
    }, 50);
  } else {
    fadeMultiplier = 0.0;
    applyEffectiveVolume();
    if (isCurrentYouTube() && ytPlayer && ytReady) ytPlayer.playVideo();
    else { initAudioEngine(); media.play(); }
    let count = 0;
    fadeTimer = setInterval(() => {
      count++;
      fadeMultiplier = Math.min(1.0, count / 18);
      applyEffectiveVolume();
      if (count >= 18) { clearFade(); fadeMultiplier = 1.0; applyEffectiveVolume(); }
    }, 50);
  }
}

function stopPlayback() {
  clearFade();
  fadeMultiplier = 1.0;
  if (isCurrentYouTube() && ytPlayer && ytReady) {
    ytPlayer.pauseVideo();
    ytPlayer.seekTo(0, true);
    ytState = 2;
  }
  media.pause();
  media.currentTime = cuesMap.get(currentCueId)?.startAt || 0;
  applyEffectiveVolume();
  updateTimeUI(0, isCurrentYouTube() ? (ytPlayer?.getDuration() || 0) : (media.duration || 0));
  updateStatusUI();
}

function seekRelative(deltaSec) {
  if (!currentCueId) return;
  if (isCurrentYouTube() && ytPlayer && ytReady) {
    const target = Math.max(0, Math.min(ytPlayer.getDuration() || 0, (ytPlayer.getCurrentTime() || 0) + deltaSec));
    ytPlayer.seekTo(target, true);
    updateTimeUI(target, ytPlayer.getDuration() || 0);
  } else {
    const target = Math.max(0, Math.min(media.duration || 0, media.currentTime + deltaSec));
    media.currentTime = target;
  }
}

function seekAbsolute(sec) {
  if (!currentCueId) return;
  if (isCurrentYouTube() && ytPlayer && ytReady) {
    ytPlayer.seekTo(sec, true);
    updateTimeUI(sec, ytPlayer.getDuration() || 0);
  } else {
    media.currentTime = sec;
  }
}

function getCurrentPlaybackTime() {
  if (isCurrentYouTube() && ytPlayer && ytReady) return ytPlayer.getCurrentTime() || 0;
  return media.currentTime || 0;
}

function updateLoopBtn() {
  const btn = document.getElementById('btnLoop');
  btn.classList.toggle('loop-active', isLooping);
  btn.textContent = isLooping ? '🔁 Loop: ON' : '🔁 Loop: OFF';
}

function updateStatusUI() {
  const pill = document.getElementById('playerStatusPill');
  const btnPlay = document.getElementById('btnPlayPause');
  const btnFade = document.getElementById('btnFadePause');

  if (!currentCueId) {
    pill.className = 'status-pill'; pill.textContent = 'DECK A • STANDBY'; document.body.classList.remove('on-air'); document.title = 'StageCue Pro';
    btnPlay.classList.remove('is-playing'); btnPlay.textContent = '▶ PUTAR LAGU UTAMA (SPASI)';
    return;
  }

  const isPlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;
  const curTime = getCurrentPlaybackTime();
  document.body.classList.toggle('on-air', isPlaying);
  if (isPlaying) autoSegStart();
  document.title = (isPlaying ? '● ' : '') + (cuesMap.get(currentCueId)?.title || 'StageCue Pro');

  if (isPlaying) {
    pill.className = 'status-pill playing';
    pill.textContent = isCurrentYouTube() ? '● ON AIR (YOUTUBE)' : '● ON AIR — SEDANG DIPUTAR';
    btnPlay.classList.add('is-playing'); btnPlay.classList.remove('awaiting');
    btnPlay.textContent = '❚❚ PAUSE INSTAN (SPASI)';
    btnFade.textContent = '🔉 Fade Pause (F)';
  } else {
    pill.className = 'status-pill paused';
    pill.textContent = curTime > 0.5 ? '❚❚ DIJEDA (SIAP LANJUT)' : 'SIAP DIPUTAR';
    btnPlay.classList.remove('is-playing');
    btnPlay.textContent = curTime > 0.5 ? '▶ LANJUTKAN (SPASI)' : '▶ PUTAR LAGU UTAMA (SPASI)';
    btnFade.textContent = '🔊 Fade Putar (F)';
  }
  renderCueList();
}

function updateTimeUI(cur, dur) {
  const rem = Math.max(0, dur - cur);
  const isPlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;

  if (!isScrubbing) document.getElementById('scrubber').value = cur;
  document.getElementById('timeElapsed').textContent = formatTime(cur);
  const remEl = document.getElementById('timeRemaining');
  remEl.textContent = `-${formatTime(rem)}`;
  remEl.classList.toggle('ending-soon', isPlaying && dur > 5 && rem <= 15);

  const alertBox = document.getElementById('approachingCueAlert');
  if (currentCueId && isPlaying) {
    const c = cuesMap.get(currentCueId);
    const upcoming = (c?.cuePoints || []).find(cp => cp.time - cur > 0.2 && cp.time - cur <= 4.2);
    if (upcoming) {
      alertBox.style.display = 'block';
      alertBox.textContent = `${upcoming.stop ? '⏹ BERHENTI OTOMATIS' : upcoming.pause ? '⏸ JEDA OTOMATIS' : '⏳ BERSIAP'}: "${upcoming.label}" dalam ${Math.ceil(upcoming.time - cur)} detik!`;
    } else {
      alertBox.style.display = 'none';
    }
  } else {
    alertBox.style.display = 'none';
  }
}

function handleCueEnded() {
  const c = cuesMap.get(currentCueId);
  if (c) { c.isPlayed = true; saveCueMetadata(c); updateHeaderStats(); }
  const idx = mainOrder.indexOf(currentCueId);
  if (c && c.autoNext && idx >= 0 && idx + 1 < mainOrder.length) {
    loadCue(mainOrder[idx + 1], true);
  } else {
    if (!isCurrentYouTube()) media.currentTime = c?.startAt || 0;
    else if (ytPlayer && ytReady) { ytPlayer.seekTo(c?.startAt || 0, true); ytPlayer.pauseVideo(); ytState = 2; }
    updateStatusUI();
    showToast(`"${c?.title}" selesai diputar.`, 'success');
    if (autoReady && idx >= 0 && idx + 1 < mainOrder.length) {
      const endedId = c?.id, nid = mainOrder[idx + 1];
      setTimeout(() => {
        const nc = cuesMap.get(nid), live = isCurrentYouTube() ? ytState === 1 : !media.paused;
        if (currentCueId === endedId && !live && nc && (nc.sourceType === 'youtube' || nc.objectUrl)) loadCue(nid, false);
      }, 700);
    }
  }
}

function updateUpNext() {
  const card = document.getElementById('upNextCard');
  if (!currentCueId || mainOrder.length === 0) { card.style.display = 'none'; return; }
  const idx = mainOrder.indexOf(currentCueId);
  if (idx >= 0 && idx + 1 < mainOrder.length) {
    const nextCue = cuesMap.get(mainOrder[idx + 1]);
    document.getElementById('upNextTitle').textContent = `#${String(idx + 2).padStart(2, '0')} — ${nextCue.title}`;
    const noteEl = document.getElementById('upNextNote');
    if (nextCue.teacherNote) { noteEl.style.display = 'block'; noteEl.textContent = `📌 ${nextCue.teacherNote}`; }
    else noteEl.style.display = 'none';
    card.style.display = 'flex';
  } else {
    card.style.display = 'none';
  }
}

media.addEventListener('play', updateStatusUI);
media.addEventListener('pause', updateStatusUI);
media.addEventListener('loadedmetadata', () => {
  if (isCurrentYouTube()) return;
  const dur = isFinite(media.duration) ? media.duration : 0;
  document.getElementById('scrubber').max = dur || 100;
  document.getElementById('timeTotal').textContent = ` / ${formatTime(dur)}`;
  if (currentCueId) {
    const c = cuesMap.get(currentCueId);
    if (c && !c.duration && dur > 0) { c.duration = dur; saveCueMetadata(c); renderCueList(); }
  }
  renderScrubberPins();
});
media.addEventListener('timeupdate', () => {
  if (!isCurrentYouTube()) updateTimeUI(media.currentTime || 0, isFinite(media.duration) ? media.duration : 0);
});
media.addEventListener('ended', () => { if (!isCurrentYouTube()) handleCueEnded(); });

document.getElementById('btnPlayPause').addEventListener('click', togglePlayPause);
document.getElementById('btnFadePause').addEventListener('click', toggleFadePauseResume);
document.getElementById('btnStop').addEventListener('click', stopPlayback);
document.getElementById('btnRewind').addEventListener('click', () => seekRelative(-5));
document.getElementById('btnForward').addEventListener('click', () => seekRelative(5));
document.getElementById('btnLoop').addEventListener('click', () => {
  isLooping = !isLooping;
  media.loop = isLooping;
  updateLoopBtn();
  showToast(isLooping ? 'Mode Loop AKTIF' : 'Mode Loop OFF');
});

const scrubberEl = document.getElementById('scrubber');
scrubberEl.addEventListener('pointerdown', () => { isScrubbing = true; });
scrubberEl.addEventListener('pointerup', () => { isScrubbing = false; });
scrubberEl.addEventListener('change', () => { isScrubbing = false; });
scrubberEl.addEventListener('input', (e) => seekAbsolute(parseFloat(e.target.value)));

document.getElementById('volumeSlider').addEventListener('input', (e) => {
  masterVolume = parseFloat(e.target.value);
  const pct = Math.round(masterVolume * 100);
  const badge = document.getElementById('volumeText');
  badge.textContent = `${pct}%`;
  badge.classList.toggle('boosted', pct > 100);
  applyEffectiveVolume();
});

function toggleDuck() {
  isDucked = !isDucked;
  const btn = document.getElementById('btnDuck');
  btn.classList.toggle('ducked', isDucked);
  btn.textContent = isDucked ? '🎤 Kembalikan Volume' : '🎤 MC Bicara 20% (D)';
  applyEffectiveVolume();
}
document.getElementById('btnDuck').addEventListener('click', toggleDuck);

document.getElementById('btnPlayNext').addEventListener('click', () => {
  const idx = mainOrder.indexOf(currentCueId);
  if (idx >= 0 && idx + 1 < mainOrder.length) loadCue(mainOrder[idx + 1], true);
});

document.getElementById('btnToggleVideo').addEventListener('click', () => {
  const wrap = document.getElementById('videoWrap');
  wrap.classList.toggle('visible');
  document.getElementById('btnToggleVideo').textContent = wrap.classList.contains('visible') ? '🎬 Tutup Video' : '🎬 Video Preview';
});
