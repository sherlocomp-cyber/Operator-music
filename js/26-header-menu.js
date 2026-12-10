/* ===== 26-header-menu.js: menu "Lainnya" di header + aksi tambahan pindah ke menu di ponsel ===== */
(function initHeaderMenu() {
  const btn = $('btnMore'), menu = $('moreMenu'), extra = $('moreExtra');
  const wrap = btn.closest('.more-wrap'), actions = document.querySelector('.top-actions');

  const setOpen = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
  const toggle = () => setOpen(menu.hidden);

  btn.addEventListener('click', toggle);
  // tombol <button> di dalam header: Enter/Spasi dipakai pintasan global (putar/jeda), jadi aktifkan di sini saja
  wrap.addEventListener('keydown', (e) => {
    const b = e.target.closest('.btn');
    if (b && (e.key === 'Enter' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) b.click(); }
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('.btn')) setOpen(false); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !wrap.contains(e.target)) setOpen(false); });
  wrap.addEventListener('focusout', (e) => { if (!menu.hidden && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });
  // Esc: tutup menu dulu (fase capture) agar tidak ikut menutup dialog lain
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || menu.hidden) return;
    e.stopPropagation(); setOpen(false); btn.focus();
  }, true);

  // ponsel: aksi tambahan (+File, +YouTube, Edit, Acara) pindah ke menu agar header tetap satu baris.
  // Elemen dipindah (bukan disalin), jadi ID dan pendengar klik tetap utuh.
  const MOVABLE = ['btnAddFiles', 'btnOpenYT', 'btnToggleLock', 'btnMode', 'btnAgenda'];
  const place = (phone) => MOVABLE.forEach(id => {
    const el = $(id);
    if (phone) extra.appendChild(el);
    else actions.insertBefore(el, id === 'btnAgenda' ? wrap : $('btnEvent'));
  });
  const mq = window.matchMedia('(max-width: 700px)');
  place(mq.matches);
  mq.addEventListener('change', (e) => { setOpen(false); place(e.matches); });
})();
