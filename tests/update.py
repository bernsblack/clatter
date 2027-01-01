#!/usr/bin/env python3
"""A phone with an older version installed must pick up this one, keep its game, and then work offline.
Run: python3 tests/update.py [git revision of the old version, default HEAD]"""
import functools, http.server, pathlib, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent; tmp = pathlib.Path(tempfile.mkdtemp()); site = tmp / 'clatter'; site.mkdir()
old = subprocess.check_output(['git', '-C', str(ROOT), 'archive', sys.argv[1] if len(sys.argv) > 1 else 'HEAD']); subprocess.run(['tar', 'x', '-C', str(site)], input=old, check=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(tmp))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 700}); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    u = f'http://127.0.0.1:{srv.server_port}/clatter/'; g.goto(u, wait_until='domcontentloaded'); g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(900)
    if g.is_visible('[data-play=dice]'): g.click('[data-play=dice]')
    g.fill('#pn0', 'Sam'); g.click('#start'); g.wait_for_timeout(300); print('old version:', g.text_content('.ver'))
    shutil.rmtree(site); shutil.copytree(ROOT, site, ignore=shutil.ignore_patterns('.git'))
    t = c.new_page(); g.close(); g = t; g.on('pageerror', lambda e: err.append(str(e))); g.goto(u, wait_until='domcontentloaded'); g.wait_for_timeout(1500)
    print('new version:', g.text_content('.ver'), '| dice:', g.inner_text('#go-dice')); assert g.inner_text('#go-dice') == 'Continue'
    c.set_offline(True); g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(500); g.click('[data-play=trains]'); g.wait_for_timeout(200); assert g.input_value('#pn0') == 'Sam'; g.click('#start'); g.click('#see'); assert g.locator('#hand [data-h]').count() == 15
    print('offline ok, caches:', g.evaluate('caches.keys()')); cdp = c.new_cdp_session(g); print('install problems:', cdp.send('Page.getInstallabilityErrors')['installabilityErrors']); assert not err, err
shutil.rmtree(tmp); print('all good')
