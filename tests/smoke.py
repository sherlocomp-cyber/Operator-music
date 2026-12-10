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
import math, os, struct, subprocess, sys, tempfile, wave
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
        b.close()
    print('\nSEMUA LULUS' if not FAILS else f'\n{len(FAILS)} GAGAL: {FAILS}')
    sys.exit(1 if FAILS else 0)


if __name__ == '__main__':
    main()
