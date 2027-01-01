#!/usr/bin/env python3
"""Computers against computers, with drawing switched off, so levels can be compared over hundreds of games.
Run: python3 tests/league.py trains 200 2323     (game, how many games, one level per seat)"""
import sys
from playwright.sync_api import sync_playwright
import play as T
SETUP = "{window.setTimeout=f=>{const c=new MessageChannel();c.port1.onmessage=()=>f();c.port2.postMessage(0);return 0}}"
RUN = """async([id,n,lv,len])=>{enter(id);for(const f of['draw','save','face','burst','arp','buzz','pop','tone','shake','record','botTick'])window[f]=()=>{};
 const out=[];for(let k=0;k<n;k++){const r=k%lv.length,L=[...lv.slice(r),...lv.slice(0,r)];S.phase='setup';S.first=k;S.players=L.map((b,i)=>({...seat(i,0),bot:b,n:'B'+i}));if(len)S.len=len;begin();let g=0;
 while(S.phase!=='over'&&g++<200000){if(S.phase==='round')G.next();else if(!busy){if('seen'in S)S.seen=true;G.bot(me().bot)}await new Promise(r=>setTimeout(r))}
 if(S.phase!=='over')throw Error('stuck');const W=winners();S.players.forEach(p=>out.push([p.bot,G.total(p),W.includes(p)?1/W.length:0]))}return out}"""
def run(b, game, n, levels, length=0, patch=None):
    c = b.new_context(reduced_motion='reduce', service_workers='block'); g = c.new_page(); g.add_init_script(SETUP)
    if patch:
        f, pairs = patch; src = (T.ROOT / f).read_text()
        for x, y in pairs: assert src.count(x) == 1, x; src = src.replace(x, y)
        g.route('**/' + f + '*', lambda r: r.fulfill(body=src, content_type='text/javascript'))
    g.set_default_timeout(0); g.goto(T.URL, wait_until='domcontentloaded'); g.wait_for_function("()=>typeof GAMES!=='undefined'&&Object.keys(GAMES).length>3")
    res = g.evaluate(RUN, [game, n, levels, length]); c.close(); out = {}
    for l in sorted(set(levels)):
        q = [r for r in res if r[0] == l]; out[['', 'easy', 'medium', 'hard'][l]] = (round(sum(r[1] for r in q) / len(q), 1), f"{100 * sum(r[2] for r in q) / len(q):.0f}% won")
    return out
if __name__ == '__main__':
    with sync_playwright() as p:
        print(run(p.chromium.launch(), sys.argv[1], int(sys.argv[2]), [int(x) for x in sys.argv[3]]))
