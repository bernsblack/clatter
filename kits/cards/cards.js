/* Card kit: an originally drawn deck for any card game. No rules in here.
   A card is [rank,suit,deck]: rank 2 to 14 (11 jack, 12 queen, 13 king, 14 ace), suit 0 spades, 1 hearts, 2 clubs, 3 diamonds.
   cardDeck(n)           n packs            cardHtml(c,class)   a card, --h wide and 1.4 times as tall     cardBack(class)
   cardArt(c,x,y,a,k)    the same card as svg, to place in a picture    suitIcon(s)   one suit as svg       cardName(c)   in words
   cardSort(cards)       by suit, then rank   cardKey(c)         unique text
   cardSnap(t,v)  a card put down     cardSwish(t,v)  a card sliding     cardTick(v)  a fingertip on a card */
const SUITS=['spades','hearts','clubs','diamonds'],SUITC=['#211a33','#dd3b2e','#211a33','#dd3b2e'];
const SUITP=['<path d="M10 1c6.500 5.500 9 8 9 11.200a4.300 4.300 0 0 1-7.700 2.600L13 19H7l1.700-4.200A4.300 4.300 0 0 1 1 12.200C1 9 3.500 6.500 10 1z"/>','<path d="M10 18.500C3 12.500 1 9.500 1 6.300A4.600 4.600 0 0 1 10 4.700 4.600 4.600 0 0 1 19 6.300c0 3.200-2 6.200-9 12.200z"/>','<circle cx="10" cy="5.400" r="4.400"/><circle cx="5.200" cy="11.700" r="4.400"/><circle cx="14.800" cy="11.700" r="4.400"/><path d="M8.600 9h2.800l.3 5.500L13.300 19H6.700l1.600-4.500z"/>','<path d="M10 .8L17.500 10 10 19.200 2.500 10z"/>'];
const suitAt=(s,x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="${SUITC[s]}">${SUITP[s]}</g>`;
const suitIcon=s=>`<svg class="suit" viewBox="0 0 20 20" aria-hidden="true"><g fill="${SUITC[s]}">${SUITP[s]}</g></svg>`;
const rankText=r=>({11:'J',12:'Q',13:'K',14:'A'}[r]||String(r));
const cardName=c=>`${{11:'jack',12:'queen',13:'king',14:'ace'}[c[0]]||c[0]} of ${SUITS[c[1]]}`;
/* court cards: a lion king, a fox queen and a frog jack, robed in the colour of the suit. Drawn on a head 40 wide, then placed on the card */
const court=(()=>{const I='#211a33',Y='#ffc93c',N='stroke="none"',p=(d,f,a='')=>`<path d="${d}" fill="${f}" ${a}/>`,o=(x,y,r,f,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`,l=(d,w)=>`<path d="${d}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linecap="round"/>`;
  const robe=c=>p('M-3 54V46Q-1 35 20 34Q41 35 43 46V54z',c),small=x=>`<g transform="translate(5 1) scale(.75)">${x}</g>`;
  const mane=[...Array(12)].map((_,i)=>o((20+Math.cos(i*Math.PI/6)*13.5).toFixed(1),(25+Math.sin(i*Math.PI/6)*13.5).toFixed(1),5.5,'#c4692b')).join('')+o(20,25,13.5,'#c4692b',N);
  const who={
    13:c=>robe(c)+p('M7 36Q20 50 33 36L31 32H9z','#fff')+mane+o(20,26,11,'#f4b64f')+o(15.7,23,1.5,I,N)+o(24.3,23,1.5,I,N)+p('M17 27h6l-3 3.5z',I,N)+l('M20 30.5v1.5M15.5 33Q18 35 20 32Q22 35 24.5 33',1.5)+p('M8 15L6 2L13.5 8L20-1L26.5 8L34 2L32 15z',Y),
    12:c=>robe(c)+p('M11 34Q20 47 29 34z','#fff')+p('M7 21L6 3L18 12zM33 21L34 3L22 12z','#e8743b')+p('M5 20Q20 6 35 20Q34 31 20 39Q6 31 5 20z','#e8743b')+p('M5 21Q13 21 20 31Q27 21 35 21Q34 31 20 39Q6 31 5 21z','#fff',N)+l('M12.5 21.5Q15 24 17 22M27.5 21.5Q25 24 23 22',1.7)+o(20,37,2.2,I,N)+small(p('M9 13Q20 17 31 13L33 3L26.5 7.5L20 0L13.5 7.5L7 3z',Y)),
    11:c=>robe(c)+p('M12 34L20 44L28 34z',Y)+o(11,17,6,'#7cc04b')+o(29,17,6,'#7cc04b')+p('M3 28Q4 17 20 17Q36 17 37 28Q36 39 20 39Q4 39 3 28z','#7cc04b')+o(11,17,3.6,'#fff',N)+o(29,17,3.6,'#fff',N)+o(11.8,17.5,1.9,I,N)+o(28.2,17.5,1.9,I,N)+l('M9 29Q20 37 31 29',1.8)+small(p('M28 7Q40 1 38-9Q26-7 24 5z',Y)+p('M7 14Q6 2 20 2Q34 2 33 14z',c)+`<rect x="5.5" y="11.5" width="29" height="4.8" rx="2.4" fill="${c}"/>`)};
  const done={};
  return(r,s)=>{const c=s%2?'#dd3b2e':'#3f57d0';return done[r+'.'+s%2]||(done[r+'.'+s%2]=`<rect x="1" y="1" width="48" height="66.5" rx="6" fill="${c}" opacity=".14"/><g transform="translate(28.5 69) scale(.845) translate(-20 -54)" stroke="${I}" stroke-width="1.95" stroke-linejoin="round">${who[r](c)}</g>`)}})();
