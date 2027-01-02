/* Greedy Goat: throw six dice, set aside what scores, and stop before a throw scores nothing.
   Traditional push-your-luck rules (the family of Farkle), with its own name and goat. Uses the dice kit. */
(()=>{
const GOAT=`<path d="M8 120Q10 84 44 78h34q34 6 36 42z" fill="#f6efe2"/><path d="M30 86Q60 104 92 86l-6 34H36z" fill="#e6dac6"/><path d="M40 34Q24 22 27 2Q47 9 52 31zM78 34Q94 22 91 2Q71 9 66 31z" fill="#8a6f5a"/><path d="M31 13l10-2M33 21l13-3M87 13l-10-2M85 21l-13-3" stroke="#6b5444" stroke-width="2.500"/><path d="M34 42Q12 36 6 50Q18 60 36 54zM84 42Q106 36 112 50Q100 60 82 54z" fill="#e6dac6"/><path d="M34 46Q34 26 59 26Q84 26 84 46L77 82Q74 94 59 94Q44 94 41 82z" fill="#fffaf0"/><path d="M50 27Q59 15 69 27Q65 41 59 39Q53 41 50 27z" fill="#e6dac6"/><ellipse cx="47" cy="52" rx="7.500" ry="8.500" fill="#ffc93c"/><ellipse cx="71" cy="52" rx="7.500" ry="8.500" fill="#ffc93c"/><rect x="42" y="49.500" width="10" height="5" rx="2.500" fill="#211a33"/><rect x="66" y="49.500" width="10" height="5" rx="2.500" fill="#211a33"/><path d="M39 43l14-2M79 43l-14-2" stroke="#211a33" stroke-width="3" stroke-linecap="round"/><path d="M44 74Q59 66 74 74Q74 90 59 90Q44 90 44 74z" fill="#ffc4b5"/><circle cx="53" cy="76" r="2.300" fill="#211a33"/><circle cx="65" cy="76" r="2.300" fill="#211a33"/><path d="M50 83Q59 88 68 83" fill="none" stroke="#211a33" stroke-width="2.500" stroke-linecap="round"/><path d="M51 91Q59 114 67 91z" fill="#e6dac6"/>`;
const goat=`<svg id="goat" viewBox="0 0 120 120" aria-hidden="true">${GOAT}</svg>`;
const HTML=`<section id="gTray" data-on="goat"><h1 id="gWho" class="title"></h1><div id="gDice"></div>${goat}</section>
<section id="gAct" data-on="goat:play"><div id="gSum"></div><p id="gHint" role="status"></p><div class="acts" id="gBtns"></div></section>
<section class="panel" id="gPanel" data-on="goat:play"></section>`;
const OPTIONS=`<div id="gOpts" data-on="goat:setup"></div>
<button class="sw" data-on="goat:setup" data-sw="gate" role="switch"><span>500 to get started<small>Your first banked turn must be worth 500</small></span><i></i></button>
<button class="sw" data-on="goat:setup" data-sw="throw" role="switch"><span>Throw the dice by hand<small>Hold the dice, drag and let go</small></span><i></i></button>`;
const PAY=[['Each 1','100'],['Each 5','50'],['Three 1s','1000'],['Three 2s to 6s','200-600'],['Four the same','1000'],['Five the same','2000'],['Six the same','3000'],['1 to 6','1500'],['Three pairs','1500'],['Two threes','2500']];
const pay=`<div class="pay">${PAY.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')}</div>`;
const HOW=`<details data-on="goat"><summary>How to play</summary>
<p>Throw all six dice, then tap the ones you want to keep. Everything you keep has to score, and you must keep at least one each time.</p>
<p>Then choose: bank your points and end your turn, or throw the dice that are left and add more. If a throw scores nothing, the goat eats everything from that turn. If all six dice score, you get all six back and can carry on.</p>
<p>When someone reaches the goal, everyone else gets one last turn to beat them. Highest score wins.</p>${pay}</details>`;
const face6=(x,y,a,v)=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-22" y="-20" width="44" height="46" rx="11" fill="#dcd5e8"/><rect x="-22" y="-22" width="44" height="44" rx="10" fill="#fff"/>${{1:[4],5:[0,2,4,6,8],3:[2,4,6]}[v].map(k=>`<circle cx="${(k%3-1)*12}" cy="${((k/3|0)-1)*12}" r="4" fill="#211a33"/>`).join('')}</g>`;
const ART=`<svg viewBox="0 0 280 165" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 128Q70 92 150 120T280 108V165H0z" fill="#7fbf3a"/><path d="M0 148Q120 124 280 146V165H0z" fill="#5c9a2c"/><g transform="translate(70 14) scale(1.220)">${GOAT}</g>${face6(46,126,-14,5)}${face6(240,122,13,1)}${face6(208,144,-6,3)}</svg>`;

/* ---------- rules ---------- */
const GOALS=[[3000,'To 3000'],[5000,'To 5000'],[10000,'To 10000']],N=()=>S.players.length;
const count=d=>[1,2,3,4,5,6].map(v=>d.filter(x=>x===v).length);
const kind=(v,k)=>k===3?(v===1?1000:v*100):(k-3)*1000;
/* best score using every one of these dice, or -Infinity if any of them is worth nothing */
function worth(d){const c=count(d);let s=sum(c.map((n,i)=>{const v=i+1,one=v===1?100:v===5?50:-Infinity;let b=n?one*n:0;for(let k=3;k<=n;k++)b=Math.max(b,kind(v,k)+(n>k?one*(n-k):0));return b}));
  if(d.length===6){if(c.every(n=>n===1))s=Math.max(s,1500);if(c.every(n=>n%2===0))s=Math.max(s,1500);if(c.filter(n=>n===3).length===2)s=Math.max(s,2500)}return s}
const free=()=>S.dice.map((_,i)=>i).filter(i=>!S.kept[i]),vals=I=>I.map(i=>S.dice[i]);
const whole=I=>I.length===6&&worth(vals(I))>0; // all six score as one set
/* the dice that come along when one is tapped */
function group(i){const F=free(),v=S.dice[i],same_=F.filter(k=>S.dice[k]===v);if(v===1||v===5)return[i];if(same_.length>2)return same_;return whole(F)?F:[]}
const scoring=()=>{const F=free();return whole(F)?F:F.filter(i=>group(i).length)};
const picks=()=>free().filter(i=>S.pick[i]),gain=()=>{const I=picks();return I.length?Math.max(0,worth(vals(I))):0};
const pot=()=>S.run+gain(),gated=p=>S.gate&&!p.pts&&pot()<500;
const canThrow=()=>S.phase==='play'&&!busy&&!S.bust&&(!S.thrown||gain()>0);
const leftover=()=>!S.thrown?6:free().length-picks().length||6;

/* ---------- flow ---------- */
const none=()=>[0,0,0,0,0,0],show=()=>S.dice.forEach((v,i)=>tray.set(i,v));
const fresh=()=>Object.assign(S,{kept:none(),pick:none(),run:0,thrown:false,bust:false,plan:''});
async function toss(vec){if(!canThrow())return;wake();seal();
  if(S.thrown){S.run=pot();S.pick.forEach((x,i)=>{if(x)S.kept[i]=1});if(S.kept.every(Boolean)){S.kept=none();pop('All six!');burst(50);arp([523,659,784,1047])}}
  S.pick=none();S.thrown=true;S.plan='';busy=true;const F=free();F.forEach(i=>S.dice[i]=rollDie());save();
  for(let i=0;i<4;i++)hitDie('clink',i*.028+Math.random()*.02,.12+Math.random()*.14,Math.random()*.4-.2);buzz(30);F.forEach(i=>tray.set(i,S.dice[i],true,vec));draw();
  await wait(1060);shake(4);
  if(scoring().length){busy=false;const d=vals(F);if(whole(F)&&worth(d)>=1500){pop('Wow!');burst(90);arp([523,659,784,1047,1319])}else if(Math.max(...count(d))>3){burst(40);arp([523,659,784])}save();draw();return}
  chomp()}
async function chomp(){const p=me();S.bust=true;p.busts++;p.turns.push(0);$('goat').classList.remove('look');$('goat').classList.add('eat');pop(S.run>0?'-'+S.run:'Munch!');buzz([90,60,90]);
  for(let i=0;i<5;i++)tone(i%2?300:345,.05+i*.07,.09,'sawtooth',.06);for(let i=0;i<4;i++)hitDie('clink',.45+i*.13,.5);draw();await wait(1700);$('goat').classList.remove('eat');next()}
async function bank(){const p=me();if(busy||!S.thrown||!gain()||gated(p))return;wake();snap();const v=pot();p.pts+=v;p.turns.push(v);p.best=Math.max(p.best,v);S.run=0;S.banked=v;busy=true;
  pop('+'+v);burst(Math.min(120,15+v/15));arp([392,494,587,784,988].slice(0,v>=1000?5:v>=500?4:3),.07);if(S.last==null&&p.pts>=S.goal)S.last=S.turn;draw();await wait(1150);next()}
function next(){busy=false;S.banked=0;fresh();S.turn=(S.turn+1)%N();if(S.turn===S.last){celebrate();save();draw();face();return}save();draw();face()}
function tapDie(i){if(S.phase!=='play'){wake();S.dice[i]=rollDie();tray.set(i,S.dice[i],true);return}
  if(busy||me().bot||!S.thrown||S.kept[i]||S.bust)return;wake();const F=free(),all=F.length===6&&picks().length===6&&!S.dice.every(v=>v===S.dice[0]);let g=group(i);
  if(!g.length){const d=tray.dies[i];d.classList.remove('wig');void d.offsetWidth;d.classList.add('wig');hitDie('clink',0,.15);say=`That ${S.dice[i]} doesn't score`;draw();return}
  const on=S.pick[i]?0:1;if(!on&&all&&worth(vals(F.filter(k=>!g.includes(k))))<0)g=F; // a full set comes apart together
  g.forEach(k=>S.pick[k]=on);tone(on?620:420,0,.09,'square',.07);buzz(10);save();draw()}

/* ---------- drawing ---------- */
let say='';
function drawGoat(){const g=S.phase,play=g==='play',p=me();$('gWho').textContent=headline();$('goat').classList.toggle('look',!S.bust&&!calm);
  tray.dies.forEach((d,i)=>{const k=play&&!!S.kept[i];d.classList.toggle('locked',k);d.classList.toggle('held',play&&!!S.pick[i]);d.setAttribute('aria-label',`Die ${i+1}: ${S.dice[i]}${k?', set aside':play&&S.pick[i]?', keeping':''}`)});tray.paint();
  if(g==='setup'){$('gOpts').innerHTML=segs('goal','Play to',GOALS);return}if(!play)return;
  const bot=p.bot,n=leftover(),v=gain(),lead=S.last!=null?Math.max(...S.players.map(q=>q.pts)):0;
  $('gSum').innerHTML=`<span>This turn</span><b>${S.bust?0:S.banked||S.run}</b>${v&&!S.banked?`<i>+${v}</i>`:''}`;
  $('gHint').innerHTML=S.bust?'Nothing scores. The goat got it.':bot?`${esc(name(p))} is playing`:busy?'':say?say:!S.thrown?(S.undo?'<button data-undo style="min-height:0;padding:10px 20px;margin:-10px 0;text-decoration:underline">Undo last bank</button>':S.last!=null?`Last chance! Beat ${lead}`:S.gate&&!p.pts?'You need 500 to get started':S.throw?'Hold the dice, drag and let go':'Throw all six'):!v?'Tap the dice you want to keep':gated(p)?`${500-pot()} more before you can bank`:n===6?'All six score! Throw them all again?':`${n} ${n===1?'die':'dice'} left to throw`;say='';
  const all=scoring().length&&picks().length<scoring().length;
  $('gBtns').innerHTML=bot?'<button class="big" disabled>Computer\'s turn</button>':`${S.thrown?`<button class="big alt" id="gAll" ${busy||!all?'disabled':''}>Keep all</button>`:''}<button class="big" id="gThrow" ${canThrow()?'':'disabled'}>Throw ${S.thrown&&!v?'':n}</button>${S.thrown?`<button class="big alt" id="gBank" ${busy||!v||gated(p)?'disabled':''}>Bank ${v?pot():''}</button>`:''}`;
  const top=Math.max(S.goal,...S.players.map(q=>q.pts));
  $('gPanel').innerHTML=`<div class="race">${S.players.map((q,i)=>`<div class="${i===S.turn?'on':''}" style="--c:${COL[q.c]}"><u style="width:${q.pts/top*100}%"></u>${i===S.turn&&!S.bust&&!S.banked?`<u style="left:${q.pts/top*100}%;width:${Math.min(100-q.pts/top*100,pot()/top*100)}%"></u>`:''}${pav(q,26)}<span>${esc(name(q))}</span><b>${q.pts}</b></div>`).join('')}</div>${pay}`}
function sheet(){const P=S.players,n=Math.max(0,...P.map(p=>p.turns.length));return`<thead><tr><th></th>${P.map(p=>`<th style="background:${COL[p.c]}">${esc(name(p))}</th>`).join('')}</tr></thead><tbody>${[...Array(n)].map((_,i)=>`<tr><td>Turn ${i+1}</td>${P.map(p=>`<td>${p.turns[i]===0?'bust':p.turns[i]??''}</td>`).join('')}</tr>`).join('')}<tr><td>Total</td>${P.map(p=>`<td>${p.pts}</td>`).join('')}</tr></tbody>`}

/* ---------- computer player ---------- */
const BUST=[0,.6667,.4444,.2778,.1574,.0772,.0231],MORE=[0,75,90,120,170,245,435]; // by dice thrown: chance of nothing, and a typical gain when something scores
function bot(lvl){const p=me();if(!S.thrown){toss();return}if(S.plan){const go=S.plan;S.plan='';if(go==='bank')bank();else toss();return}
  const F=free(),must=S.last!=null?Math.max(...S.players.map(q=>q.pts))-p.pts+1:0,need=Math.max(must,S.gate&&!p.pts?500:0),O=[];
  const G=[];for(const i of F){const g=group(i);if(g.length&&!G.some(x=>x.includes(i)))G.push(g)}
  for(let b=1;b<1<<G.length;b++){const I=[...new Set(G.filter((_,k)=>b>>k&1).flat())],w=worth(vals(I));if(w>0)O.push({I,total:S.run+w,n:F.length-I.length||6})}
  const on=o=>(1-BUST[o.n])*(o.total+MORE[o.n]),can=o=>o.total>=need;let o,go;
  if(slip(lvl,.2)){o=bestOf(O,o=>o.I.length);go=can(o)&&(o.total>=300||Math.random()<.4)?'bank':'throw'}
  else if(lvl===2){o=bestOf(O,o=>o.I.length);go=can(o)&&(o.total>=400||o.n<3)?'bank':'throw'}
  else{o=bestOf(O,o=>Math.max(can(o)?o.total:0,can(o)&&must?0:on(o)));go=can(o)&&(must||p.pts+o.total>=S.goal&&N()<3||o.total>=on(o))?'bank':'throw'}
  S.pick=none();o.I.forEach(i=>S.pick[i]=1);S.plan=go;tone(620,0,.09,'square',.07);save();draw()}

addGame({id:'goat',title:'Greedy Goat',art:ART,html:HTML,options:OPTIONS,how:HOW,key:'clatter-goat-v1',min:2,max:8,low:false,color:COL[5],stage:'gTray',
  sound:{die:'bone',top:'felt',pitch:0,hard:0,body:0,ring:0,bright:0,bounce:0,rattle:0,knock:0,room:0}, // paste new settings from the sound lab here
  fresh:()=>({phase:'setup',flip:true,throw:false,mute:false,turn:0,first:0,goal:5000,gate:false,last:null,dice:[1,5,3,1,4,5],kept:none(),pick:none(),run:0,thrown:false,bust:false,plan:'',undo:null}),
  enter(){say='';S.banked=0;$('goat').classList.remove('eat');if(S.phase==='setup'){fresh();S.players.forEach(p=>{delete p.pts;delete p.turns})}show();
    if(S.phase==='play'&&S.thrown&&!scoring().length){busy=true;timer=setTimeout(chomp,700)}}, // reopened in the middle of a bust
  deal(){S.players.forEach(p=>{p.pts=0;p.turns=[];p.best=0;p.busts=0});S.last=null;S.banked=0;fresh()},
  draw:drawGoat,bot:l=>bot(l),sheet,total:p=>p.pts||0,result:p=>({x:p.busts,r:p.turns.length}),
  val:x=>x.s/(x.r||1),show:v=>Math.round(v),x:['bust','busts'],unit:'turn',note:'Average points a turn. Highest is best.'});

/* ---------- input: the page parts exist once the game is added ---------- */
const tray=DiceTray($('gDice'),{n:6,area:$('gTray'),held:i=>S.phase==='play'&&!!S.kept&&!!(S.kept[i]||S.pick[i]),byHand:()=>S.throw,ready:()=>S.phase==='setup'||(canThrow()&&!me().bot),
  onThrow(vec){if(S.phase==='setup'){wake();S.dice=S.dice.map(rollDie);S.dice.forEach((v,i)=>tray.set(i,v,true,vec));save()}else toss(vec)},onTap:tapDie});
$('gBtns').onclick=e=>{const id=e.target.id;if(id==='gThrow')toss();if(id==='gBank')bank();if(id==='gAll'&&!busy){scoring().forEach(i=>S.pick[i]=1);tone(620,0,.09,'square',.07);buzz(10);save();draw()}};
})();
