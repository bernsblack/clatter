/* Trains: a domino game. Own names and art, traditional rules (the game often called Mexican Train). */
(()=>{
const HTML=`<section id="rail" data-on="trains"><svg id="hero" viewBox="0 0 400 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-on="trains:setup,over,round"></svg><h1 id="tWho" class="title"></h1><div id="yard" data-on="trains:play"></div></section>
<section class="panel handP" id="hand" data-on="trains:play"></section>`;
const OPTIONS=`<div id="tOpts" data-on="trains:setup"></div>
<button class="sw" id="firstS" data-on="trains:setup" data-sw="long" role="switch"><span>Long first turn<small>Lay as many tiles as you can to begin</small></span><i></i></button>
<button class="sw" id="numS" data-on="trains:setup" data-sw="nums" role="switch"><span>Numbers instead of dots<small>Easier to read on a small screen</small></span><i></i></button>`;
const MENU=`<button class="sw" data-on="trains:play,round" data-sw="nums" role="switch"><span>Numbers instead of dots</span><i></i></button>`;
const HOW=`<details data-on="trains"><summary>How to play</summary>
<p>This is the classic domino game often called Mexican Train. Get rid of your tiles by adding them to trains, where touching ends must match. Every train starts from the same double, shown at the top, and the lowest score after the last round wins.</p>
<p>On your turn, add one tile to your own train, to the shared train, or to any train marked Open. If nothing fits, draw a tile. If that doesn't fit either, your train opens and anyone can use it until you play on it again.</p>
<p>Play a double and you go again, because it has to be covered. If you can't cover it, nobody may play anywhere else until someone does. If no tile left can cover it, it's let go.</p>
<p>A round ends when someone runs out of tiles, or nobody can move. Everyone scores the dots still in their hand.</p></details>`;

/* ---------- rules ---------- */
const DEAL={12:[0,0,15,15,15,12,12,11,11],9:[0,0,15,13,11]};
const LENS=[[3,'3 rounds'],[6,'6 rounds'],[0,'All rounds']];
const N=()=>S.players.length,MEX=()=>N(); // trains are numbered by player, then the shared one
const train=i=>i===MEX()?S.mex:S.players[i].train;
const end=i=>{const t=train(i).t;return t.length?t[t.length-1][1]:S.engine};
const rounds=()=>S.len||S.set+1;
const opening=()=>S.long&&!me().went;
const spots=()=>S.dbl!=null?[S.dbl]:opening()?[S.turn]:[S.turn,MEX(),...S.players.map((p,i)=>i).filter(i=>i!==S.turn&&train(i).open)];
const fits=(t,i)=>t.includes(end(i));
const legal=t=>spots().filter(i=>fits(t,i));
const canPlay=()=>me().hand.some(t=>legal(t).length);
function place(h,i){const p=me(),e=end(i),t=p.hand.splice(h,1)[0],o=t[0]===e?t:[t[1],t[0]];
  p.line=h===0&&p.line?p.line-1:0;train(i).t.push(o);if(i===S.turn)p.train.open=false;if(S.dbl===i)S.dbl=null;
  S.passes=0;S.built=(S.built||0)+1;
  if(o[0]===o[1]){S.dbl=i;S.drew=false;
    // once every tile with that number is out, nothing could ever cover it, so it is let go
    const v=o[0];if(![...S.bone,...S.players.flatMap(q=>q.hand)].some(x=>x.includes(v)))S.dbl=null}
  return o}
function lineUp(){const p=me(),h=p.hand,L=dominoLine(h,end(S.turn));let e=end(S.turn);const run=L.map(i=>{const t=h[i],o=t[0]===e?t:[t[1],t[0]];e=o[1];return o});
  const rest=h.filter((_,i)=>!L.includes(i)).map(t=>[Math.min(...t),Math.max(...t)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);p.hand=[...run,...rest];p.line=run.length}
const lineReady=()=>{const p=me();return p.line>1&&spots().includes(S.turn)&&p.hand[0][0]===end(S.turn)};

/* ---------- flow ---------- */
let fresh=null;
const toot=()=>{for(const f of[466,587,698]){tone(f,0,.22,'square',.035);tone(f,.3,.55,'square',.035)}};
const settle=ms=>{busy=true;draw();return wait(ms)};
function deal(){if(N()>4&&S.set===9)S.set=12;S.engine=S.set-S.round;const all=shuffle(dominoSet(S.set).filter(([a,b])=>a!==S.engine||b!==S.engine));
  const n=DEAL[S.set][N()];S.players.forEach(p=>{p.hand=all.splice(0,n).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);p.train={t:[],open:false};p.went=false;p.line=0});
  Object.assign(S,{bone:all,mex:{t:[]},dbl:null,drew:false,seen:false,passes:0,built:0,undo:null});hand.clear();
  for(let i=0;i<16;i++)hitDie(Math.random()<.6?'clunk':'clink',i*.045+Math.random()*.03,.15+Math.random()*.3,Math.random()-.5)}
/* what happens after a tile lands */
async function after(i){const p=me();
  if(!p.hand.length){await settle(1100);endRound(S.turn);return}
  if(S.dbl!=null||(opening()&&canPlay())){busy=false;save();draw();return}
  await settle(950);endTurn()}
function play(h,i,from){if(busy||!S.seen)return;const t=me().hand[h];if(!t||!legal(t).includes(i))return;wake();snap();const o=place(h,i);hand.clear();fresh={i,from};clack(0,.85);buzz(18);
  if(o[0]===o[1]){pop('Double!');burst(18,.4);tone(784,.05,.2)}busy=true;draw();after(i)}
async function layLine(){if(busy||!lineReady())return;wake();snap();const n=me().line,i=S.turn;
  for(let k=0;k<n;k++){const b=document.querySelector('#hand [data-h]'),from=b&&b.getBoundingClientRect();place(0,i);hand.clear();fresh={i,from};clack(0,.6+k*.03,-.3+k*.05);buzz(12);await settle(230)}
  if(n>4){pop(n+' tiles!');burst(20+n*6,.4);toot()}after(i)}
function draw1(){if(busy||canPlay()||S.drew||!S.bone.length)return;wake();seal();const p=me();p.hand.push(S.bone.pop());S.drew=true;S.passes=0;clack(0,.45);buzz(12);
  if(!canPlay()){p.train.open=true;tone(330,.1,.25,'triangle',.15,200)}fresh={drawn:true};save();draw()}
function endTurn(pass){busy=false;const p=me();if(pass){p.train.open=true;if(!S.bone.length)S.passes++}
  p.went=true;S.built=0;S.drew=false;hand.clear();
  if(S.passes>=N()){endRound(null);return}
  S.turn=(S.turn+1)%N();S.seen=false;save();draw();face()}
function endRound(w){busy=false;S.players.forEach((p,i)=>{p.rs.push(dominoPips(p.hand));if(i===w)p.rw++});S.out=w;S.phase='round';
  if(w!=null){burst(140);toot();buzz([60,40,120])}else tone(220,0,.4,'sawtooth',.08,90);save();draw();face()}
function nextRound(){if(S.round+1>=rounds()){S.undo=null;celebrate();toot()}else{S.round++;S.turn=(S.first-1+S.round)%N();S.phase='play';deal()}save();draw();face()}

/* ---------- drawing ---------- */
const loco=(c,x='')=>`<svg viewBox="0 0 56 38" aria-hidden="true">${x}<path d="M10 11V4h9v7" fill="#211a33"/><rect x="7.500" y="1" width="14" height="5" rx="2" fill="#211a33"/><path d="M3 20a9 9 0 0 1 9-9h20v17H3z" fill="${c}"/><path d="M3 22h29v6H3z" fill="#211a3326"/><rect x="25" y="8" width="6" height="4" rx="2" fill="#211a33"/><path d="M30 3h24v25H30z" fill="${c}"/><path d="M28 1h28v4H28z" fill="#211a33"/><path d="M1 28h53v4H3z" fill="#211a33"/><path d="M0 35l5-7h4v7z" fill="#211a33"/>${[[13,31,5.5],[26,31,5.5],[43,30,7]].map(([a,b,r])=>`<circle cx="${a}" cy="${b}" r="${r}" fill="#211a33"/><circle cx="${a}" cy="${b}" r="${r*.45}" fill="#fff"/>`).join('')}</svg>`;
function row(i){const mex=i===MEX(),p=S.players[i],t=train(i),mine=i===S.turn,on=spots().includes(i),s=S.seen&&hand.lit(i),e=end(i),open=!mex&&t.open;
  const label=mex?'Shared train':name(p)+"'s train";
  return`<button class="trk ${mine?'mine':''} ${s?'go':''} ${on?'':'shut'}" data-t="${i}" aria-label="${esc(label)}, needs ${e}${open?', open':''}"><span class="eng">${loco(mex?'#ffffff':COL[p.c])}${mex?'':pav(p,20)}</span><span class="cars">${t.t.map((x,k)=>dominoTile(x,false,S.dbl===i&&k===t.t.length-1?'hot':'')).join('')}<span class="sock"><i class="r${e}"></i></span>${t.t.length?'':`<p>${esc(label)}</p>`}${open?'<span class="gap"></span>':''}</span>${open?'<span class="flag">Open</span>':''}</button>`}
function message(){const p=me(),where=S.dbl===MEX()?'the shared train':S.dbl===S.turn?'your train':S.dbl!=null?name(S.players[S.dbl])+"'s train":'';
  if(S.drew&&!canPlay())return'No luck, that one doesn\'t fit. Your train is now open.';
  if(S.drew)return'That one fits. Play it.';
  if(!canPlay())return S.bone.length?(S.dbl!=null?`Nothing covers the double ${end(S.dbl)}. Draw a tile.`:'Nothing fits. Draw a tile.'):'Nothing fits and the pile is empty.';
  if(S.dbl!=null)return`Cover the double ${end(S.dbl)} on ${where}`;
  if(hand.sel!=null)return legal(p.hand[hand.sel]).length>1?'Tap a lit train':'Tap the lit train, or the tile again';
  if(opening())return S.built?'Keep going on your own train':'First turn: lay all you can on your own train';
  return'Tap or drag a tile to a train'}
function drawHand(){const e=eye(),H=$('hand');if(e<0){H.innerHTML=botCard(me());return}
  const p=S.players[e],mine=e===S.turn;
  if(mine&&!S.seen){H.innerHTML=passCard(p,`${p.hand.length} ${p.hand.length===1?'tile':'tiles'} in hand${S.dbl!=null?`, and a double ${end(S.dbl)} to cover`:''}`);return}
  const n=p.hand.length,room=Math.max(104,Math.min(230,app.clientHeight*(N()>5?.235:.285))),play=!busy&&canPlay();
  const line=mine&&lineReady(),act=busy||!mine?'':line&&(opening()||p.line===n)?`<button class="big" id="lay">Lay my line (${p.line})</button>`:play?(opening()&&S.built&&S.dbl==null?'<button class="big" id="done">End turn</button>':''):!S.drew&&S.bone.length?'<button class="big" id="drawB">Draw a tile</button>':'<button class="big" id="pass">End turn</button>';
  H.innerHTML=`<p class="msg" role="status">${!mine?esc(name(me()))+' is thinking...':busy?'':message()}</p>${hand.html(room)}<div class="acts"><button class="big alt" id="lineB" ${busy||n<2||!mine?'disabled':''}>Line up</button>${undoBtn()}${act}</div>`}
function drawTrains(){const g=S.phase,app_=app.classList;app_.toggle('nums',!!S.nums);
  if(g==='play'){
    const order=[MEX(),...S.players.map((_,i)=>i)],keep={};document.querySelectorAll('#yard .cars').forEach(c=>keep[c.parentNode.dataset.t]=c.scrollLeft);
    $('yard').innerHTML=`<div class="sig">${dominoTile([S.engine,S.engine],false)}<div><b>${esc(name(me()))}'s turn</b><small>Round ${S.round+1} of ${rounds()}, trains start on ${S.engine}</small></div><span class="pile"><strong>${S.bone.length}</strong>in pile</span></div>`+order.map(row).join('');
    drawHand();const y=$('yard'),r=y.querySelector('.trk');if(r)y.style.setProperty('--h',Math.max(16,Math.min(27,r.clientHeight*.62))+'px');
    for(const c of y.querySelectorAll('.cars'))c.scrollLeft=1e5;
    const own=y.querySelector(`[data-t="${S.dbl??S.turn}"]`);if(y.scrollHeight>y.clientHeight+2)y.scrollTop=own.offsetTop-y.clientHeight/2;fly()}
  else{$('tWho').textContent=g==='round'?(S.out!=null?name(S.players[S.out])+' is out!':'Nobody can move'):headline();
    $('hero').innerHTML=scene(g==='over'?COL[winners()[0].c]:g==='round'&&S.out!=null?COL[S.players[S.out].c]:COL[0]);
    if(g==='setup')options();if(g==='round')drawRound()}
  fresh=null}
function fly(){if(!fresh||fresh.i==null)return;const r=document.querySelector(`.trk[data-t="${fresh.i}"]`),t=r&&r.querySelectorAll('.tl');if(!t||!t.length)return;r.querySelector('.eng').classList.add('toot');flyTo(t[t.length-1],fresh.from)}
function options(){const five=N()>4,set=five?12:S.set;
  $('tOpts').innerHTML=`<div class="seg" role="group" aria-label="Domino set">${[[12,'Double twelve'],[9,'Double nine']].map(([v,t])=>`<button data-set="${v}" aria-pressed="${set===v}" ${v===9&&five?'disabled':''}>${t}</button>`).join('')}</div><div class="seg" role="group" aria-label="Game length">${LENS.map(([v,t])=>`<button data-len="${v}" aria-pressed="${S.len===v}">${v?t:`All ${set+1}`}</button>`).join('')}</div>`}
const drawRound=()=>roundPanel({note:`Round ${S.round+1} of ${rounds()}. Dots left in hand count against you.`,last:S.round+1>=rounds(),next:`Next round, starting on ${S.engine-1}`,under:p=>p.hand.map(t=>dominoTile(t,false)).join('')});
/* the picture: evening hills and a locomotive pulling dominoes */
function scene(c,low){const car=(x,a,b)=>`<g transform="translate(${x} 118)"><rect x="0" y="33" width="76" height="7" rx="3" fill="#211a33"/><rect x="5" y="2" width="66" height="33" rx="6" fill="#dcd5e8"/><rect x="5" y="0" width="66" height="32" rx="6" fill="#fff"/><path d="M38 5v22" stroke="#211a3355" stroke-width="2"/><g transform="translate(7 1)">${dominoDots(a,1)}</g><g transform="translate(39 1)">${dominoDots(b,1)}</g><path d="M-10 35h14M72 35h6" stroke="#211a33" stroke-width="4"/>${[17,59].map(q=>`<circle cx="${q}" cy="41" r="8" fill="#211a33"/><circle cx="${q}" cy="41" r="3" fill="#fff"/>`).join('')}</g>`;
  return`<rect width="400" height="190" fill="#7fb8ff"/><circle cx="318" cy="74" r="34" fill="#ffc93c"/><path d="M0 128Q60 66 128 108T262 98T400 112V190H0z" fill="#5d9bea"/><path d="M0 146Q90 104 190 138T400 128V190H0z" fill="#35cdbf"/><path d="M0 166h400v24H0z" fill="#e0914f"/><path d="M0 165h400" stroke="#211a33" stroke-width="4"/><path d="M4 173h400" stroke="#211a3366" stroke-width="7" stroke-dasharray="9 13"/>
  <g fill="#fff"><circle cx="92" cy="74" r="9" opacity=".95"/><circle cx="110" cy="58" r="13" opacity=".85"/><circle cx="137" cy="47" r="17" opacity=".7"/></g><g transform="translate(70 89) scale(2)">${loco(c).replace(/<svg[^>]*>|<\/svg>/g,'')}<rect x="36" y="9" width="12" height="9" rx="2" fill="#fff"/></g>${car(194,6,4)}${car(284,4,12)}${car(374,12,9)}`}
const ART=`<svg viewBox="40 20 360 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene(COL[0])}</svg>`;

addGame({id:'trains',title:'Trains',art:ART,html:HTML,options:OPTIONS,menu:MENU,how:HOW,key:'clatter-trains-v1',min:2,max:8,low:true,color:COL[4],stage:'rail',
  sound:{die:'resin',top:'oak',pitch:-3,hard:0,body:2,ring:-2,bright:-1,bounce:0,rattle:0,knock:0,room:0}, // paste new settings from the sound lab here
  fresh:()=>({phase:'setup',flip:true,mute:false,turn:0,first:0,set:12,len:3,long:true,nums:false,undo:null}),
  enter(){hand.clear();if(!DEAL[S.set])S.set=12;if(S.phase==='setup')S.players.forEach(p=>{delete p.hand;delete p.train;delete p.rs})},
  deal(){S.players.forEach(p=>{p.rs=[];p.rw=0});S.round=0;deal()},
  draw:drawTrains,bot:l=>bot(l),total:roundTotal,
  sheet:roundSheet,next:nextRound,
  result:p=>({x:p.rw,r:p.rs.length}),val:x=>x.s/(x.r||1),show:v=>(Math.round(v*10)/10).toString(),x:['round won','rounds won']});

/* ---------- computer player ---------- */
function bot(lvl){const p=me();
  if(!canPlay()){if(!S.drew&&S.bone.length)draw1();else endTurn(true);return}
  if(opening()&&S.dbl==null&&lvl>1){lineUp();if(lineReady()){layLine();return}}
  const O=p.hand.flatMap((t,h)=>legal(t).map(i=>({h,t,i})));
  if(slip(lvl)){const o=choice(O);play(o.h,o.i);return}
  const pipsOf=t=>t[0]+t[1],cover=(o,rest)=>{const v=o.t[0];return rest.some(t=>t.includes(v))};
  const o=bestOf(O,o=>{const rest=p.hand.filter((_,k)=>k!==o.h);let s=pipsOf(o.t);if(!rest.length)return 999;
    if(o.t[0]===o.t[1])s+=cover(o,rest)?14:-16;
    if(o.i===S.turn&&p.train.open)s+=10;
    if(lvl>2){const mine=o.i===S.turn?(o.t[0]===end(o.i)?o.t[1]:o.t[0]):end(S.turn);const L=dominoLine(rest,mine,1500),loose=rest.filter((_,k)=>!L.includes(k));s=s*.4-dominoPips(loose)*.9-L.length*3-dominoPips(rest)*.15;if(o.i!==S.turn)s+=4; // what we'd be stuck with after our best run
      if(Math.min(...S.players.map(q=>q.hand.length))<4)s+=pipsOf(o.t)*1.500} // someone is nearly out: shed the heavy tiles
    return s});
  play(o.h,o.i)}

/* ---------- input: the page parts exist once the game is added ---------- */
const H=$('hand');
const hand=Hand({panel:H,board:$('yard'),draw:t=>dominoTile(t,true),ratio:2,items:()=>S.players[Math.max(0,eye())].hand,targets:i=>eye()===S.turn&&S.seen?legal(me().hand[i]):[],
  cls:i=>{const p=S.players[Math.max(0,eye())];return(i<p.line?'ln ':'')+(fresh&&fresh.drawn&&p===me()&&i===p.hand.length-1?'new':'')},label:i=>S.players[Math.max(0,eye())].hand[i].join(' '),onPlay:play,onPick:()=>draw()});
H.onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;const id=b.id;
  if(id==='see'){wake();S.seen=true;S.undo=null;for(let i=0;i<4;i++)hitDie('clink',i*.04,.15);save();draw()}
  if(id==='lineB'){lineUp();hand.clear();hitDie('clink',0,.2);hitDie('clink',.06,.2);save();draw()}
  if(id==='lay')layLine();if(id==='drawB')draw1();if(id==='pass')endTurn(true);if(id==='done')endTurn()};
$('tOpts').onclick=e=>{const{set,len}=e.target.dataset;if(set)S.set=+set;if(len)S.len=+len;save();draw()};
let lastW=0;const fit=new ResizeObserver(()=>{if(G&&G.id==='trains'&&S.phase==='play'&&!hand.dragging&&app.clientWidth+app.clientHeight*7!==lastW){lastW=app.clientWidth+app.clientHeight*7;draw()}});fit.observe(app);
})();
