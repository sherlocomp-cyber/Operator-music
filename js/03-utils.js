/* ===== 03-utils.js: Helper umum: $, toast, format waktu, escapeHtml, tipe file ===== */
function showToast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  if (type === 'error') el.setAttribute('role', 'alert'); // galat dibacakan segera oleh pembaca layar
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; el.style.transition = '0.2s';
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[m]);
}

function generateId() { return 'cue_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7); }
function cleanBaseName(filename) { return filename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '); }
function getExt(filename) { const m = (filename || '').match(/\.([^.]+)$/); return m ? m[1].toUpperCase() : 'MEDIA'; }

function inferMimeFromName(name) {
  const ext = getExt(name).toLowerCase();
  const map = {
    mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac',
    ogg: 'audio/ogg', opus: 'audio/opus', flac: 'audio/flac',
    mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', '3gp': 'video/3gpp', mkv: 'video/x-matroska'
  };
  return map[ext] || '';
}

function isSupportedMediaName(name) {
  return /\.(mp3|mp4|m4a|wav|ogg|webm|mov|aac|flac|opus|3gp)$/i.test(name);
}

function isVideoFile(mime, name) {
  return (mime || '').toLowerCase().startsWith('video/') || /\.(mp4|mov|webm|mkv|avi|3gp)$/i.test(name || '');
}


const $ = (id) => document.getElementById(id);
