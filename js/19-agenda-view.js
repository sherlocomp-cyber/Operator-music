/* ===== 19-agenda-view.js: Rundown Acara: render tampilan, aksi per segmen, tab modal ===== */
$('agList').addEventListener('change', (e) => {
  const s = e.target.closest('select[data-i]'); if (s) linkCue(agenda[+s.dataset.i], s.value || null, true, +s.dataset.slot || 1);
  const k = e.target.closest('input[data-done]'); if (k) { agenda[+k.dataset.done].done = k.checked; saveAgenda(); renderAgenda(); }
});
$('agList').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-load]'); if (!b) return;
  const a = agenda[+b.dataset.load], cid = a && a[agSlotKey(+b.dataset.slot || 1)]; if (!cid) return;
  if (!mainOrder.includes(cid)) { closeModal('agendaModal'); toggleBacksoundPad(cid); return; }
  const live = isCurrentYouTube() ? ytState === 1 : !media.paused;
  if (live && !confirm('Lagu utama sedang berputar. Ganti sekarang?')) return;
  closeModal('agendaModal'); loadCue(cid, false);
});
$('agFilter').addEventListener('change', renderAgenda);

document.querySelectorAll('.agtab').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.agtab').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.agpane').forEach(p => p.classList.toggle('active', p.id === b.dataset.pane));
}));
$('btnAgenda').addEventListener('click', () => {
  renderAgenda();
  document.querySelector(`.agtab[data-pane="${agenda.length ? 'agView' : 'agImport'}"]`).click();
  $('agendaModal').classList.add('open');
});

setInterval(() => { if ($('agendaModal').classList.contains('open')) renderAgenda(); }, 30000);

