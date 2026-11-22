#!/usr/bin/env python3
"""Fill a boot template with media from assets/ and write a single self-contained HTML.

usage: python3 tools/build_html.py standalone|plugin [out.html]
  standalone -> templates/boot-standalone.template.html (full-quality videos)
  plugin     -> templates/boot-plugin.template.html     (720p videos, embed mode)
Expected files in assets/ : see assets/README.md
"""
import base64, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
A = root / 'assets'
mode = sys.argv[1] if len(sys.argv) > 1 else 'standalone'
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else root / ('build/boot.html' if mode == 'plugin' else 'build/boot-standalone.html')
tpl = (root / 'templates' / f'boot-{mode}.template.html').read_text(encoding='utf-8')
b64 = lambda f: base64.b64encode((A / f).read_bytes()).decode()
face, loop = ('face_s.mp4', 'faceloop_s.mp4') if mode == 'plugin' else ('face.mp4', 'faceloop.mp4')
for k, f in {'__ID__': 'id.jpg', '__LOGOS__': 'logo_silver.png', '__LOGOB__': 'logo_blue.png'}.items():
    tpl = tpl.replace(k, b64(f))
tpl = tpl.replace('"__FACEVID__"', '"data:video/mp4;base64,' + b64(face) + '"')
tpl = tpl.replace('"__LOOPVID__"', '"data:video/mp4;base64,' + b64(loop) + '"')
tpl = tpl.replace('"__VOICE__"', '"data:audio/mpeg;base64,' + b64('voice.mp3') + '"')
left = re.findall(r'__[A-Z]+__', tpl)
if left: sys.exit('unfilled placeholders: ' + ', '.join(sorted(set(left))))
out.parent.mkdir(parents=True, exist_ok=True); out.write_text(tpl, encoding='utf-8')
print(f'wrote {out} ({len(tpl)/1e6:.1f} MB)')
