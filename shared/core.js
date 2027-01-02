/* Clatter core: everything the games share. Plain scripts, loaded in order: version, core, hand, the kits, each game, then boot.
   A game registers itself with addGame:
     id, title, art (menu picture), key (its save slot), min, max (players), low (lowest score wins), sound, stage (element id to shake)
     fresh()    settings and state for a new install        enter()   called when the game opens
     deal()     set up a new game once players are linked   draw()    draw its own parts for S.phase
     total(p)   a player's score                            sheet()   score sheet table html
     bot(level) one move for a computer player, see bots.js
     result(p)  extra fields saved with a result            val(x), show(v), x   how the leaderboard ranks and words it
   Games played over rounds use shared/rounds.js and add next(), called from the round screen.
   S is the state of the open game. Its phase is setup, play or over, plus any the game adds. */
const $=i=>document.getElementById(i),app=$('app'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL=['#ff7a59','#35cdbf','#ffc93c','#ff8fc4','#7fb8ff','#b4df48','#c9a9ff','#ffa04a'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const GAMES={};
/* A game brings its own page parts, each marked data-on="id:phases": html (its screens), options (setup), menu and how (menu). */
function addGame(g){GAMES[g.id]=g;const put=(id,h,w='beforeend')=>h&&$(id).insertAdjacentHTML(w,h);
  put('setP',g.html,'beforebegin');put('opts',g.options);put('menuOpts',g.menu);put('how',g.how);
  put('games',`<button class="gm" data-play="${g.id}" style="background:${g.color}">${g.art}<span><b>${g.title}</b><em id="go-${g.id}">Play</em></span></button>`)}
const TABLE='clatter-table',seat=(c,side)=>({n:'',c,side,wins:0});
const plain=({n,c,side,wins,pid,bot})=>({n:n||'',c:c||0,side:side?1:0,wins:wins||0,pid:pid||null,bot:bot||0}); // a player without any game's state
let G=null,S={phase:'home',flip:true,mute:false,players:[seat(0,0),seat(1,1)]};
let saved=null,busy=false,rot=0,timer=0;
const wait=ms=>{clearTimeout(timer);return new Promise(ok=>timer=setTimeout(ok,calm?60:ms))}; // dropped if the player leaves the game
const snap=()=>{if(me().bot)return;S.undo=JSON.stringify({...S,undo:null})}; // call before a move to make it undoable
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const r=new Uint32Array(1);crypto.getRandomValues(r);const j=r[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const sum=d=>d.reduce((a,b)=>a+b,0);
const name=p=>p.n.trim()||'Player '+(S.players.indexOf(p)+1);
const me=()=>S.players[S.turn];
const flipped=()=>((rot%360)+360)%360===180;
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};

/* ---------- sound ---------- */
let ac=null;
const wake=()=>{if(S.mute)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{});if(!kit&&SOUND)setTimeout(makeKit,60)}catch(e){}};
function tone(f,t=0,len=.16,type='triangle',v=.2,to=0){if(!ac||S.mute)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,n);if(to)o.frequency.exponentialRampToValueAtTime(to,n+len);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+len);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+len)}
let SOUND=null; // the current game's material settings, from the dice sound lab
const useSound=p=>{if(SOUND!==p){SOUND=p;kit=null}};
/* ===== Dice sound engine. The same code can drop into the game; all it needs is a settings object. =====
   A hit = a contact pulse a fraction of a millisecond long. We hear (1) the pulse itself, as the die is jolted to a stop,
   and (2) the surface ringing in reply, through ~36 resonances whose decay follows the material's internal friction:
   decay time = 1 / (pi * frequency * loss). Harder contact means a shorter pulse, which means a brighter sound. */
const DICE={ // tc contact ms, ring level / pitch / decay s of the die itself, mass
  resin:{t:'Plastic',tc:.15,r:.03,f:7600,d:.0010,m:1,c:'#ffffff'},
  wood:{t:'Wood',tc:.30,r:.10,f:3300,d:.0022,m:.65,c:'#f2c583'},
  bone:{t:'Bone',tc:.12,r:.09,f:6100,d:.0018,m:1.1,c:'#fbf0d4'},
  glass:{t:'Glass',tc:.075,r:.10,f:8300,d:.014,m:1.3,c:'#c4ebf7'},
  metal:{t:'Metal',tc:.06,r:.13,f:6500,d:.030,m:2.4,c:'#b4bac9'}};
const TOPS={ // lo lowest resonance Hz, loss internal friction, tilt dB/octave, body level, soft padding ms, e bounce
  oak:{t:'Solid wood',lo:170,loss:.034,tilt:.4,body:1,soft:0,e:.5,c:'#e0914f'},
  box:{t:'Hollow box',lo:115,loss:.022,tilt:-1.6,body:1.6,soft:.04,e:.48,c:'#d67a45'},
  board:{t:'Game board',lo:140,loss:.075,tilt:-1,body:1.1,soft:.14,e:.4,c:'#f3ba4a'},
  leather:{t:'Leather',lo:130,loss:.085,tilt:-1.8,body:.8,soft:.42,e:.33,c:'#d27a55'},
  felt:{t:'Felt tray',lo:120,loss:.10,tilt:-2.4,body:.75,soft:.85,e:.26,c:'#35b3a4'},
  stone:{t:'Stone',lo:620,loss:.012,tilt:1,body:.3,soft:0,e:.6,c:'#b9b3c6'}};
