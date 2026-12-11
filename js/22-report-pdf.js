/* ===== 22-report-pdf.js: Laporan PDF (HTML siap cetak) ===== */
// ===== Laporan PDF (v3.3): rundown, lagu tiap segmen, waktu segmen & acara, catatan =====
function buildReportHtml() {
  const e = escapeHtml, now = Date.now();
  const title = ($('eventTitleInput').value || agendaMeta.title || 'Acara').trim();
  const mmss = (ms) => { const s = Math.round(Math.abs(ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const sign = (ms) => (ms > 0 ? '+' : ms < 0 ? '−' : '') + mmss(ms);
  const dLong = (ms) => new Date(ms).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const dShort = (ms) => new Date(ms).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' });
  const st = agStats(), em = agendaMeta;
  const hasFile = (c) => c.sourceType === 'youtube' || !!c.objectUrl;
  const pts = (c) => (c?.cuePoints || []).slice().sort((a, b) => a.time - b.time);
  const ptsTxt = (c) => pts(c).map(p => `${p.stop ? '⏹ Berhenti' : p.pause ? '⏸ Jeda' : '📍 Penanda'} ${formatTime(p.time)}${p.label ? ' – ' + e(p.label) : ''}`).join('<br>');
  const segByCue = {};
  agenda.forEach((a, i) => { agCueIds(a).forEach(id => (segByCue[id] = segByCue[id] || []).push(`#${a.no ?? i + 1} ${a.title}`)); });

  // --- ringkasan ---
  const need = agenda.filter(a => a.needsMusic), linked = need.filter(a => a.cueId && cuesMap.has(a.cueId));
  const noFile = linked.filter(a => !hasFile(cuesMap.get(a.cueId))).length;
  const noStop = linked.filter(a => !getStopPoints(cuesMap.get(a.cueId)).length).length;
  const segDone = agenda.filter(a => a.actualStart && a.actualEnd), segRun = agenda.filter(a => a.actualStart && !a.actualEnd);
  const over = segDone.filter(a => +a.durationMin && (a.actualEnd - a.actualStart) > a.durationMin * 60000 + 30000).length;
  const evTotal = em.eventStart ? (em.eventEnd || now) - em.eventStart : null;
  const planMin = agenda.reduce((s, a) => s + (+a.durationMin || 0), 0);
  const stats = [
    ['Mulai acara (aktual)', em.eventStart ? hmss(em.eventStart) : 'Belum dimulai'],
    ['Selesai acara (aktual)', em.eventEnd ? hmss(em.eventEnd) : (em.eventStart ? 'Masih berjalan' : '-')],
    ['Total durasi acara', evTotal !== null ? mmss(evTotal) + (em.eventEnd ? '' : ' (sementara)') : '-'],
    ['Total rencana segmen', planMin ? fmtDur(planMin) : '-'],
    ['Rentang jam rencana', st?.range || '-'],
    ['Selisih segmen selesai vs rencana', segDone.length ? sign(st.delta * 60000) : '-'],
    ['Segmen', `${agenda.length} total • ${segDone.length} selesai • ${segRun.length} berjalan`],
    ['Segmen melebihi rencana (>30 dtk)', segDone.length ? String(over) : '-'],
    ['Segmen pakai musik', `${need.length} • ${linked.length} terhubung • ${need.length - linked.length} perlu lagu`],
    ['Lagu: file belum ada / tanpa titik berhenti', `${noFile} / ${noStop}`],
    ['Total durasi lagu terhubung', st && st.songs ? fmtDur(st.songs) : '-'],
    ['Lagu utama / pengiring', `${mainOrder.length} / ${bgOrder.length}`]
  ];

  // --- tabel segmen ---
  const segRows = agenda.map((a, i) => {
    const c = a.cueId ? cuesMap.get(a.cueId) : null;
    const song2 = [2, 3].map(n => { const x = a[agSlotKey(n)] ? cuesMap.get(a[agSlotKey(n)]) : null; return x ? `<div class="sm" dir="auto">➕ Lagu ke-${n}: <b>${e(x.title)}</b> • ${x.duration ? formatTime(x.duration) : '-'}${hasFile(x) ? '' : ' • <span class="bad">file belum ada</span>'}</div>` : ''; }).join('');
    const planMs = (+a.durationMin || 0) * 60000;
    const act = a.actualStart ? (a.actualEnd || now) - a.actualStart : null;
    const status = a.actualStart ? (a.actualEnd ? 'Selesai' : 'Berjalan') : (a.done ? 'Ditandai selesai' : 'Belum');
    const pm = tmin(a.time); let startNote = '';
    if (a.actualStart && pm !== null) { const d = new Date(a.actualStart), df = d.getHours() * 60 + d.getMinutes() - pm; startNote = `<div class="sm ${df > 0 ? 'bad' : 'ok'}">${df === 0 ? 'tepat jadwal' : (df > 0 ? '+' : '−') + Math.abs(df) + ' mnt dari jadwal'}</div>`; }
    let diff = '-';
    if (act !== null && planMs) { const dd = act - planMs; diff = a.actualEnd ? `<span class="${dd > 30000 ? 'bad' : 'ok'}">${sign(dd)}</span>` : '<span class="mut">berjalan</span>'; }
    const song = !a.needsMusic ? '<span class="mut">tanpa musik</span>'
      : !c ? '<b class="bad">Belum ada lagu</b>' + (a.songHint ? `<div class="sm">Petunjuk: ${e(a.songHint)}</div>` : '')
      : `<b dir="auto">${e(c.title)}</b><div class="sm">${c.sourceType === 'youtube' ? 'YouTube' : e(c.originalName || '')} • ${c.duration ? formatTime(c.duration) : '-'}${c.startAt ? ' • mulai ' + formatTime(c.startAt) : ''}${hasFile(c) ? '' : ' • <span class="bad">file belum ada</span>'}</div>` + (ptsTxt(c) ? `<div class="sm">${ptsTxt(c)}</div>` : '<div class="sm warn">belum ada titik berhenti</div>');
    return `<tr class="${a.actualStart && !a.actualEnd ? 'run' : ''}"><td class="c">${e(a.no ?? i + 1)}</td><td class="c">${e(a.time || '-')}</td>
      <td><b dir="auto">${e(a.title)}</b> <span class="tag">${e(a.type || '')}</span><div class="sm">${[a.performer, a.pic && 'PJ: ' + a.pic].filter(Boolean).map(e).join(' • ')}</div>${a.musicNote ? `<div class="sm">🎵 ${e(a.musicNote)}</div>` : ''}${a.notes ? `<div class="sm">📌 ${e(a.notes)}</div>` : ''}</td>
      <td>${song}${song2}</td><td class="c">${a.durationMin ? a.durationMin + ' mnt' : '-'}</td>
      <td class="c">${a.actualStart ? hmss(a.actualStart) + startNote : '-'}</td><td class="c">${a.actualEnd ? hmss(a.actualEnd) : '-'}</td>
      <td class="c"><b>${act !== null ? mmss(act) : '-'}</b></td><td class="c">${diff}</td><td class="c">${status}</td></tr>`;
  }).join('');

  // --- tabel lagu ---
  const songRows = (ids, withPlayed) => ids.map(id => cuesMap.get(id)).filter(Boolean).map((c, i) => `<tr><td class="c">${i + 1}</td>
      <td><b dir="auto">${e(c.title)}</b>${c.teacherNote ? `<div class="sm">📌 ${e(c.teacherNote)}</div>` : ''}</td>
      <td class="sm">${c.sourceType === 'youtube' ? 'YouTube' : e(c.originalName || '')}</td><td class="c">${c.duration ? formatTime(c.duration) : '-'}</td><td class="c">${c.startAt ? formatTime(c.startAt) : '-'}</td>
      <td class="sm">${ptsTxt(c) || '-'}</td><td class="sm">${(segByCue[c.id] || []).map(e).join('<br>') || '<span class="mut">belum terhubung</span>'}</td>
      <td class="c">${hasFile(c) ? '<span class="ok">siap</span>' : '<span class="bad">file belum ada</span>'}${withPlayed ? '<br>' + (c.isPlayed ? 'sudah diputar' : 'belum diputar') : ''}</td></tr>`).join('');
  const songHead = '<thead><tr><th style="width:4%">No</th><th style="width:20%">Judul</th><th style="width:15%">File / sumber</th><th style="width:6%">Durasi</th><th style="width:6%">Mulai dari</th><th style="width:19%">Titik berhenti / jeda / penanda</th><th style="width:20%">Segmen rundown acara</th><th style="width:10%">Status</th></tr></thead>';

  const warns = (em.warnings || []).filter(Boolean);
  const logRows = agendaLog.map(l => `<tr><td class="c" style="width:14%">${dShort(l.t)} ${hmss(l.t)}</td><td>${e(l.text)}</td></tr>`).join('');
  const evTitle = [em.title, em.date, em.venue].filter(Boolean).map(e).join(' • ');

  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Laporan - ${e(title)} - ${new Date(now).toISOString().slice(0, 10)}</title><style>
@page { size: A4 landscape; margin: 10mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font: 11px/1.4 'Segoe UI', Roboto, Arial, sans-serif; color: #111; margin: 0; padding: 12px; background: #fff; }
h1 { font-size: 21px; margin: 0 0 2px; color: #1e3a8a; } h2 { font-size: 14px; margin: 18px 0 6px; padding-bottom: 3px; border-bottom: 2px solid #1d4ed8; color: #1e3a8a; break-after: avoid; }
.meta { color: #475569; font-size: 11.5px; } .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px; }
.stat { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; break-inside: avoid; } .stat .l { font-size: 9px; color: #475569; text-transform: uppercase; letter-spacing: .3px; } .stat .v { font-size: 13px; font-weight: 700; margin-top: 1px; }
table { width: 100%; border-collapse: collapse; font-size: 10px; } th { background: #1e3a8a; color: #fff; text-align: left; padding: 4px 5px; font-size: 9.5px; } td { border-bottom: 1px solid #d6dde8; padding: 4px 5px; vertical-align: top; }
tr { break-inside: avoid; } thead { display: table-header-group; } tr.run td { background: #ecfdf5; }
.c { text-align: center; } .sm { font-size: 9px; color: #475569; margin-top: 1px; } .bad { color: #b91c1c; } .warn { color: #b45309; } .ok { color: #047857; } .mut { color: #64748b; }
.tag { font-size: 8.5px; background: #e2e8f0; border-radius: 3px; padding: 0 4px; text-transform: uppercase; } .warnbox { border: 1px solid #f59e0b; background: #fffbeb; border-radius: 6px; padding: 6px 10px; }
.bar { position: sticky; top: 0; background: #fff; padding: 8px 0 10px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; } .bar button { padding: 9px 14px; font-size: 13px; font-weight: 700; border: 0; border-radius: 8px; background: #1d4ed8; color: #fff; cursor: pointer; } .bar span { color: #475569; font-size: 12px; }
.foot { margin-top: 14px; font-size: 9px; color: #64748b; } @media print { .bar { display: none; } body { padding: 0; } }
</style></head><body onload="setTimeout(function(){ window.print(); }, 700)">
<div class="bar"><button onclick="window.print()">🖨 Cetak / Simpan sebagai PDF</button><span>Pada jendela cetak pilih tujuan <b>Simpan sebagai PDF</b>, orientasi lanskap.</span></div>
<h1 dir="auto">${e(title)}</h1><div class="meta">${evTitle ? evTitle + '<br>' : ''}Laporan dibuat ${dLong(now)}, pukul ${hmss(now)} • StageCue Pro</div>
<h2>Ringkasan Waktu &amp; Kesiapan</h2><div class="stats">${stats.map(s => `<div class="stat"><div class="l">${e(s[0])}</div><div class="v">${e(s[1])}</div></div>`).join('')}</div>
${warns.length ? `<h2>Peringatan dari Rundown</h2><div class="warnbox"><ul style="margin:0; padding-left:18px;">${warns.map(w => `<li>${e(typeof w === 'string' ? w : JSON.stringify(w))}</li>`).join('')}</ul></div>` : ''}
<h2>Rundown Acara, Lagu &amp; Waktu Tiap Segmen</h2>
${agenda.length ? `<table><thead><tr><th style="width:3%">No</th><th style="width:5%">Jam rencana</th><th style="width:20%">Segmen</th><th style="width:25%">Lagu</th><th style="width:5%">Rencana</th><th style="width:8%">Mulai aktual</th><th style="width:6%">Selesai aktual</th><th style="width:7%">Durasi aktual (mnt:dtk)</th><th style="width:7%">Selisih</th><th style="width:6%">Status</th></tr></thead><tbody>${segRows}</tbody></table>` : '<div class="info">Belum ada rundown acara.</div>'}
<h2>Daftar Lagu Rundown Utama (urutan putar)</h2>
${mainOrder.length ? `<table>${songHead}<tbody>${songRows(mainOrder, true)}</tbody></table>` : '<div class="mut">Belum ada lagu di rundown utama.</div>'}
${bgOrder.length ? `<h2>Lagu Pengiring (Backsound)</h2><table>${songHead}<tbody>${songRows(bgOrder, false)}</tbody></table>` : ''}
${agendaLog.length ? `<h2>Catatan Perubahan &amp; Kejadian (${agendaLog.length})</h2><table><thead><tr><th>Waktu</th><th>Catatan</th></tr></thead><tbody>${logRows}</tbody></table>` : ''}
<div class="foot">Jam rencana hanyalah perkiraan; waktu aktual dicatat otomatis dari pemutaran lagu atau tombol segmen. Dokumen ini dibuat otomatis oleh StageCue Pro.</div>
</body></html>`;
}
function exportReportPdf() {
  let html;
  try { html = buildReportHtml(); } catch (err) { console.error(err); return showToast('Gagal menyusun laporan: ' + err.message, 'error'); }
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const w = window.open(url, '_blank');
  if (!w) {
    const a = document.createElement('a'); a.href = url;
    a.download = 'laporan-' + ($('eventTitleInput').value || 'acara').trim().replace(/[^\w]+/g, '-') + '.html';
    document.body.appendChild(a); a.click(); a.remove();
    showToast('Pop-up diblokir. Laporan diunduh sebagai file HTML: buka lalu cetak ke PDF.', 'warn');
  } else showToast('Laporan dibuka. Pilih "Simpan sebagai PDF" di jendela cetak.');
  setTimeout(() => URL.revokeObjectURL(url), 600000);
}
$('btnReportPdf').addEventListener('click', exportReportPdf);
$('btnAgPdf').addEventListener('click', exportReportPdf);
