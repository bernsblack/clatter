/* A private hand for one shared phone, used by any game with tiles or cards.
   passCard(p,note)          html that hides the hand until the next player taps "Show"
   const hand=Hand({
     panel:element           holds the hand        board:element     holds the places to play, each marked data-t="id"
     draw:item=>html         one tile or card, sized by --h            ratio:2           its height divided by --h
     gap:5, most:46          spacing and largest --h
     items:()=>[]            what's in the hand    targets:i=>[ids]  where item i may go now
     cls:i=>''               extra classes         label:i=>''       words for screen readers
     onPlay:(i,id,rect)=>{}  the player chose; rect is where the item was on screen   onPick:()=>{} selection changed })
     many:()=>0              when above 0, taps choose that many and hand.picks lists them    tick:v=>{} tap sound
   hand.html(maxHeight)  the hand as html, sized to fit      hand.sel   selected index or null
   hand.lit(id)          should place id light up?           hand.clear() */
const passCard=(p,note='',what='tiles')=>`<div id="cover"><h2>Pass to ${esc(name(p))}</h2><p class="note">${note}</p><button class="big" id="see">Show my ${what}</button>${S.undo?'<button class="link" data-undo>Undo last move</button>':''}</div>`;
function Hand(o){
  const tick=o.tick||(v=>hitDie('clink',0,v)),many=()=>o.many?o.many():0; // many()>0: pick that many, nothing is played
  let drag=null;const gap=o.gap||5,ratio=o.ratio||2;
  const api={sel:null,picks:[],clear(){api.sel=null;api.picks=[];if(drag&&drag.g)drag.g.remove();drag=null},get dragging(){return!!(drag&&drag.g)},
    lit:id=>!busy&&api.sel!=null&&o.targets(api.sel).includes(id),
    html(maxH){const L=o.items(),n=L.length,W=o.panel.clientWidth-26;let h=0,rows=1;
      for(let r=1;r<6;r++){const c=Math.ceil(n/r),w=Math.min(o.most||46,(W-(c-1)*gap)/c,(maxH-(r-1)*gap)/r/ratio);if(w>h*1.08+.5){h=w;rows=r}}
      h=Math.floor(Math.max(15,h));
      return`<div class="held-in" style="--h:${h}px;gap:${gap}px;max-width:${Math.ceil(n/rows)*(h+gap)+4}px;margin:0 auto">${L.map((t,i)=>`<button data-h="${i}" class="${busy||many()||o.targets(i).length?'':'no'} ${i===api.sel||api.picks.includes(i)?'on':''} ${o.cls?o.cls(i):''}" aria-label="${esc(o.label?o.label(i):'')}">${o.draw(t)}</button>`).join('')}</div>`}};
  const el=i=>o.panel.querySelector(`[data-h="${i}"]`),mine=()=>!!o.panel.offsetParent;
  function tap(i,b){if(many()){const k=api.picks.indexOf(i);if(k>=0)api.picks.splice(k,1);else{api.picks.push(i);if(api.picks.length>many())api.picks.shift()}tick(.25);buzz(8);o.onPick();return}
    const T=o.targets(i);
    if(!T.length){b.classList.remove('wig');void b.offsetWidth;b.classList.add('wig');tick(.15);return}
    if(api.sel===i&&T.length===1){o.onPlay(i,T[0],b.getBoundingClientRect());return} // a second tap plays when there's only one place
    api.sel=api.sel===i?null:i;tick(.25);buzz(8);o.onPick()}
  const local=e=>{const r=app.getBoundingClientRect();return flipped()?[r.right-e.clientX,r.bottom-e.clientY]:[e.clientX-r.left,e.clientY-r.top]};
  o.panel.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-h]');if(!b||busy||!e.isPrimary)return;if(drag&&drag.g)drag.g.remove();drag={id:e.pointerId,i:+b.dataset.h,x:e.clientX,y:e.clientY,b};
    /* Dragging redraws the hand, so the tile first touched is gone from the page. Some phones then stop sending pointer events,
       so the panel takes over the pointer, and the old tile's own touch events, which always keep coming, are followed too. */
    try{o.panel.setPointerCapture(e.pointerId)}catch(x){}
    const id=e.pointerId,at=(t,f,off)=>{const p=t.changedTouches[0];if(drag&&drag.id===id)f({pointerId:id,clientX:p.clientX,clientY:p.clientY},off)};
    b.addEventListener('touchmove',t=>at(t,move));b.addEventListener('touchend',t=>at(t,end),{once:true});b.addEventListener('touchcancel',t=>at(t,end,true),{once:true})});
  function move(e){const d=drag;if(!d||e.pointerId!==d.id)return;
    if(many())return;if(!d.g){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return;wake();api.sel=d.i;d.h=parseFloat(d.b.parentNode.style.getPropertyValue('--h'));o.onPick();
      const g=d.g=document.createElement('div');g.id='ghost';g.style.setProperty('--h',d.h*1.1+'px');g.innerHTML=o.draw(o.items()[d.i]);app.append(g);const s=el(d.i);if(s)s.style.opacity=.2}
    const[x,y]=local(e);d.g.style.transform=`translate(${x-d.h*.55}px,${y-d.h*ratio*1.05}px) rotate(4deg)`} // held just above the finger
  function end(e,off){const d=drag;if(!d||e.pointerId!==d.id)return;drag=null;
    if(!d.g){if(!off&&!busy&&d.b.isConnected)tap(d.i,d.b);return}
    const at=d.g.getBoundingClientRect(),k=flipped()?-1:1;d.g.remove();
    const spot=[0,-d.h*ratio*.55*k].map(y=>document.elementFromPoint(e.clientX,e.clientY+y)).map(x=>x&&x.closest('[data-t]')).find(Boolean);
    if(!off&&spot&&o.targets(d.i).includes(+spot.dataset.t))o.onPlay(d.i,+spot.dataset.t,at);else{api.sel=null;o.onPick()}}
  addEventListener('pointermove',move);addEventListener('pointerup',e=>end(e));addEventListener('pointercancel',e=>end(e,true));
  o.board.addEventListener('click',e=>{const r=e.target.closest('[data-t]');if(!r||!mine()||!api.lit(+r.dataset.t))return;const b=el(api.sel);o.onPlay(api.sel,+r.dataset.t,b&&b.getBoundingClientRect())});
  return api}
/* slide something from where it was in the hand to where it now lies */
function flyTo(to,from){if(!to||!from||calm)return;const b=to.getBoundingClientRect(),r=app.getBoundingClientRect(),k=flipped()?-1:1,c=to.cloneNode(true),box=document.createElement('div');
  box.style.cssText=`position:absolute;z-index:4;pointer-events:none;left:${k<0?r.right-b.right:b.left-r.left}px;top:${k<0?r.bottom-b.bottom:b.top-r.top}px;--h:${getComputedStyle(to).getPropertyValue('--h')}`;box.append(c);app.append(box);to.style.visibility='hidden';
  box.animate([{transform:`translate(${(from.x+from.width/2-b.x-b.width/2)*k}px,${(from.y+from.height/2-b.y-b.height/2)*k}px) scale(1.5) rotate(-12deg)`},{transform:'scale(1.12)',offset:.8},{transform:'none'}],{duration:280,easing:'cubic-bezier(.3,.7,.3,1)'}).finished.catch(()=>{}).then(()=>{box.remove();to.style.visibility=''})}
