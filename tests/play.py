#!/usr/bin/env python3
"""Plays every game through its real buttons. Needs: pip install playwright && playwright install chromium
Run from anywhere: python3 tests/play.py [folder for screenshots]"""
import functools, http.server, json, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'
FAST = "{const t=window.setTimeout;window.setTimeout=(f,ms,...a)=>t(f,Math.min(ms||0,4),...a)}"
errors = []
def page(b, w=390, h=700, fast=False, **kw):
    c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', reduced_motion='reduce' if fast else 'no-preference', **kw); g = c.new_page()
    g.on('pageerror', lambda e: errors.append(str(e)))
    if fast: g.add_init_script(FAST)
    g.goto(URL, wait_until='domcontentloaded'); g.wait_for_timeout(250); return g
state = lambda g, k: json.loads(g.evaluate(f"localStorage['{k}']"))
def shot(g, n):
    if SHOTS: g.screenshot(path=str(SHOTS / f'{n}.png'))

def dice(b):
    g = page(b, fast=True); g.click('[data-play=dice]'); g.fill('#pn0', 'Sam'); g.fill('#pn1', 'Alex'); g.click('#start')
    for i in range(26):
        g.click('#roll'); g.wait_for_selector('.row:not([disabled])[data-c]'); q = g.locator('.row.can[data-c]')
        (q if q.count() else g.locator('.row:not([disabled])[data-c]')).first.click()
        if g.is_visible('#zYes'): g.click('#zYes')
        g.wait_for_function("t=>{const s=JSON.parse(localStorage['clatter-v1']);return s.players.reduce((a,p)=>a+p.sc.filter(x=>x!=null).length,0)===t}", arg=i + 1)
    g.wait_for_selector('#overP:not([hidden])'); r = json.loads(g.evaluate("localStorage['clatter-results']")); assert len(r) == 2 and all(x['a'] == 'dice' for x in r), r
    print('five dice: full game ok', [x['s'] for x in r])

MOVE = """()=>{const q=s=>document.querySelector(s),vis=e=>e&&e.offsetParent;
 if(vis(q('#see'))){q('#see').click();return 'see'}
 if(vis(q('#next'))){q('#next').click();return 'next'}
 if(vis(q('#lay'))&&Math.random()<.7){q('#lay').click();return 'lay'}
 const lit=document.querySelectorAll('.trk.go');if(lit.length){lit[Math.random()*lit.length|0].click();return 'play'}
 const t=[...document.querySelectorAll('#hand [data-h]:not(.no)')];
 if(Math.random()<.1&&vis(q('#lineB'))&&!q('#lineB').disabled){q('#lineB').click();return 'line'}
 for(const id of['#drawB','#pass'])if(vis(q(id))){q(id).click();return id}
 if(t.length){const b=t[Math.random()*t.length|0],r=b.getBoundingClientRect(),o={bubbles:true,pointerId:1,isPrimary:true,clientX:r.x+5,clientY:r.y+5};b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o));return 'pick'}
 return 'wait'}"""
CHECK = """()=>{const s=JSON.parse(localStorage['clatter-trains-v1']);if(s.phase!=='play')return '';
 const k=t=>Math.min(...t)+'-'+Math.max(...t),trains=[s.mex,...s.players.map(p=>p.train)],all=[...s.bone,...s.players.flatMap(p=>p.hand),...trains.flatMap(t=>t.t)].map(k);
 const want=(s.set+1)*(s.set+2)/2-1;if(all.length!==want||new Set(all).size!==want)return 'tiles '+all.length+' of '+want;
 for(const t of trains){let e=s.engine;for(const x of t.t){if(x[0]!==e)return 'bad join '+JSON.stringify(t.t);e=x[1]}}return ''}"""
