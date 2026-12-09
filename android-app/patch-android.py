#!/usr/bin/env python3
"""Dijalankan setelah `npx cap add android`: layar tetap menyala dan audio boleh diputar tanpa gesture ulang."""
import glob, re, sys

files = glob.glob('android/app/src/main/java/**/MainActivity.java', recursive=True)
if not files:
    sys.exit('MainActivity.java tidak ditemukan; cap add android gagal?')
path = files[0]
pkg = re.search(r'^package\s+([\w.]+);', open(path, encoding='utf-8').read(), re.M).group(1)

open(path, 'w', encoding='utf-8').write(f'''package {pkg};

import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {{
    @Override
    public void onCreate(Bundle savedInstanceState) {{
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
    }}
}}
''')
print('patched', path)
