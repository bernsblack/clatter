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
/* court cards: a flat bust in the colours of the suit, told apart by what they wear */
const court=(r,s)=>{const red=s%2,a=red?'#dd3b2e':'#4a5fd0',b='#ffc93c',skin=['#f0c39c','#8d5a3b','#d79a6c','#f5d3b3'][s],hair=['#211a33','#5a2a1c','#3b2a52','#8a4b20'][s];
  return`<g transform="translate(17 26)"><path d="M0 42V34Q2 25 14 24Q26 25 28 34V42z" fill="${a}"/><path d="M9 24L14 33L19 24z" fill="${b}"/>${r===12?`<path d="M4 27Q2 8 14 7Q26 8 24 27Q19 22 14 22Q9 22 4 27z" fill="${hair}"/>`:`<path d="M6 17Q4 7 14 7Q24 7 22 17z" fill="${hair}"/>`}<ellipse cx="14" cy="16" rx="6.500" ry="7.500" fill="${skin}"/>${r===13?`<path d="M7.500 17Q8 26 14 26.500Q20 26 20.500 17Q18 20 14 19.500Q10 20 7.500 17z" fill="${hair}"/>`:''}<circle cx="11.600" cy="15.500" r="1" fill="#211a33"/><circle cx="16.400" cy="15.500" r="1" fill="#211a33"/>${r===11?`<path d="M5 10Q14 1 23 10L21 12H7z" fill="${a}"/><path d="M20 8Q25 0 22-5Q16-1 18 7z" fill="${b}"/>`:`<path d="M6 11L5 2L10 6L14 0L18 6L23 2L22 11z" fill="${b}"/>${r===12?`<circle cx="14" cy="7.500" r="1.800" fill="${a}"/>`:`<path d="M6.500 8.500h15v2.500h-15z" fill="${a}"/>`}`}</g>`};
const cardInner=([r,s])=>{const ten=r===10;return`<rect x="0" y="0" width="50" height="70" rx="7" fill="#d6cfe4"/><rect x="0" y="0" width="50" height="68" rx="7" fill="#fff"/><rect x=".5" y=".5" width="49" height="69" rx="6.500" fill="none" stroke="#211a33" stroke-opacity=".16"/>${r>10&&r<14?`<clipPath id="cc"><rect x="1" y="1" width="48" height="66.500" rx="6"/></clipPath><g clip-path="url(#cc)">${court(r,s)}</g>`:''}<text x="${ten?4:5}" y="21" font-family="Titan One,Arial Rounded MT Bold,sans-serif" font-size="${ten?19:21}" fill="${SUITC[s]}" ${ten?'textLength="22" lengthAdjust="spacingAndGlyphs"':''}>${rankText(r)}</text>${r>10&&r<14?suitAt(s,5,25,.62):r===14?suitAt(s,12,29,1.350):suitAt(s,18,32,1.350)+suitAt(s,31,6,.62)}`};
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
