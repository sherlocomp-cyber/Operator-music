/* ===== 05-header-status.js: Header: simpan urutan, statistik (progres, ukuran, total durasi), jam digital ===== */
function saveOrders() {
  localStorage.setItem('stagecue_main_order_v3', JSON.stringify(mainOrder));
  localStorage.setItem('stagecue_bg_order_v3', JSON.stringify(bgOrder));
}

function updateHeaderStats() {
  let totalBytes = 0, playedCount = 0;
  cuesMap.forEach(c => { if (c.blob) totalBytes += c.blob.size; });
  mainOrder.forEach(id => { if (cuesMap.get(id)?.isPlayed) playedCount++; });

  const total = mainOrder.length;
  const pct = total > 0 ? Math.round((playedCount / total) * 100) : 0;
  const mb = (totalBytes / (1024 * 1024)).toFixed(1);

  document.getElementById('eventProgressText').textContent = `${playedCount} / ${total} selesai`;
  document.getElementById('eventProgressFill').style.width = `${pct}%`;
  document.getElementById('storageStatus').textContent = `${mb} MB • Offline Ready`;
  document.getElementById('cueCount').textContent = total;
  let totalDur = 0; mainOrder.forEach(id => { totalDur += cuesMap.get(id)?.duration || 0; });
  document.getElementById('totalDur').textContent = totalDur ? `⏱ ${formatTime(totalDur)} total` : '';
}

setInterval(() => {
  document.getElementById('liveClock').textContent = new Date().toLocaleTimeString('id-ID', { hour12: false });
}, 1000);