const rr=(a,b)=>a+Math.random()*(b-a),x2=(v,k)=>Math.pow(2,v/k);
function makeHit(P,sr,vel,clink){
  const D=DICE[P.die],T=TOPS[P.top],n=sr*(clink?.09:.26)|0,F=new Float32Array(n),y=new Float32Array(n),shift=x2(P.pitch,12);
  const soft=clink?0:T.soft,tc=Math.hypot(D.tc,soft)*x2(-P.hard,4.5)*Math.pow(vel,-.2)*(clink?.75:1)/1000;
  // a cube never lands clean: a corner touches, then an edge or face slaps down within a few ms
  const taps=[[.0004,1]],ch=Math.max(0,.45+P.rattle*.055);let at=.0004;
  for(let i=0;i<3;i++)if(Math.random()<ch){at+=rr(.0011,.0052);taps.push([at,rr(.2,.65)*Math.pow(.7,i)])}
  for(const[t,a]of taps){const w=tc*rr(.85,1.25),L=Math.max(2,Math.ceil(w*sr)),s=t*sr|0;let area=0;const p=[];
    for(let i=0;i<=L;i++){const v=Math.pow(Math.max(0,Math.sin(Math.PI*i/L)),1.5)*(1+rr(-.18,.18));p.push(v);area+=v}
    for(let i=0;i<=L&&s+i<n;i++)F[s+i]+=a*p[i]/area}
  // 1. the jolt: sound pressure follows the change in force
  const cg=(clink?1.5:.95)*x2(-P.body,8)*Math.min(1.6,.35+.09/(tc*1000));let prev=0;
  for(let i=0;i<n;i++){y[i]=(F[i]-prev)*cg*.62+F[i]*cg*.22;prev=F[i]}
  const mode=(f,amp,tau)=>{if(f>sr*.45||f<40)return;const w=6.28318*f/sr,r=Math.exp(-1/(tau*sr)),a1=2*r*Math.cos(w),a2=-r*r,g=amp*Math.sin(w);let u=0,v=0;
    for(let i=0;i<n;i++){const o=a1*u+a2*v+g*F[i];v=u;u=o;y[i]+=o}};
  // 2. the surface answering, struck in a different spot each time so the mix of resonances shifts
  if(!clink){const N=36,loss=T.loss*x2(-P.ring,4),lo=T.lo*shift,hi=9000*Math.sqrt(shift),lv=T.body*x2(P.body,5)*Math.pow(D.m,.25)*.06,rad=1500*shift; // small surfaces hardly radiate their lowest notes
    for(let k=0;k<N;k++){const f=lo*Math.pow(hi/lo,(k+rr(-.35,.35))/(N-1)),oct=Math.log2(Math.max(1,f/lo));
      mode(f,lv*Math.pow(10,T.tilt*oct/20)*(.03+f*f/(f*f+rad*rad))*rr(.3,1)*(Math.random()<.5?-1:1),Math.min(.07,1/(Math.PI*f*loss)))}}
  // 3. the die itself, only really audible for glass and metal
  const dr=D.r*(clink?1.7:.8)*x2(P.ring,8);for(const[q,a]of[[1,1],[1.37,.7],[1.83,.45]])mode(D.f*shift*q*rr(.96,1.04),dr*a*rr(.5,1)*.55,D.d*x2(P.ring,5)*rr(.8,1.15));
  // tone: one gentle low-pass, and trim rumble
  const fc=Math.min(sr*.45,9500*x2(P.bright,4)*(.55+.45*vel)),c=1-Math.exp(-6.28318*fc/sr),hc=1-Math.exp(-6.28318*70/sr);let l=0,h=0;
  for(let i=0;i<n;i++){l+=c*(y[i]-l);h+=hc*(l-h);y[i]=(l-h)*Math.min(1,(n-i)/(sr*.02))}
  return y}
function makeDiceKit(P,sr){const kit={clunk:[],clink:[]};
  for(const v of[.2,.5,1])for(const k of['clunk','clink']){const set=[];for(let i=0;i<(k==='clunk'?5:3);i++)set.push(makeHit(P,sr,v,k==='clink'));
    kit[k].push(set)}
  // level by ear-sized loudness (loudest 12 ms), so louder never just sounds "better" when comparing
  const loud=a=>{let m=0;const w=sr*.012|0;for(let s=0;s+w<a.length&&s<sr*.05;s+=w>>1){let e=0;for(let i=s;i<s+w;i++)e+=a[i]*a[i];m=Math.max(m,e/w)}return Math.sqrt(m)};
  for(const k in kit)for(const set of kit[k]){const m=set.reduce((a,s)=>a+loud(s),0)/set.length||1;for(const s of set){let pk=0;for(const v of s)pk=Math.max(pk,Math.abs(v));const g=Math.min((k==='clink'?.1:.15)/m,.95/pk);for(let i=0;i<s.length;i++)s[i]*=g}}
  return kit}
/* the hits of one die in a throw: first touch at a, visible second landing at T, and the tumble between and after */
function tumbleHits(P,T,force,x){const H=[],b=Math.max(.08,TOPS[P.top].e+P.bounce*.045),a=T*.535,hit=(t,v,k='clunk')=>H.push({t,v:Math.min(1,v),k,x});
  hit(a,force*rr(.85,1));let g=rr(.05,.075)*(.55+b),t=a+g,v=force*rr(.4,.6)*(.5+b);
  while(t<T*.95&&v>.05){hit(t,v);g*=rr(.72,1.02);t+=Math.max(.018,g);v*=(.42+.5*b)*rr(.8,1.15)}
  if(Math.random()<.4+P.knock*.06)hit(a+rr(.0,.16),force*rr(.2,.45)*x2(P.knock,8),'clink');
  hit(T*.985,force*rr(.4,.55)*(.55+.8*b));t=T*.985;g=rr(.045,.065)*(.6+.8*b);v=force*rr(.18,.28)*(.5+b);
  while(v>.03&&g>.008){t+=g*rr(.88,1.12);hit(t,v);g*=.68+.12*b;v*=.5+.25*b}return H}
