#!/usr/bin/env python3
"""Stamp the next version everywhere. Run before each commit that goes live: python3 tools/stamp.py
Every script and stylesheet address carries the version, so a phone never mixes old and new files."""
import datetime, json, pathlib, re, subprocess, zoneinfo
root = pathlib.Path(__file__).resolve().parent.parent
n = int(subprocess.check_output(['git', '-C', str(root), 'rev-list', '--count', 'HEAD'])) + 1
d = datetime.datetime.now(zoneinfo.ZoneInfo('Africa/Johannesburg')).strftime('%-d %b %Y, %H:%M')
def sub(f, pat, new):
    p = root / f; s, k = re.subn(pat, new, p.read_text()); assert k, (f, pat); p.write_text(s)
sub('index.html', r'\?v=\d+', f'?v={n}')
code = re.findall(r'(?:href|src)="((?:shared|kits|games)/[^"?]+)\?v=', (root / 'index.html').read_text())
sub('sw.js', r'const CODE = .*', 'const CODE = ' + json.dumps(code) + ';')
sub('sw.js', r'const V = \d+;', f'const V = {n};')
sub('shared/version.js', r'const VERSION=.*', f"const VERSION={{n:{n},d:'{d}'}};")
(root / 'version.json').write_text(json.dumps({'n': n, 'd': d}))
print('version', n, d)
