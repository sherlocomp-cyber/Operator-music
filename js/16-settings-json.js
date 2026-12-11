/* ===== 16-settings-json.js: Simpan / muat pengaturan (JSON) ===== */
// --- simpan / muat JSON ---
function buildSettings() {
  return {
    app: 'StageCuePro', version: 2, exportedAt: new Date().toISOString(),
    event: { title: $('eventTitleInput').value }, volumes: { main: masterVolume, bg: bgMasterVolume },
    mainOrder, bgOrder, agenda, agendaMeta, agendaLog,
    cues: [...cuesMap.values()].map(c => ({ id: c.id, sourceType: c.sourceType, youtubeId: c.youtubeId, title: c.title, originalName: c.originalName, teacherNote: c.teacherNote || '', mimeType: c.mimeType || '', duration: c.duration || 0, autoNext: !!c.autoNext, isPlayed: !!c.isPlayed, inMain: !!c.inMain, inBacksound: !!c.inBacksound, cuePoints: c.cuePoints || [], startAt: c.startAt ?? null, vol: c.vol ?? null }))
  };
}
$('btnData').addEventListener('click', () => $('dataModal').classList.add('open'));
$('btnExportJson').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(buildSettings(), null, 1)], { type: 'application/json' }));
  a.download = 'stagecue-' + ($('eventTitleInput').value || 'acara').replace(/[^\w]+/g, '-') + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  showToast('Pengaturan disimpan ke file JSON.');
});
$('btnImportJson').addEventListener('click', () => $('jsonInput').click());
$('jsonInput').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { await importSettings(JSON.parse(await f.text())); } catch (err) { showToast('Gagal memuat: ' + err.message, 'error'); }
});
async function importSettings(d) {
  if (d.app !== 'StageCuePro' || !Array.isArray(d.cues)) throw new Error('bukan file pengaturan StageCue');
  if (!confirm(`Muat "${d.event?.title || 'pengaturan'}" (${d.cues.length} lagu)? Susunan rundown saat ini akan diganti. File yang sudah ada di perangkat ini dicocokkan lewat nama file.`)) return;
  stopPlayback(); bgMedia.pause(); activeBgId = null; currentCueId = null; resetConsoleUI();
  const idMap = {}, used = new Set();
  for (const o of d.cues) {
    const all = [...cuesMap.values()];
    const ex = o.sourceType === 'youtube' ? all.find(x => x.sourceType === 'youtube' && x.youtubeId === o.youtubeId && !used.has(x.id))
      : all.find(x => x.sourceType === 'local' && x.originalName === o.originalName && !used.has(x.id));
    const c = ex || { id: generateId(), sourceType: o.sourceType, youtubeId: o.youtubeId, originalName: o.originalName, mimeType: o.mimeType, duration: o.duration || 0 };
    used.add(c.id); idMap[o.id] = c.id;
    Object.assign(c, { title: o.title, teacherNote: o.teacherNote || '', autoNext: !!o.autoNext, isPlayed: !!o.isPlayed, inMain: !!o.inMain, inBacksound: !!o.inBacksound, cuePoints: o.cuePoints || [], startAt: o.startAt ?? null, vol: o.vol ?? null });
    if (!ex) cuesMap.set(c.id, c);
    await saveCueMetadata(c);
  }
  const mp = (ids) => (ids || []).map(i => idMap[i]).filter(Boolean);
  mainOrder = mp(d.mainOrder); bgOrder = mp(d.bgOrder);
  cuesMap.forEach((c, id) => { if (c.inMain && !mainOrder.includes(id)) mainOrder.push(id); if (c.inBacksound && !bgOrder.includes(id)) bgOrder.push(id); });
  agenda = (d.agenda || []).map(a => ({ ...a, cueId: a.cueId ? (idMap[a.cueId] || null) : null, cueId2: a.cueId2 ? (idMap[a.cueId2] || null) : null, cueId3: a.cueId3 ? (idMap[a.cueId3] || null) : null }));
  agendaMeta = d.agendaMeta || {}; agendaLog = d.agendaLog || [];
  if (d.event?.title) { $('eventTitleInput').value = d.event.title; localStorage.setItem('stagecue_event_title', d.event.title); }
  if (d.volumes) {
    $('volumeSlider').value = d.volumes.main ?? 1; $('volumeSlider').dispatchEvent(new Event('input'));
    $('bgVolumeSlider').value = d.volumes.bg ?? 0.65; $('bgVolumeSlider').dispatchEvent(new Event('input'));
  }
  saveOrders(); saveAgenda(); renderCueList(); renderBacksoundPads(); renderAgenda(); updateHeaderStats();
  closeModal('dataModal');
  const miss = [...cuesMap.values()].filter(c => c.sourceType === 'local' && !c.objectUrl).length;
  showToast(miss ? `Dimuat. ${miss} lagu belum ada filenya — tambahkan file/ZIP yang sama, otomatis terpasang.` : 'Pengaturan dimuat lengkap.', miss ? 'warn' : 'success');
}
