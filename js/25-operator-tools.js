/* ===== 25-operator-tools.js: Alat operator (v3.3): auto-siap, volume per lagu, STOP darurat, layar penuh, tema gelap/cerah, wake lock, cek kesiapan ===== */
// ===== v3.3: praktis saat acara =====
let autoReady = localStorage.getItem('stagecue_autoready') !== '0';
const updAR = () => { $('btnAutoReady').textContent = '⏭ Auto-siap: ' + (autoReady ? 'ON' : 'OFF'); };
$('btnAutoReady').addEventListener('click', () => { autoReady = !autoReady; localStorage.setItem('stagecue_autoready', autoReady ? '1' : '0'); updAR(); showToast(autoReady ? 'Lagu berikutnya otomatis disiapkan setelah lagu selesai.' : 'Auto-siap dimatikan.'); });
updAR();

// volume diingat per lagu
function setMasterVol(v) {
  masterVolume = v; $('volumeSlider').value = v;
  const pct = Math.round(v * 100); $('volumeText').textContent = pct + '%'; $('volumeText').classList.toggle('boosted', pct > 100);
  applyEffectiveVolume();
}
let volT;
$('volumeSlider').addEventListener('input', () => {
  const c = cuesMap.get(currentCueId); if (!c) return;
  c.vol = masterVolume; clearTimeout(volT); volT = setTimeout(() => saveCueMetadata(c), 400);
});

// tombol darurat
function panicStop() {
  clearFade(); clearBgFade();
  const a = fadeMultiplier, b = bgFadeMultiplier; let n = 0;
  const t = setInterval(() => {
    n++; fadeMultiplier = Math.max(0, a * (1 - n / 16)); bgFadeMultiplier = Math.max(0, b * (1 - n / 16)); applyEffectiveVolume();
    if (n < 16) return;
    clearInterval(t);
    if (isCurrentYouTube() && ytPlayer && ytReady) ytPlayer.pauseVideo();
    media.pause(); bgMedia.pause(); bgMedia.currentTime = 0; activeBgId = null;
    fadeMultiplier = 1; bgFadeMultiplier = 1; applyEffectiveVolume(); renderBacksoundPads();
    showToast('🛑 Semua audio dihentikan.', 'warn');
  }, 50);
}
$('btnPanic').addEventListener('click', panicStop);
document.addEventListener('keydown', (e) => {
  if (e.shiftKey && e.code === 'KeyS' && !['TEXTAREA', 'SELECT', 'INPUT'].includes(document.activeElement.tagName)) { e.preventDefault(); panicStop(); }
});
$('btnFull').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else (document.documentElement.requestFullscreen?.() || Promise.reject()).catch(() => showToast('Layar penuh tidak didukung browser ini.', 'warn'));
});

// tema gelap/cerah (token di css/00-base.css; pilihan tersimpan di localStorage `stagecue_theme`)
(function initTheme() {
  const KEY = 'stagecue_theme';
  const apply = (t) => {
    if (t === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    const b = $('btnTheme');
    if (b) { b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false'); b.title = t === 'light' ? 'Ganti ke tema gelap' : 'Ganti ke tema cerah'; }
  };
  let cur = 'dark';
  try { cur = localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (_) {}
  const full = $('btnFull');
  if (full && !$('btnTheme')) {
    const b = document.createElement('button');
    b.className = 'btn'; b.id = 'btnTheme'; b.textContent = '🌓 Tema Gelap/Cerah';
    b.setAttribute('aria-label', 'Ganti tema gelap/cerah');
    full.insertAdjacentElement('afterend', b);
    b.addEventListener('click', () => {
      cur = cur === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(KEY, cur); } catch (_) {}
      apply(cur);
    });
  }
  apply(cur);
})();

// layar tetap menyala, status internet & baterai
let wakeLock = null, batt = null, lowWarned = false;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; updNet(); }); updNet(); } } catch (_) {}
}
document.addEventListener('pointerdown', keepAwake);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
function updNet() {
  const p = [navigator.onLine ? '🟢 Online' : '🔴 Offline'];
  if (batt) p.push((batt.charging ? '🔌 ' : '🔋 ') + Math.round(batt.level * 100) + '%');
  if (wakeLock) p.push('☀️ layar aktif');
  $('netStatus').textContent = p.join(' • ');
  if (batt && !batt.charging && batt.level < 0.2 && !lowWarned) { lowWarned = true; showToast('Baterai tinggal ' + Math.round(batt.level * 100) + '%. Colokkan charger!', 'error'); }
}
navigator.getBattery?.().then(b => { batt = b; b.addEventListener('levelchange', updNet); b.addEventListener('chargingchange', updNet); updNet(); }).catch(() => {});
window.addEventListener('online', updNet);
window.addEventListener('offline', () => { updNet(); if ([...cuesMap.values()].some(c => c.sourceType === 'youtube')) showToast('Internet terputus — lagu YouTube tidak bisa diputar.', 'error'); });
setInterval(updNet, 15000); updNet();


