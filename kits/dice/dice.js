/* Dice kit: real rounded dice for any dice game. It knows how dice look, roll, sound and get thrown, and nothing about scoring.
   const tray=DiceTray(host,{
     n:5,                how many dice          area:element      where swipes and throws start
     held:i=>bool,       drawn dark, not thrown ready:()=>bool    may the dice be thrown now?
     byHand:()=>bool,    drag to throw, or just swipe up
     onThrow:vec=>{},    the player threw: pick values, then call tray.set for each die with the same vec
     onTap:i=>{} })
   tray.set(i,value,spin,vec)   show a value (0 is blank), tumbling there if spin      tray.paint()   redraw after held changes */
const rollDie=()=>{const a=new Uint8Array(1);do crypto.getRandomValues(a);while(a[0]>251);return a[0]%6+1};
const DiceTray=(()=>{
const PIP={0:[],1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const ROT={0:[0,0],1:[0,0],2:[-90,0],3:[0,-90],4:[0,90],5:[90,0],6:[0,180]};
const trays=[];let ready3d=false;
/* Real rounded dice without a library: one small hidden WebGL canvas ray-marches a rounded cube
   (so edges and corners have true normals), and each frame is copied into the five dice on the page.
   Axes follow CSS: x right, y down, z toward the viewer. Nothing is drawn while the dice are at rest. */
const FS=`precision highp float;uniform mat3 R;uniform float res,held,blank;
const float r=.34;
float sd(vec3 p){vec3 q=abs(p)-(1.-r);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float dots(vec2 u,float v,out vec2 c){c=vec2(9.);float s=.47;vec2 a=abs(u);
  if(v==1.||v==3.||v==5.)c=u;
  if(v==2.||v==3.){vec2 k=u-vec2(s,-s)*(u.x-u.y>0.?1.:-1.);if(length(k)<length(c))c=k;}
  if(v>3.5){vec2 k=u-s*vec2(u.x<0.?-1.:1.,u.y<0.?-1.:1.);if(length(k)<length(c))c=k;}
  if(v==6.){vec2 k=u-vec2(u.x<0.?-s:s,0.);if(length(k)<length(c))c=k;}
  return v==1.?.24:.17;}
void main(){vec2 u=(gl_FragCoord.xy/res*2.-1.)*vec2(1.65,-1.65);
  vec3 o=vec3(0.,0.,9.),d=normalize(vec3(u,-9.));float t=7.2,m=9.,tm=7.2;
  for(int i=0;i<40;i++){float h=sd((o+d*t)*R);if(h<m){m=h;tm=t;}if(h<.0008||t>11.)break;t+=h;}
  float px=3.3/res,cov=1.-smoothstep(0.,px*1.4,m);if(cov<=0.){gl_FragColor=vec4(0.);return;}
  vec3 p=(o+d*tm)*R,n=normalize(sign(p)*max(abs(p)-(1.-r),0.)+1e-5*p),a=abs(p),U,V;float v;
  if(a.z>a.x&&a.z>a.y){v=p.z>0.?1.:6.;U=vec3(sign(p.z),0.,0.);V=vec3(0.,1.,0.);}
  else if(a.x>a.y){v=p.x>0.?3.:4.;U=vec3(0.,0.,-sign(p.x));V=vec3(0.,1.,0.);}
  else{v=p.y<0.?2.:5.;U=vec3(1.,0.,0.);V=vec3(0.,0.,-sign(p.y));}
  vec2 c;float pr=dots(vec2(dot(p,U),dot(p,V)),v,c),e=min(px*1.1/max(-dot(R*n,d),.12),pr*.8),pip=(1.-smoothstep(pr-e,pr+e,length(c)))*(1.-blank);
  /* cartoon shading: flat faces, and a crisp band where the edge normals turn away, lighter toward the light */
  vec3 N=R*n,A=abs(n);float k=dot(N,normalize(vec3(-.35,-.8,.6)));
  float band=1.-smoothstep(.83,.87,max(A.x,max(A.y,A.z))),lit=smoothstep(.3,.42,k);
  vec3 F=R*(a.z>a.x&&a.z>a.y?vec3(0.,0.,sign(p.z)):a.x>a.y?vec3(sign(p.x),0.,0.):vec3(0.,sign(p.y),0.));
  float low=1.-smoothstep(-.25,.15,dot(F,normalize(vec3(-.35,-.8,.6))));
  vec3 ink=vec3(.13,.1,.2);
  vec3 face=mix(mix(vec3(1.),vec3(.945,.925,.975),low),mix(ink,vec3(.1,.07,.16),low),held);
  vec3 edge=mix(mix(vec3(.83,.79,.9),vec3(.925,.905,.955),lit),mix(vec3(.03,.02,.06),vec3(.25,.21,.36),lit),held);
  vec3 col=mix(mix(face,edge,band),mix(ink,vec3(1.),held),pip);
  gl_FragColor=vec4(min(col,1.)*cov,cov);}`;
const gc=document.createElement('canvas');let gl=null,un={};
function initGL(){try{gl=gc.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});if(!gl)return;
  const P=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,c);gl.compileShader(h);gl.attachShader(P,h)}
  gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(P));gl=null;return}
  gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(P,'a'),2,gl.FLOAT,false,0,0);
  un={};for(const n of['R','res','held','blank'])un[n]=gl.getUniformLocation(P,n)}catch(e){gl=null}}
