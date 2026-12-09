#!/usr/bin/env python3
"""Gabungkan index.html + css/*.css + js/*.js menjadi SATU file HTML (untuk dipakai offline di laptop operator).

Pakai:   python3 build.py                 -> dist/stagecue-pro.html
         python3 build.py -o /path/x.html

Cara kerja: tag <link rel="stylesheet" href="css/..."> dan <script src="js/..."></script> di index.html
diganti dengan isi file-nya, berurutan. Semua JS digabung ke SATU <script> supaya cakupan variabelnya
sama persis seperti saat dimuat sebagai file terpisah. Script eksternal (https://...) dibiarkan.
"""
import argparse, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read().rstrip('\n')


def build():
    html = read('index.html')

    css_files = re.findall(r'<link rel="stylesheet" href="(css/[^"]+)"\s*/?>', html)
    js_files = re.findall(r'<script src="(js/[^"]+)"></script>', html)
    if not css_files or not js_files:
        sys.exit('index.html tidak berisi tag css/ atau js/ yang dikenali')

    # jaga-jaga: file baru di css/ atau js/ yang lupa didaftarkan di index.html (atau sebaliknya)
    for folder, listed in (('css', css_files), ('js', js_files)):
        on_disk = sorted(f'{folder}/{n}' for n in os.listdir(os.path.join(ROOT, folder)) if n.endswith('.' + folder))
        if on_disk != sorted(listed):
            sys.exit(f'{folder}/: daftar di index.html tidak sama dengan isi folder.\n'
                     f'  belum terdaftar: {sorted(set(on_disk) - set(listed))}\n  tidak ada di disk: {sorted(set(listed) - set(on_disk))}')
        if listed != sorted(listed):
            sys.exit(f'{folder}/: urutan di index.html harus sesuai nomor file (urutan muat).')

    css = '\n\n'.join(f'/* --- {p} --- */\n' + read(p) for p in css_files)
    js = '\n\n'.join(f'/* --- {p} --- */\n' + read(p) for p in js_files)
    if '</script' in js.lower():
        sys.exit('Ada "</script" di dalam JS; escape dulu menjadi "<\\/script" agar aman di-inline.')

    # tag <link> pertama diganti blok <style>, sisanya dihapus; sama untuk <script src="js/...">
    first = [True]

    def repl_css(_):
        if first[0]:
            first[0] = False
            return f'<style>\n{css}\n</style>'
        return ''
    html = re.sub(r'[ \t]*<link rel="stylesheet" href="css/[^"]+"\s*/?>\n?', repl_css, html)

    # pustaka pihak ketiga (vendor/) di-inline sebagai blok <script> sendiri, sebelum kode aplikasi
    def repl_vendor(m):
        code = read(m.group(1))
        if '</script' in code.lower():
            sys.exit(f'{m.group(1)} berisi "</script"; tidak aman di-inline')
        return f'<script>\n{code}\n</script>\n'
    html = re.sub(r'[ \t]*<script src="(vendor/[^"]+)"></script>\n?', repl_vendor, html)

    first[0] = True

    def repl_js(_):
        if first[0]:
            first[0] = False
            return f'<script>\n{js}\n</script>\n'
        return ''
    html = re.sub(r'[ \t]*<script src="js/[^"]+"></script>\n?', repl_js, html)
    return html, len(css_files), len(js_files)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('-o', '--out', default=os.path.join(ROOT, 'dist', 'stagecue-pro.html'))
    args = ap.parse_args()
    out, nc, nj = build()
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        f.write(out)
    print(f'OK: {nc} css + {nj} js -> {args.out} ({len(out) // 1024} KB)')
