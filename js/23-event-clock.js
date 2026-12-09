/* ===== 23-event-clock.js: Mulai / akhiri / reset waktu acara ===== */
// --- mulai/akhiri acara (manual) ---
function startEvent() {
  if (agendaMeta.eventStart && !agendaMeta.eventEnd) return;
  if (agendaMeta.eventEnd && !confirm('Acara sudah ditandai selesai. Mulai ulang hitungan waktu acara?')) return;
  agendaMeta.eventStart = Date.now(); agendaMeta.eventEnd = null;
  logAg(`ACARA DIMULAI pukul ${hmss(agendaMeta.eventStart)}`); renderAgenda(); updEventBtn();
  showToast('Acara dimulai. Waktu mulai dicatat.');
}
function endEvent() {
  if (!confirm('Akhiri acara sekarang? Waktu selesai dan total durasi akan dicatat.')) return;
  const now = Date.now();
  agenda.forEach(x => { if (x.actualStart && !x.actualEnd) { x.actualEnd = now; x.done = true; } });
  agendaMeta.eventEnd = now;
  logAg(`ACARA SELESAI pukul ${hmss(now)} — total ${fmtDur((now - agendaMeta.eventStart) / 60000)}`); renderAgenda(); updEventBtn();
}
function resetEvent() {
  if (!confirm('Reset waktu acara dan semua catatan jam aktual segmen? (Rundown, lagu, dan penanda tidak berubah.) Cocok setelah uji coba pagi hari.')) return;
  agendaMeta.eventStart = agendaMeta.eventEnd = null;
  agenda.forEach(a => { a.actualStart = a.actualEnd = null; a.done = false; });
  logAg('Waktu acara direset (uji coba dibersihkan)'); renderAgenda(); renderCueList(); updEventBtn();
}
function updEventBtn() {
  const b = $('btnEvent'), m = agendaMeta;
  if (!m.eventStart) { b.textContent = '▶ MULAI ACARA'; b.className = 'btn btn-primary'; }
  else if (!m.eventEnd) { b.textContent = '⏹ Akhiri • ' + fmtDur((Date.now() - m.eventStart) / 60000); b.className = 'btn btn-danger-outline'; }
  else { b.textContent = '✅ Selesai • ' + fmtDur((m.eventEnd - m.eventStart) / 60000); b.className = 'btn'; }
}
$('btnEvent').addEventListener('click', () => { if (!agendaMeta.eventStart || agendaMeta.eventEnd) startEvent(); else endEvent(); });
$('btnAgResetEvent').addEventListener('click', resetEvent);
updEventBtn();
renderAgLog();
setInterval(() => { const st = agStats(); $('schedDelta').textContent = st ? st.headerText : ''; updEventBtn(); }, 5000);
