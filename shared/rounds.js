/* For games played over several rounds. Each player has rs, the list of their round scores.
   closeRound(scores,outcome)  add a score each and show the round screen (S.phase 'round')
   roundPanel({note,last,next,under})  draw that screen; under(p) is optional html below a player
   segs(key,label,[[value,text]],off)  a row of option buttons that set S[key]; off(value) disables one */
const roundTotal=p=>sum(p.rs||[]);
function closeRound(scores){busy=false;S.players.forEach((p,i)=>p.rs.push(scores[i]));S.phase='round';save();draw();face()}
function roundPanel({note,last,next='Next round',under}){const r=S.players.map(p=>({p,s:p.rs[p.rs.length-1]})).sort((a,b)=>a.s-b.s);
  $('roundP').innerHTML=`<p class="note">${note}</p>`+r.map(({p,s})=>{const u=under?under(p):'';return`<div class="rank"><div>${pav(p,36)}<span>${esc(name(p))}<small style="display:block">${G.total(p)} in total</small></span><b>${s>0?'+'+s:s}</b></div>${u?`<div class="left">${u}</div>`:''}</div>`}).join('')+`<button class="big" id="next">${last?'See who won':next}</button>${S.undo?'<button class="link" data-undo style="min-height:44px;text-decoration:underline">Undo last move</button>':''}`}
function roundSheet(){const P=S.players,n=Math.max(0,...P.map(p=>p.rs.length));
  return`<thead><tr><th></th>${P.map(p=>`<th style="background:${COL[p.c]}">${esc(name(p))}</th>`).join('')}</tr></thead><tbody>${[...Array(n)].map((_,i)=>`<tr><td>Round ${i+1}</td>${P.map(p=>`<td>${p.rs[i]}</td>`).join('')}</tr>`).join('')}<tr><td>Total</td>${P.map(p=>`<td>${G.total(p)}</td>`).join('')}</tr></tbody>`}
const segs=(key,label,list,off)=>`<div class="seg" role="group" aria-label="${label}">${list.map(([v,t])=>`<button data-seg="${key}" data-v="${v}" aria-pressed="${S[key]===v}" ${off&&off(v)?'disabled':''}>${t}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-seg]');if(b){S[b.dataset.seg]=+b.dataset.v;save();draw()}});
