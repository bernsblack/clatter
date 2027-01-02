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

CARDS = """k=>{const P=document.querySelector(k==='eights'?'#eHand':'#hHand'),vis=e=>e&&e.offsetParent,T=document.querySelector(k==='eights'?'#eTable':'#hStage');
 const nx=document.querySelector('#next');if(vis(nx)){nx.click();return 'next'} if(!vis(P)||busy)return 'wait';
 const see=P.querySelector('#see');if(see){see.click();return 'see'} const suit=P.querySelectorAll('[data-suit]');if(suit.length){suit[Math.random()*4|0].click();return 'suit'}
 const give=P.querySelector('#hGive');if(give&&!give.disabled){give.click();return 'give'}
 const lit=T.querySelector('.go[data-t],[data-t].go');if(lit){lit.click();return 'play'}
 const tap=b=>{const r=b.getBoundingClientRect(),o={bubbles:true,pointerId:1,isPrimary:true,clientX:r.x+5,clientY:r.y+5};b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o))};
 const t=[...P.querySelectorAll('[data-h]:not(.no)'+(give?':not(.on)':''))];if(t.length&&(give||Math.random()<.93)){tap(t[Math.random()*t.length|0]);return 'pick'}
 for(const id of['#eDraw2','#eEnd']){const b=P.querySelector(id);if(b&&!b.disabled){b.click();return id}} if(t.length){tap(t[0]);return 'pick'} return 'wait'}"""
WHOLE = """k=>{const s=JSON.parse(localStorage['clatter-'+k+'-v1']);if(s.phase!=='play')return '';
 if(k==='eights'){const a=[...s.deck,...s.pile,...s.players.flatMap(p=>p.hand)].map(String),w=s.players.length>5?104:52;return a.length===w&&new Set(a).size===w?'':'cards '+a.length+' of '+w}
 const a=[...s.gone,...s.players.flatMap(p=>[...p.hand,...(p.give||[])])].map(String),w={3:51,4:52,5:50,6:48}[s.players.length];return a.length===w&&new Set(a).size===w?'':'cards '+a.length+' of '+w}"""
def cards(b, k, n, length, comps=0):
    g = page(b, fast=True); g.click(f'[data-play={k}]')
    while g.locator('.pl').count() < n: g.click('#add')
    for i in range(n):
        on = g.locator('.pl').nth(i).locator('[data-bot]').get_attribute('aria-pressed') == 'true'
        if on != (i >= n - comps): g.locator('.pl').nth(i).locator('[data-bot]').click()
    for i in range(n - comps): g.fill(f'#pn{i}', f'P{i + 1}')
    g.click(f'[data-seg=len][data-v="{length}"]'); g.click('#start'); moves = 0; kinds = {}
    while not g.is_visible('#overP'):
        q = g.evaluate(CARDS, k); kinds[q] = kinds.get(q, 0) + 1; moves += 1; bad = g.evaluate(WHOLE, k); assert not bad, bad; assert moves < 30000, ('stuck', state(g, f'clatter-{k}-v1'))
        if q == 'wait': g.wait_for_timeout(4)
    s = state(g, f'clatter-{k}-v1'); tot = [sum(p['rs']) for p in s['players']]
    if k == 'hearts': assert all(sum(p['rs'][i] for p in s['players']) in (26, 26 * (n - 1)) for i in range(len(s['players'][0]['rs']))), tot
    if length: assert len(s['players'][0]['rs']) == length
    r = [x for x in json.loads(g.evaluate("localStorage['clatter-results']||'[]'")) if x['a'] == k]; assert len(r) == n - comps, r
    print(f'{k}: {n - comps} people, {comps} computers ok', tot, kinds)

def league(b, k, levels, games, length):
    """computers only: nobody touches the screen, and the better level should do better"""
    score = {}; wins = {}
    for _ in range(games):
        g = page(b, fast=True); g.click(f'[data-play={k}]')
        while g.locator('.pl').count() < len(levels): g.click('#add')
        for i, l in enumerate(levels):
            q = g.locator('.pl').nth(i)
            if q.locator('[data-bot]').get_attribute('aria-pressed') != 'true': q.locator('[data-bot]').click()
            while g.locator('.pl').nth(i).locator('.lvl').inner_text() != ['', 'Easy', 'Medium', 'Hard'][l]: g.locator('.pl').nth(i).locator('.lvl').click()
        if k in ('eights', 'hearts'): g.click(f'[data-seg=len][data-v="{length}"]')
        if k == 'trains': g.click(f'[data-len="{length}"]')
        g.click('#start')
        for _ in range(9000):
            if g.is_visible('#overP'): break
            if g.is_visible('#next'): g.evaluate("document.querySelector('#next').click()")
            g.wait_for_timeout(15)
        assert g.is_visible('#overP'), ('league stuck', k); res = g.evaluate("S.players.map(p=>[p.bot,G.total(p),winners().includes(p)?1:0])")
        for l, t, w in res: score.setdefault(l, []).append(t); wins[l] = wins.get(l, 0) + w
        g.context.close()
    names = ['', 'easy', 'medium', 'hard']; print(f'league {k}:', {names[l]: (round(sum(v) / len(v), 1), f'{wins[l]} wins') for l, v in sorted(score.items())})

