/* ===== 99-main.js: Titik masuk: initApp() dan pemulihan lagu terakhir ===== */
async function initApp() {
  setupVisualizerDOM();
  const savedTitle = localStorage.getItem('stagecue_event_title');
  if (savedTitle) document.getElementById('eventTitleInput').value = savedTitle;
  const savedApiKey = localStorage.getItem('stagecue_gd_apikey');
  if (savedApiKey) document.getElementById('gdApiKeyInput').value = savedApiKey;

  await openDB();
  const all = await dbGetAllCues();
  all.forEach(c => {
    if (c.blob) c.objectUrl = URL.createObjectURL(c.blob);
    cuesMap.set(c.id, c);
  });

  const savedMain = JSON.parse(localStorage.getItem('stagecue_main_order_v3') || '[]');
  const savedBg = JSON.parse(localStorage.getItem('stagecue_bg_order_v3') || '[]');
  mainOrder = savedMain.filter(id => cuesMap.has(id));
  bgOrder = savedBg.filter(id => cuesMap.has(id));

  cuesMap.forEach((c, id) => {
    if (c.inMain && !mainOrder.includes(id)) mainOrder.push(id);
    if (c.inBacksound && !bgOrder.includes(id)) bgOrder.push(id);
  });

  saveOrders();
  renderCueList();
  renderBacksoundPads();
  updateHeaderStats();
  applyBgVolume();
}


initApp().then(() => {
  const id = localStorage.getItem('stagecue_last_cue'), c = cuesMap.get(id);
  if (c && c.sourceType === 'local' && c.objectUrl) loadCue(id, false);
});

// Offline: daftarkan service worker (sw.js) hanya di http/https; tidak di file:// maupun APK (Capacitor sudah memuat berkas lokal)
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.Capacitor) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* gagal daftar tidak boleh mengganggu aplikasi */ });
}