let kit=null,bus=null;
function makeKit(){if(kit||!ac||!SOUND)return;const sr=ac.sampleRate,raw=makeDiceKit(SOUND,sr);kit={};
  for(const k in raw)kit[k]=raw[k].map(set=>set.map(a=>{const b=ac.createBuffer(1,a.length,sr);b.getChannelData(0).set(a);return b}));
  const n=sr*.22|0,ir=ac.createBuffer(2,n,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=.3*((Math.random()*2-1)*Math.exp(-i/(sr*.035))-l);d[i]=i<sr*.005?0:l}}
  bus=ac.createGain();const cp=ac.createDynamicsCompressor(),cv=ac.createConvolver(),wet=ac.createGain(),out=ac.createGain();
  cp.threshold.value=-9;cp.ratio.value=4;cp.attack.value=.002;cp.release.value=.07;out.gain.value=.95;cv.buffer=ir;wet.gain.value=.24*x2(SOUND.room,3.5);
  bus.connect(cp);bus.connect(cv).connect(wet).connect(cp);cp.connect(out).connect(ac.destination)}
function hitDie(kind,t=0,v=.5,x=0){if(!ac||S.mute||!SOUND)return;makeKit();v=Math.min(1,v);
  const set=kit[kind][v<.32?0:v<.7?1:2],s=ac.createBufferSource(),g=ac.createGain();
  s.buffer=set[Math.random()*set.length|0];s.playbackRate.value=rr(.95,1.06);g.gain.value=1.3*Math.pow(v,1.25);
  let o=s.connect(g);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-.7,Math.min(.7,x));o=o.connect(p)}
  o.connect(bus);s.start(ac.currentTime+Math.max(0,t))}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const arp=(a,g=.08)=>a.forEach((f,i)=>tone(f,i*g,.25));

/* ---------- confetti ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let bits=[],raf=0;
function burst(n,y=.35){if(calm)return;const w=cv.clientWidth,h=cv.clientHeight;cv.width=w;cv.height=h;
  for(let i=0;i<n;i++){const a=Math.random()*6.28,v=3+Math.random()*11;bits.push({x:w/2,y:h*y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-5,s:6+Math.random()*8,r:a,q:Math.random()*.4-.2,c:[...COL,'#fff','#211a33'][Math.random()*10|0],l:90+Math.random()*60})}
  if(!raf)raf=requestAnimationFrame(tick)}
function tick(){cx.clearRect(0,0,cv.width,cv.height);bits=bits.filter(b=>b.l-->0&&b.y<cv.height+20);
  for(const b of bits){b.vy+=.32;b.vx*=.985;b.x+=b.vx;b.y+=b.vy;b.r+=b.q;cx.save();cx.translate(b.x,b.y);cx.rotate(b.r);cx.fillStyle=b.c;cx.fillRect(-b.s/2,-b.s/3,b.s,b.s*.66);cx.restore()}
  raf=bits.length?requestAnimationFrame(tick):0}
const shake=k=>calm||$(G.stage).animate([0,-1,1,-.7,.7,-.3,0].map(x=>({transform:`translate(${x*k}px,${-x*k*.5}px)`})),{duration:380});
function pop(t){const e=$('pop');e.textContent=t;e.style.fontSize=t.length>5?'clamp(46px,16vw,88px)':'';e.animate(calm?[{opacity:1},{opacity:1},{opacity:0}]:[{opacity:0,transform:'scale(.2) rotate(-14deg)'},{opacity:1,transform:'scale(1.2) rotate(4deg)',offset:.2},{opacity:1,transform:'scale(1) rotate(-3deg)',offset:.75},{opacity:0,transform:'translateY(-60px)'}],{duration:1050,easing:'ease-out'})}

/* ---------- drawing ---------- */
/* data-on="dice:play,over *:setup home" shows an element only in those games and phases */
const shown=e=>e.dataset.on.split(' ').some(t=>{const[a,b]=t.split(':');return(a==='*'?!!G:a===(G?G.id:'home'))&&(!b||b.split(',').includes(S.phase))});
function draw(){const g=S.phase;
  app.className=`${G?G.id:''} ${g}${S.throw?' fling':''}`;document.querySelectorAll('[data-on]').forEach(e=>e.toggleAttribute('hidden',!shown(e)));
  document.body.style.setProperty('--p',!G?COL[2]:g==='setup'?G.color:g==='play'?COL[me().c]:g==='over'?COL[winners()[0].c]:G.color);
  $('snd').innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18V6L7.500 9.500z"/>${S.mute?'<path d="M16 10l5 5M21 10l-5 5"/>':'<path d="M15.500 9.500q2 2.500 0 5M18.500 7q4 5 0 10"/>'}</svg>`;
  $('snd').setAttribute('aria-pressed',!S.mute);
  document.querySelectorAll('[data-sw]').forEach(b=>b.setAttribute('aria-checked',!!S[b.dataset.sw]));
  if(!G){drawHome();return}
  if(g==='setup')drawSetup();
  if(g==='over'){drawOver();$('undoO').hidden=!S.undo}
  if(g!=='setup'&&g!=='over'){
    $('chips').innerHTML=S.players.map((q,i)=>`<button class="${i===S.turn&&g==='play'?'on':''}" aria-label="Score sheet, ${esc(name(q))} ${G.total(q)}">${q.bot||q.pid&&facePic(q.pid)?pav(q,32):''}<div><span>${esc(name(q))}</span><b>${G.total(q)}</b></div></button>`).join('');
    const on=$('chips').children[S.turn];if(on)$('chips').scrollLeft=on.offsetLeft-$('chips').offsetLeft-60}
  if(g==='play'&&S.seen===false&&!busy&&!me().bot&&humans()===1)S.seen=true;
  G.draw();botTick()}
