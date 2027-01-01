/* Crazy Eights: match the suit or the number, eights are wild, first to empty their hand wins the round. Traditional rules, own art. */
(()=>{
const HTML=`<section class="stage" id="eStage" data-on="eights"><svg class="hero" viewBox="0 0 400 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-on="eights:setup,over,round"></svg><h1 class="title" id="eWho" data-on="eights:setup,over,round"></h1><div id="eTable" data-on="eights:play"></div></section>
<section class="panel handP" id="eHand" data-on="eights:play"></section>`;
const OPTIONS=`<div id="eOpts" data-on="eights:setup"></div>
<button class="sw" data-on="eights:setup" data-sw="acts" role="switch"><span>Action cards<small>Twos draw two, queens skip, aces reverse</small></span><i></i></button>`;
const HOW=`<details data-on="eights"><summary>How to play</summary>
<p>Get rid of your cards. On your turn, play one that matches the top card's suit or number. Eights are wild: play one any time, then choose the suit that comes next.</p>
<p>If you can't or don't want to play, draw a card. You can play it straight away if it fits, otherwise end your turn. When the pack runs out, the played cards are shuffled back in.</p>
<p>With action cards on, a two makes the next player draw two and miss their turn, unless they play a two of their own, which passes four on, and so on. A queen skips the next player. An ace changes direction, and does nothing with two players.</p>
<p>The round ends when someone is out of cards. Everyone else scores what they hold: 50 for an eight, 10 for a jack, queen or king, 1 for an ace, and the number on the rest. Lowest total wins.</p></details>`;
const SUN='#ffc93c',scene=()=>`<rect width="400" height="190" fill="#c9a9ff"/><path d="M200 210L-40 20H60zM200 210L130-40H270zM200 210L340 20H440z" fill="#b78ffb"/><path d="M0 168Q200 140 400 168V190H0z" fill="#8f63e0"/>${cardArt(null,70,136,-24,1)}${cardArt([13,0],112,118,-14,1.150)}${cardArt([8,1],166,106,-5,1.300)}${cardArt([8,0],226,106,6,1.300)}${cardArt([12,3],284,118,15,1.150)}${cardArt(null,328,136,25,1)}`;
const ART=`<svg viewBox="60 20 280 165" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene()}</svg>`;

/* ---------- rules ---------- */
const N=()=>S.players.length,top_=()=>S.pile[S.pile.length-1],LENS=[[1,'1 round'],[3,'3 rounds'],[6,'6 rounds']];
const fits=c=>S.owe?c[0]===2:c[0]===8||c[1]===S.suit||c[0]===top_()[0];
const worth=c=>c[0]===8?50:c[0]===14?1:Math.min(10,c[0]);
const spare=()=>S.deck.length+S.pile.length-1;
function take(){if(!S.deck.length&&S.pile.length>1){const t=S.pile.pop();S.deck=shuffle(S.pile);S.pile=[t];cardShuffle()}return S.deck.pop()}

/* ---------- flow ---------- */
let fresh=null;
const settle=ms=>{busy=true;draw();return wait(ms)};
function deal(){const d=shuffle(cardDeck(N()>5?2:1)),n=N()===2?7:5;S.players.forEach(p=>{p.hand=cardSort(d.splice(0,n));p.got=[]});
  let i=d.findIndex(c=>c[0]!==8);const t=d.splice(i,1)[0];Object.assign(S,{deck:d,pile:[t],suit:t[1],dir:1,owe:0,drew:false,lost:false,pick:false,seen:false,passes:0,undo:null});hand.clear();cardShuffle()}
async function play(i,_,from){if(busy||!S.seen)return;const p=me(),c=p.hand[i];if(!c||!fits(c)||S.pick||S.lost)return;wake();snap();
  p.hand.splice(i,1);p.got=[];S.pile.push(c);S.suit=c[1];S.passes=0;hand.clear();fresh={from};cardSnap(.2,.8);cardSwish(0,.5);buzz(15);
  if(!p.hand.length){await settle(1100);endRound(S.turn);return}
  if(c[0]===8){S.pick=true;pop('Eight!');burst(16,.4);save();draw();return}
  after(c)}
async function after(c){let step=1;if(S.acts){if(c[0]===2){S.owe+=2;pop('+'+S.owe)}if(c[0]===12){step=2;pop('Skip!')}if(c[0]===14&&N()>2){S.dir*=-1;pop('Reverse!')}}
  if(me().hand.length===1){tone(660,.1,.12);tone(880,.22,.2)}await settle(950);move(step)}
async function choose(s){if(busy||!S.pick)return;S.pick=false;S.suit=s;tone(523,0,.15);tone(784,.1,.2);if(me().hand.length===1)tone(880,.25,.2);await settle(900);move(1)}
function draw1(){if(busy||S.drew||S.pick)return;wake();seal();const p=me(),n=S.owe||1,got=[];for(let i=0;i<n;i++){const c=take();if(!c)break;got.push(c);cardSwish(i*.11,.6)}
  p.hand.push(...got);cardSort(p.hand);p.got=got.map(cardKey);S.lost=S.owe>0;S.owe=0;S.drew=true;S.passes=0;hand.clear();buzz(12);save();draw()}
function stop(){if(busy||S.pick)return;if(!S.drew)S.passes++;S.owe=0;if(S.passes>=N()){endRound(null);return}move(1)}
function move(step){busy=false;const was=S.turn;me().got=[];S.turn=(((S.turn+S.dir*step)%N())+N())%N();S.drew=S.lost=false;hand.clear();S.seen=S.turn===was;save();draw();face()}
function endRound(w){S.out=w;if(w!=null){S.players[w].rw++;burst(140);arp([523,659,784,1047]);buzz([60,40,120])}closeRound(S.players.map(p=>sum(p.hand.map(worth))))}
function next(){if(S.round+1>=S.len){S.undo=null;celebrate()}else{S.round++;S.turn=(S.first-1+S.round)%N();S.phase='play';deal()}save();draw();face()}

/* ---------- drawing ---------- */
function message(){if(S.lost)return'You picked those up and miss this turn.';
  if(S.owe)return me().hand.some(fits)?`Play a two, or draw ${S.owe} and miss your turn`:`You have to draw ${S.owe} and miss your turn`;
  if(hand.sel!=null)return'Tap the pile, or the card again';
  if(S.drew)return me().hand.some(fits)?'Play a card, or end your turn':"Nothing fits. That's your turn.";
  return me().hand.some(fits)?`Match ${SUITS[S.suit]}${top_()[0]===8?'':` or ${rankText(top_()[0])}`}`:spare()?'Nothing fits. Draw a card.':'Nothing fits and the pack is empty.'}
function drawTable(){const t=top_(),can=!busy&&!me().bot&&S.seen&&!S.drew&&!S.pick&&spare()>0,old=S.pile.slice(-4,-1);
  $('eTable').innerHTML=`<div class="top1"><div><b>${esc(name(me()))}'s turn</b>Round ${S.round+1} of ${S.len}</div>${N()>2?`<svg class="turnw" viewBox="0 0 44 44" role="img" aria-label="${S.dir>0?'Play goes left to right':'Play goes right to left'}"><g fill="none" stroke="#211a33" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round" ${S.dir>0?'':'transform="matrix(-1 0 0 1 44 0)"'}><path d="M6 22h30M26 11l11 11-11 11"/></g></svg>`:''}</div>
  <div class="seats">${S.players.map((p,i)=>`<div class="${i===S.turn?'on':p.hand.length===1?'low':''}">${pav(p,26)}${esc(name(p))} <b>${p.hand.length}</b></div>`).join('')}</div>
  <div class="mid"><button class="stock" id="eDraw" ${can?'':'disabled'} aria-label="Draw, ${S.deck.length} cards left">${S.deck.length?cardBack()+(S.deck.length>1?cardBack():''):'<span class="cd" style="border:3px dashed #211a3366"></span>'}<small>${S.deck.length} left</small></button>
  <button class="disc ${S.seen&&hand.lit(0)?'go':''}" data-t="0" aria-label="Played cards, ${cardName(t)} on top">${old.map((c,i)=>cardHtml(c,'old').replace('class="cd old"',`class="cd old" style="transform:rotate(${((c[0]*37+c[1]*53)%21)-10}deg)"`)).join('')}${cardHtml(t,'now')}</button>
  <div class="want">${S.owe?`<b style="font:400 34px/1 var(--show)">+${S.owe}</b>to draw`:S.pick?'':`${suitIcon(S.suit)}${t[0]===8?'wanted':`or ${rankText(t[0])}`}`}</div></div>`}
function drawHand(){const e=eye(),H=$('eHand');if(e<0){H.innerHTML=botCard(me());return}
  const p=S.players[e],n=p.hand.length,mine=e===S.turn;
  if(mine&&!S.seen){H.innerHTML=passCard(p,`${n} ${n===1?'card':'cards'} in hand${S.owe?`, and ${S.owe} to draw`:''}`,'cards');return}
  if(S.pick&&mine){H.innerHTML=`<p class="msg">Which suit comes next?</p><div class="pick4">${[0,1,2,3].map(s=>`<button data-suit="${s}" aria-label="${SUITS[s]}">${suitIcon(s)}</button>`).join('')}</div>${hand.html(90)}`;return}
  const more=spare()>0;
  H.innerHTML=`<p class="msg" role="status">${!mine?esc(name(me()))+' is thinking...':busy?'':message()}</p>${hand.html(Math.max(120,Math.min(240,app.clientHeight*.3)))}<div class="acts">${!mine?'<button class="big alt" disabled>Wait for your turn</button>':''}${undoBtn()}${!mine?'':S.drew||!more?`<button class="big" id="eEnd" ${busy?'disabled':''}>End turn</button>`:`<button class="big ${p.hand.some(fits)?'alt':''}" id="eDraw2" ${busy?'disabled':''}>${S.owe?`Draw ${S.owe} cards`:'Draw a card'}</button>`}</div>`}
function drawAll(){const g=S.phase;if(g==='play'){drawTable();drawHand();if(fresh)flyTo($('eTable').querySelector('.now'),fresh.from)}
  else{$('eWho').textContent=g==='round'?(S.out!=null?name(S.players[S.out])+' is out!':'Nobody can move'):headline();$('eStage').querySelector('.hero').innerHTML=scene();
    if(g==='setup')$('eOpts').innerHTML=segs('len','Game length',LENS);
    if(g==='round')roundPanel({note:`Round ${S.round+1} of ${S.len}. Cards left in hand count against you.`,last:S.round+1>=S.len,under:p=>p.hand.map(c=>cardHtml(c)).join('')})}
  fresh=null}

addGame({id:'eights',title:'Crazy Eights',art:ART,html:HTML,options:OPTIONS,how:HOW,key:'clatter-eights-v1',min:2,max:8,low:true,color:COL[6],stage:'eStage',sound:null,
  fresh:()=>({phase:'setup',flip:true,mute:false,turn:0,first:0,len:3,acts:true,undo:null}),
  enter(){hand.clear();fresh=null;if(S.phase==='setup')S.players.forEach(p=>{delete p.hand;delete p.rs})},
  deal(){S.players.forEach(p=>{p.rs=[];p.rw=0});S.round=0;deal()},
  draw:drawAll,bot:l=>bot(l),total:roundTotal,sheet:roundSheet,next,
  result:p=>({x:p.rw,r:p.rs.length}),val:x=>x.s/(x.r||1),show:v=>(Math.round(v*10)/10).toString(),x:['round won','rounds won']});

/* ---------- computer player ---------- */
function bot(lvl){const p=me(),n=[0,0,0,0];p.hand.forEach(c=>{if(c[0]!==8)n[c[1]]++});
  if(S.pick){choose(lvl===1?Math.random()*4|0:bestOf([0,1,2,3],s=>n[s]));return}
  const O=S.lost?[]:p.hand.map((c,i)=>({c,i})).filter(o=>fits(o.c));
  if(!O.length){if(!S.drew&&spare())draw1();else stop();return}
  if(slip(lvl)){play(choice(O).i,0);return}
  const after1=S.players[((S.turn+S.dir)%N()+N())%N()],low=Math.min(...S.players.filter(q=>q!==p).map(q=>q.hand.length));
  const o=bestOf(O,({c})=>{if(p.hand.length===1)return 99;
    if(c[0]===8)return low<3&&lvl>2?30:-20; // save it, unless someone is about to go out and it would cost 50
    let s=worth(c);if(lvl>2){s+=n[c[1]]*3; // stay in a suit we can follow up
      if(S.acts&&after1.hand.length<4)s+=c[0]===2?16:c[0]===12?13:c[0]===14&&N()>2?9:0;else if(S.acts&&c[0]===2)s-=3}
    return s});
  play(o.i,0)}

/* ---------- input ---------- */
const hand=Hand({panel:$('eHand'),board:$('eTable'),draw:c=>cardHtml(c),ratio:1.4,most:64,items:()=>S.players[Math.max(0,eye())].hand,targets:i=>eye()===S.turn&&S.seen&&!S.pick&&!S.lost&&fits(me().hand[i])?[0]:[],
  cls:i=>{const p=S.players[Math.max(0,eye())];return(p.got||[]).includes(cardKey(p.hand[i]))?'fresh':''},label:i=>cardName(S.players[Math.max(0,eye())].hand[i]),onPlay:play,onPick:()=>draw(),tick:cardTick});
$('eHand').onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;if(b.id==='see'){wake();S.seen=true;S.undo=null;cardSwish(0,.5);cardSwish(.06,.4);save();draw()}
  if(b.id==='eDraw2')draw1();if(b.id==='eEnd')stop();if(b.dataset.suit)choose(+b.dataset.suit)};
$('eTable').addEventListener('click',e=>{if(e.target.closest('#eDraw')&&S.seen&&!me().bot)draw1()});
})();
