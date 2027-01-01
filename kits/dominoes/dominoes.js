/* Domino kit: drawing, sets and helpers for any domino game. No rules in here.
   dominoTile([a,b],upright,class)   html for a tile; its size comes from the CSS variable --h (half a tile)
   dominoDots(v,turned)              the dots of one half as svg, in a 30 by 30 box
   dominoSet(max)                    every tile from [0,0] to [max,max]
   dominoPips(tiles)                 dots on a list of tiles
   dominoLine(tiles,v)               indexes of the longest run that can be laid from value v
   clack(delay,force,pan)            a tile put down
   Add the class nums to #app to show numbers in place of dots. */
const DOT=['','#d8432f','#2c8a3d','#b8208a','#1b67c4','#d47b00','#6a3fb5','#0a8585','#8a4b20','#d6336c','#55701a','#34408f','#211a33'];
const grid=v=>{const a=7,b=15,c=23,L=[[a,a],[a,b],[a,c]],R=[[c,a],[c,b],[c,c]];
  if(v<10)return[[],[[b,b]],[[c,a],[a,c]],[[c,a],[b,b],[a,c]],[L[0],L[2],R[0],R[2]],[L[0],L[2],R[0],R[2],[b,b]],[...L,...R],[...L,...R,[b,b]],[...L,...R,[b,a],[b,c]],[...L,...R,[b,a],[b,b],[b,c]]][v];
  const y=[5,11.7,18.3,25],col=x=>y.map(k=>[x,k]);return[...col(7),...col(23),...{10:[[15,8.3],[15,21.7]],11:[[15,5],[15,15],[15,25]],12:col(15)}[v]]};
const dominoDots=(v,turn)=>grid(v).map(([x,y])=>`<circle cx="${turn?30-y:x}" cy="${turn?x:y}" r="${v>9?2.5:3}" fill="${DOT[v]}"/>`).join('');
const uri=g=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30">${g}</svg>`)}")`;
{const st=document.createElement('style');let c='';for(let v=0;v<13;v++)c+=`.u${v}{background-image:${uri(dominoDots(v))}!important}.r${v}{background-image:${uri(dominoDots(v,1))}!important}.nums .u${v},.nums .r${v}{background-image:${uri(`<text x="15" y="22" text-anchor="middle" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="${v>9?17:20}" fill="${DOT[v]||'#8a839c'}">${v}</text>`)}!important}`;st.textContent=c;document.head.append(st)}
const dominoTile=([a,b],up,cls='')=>`<span class="tl ${up?'v':'h'} ${a===b?'dbl':''} ${cls}"><i class="${up?'u':'r'}${a}"></i><i class="${up?'u':'r'}${b}"></i></span>`;
const dominoPips=h=>sum(h.map(t=>t[0]+t[1]));
const dominoSet=m=>{const s=[];for(let a=0;a<=m;a++)for(let b=a;b<=m;b++)s.push([a,b]);return s};
/* longest run that can be laid from value v; capped so a big hand never stalls the phone */
function dominoLine(hand,v,cap=60000){let best=[],bs=-1,n=0;const used=hand.map(()=>false),path=[];
  const go=(e)=>{if(n++>cap)return;const last=path.length&&hand[path[path.length-1]],s=path.length+(last&&last[0]===last[1]?-.6:0)+sum(path.map(i=>hand[i][0]+hand[i][1]))*.001;
    if(s>bs){bs=s;best=[...path]}
    const c=hand.map((t,i)=>i).filter(i=>!used[i]&&hand[i].includes(e));c.sort((a,b)=>(hand[b][0]===hand[b][1])-(hand[a][0]===hand[a][1]));
    for(const i of c){used[i]=true;path.push(i);go(hand[i][0]===e?hand[i][1]:hand[i][0]);path.pop();used[i]=false}};
  go(v);return best}
const clack=(t=0,v=.8,x=0)=>{hitDie('clunk',t,v,x);hitDie('clink',t+.012,v*.45,x)};
