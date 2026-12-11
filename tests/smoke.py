#!/usr/bin/env python3
"""Tes asap StageCue Pro di Chromium headless.

Pakai:  pip install playwright && playwright install chromium
        python3 tests/smoke.py

Menguji versi sumber (index.html) DAN versi gabungan (hasil build.py):
  1. halaman dimuat tanpa error JS, fungsi inti tersedia
  2. impor rundown dari JSON (jalur "Impor dari AI") + render laporan PDF
  3. impor file audio nyata -> tampil di rundown -> diputar -> berhenti
  4. titik berhenti otomatis menghentikan lagu
Keluar dengan kode 1 jika ada yang gagal.
"""
import functools, http.server, json, math, os, shutil, struct, subprocess, sys, tempfile, threading, wave
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS = []


def check(label, cond, detail=''):
    print(('  ok   ' if cond else '  GAGAL'), label, detail if not cond else '')
    if not cond:
        FAILS.append(label)


def make_wav(path, seconds=4, freq=440, rate=22050):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(b''.join(struct.pack('<h', int(9000 * math.sin(2 * math.pi * freq * i / rate))) for i in range(rate * seconds)))


def run(browser, name, url, wav):
    print(f'[{name}]')
    ctx = browser.new_context()  # profil bersih -> IndexedDB kosong
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.goto(url)
    pg.wait_for_timeout(800)

    fns = ['renderCueList', 'renderAgenda', 'renderCuePoints', 'loadCue', 'buildReportHtml', 'checkStopPoints',
           'syncOrderFromAgenda', 'runPreflight', 'initApp', 'closeModal', 'saveCueMetadata', 'showToast']
    missing = [f for f in fns if pg.evaluate(f'typeof {f}') != 'function']
    check('fungsi inti tersedia', not missing, str(missing))
    check('JSZip tersedia', pg.evaluate('typeof JSZip') == 'function')

    # rundown dari JSON
    pg.evaluate('''() => {
      document.getElementById('btnAgenda').click();
      document.getElementById('agInput').value = JSON.stringify({event:{title:"Tes"},items:[
        {no:1,time:"08:00",duration_min:5,type:"mc",title:"Pembukaan",needs_music:false},
        {no:2,time:"08:05",duration_min:10,type:"performance",title:"Nada Tes",performer:"4B",needs_music:true,song_hint:"nada tes"}]});
      document.getElementById('btnAgApply').click();
    }''')
    pg.wait_for_timeout(300)
    check('impor rundown AI: 2 segmen', pg.evaluate('document.querySelectorAll("#agList .ag-item").length') == 2)
    check('laporan PDF tersusun', pg.evaluate('buildReportHtml().length') > 1000)
    pg.evaluate("closeModal('agendaModal')")

    # impor audio nyata
    pg.set_input_files('#fileInput', wav)
    pg.wait_for_timeout(1000)
    check('lagu muncul di rundown', pg.locator('.cue-card').count() == 1)
    dur = pg.evaluate('[...cuesMap.values()][0]?.duration || 0')
    check('durasi terbaca (~4 dtk)', 3 < dur < 5, str(dur))
    pg.evaluate('autoMatch(true)')  # sama dengan tombol "Cocokkan Lagu Otomatis"
    check('lagu cocok ke segmen lewat nama', pg.evaluate('agenda[1].cueId !== null'))

    # putar
    pg.locator('.btn-play-row').first.click()
    pg.wait_for_timeout(1500)
    check('lagu berputar (currentTime naik)', pg.evaluate('media.currentTime') > 0.5 and not pg.evaluate('media.paused'))
    check('status ON AIR', 'ON AIR' in pg.inner_text('#playerStatusPill'))
    check('segmen otomatis mulai', pg.evaluate('!!agenda[1].actualStart && !!agendaMeta.eventStart'))

    # titik berhenti di ~2 dtk
    pg.evaluate('''() => { const c = cuesMap.get(currentCueId); c.cuePoints = [{time: 2.5, label: 'tes', stop: true}]; }''')
    pg.wait_for_timeout(2600)
    check('titik berhenti menghentikan lagu', pg.evaluate('media.paused'))

    # persistensi: muat ulang, lagu harus tetap ada (IndexedDB)
    pg.reload(); pg.wait_for_timeout(1000)
    check('lagu bertahan setelah reload', pg.locator('.cue-card').count() == 1)

    # aksesibilitas: dialog, tombol tutup, toast
    a11y = pg.evaluate('''() => {
      const ms = [...document.querySelectorAll('.modal-backdrop')];
      const ok = m => { const d = m.querySelector('.modal'); const t = d && document.getElementById(d.getAttribute('aria-labelledby'));
        return d && d.getAttribute('role') === 'dialog' && d.getAttribute('aria-modal') === 'true' && t && t.textContent.trim()
          && m.querySelector('.modal-header .btn-icon[aria-label="Tutup"]'); };
      showToast('x', 'error');
      return { n: ms.length, bad: ms.filter(m => !ok(m)).map(m => m.id),
               live: document.getElementById('toastContainer').getAttribute('aria-live'),
               alert: !!document.querySelector('.toast.error[role="alert"]') };
    }''')
    check('semua modal punya role=dialog, judul, tombol Tutup berlabel', a11y['n'] >= 8 and not a11y['bad'], str(a11y['bad']))
    lbl = pg.evaluate('''() => [...document.querySelectorAll('.cue-card .btn-icon')].filter(b => !b.getAttribute('aria-label')).length''')
    check('tombol ikon kartu cue punya aria-label', pg.locator('.cue-card .btn-icon').count() >= 4 and lbl == 0, str(lbl))
    check('toast: aria-live + galat role=alert', a11y['live'] == 'polite' and a11y['alert'])

    # pintasan: Spasi ditahan tidak boleh berulang, dan diam saat modal terbuka
    paused = lambda: pg.evaluate('media.paused')
    pg.evaluate('() => { loadCue(mainOrder[0], false); stopPlayback(); }'); pg.wait_for_timeout(400)
    pg.keyboard.down('Space'); pg.wait_for_timeout(250)
    pg.keyboard.down('Space'); pg.wait_for_timeout(250)  # event kedua = key repeat
    check('Spasi ditahan tidak membalik putar/jeda', not paused())
    pg.keyboard.up('Space')
    pg.evaluate('stopPlayback()'); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('shortcutsModal').classList.add('open')")
    pg.keyboard.press('Space'); pg.wait_for_timeout(300)
    check('Spasi diabaikan saat modal terbuka', paused())
    pg.keyboard.press('Escape')
    check('Esc tetap menutup modal', pg.locator('.modal-backdrop.open').count() == 0)

    # penyimpanan penuh: transaksi dibatalkan -> harus ada pesan galat, bukan diam
    pg.evaluate('''() => { const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...a) { const r = put.apply(this, a); this.transaction.abort(); return r; }; }''')
    pg.set_input_files('#fileInput', wav); pg.wait_for_timeout(1200)
    check('gagal simpan memunculkan toast galat', pg.locator('.toast.error').filter(has_text='Gagal menyimpan').count() == 1)
    check('lagu yang gagal disimpan tidak masuk rundown', pg.locator('.cue-card').count() == 1)

    # YouTube: simpan gagal (penyimpanan masih dalam mode gagal) -> toast galat, tombol pulih, tidak masuk rundown
    pg.evaluate("document.getElementById('btnOpenYT').click()")
    pg.fill('#ytUrlInput', 'https://youtu.be/dQw4w9WgXcQ')
    pg.fill('#ytTitleInput', 'Tes YouTube')  # judul diisi: tanpa fetch ke internet
    n_before = pg.evaluate('cuesMap.size')
    pg.click('#btnSaveYT'); pg.wait_for_timeout(600)
    check('YouTube gagal simpan: toast galat', pg.locator('.toast.error').filter(has_text='Gagal menyimpan').count() >= 2)
    check('YouTube gagal simpan: tombol Simpan aktif lagi', pg.evaluate("!document.getElementById('btnSaveYT').disabled"))
    check('YouTube gagal simpan: tidak masuk rundown', pg.evaluate('cuesMap.size') == n_before)
    check('YouTube gagal simpan: modal tetap terbuka', pg.evaluate("document.getElementById('ytModal').classList.contains('open')"))
    pg.evaluate("closeModal('ytModal')")

    check('tanpa error JS', not errs, str(errs[:3]))
    ctx.close()