STRICT = '''{let t=null;addEventListener('pointerdown',e=>t=e.target,true);
for(const n of['pointermove','pointerup','pointercancel'])addEventListener(n,e=>{if(t&&!t.isConnected)e.stopImmediatePropagation()},true)}'''
def touch(b, strict=False):
    """real finger drags: the floating copy must follow the finger, play where it's dropped, and never be left behind"""
    # strict: some phones send no more pointer events once the thing first touched has been redrawn
    for k in ('eights', 'trains'):
        g = page(b, has_touch=True, is_mobile=True)
        if strict: g.add_init_script(STRICT); g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(250)
        g.click(f'[data-play={k}]'); g.click('#start'); g.wait_for_timeout(500); g.locator('#see:visible').click(); g.wait_for_timeout(200)
        cdp = g.context.new_cdp_session(g); ev = lambda t, x=0, y=0: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
        panel = {'eights': '#eHand', 'trains': '#hand'}[k]
        def drag(sel, to=None):
            r = g.locator(f'{panel} {sel}').first.bounding_box(); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2; ev('touchStart', x, y)
            tx, ty = to or (x + 30, y + 25)
            for i in range(1, 9): ev('touchMove', x + (tx - x) * i / 8, y + (ty - y) * i / 8); g.wait_for_timeout(16)
            mid = g.locator('#ghost').count(); ev('touchEnd'); g.wait_for_timeout(120); return mid, g.locator('#ghost').count()
        for _ in range(4):
            mid, after = drag('[data-h]'); assert (mid, after) == (1, 0), f'{k}: {mid} copies while dragging, {after} left behind'
        if k == 'eights': g.evaluate("()=>{const p=me();p.hand[0]=[9,S.suit,7];draw()}"); pick = '[data-h="0"]'
        else: g.evaluate("()=>{const p=me();p.hand[0]=[S.engine,0];draw()}"); pick = '[data-h="0"]'
        n = g.evaluate('me().hand.length'); g.evaluate("window.mover=S.turn"); t = g.locator('#eTable .disc' if k == 'eights' else '.trk.mine').bounding_box()
        assert drag(pick, (t['x'] + t['width'] / 2, t['y'] + t['height'] / 2 + 10))[1] == 0; assert g.evaluate('S.players[mover].hand.length') == n - 1, f'{k}: dropping it did not play it'
        print(f'{k}: finger drags ok', '(strict phone)' if strict else ''); g.context.close()

GOAT = """()=>{const q=s=>document.querySelector(s),on=e=>e&&e.offsetParent&&!e.disabled;if(busy||me().bot||S.phase!=='play')return 'wait';if(!S.thrown){q('#gThrow').click();return 'throw'}
 if(!q('#gSum i')){if(Math.random()<.5&&on(q('#gAll'))){q('#gAll').click();return 'all'}document.querySelectorAll('#gDice .die')[Math.random()*6|0].click();return 'tap'}
 if(on(q('#gBank'))&&Math.random()<.6){q('#gBank').click();return 'bank'}if(on(q('#gThrow'))){q('#gThrow').click();return 'throw'}return 'wait'}"""