gc.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null});
gc.addEventListener('webglcontextrestored',()=>{initGL();trays.forEach(t=>t.paint())});
return(host,o)=>{if(!ready3d){ready3d=true;initGL()}
const held_=i=>!!(o.held&&o.held(i));
/* one die's landing; T is the length of its hop in seconds, so the hits line up with what you see */
const tumble=(i,T,force)=>tumbleHits(SOUND,T,force,(i-mid0)*.26*(flipped()?-1:1)).forEach(h=>hitDie(h.k,h.t,h.v,h.x));
host.innerHTML=Array.from({length:o.n||5},(_,i)=>i).map(i=>`<button class="die" data-i="${i}"><span class="lift"><span class="hop"><canvas class="cube"></canvas></span></span></button>`).join('');
const dies=[...host.querySelectorAll('.die')],vals=dies.map(()=>1),mid0=(dies.length-1)/2,now3=dies.map(()=>[0,0]),spins=dies.map(()=>null);
const TILT=-13,lean=dies.map(()=>0); // dice lean back while they move, and face you squarely at rest
function paint(i){
  const c=dies[i].querySelector('canvas'),w=dies[i].offsetWidth;if(!w)return;
  const z=Math.round(w*1.54*Math.min(devicePixelRatio||1,2.5));if(c.width!==z)c.width=c.height=z;
  const x=c.getContext('2d'),held=held_(i)?1:0,v=vals[i];x.clearRect(0,0,z,z);
  if(!gl){ // no WebGL: a plain flat face
    const a=z*.18,b=z*.64;x.fillStyle=held?'#211a33':'#fff';x.beginPath();x.roundRect?x.roundRect(a,a,b,b,b*.2):x.rect(a,a,b,b);x.fill();x.fillStyle=held?'#fff':'#211a33';
    PIP[v].forEach(k=>{x.beginPath();x.arc(a+b*(.24+k%3*.26),a+b*(.24+(k/3|0)*.26),b*.09,0,7);x.fill()});return}
  if(gc.width!==z)gc.width=gc.height=z;gl.viewport(0,0,z,z);
  const D=Math.PI/180,[ax,ay]=now3[i],X=(ax)*D,Y=ay*D,T=lean[i]*D,cx=Math.cos(X),sx=Math.sin(X),cy=Math.cos(Y),sy=Math.sin(Y),ct=Math.cos(T),st=Math.sin(T);
  const m=[[cy,0,sy],[sx*sy,cx,-sx*cy],[-cx*sy,sx,cx*cy]],q=[m[0],m[1].map((n,k)=>ct*n-st*m[2][k]),m[1].map((n,k)=>st*n+ct*m[2][k])];
  gl.uniformMatrix3fv(un.R,false,[q[0][0],q[1][0],q[2][0],q[0][1],q[1][1],q[2][1],q[0][2],q[1][2],q[2][2]]);
  gl.uniform1f(un.res,z);gl.uniform1f(un.held,held);gl.uniform1f(un.blank,v?0:1);
  gl.drawArrays(gl.TRIANGLES,0,3);x.drawImage(gc,0,0)}
const paintAll=()=>dies.forEach((_,i)=>paint(i));
let turnRaf=0;function turning(t){turnRaf=0;let more=false;
  spins.forEach((s,i)=>{if(!s)return;const k=Math.min(1,Math.max(0,(t-s.t)/s.d)),e=1-(1-k)**2.6;now3[i]=[0,1].map(a=>s.a[a]+(s.b[a]-s.a[a])*e);
    const q=Math.max(0,(k-.6)/.4),z=q*q*(3-2*q);lean[i]=(s.l+(TILT-s.l)*Math.min(1,k*6))*(1-z);paint(i);if(k<1)more=true;else spins[i]=null});
  if(more)turnRaf=requestAnimationFrame(turning)}
const sized=new ResizeObserver(paintAll);sized.observe(host);
function setDie(i,v,spin,vec){const from=now3[i],t=ROT[v];
  const near=(a,b,n)=>b+360*(Math.round((a-b)/360)+n);
  const s=()=>(1+(Math.random()*2|0))*(Math.random()<.5?-1:1);
  // whole turns on both axes, so the die always lands square on its value
  vals[i]=v;const to=[near(from[0],t[0],spin?s():0),near(from[1],t[1],spin?s():0)];
  const hop=dies[i].querySelector('.hop');
  if(spin&&!calm){const D=560+i*85,at=hop.style.transform||'none',r=()=>Math.random()*30-15;hop.style.transform='';
    spins[i]={a:from,b:to,l:lean[i],t:performance.now(),d:D+60};if(!turnRaf)turnRaf=requestAnimationFrame(turning);
    const mid=vec?`translate(${vec[0]+r()*2-(i-mid0)*18}px,${vec[1]+r()}px) rotate(${r()*3}deg)`:`translate(${r()}px,-74px) rotate(${r()}deg)`;
    hop.animate([{transform:at},{transform:mid,offset:.35,easing:'ease-in'},{transform:'translateY(0)',offset:.72},{transform:'translateY(-13px)',offset:.85},{transform:'none'}],{duration:D+90,easing:'ease-out'});
    tumble(i,(D+90)/1000,vec?Math.min(1,.62+Math.hypot(...vec)/300):.75)}
  else{spins[i]=null;now3[i]=to;lean[i]=0;paint(i)}
  hop.style.transform='';dies[i].classList.toggle('blank',!v)}
/* ---------- touch ---------- */
let sy=0,swiped=false,grab=null;
/* Hand throwing: press the dice, they gather under the finger and rattle; letting go after a real drag throws them that way */
const free=()=>dies.map((_,i)=>i).filter(i=>!held_(i));
function gather(e){const g=grab;g.on=true;swiped=true;clearTimeout(g.t);wake();buzz(12);free().forEach((_,n)=>hitDie('clink',.02+n*.035+Math.random()*.02,.1+n*.03,(n-mid0)*.15));
  g.home=dies.map(d=>{const r=d.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});free().forEach(i=>{lean[i]=TILT;paint(i)});carry(0)}
function carry(step){const g=grab,k=flipped()?-1:1,w=dies[0].offsetWidth;
  free().forEach((i,n)=>{const a=n*1.257+g.dist*.012,R=w*.62,j=calm?0:Math.min(9,step*.6),q=()=>(Math.random()*2-1)*j;
    dies[i].querySelector('.hop').style.transform=`translate(${(g.x-g.home[i][0])*k+Math.cos(a)*R+q()}px,${(g.y-g.home[i][1])*k+Math.sin(a)*R*.8-w*.3+q()}px) rotate(${q()*4+Math.sin(g.dist*.03+n)*18}deg)`})}
function settle(){dies.forEach((d,i)=>{lean[i]=0;paint(i);const h=d.querySelector('.hop'),f=h.style.transform;h.style.transform='';if(f&&!calm)h.animate([{transform:f},{transform:'none'}],{duration:220,easing:'ease-out'})})}
o.area.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;swiped=false;
  if(!o.byHand()){sy=e.clientY;return}
  if(!o.ready())return;
  grab={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,dist:0,snd:0,log:[],on:false};
  grab.t=setTimeout(()=>grab&&!grab.on&&gather(),220)});