VISIBLE_JS = '''(sel) => { const e = document.querySelector(sel); if (!e) return false;
  const s = getComputedStyle(e); const b = e.getBoundingClientRect();
  return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0
    && b.left >= 0 && b.right <= innerWidth + 0.5 && b.top >= 0 && b.bottom <= innerHeight + 0.5; }'''


FONT_REF = ('Liberation Sans', 'Liberation Serif', 'Liberation Mono')   # metrik Arial: mirip Segoe UI/Helvetica
FONT_WIDE = ('DejaVu Sans', 'DejaVu Serif', 'DejaVu Sans Mono')           # font terlebar yang lazim: uji tekanan


def font_css(fonts):
    return (':root{--font-sans:"%s",sans-serif !important;--font-display:"%s",serif !important;--font-mono:"%s",monospace !important}' % fonts)


def run_layout(browser, name, url, wav, fonts=FONT_REF, strict=True):
    """Tata letak operasional: desktop 1440x900 dan ponsel 390x844, lagu sedang diputar.
    Hasil ukur bergantung pada font, jadi font dipaku. strict=True (font acuan): konsol harus muat tanpa bar.
    strict=False (font terlebar): hanya invarian, yaitu tak ada konsol menggulung tanpa bar yang membawa pad."""
    print(f'[tata letak - {name}]')
    css = font_css(fonts)

    def open_page(vp, mobile):
        ctx = browser.new_context(viewport=vp, has_touch=mobile, is_mobile=mobile)
        ctx.add_init_script('document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=%s;document.head.appendChild(s)})' % json.dumps(css))
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(600)
        pg.set_input_files('#fileInput', wav); pg.wait_for_timeout(900)
        pg.locator('.btn-play-row').first.click(); pg.wait_for_timeout(900)
        return ctx, pg, errs

    # --- desktop 1440x900 ---
    ctx, pg, errs = open_page({'width': 1440, 'height': 900}, False)
    m = pg.evaluate('''() => { const cb = document.querySelector('.console-body');
      return {sh: cb.scrollHeight, ch: cb.clientHeight, hh: document.querySelector('header').getBoundingClientRect().height}; }''')
    bar_on = pg.evaluate(VISIBLE_JS, '.live-bar')
    if strict:
        check('1440x900: Deck B muat tanpa menggulung konsol', m['sh'] <= m['ch'] + 1, f"isi {m['sh']} > area {m['ch']}")
    check('1440x900: konsol tidak menggulung tanpa bar kontrol cepat', m['sh'] <= m['ch'] + 1 or bar_on, f"isi {m['sh']} > area {m['ch']}, bar {bar_on}")
    check('1440x900: header satu baris (<= 80 px)', m['hh'] <= 80, f"{m['hh']} px")
    for sel in ('#btnAddFiles', '#btnOpenYT', '#btnEvent', '#btnPanic', '#btnAgenda', '#btnMore'):
        check(f'1440x900: {sel} terlihat di header', pg.evaluate(VISIBLE_JS, sel))

    if strict:
        check('1440x900: bar kontrol cepat tersembunyi saat konsol sudah muat', not bar_on)
    # 4 pengiring (maksimum pintasan 1-4): bila konsol tak muat, bar kontrol cepat (berisi pad) wajib tampil
    for _ in range(4):
        pg.set_input_files('#bgFileInput', wav); pg.wait_for_timeout(450)
    pg.wait_for_timeout(300)
    m4 = pg.evaluate('''() => { const cb = document.querySelector('.console-body'); const lb = document.querySelector('.live-bar');
      return {fits: cb.scrollHeight <= cb.clientHeight + 1, bar: getComputedStyle(lb).display !== 'none',
              pads: document.querySelectorAll('#lbPads .btn').length, pads4: document.querySelectorAll('#bgPadsGrid .bg-pad').length}; }''')
    check('1440x900 + 4 pengiring: muat, atau bar kontrol cepat tampil dengan padnya',
          m4['fits'] or (m4['bar'] and m4['pads'] == m4['pads4'] == 4), str(m4))
    pg.set_viewport_size({'width': 1440, 'height': 700}); pg.wait_for_timeout(300)
    check('1440x700: bar kontrol cepat tampil (konsol tak muat)', pg.evaluate(VISIBLE_JS, '.live-bar'))
    pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(300)

    # menu "Lainnya"
    more = pg.locator('#btnMore')
    check('menu Lainnya: awalnya tertutup', more.count() == 1 and more.get_attribute('aria-expanded') == 'false'
          and not pg.evaluate(VISIBLE_JS, '#moreMenu'))
    if more.count() == 1:
        more.click()
        check('menu Lainnya: terbuka (aria-expanded + terlihat)', more.get_attribute('aria-expanded') == 'true'
              and pg.evaluate(VISIBLE_JS, '#moreMenu'))
        ids = ['btnOpenGDrive', 'btnCheck', 'btnFull', 'btnTheme', 'btnData', 'btnCopyRundown', 'btnReportPdf', 'btnShortcuts', 'btnClearAll']
        inside = pg.evaluate('(ids) => ids.filter(i => !document.querySelector("#moreMenu #" + i))', ids)
        check('menu Lainnya: berisi aksi sekunder dengan ID lama', not inside, str(inside))
        unlabeled = pg.evaluate('''() => [...document.querySelectorAll('#moreMenu .btn')].filter(b => b.textContent.trim().replace(/[^\\p{L}]/gu, '').length < 3).map(b => b.id)''')
        check('menu Lainnya: tiap aksi punya label teks', not unlabeled, str(unlabeled))
        pg.keyboard.press('Escape')
        check('menu Lainnya: Esc menutup dan fokus kembali', more.get_attribute('aria-expanded') == 'false'
              and pg.evaluate("document.activeElement && document.activeElement.id") == 'btnMore')
        more.click(); pg.mouse.click(700, 500)
        check('menu Lainnya: klik di luar menutup', more.get_attribute('aria-expanded') == 'false')
        more.click(); pg.locator('#moreMenu #btnShortcuts').click(); pg.wait_for_timeout(200)
        check('menu Lainnya: memilih aksi menjalankannya lalu menutup menu',
              pg.evaluate("document.getElementById('shortcutsModal').classList.contains('open')")
              and more.get_attribute('aria-expanded') == 'false')
        pg.keyboard.press('Escape')
    check('1440x900: tanpa error JS', not errs, str(errs[:2]))
    ctx.close()

    # --- ponsel 390x844 ---
    ctx, pg, errs = open_page({'width': 390, 'height': 844}, True)
    m = pg.evaluate('''() => { const t = document.querySelector('.top-actions'), p = document.getElementById('playerStatusPill');
      return {sw: t.scrollWidth, cw: t.clientWidth, hh: document.querySelector('header').getBoundingClientRect().height,
              ph: p.getBoundingClientRect().height, pcut: p.scrollWidth > p.clientWidth + 1}; }''')
    check('390x844: aksi header tanpa geser horizontal', m['sw'] <= m['cw'] + 1, f"{m['sw']} > {m['cw']}")
    check('390x844: header <= 130 px', m['hh'] <= 130, f"{m['hh']} px")
    check('390x844: pil status satu baris dan tidak terpotong', m['ph'] <= 30 and not m['pcut'], f"tinggi {m['ph']}, terpotong {m['pcut']}")
    for sel in ('#btnEvent', '#btnPanic', '#btnMore'):
        check(f'390x844: {sel} terlihat di header', pg.evaluate(VISIBLE_JS, sel))
    in_menu = pg.evaluate('''() => ['btnAddFiles', 'btnOpenYT', 'btnAgenda', 'btnToggleLock'].filter(i => !document.querySelector('#moreMenu #' + i))''')
    check('390x844: aksi tambahan pindah ke menu Lainnya', not in_menu, str(in_menu))
    pg.tap('#btnMore'); pg.wait_for_timeout(200)
    mm = pg.evaluate("""() => { const m = document.getElementById('moreMenu').getBoundingClientRect(), l = document.querySelector('.live-bar').getBoundingClientRect();
      return {menuBottom: Math.round(m.bottom), barTop: Math.round(l.top)}; }""")
    check('390x844: menu Lainnya tidak tertutup bar kontrol cepat', mm['menuBottom'] <= mm['barTop'], str(mm))
    pg.keyboard.press('Escape')
    pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(300)
    back = pg.evaluate('''() => ['btnAddFiles', 'btnOpenYT', 'btnAgenda', 'btnToggleLock'].filter(i => !document.querySelector('.top-actions > #' + i))''')
    check('ponsel -> desktop: aksi kembali ke header', not back, str(back))
    check('390x844: tanpa error JS', not errs, str(errs[:2]))
    ctx.close()


