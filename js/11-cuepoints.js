/* ===== 11-cuepoints.js: Penanda detik + titik mulai/jeda/berhenti otomatis ===== */
function addCuePointNow() {
  if (!currentCueId) return;
  const c = cuesMap.get(currentCueId);
  const input = document.getElementById('cpLabelInput');
  const label = input.value.trim() || 'Tanda';
  const nowTime = getCurrentPlaybackTime();
  if (!c.cuePoints) c.cuePoints = [];
  c.cuePoints.push({ time: nowTime, label });
  input.value = '';
  saveCueMetadata(c);
  renderCuePoints();
  showToast(`Ditandai di ${formatTime(nowTime)}: "${label}"`);
}

document.getElementById('btnAddCuePoint').addEventListener('click', addCuePointNow);
document.getElementById('cpLabelInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); addCuePointNow(); }
});


function getStopPoints(c) { return (c?.cuePoints || []).filter(p => p.stop).sort((a, b) => a.time - b.time); }
function stopBadge(c) {
  const s = getStopPoints(c), last = s[s.length - 1];
  const np = (c.cuePoints || []).filter(p => p.pause).length;
  return (np ? `<span class="badge badge-warn">⏸ ${np}</span>` : '') + (c.startAt ? `<span class="badge badge-autonext">▶ ${formatTime(c.startAt)}</span>` : '') +
    (last ? `<span class="badge badge-miss">⏹ ${formatTime(last.time)}</span>` : '') +
    (c.sourceType !== 'youtube' && !c.objectUrl ? '<span class="badge badge-miss">FILE BELUM ADA</span>' : '');
}
function agendaPill(id) {
  const it = agenda.find(a => agCueIds(a).includes(id));
  return it ? `<span class="cue-note-pill" style="color:var(--cyan-text);background:var(--cyan-bg)">🕒 ${escapeHtml(it.time || '#' + it.no)} ${escapeHtml(it.title)}${it.cueId2 === id ? ' (lagu 2)' : it.cueId3 === id ? ' (lagu 3)' : ''}</span>` : '';
}

// --- auto-stop di titik berhenti ---

function checkStopPoints() {
  if (!currentCueId || isLooping) return;
  const c = cuesMap.get(currentCueId), stops = (c?.cuePoints || []).filter(p => p.stop || p.pause).sort((a, b) => a.time - b.time);
  if (!stops.length) return;
  const yt = isCurrentYouTube();
  if (!(yt ? (ytState === 1 && ytPlayer && ytReady) : !media.paused)) return;
  const cur = getCurrentPlaybackTime();
  stops.forEach(p => { if (cur < p.time - 0.8) firedStops.delete(c.id + ':' + p.time); });
  const hit = stops.find(p => !firedStops.has(c.id + ':' + p.time) && cur >= p.time - 0.45 && cur < p.time + 2);
  if (!hit) return;
  firedStops.add(c.id + ':' + hit.time);
  const ls = getStopPoints(c); fireStop(hit, !!hit.stop && ls[ls.length - 1] === hit);
}
function fireStop(p, isFinal) {
  clearFade();
  const base = fadeMultiplier, remain = Math.max(0.15, p.time - getCurrentPlaybackTime());
  const steps = Math.max(4, Math.round(remain * 1000 / 50));
  let n = 0;
  fadeTimer = setInterval(() => {
    n++;
    fadeMultiplier = Math.max(0, base * (1 - n / steps));
    applyEffectiveVolume();
    if (n < steps) return;
    clearFade();
    if (isCurrentYouTube() && ytPlayer && ytReady) ytPlayer.pauseVideo();
    else { media.pause(); media.currentTime = p.time; }
    fadeMultiplier = 1; applyEffectiveVolume();
    const resumable = p.pause || !isFinal;
    showToast(resumable ? `⏸ Jeda di ${formatTime(p.time)}${p.label ? ' — ' + p.label : ''}. Klik ▶ LANJUTKAN untuk mulai.` : `⏹ Berhenti otomatis di ${formatTime(p.time)}${p.label ? ' — ' + p.label : ''}`, 'warn');
    if (resumable) $('btnPlayPause').classList.add('awaiting');
    if (isFinal) handleCueEnded();
  }, 50);
}
setInterval(checkStopPoints, 50);
media.addEventListener('loadedmetadata', () => {
  const c = cuesMap.get(currentCueId);
  if (c?.startAt && !isCurrentYouTube() && media.currentTime < c.startAt) media.currentTime = c.startAt;
});

