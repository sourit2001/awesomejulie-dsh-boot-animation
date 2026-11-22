#!/usr/bin/env python3
"""Fill a boot template with media from assets/ + a character config, write one self-contained HTML.

usage: python3 tools/build_html.py standalone|plugin [out.html] [--character characters/<id>.json]
  standalone -> templates/boot-standalone.template.html (full-quality videos)
  plugin     -> templates/boot-plugin.template.html     (720p videos, embed mode)

The templates are authored with 夏以昼's defaults (characters/xia-yizhou.json): orange primary
#ee8a3c, blue secondary #79acd6, his name and lines. With --character, every orange-family colour
is re-mapped onto the new primary and every blue-family colour onto the new secondary (hue shift +
relative lightness/saturation kept), and the character text is swapped in.
Expected media in assets/ : see assets/README.md
"""
import argparse, base64, colorsys, json, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument('mode', nargs='?', default='standalone', choices=['standalone', 'plugin'])
ap.add_argument('out', nargs='?')
ap.add_argument('--character', default=str(root / 'characters' / 'xia-yizhou.json'))
a = ap.parse_args()
A = root / 'assets'
out = pathlib.Path(a.out) if a.out else root / ('build/boot.html' if a.mode == 'plugin' else 'build/boot-standalone.html')
tpl = (root / 'templates' / f'boot-{a.mode}.template.html').read_text(encoding='utf-8')
DEF = json.loads((root / 'characters' / 'xia-yizhou.json').read_text(encoding='utf-8'))
CH = json.loads(pathlib.Path(a.character).read_text(encoding='utf-8'))

# ---------- palette remap ----------
def hex2rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def hls(rgb): return colorsys.rgb_to_hls(*[c / 255 for c in rgb])
def from_hls(h, l, s): return tuple(round(max(0, min(1, c)) * 255) for c in colorsys.hls_to_rgb(h % 1, l, s))
P0, S0 = hls(hex2rgb(DEF['palette']['primary'])), hls(hex2rgb(DEF['palette']['secondary']))
P1, S1 = hls(hex2rgb(CH['palette']['primary'])), hls(hex2rgb(CH['palette']['secondary']))
def family(rgb):
    h, l, s = hls(rgb); deg = h * 360
    if s < .12 or l < .04 or l > .97: return None          # greys / near black / near white stay
    if 10 <= deg <= 50: return 'p'                          # orange family → primary
    if 185 <= deg <= 230: return 's'                        # blue family → secondary
    return None
def remap(rgb):
    f = family(rgb)
    if not f: return rgb
    (h0, l0, s0), (h1, l1, s1) = (P0, P1) if f == 'p' else (S0, S1)
    h, l, s = hls(rgb)
    l2 = l1 + (l - l0) * (1 - l1 if l > l0 else l1) / ((1 - l0) if l > l0 else l0)   # keep relative lightness
    s2 = s * (s1 / s0) if s0 else s
    return from_hls(h + (h1 - h0), l2, min(1, s2))
if CH['palette'] != DEF['palette']:
    def hexsub(m):
        r = remap(hex2rgb(m.group(1))); return '#' + ''.join(f'{c:02x}' for c in r) + (m.group(2) or '')
    tpl = re.sub(r'#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?(?![0-9a-zA-Z])', hexsub, tpl)
    def rgbsub(m):
        r = remap((int(m[2]), int(m[4]), int(m[6]))); return f'{m[1]}{r[0]}{m[3]}{r[1]}{m[5]}{r[2]}'
    tpl = re.sub(r'((?:rgba?\(|\[)\s*)(\d{1,3})(\s*,\s*)(\d{1,3})(\s*,\s*)(\d{1,3})(?=\s*[,\)\]])', rgbsub, tpl)

# ---------- character text ----------
def swap(old, new):
    global tpl
    if old != new: tpl = tpl.replace(old, new)
swap(f"const zh = '{DEF['name']}', rom = '{DEF['roman']}'", f"const zh = '{CH['name']}', rom = '{CH['roman']}'")
swap(f"const s = '{DEF['terminal']}'", f"const s = '{CH['terminal']}'")
swap(f".replace('{DEF['terminal_highlight']}', '<b>{DEF['terminal_highlight']}</b>')", f".replace('{CH['terminal_highlight']}', '<b>{CH['terminal_highlight']}</b>')")
swap(f'id="role">{DEF["role"]}<', f'id="role">{CH["role"]}<')
swap(f'<div class="tag">{DEF["panel_tag"]}</div><div class="title">{DEF["panel_title"]}<small>{DEF["panel_subtitle"]}</small>',
     f'<div class="tag">{CH["panel_tag"]}</div><div class="title">{CH["panel_title"]}<small>{CH["panel_subtitle"]}</small>')
for cls, o, n in zip(['p1', 'p2', 'p3'], DEF['lines'], CH['lines']): swap(f'<span class="{cls}">{o}</span>', f'<span class="{cls}">{n}</span>')
if CH['line_times'] != DEF['line_times']: swap(f"lines: [{', '.join(str(x).lstrip('0') if x < 1 else str(x) for x in DEF['line_times'])}]",
     f"lines: [{', '.join(str(x) for x in CH['line_times'])}]")

# ---------- media ----------
b64 = lambda f: base64.b64encode((A / f).read_bytes()).decode()
face, loop = ('face_s.mp4', 'faceloop_s.mp4') if a.mode == 'plugin' else ('face.mp4', 'faceloop.mp4')
for k, f in {'__ID__': 'id.jpg', '__LOGOS__': 'logo_silver.png', '__LOGOB__': 'logo_blue.png'}.items(): tpl = tpl.replace(k, b64(f))
tpl = tpl.replace('"__FACEVID__"', '"data:video/mp4;base64,' + b64(face) + '"').replace('"__LOOPVID__"', '"data:video/mp4;base64,' + b64(loop) + '"')
tpl = tpl.replace('"__VOICE__"', '"data:audio/mpeg;base64,' + b64('voice.mp3') + '"')
left = re.findall(r'__[A-Z]+__', tpl)
if left: sys.exit('unfilled placeholders: ' + ', '.join(sorted(set(left))))
out.parent.mkdir(parents=True, exist_ok=True); out.write_text(tpl, encoding='utf-8')
print(f'wrote {out} ({len(tpl)/1e6:.1f} MB) · character: {CH["name"]} · palette: {CH["palette"]["primary"]} / {CH["palette"]["secondary"]}')