def run_mode(browser, name, url, wav):
    """Mode Siapkan / Tampil: Tampil menyembunyikan kontrol persiapan dan mengunci rundown; kontrol live tetap."""
    print(f'[mode Tampil - {name}]')
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    ctx.add_init_script('document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=%s;document.head.appendChild(s)})' % json.dumps(font_css(FONT_REF)))
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(600)
    pg.set_input_files('#fileInput', wav); pg.wait_for_timeout(900)
    vis = lambda sel: pg.evaluate(VISIBLE_JS, sel)
    check('mode: tombol sakelar ada dan awalnya Siapkan',
          pg.locator('#btnMode').count() == 1 and pg.get_attribute('#btnMode', 'aria-pressed') == 'false'
          and pg.evaluate("!document.body.classList.contains('mode-show')"))
    check('mode Siapkan: tombol hapus lagu ada', pg.locator('.cue-card .btn-del').count() == 1)
    if pg.locator('#btnMode').count() == 1:
        pg.click('#btnMode'); pg.wait_for_timeout(200)
        check('mode Tampil: aktif (body.mode-show, aria-pressed)', pg.evaluate("document.body.classList.contains('mode-show')")
              and pg.get_attribute('#btnMode', 'aria-pressed') == 'true')
        for sel in ('#btnAddFiles', '#btnOpenYT', '#btnToggleLock', '.cuepoints-input-row', '#btnResetPlayed'):
            check(f'mode Tampil: {sel} tersembunyi', not pg.evaluate("(s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }", sel))
        check('mode Tampil: rundown terkunci (tanpa tombol hapus/edit)', pg.locator('.cue-card .btn-del').count() == 0
              and pg.locator('.cue-card .btn-edit').count() == 0)
        for sel in ('#btnPanic', '#btnEvent', '#btnPlayPause', '#btnFadePause', '#btnMore', '#btnMode', '.cue-card .btn-play-row'):
            check(f'mode Tampil: {sel} tetap terlihat', pg.evaluate(VISIBLE_JS, sel))
        pg.locator('.btn-play-row').first.click(); pg.wait_for_timeout(900)
        check('mode Tampil: lagu tetap bisa diputar', pg.evaluate('!media.paused'))
        pg.reload(); pg.wait_for_timeout(900)
        check('mode Tampil: bertahan setelah reload', pg.evaluate("document.body.classList.contains('mode-show')")
              and pg.evaluate("isLocked") is True)
        pg.click('#btnMode'); pg.wait_for_timeout(200)
        check('kembali ke Siapkan: kontrol persiapan muncul lagi', pg.evaluate(VISIBLE_JS, '#btnAddFiles')
              and pg.evaluate(VISIBLE_JS, '#btnToggleLock') and pg.evaluate("isLocked") is False
              and pg.locator('.cue-card .btn-del').count() == 1)
    check('mode: tanpa error JS', not errs, str(errs[:2]))
    ctx.close()

    # ponsel: sakelar mode ada di menu Lainnya
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    pg = ctx.new_page(); pg.goto(url); pg.wait_for_timeout(600)
    check('ponsel: sakelar mode ada di menu Lainnya', pg.locator('#moreMenu #btnMode').count() == 1)
    if pg.locator('#moreMenu #btnMode').count() == 1:
        pg.tap('#btnMore'); pg.tap('#btnMode'); pg.wait_for_timeout(200)
        pg.tap('#btnMore'); pg.wait_for_timeout(200)
        check('ponsel Tampil: sakelar mode tetap terlihat di menu (bisa kembali)', pg.evaluate(VISIBLE_JS, '#btnMode'))
        pg.tap('#btnMode'); pg.wait_for_timeout(200)
        check('ponsel: kembali ke Siapkan lewat menu', pg.evaluate("!document.body.classList.contains('mode-show')"))
    ctx.close()


