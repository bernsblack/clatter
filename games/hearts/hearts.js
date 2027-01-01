/* Hearts: take as few hearts as you can, and avoid the queen of spades. Traditional rules, own art. */
(()=>{
const HTML=`<section class="stage" id="hStage" data-on="hearts"><svg class="hero" viewBox="0 0 400 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-on="hearts:setup,over,round"></svg><h1 class="title" id="hWho" data-on="hearts:setup,over,round"></h1><div id="hTable" data-t="0" data-on="hearts:play"></div></section>
<section class="panel handP" id="hHand" data-on="hearts:play"></section>`;
const OPTIONS=`<div id="hOpts" data-on="hearts:setup"></div>`;
const HOW=`<details data-on="hearts"><summary>How to play</summary>
<p>Points are bad. Every heart you take costs 1 and the queen of spades costs 13. Lowest total wins.</p>
<p>Before most rounds you hand three cards to another player, and who gets them changes each time. Then whoever holds the lowest club leads it.</p>
<p>Follow the suit that was led if you can. If you can't, play anything. The highest card of the suit that was led takes them all, and that player leads next. Nobody can lead a heart until one has been played on another suit, and nobody can give away points on the very first lead, unless they have nothing else.</p>
<p>Take all the hearts and the queen and you shoot the moon: you score 0 and everyone else gets 26.</p>
<p>Three, five or six can play too. A few low cards are left out so everyone gets the same number.</p></details>`;
const big=(x,y,k,c,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k}) translate(-10 -10)" fill="${c}">${SUITP[1]}</g>`;
const scene=()=>`<rect width="400" height="190" fill="#ff8fc4"/>${big(48,84,5,'#ffb3d8',-14)}${big(352,80,5.500,'#ffb3d8',12)}${big(200,60,7,'#ffa3d0')}<path d="M0 170Q200 144 400 170V190H0z" fill="#dd3b2e"/>${cardArt([14,1],92,124,-17,1.150)}${cardArt([13,1],146,112,-7,1.200)}${cardArt([12,0],204,104,2,1.350)}${cardArt([5,1],262,114,10,1.200)}${cardArt([2,2],314,126,19,1.150)}`;
const ART=`<svg viewBox="60 20 280 165" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene()}</svg>`;

/* ---------- rules ---------- */
const N=()=>S.players.length,LENS=[[1,'1 round'],[4,'4 rounds'],[0,'To 100']],OUT={3:['2,3'],4:[],5:['2,3','2,2'],6:['2,3','2,2','3,3','3,2']};
const bad=c=>c[1]===1||(c[1]===0&&c[0]===12),pain=c=>c[1]===1?1:bad(c)?13:0;
const ways=()=>N()===4?[1,3,2,0]:[1,N()-1,0],shift=()=>ways()[S.round%ways().length]; // left, right, (across,) keep
const lowClub=()=>Math.min(...S.players.flatMap(p=>p.hand).filter(c=>c[1]===2).map(c=>c[0]));
function ok(c,h=me().hand){if(!S.trick.length){if(!S.done)return c[1]===2&&c[0]===lowClub();return c[1]!==1||S.broken||h.every(x=>x[1]===1)}
  const s=S.trick[0].c[1];if(h.some(x=>x[1]===s))return c[1]===s;return S.done>0||!bad(c)||h.every(bad)}
const last=()=>S.len?S.round+1>=S.len:S.players.some(p=>roundTotal(p)>=100);

/* ---------- flow ---------- */
let fresh=null,won=-1;
const settle=ms=>{busy=true;draw();return wait(ms)};
function deal(){const d=shuffle(cardDeck().filter(c=>!OUT[N()].includes(c[0]+','+c[1]))),n=d.length/N();S.players.forEach(p=>{p.hand=cardSort(d.splice(0,n));p.got=[];p.give=null;p.pts=0});
  Object.assign(S,{trick:[],gone:[],done:0,broken:false,seen:false,undo:null,stage:shift()?'pass':'trick'});won=-1;hand.clear();S.turn=(S.first-1+S.round)%N();if(!shift())S.turn=leader();cardShuffle()}
const leader=()=>{const l=lowClub();return S.players.findIndex(p=>p.hand.some(c=>c[1]===2&&c[0]===l))};
function give(picks=[...hand.picks]){if(busy||picks.length!==3)return;wake();snap();const p=me();p.give=picks.map(i=>p.hand[i]);p.hand=p.hand.filter((_,i)=>!picks.includes(i));hand.clear();for(let i=0;i<3;i++)cardSwish(i*.08,.6);buzz(12);
  if(S.players.some(q=>!q.give))S.turn=(S.turn+1)%N();
  else{const k=shift();S.players.forEach((q,i)=>{const t=S.players[(i+k)%N()];t.hand.push(...q.give);t.got=q.give.map(cardKey)});S.players.forEach(q=>{cardSort(q.hand);q.give=null});S.stage='trick';S.turn=leader()}
  S.seen=false;save();draw();face()}
function lay(i,from){const p=me(),c=p.hand.splice(i,1)[0];S.trick.push({p:S.turn,c});S.gone.push(c);p.got=[];hand.clear();fresh={from};cardSwish(0,.5);cardSnap(.2,.8);buzz(15);
  if(c[1]===0&&c[0]===12){pop('The queen!');tone(196,.1,.5,'sawtooth',.07,110);shake(6)}
  else if(c[1]===1&&!S.broken){S.broken=true;pop('Hearts!');burst(20,.4)}}
function winner(){const s=S.trick[0].c[1];return S.trick.filter(x=>x.c[1]===s).sort((a,b)=>b.c[0]-a.c[0])[0].p}
async function play(i,_,from){if(busy||!S.seen||S.stage!=='trick')return;const c=me().hand[i];if(!c||!ok(c))return;wake();snap();lay(i,from);
  if(S.trick.length<N()){await settle(750);busy=false;S.turn=(S.turn+1)%N();S.seen=false;save();draw();face();return}
  finish()}
/* the trick is full: show who takes it, then carry on */
async function finish(){const who=S.turn;won=winner();const pts=sum(S.trick.map(x=>pain(x.c)));if(pts)tone(220,.3,.3,'triangle',.15,140);else tone(660,.3,.15);await settle(1700);
  S.players[won].pts+=pts;S.trick=[];S.done++;S.turn=won;won=-1;cardSwish(0,.5);
  if(!me().hand.length){endRound();return}
  if(me().hand.length===1){ // the last cards play themselves, there's nothing left to choose
    S.undo=null;S.seen=false;save();face();await settle(900);for(let k=0;k<N();k++){if(k)S.turn=(S.turn+1)%N();lay(0);await settle(650)}finish();return}
  busy=false;S.seen=S.turn===who;save();draw();face()}
function endRound(){const m=S.players.findIndex(p=>p.pts===26);S.moon=m;if(m>=0){S.players[m].mn++;pop('Moon!');burst(200);arp([523,659,784,1047,1319])}else burst(60);buzz([60,40,120]);closeRound(S.players.map((p,i)=>m<0?p.pts:i===m?0:26))}
function next(){if(last()){S.undo=null;celebrate()}else{S.round++;S.phase='play';deal()}save();draw();face()}

/* ---------- drawing ---------- */
const target=()=>S.players[(S.turn+shift())%N()];
function drawTable(){const n=N(),H=$('hTable'),base=eye()<0?S.turn:eye();H.classList.toggle('go',S.seen&&hand.lit(0));
  const seat=(p,i)=>{const r=(i-base+n)%n,a=Math.PI/2+r*2*Math.PI/n,x=50+Math.cos(a)*(n>4?35:36),y=51+Math.sin(a)*(n===3?30:31),t=S.trick.find(z=>z.p===i);
    return`<div class="seat ${i===S.turn?'on':''} ${i===won?'won':''}" style="left:${x}%;top:${y}%"><p>${pav(p,24)}<span>${esc(name(p))}</span>${p.pts?`<span class="pts" style="overflow:visible">${p.pts}</span>`:''}</p>${S.stage==='pass'?(p.give?cardBack():'<span class="cd hole"></span>'):t?cardHtml(t.c,S.trick[S.trick.length-1]===t?'now':''):'<span class="cd hole"></span>'}</div>`};
  H.innerHTML=`<div class="cap">Round ${S.round+1}${S.len?' of '+S.len:', to 100'}</div>${S.players.map(seat).join('')}<div class="hub">${S.stage==='pass'?'Everyone hands on three cards':won>=0?`${esc(name(S.players[won]))} takes ${sum(S.trick.map(x=>pain(x.c)))||'no points'}${sum(S.trick.map(x=>pain(x.c)))?'':''}`:S.trick.length?`${suitIcon(S.trick[0].c[1])}was led`:`<span class="${S.broken?'':'shut'}">${suitIcon(1)}</span>${S.broken?'Hearts are open':'Hearts are closed'}`}</div>`}
function message(){if(S.stage==='pass')return hand.picks.length<3?`Choose three cards for ${esc(name(target()))}`:`Hand these to ${esc(name(target()))}?`;
  if(hand.sel!=null)return'Tap the table, or the card again';
  if(!S.trick.length)return S.done?(S.broken?'You lead. Play anything.':'You lead. No hearts yet.'):'You have the lowest club. Lead it.';
  const s=S.trick[0].c[1];return me().hand.some(c=>c[1]===s)?`Follow with ${SUITS[s]}`:S.done?`No ${SUITS[s]}, so play anything`:`No ${SUITS[s]}. No points on the first one.`}
function drawHand(){const e=eye(),H=$('hHand'),auto=busy&&S.players.every(q=>q.hand.length<2);if(e<0&&!auto){H.innerHTML=botCard(me());return}
  const p=S.players[Math.max(0,e)],mine=e===S.turn;
  if(auto&&!S.seen||mine&&!S.seen){H.innerHTML=auto?'<p class="msg" style="padding:20px 0">Last cards, playing themselves...</p>':passCard(p,S.stage==='pass'?`Choose three cards for ${esc(name(target()))}`:S.trick.length?`${suitWord()} was led`:'You lead','cards');return}
  H.innerHTML=`<p class="msg" role="status">${!mine?esc(name(me()))+' is thinking...':busy?'':message()}</p>${hand.html(Math.max(126,Math.min(230,app.clientHeight*.3)))}${S.stage==='pass'&&mine?`<div class="acts">${undoBtn()}<button class="big" id="hGive" ${hand.picks.length===3?'':'disabled'}>Give ${hand.picks.length} of 3</button></div>`:undoBtn()?`<div class="acts">${undoBtn()}</div>`:''}`}
const suitWord=()=>{const w=SUITS[S.trick[0].c[1]].slice(0,-1);return w[0].toUpperCase()+w.slice(1)};
function drawAll(){const g=S.phase;if(g==='play'){drawTable();drawHand();if(fresh&&fresh.from)flyTo($('hTable').querySelector('.now'),fresh.from)}
  else{$('hWho').textContent=g==='round'?(S.moon>=0?name(S.players[S.moon])+' shot the moon!':'Round over'):headline();$('hStage').querySelector('.hero').innerHTML=scene();
    if(g==='setup')$('hOpts').innerHTML=segs('len','Game length',LENS);
    if(g==='round')roundPanel({note:`Round ${S.round+1}${S.len?' of '+S.len:', playing to 100'}. Low is good.`,last:last()})}
  fresh=null}

addGame({id:'hearts',title:'Hearts',art:ART,html:HTML,options:OPTIONS,how:HOW,key:'clatter-hearts-v1',min:3,max:6,low:true,color:COL[3],stage:'hStage',sound:null,
  fresh:()=>({phase:'setup',flip:true,mute:false,turn:0,first:0,len:4,undo:null}),
  enter(){hand.clear();fresh=null;won=-1;if(S.phase==='setup')S.players.forEach(p=>{delete p.hand;delete p.rs})},
  deal(){S.players.forEach(p=>{p.rs=[];p.mn=0});S.round=0;deal()},
  draw:drawAll,bot:l=>bot(l),total:roundTotal,sheet:roundSheet,next,
  result:p=>({x:p.mn,r:p.rs.length}),val:x=>x.s/(x.r||1),show:v=>(Math.round(v*10)/10).toString(),x:['moon shot','moon shots']});

/* ---------- computer player ---------- */
function bot(lvl){const p=me(),h=p.hand,at=s=>h.filter(c=>c[1]===s).length,queen=S.gone.some(c=>c[1]===0&&c[0]===12);
  if(S.stage==='pass'){const risk=c=>{const n=at(c[1]);if(c[1]===0)return c[0]>=12?(n<5?60+c[0]:5):-5;return c[0]+(c[1]===1?3:0)+(lvl>2?(n<4?(4-n)*2.500:0):0)};
    const I=h.map((_,i)=>i);if(lvl===1)shuffle(I);else I.sort((a,b)=>risk(h[b])-risk(h[a]));give(I.slice(0,3));return}
  const O=h.map((c,i)=>({c,i})).filter(o=>ok(o.c));if(slip(lvl,.15)){play(choice(O).i,0);return}
  let f;
  if(!S.trick.length)f=c=>{let s=-c[0]*2;if(lvl>2){const out=13-at(c[1])-S.gone.filter(x=>x[1]===c[1]).length; // cards of this suit others still hold
      if(!out)s-=18;if(c[1]===0&&!queen)s+=h.some(x=>x[1]===0&&x[0]>=12)?-12:c[0]<12?9:-40;
      const under=Array.from({length:c[0]-2},(_,k)=>k+2).filter(r=>!S.gone.some(x=>x[1]===c[1]&&x[0]===r)&&!h.some(x=>x[1]===c[1]&&x[0]===r)).length;s-=under*2;if(at(c[1])<3&&c[1]!==1)s+=3}
    else if(c[1]===0&&c[0]>=12&&!queen)s-=40;return s};
  else{const s=S.trick[0].c[1],top=Math.max(...S.trick.filter(x=>x.c[1]===s).map(x=>x.c[0])),end=S.trick.length===N()-1,cost=sum(S.trick.map(x=>pain(x.c)));
    if(O[0].c[1]===s&&h.some(c=>c[1]===s))f=c=>{const q=c[1]===0&&c[0]===12;if(c[0]<top)return q?300:100+c[0];           // duck with the highest card that still loses
      if(q)return-300;if(end&&!cost)return 60+c[0]-(lvl>2&&c[1]===0&&c[0]>12&&!queen?0:0);                                     // free to take it: get rid of a high one
      if(c[1]===0&&c[0]>12&&!queen&&!end)return-50-c[0];return(end?c[0]:-c[0])-cost};
    else f=c=>{if(c[1]===0&&c[0]===12)return 500;if(c[1]===0&&c[0]>12&&!queen&&at(0)<4)return 200+c[0];return(c[1]===1?60:0)+c[0]*2+(lvl>2&&c[1]!==1?(4-Math.min(4,at(c[1])))*4:0)}}
  play(bestOf(O,o=>f(o.c)).i,0)}

/* ---------- input ---------- */
const hand=Hand({panel:$('hHand'),board:$('hStage'),draw:c=>cardHtml(c),ratio:1.4,most:64,items:()=>S.players[Math.max(0,eye())].hand,many:()=>S.stage==='pass'&&eye()===S.turn?3:0,targets:i=>eye()===S.turn&&S.seen&&S.stage==='trick'&&ok(me().hand[i])?[0]:[],
  cls:i=>{const p=S.players[Math.max(0,eye())];return(p.got||[]).includes(cardKey(p.hand[i]))?'fresh':''},label:i=>cardName(S.players[Math.max(0,eye())].hand[i]),onPlay:play,onPick:()=>draw(),tick:cardTick});
$('hHand').onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;if(b.id==='see'){wake();S.seen=true;S.undo=null;cardSwish(0,.5);cardSwish(.06,.4);save();draw()}if(b.id==='hGive')give()};
})();