function addPoint(kind) {
  const c = cuesMap.get(currentCueId); if (!c) return;
  const t = getCurrentPlaybackTime(), input = $('cpLabelInput'), label = input.value.trim();
  if (kind === 'start') c.startAt = t;
  else { c.cuePoints = c.cuePoints || []; c.cuePoints.push(kind === 'pause' ? { time: t, label: label || 'Jeda', pause: true } : { time: t, label: label || 'Berhenti', stop: true }); firedStops.add(c.id + ':' + t); }
  input.value = '';
  saveCueMetadata(c); renderCuePoints(); renderCueList(); renderAgenda();
  showToast(kind === 'start' ? `▶ Titik mulai: ${formatTime(t)}` : kind === 'pause' ? `⏸ Titik pause: ${formatTime(t)} — lagu jeda otomatis di sini` : `⏹ Titik berhenti otomatis: ${formatTime(t)}`);
}
$('btnAddStop').addEventListener('click', () => addPoint('stop'));
$('btnAddStart').addEventListener('click', () => addPoint('start'));
$('btnAddPause').addEventListener('click', () => addPoint('pause'));

function renderScrubberPins() {
  const layer = $('scrubberPins'); layer.innerHTML = '';
  if (!currentCueId) return;
  const c = cuesMap.get(currentCueId);
  const dur = isCurrentYouTube() ? (ytPlayer?.getDuration?.() || c.duration || 0) : (isFinite(media.duration) && media.duration > 0 ? media.duration : (c.duration || 0));
  if (!dur) return;
  const pts = (c.cuePoints || []).map(p => ({ ...p, k: p.stop ? 'stop' : p.pause ? 'pause' : '' }));
  if (c.startAt != null) pts.push({ time: c.startAt, label: 'Mulai', k: 'start', isStart: true });
  pts.forEach(cp => {
    const pin = document.createElement('div');
    pin.className = 'scrubber-pin ' + cp.k;
    pin.style.left = `${Math.max(0, Math.min(100, (cp.time / dur) * 100))}%`;
    pin.title = `${formatTime(cp.time)} — ${cp.label}`;
    pin.addEventListener('click', () => seekAbsolute(cp.time));
    layer.appendChild(pin);
  });
}
function renderCuePoints() {
  const list = $('cuePointsList'), c = cuesMap.get(currentCueId);
  renderScrubberPins();
  const pts = c ? (c.cuePoints || []) : [];
  if (!c || (!pts.length && c.startAt == null)) { list.innerHTML = '<span style="font-size:11px; color:var(--text-muted);">Belum ada penanda pada lagu ini.</span>'; return; }
  list.innerHTML = '';
  const mk = (cls, time, label, onDel) => {
    const chip = document.createElement('div');
    chip.className = 'cp-chip ' + cls;
    chip.innerHTML = `<span class="cp-time">${formatTime(time)}</span><span>${escapeHtml(label)}</span><span class="cp-del">×</span>`;
    chip.addEventListener('click', (e) => { if (e.target.classList.contains('cp-del')) { onDel(); saveCueMetadata(c); renderCuePoints(); renderCueList(); renderAgenda(); return; } seekAbsolute(time); });
    list.appendChild(chip);
  };
  if (c.startAt != null) mk('start', c.startAt, '▶ Mulai', () => { c.startAt = null; });
  pts.slice().sort((a, b) => a.time - b.time).forEach(cp => mk(cp.stop ? 'stop' : cp.pause ? 'pause' : '', cp.time, cp.stop ? '⏹ ' + cp.label : cp.pause ? '⏸ ' + cp.label : cp.label, () => { c.cuePoints.splice(c.cuePoints.indexOf(cp), 1); }));
}