function drawHome(){for(const g of Object.values(GAMES)){const s=g===G?S:read(g.key);$('go-'+g.id).textContent=s&&s.phase&&!['setup','over'].includes(s.phase)?'Continue':'Play'}}
/* the big line at the top, in every phase the games share */
const headline=()=>{if(S.phase==='setup')return G.title;if(S.phase==='over'){const w=winners();return S.players.length<2?`${G.total(S.players[0])} points!`:w.length>1?"It's a tie!":name(w[0])+' wins!'}return S.players.length<2?name(me()):name(me())+"'s turn"};
function drawSetup(){
  $('pls').innerHTML=S.players.map((p,i)=>`<div class="pl"><button class="dot" data-col="${i}" style="background:${COL[p.c]}" aria-label="Change colour">${p.bot||p.pid&&facePic(p.pid)?pav(p,40):''}</button><input id="pn${i}" data-n="${i}" maxlength="14" autocomplete="off" aria-label="Name of player ${i+1}" placeholder="Player ${i+1}" value="${esc(p.n)}"><button class="ic" data-bot="${i}" aria-pressed="${!!p.bot}" aria-label="${p.bot?'Computer':'Person'}, tap to change"><svg viewBox="0 0 24 24">${p.bot?'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9.500 13v.5M14.500 13v.5M2 12v3M22 12v3"/>':'<circle cx="12" cy="8" r="4"/><path d="M4.500 20a7.500 7.500 0 0 1 15 0"/>'}</svg></button>${p.bot?`<button class="ic lvl" data-lvl="${i}" aria-label="Level: ${LEVELS[p.bot]}, tap to change">${LEVELS[p.bot]}</button>`:S.flip?`<button class="ic" data-side="${i}" aria-label="Sits on the ${p.side?'far':'near'} side"><svg viewBox="0 0 24 24"><path d="${p.side?'M12 20V5M6 11l6-6 6 6':'M12 4v15M6 13l6 6 6-6'}"/></svg></button>`:''}${S.players.length>G.min?`<button class="ic" data-del="${i}" aria-label="Remove player ${i+1}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`:''}</div>`).join('');
  $('add').hidden=S.players.length>=G.max;$('addBot').hidden=S.players.length>=G.max&&!S.players.some((p,i)=>i&&!p.bot&&!p.n.trim());
  const out=S.players.length>7&&S.players.every(p=>p.n.trim())?[]:people.filter(q=>!S.players.some(p=>p.pid===q.id||same(p.n,q.n))).sort((a,b)=>stats(b.id).t-stats(a.id).t);
  $('saved').innerHTML=out.length?'<div>'+out.map(q=>`<button data-id="${q.id}" aria-label="Add ${esc(q.n)}">${av(q.n,q.c,facePic(q.id),34)}${esc(q.n)}</button>`).join('')+'</div>':people.length?'':'<p>Fill in names to save scores to the leaderboard</p>'}
const winners=()=>{const t=S.players.map(G.total),m=G.low?Math.min(...t):Math.max(...t);return S.players.filter(p=>G.total(p)===m)};
function drawOver(){const T=G.total,r=[...S.players].sort((a,b)=>G.low?T(a)-T(b):T(b)-T(a)),m=Math.max(1,...r.map(T));
  drawWin();$('ranks').innerHTML=r.map(p=>`<div class="rank"><i style="width:${T(p)/m*100}%;background:${COL[p.c]}"></i><div><span>${esc(name(p))}</span>${p.wins?`<small>${p.wins} ${p.wins>1?'wins':'win'}</small>`:''}<b>${T(p)}</b></div></div>`).join('')}

/* ---------- leaderboard: saved players and results in localStorage, selfies in IndexedDB, all on this device ---------- */
const load=(k)=>{try{const v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v:[]}catch(e){return[]}};
let people=load('clatter-people'),results=load('clatter-results'); // person {id,n,c}; result {g game,p person,s score,x clatters,w won,o players,t time,k photo}
const keep=()=>{try{localStorage.setItem('clatter-people',JSON.stringify(people));localStorage.setItem('clatter-results',JSON.stringify(results));return true}catch(e){return false}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pics=new Map();let db=null;
const store=m=>db&&db.transaction('photos',m).objectStore('photos');
function openPics(){try{const q=indexedDB.open('clatter',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos');
  q.onsuccess=()=>{db=q.result;const c=store('readonly').openCursor();c.onsuccess=()=>{const k=c.result;if(k){if(!pics.has(k.key))pics.set(k.key,k.value);k.continue()}else{draw();if(!$('board').hidden)drawBoard()}}}}catch(e){}}
const putPic=(k,d)=>{pics.set(k,d);try{const q=store('readwrite');q&&q.put(d,k)}catch(e){}};
const sweep=()=>{const used=new Set(results.map(x=>x.k));for(const k of[...pics.keys()])if(!used.has(k)){pics.delete(k);try{const q=store('readwrite');q&&q.delete(k)}catch(e){}}};
const who=id=>people.find(q=>q.id===id);
const facePic=id=>{let b=null;for(const x of results)if(x.p===id&&pics.has(x.k)&&(!b||x.t>b.t))b=x;return b?pics.get(b.k):''};
const av=(n,c,pic,w)=>`<span class="av" style="--w:${w}px;--c:${COL[c]}">${pic?`<img src="${pic}" alt="">`:esc([...n.trim()][0]||'?').toUpperCase()}</span>`;
const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
/* tie a seat at the table to a saved player: same name (any capitals) is the same person */
function link(p){if(p.bot||!p.n.trim()){p.pid=null;return}
  const taken=id=>S.players.some(q=>q!==p&&q.pid===id);let q=who(p.pid);if(q&&same(q.n,p.n)&&!taken(q.id)){q.c=p.c;return}
  const base=p.n.trim();let n=base,i=2;while((q=people.find(z=>same(z.n,n)))&&taken(q.id))n=base.slice(0,12)+' '+i++;
  if(!q)people.push(q={id:uid(),n,c:p.c});q.c=p.c;p.n=q.n;p.pid=q.id}
/* a=game, r=rounds: older results have no game and belong to the dice */
const gameOf=x=>x.a||'dice',val=x=>GAMES[gameOf(x)].val(x);
function record(){S.gid=S.gid||uid();const W=winners(),old=results.filter(x=>x.g===S.gid),t=old[0]?old[0].t:Date.now(),k=(old.find(x=>x.k)||{}).k;
  results=results.filter(x=>x.g!==S.gid);
  S.players.forEach(p=>{link(p);if(p.pid)results.push({g:S.gid,a:G.id,p:p.pid,s:G.total(p),...G.result(p),w:S.players.length>1&&W.includes(p)?1:0,o:S.players.length,t,...(humans()<S.players.length?{b:S.players.length-humans()}:{}),...(k&&W.includes(p)?{k}:{})})});keep()}
function unrecord(g){if(!g||!results.some(x=>x.g===g))return;results=results.filter(x=>x.g!==g);keep();sweep()}
function drawWin(){const W=winners(),w=W[0],named=W.filter(p=>p.pid),row=results.find(x=>x.g===S.gid&&x.k&&pics.has(x.k)),others=results.filter(x=>x.g!==S.gid&&gameOf(x)===G.id).map(val),mine=G.val({s:G.total(w),...G.result(w)}),top=others.length&&(G.low?mine<Math.min(...others):mine>Math.max(...others));
  $('win').innerHTML=av(name(w),w.c,w.bot?BOTPIC:row?pics.get(row.k):'',92)+`<div>${W.every(p=>p.bot)?'<span>The computer takes this one. Rematch?</span>':named.length?`<span>${top?(G.low?'New best score!':'New high score!'):W.length>1?'Winners, squeeze in!':'Saved to the leaderboard'}</span><button class="big" id="selfie">${row?'Retake selfie':'Take a selfie'}</button>`:`<label for="wn">Name the winner to save this score</label><div class="f"><input id="wn" maxlength="14" autocomplete="off" placeholder="Name"><button class="big" id="wnB">Save</button></div>`}</div>`}
function shrink(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);no()};
  im.onload=()=>{const a=Math.min(im.naturalWidth,im.naturalHeight),c=document.createElement('canvas');c.width=c.height=400;c.getContext('2d').drawImage(im,(im.naturalWidth-a)/2,(im.naturalHeight-a)/2,a,a,0,0,400,400);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.8))};im.src=u})}