addEventListener('pointermove',e=>{const g=grab;if(!g||e.pointerId!==g.id)return;
  const step=Math.hypot(e.clientX-g.x,e.clientY-g.y);g.x=e.clientX;g.y=e.clientY;
  if(!g.on){if(Math.hypot(g.x-g.x0,g.y-g.y0)<10)return;gather()}
  g.dist+=step;g.snd+=step;g.log.push([performance.now(),g.x,g.y]);if(g.log.length>8)g.log.shift();
  // in the hand: steady soft clinks, and a louder "ca-clink" each time the shake turns around
  const dir=Math.sign(e.movementX||0),turned=dir&&g.dir&&dir!==g.dir;if(dir)g.dir=dir;
  if(turned||g.snd>46){g.snd=0;const v=Math.min(.6,.1+step*.018)*(turned?1:.55),x=Math.random()*.5-.25;
    hitDie('clink',0,v,x);hitDie(turned?'clunk':'clink',.018+Math.random()*.025,v*.55,-x);if(turned)hitDie('clink',.055+Math.random()*.03,v*.4,x);buzz(6)}
  carry(step)});
function drop(e,cancel){const g=grab;if(!g||e.pointerId!==g.id)return;grab=null;clearTimeout(g.t);if(!g.on)return;
  setTimeout(()=>swiped=false,60);
  if(cancel||g.dist<60){settle();return}
  const k=flipped()?-1:1,now=performance.now(),l=g.log.find(p=>now-p[0]<120)||[now-1,g.x,g.y],dt=Math.max(16,now-l[0]);
  let vx=(g.x-l[1])/dt*k,vy=(g.y-l[2])/dt*k;const sp=Math.hypot(vx,vy);
  if(sp<.25){vx=0;vy=-.5}
  const m=Math.min(1,1.6/Math.max(sp,.01)),W=o.area.clientWidth*.24,vec=[Math.max(-W,Math.min(W,vx*m*80)),Math.max(-120,Math.min(70,vy*m*90))];
  o.onThrow(vec)}
addEventListener('pointerup',e=>{if(grab){drop(e);return}if(!sy)return;const d=(sy-e.clientY)*(flipped()?-1:1);sy=0;if(d>45){swiped=true;setTimeout(()=>swiped=false,60);if(o.ready())o.onThrow()}});
addEventListener('pointercancel',e=>{sy=0;drop(e,true)});
host.addEventListener('click',e=>{const b=e.target.closest('.die');if(b&&!swiped&&o.onTap)o.onTap(+b.dataset.i)});
const api={set:setDie,paint:paintAll,dies};trays.push(api);return api}})();