def run_offline(browser, dist, tmp):
    """Service worker: setelah dikunjungi sekali lewat HTTP, aplikasi tetap terbuka saat offline."""
    print('[offline: service worker]')
    site = os.path.join(tmp, 'situs'); os.makedirs(site, exist_ok=True)
    shutil.copy(dist, os.path.join(site, 'index.html'))
    sw_src = os.path.join(ROOT, 'sw.js')
    if os.path.exists(sw_src):
        shutil.copy(sw_src, os.path.join(site, 'sw.js'))
    class Diam(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass
    handler = functools.partial(Diam, directory=site)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://localhost:{srv.server_address[1]}/'
    ctx = browser.new_context()
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    try:
        pg.goto(url); pg.wait_for_timeout(800)
        ready = pg.evaluate("""async () => { if (!('serviceWorker' in navigator)) return false;
          const r = await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 5000))]); return r; }""")
        check('service worker terdaftar dan aktif', ready)
        pg.wait_for_timeout(500)
        ctx.set_offline(True)
        try:
            pg.reload(); pg.wait_for_timeout(800)
            ok = pg.evaluate("typeof startPlayback !== 'undefined' || typeof loadCue === 'function'") and pg.locator('#btnMode').count() == 1
        except Exception as e:  # reload offline gagal tanpa SW
            ok = False
        check('offline: halaman terbuka dari cache setelah muat ulang', ok)
        ctx.set_offline(False)
        # online: harus mendapat versi terbaru dari server, bukan versi lama dari cache
        idx = os.path.join(site, 'index.html')
        html = open(idx, encoding='utf-8').read()
        old_title = pg.title()
        open(idx, 'w', encoding='utf-8').write(html.replace('<title>', '<title>VERSI-BARU ', 1))
        pg.reload(); pg.wait_for_timeout(800)
        check('online: muat ulang memberi versi terbaru (bukan cache lama)', pg.title().startswith('VERSI-BARU'), f'{old_title!r} -> {pg.title()!r}')
        check('offline: tanpa error JS', not errs, str(errs[:2]))
    finally:
        ctx.close(); srv.shutdown()


def run_pwa():
    """Manifest PWA: berkas ada, valid, ikon ada, dan index.html menautkannya."""
    print('[pwa: manifest]')
    mf = os.path.join(ROOT, 'manifest.webmanifest')
    ok = os.path.exists(mf)
    data = json.load(open(mf, encoding='utf-8')) if ok else {}
    check('manifest ada dan memuat nama, start_url, display standalone',
          ok and data.get('name') and data.get('short_name') and data.get('start_url') == './' and data.get('display') == 'standalone', str(data)[:80])
    icons = data.get('icons', []) if ok else []
    sizes = {i.get('sizes') for i in icons}
    check('manifest: ikon 192 dan 512 (termasuk maskable)', {'192x192', '512x512'} <= sizes
          and any('maskable' in i.get('purpose', '') for i in icons), str(sizes))
    check('manifest: berkas ikon ada', bool(icons) and all(os.path.exists(os.path.join(ROOT, i['src'])) for i in icons))
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    check('index.html menaut manifest dan theme-color', 'rel="manifest" href="manifest.webmanifest"' in html and 'name="theme-color"' in html)
    wf = open(os.path.join(ROOT, '.github', 'workflows', 'pages.yml'), encoding='utf-8').read()
    check('pages.yml menerbitkan manifest dan ikon', 'manifest.webmanifest' in wf and 'icons' in wf)


def run_two_songs(browser, name, url):
    """Satu segmen/kelas bisa punya dua lagu (cueId + cueId2 opsional; data lama tanpa cueId2 tetap valid)."""
    print(f'[dua lagu per segmen - {name}]')
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto(url); pg.wait_for_timeout(600)
    for vid, title in (('dQw4w9WgXcQ', 'Lagu Satu'), ('9bZkp7q19f0', 'Lagu Dua'), ('kJQP7kiw5Fk', 'Lagu Tiga')):
        pg.evaluate("document.getElementById('btnOpenYT').click()")
        pg.fill('#ytUrlInput', 'https://youtu.be/' + vid); pg.fill('#ytTitleInput', title)
        pg.click('#btnSaveYT'); pg.wait_for_timeout(500)
        pg.evaluate("closeModal('ytModal')")
    ids = pg.evaluate("Object.fromEntries([...cuesMap.values()].map(c => [c.title, c.id]))")
    pg.evaluate("""() => { cuesMap.get(%s).duration = 120; cuesMap.get(%s).duration = 90;
      agenda = [{id: 'ag1', no: 1, time: '08:00', title: 'Kelas 1A', type: 'tampil', needsMusic: true, durationMin: 5, cueId: null, done: false}];
      saveAgenda(); renderAgenda(); }""" % (json.dumps(ids['Lagu Dua']), json.dumps(ids['Lagu Tiga'])))
    pg.evaluate("document.getElementById('btnAgenda').click()"); pg.wait_for_timeout(300)
    two = pg.locator('select[data-i="0"][data-slot="2"]')
    check('segmen punya pilihan lagu ke-2', two.count() == 1)
    if two.count() == 1:
        check('lagu ke-2 nonaktif sebelum lagu ke-1 dipilih', two.is_disabled())
        pg.select_option('select[data-i="0"][data-slot="1"]', ids['Lagu Dua']); pg.wait_for_timeout(200)
        pg.select_option('select[data-i="0"][data-slot="2"]', ids['Lagu Tiga']); pg.wait_for_timeout(200)
    st = pg.evaluate("({a: agenda[0].cueId, b: agenda[0].cueId2, order: mainOrder.slice(0, 3)})")
    check('segmen menyimpan dua lagu', st['a'] == ids['Lagu Dua'] and st['b'] == ids['Lagu Tiga'], str(st))
    check('urutan rundown utama: lagu 1 lalu lagu 2 berdampingan di depan',
          st['order'] == [ids['Lagu Dua'], ids['Lagu Tiga'], ids['Lagu Satu']], str(st['order']))
    check('tombol Muat Lagu untuk kedua lagu', pg.locator('button[data-load="0"][data-slot="1"]').count() == 1
          and pg.locator('button[data-load="0"][data-slot="2"]').count() == 1)
    # lagu ke-3: aktif setelah lagu ke-2, urutan rapat, bisa dimuat, ikut laporan/impor
    check('lagu ke-3 nonaktif sebelum lagu ke-2 ada', pg.locator('select[data-i="0"][data-slot="3"]').count() == 1)
    pg.select_option('select[data-i="0"][data-slot="3"]', ids['Lagu Satu']); pg.wait_for_timeout(200)
    st3 = pg.evaluate("({a: agenda[0].cueId, b: agenda[0].cueId2, c: agenda[0].cueId3, order: mainOrder.slice(0, 3)})")
    check('segmen menyimpan tiga lagu', (st3['a'], st3['b'], st3['c']) == (ids['Lagu Dua'], ids['Lagu Tiga'], ids['Lagu Satu']), str(st3))
    check('urutan rundown utama: tiga lagu berdampingan', st3['order'] == [ids['Lagu Dua'], ids['Lagu Tiga'], ids['Lagu Satu']], str(st3['order']))
    check('tombol Muat Lagu 3', pg.locator('button[data-load="0"][data-slot="3"]').count() == 1)
    check('kartu lagu ke-3 menampilkan segmennya', '(lagu 3)' in pg.evaluate(f"agendaPill({json.dumps(ids['Lagu Satu'])})"))
    pg.select_option('select[data-i="0"][data-slot="3"]', ids['Lagu Tiga']); pg.wait_for_timeout(200)
    st3b = pg.evaluate("({b: agenda[0].cueId2, c: agenda[0].cueId3})")
    check('lagu yang sama tidak boleh dobel di segmen', st3b['b'] == ids['Lagu Tiga'] and st3b['c'] == ids['Lagu Satu'], str(st3b))
    pg.select_option('select[data-i="0"][data-slot="2"]', ''); pg.wait_for_timeout(200)
    st3c = pg.evaluate("({b: agenda[0].cueId2, c: agenda[0].cueId3})")
    check('lagu ke-2 dilepas: lagu ke-3 naik jadi ke-2', st3c['b'] == ids['Lagu Satu'] and st3c['c'] is None, str(st3c))
    pg.select_option('select[data-i="0"][data-slot="2"]', ids['Lagu Tiga']); pg.wait_for_timeout(200)
    pg.select_option('select[data-i="0"][data-slot="3"]', ids['Lagu Satu']); pg.wait_for_timeout(200)
    check('total durasi lagu menghitung dua lagu (210 dtk)', pg.evaluate('Math.round(agStats().songs * 60)') == 210)
    check('kartu lagu ke-2 menampilkan segmennya', 'Kelas 1A' in pg.evaluate(f"agendaPill({json.dumps(ids['Lagu Tiga'])})"))
    pg.evaluate(f"currentCueId = {json.dumps(ids['Lagu Tiga'])}; autoSegStart();")
    check('memutar lagu ke-2 memulai segmen otomatis', pg.evaluate('!!agenda[0].actualStart'))
    rep = pg.evaluate('buildReportHtml()')
    check('laporan PDF memuat ketiga judul lagu', 'Lagu Dua' in rep and 'Lagu Tiga' in rep and 'Lagu ke-3' in rep and 'Lagu Satu' in rep)
    check('segmen dengan dua lagu tidak dihitung "perlu lagu"', pg.evaluate("document.getElementById('agSummary').textContent").count('0 perlu lagu') == 1)
    # ekspor -> impor di perangkat baru: cueId2 ikut dipetakan ke ID baru
    data = pg.evaluate('JSON.stringify(buildSettings())')
    ctx2 = browser.new_context(); pg2 = ctx2.new_page(); pg2.on('dialog', lambda d: d.accept())
    pg2.goto(url); pg2.wait_for_timeout(500)
    pg2.evaluate('(d) => importSettings(JSON.parse(d))', data); pg2.wait_for_timeout(600)
    got = pg2.evaluate("({a: cuesMap.get(agenda[0].cueId)?.title, b: cuesMap.get(agenda[0].cueId2)?.title, c: cuesMap.get(agenda[0].cueId3)?.title})")
    check('impor JSON: lagu ke-2 dan ke-3 terpetakan ke ID baru', got == {'a': 'Lagu Dua', 'b': 'Lagu Tiga', 'c': 'Lagu Satu'}, str(got))
    ctx2.close()
    # data lama (tanpa cueId2) tetap valid
    pg.evaluate("agenda[0].cueId2 = undefined; delete agenda[0].cueId2; delete agenda[0].cueId3; renderAgenda()")
    check('data lama tanpa cueId2 tetap tampil', pg.locator('#agList .ag-item').count() == 1 and pg.locator('select[data-i="0"][data-slot="2"]').count() == 1)
    # referensi lagu terhapus di slot 2/3 tidak merusak penghubungan & terdeteksi cek kesiapan
    pg.evaluate("agenda[0].cueId = %s; agenda[0].cueId2 = 'id-hantu'; agenda[0].cueId3 = %s; renderAgenda()" % (json.dumps(ids['Lagu Dua']), json.dumps(ids['Lagu Satu'])))
    pg.evaluate("runPreflight()"); pg.wait_for_timeout(400)
    check('cek kesiapan menandai lagu ke-2/3 yang hilang', 'lagu ke-2/ke-3' in pg.evaluate("document.getElementById('ckList').textContent"))
    pg.evaluate("linkCue(agenda[0], %s, true, 3)" % json.dumps(ids['Lagu Tiga']))
    got3 = pg.evaluate("[agenda[0].cueId, agenda[0].cueId2, agenda[0].cueId3]")
    check('referensi hantu dibuang & slot dirapatkan', got3 == [ids['Lagu Dua'], ids['Lagu Satu'], ids['Lagu Tiga']] or got3[0] == ids['Lagu Dua'] and None not in got3[:len([x for x in got3 if x])], str(got3))
    # klaster pintasan baris bawah
    pg.evaluate("window.__k = []; toggleDuck = () => window.__k.push('duck'); toggleFadePauseResume = () => window.__k.push('fade'); seekRelative = (n) => window.__k.push('seek' + n); document.activeElement.blur(); document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'))")
    for kk in ('c', 'v', 'z', 'm', 'f', 'd'):
        pg.keyboard.press(kk)
    check('pintasan baris bawah (C V Z M) + tombol lama (F D)', pg.evaluate('window.__k') == ['fade', 'duck', 'seek-5', 'seek5', 'fade', 'duck'], str(pg.evaluate('window.__k')))
    check('dua lagu: tanpa error JS', not errs, str(errs[:2]))
    ctx.close()


def main():
    tmp = tempfile.mkdtemp()
    wav = os.path.join(tmp, 'nada-tes.wav')
    make_wav(wav)
    dist = os.path.join(tmp, 'gabungan.html')
    subprocess.run([sys.executable, os.path.join(ROOT, 'build.py'), '-o', dist], check=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        run(b, 'sumber: index.html', 'file://' + os.path.join(ROOT, 'index.html'), wav)
        run(b, 'gabungan: build.py', 'file://' + dist, wav)
        run_layout(b, 'sumber', 'file://' + os.path.join(ROOT, 'index.html'), wav)
        run_layout(b, 'gabungan', 'file://' + dist, wav)
        run_two_songs(b, 'sumber', 'file://' + os.path.join(ROOT, 'index.html'))
        run_two_songs(b, 'gabungan', 'file://' + dist)
        run_offline(b, dist, tmp)
        run_pwa()
        run_mode(b, 'sumber', 'file://' + os.path.join(ROOT, 'index.html'), wav)
        run_mode(b, 'gabungan', 'file://' + dist, wav)
        run_layout(b, 'font terlebar (DejaVu)', 'file://' + os.path.join(ROOT, 'index.html'), wav, FONT_WIDE, strict=False)
        b.close()
    print('\nSEMUA LULUS' if not FAILS else f'\n{len(FAILS)} GAGAL: {FAILS}')
    sys.exit(1 if FAILS else 0)


if __name__ == '__main__':
    main()