const cardInner=([r,s])=>{const ten=r===10;return`<rect x="0" y="0" width="50" height="70" rx="7" fill="#d6cfe4"/><rect x="0" y="0" width="50" height="68" rx="7" fill="#fff"/><rect x=".5" y=".5" width="49" height="69" rx="6.500" fill="none" stroke="#211a33" stroke-opacity=".16"/>${r>10&&r<14?`<clipPath id="cc"><rect x="1" y="1" width="48" height="66.500" rx="6"/></clipPath><g clip-path="url(#cc)">${court(r,s)}</g>`:''}<text x="${ten?4:5}" y="21" font-family="Titan One,Arial Rounded MT Bold,sans-serif" font-size="${ten?19:21}" fill="${SUITC[s]}" ${ten?'textLength="22" lengthAdjust="spacingAndGlyphs"':''} ${r>10&&r<14?'stroke="#fff" stroke-width="3" paint-order="stroke"':''}>${rankText(r)}</text>${r>10&&r<14?suitAt(s,5,24.5,.62):r===14?suitAt(s,12,29,1.350):suitAt(s,18,32,1.350)+suitAt(s,31,6,.62)}`};
const cardHtml=(c,cls='')=>`<span class="cd ${cls}"><svg viewBox="0 0 50 70" aria-hidden="true">${cardInner(c)}</svg></span>`;
const backInner='<rect width="50" height="70" rx="7" fill="#211a33"/><rect x="3.500" y="3.500" width="43" height="63" rx="5" fill="#ff7a59"/>'+[0,1,2,3,4].map(y=>[0,1,2].map(x=>`<circle cx="${11+x*14}" cy="${11+y*12}" r="3.600" fill="${(x+y)%2?'#ffc93c':'#fff'}"/>`).join('')).join('');
const cardBack=(cls='')=>`<span class="cd ${cls}"><svg viewBox="0 0 50 70" aria-hidden="true">${backInner}</svg></span>`;
const cardArt=(c,x,y,a=0,k=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k}) translate(-25 -35)"><rect x="3" y="5" width="50" height="70" rx="7" fill="#211a33" opacity=".22"/>${c?cardInner(c):backInner}</g>`;
const cardDeck=(n=1)=>{const d=[];for(let k=0;k<n;k++)for(let s=0;s<4;s++)for(let r=2;r<15;r++)d.push([r,s,k]);return d};
const cardKey=c=>c.join();
const cardSort=h=>h.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
/* paper, not dice: short shaped bursts of noise */
function puff(t,len,f0,f1,q,v,rise){if(!ac||S.mute)return;const n=ac.sampleRate*len|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++){const k=i/n;d[i]=(Math.random()*2-1)*(k<rise?k/rise:Math.pow(1-(k-rise)/(1-rise),2.2))}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),T=ac.currentTime+t;s.buffer=b;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(f1,T+len);g.gain.value=v;s.connect(f).connect(g).connect(ac.destination);s.start(T)}
const cardSwish=(t=0,v=.5)=>puff(t,.13+Math.random()*.03,1500,4200+Math.random()*900,.8,v*.5,.45);
const cardSnap=(t=0,v=.7)=>{puff(t,.045,3400,1500,.7,v*1.300,.04);puff(t,.07,260,150,1.200,v*1.500,.06)};
const cardTick=(v=.3)=>puff(0,.03,3000,2200,.9,v,.1);
const cardShuffle=()=>{for(let i=0;i<22;i++)puff(i*.022,.03,2600+i*60,1800,.8,.22+Math.random()*.15,.1);for(let i=0;i<7;i++)cardSwish(.62+i*.075,.4)};
