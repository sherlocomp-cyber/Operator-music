/* ===== 17-agenda-timing.js: Rundown Acara: helper waktu, catatan perubahan, statistik, mulai/selesai segmen ===== */
// ===== v3.5: rundown fleksibel (jam aktual, catatan perubahan, total waktu) =====
const hm = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const hmss = (ms) => hm(ms) + ':' + String(new Date(ms).getSeconds()).padStart(2, '0');
const fmtDur = (m) => { m = Math.round(m || 0); return m >= 60 ? `${Math.floor(m / 60)} j ${m % 60} mnt` : `${m} mnt`; };
const tmin = (t) => { const m = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
function logAg(text) {
  agendaLog.push({ t: Date.now(), text });
  if (agendaLog.length > 300) agendaLog.shift();
  saveAgenda(); renderAgLog();
}
function renderAgLog() {
  const el = $('agLogList');
  el.innerHTML = agendaLog.length ? agendaLog.slice().reverse().map(l => `<div style="padding:7px 10px; background:var(--bg-app); border-radius:8px; font-size:12.5px;"><span style="font-family:monospace; color:var(--cyan); margin-right:8px;">${hmss(l.t)}</span>${escapeHtml(l.text)}</div>`).join('')
    : '<div class="info-box">Belum ada catatan. Mulai/selesai segmen, edit jam, geser jadwal, dan ganti lagu tercatat otomatis di sini.</div>';
}
function agStats() {
  if (!agenda.length) return null;
  const now = Date.now();
  const plan = agenda.reduce((s, a) => s + (+a.durationMin || 0), 0);
  const started = agenda.filter(a => a.actualStart), firstStart = agendaMeta.eventStart || (started.length ? Math.min(...started.map(a => a.actualStart)) : null), endT = agendaMeta.eventEnd || null;
  const done = agenda.filter(a => a.actualStart && a.actualEnd);
  const actDone = done.reduce((s, a) => s + (a.actualEnd - a.actualStart) / 60000, 0), planDone = done.reduce((s, a) => s + (+a.durationMin || 0), 0);
  const remain = endT ? 0 : agenda.filter(a => !a.done && !a.actualEnd).reduce((s, a) => s + (a.actualStart ? Math.max(0, (+a.durationMin || 0) - (now - a.actualStart) / 60000) : (+a.durationMin || 0)), 0);
  const running = firstStart ? ((endT || now) - firstStart) / 60000 : 0;
  const songs = agenda.reduce((s, a) => s + agCueIds(a).reduce((t, id) => t + (cuesMap.get(id)?.duration || 0), 0), 0) / 60;
  const timed = agenda.filter(a => tmin(a.time) !== null), range = timed.length ? `${timed[0].time}–${hm(new Date().setHours(0, tmin(timed[timed.length - 1].time) + (+timed[timed.length - 1].durationMin || 0), 0, 0))}` : '';
  return { plan, firstStart, endT, running, remain, songs, range, delta: actDone - planDone, doneCount: done.length, est: now + remain * 60000,
    headerText: endT ? `✅ Acara selesai • total ${fmtDur(running)}` : firstStart ? `⏱ ${fmtDur(running)} berjalan • sisa ±${fmtDur(remain)} • selesai ±${hm(now + remain * 60000)}` : `⏱ Rencana ${fmtDur(plan)}` };
}
function startSeg(i) {
  const a = agenda[i], now = Date.now();
  agenda.forEach(x => { if (x !== a && x.actualStart && !x.actualEnd) { x.actualEnd = now; x.done = true; logAg(`Selesai: "${x.title}" pukul ${hm(now)} (${Math.max(1, Math.round((now - x.actualStart) / 60000))} mnt${x.durationMin ? ', rencana ' + x.durationMin : ''})`); } });
  a.actualStart = now; a.actualEnd = null; a.done = false;
  const pm = tmin(a.time), dd = new Date(now);
  const diff = pm === null ? null : dd.getHours() * 60 + dd.getMinutes() - pm;
  logAg(`Mulai: "${a.title}" pukul ${hm(now)}${diff === null ? '' : diff === 0 ? ', tepat jadwal' : `, ${diff > 0 ? '+' : ''}${diff} mnt dari jadwal ${a.time}`}`);
}
function endSeg(i) {
  const a = agenda[i], now = Date.now(); a.actualEnd = now; a.done = true;
  logAg(`Selesai: "${a.title}" pukul ${hm(now)} (${Math.max(1, Math.round((now - a.actualStart) / 60000))} mnt${a.durationMin ? ', rencana ' + a.durationMin : ''})`);
}
// Lagu utama yang terhubung ke segmen mulai diputar -> segmen itu otomatis mulai,
// segmen sebelumnya yang masih berjalan otomatis selesai (diurus startSeg).
// Jika acara belum dimulai, hitungan acara ikut dimulai otomatis oleh lagu terhubung pertama.
function autoSegStart() {
  if (agendaMeta.eventEnd) return;
  const i = agenda.findIndex(a => currentCueId && agCueIds(a).includes(currentCueId) && !a.actualStart && !a.done);
  if (i < 0) return;
  if (!agendaMeta.eventStart) {
    agendaMeta.eventStart = Date.now();
    logAg(`ACARA DIMULAI otomatis pukul ${hmss(agendaMeta.eventStart)} (lagu "${cuesMap.get(currentCueId)?.title || ''}" diputar)`);
    updEventBtn();
    showToast('Acara dimulai otomatis. Waktu dicatat dari lagu pertama.');
  }
  startSeg(i); renderAgenda();
}
function shiftFrom(i) {
  const n = parseInt(prompt('Geser jam rencana mulai dari segmen ini sampai akhir. Berapa menit?\n(10 = mundur 10 menit, -5 = maju 5 menit)', '10'), 10);
  if (!n) return;
  let c = 0;
  for (let k = i; k < agenda.length; k++) {
    const a = agenda[k], m = tmin(a.time); if (a.actualStart || m === null) continue;
    const t = (((m + n) % 1440) + 1440) % 1440; a.time = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); c++;
  }
  logAg(`Jadwal digeser ${n > 0 ? '+' : ''}${n} mnt mulai dari "${agenda[i].title}" (${c} segmen)`);
}