$('win').onclick=e=>{if(e.target.id==='selfie'){$('cam').value='';$('cam').click()}
  if(e.target.id==='wnB'){const v=$('wn').value.trim();if(!v){$('wn').focus();return}winners().find(p=>!p.bot).n=v;record();save();draw();burst(60)}};
$('win').onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='wn')$('wnB').click()};
$('cam').onchange=async()=>{const f=$('cam').files[0],g=S.gid;if(!f)return;try{const d=await shrink(f),k=uid(),ids=winners().map(p=>p.pid);putPic(k,d);
  results.forEach(x=>{if(x.g===g&&ids.includes(x.p))x.k=k});keep();sweep();draw();burst(120);arp([523,659,784,1047])}catch(e){$('win').querySelector('span:not(.av)').textContent="That photo didn't load, try another"}};
const best=g=>results.filter(x=>gameOf(x)===g).sort((a,b)=>(GAMES[g].low?val(a)-val(b):val(b)-val(a))||a.t-b.t);
const day=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const stats=(id,g)=>{const R=results.filter(x=>x.p===id&&(!g||gameOf(x)===g)),n=R.length,V=R.map(val);return{n,w:R.filter(x=>x.w).length,b:n?(g&&GAMES[g].low?Math.min(...V):Math.max(...V)):0,a:n?sum(V)/n:0,x:sum(R.map(x=>x.x||0)),t:n?Math.max(...R.map(x=>x.t)):0}};
let bv={tab:0,g:'dice'},armed='';
const framed=(()=>{try{return self!==top}catch(e){return true}})();
const BACK='<button class="ic" data-b="back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>',X='<button class="ic" data-b="close" aria-label="Close"><svg viewBox="0 0 24 24" style="pointer-events:none"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
const sureB=(k,t)=>`<button class="big alt" data-b="${k}">${armed===k?'Tap again to delete for good':t}</button>`;
const scoreLine=x=>(x.r?`, ${x.r} ${GAMES[gameOf(x)].unit||'round'}${x.r===1?'':'s'}`:'')+(x.b?', with computers':'');
function drawBoard(){let h='';
  const x=bv.r&&results.find(z=>z.g===bv.r[0]&&z.p===bv.r[1]),q=x?who(x.p):bv.p&&who(bv.p),g=GAMES[x?gameOf(x):bv.g],ex=n=>g.x[n===1?0:1],games=Object.values(GAMES);
  const pills=`<div class="tabs pills">${games.map(z=>`<button data-b="game" data-v="${z.id}" aria-pressed="${z===g}">${z.title}</button>`).join('')}</div>`;
  if(x&&q){const pic=pics.get(x.k);
    h=`<div class="hd">${BACK}<h2>${esc(q.n)}</h2>${X}</div>${pic?`<img class="pic" style="--c:${COL[q.c]}" src="${pic}" alt="Winner selfie of ${esc(q.n)}">`:''}<div class="st"><div><b>${x.s}</b>points</div><div><b>${x.w?'Won':x.o>1?'Lost':'Solo'}</b>${x.o} ${x.o>1?'players':'player'}</div><div><b>${x.x}</b>${ex(x.x)}</div></div><p class="note" style="text-align:center">${g.title}, ${day(x.t)}${scoreLine(x)}</p>${pic?sureB('dpic','Delete selfie'):''}${sureB('dres','Delete this score')}`}
  else if(q){const t=stats(q.id,g.id);
    h=`<div class="hd">${BACK}<h2>${esc(q.n)}</h2>${X}</div><div style="justify-self:center">${av(q.n,q.c,facePic(q.id),132)}</div>${pills}<div class="st"><div><b>${t.w}</b>${t.w===1?'win':'wins'}</div><div><b>${t.n}</b>${t.n===1?'game':'games'}</div><div><b>${t.x}</b>${ex(t.x)}</div><div><b>${t.n?g.show(t.b):'-'}</b>best</div><div><b>${t.n?g.show(t.a):'-'}</b>average</div><div><b>${t.n?Math.round(t.w/t.n*100):0}%</b>won</div></div><div class="f"><input id="rn" maxlength="14" autocomplete="off" aria-label="Player name" value="${esc(q.n)}" style="background:var(--soft)"><button class="big" data-b="ren">Rename</button></div><p class="note" id="rnMsg" role="status"></p>${sureB('dper','Delete player and all scores')}`}
  else{const B=best(g.id),L=B.slice(0,50);
    h=`<div class="hd"><h2>Leaderboard</h2>${X}</div>${pills}<div class="tabs"><button data-b="t0" aria-pressed="${!bv.tab}">Top scores</button><button data-b="t1" aria-pressed="${!!bv.tab}">Players</button></div>`;
    if(!bv.tab){if(!B.length)h+='<p class="note">No scores yet. Finish a game with names filled in and they\'ll show up here, selfie and all.</p>';
      else{const f=B[0],p=who(f.p);h+=`${g.note||g.low?`<p class="note">${g.note||'Average points a round. Lowest is best.'}</p>`:''}<button class="top" style="background:${COL[p.c]}" data-g="${f.g}" data-p="${f.p}">${av(p.n,p.c,pics.get(f.k)||facePic(p.id),104)}<span><b>${g.show(val(f))}</b>${esc(p.n)}<small>${day(f.t)}${scoreLine(f)}</small></span></button><div class="lb">`+L.slice(1).map((z,i)=>{const p=who(z.p);return`<button data-g="${z.g}" data-p="${z.p}"><em>${i+2}</em>${av(p.n,p.c,pics.get(z.k)||facePic(p.id),44)}<span>${esc(p.n)}<small>${day(z.t)}${scoreLine(z)}${z.w?', won':''}</small></span><b>${g.show(val(z))}</b></button>`}).join('')+'</div>'}}
    else h+=people.length?'<div class="lb">'+people.map(p=>[p,stats(p.id,g.id)]).sort((a,b)=>b[1].w-a[1].w||!!b[1].n-!!a[1].n||(g.low?a[1].b-b[1].b:b[1].b-a[1].b)).map(([p,t],i)=>`<button data-p="${p.id}"><em>${i+1}</em>${av(p.n,p.c,facePic(p.id),44)}<span>${esc(p.n)}<small>${t.n?`${t.n} ${t.n===1?'game':'games'}, best ${g.show(t.b)}, ${t.x} ${ex(t.x)}`:'Not played yet'}</small></span><b>${t.w}<small style="font-family:Nunito,sans-serif">${t.w===1?'win':'wins'}</small></b></button>`).join('')+'</div>':'<p class="note">No saved players yet. Type names when you set up a game and they\'ll be remembered.</p>';
    h+=`<p class="note" id="bMsg" role="status">${bv.msg||'Scores and selfies stay on this phone.'}</p>`+(framed?'':`<div class="f">${results.length?'<button class="big alt" style="flex:1" data-b="save">Back up</button>':''}<button class="big alt" style="flex:1" data-b="load">Restore</button></div>`)}
  $('bIn').innerHTML=h}