def goat(b, n, comps=0, gate=False):
    g = page(b, fast=True); g.click('[data-play=goat]')
    while g.locator('.pl').count() < n: g.click('#add')
    for i in range(n):
        q = g.locator('.pl').nth(i).locator('[data-bot]')
        if (q.get_attribute('aria-pressed') == 'true') != (i >= n - comps): q.click()
    for i in range(n - comps): g.fill(f'#pn{i}', f'P{i + 1}')
    g.click('[data-seg=goal][data-v="3000"]')
    if gate: g.click('#setP [data-sw=gate]')
    g.click('#start'); kinds = {}; moves = 0
    while not g.is_visible('#overP'):
        k = g.evaluate(GOAT); kinds[k] = kinds.get(k, 0) + 1; moves += 1; assert moves < 20000, state(g, 'clatter-goat-v1')
        if k == 'wait': g.wait_for_timeout(5)
    P = state(g, 'clatter-goat-v1')['players']; assert max(p['pts'] for p in P) >= 3000 and all(sum(p['turns']) == p['pts'] for p in P), P
    t = [len(p['turns']) for p in P]; assert max(t) - min(t) <= 1, t
    if gate: assert all(next((x for x in p['turns'] if x), 500) >= 500 for p in P)
    print(f'goat: {n - comps} people, {comps} computers ok', [p['pts'] for p in P], kinds)
def goat_scores(b):
    """dice, how many Keep all should take, and what they are worth"""
    g = page(b); g.click('[data-play=goat]'); g.click('#start')
    for dice, keep, want in [([1,2,3,4,5,6],6,1500),([2,2,3,3,4,4],6,1500),([2,2,2,4,4,4],6,2500),([3,3,3,3,6,6],6,1500),([1,1,1,2,3,4],3,1000),([1,1,1,1,2,3],4,1100),([5,5,5,5,5,1],6,2100),([6,6,6,2,3,5],4,650),([4,4,4,4,4,4],6,3000),([1,5,2,2,3,4],2,150),([1,1,5,5,3,3],6,1500)]:
        g.evaluate("d=>{Object.assign(S,{dice:d,kept:[0,0,0,0,0,0],pick:[0,0,0,0,0,0],run:0,thrown:true});draw()}", dice); g.click('#gAll')
        got = (g.evaluate('S.pick.filter(Boolean).length'), int(g.inner_text('#gSum i'))); assert got == (keep, want), (dice, got, want)
    g.evaluate("()=>{Object.assign(S,{dice:[2,3,4,4,4,6],pick:[0,0,0,0,0,0]});draw()}"); g.locator('#gDice .die').nth(0).click(); assert "doesn't score" in g.inner_text('#gHint')
    g.locator('#gDice .die').nth(3).click(); assert g.inner_text('#gSum i') == '+400'; print('goat: scoring ok')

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
            for k in ('trains', 'eights', 'hearts', 'goat'):
                if k == 'hearts' and n == 2: continue
                g = page(b, w, h); out = {}
                if n == 2 and k == 'trains': shot(g, f'home-{w}x{h}'); out['home'] = g.evaluate(FIT)
                g.click(f'[data-play={k}]'); m = min(n, 6) if k == 'hearts' else n
                while g.locator('.pl').count() < m: g.click('#add')
                for q in range(m):
                    if g.locator('.pl').nth(q).locator('[data-bot]').get_attribute('aria-pressed') == 'true': g.locator('.pl').nth(q).locator('[data-bot]').click()
                g.wait_for_timeout(120); shot(g, f'setup-{k}-{w}x{h}-{n}'); g.click('#start'); g.wait_for_timeout(250); out['pass'] = g.evaluate(FIT); (g.click('#gThrow') if k == 'goat' else g.locator('#see:visible').click()); g.wait_for_timeout(1900 if k == 'goat' else 120); out['hand'] = g.evaluate(FIT); shot(g, f'{k}-{w}x{h}-{n}')
                bad = {a: v for a, v in out.items() if v}
                if bad: print('  off screen', k, w, h, m, 'players', bad)
                g.context.close()
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(); moved(b); touch(b); touch(b, True); goat_scores(b); goat(b, 2); goat(b, 5, 0, True); goat(b, 4, 3); dice(b); trains(b, 2, 9); trains(b, 4, 9, 0); trains(b, 3, 12, 3, False); trains(b, 6); trains(b, 8)
        for n, l in ((2, 3), (4, 3), (8, 1)): cards(b, 'eights', n, l)
        for n, l in ((3, 1), (4, 4), (5, 1), (6, 1)): cards(b, 'hearts', n, l)
        cards(b, 'eights', 4, 1, 3); cards(b, 'hearts', 4, 1, 3); cards(b, 'hearts', 4, 1, 2)
        for k, L in (('dice', 0), ('goat', 0), ('trains', 3), ('eights', 3), ('hearts', 4)): league(b, k, [1, 2, 3, 3] if k in ('dice', 'goat') else [1, 2, 3, 2], int(os.environ.get('LEAGUE', 2)), L)
        layouts(b); b.close()
    assert not errors, errors; print('all good')