// cek kesiapan
async function runPreflight() {
  const rows = [], add = (l, t) => rows.push([l, t]);
  const all = [...cuesMap.values()], local = all.filter(c => c.sourceType === 'local'), yt = all.filter(c => c.sourceType === 'youtube');
  const miss = local.filter(c => !c.objectUrl);
  if (!all.length) add('err', 'Belum ada lagu sama sekali.');
  else if (miss.length) add('err', `${miss.length} lagu belum ada filenya: ${miss.slice(0, 4).map(c => c.title).join(', ')}${miss.length > 4 ? '…' : ''}`);
  else add('ok', `${local.length} file lokal siap (bisa offline)`);
  if (yt.length) add(navigator.onLine ? 'warn' : 'err', `${yt.length} lagu YouTube butuh internet saat acara${navigator.onLine ? '' : ' — SEKARANG OFFLINE'}`);
  if (local.some(c => c.objectUrl && !c.duration)) add('warn', 'Ada file yang durasinya tidak terbaca — coba putar sekali untuk memastikan.');
  const nostop = mainOrder.filter(id => cuesMap.get(id) && !getStopPoints(cuesMap.get(id)).length).length;
  if (mainOrder.length) add(nostop ? 'warn' : 'ok', nostop ? `${nostop} lagu belum punya titik berhenti (abaikan jika diputar sampai habis)` : 'Semua lagu utama punya titik berhenti');
  if (agenda.length) {
    const bad = agenda.filter(a => a.needsMusic && (!a.cueId || !cuesMap.has(a.cueId)));
    // lagu ke-2/ke-3 yang terhubung tapi sudah terhapus atau filenya belum ada
    const badExtra = agenda.filter(a => [a.cueId2, a.cueId3].some(id => id && (!cuesMap.has(id) || (cuesMap.get(id).sourceType === 'local' && !cuesMap.get(id).objectUrl))));
    if (badExtra.length) add('err', `${badExtra.length} segmen punya lagu ke-2/ke-3 yang hilang/filenya belum ada: ${badExtra.slice(0, 3).map(a => a.title).join(', ')}${badExtra.length > 3 ? '…' : ''}`);
    add(bad.length ? 'err' : 'ok', bad.length ? `${bad.length} segmen musik belum ada lagunya: ${bad.slice(0, 3).map(a => a.title).join(', ')}${bad.length > 3 ? '…' : ''}` : 'Semua segmen musik terhubung ke lagu');
  } else add('warn', 'Rundown acara belum diisi (opsional).');
  add(bgOrder.length ? 'ok' : 'warn', bgOrder.length ? `${bgOrder.length} lagu pengiring siap di Deck B` : 'Belum ada lagu pengiring di Deck B.');
  try {
    const e = await navigator.storage.estimate(), p = await navigator.storage.persisted?.();
    add(p ? 'ok' : 'warn', `Penyimpanan ${(e.usage / 1048576).toFixed(0)} MB terpakai • ${p ? 'permanen' : 'belum permanen — simpan JSON (💾) sebagai cadangan'}`);
  } catch (_) {}
  add(batt ? (batt.charging || batt.level > 0.3 ? 'ok' : 'warn') : 'warn', batt ? `Baterai ${Math.round(batt.level * 100)}%${batt.charging ? ' (mengisi)' : ''}` : 'Status baterai tidak terbaca — pastikan perangkat terisi/dicolok.');
  add('wakeLock' in navigator ? 'ok' : 'warn', 'wakeLock' in navigator ? 'Layar dijaga tetap menyala saat aplikasi dipakai' : 'Browser tidak bisa menjaga layar — atur waktu layar mati ke maksimal.');
  const worst = rows.some(r => r[0] === 'err') ? 'err' : rows.some(r => r[0] === 'warn') ? 'warn' : 'ok';
  $('ckVerdict').textContent = { err: '❌ Ada yang harus diperbaiki sebelum acara', warn: '⚠️ Hampir siap — periksa catatan di bawah', ok: '✅ Siap untuk acara!' }[worst];
  const col = { ok: 'var(--green)', warn: 'var(--amber)', err: 'var(--red)' }, ic = { ok: '✅', warn: '⚠️', err: '❌' };
  $('ckList').innerHTML = rows.map(([l, t]) => `<div style="padding:8px 10px; border-radius:8px; background:var(--bg-app); border-left:4px solid ${col[l]}; font-size:13px;">${ic[l]} ${escapeHtml(t)}</div>`).join('');
}
$('btnCheck').addEventListener('click', () => { $('checkModal').classList.add('open'); runPreflight(); });
$('btnCkRerun').addEventListener('click', runPreflight);
$('btnTestTone').addEventListener('click', () => {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain();
  g.gain.value = 0.12; o.frequency.value = 440; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 1);
  setTimeout(() => ac.close(), 1300);
});