const openBoard=()=>{bv={tab:0,g:G?G.id:bv.g||'dice'};armed='';$('menu').hidden=true;$('board').hidden=false;drawBoard();$('bIn').scrollTop=0};
$('cupB').onclick=$('cupO').onclick=$('cupM').onclick=openBoard;
$('board').onclick=e=>{if(e.target===$('board')){$('board').hidden=true;return}const b=e.target.closest('button');if(!b)return;const a=b.dataset.b,arm=()=>armed===a||(armed=a,drawBoard(),false);
  if(!a){bv={tab:bv.tab,g:bv.g,...(b.dataset.g?{r:[b.dataset.g,b.dataset.p]}:{p:b.dataset.p})};armed='';drawBoard();$('bIn').scrollTop=0;return}
  if(a==='close'){$('board').hidden=true;return}
  if(a==='back')bv={tab:bv.tab,g:bv.g};if(a==='game')bv={tab:bv.tab,g:b.dataset.v};
  if(a==='t0'||a==='t1')bv={tab:+a[1],g:bv.g};
  if(a==='save'){saveBackup();return}if(a==='load'){$('resF').value='';$('resF').click();return}
  if(a==='ren'){const v=$('rn').value.trim(),q=who(bv.p);if(!v||v===q.n)return;if(people.some(z=>z!==q&&same(z.n,v))){$('rnMsg').textContent='Someone already has that name.';return}
    S.players.forEach(p=>{if(p.pid===q.id)p.n=v});q.n=v;keep();save();draw();drawBoard();$('rnMsg').textContent='Renamed.';return}
  if(a[0]==='d'){if(!arm())return;
    if(a==='dpic'){const k=results.find(z=>z.g===bv.r[0]&&z.p===bv.r[1]).k;results.forEach(z=>{if(z.k===k)delete z.k})}
    if(a==='dres'){results=results.filter(z=>!(z.g===bv.r[0]&&z.p===bv.r[1]));bv={tab:bv.tab,g:bv.g}}
    if(a==='dper'){const id=bv.p;results=results.filter(z=>z.p!==id);people=people.filter(z=>z.id!==id);S.players.forEach(p=>{if(p.pid===id)p.pid=null});bv={tab:1,g:bv.g};save()}
    keep();sweep();draw()}
  armed='';drawBoard()};