def trains(b, n, double=12, length=3, long=True):
    g = page(b, fast=True); g.click('[data-play=trains]')
    for i in range(n - 2): g.click('#add')
    for i in range(n): g.fill(f'#pn{i}', f'P{i + 1}')
    if n <= 4: g.click(f'[data-set="{double}"]')
    g.click(f'[data-len="{length}"]')
    if not long: g.click('#firstS')
    g.click('#start'); moves = 0; kinds = {}
    while not g.is_visible('#overP'):
        k = g.evaluate(MOVE); kinds[k] = kinds.get(k, 0) + 1; moves += 1; bad = g.evaluate(CHECK); assert not bad, bad; assert moves < 9000, ('stuck', state(g, 'clatter-trains-v1'))
        if k == 'wait': g.wait_for_timeout(5)
    s = state(g, 'clatter-trains-v1'); R = length or s['set'] + 1; tot = [sum(p['rs']) for p in s['players']]
    assert all(len(p['rs']) == R for p in s['players']); r = [x for x in json.loads(g.evaluate("localStorage['clatter-results']")) if x['a'] == 'trains']
    assert len(r) == n and {x['s'] for x in r if x['w']} == {min(tot)}, r
    print(f'trains: {n} players, double {s["set"]}, {R} rounds ok', tot, kinds)

def moved(b):
    """someone with saved dice games from before there was a menu"""
    g = page(b); g.evaluate("""()=>{localStorage.clear();const pl=(n,c,side,pid)=>({n,c,side,wins:1,pid,sc:[3,...Array(12).fill(null)],extra:0});
      localStorage['clatter-v1']=JSON.stringify({phase:'play',flip:false,real:false,throw:true,mute:true,players:[pl('Sam',3,0,'aaaa'),pl('Alex',5,1,'bbbb')],turn:1,first:1,dice:[1,2,3,4,5],held:[0,0,0,0,0],rolls:1,undo:null});
      localStorage['clatter-people']=JSON.stringify([{id:'aaaa',n:'Sam',c:3},{id:'bbbb',n:'Alex',c:5}]);localStorage['clatter-results']=JSON.stringify([{g:'gggg',p:'aaaa',s:251,x:1,w:1,o:2,t:1}])}"""); g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(300)
    assert g.inner_text('#go-dice') == 'Continue'; g.click('#cupH'); assert '251' in g.inner_text('.top'); g.click('[data-b=game][data-v=trains]'); assert 'No scores yet' in g.inner_text('#bIn'); g.click('[data-b=close]')
    g.click('[data-play=dice]'); g.wait_for_timeout(300); assert g.inner_text('#who') == "Alex's turn" and g.is_visible('#tip'); g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(300); assert g.is_visible('#who')
    g.click('#menuB'); g.click('#menu [data-home]'); g.wait_for_timeout(200); g.click('[data-play=trains]'); assert g.input_value('#pn0') == 'Sam' and g.get_attribute('#flipS', 'aria-checked') == 'false'
    print('older saves carry over ok')

FIT = """()=>{const H=innerHeight,W=innerWidth,bad=[];for(const e of document.querySelectorAll('#app button,#app input,.title')){if(!e.offsetParent||e.closest('.ov')||e.closest('#saved')||e.closest('#chips'))continue;const r=e.getBoundingClientRect();if(r.width&&(r.top<-1||r.left<-1||r.bottom>H+1||r.right>W+1))bad.push((e.id||e.className||e.tagName)+':'+Math.round(r.bottom-H))}return bad}"""
def layouts(b):
    for w, h in [(320, 568), (375, 553), (360, 640), (390, 664), (412, 780), (390, 797), (667, 331)]:
        for n in (2, 4, 8):
            g = page(b, w, h); out = {}
            if n == 2: shot(g, f'home-{w}x{h}'); out['home'] = g.evaluate(FIT)
            g.click('[data-play=trains]')
            for i in range(n - 2): g.click('#add')
            g.wait_for_timeout(120); shot(g, f'setup-{w}x{h}-{n}'); g.click('#start'); g.wait_for_timeout(300); out['pass'] = g.evaluate(FIT); g.click('#see'); g.click('#lineB'); g.wait_for_timeout(150); out['hand'] = g.evaluate(FIT); shot(g, f'hand-{w}x{h}-{n}')
            bad = {k: v for k, v in out.items() if v}
            if bad: print('  off screen', w, h, n, 'players', bad)
            g.context.close()
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(); moved(b); dice(b); trains(b, 2, 9); trains(b, 4, 9, 0); trains(b, 3, 12, 3, False); trains(b, 6); trains(b, 8); layouts(b); b.close()
    assert not errors, errors; print('all good')
