/* ===== 04-audio-engine.js: Web Audio (gain, visualizer) dan volume efektif Deck A/B ===== */
function isCurrentYouTube() {
  const c = cuesMap.get(currentCueId);
  return c && c.sourceType === 'youtube';
}

function setupVisualizerDOM() {
  const container = document.getElementById('visualizerBars');
  container.innerHTML = '';
  vizBars = [];
  for (let i = 0; i < 14; i++) {
    const b = document.createElement('div');
    b.className = 'v-bar';
    container.appendChild(b);
    vizBars.push(b);
  }
}

function initAudioEngine() {
  if (audioInitialized) {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    const source = audioCtx.createMediaElementSource(media);
    gainNode = audioCtx.createGain();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(gainNode);
    gainNode.connect(analyser);
    analyser.connect(audioCtx.destination);
    audioInitialized = true;
    applyEffectiveVolume();
    animateVisualizer();
  } catch (err) {
    console.warn('Web Audio fallback:', err);
  }
}

function animateVisualizer() {
  requestAnimationFrame(animateVisualizer);
  const activePlaying = isCurrentYouTube() ? (ytState === 1) : !media.paused;
  if (!activePlaying) {
    vizBars.forEach(b => { b.style.height = '3px'; b.style.background = 'var(--border-light)'; });
    return;
  }
  if (isCurrentYouTube() || !analyser) {
    vizBars.forEach((b, i) => {
      const h = Math.max(4, Math.round((Math.sin(Date.now() / 120 + i) * 0.5 + 0.5) * 18));
      b.style.height = h + 'px';
      b.style.background = '#f87171';
    });
    return;
  }
  const data = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(data);
  vizBars.forEach((b, idx) => {
    const val = data[idx + 1] || 0;
    const h = Math.max(3, Math.round((val / 255) * 20));
    b.style.height = h + 'px';
    b.style.background = h > 16 ? 'var(--amber)' : 'var(--green)';
  });
}

function applyEffectiveVolume() {
  applyBgVolume();
  const duckMult = isDucked ? 0.2 : 1.0;
  const target = Math.max(0, Math.min(1.5, masterVolume * duckMult * fadeMultiplier));
  if (isCurrentYouTube() && ytPlayer && ytReady) {
    ytPlayer.setVolume(Math.min(100, Math.round(target * 100)));
  }
  if (gainNode && audioCtx) {
    gainNode.gain.setTargetAtTime(target, audioCtx.currentTime, 0.02);
    media.volume = 1.0;
  } else {
    media.volume = Math.min(1, target);
  }
}

function applyBgVolume() {
  bgMedia.volume = Math.max(0, Math.min(1, bgMasterVolume * bgFadeMultiplier * (isDucked ? 0.2 : 1)));
}
