/* Computer players. A seat with p.bot set (1 easy, 2 medium, 3 hard) is played by the computer.
   A game joins in by adding bot(level): take one step for me(), using the same functions a person's taps use.
   It is called again after every redraw until the turn is over. Play fair: look only at me()'s hand and what's on the table.
   eye()       whose hand may be on screen: the player to move, or the only person while computers play, or -1 for nobody
   seal()      call when a player learns something new, so a move can't be taken back    */
const LEVELS=['','Easy','Medium','Hard'],BOTN=['Bolt','Pixel','Cog','Widget','Gizmo','Sprocket','Dynamo','Beep'];
const BOTPIC='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#e9e4f1"/><path d="M20 4v7" stroke="#211a33" stroke-width="3"/><circle cx="20" cy="5" r="3.500" fill="#dd3b2e"/><rect x="7" y="11" width="26" height="21" rx="6" fill="#211a33"/><rect x="11" y="16" width="7" height="7" rx="2" fill="#ffc93c"/><rect x="22" y="16" width="7" height="7" rx="2" fill="#ffc93c"/><path d="M14 27.500h12" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><path d="M4 18v8M36 18v8" stroke="#211a33" stroke-width="4" stroke-linecap="round"/></svg>');
const pav=(p,w)=>av(name(p),p.c,p.bot?BOTPIC:p.pid&&facePic(p.pid),w);
const humans=()=>S.players.filter(p=>!p.bot).length;
const eye=()=>!me().bot?S.turn:humans()===1?S.players.findIndex(p=>!p.bot):-1;
const seal=()=>{if(!me().bot)S.undo=null};
const botName=()=>BOTN.find(n=>!S.players.some(p=>same(p.n,n)))||'Robot';
const botCard=p=>`<div id="cover">${pav(p,64)}<p class="note">${esc(name(p))} is thinking...</p></div>`;
/* with one person there's nobody to hide from, so undo sits beside the hand instead of on the cover */
const undoBtn=()=>humans()===1&&S.undo&&!busy&&!me().bot?'<button class="big alt" data-undo style="flex:.8">Undo</button>':'';
let botTimer=0;
function botTick(){clearTimeout(botTimer);if(!G||!G.bot||S.phase!=='play'||busy||!me().bot)return;
  botTimer=setTimeout(()=>{if(!G||S.phase!=='play'||busy||!me().bot)return;if('seen'in S)S.seen=true;G.bot(me().bot)},calm?40:480+Math.random()*350)}
/* setup: change a seat between person and computer, and its level */
function seatBot(p,on){if(on){p.bot=2;p.n=p.n.trim()&&!p.pid?p.n:botName();p.pid=null;p.wins=0}else{p.bot=0;p.n='';p.wins=0}}
$('pls').addEventListener('click',e=>{const b=e.target.closest('[data-bot],[data-lvl]');if(!b)return;const p=S.players[b.dataset.bot??b.dataset.lvl];if(b.dataset.lvl!=null)p.bot=p.bot%3+1;else seatBot(p,!p.bot);save();draw()});
$('addBot').onclick=()=>{const blank=S.players.find((p,i)=>i&&!p.bot&&!p.n.trim());if(!blank)$('add').click();const p=blank||S.players[S.players.length-1];seatBot(p,true);save();draw()};
/* easy plays anything legal; medium plays well but slips up now and then */
const slip=(lvl,odds=.3)=>lvl===1||(lvl===2&&Math.random()<odds);
const choice=a=>a[Math.random()*a.length|0];
const bestOf=(a,f)=>{let b=null,m=-Infinity;for(const x of a){const v=f(x)+Math.random()*.01;if(v>m){m=v;b=x}}return b};
