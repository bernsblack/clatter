/* Five Dice: roll up to three times, fill thirteen boxes, highest total wins. Uses the dice kit. */
(()=>{
const CAT=['Ones','Twos','Threes','Fours','Fives','Sixes','Three of a kind','Four of a kind','Full house','Small straight','Large straight','Clatter','Chance'];
const PIP={0:[],1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
let just=-1;
const HTML=`<section id="tray" data-on="dice"><h1 id="who" class="title">Clatter</h1><div id="dice"></div></section>
<section id="act" data-on="dice:play"><p id="hint"></p><button class="big" id="roll">Roll</button><div id="tip" hidden></div><div id="pad" hidden></div></section>
<section class="panel" id="cardP" data-on="dice:play"><div id="card"></div></section>
<div class="ov" id="zero" hidden><div role="alertdialog" aria-labelledby="zT" aria-describedby="zP"><h2 id="zT"></h2><p class="note" id="zP" style="font-size:17px"></p><button class="big" id="zNo">Pick something else</button><button class="big alt" id="zYes"></button></div></div>`;
const OPTIONS=`<button class="sw" id="throwS" data-on="dice:setup" data-sw="throw" role="switch"><span>Throw the dice by hand<small>Hold the dice, drag and let go</small></span><i></i></button>
<button class="sw" id="realS" data-on="dice:setup" data-sw="real" role="switch"><span>Use real dice<small>Tap in your rolls to keep score</small></span><i></i></button>`;
const HOW=`<details data-on="dice"><summary>How to play</summary>
<p>Roll up to three times a turn. Tap dice to hold them before you roll again. Swipe up on the dice to roll, or, with hand throwing on, press the dice, shake them around and let go. Then tap a box to score, even if it's worth zero. Each box is used once, and the highest total after 13 rounds wins.</p>
<p>The number boxes add up matching dice. Reach 63 there for a 35 point bonus. Three and four of a kind, and Chance, add all five dice. Full house is 25, a small straight (four in a row) 30, a large straight 40, and five of a kind is a Clatter, worth 50.</p>
<p>Roll another Clatter after scoring 50 for one and you get 100 extra. If the Clatter box is already used, you must take the matching number box if it's open. Otherwise it's a wild card for the right-hand boxes at full value, then any number box for zero.</p></details>`;
const die=(x,y,a,v,f='#fff',d='#dcd5e8',p='#211a33')=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-32" y="-30" width="64" height="67" rx="15" fill="#211a33" opacity=".2" transform="translate(5 9)"/><rect x="-32" y="-30" width="64" height="66" rx="15" fill="${d}"/><rect x="-32" y="-32" width="64" height="62" rx="14" fill="${f}"/>${{1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[v].map(k=>`<circle cx="${(k%3-1)*17}" cy="${((k/3|0)-1)*17-1}" r="5.6" fill="${p}"/>`).join('')}</g>`;
const ART=`<svg viewBox="0 0 360 150" aria-hidden="true">${die(52,88,-16,5)+die(118,54,11,2)+die(182,92,-5,6,'#211a33','#0d0918','#fff')+die(248,52,17,3)+die(310,92,-10,4)}</svg>`;

/* ---------- rules ---------- */
const cnt=d=>[1,2,3,4,5,6].map(v=>d.filter(x=>x===v).length);
const five=d=>d[0]>0&&d.every(x=>x===d[0]);
const run=(d,n)=>{let r=0;for(let v=1;v<=6;v++){r=d.includes(v)?r+1:0;if(r>=n)return true}return false};
const wild=(d,sc)=>five(d)&&sc[11]!=null;
function pts(i,d,sc){const c=cnt(d),m=Math.max(...c),w=wild(d,sc);
  if(i<6)return c[i]*(i+1);
  return[m>=3?sum(d):0,m>=4?sum(d):0,w||(c.includes(3)&&c.includes(2))?25:0,w||run(d,4)?30:0,w||run(d,5)?40:0,five(d)?50:0,sum(d)][i-6]}
function open(i,d,sc){if(sc[i]!=null)return false;if(!wild(d,sc))return true;
  if(sc[d[0]-1]==null)return i===d[0]-1;
  const low=[6,7,8,9,10,12].some(k=>sc[k]==null);return low?i>5:true}
const upper=p=>sum(p.sc.slice(0,6).map(x=>x||0));
const total=p=>sum(p.sc.map(x=>x||0))+(upper(p)>=63?35:0)+p.extra*100;

/* ---------- drawing ---------- */
const mini=v=>`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#211a33"/>${PIP[v].map(k=>`<circle cx="${6.5+k%3*5.5}" cy="${6.5+(k/3|0)*5.5}" r="2.2" fill="#fff"/>`).join('')}</svg>`;
const ready=()=>S.rolls>0&&S.dice.every(x=>x);
function drawCard(p){
  const live=ready()&&!busy,val=CAT.map((_,i)=>live&&open(i,S.dice,p.sc)?pts(i,S.dice,p.sc):null),best=Math.max(...val.map(v=>v??0));
  const row=i=>{const d=p.sc[i]!=null,v=d?p.sc[i]:val[i];
    return`<button class="row ${d?'done':v>0?'can':v===0?'zero':''} ${!d&&v&&v===best?'best':''} ${i===just?'just':''}" data-c="${i}" ${d||v==null?'disabled':''}>${i<6?mini(i+1):''}<span>${CAT[i]}</span><b>${v??''}</b></button>`};
  const u=upper(p);
  $('card').innerHTML=[0,1,2,3,4,5].map(row).join('')+`<div class="row bonus"><div><span>${u>=63?'Bonus +35':'Bonus at 63'}</span><b style="font-size:16px">${u}</b></div><div class="track"><i style="width:${Math.min(100,u/63*100)}%"></i></div></div>`+[6,7,8,9,10,11,12].map(row).join('')}
function drawSheet(){const cell=v=>`<td>${v??''}</td>`,P=S.players,line=(t,f)=>`<tr><td>${t}</td>${P.map(p=>cell(f(p))).join('')}</tr>`;
  return `<thead><tr><th></th>${P.map(p=>`<th style="background:${COL[p.c]}">${esc(name(p))}</th>`).join('')}</tr></thead><tbody>${CAT.map((c,i)=>line(c,p=>p.sc[i])+(i===5?line('Bonus',p=>upper(p)>=63?35:upper(p)+'/63'):'')).join('')}${line('Extra Clatters',p=>p.extra?p.extra*100:'')}${line('Total',total)}</tbody>`}
function drawDice(){const play=S.phase==='play',p=me();$('who').textContent=headline();
  tray.dies.forEach((d,i)=>{d.classList.toggle('held',play&&!!S.held[i]);d.setAttribute('aria-label',`Die ${i+1}: ${S.dice[i]||'blank'}${S.held[i]?', held':''}`)});tray.paint();
  if(!play)return;
  const bot=me().bot,canUndo=S.undo&&S.rolls===0&&!busy&&!bot,left=3-S.rolls;
  $('hint').innerHTML=bot?`${esc(name(p))} is playing`:canUndo?'<button data-undo id="undo" style="text-decoration:underline;padding:10px 20px;margin:-10px 0">Undo last score</button>':S.real?(ready()?'Pick a box to score, or tap a die to change it':'Tap in the dice you rolled'):busy?'':S.rolls===0?S.throw?'Three throws a turn':'Three rolls. Make them count.':left?'Tap dice to hold them, or pick a box':'Pick a box to score';
  $('roll').hidden=S.real||S.throw;$('tip').hidden=!S.throw;$('tip').textContent=bot?'Watch and weep':busy?'':!left?'No throws left':S.rolls&&S.held.every(x=>x)?'All five held':S.rolls?`Throw again (${left} left)`:'Hold the dice, drag and let go';$('pad').hidden=!S.real;
  $('roll').textContent=bot?'Computer\'s turn':S.rolls===0?'Roll':left?`Roll again (${left} left)`:'No rolls left';
  $('roll').disabled=bot||busy||!left||(S.rolls>0&&S.held.every(x=>x));
  drawCard(p)}

/* ---------- flow ---------- */
const canRoll=()=>S.phase==='play'&&!S.real&&!busy&&S.rolls<3&&!(S.rolls&&S.held.every(x=>x));
function roll(vec){
  if(!canRoll())return;
  wake();busy=true;just=-1;seal();S.rolls++;
  S.dice=S.dice.map((v,i)=>S.held[i]?v:rollDie());save();
  for(let i=0;i<4;i++)hitDie('clink',i*.028+Math.random()*.02,.12+Math.random()*.14,Math.random()*.4-.2);buzz(30);
  S.dice.forEach((v,i)=>S.held[i]||tray.set(i,v,true,vec));draw();
  clearTimeout(timer);timer=setTimeout(()=>{busy=false;draw();landed()},calm?60:1000)}
function landed(){const d=S.dice,c=cnt(d);shake(4);buzz(15);
  if(five(d)){pop('Clatter!');burst(170);shake(16);buzz([60,40,60,40,160]);arp([523,659,784,1047,1319,1568])}
  else if(run(d,5)){pop('Straight!');burst(60);arp([523,587,659,784,1047])}
  else if(Math.max(...c)===4){burst(35);arp([523,659,784])}
  else if(c.includes(3)&&c.includes(2)){burst(25);arp([440,554,659])}}
/* a zero is only worth asking about when some other box would still pay */
let zeroBox=-1;
function askZero(i){const p=me(),alt=CAT.map((c,k)=>[c,open(k,S.dice,p.sc)?pts(k,S.dice,p.sc):0]).sort((a,b)=>b[1]-a[1])[0];if(!alt[1])return false;
  zeroBox=i;$('zT').textContent=`Score 0 for ${CAT[i]}?`;$('zP').textContent=`You could still get ${alt[1]} for ${alt[0]}.`+(!S.real&&S.rolls<3?` Or ${S.throw?'throw':'roll'} again, you have ${3-S.rolls} left.`:'');$('zYes').textContent='Take the 0';$('zero').hidden=false;buzz(20);return true}
function score(i,sure){const p=me();if(busy||!ready()||!open(i,S.dice,p.sc))return;
  if(!sure&&!pts(i,S.dice,p.sc)&&!(five(S.dice)&&p.sc[11]===50)&&askZero(i))return;
  wake();const before={...S,undo:null};const undo=JSON.stringify(before),had=upper(p)>=63;
  let v=pts(i,S.dice,p.sc);const bonus=five(S.dice)&&p.sc[11]===50;
  p.sc[i]=v;if(bonus){p.extra++;v+=100}if(!had&&upper(p)>=63)v+=35;
  just=i;busy=true;draw();just=-1;
  pop(v?'+'+v:'0');buzz(v?25:[90]);
  if(v){burst(Math.min(130,8+v*1.6));arp([392,494,587,784,988].slice(0,v>=40?5:v>=25?4:v>=12?3:2),.07)}else{tone(220,0,.4,'sawtooth',.1,90)}
  clearTimeout(timer);timer=setTimeout(()=>{if(!p.bot)S.undo=undo;next()},calm?700:1150)}
const clear=()=>{S.plan=0;S.rolls=0;S.held=[0,0,0,0,0]},show=()=>S.dice.forEach((v,i)=>tray.set(i,v));
function next(){busy=false;clear();
  if(S.players.every(p=>p.sc.every(x=>x!=null)))celebrate();
  else S.turn=(S.turn+1)%S.players.length;
  if(S.real&&S.phase==='play'){S.dice=[0,0,0,0,0];show()}
  save();draw();face()}


addGame({id:'dice',title:'Five Dice',art:ART,html:HTML,options:OPTIONS,how:HOW,key:'clatter-v1',min:1,max:8,low:false,color:COL[0],stage:'tray',
  sound:{die:'bone',top:'felt',pitch:0,hard:0,body:0,ring:0,bright:0,bounce:0,rattle:0,knock:0,room:0}, // paste new settings from the sound lab here
  fresh:()=>({phase:'setup',flip:true,real:false,throw:false,mute:false,turn:0,first:0,dice:[5,2,6,3,4],held:[0,0,0,0,0],rolls:0,undo:null}),
  enter(){just=-1;if(S.phase==='setup'){clear();if(S.dice.includes(0))S.dice=[5,2,6,3,4]}show()},
  deal(){if(humans()<S.players.length)S.real=false;S.players.forEach(p=>{p.sc=Array(13).fill(null);p.extra=0});clear();if(S.real){S.dice=[0,0,0,0,0];show()}},
  draw:drawDice,bot:l=>bot(l),sheet:drawSheet,total:p=>p.sc?total(p):0,
  toggled(k){if(k==='throw'&&S.throw)S.real=false;if(k==='real'&&S.real)S.throw=false},
  result:p=>({x:(p.sc[11]===50?1:0)+p.extra}),val:x=>x.s,show:v=>Math.round(v),x:['Clatter','Clatters']});

/* ---------- computer player ---------- */
/* What the best use of these dice is worth, with every chance of every roll counted exactly. Dice are kept as a sorted string. */
const PAR=[2,5,8.5,12,15.500,19,22,13,22,29,32,16,22];
const gain=(i,d,p,lvl)=>{const v=pts(i,d,p.sc)+(five(d)&&p.sc[11]===50?100:0);return lvl<3?v-PAR[i]*.6:v-PAR[i]+(i<6?(v-3*(i+1))*.55:0)};
const pickBox=(d,p,lvl)=>bestOf(CAT.map((_,i)=>i).filter(i=>open(i,d,p.sc)),i=>gain(i,d,p,lvl));
function odds(value){const memo={},E=k=>{if(k in memo)return memo[k];if(k.length===5)return memo[k]=value(k);let s=0;for(let v=1;v<7;v++)s+=E([...k,v].sort().join(''));return memo[k]=s/6};return E}
const keeps=d=>{const m=new Map();for(let b=0;b<32;b++){const h=d.map((_,i)=>b>>i&1);m.set(d.filter((_,i)=>h[i]).sort().join(''),h)}return m};
function bot(lvl){const p=me(),left=3-S.rolls;
  if(!S.rolls||S.plan){S.plan=0;roll();return}
  const d=S.dice;let hold=[1,1,1,1,1];
  if(left&&slip(lvl,.35)){const c=cnt(d),m=c.indexOf(Math.max(...c))+1;hold=pts(8,d,p.sc)||pts(10,d,p.sc)?hold:d.map(x=>x===m?1:0)}
  else if(left){const box=k=>{const q=[...k].map(Number);return gain(pickBox(q,p,lvl),q,p,lvl)};let E=odds(box);
    if(left===2){const E1=E;E=odds(k=>Math.max(...[...keeps([...k].map(Number)).keys()].map(E1)))}
    const K=keeps(d);hold=K.get(bestOf([...K.keys()],k=>k.length===5?box(k):E(k)))}
  if(!left||hold.every(Boolean)){S.held=[0,0,0,0,0];score(pickBox(d,p,lvl),true)}else{S.held=hold;S.plan=1;tone(620,0,.09,'square',.07);save();draw()}}

/* ---------- input: the page parts exist once the game is added ---------- */
const tray=DiceTray($('dice'),{n:5,area:$('tray'),held:i=>S.phase==='play'&&!!S.held&&!!S.held[i],byHand:()=>S.throw,ready:()=>S.phase==='setup'||(canRoll()&&!me().bot),
  onThrow(vec){if(S.phase==='setup'){wake();S.dice=S.dice.map(rollDie);S.dice.forEach((v,i)=>tray.set(i,v,true,vec));save()}else roll(vec)},
  onTap(i){wake();if(S.phase!=='play'){S.dice[i]=rollDie();tray.set(i,S.dice[i],true);return}
    if(busy||me().bot)return;
    if(S.real){S.dice[i]=0;tray.set(i,0)}else{if(!S.rolls)return;S.held[i]=S.held[i]?0:1;tone(S.held[i]?620:420,0,.09,'square',.07)}
    buzz(10);save();draw()}});
$('pad').innerHTML=[1,2,3,4,5,6].map(v=>`<button data-v="${v}">${v}</button>`).join('');
$('pad').onclick=e=>{const v=+e.target.dataset.v,i=S.dice.indexOf(0);if(!v||i<0||busy)return;wake();S.undo=null;S.rolls=1;S.dice[i]=v;tray.set(i,v);hitDie('clunk',0,.5);buzz(10);save();draw();if(ready())landed()};
$('card').onclick=e=>{const b=e.target.closest('[data-c]');if(b&&!me().bot)score(+b.dataset.c)};
$('roll').onclick=()=>me().bot||roll();
$('zNo').onclick=()=>$('zero').hidden=true;$('zYes').onclick=()=>{$('zero').hidden=true;score(zeroBox,true)};$('zero').onclick=e=>{if(e.target===$('zero'))$('zero').hidden=true};
})();