function saveBackup(){const u=URL.createObjectURL(new Blob([JSON.stringify({app:'clatter',v:1,people,results,photos:Object.fromEntries(pics)})],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='clatter-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2e4)}
/* a backup is merged in, never trusted as is: ids, numbers and pictures are checked first */
$('resF').onchange=async()=>{const f=$('resF').files[0];if(!f)return;try{const d=JSON.parse(await f.text()),id=v=>typeof v==='string'&&/^[a-z0-9]{4,24}$/.test(v),num=v=>Math.max(0,Math.min(1e13,Math.round(+v)||0));if(d.app!=='clatter')throw 0;
    const map={};for(const p of d.people){if(!id(p.id)||typeof p.n!=='string'||!p.n.trim())continue;const n=p.n.trim().slice(0,14),q=who(p.id)||people.find(z=>same(z.n,n));if(q)map[p.id]=q.id;else{people.push({id:p.id,n,c:num(p.c)%8});map[p.id]=p.id}}
    let add=0;for(const x of d.results){const p=map[x.p];if(!p||!id(x.g)||results.some(z=>z.g===x.g&&z.p===p))continue;const pic=id(x.k)&&d.photos&&d.photos[x.k],ok=typeof pic==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(pic);
      if(ok&&!pics.has(x.k))putPic(x.k,pic);results.push({g:x.g,a:GAMES[x.a]?x.a:'dice',p,s:num(x.s),x:num(x.x),...(num(x.r)?{r:num(x.r)}:{}),...(num(x.b)?{b:num(x.b)}:{}),w:x.w?1:0,o:num(x.o)||1,t:num(x.t),...(ok?{k:x.k}:{})});add++}
    keep();draw();bv={tab:bv.tab,g:bv.g,msg:`Restored ${add} ${add===1?'score':'scores'}.`}}catch(e){bv={tab:bv.tab,g:bv.g,msg:"That file isn't a Clatter backup."}}drawBoard()};

/* ---------- flow ---------- */
const keepTable=()=>{try{localStorage.setItem(TABLE,JSON.stringify({flip:S.flip,mute:S.mute,players:S.players.map(plain)}))}catch(e){}};
function save(){keepTable();if(!G)return;saved=JSON.stringify(S);try{localStorage.setItem(G.key,saved)}catch(e){}}
const at=v=>{try{if(v===undefined)return sessionStorage.getItem('clatter-at');sessionStorage.setItem('clatter-at',v)}catch(e){}return null};
function quiet(){clearTimeout(timer);clearTimeout(botTimer);busy=false;for(const o of document.querySelectorAll('.ov'))o.hidden=true}
function enter(id){quiet();const t={flip:S.flip,mute:S.mute},P=S.players;G=GAMES[id];
  S={...G.fresh(),players:P,...read(G.key)};S.mute=t.mute;
  if(S.phase==='setup'){S.flip=t.flip;S.players=P.slice(0,G.max).map(plain);while(S.players.length<G.min){const p=seat(COL.findIndex((_,i)=>!S.players.some(p=>p.c===i)),S.players.length%2);S.players.push(p);seatBot(p,true)}}
  at(id);useSound(G.sound);G.enter();save();draw();face(false)}
function goHome(){save();quiet();S={phase:'home',flip:S.flip,mute:S.mute,players:S.players.map(plain)};G=null;at('');face(false);draw()}
function face(anim=true){ // spin the whole table toward the player whose turn it is
  if(S.phase==='play'&&me().bot&&humans())return; // stay facing the last person while computers play
  const want=S.phase==='play'&&S.flip&&me().side?180:0;if(((rot%360)+360)%360===want)return;
  const a=rot;rot+=180;app.style.transform=`rotate(${rot}deg)`;document.documentElement.dataset.flipped=rot%360?1:'';
  if(anim&&!calm){app.animate([{transform:`rotate(${a}deg)`},{transform:`rotate(${a+90}deg) scale(.55)`},{transform:`rotate(${rot}deg)`}],{duration:750,easing:'cubic-bezier(.5,0,.2,1)'});tone(260,0,.5,'sine',.15,720)}}
function begin(){S.players.forEach(p=>{if(!who(p.pid))p.pid=null});S.players.forEach(link);keep();S.gid=uid();S.phase='play';S.turn=S.first%S.players.length;S.first=S.turn+1;S.undo=null;busy=false;clearTimeout(timer);
  G.deal();save();draw();face();arp([392,523,659])}
function celebrate(){S.phase='over';winners().forEach(p=>p.wins=(p.wins||0)+1);record();
  burst(220);timer=setTimeout(()=>burst(160,.2),700);arp([523,659,784,1047,784,1047,1319],.12);buzz([80,50,80,50,200])}
function undo(){if(!S.undo||busy)return;clearTimeout(timer);const was={flip:S.flip,mute:S.mute},P=S.players;if(S.phase==='over')unrecord(S.gid);S={...JSON.parse(S.undo),...was};S.players.forEach((p,i)=>{p.n=P[i].n;p.pid=P[i].pid});G.enter();save();draw();face();tone(500,0,.2,'sine',.2,250)}
function lobby(){quiet();S.phase='setup';S.undo=null;S.first=0;G.enter();save();draw();face()}

/* ---------- version: the build fills this in; tapping it asks the live site for the newest one ---------- */

const vers=[...document.querySelectorAll('.ver')],verText=t=>vers.forEach(b=>b.textContent=t),verName=v=>`Version ${v.n}, ${v.d}`;
let newer=false;verText(verName(VERSION));
vers.forEach(b=>b.onclick=async()=>{if(newer){save();location.reload();return}if(framed)return;verText('Checking...');
  try{const r=await fetch('./version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const v=await r.json();newer=+v.n>VERSION.n;
    verText(newer?`Version ${+v.n} is out, tap to update`:verName(VERSION)+' (latest)')}catch(e){verText(verName(VERSION)+" (couldn't check)")}});

/* ---------- input ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-sw]');if(b){const k=b.dataset.sw;S[k]=!S[k];if(G&&G.toggled)G.toggled(k);save();draw();if(k==='flip')face()}
  const g=e.target.closest('[data-play]');if(g){wake();enter(g.dataset.play)}
  if(e.target.closest('[data-undo]'))undo();if(e.target.closest('[data-home]'))goHome()});
$('undoO').onclick=undo;$('again').onclick=()=>{wake();bits=[];begin()};$('newO').onclick=lobby;
$('snd').onclick=()=>{S.mute=!S.mute;wake();tone(660);save();draw()};
$('chips').onclick=$('sheetB').onclick=()=>{$('tab').innerHTML=G.sheet();$('menu').hidden=true;$('sheet').hidden=false};
let sure=false;const calmQuit=()=>{sure=false;$('quit').textContent='End game'};
$('menuB').onclick=()=>{calmQuit();$('menu').hidden=false};
for(const o of[$('menu'),$('sheet')])o.onclick=e=>{if(e.target===o||'x'in e.target.dataset)o.hidden=true};
$('quit').onclick=()=>{if(!sure){sure=true;$('quit').textContent='Tap again to end it for everyone';return}$('menu').hidden=true;lobby()};
$('pls').addEventListener('input',e=>{const p=S.players[+e.target.dataset.n];p.n=e.target.value;p.pid=null;p.wins=0;save()});
$('saved').onclick=e=>{const b=e.target.closest('button'),q=b&&who(b.dataset.id);if(!q)return;let p=S.players.find(z=>!z.n.trim());if(!p){if(S.players.length>=G.max)return;$('add').click();p=S.players[S.players.length-1]}
  p.n=q.n;p.pid=q.id;if(!S.players.some(z=>z!==p&&z.c===q.c))p.c=q.c;save();draw()};
$('pls').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{col,side,del}=b.dataset;
  if(side)S.players[side].side^=1;
  if(del)S.players.splice(+del,1);
  if(col){const p=S.players[col];do p.c=(p.c+1)%8;while(S.players.length<8&&S.players.some(q=>q!==p&&q.c===p.c))}
  save();draw()};
$('add').onclick=()=>{const c=COL.findIndex((_,i)=>!S.players.some(p=>p.c===i));S.players.push(seat(Math.max(0,c),S.players[S.players.length-1].side^1));save();draw();$('setP').scrollTop=1e4};
$('roundP').onclick=e=>{if(e.target.id==='next'){wake();G.next()}};
$('start').onclick=()=>{wake();begin()};

/* called by boot.js once every game has registered */
function start(d){openPics();const t=read(TABLE)||read('clatter-v1');if(t&&Array.isArray(t.players)&&t.players.length){S.players=t.players.map(plain);S.flip=t.flip!==false;S.mute=!!t.mute}
  const id=(d&&d.at)||at();if(id&&GAMES[id]){if(d&&d.S)try{localStorage.setItem(GAMES[id].key,d.S)}catch(e){}enter(id)}else draw()}