function renderAgenda() {
  const box = $('agList'), f = $('agFilter').value;
  const missing = agenda.filter(a => a.needsMusic && (!a.cueId || !cuesMap.has(a.cueId))).length;
  $('agSummary').textContent = agenda.length ? `${agenda.length} segmen • ${agenda.filter(a => a.cueId && cuesMap.has(a.cueId)).length} sudah ada lagu • ${missing} perlu lagu` : '';
  $('agMeta').textContent = [agendaMeta.title, agendaMeta.date, agendaMeta.venue].filter(Boolean).join(' • ');
  const w = agendaMeta.warnings || [];
  $('agWarn').innerHTML = w.length ? `<div class="info-box is-warn">⚠️ Catatan dari AI:<br>${w.map(x => '• ' + escapeHtml(x)).join('<br>')}</div>` : '';
  const st = agStats();
  const em = agendaMeta;
  $('agEventInfo').innerHTML = !em.eventStart ? '<div class="info-box is-warn">⏳ <b>Acara belum dimulai.</b> Hitungan acara dan segmen otomatis mulai saat lagu yang sudah terhubung ke segmen diputar pertama kali. Untuk uji coba suara, putar lagu yang belum terhubung, atau tekan <b>↺ Reset Waktu Acara</b> setelahnya.</div>'
    : !em.eventEnd ? `<div class="info-box is-ok">▶ Acara berjalan sejak <b>${hm(em.eventStart)}</b>. Memutar lagu dari segmen otomatis mencatat jam mulainya.</div>`
    : `<div class="info-box">✅ Acara selesai pukul <b>${hm(em.eventEnd)}</b> • total <b>${fmtDur((em.eventEnd - em.eventStart) / 60000)}</b>.</div>`;
  $('agStats').innerHTML = st ? `<div class="ag-stats">
    <div class="ag-stat"><b>${fmtDur(st.plan)}</b><span>Total rencana${st.range ? ' • ' + st.range : ''}</span></div>
    <div class="ag-stat"><b>${st.firstStart ? fmtDur(st.running) : '—'}</b><span>${st.endT ? 'Total acara • ' + hm(st.firstStart) + '–' + hm(st.endT) : st.firstStart ? 'Berjalan sejak ' + hm(st.firstStart) : 'Acara belum dimulai'}</span></div>
    <div class="ag-stat"><b>${fmtDur(st.remain)}</b><span>Sisa${st.firstStart && !st.endT ? ' • selesai ±' + hm(st.est) : ''}</span></div>
    <div class="ag-stat"><b style="color:${st.delta > 2 ? 'var(--red-text)' : st.delta < -2 ? 'var(--green-text)' : 'inherit'}">${st.doneCount ? (st.delta > 0 ? '+' : '') + Math.round(st.delta) + ' mnt' : '—'}</b><span>Selisih vs rencana</span></div>
    <div class="ag-stat"><b>${fmtDur(st.songs)}</b><span>Total durasi lagu</span></div></div>` : '';
  if (!agenda.length) { box.innerHTML = '<div class="info-box">Belum ada rundown acara. Tambah segmen manual (＋ Segmen) atau buka tab “Impor dari AI”.</div>'; return; }
  let cur = agenda.findIndex(a => currentCueId && agCueIds(a).includes(currentCueId) && !a.done);
  if (cur < 0) cur = agenda.findIndex(a => a.actualStart && !a.actualEnd);
  const live = cur >= 0 && (agenda[cur].actualStart || (currentCueId && agCueIds(agenda[cur]).includes(currentCueId)));
  if (cur < 0) cur = agenda.findIndex(a => !a.done);
  const nxt = agenda.findIndex((a, k) => k > cur && !a.done);
  const ids = mainOrder.concat(bgOrder.filter(x => !mainOrder.includes(x))).filter(id => cuesMap.has(id));
  const optList = ids.map(id => `<option value="${id}">${mainOrder.includes(id) ? '' : '🎹 '}${escapeHtml(cuesMap.get(id).title)}</option>`).join('');
  const selHtml = (i, slot, cid, ph, off) => `<select class="form-control" data-i="${i}" data-slot="${slot}" aria-label="Lagu ${slot}"${off ? ' disabled' : ''}><option value="">${ph}</option>${cid ? optList.replace(`value="${cid}"`, `value="${cid}" selected`) : optList}</select>`;
  box.innerHTML = '';
  agenda.forEach((a, i) => {
    if (f === 'nomusic' && !(a.needsMusic && !a.cueId)) return;
    if (f === 'todo' && a.done) return;
    const c = a.cueId ? cuesMap.get(a.cueId) : null, ready = c && (c.sourceType === 'youtube' || c.objectUrl), sp = getStopPoints(c);
    const extra = [2, 3].map(n => { const x = a[agSlotKey(n)] ? cuesMap.get(a[agSlotKey(n)]) : null; return x ? { n, ready: x.sourceType === 'youtube' || x.objectUrl } : null; }).filter(Boolean);
    const multi = extra.length > 0;
    const badges = (c ? (ready ? '<span class="badge badge-autonext">🎵 siap</span>' : '<span class="badge badge-miss">file belum ada</span>') + (sp.length ? `<span class="badge badge-done">⏹ ${formatTime(sp[sp.length - 1].time)}</span>` : '<span class="badge badge-warn">belum ada titik berhenti</span>')
      : a.needsMusic ? '<span class="badge badge-miss">perlu lagu</span>' : '<span class="badge badge-done">tanpa musik</span>') + extra.map(x => `<span class="badge ${x.ready ? 'badge-autonext' : 'badge-miss'}">+ lagu ke-${x.n}${x.ready ? '' : ' (file belum ada)'}</span>`).join('') + (a.needsBacksound ? '<span class="badge badge-audio">🎹 pengiring</span>' : '');
    const label = i === cur ? (live ? 'SEKARANG' : 'BERIKUTNYA') : (live && i === nxt ? 'BERIKUTNYA' : '');
    const dur = a.actualStart && a.actualEnd ? Math.max(1, Math.round((a.actualEnd - a.actualStart) / 60000)) : null;
    const actual = a.actualStart ? `<div style="font-size:10.5px; color:var(--green-text); margin-top:3px;">▶ ${hm(a.actualStart)}${a.actualEnd ? ' → ' + hm(a.actualEnd) : ''}</div>` : '';
    const seg = !a.actualStart ? `<button class="btn" data-act="start" data-n="${i}" style="padding:6px 10px;">⏱ Mulai segmen</button>` : !a.actualEnd ? `<button class="btn btn-primary" data-act="end" data-n="${i}" style="padding:6px 10px;">✔ Selesaikan</button>` : `<button class="btn" data-act="reset" data-n="${i}" style="padding:6px 10px;">↺ Ulang</button>`;
    const el = document.createElement('div');
    el.className = 'ag-item' + (i === cur ? ' now' : '') + (a.done ? ' done' : '');
    el.innerHTML = `<div><div class="ag-time">${escapeHtml(a.time || '#' + a.no)}</div>${actual}</div>
      <div><div class="ag-title">${escapeHtml(a.title)} <span class="badge badge-audio">${escapeHtml(a.type)}</span>${badges}${label ? `<span class="badge badge-next">${label}</span>` : ''}</div>
        <div class="ag-sub">${[a.performer, a.pic && 'PJ: ' + a.pic, a.durationMin && 'rencana ' + a.durationMin + ' mnt', dur && `aktual ${dur} mnt${a.durationMin ? ' (' + (dur - a.durationMin >= 0 ? '+' : '') + (dur - a.durationMin) + ')' : ''}`].filter(Boolean).map(escapeHtml).join(' • ')}</div>
        ${a.musicNote ? `<div class="ag-music">🎵 ${escapeHtml(a.musicNote)}</div>` : ''}${a.notes ? `<div class="ag-sub">📌 ${escapeHtml(a.notes)}</div>` : ''}</div>
      <div class="ag-side">${selHtml(i, 1, a.cueId, '— hubungkan lagu —', false)}${selHtml(i, 2, a.cueId2, '— lagu ke-2 (opsional) —', !a.cueId)}${selHtml(i, 3, a.cueId3, '— lagu ke-3 (opsional) —', !a.cueId2)}
        <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
          <button class="btn btn-primary" data-load="${i}" data-slot="1" ${ready ? '' : 'disabled'} style="padding:6px 10px;">▶ Muat Lagu${multi ? ' 1' : ''}</button>${extra.map(x => `<button class="btn btn-primary" data-load="${i}" data-slot="${x.n}" ${x.ready ? '' : 'disabled'} style="padding:6px 10px;">▶ Muat Lagu ${x.n}</button>`).join('')}${seg}</div>
        <div style="display:flex; gap:4px;">
          <button class="btn-icon" data-act="up" data-n="${i}" title="Naik">▲</button><button class="btn-icon" data-act="down" data-n="${i}" title="Turun">▼</button>
          <button class="btn-icon" data-act="edit" data-n="${i}" title="Edit segmen">✏️</button><button class="btn-icon" data-act="shift" data-n="${i}" title="Geser jam dari segmen ini">⏩</button><button class="btn-icon" data-act="del" data-n="${i}" title="Hapus segmen">🗑</button>
          <label style="font-size:12px; display:flex; gap:4px; align-items:center; cursor:pointer; margin-left:6px;"><input type="checkbox" data-done="${i}" ${a.done ? 'checked' : ''}/> Selesai</label></div></div>`;
    box.appendChild(el);
  });
  if (!box.children.length) box.innerHTML = '<div class="info-box">Tidak ada segmen pada filter ini.</div>';
}
$('agList').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const i = +b.dataset.n, a = agenda[i]; if (!a) return;
  switch (b.dataset.act) {
    case 'start': if (!agendaMeta.eventStart) { if (!confirm('Acara belum dimulai. Mulai hitungan acara sekarang?')) return; startEvent(); } startSeg(i); break;
    case 'end': endSeg(i); break;
    case 'reset': a.actualStart = a.actualEnd = null; a.done = false; logAg(`Catatan waktu "${a.title}" direset`); break;
    case 'edit': openAgEdit(i); return;
    case 'shift': shiftFrom(i); break;
    case 'del': if (!confirm(`Hapus segmen "${a.title}"?`)) return; agenda.splice(i, 1); logAg(`Segmen dihapus: "${a.title}"`); syncOrderFromAgenda(); break;
    case 'up': case 'down': { const j = b.dataset.act === 'up' ? i - 1 : i + 1; if (j < 0 || j >= agenda.length) return; [agenda[i], agenda[j]] = [agenda[j], agenda[i]]; logAg(`Segmen "${a.title}" dipindah ke urutan ${j + 1}`); syncOrderFromAgenda(); break; }
  }
  saveAgenda(); renderAgenda(); renderCueList();
});
