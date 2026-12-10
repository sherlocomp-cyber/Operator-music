/* ===== 09-youtube.js: Lagu dari link YouTube (IFrame API, polling waktu, modal tambah) ===== */
function extractYouTubeId(url) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function ensureYouTubeAPI(callback) {
  if (window.YT && window.YT.Player) { callback(); return; }
  if (!ytApiRequested) {
    ytApiRequested = true;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.onerror = () => { ytApiRequested = false; document.getElementById('ytErrorBox').style.display = 'flex'; showToast('Gagal memuat YouTube. Cek koneksi internet.', 'error'); };
    document.head.appendChild(tag);
  }
  window.onYouTubeIframeAPIReady = () => callback();
}

function loadYouTubeCue(videoId, autoPlay) {
  pendingYtAutoPlay = autoPlay;
  document.getElementById('ytErrorBox').style.display = 'none';
  document.getElementById('ytExternalLink').href = `https://www.youtube.com/watch?v=${videoId}`;

  document.getElementById('videoWrap').classList.add('visible');
  document.getElementById('mainMedia').style.display = 'none';
  document.getElementById('ytPlayerWrap').style.display = 'block';
  document.getElementById('btnToggleVideo').textContent = '🎬 Tutup Video';

  ensureYouTubeAPI(() => {
    const activeCue = cuesMap.get(currentCueId);
    if (!activeCue || activeCue.sourceType !== 'youtube') return;
    const targetVid = activeCue.youtubeId;

    if (ytPlayer && ytReady) {
      if (pendingYtAutoPlay) ytPlayer.loadVideoById(targetVid);
      else ytPlayer.cueVideoById(targetVid);
      applyEffectiveVolume();
      return;
    }
    if (ytPlayer) return;

    ytPlayer = new YT.Player('ytPlayerMount', {
      videoId: targetVid,
      playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      events: {
        onReady: (e) => {
          ytReady = true;
          const curCue = cuesMap.get(currentCueId);
          if (!curCue || curCue.sourceType !== 'youtube') return;
          if (curCue.youtubeId !== targetVid) {
            if (pendingYtAutoPlay) e.target.loadVideoById(curCue.youtubeId);
            else e.target.cueVideoById(curCue.youtubeId);
          } else if (pendingYtAutoPlay) {
            e.target.playVideo();
          }
          applyEffectiveVolume();
        },
        onStateChange: (e) => {
          ytState = e.data;
          if (e.data === YT.PlayerState.PLAYING) {
            const dur = ytPlayer.getDuration() || 0;
            const c = cuesMap.get(currentCueId);
            if (c && dur > 0 && !c.duration) {
              c.duration = dur;
              saveCueMetadata(c);
              renderCueList();
            }
            document.getElementById('scrubber').max = dur || 100;
            document.getElementById('timeTotal').textContent = ` / ${formatTime(dur)}`;
            renderScrubberPins();
            { const _c = cuesMap.get(currentCueId); if (_c?.startAt && !ytStartDone && ytPlayer.getCurrentTime() < _c.startAt - 1) ytPlayer.seekTo(_c.startAt, true); ytStartDone = true; }
            startYtPolling();
          } else if (e.data === YT.PlayerState.PAUSED) {
            stopYtPolling();
          } else if (e.data === YT.PlayerState.ENDED) {
            stopYtPolling();
            if (isLooping) {
              ytPlayer.seekTo(0, true);
              ytPlayer.playVideo();
            } else {
              handleCueEnded();
            }
          }
          updateStatusUI();
        },
        onError: () => {
          document.getElementById('ytErrorBox').style.display = 'flex';
          showToast('YouTube gagal memutar video ini (terbatas embed/offline).', 'error');
        }
      }
    });
  });
}

function startYtPolling() {
  stopYtPolling();
  ytPollTimer = setInterval(() => {
    if (!ytPlayer || !ytReady || !isCurrentYouTube()) return;
    updateTimeUI(ytPlayer.getCurrentTime() || 0, ytPlayer.getDuration() || 0);
  }, 250);
}
function stopYtPolling() { if (ytPollTimer) { clearInterval(ytPollTimer); ytPollTimer = null; } }

document.getElementById('btnOpenYT').addEventListener('click', () => {
  document.getElementById('ytUrlInput').value = '';
  document.getElementById('ytTitleInput').value = '';
  document.getElementById('ytNoteInput').value = '';
  document.getElementById('ytModal').classList.add('open');
  setTimeout(() => document.getElementById('ytUrlInput').focus(), 60);
});

document.getElementById('btnSaveYT').addEventListener('click', async () => {
  const url = document.getElementById('ytUrlInput').value.trim();
  const videoId = extractYouTubeId(url);
  if (!videoId) { showToast('Link YouTube tidak valid.', 'error'); return; }

  let title = document.getElementById('ytTitleInput').value.trim();
  const note = document.getElementById('ytNoteInput').value.trim();
  document.getElementById('btnSaveYT').disabled = true;

  if (!title) {
    try {
      const res = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`);
      const data = await res.json();
      if (data && data.title) title = data.title;
    } catch (_) {}
    if (!title) title = `YouTube Video (${videoId})`;
  }

  const id = generateId();
  const cueObj = {
    id,
    sourceType: 'youtube',
    youtubeId: videoId,
    title,
    originalName: url,
    teacherNote: note,
    duration: 0,
    autoNext: false,
    isPlayed: false,
    inMain: true,
    inBacksound: false,
    cuePoints: []
  };

  try {
    await dbPutCue(cueObj);
  } catch (err) {
    // gagal simpan (mis. penyimpanan penuh): jangan masuk rundown, pulihkan tombol, beri tahu operator
    document.getElementById('btnSaveYT').disabled = false;
    showToast(`Gagal menyimpan link YouTube "${title}": ${err?.name === 'QuotaExceededError' || !err?.message ? 'penyimpanan penuh' : err.message}. Kosongkan ruang lalu coba lagi.`, 'error');
    return;
  }
  cuesMap.set(id, cueObj);
  mainOrder.push(id);
  saveOrders();

  document.getElementById('btnSaveYT').disabled = false;
  closeModal('ytModal');
  renderCueList();
  updateHeaderStats();
  showToast(`Link YouTube "${title}" ditambahkan!`);
});
