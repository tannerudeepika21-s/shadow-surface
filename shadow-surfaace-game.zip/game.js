const c=document.getElementById('c'),ui=document.getElementById('ui'),hud=document.getElementById('hud');
let x=c.getContext('2d');
const menu=document.getElementById('menu'),shopEl=document.getElementById('shop'),topEl=document.getElementById('toprun');
const scEl=document.getElementById('sc'),bsEl=document.getElementById('bs'),cnEl=document.getElementById('cn'),muteBtn=document.getElementById('mute'),pauseBtn=document.getElementById('pause');
let W,H,hz,bTop,deckY,shY,VW,trees=[],clouds=[];
const asph=document.createElement('canvas');asph.width=asph.height=128;
(function(){
  const a=asph.getContext('2d');a.fillStyle='#565d6b';a.fillRect(0,0,128,128);
  for(let i=0;i<900;i++){a.fillStyle=Math.random()<.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.1)';a.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*1.5,1+Math.random()*1.5)}
  a.fillStyle='rgba(0,0,0,.06)';a.fillRect(0,60,128,6);
})();
function size(){
  const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;
  c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0);
  hz=H*.16;bTop=H*.74;deckY=bTop+(H-bTop)*.58;shY=bTop-(bTop-hz)*.14;document.documentElement.style.setProperty('--bridge',(H-bTop)+'px');VW=Math.min(W*.13,100,H*.11);
  trees=[];for(let i=0;i<W/15+2;i++)trees.push([i*15+Math.random()*8,H*.1+Math.random()*H*.04,9+Math.random()*10,Math.random()]);
  clouds=[];for(let i=0;i<4;i++)clouds.push([Math.random()*W,H*.01+Math.random()*H*.05,40+Math.random()*50,8+Math.random()*10]);
}
addEventListener('resize',size);size();
const lx=l=>W*(.5+.3*l);

/* ---------- music ---------- */
let AC=null,master=null,noiseBuf=null,musicOn=true,step=0,nextT=0;
const BPM=112,SP=60/BPM/4;
const CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],ROOT=[45,41,36,43];
const mf=m=>440*Math.pow(2,(m-69)/12);
function tone(f,t,d,type,v){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.05);
}
function pad(ch,t,d){
  for(const m of ch){
    const o=AC.createOscillator(),g=AC.createGain();
    o.type='sine';o.frequency.value=mf(m);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.4);g.gain.linearRampToValueAtTime(0,t+d);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.05);
  }
}
function kick(t){
  const o=AC.createOscillator(),g=AC.createGain();
  o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);
  g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+.2);
}
function hat(t){
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=noiseBuf;f.type='highpass';f.frequency.value=7000;
  g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);
  s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+.06);
}
const LEAD=[0,-1,2,-1,1,-1,2,0, -1,2,-1,1,0,-1,-1,-1];
function playStep(n,t){
  const bar=Math.floor(n/16)%4,s=n%16,ch=CH[bar];
  if(s===0)pad(ch,t,SP*16);
  if(s%2===0)tone(mf(ch[(s/2)%3]+(s%8>=4?12:0)),t,SP*1.6,'triangle',.07);
  if(s===0||s===6||s===8||s===14)tone(mf(ROOT[bar]),t,SP*2.2,'sine',.22);
  if(s%4===0)kick(t);
  if(s%4===2)hat(t);
  const L=LEAD[s];if(L>=0&&bar%2===1||(L>=0&&s<8))tone(mf(ch[L]+24),t,SP*2,'sine',.05);
}
function sched(){
  if(!AC)return;
  while(nextT<AC.currentTime+.15){playStep(step,nextT);nextT+=SP;step++}
}
function initAudio(){
  try{
    if(!AC){
      AC=new (window.AudioContext||window.webkitAudioContext)();
      master=AC.createGain();master.gain.value=musicOn?.5:0;master.connect(AC.destination);
      noiseBuf=AC.createBuffer(1,AC.sampleRate*.1,AC.sampleRate);
      const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      nextT=AC.currentTime+.1;setInterval(sched,25);
    }
    if(AC.state==='suspended'&&!paused)AC.resume();
  }catch(e){AC=null}
}
function vol(v){if(master)master.gain.setTargetAtTime(musicOn?v:0,AC.currentTime,.1)}
const IC_PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="#1b2340" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="#1b2340" stroke="none"/></svg>',IC_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="#1b2340" stroke="none"/></svg>';
const IC_ON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const IC_OFF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6"/></svg>';
const COINSVG='<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#ffd23f" stroke="#b8860b" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#b8860b" stroke-width="1.5"/></svg>';
function syncMusicUI(){
  muteBtn.innerHTML=musicOn?IC_ON:IC_OFF;muteBtn.setAttribute('aria-label',musicOn?'Music on':'Music off');
  document.getElementById('mMusicCap').innerHTML=(musicOn?IC_ON:IC_OFF)+'<span>'+(musicOn?'On':'Off')+'</span>';
}
function toggleMusic(){
  initAudio();musicOn=!musicOn;vol(state==='play'?.5:.25);
  try{localStorage.setItem('ssMusic',musicOn?'1':'0')}catch(e){}
  syncMusicUI();
}
muteBtn.addEventListener('click',toggleMusic);
document.getElementById('bMusic').addEventListener('click',toggleMusic);

/* ---------- game ---------- */
const SKINS=[
 {id:'kai',name:'Kai',price:0,hair:'#1a2a5e',hl:'#4a67c9',eye:'#1fb5ad',jacket:'#2b3a67',shirt:'#f4f4f8',trim:'#e8590c',pants:'#1b2340',acc:'scarf',accc:'#d62839',acc2:'#b81f30',style:'spiky'},
 {id:'mika',name:'Mika',price:150,hair:'#e0508a',hl:'#ff9cc4',eye:'#7a5cff',jacket:'#f3eefc',shirt:'#ff9cc4',trim:'#e0508a',pants:'#3a2f6b',acc:'ribbon',accc:'#ffd23f',acc2:'#ffd23f',style:'twin'},
 {id:'ren',name:'Ren',price:300,hair:'#c9d3e6',hl:'#ffffff',eye:'#9b59ff',jacket:'#2a2c38',shirt:'#9b59ff',trim:'#9b59ff',pants:'#14151a',acc:'hood',accc:'#3a3d4d',acc2:'#3a3d4d',style:'spiky'},
 {id:'yuna',name:'Yuna',price:500,hair:'#2f9e6a',hl:'#7be3ac',eye:'#ff9f1c',jacket:'#ffd23f',shirt:'#fff7d1',trim:'#2f9e6a',pants:'#2b3a67',acc:'phones',accc:'#1b2340',acc2:'#1b2340',style:'long'},
 {id:'haru',name:'Haru',price:800,hair:'#e8590c',hl:'#ffb36b',eye:'#3a86ff',jacket:'#1f8a70',shirt:'#e9fff7',trim:'#ffffff',pants:'#1b2340',acc:'band',accc:'#ffffff',acc2:'#ffffff',style:'spiky'},
 {id:'nova',name:'Nova',price:1200,hair:'#6a3fd1',hl:'#b99cff',eye:'#ff4d8d',jacket:'#1a1a46',shirt:'#ffd23f',trim:'#ffd23f',pants:'#14143a',acc:'cape',accc:'#6a3fd1',acc2:'#7d54e6',style:'long'}
];
const skinOf=id=>SKINS.find(k=>k.id===id)||SKINS[0];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let paused=false,pauseT=0,state='menu',t=0,lane=0,pxs=W/2,targetX=W/2,dragging=false,dragX=0,dragBase=0,vs=[],coins=[],lastRow=null,roll=0,last=0,lock=0,shake=0,face=1,mv=0,runCoins=0;
let best=LS.get('ssface',0)|0,runs=LS.get('ssruns',0)|0,wallet=LS.get('ssCoins',0)|0,allCoins=LS.get('ssCoinsAll',0)|0;
let owned=LS.get('ssOwned',['kai']),skinId=LS.get('ssSkin','kai'),topRuns=LS.get('ssTop',[]);
if(!Array.isArray(owned)||!owned.includes('kai'))owned=['kai'];
if(!owned.includes(skinId))skinId='kai';
if(!Array.isArray(topRuns))topRuns=[];
if(LS.get('ssMusic',1)===0||LS.get('ssMusic',1)==='0')musicOn=false;
bsEl.textContent=best;
function saveCoins(){LS.set('ssCoins',wallet);LS.set('ssCoinsAll',allCoins)}
addEventListener('pagehide',saveCoins);
function refreshMenu(){
  document.getElementById('mTop').textContent=best;
  document.getElementById('mWallet').textContent=wallet;
  syncMusicUI();
}
refreshMenu();
function fmtDate(ts){try{return new Date(ts).toLocaleDateString(undefined,{day:'numeric',month:'short'})}catch(e){return ''}}
function drawPreview(cv,sk){
  const keep=x;x=cv.getContext('2d');
  try{x.clearRect(0,0,cv.width,cv.height);drawAnime(150,296,230,1.3,0,'happy',sk)}finally{x=keep}
}
function renderShop(){
  document.getElementById('walletS').textContent=wallet;
  const g=document.getElementById('shopGrid');g.innerHTML='';
  for(const sk of SKINS){
    const own=owned.includes(sk.id),sel=skinId===sk.id;
    const card=document.createElement('div');card.className='sk'+(sel?' on':'');
    const cv=document.createElement('canvas');cv.width=300;cv.height=320;
    const nm=document.createElement('div');nm.className='nm';nm.textContent=sk.name;
    const b=document.createElement('button');b.type='button';b.className='buy'+(sel?' sel':'');
    if(sel){b.textContent='Selected';b.disabled=true}
    else if(own){b.textContent='Select';b.onclick=()=>{skinId=sk.id;LS.set('ssSkin',skinId);renderShop()}}
    else{
      b.innerHTML=COINSVG+'<span>'+sk.price+'</span>';b.disabled=wallet<sk.price;
      b.onclick=()=>{if(wallet>=sk.price){wallet-=sk.price;owned.push(sk.id);skinId=sk.id;saveCoins();LS.set('ssOwned',owned);LS.set('ssSkin',skinId);renderShop();refreshMenu()}};
    }
    card.append(cv,nm,b);g.appendChild(card);drawPreview(cv,sk);
  }
}
function renderTop(){
  document.getElementById('topBig').textContent=best;
  const ol=document.getElementById('topList');ol.innerHTML='';
  if(!topRuns.length){const li=document.createElement('li');li.textContent='No runs yet. Tap to play!';ol.appendChild(li)}
  topRuns.forEach((r,i)=>{const li=document.createElement('li');li.innerHTML='<span>#'+(i+1)+'</span><span>'+r.s+'</span><span>'+fmtDate(r.d)+'</span>';ol.appendChild(li)});
  document.getElementById('tRuns').textContent=runs;document.getElementById('tCoins').textContent=allCoins;
}
function openShop(){saveCoins();renderShop();shopEl.style.display='flex'}
function openTop(){renderTop();topEl.style.display='flex'}
document.getElementById('bShop').addEventListener('click',openShop);
document.getElementById('toShop').addEventListener('click',openShop);
document.getElementById('bTop').addEventListener('click',openTop);
document.getElementById('shopX').addEventListener('click',()=>{shopEl.style.display='none';refreshMenu()});
document.getElementById('topX').addEventListener('click',()=>{topEl.style.display='none'});
function showMenu(){
  state='menu';vs=[];coins=[];lastRow=null;t=0;paused=false;
  ui.style.display='none';hud.style.display='none';
  menu.style.display='block';refreshMenu();
}
document.getElementById('toMenu').addEventListener('click',showMenu);
function start(){
  runs++;LS.set('ssruns',runs);
  menu.style.display='none';shopEl.style.display='none';topEl.style.display='none';
  initAudio();vol(.5);syncMusicUI();
  state='play';paused=false;pauseBtn.innerHTML=IC_PAUSE;pauseBtn.setAttribute('aria-label','Pause');
  t=0;lane=0;targetX=lx(0);dragging=false;vs=[];coins=[];lastRow=null;shake=0;runCoins=0;cnEl.textContent='0';
  ui.style.display='none';hud.style.display='flex';
}
function die(){
  state='over';lock=Date.now()+700;shake=.4;vol(.25);saveCoins();
  if(AC&&musicOn){tone(90,AC.currentTime,.3,'sawtooth',.25)}
  const s=Math.floor(t*10),nb=s>best;
  if(nb){best=s;LS.set('ssface',best)}
  if(s>0){topRuns.push({s:s,d:Date.now()});topRuns.sort((a,b)=>b.s-a.s);topRuns=topRuns.slice(0,5);LS.set('ssTop',topRuns)}
  bsEl.textContent=best;
  document.getElementById('l1').textContent=nb?'New best score!':'A vehicle touched your shadow.';
  document.getElementById('l2').textContent='Score: '+s;
  document.getElementById('l3').textContent='Coins collected: '+runCoins;
  ui.style.display='flex';hud.style.display='none';paused=false;
}
function setPause(p){
  if(p&&state!=='play')return;
  paused=p;dragging=false;pauseBtn.innerHTML=p?IC_PLAY:IC_PAUSE;pauseBtn.setAttribute('aria-label',p?'Resume':'Pause');
  if(p)saveCoins();
  try{if(AC){if(p)AC.suspend();else AC.resume()}}catch(e){}
}
pauseBtn.addEventListener('click',()=>setPause(!paused));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')setPause(true)});
addEventListener('pointerdown',e=>{
  if(e.target.closest&&e.target.closest('[data-ui]'))return;
  if(paused)return;
  if(state!=='play'){if(Date.now()>lock)start();return}
  dragging=true;dragX=e.clientX;dragBase=targetX;
});
addEventListener('pointermove',e=>{
  if(!dragging||state!=='play')return;
  lane=Math.max(-1,Math.min(1,Math.round((dragBase+(e.clientX-dragX)*1.3-W/2)/(W*.3))));targetX=lx(lane);
});
addEventListener('pointerup',()=>{dragging=false});
addEventListener('pointercancel',()=>{dragging=false});
addEventListener('keydown',e=>{
  if(state==='play'&&(e.key==='p'||e.key==='P'||e.key==='Escape')){setPause(!paused);return}
  if(paused)return;
  if(state!=='play'){if((e.key===' '||e.key==='Enter')&&Date.now()>lock&&shopEl.style.display!=='flex'&&topEl.style.display!=='flex')start();return}
  if(e.key==='ArrowLeft'||e.key==='a'){lane=Math.max(-1,lane-1);targetX=lx(lane)}
  if(e.key==='ArrowRight'||e.key==='d'){lane=Math.min(1,lane+1);targetX=lx(lane)}
});
const COLS=['#d62839','#f08a24','#5b3f9b','#1f8a70','#f2b705','#2b6fdb','#c8ccd4'];
function spawnRow(){
  const free=Math.floor(Math.random()*3)-1;
  const others=[-1,0,1].filter(l=>l!==free).sort(()=>Math.random()-.5);
  const nb=Math.random()<Math.min(.6,.15+t*.01)?2:1;
  let maxLen=0;const y0=hz;
  for(let i=0;i<nb;i++){
    const truck=Math.random()<.25,L=VW*(truck?3:1.9);
    maxLen=Math.max(maxLen,L);
    vs.push({lane:others[i],len:L,truck,y:y0-L/2,col:COLS[Math.floor(Math.random()*COLS.length)]});
  }
  lastRow={y:y0-maxLen/2,len:maxLen};
  if(state==='play'&&Math.random()<.65){const n=4,span=maxLen+VW;for(let i=0;i<n;i++)coins.push({lane:free,y:y0-span*(i+.5)/n,ph:Math.random()*6})}
}
function speedAt(t){return(520+700*(1-Math.exp(-t/38)))*(H/800)}
function update(dt){
  roll+=(state==='play'?speedAt(t):state==='menu'?420*(H/800):40*(H/800))*dt;
  const dx=targetX-pxs;mv=dx;
  if(Math.abs(dx)>4)face=dx>0?1:-1;
  pxs+=dx*Math.min(1,dt*25);
  for(const cl of clouds){cl[0]+=cl[3]*dt;if(cl[0]>W+cl[2])cl[0]=-cl[2]}
  if(state==='over'){shake=Math.max(0,shake-dt);return}
  if(state==='menu'){
    const msp=420*(H/800);
    for(const v of vs)v.y+=msp*dt;
    if(lastRow)lastRow.y+=msp*dt;
    if(!lastRow||lastRow.y-lastRow.len/2>=hz+VW*5)spawnRow();
    vs=vs.filter(v=>v.y-v.len/2<bTop);
  }
  if(state!=='play')return;
  t+=dt;
  const sp=speedAt(t);
  for(const v of vs)v.y+=sp*dt;
  for(const q of coins)q.y+=sp*dt;
  if(lastRow)lastRow.y+=sp*dt;
  const gap=Math.max(VW*2.2,sp*Math.max(.35,.6-t*.004));
  if(!lastRow||lastRow.y-lastRow.len/2>=hz+gap)spawnRow();
  for(const v of vs){
    if((v.lane===lane||Math.abs(lx(v.lane)-pxs)<VW*.45)&&Math.abs(v.y-shY)<v.len/2+VW*.1){die();return}
  }
  for(const q of coins){
    if(!q.got&&q.lane===lane&&Math.abs(q.y-shY)<VW*.6){
      q.got=true;runCoins++;wallet++;allCoins++;cnEl.textContent=String(runCoins);
      if(AC&&musicOn){tone(1318,AC.currentTime,.09,'square',.05);tone(1760,AC.currentTime+.07,.1,'square',.05)}
    }
  }
  coins=coins.filter(q=>!q.got&&q.y<bTop+VW);
  vs=vs.filter(v=>v.y-v.len/2<bTop);
  scEl.textContent=Math.floor(t*10);
}
function rr(px,py,w,h,r,fill){
  x.fillStyle=fill;x.beginPath();
  if(x.roundRect)x.roundRect(px,py,w,h,r);else x.rect(px,py,w,h);
  x.fill();
}
function drawCar(v){
  const cx=lx(v.lane),w=VW*.82,L=v.len,top=v.y-L/2,l=cx-w/2;
  x.save();x.translate(cx,v.y);x.rotate(Math.PI);x.translate(-cx,-v.y);
  rr(l-5,top-6,w,L,w*.28,'rgba(0,0,0,.25)');
  x.fillStyle='#14161b';
  const wh=v.truck?[.04,.5,.7]:[.1,.64];
  for(const p of wh){const hh=L*(v.truck?.1:.2);x.fillRect(l-3,top+L*p,5,hh);x.fillRect(l+w-2,top+L*p,5,hh)}
  const grad=(a,b)=>{const g=x.createLinearGradient(l,0,l+w,0);g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,a);return g};
  if(v.truck){
    const cab=L*.3;
    rr(l,top,w,cab,w*.2,v.col);rr(l,top,w,cab,w*.2,grad('rgba(0,0,0,.3)','rgba(255,255,255,.22)'));
    rr(l+w*.1,top+cab*.14,w*.8,cab*.34,5,'#22344f');
    rr(l+w*.16,top+cab*.18,w*.25,cab*.12,3,'rgba(255,255,255,.35)');
    rr(l+1,top+cab+3,w-2,L-cab-3,5,'#eef1f6');rr(l+1,top+cab+3,w-2,L-cab-3,5,grad('rgba(0,0,0,.2)','rgba(255,255,255,.2)'));
    x.fillStyle='rgba(0,0,0,.1)';
    for(let y=top+cab+14;y<top+L-6;y+=14)x.fillRect(l+3,y,w-6,2);
    x.fillStyle=v.col;x.fillRect(l+1,top+cab+L*.28,w-2,L*.07);
  }else{
    rr(l,top,w,L,w*.3,v.col);rr(l,top,w,L,w*.3,grad('rgba(0,0,0,.32)','rgba(255,255,255,.25)'));
    rr(l+w*.12,top+L*.2,w*.76,L*.2,5,'#22344f');
    rr(l+w*.2,top+L*.23,w*.3,L*.07,3,'rgba(255,255,255,.4)');
    rr(l+w*.16,top+L*.43,w*.68,L*.26,6,'rgba(255,255,255,.2)');
    rr(l+w*.14,top+L*.72,w*.72,L*.13,4,'#22344f');
  }
  x.fillStyle='#fff6b0';x.fillRect(l+w*.08,top+1,w*.2,4);x.fillRect(l+w*.72,top+1,w*.2,4);
  x.fillStyle='#ff3b30';x.fillRect(l+w*.08,top+L-5,w*.2,4);x.fillRect(l+w*.72,top+L-5,w*.2,4);
  x.save();x.globalCompositeOperation='lighter';
  for(const px of[l+w*.18,l+w*.82]){
    const g=x.createRadialGradient(px,top,0,px,top,w*.6);
    g.addColorStop(0,'rgba(255,240,170,.35)');g.addColorStop(1,'rgba(255,240,170,0)');
    x.fillStyle=g;x.fillRect(px-w*.6,top-w*.6,w*1.2,w*1.2);
  }
  x.restore();
  x.restore();
}
function drawCoin(q,now){
  const cx=lx(q.lane),r=VW*.24,sx=Math.abs(Math.cos(now*5+q.ph))*.75+.25;
  x.save();x.translate(cx,q.y);x.scale(sx,1);
  x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.ellipse(2,r*.95,r,r*.35,0,0,7);x.fill();
  const g=x.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r);g.addColorStop(0,'#fff3a0');g.addColorStop(1,'#f2b705');
  x.fillStyle=g;x.strokeStyle='#b8860b';x.lineWidth=2;x.beginPath();x.arc(0,0,r,0,7);x.fill();x.stroke();
  x.strokeStyle='rgba(184,134,11,.7)';x.lineWidth=1.5;x.beginPath();x.arc(0,0,r*.55,0,7);x.stroke();
  x.restore();
}
function drawAnime(cx,fy,hs,now,mvx,expr,sk){
  sk=sk||SKINS[0];
  const lean=Math.max(-.3,Math.min(.3,mvx*.004)),breath=Math.sin(now*2.2)*hs*.012,al=Math.abs(lean);
  const d=Math.tanh(-mvx*.03-.5),wv=Math.sin(now*5),hr=sk.hair,skin='#f6d3b3';
  x.save();x.translate(cx,fy);
  x.fillStyle='rgba(20,30,50,.3)';x.beginPath();x.ellipse(0,hs*.03,hs*.24,hs*.05,0,0,7);x.fill();
  x.rotate(lean);x.scale(1-al*.15,1);x.lineCap='round';x.lineJoin='round';
  const ny=-hs*.6+breath,hy=-hs*.8+breath;
  if(sk.acc==='scarf'){
    x.fillStyle=sk.acc2;x.beginPath();x.moveTo(-hs*.08,ny);x.quadraticCurveTo(d*hs*.3,ny-hs*.08+wv*hs*.04,d*hs*.62,ny+hs*.02+wv*hs*.05);x.lineTo(d*hs*.6,ny+hs*.1+wv*hs*.05);x.quadraticCurveTo(d*hs*.3,ny+hs*.1+Math.sin(now*5+1)*hs*.04,hs*.08,ny+hs*.05);x.closePath();x.fill();
  }
  if(sk.acc==='cape'){
    x.fillStyle=sk.acc2;x.beginPath();x.moveTo(-hs*.18,ny+hs*.03);x.lineTo(hs*.18,ny+hs*.03);
    x.lineTo(hs*.27+wv*hs*.02,-hs*.1);x.quadraticCurveTo(0,-hs*.04+wv*hs*.02,-hs*.27+wv*hs*.02,-hs*.1);x.closePath();x.fill();
  }
  if(sk.style==='long'){
    const hsw=Math.sin(now*2)*hs*.012;
    x.fillStyle=hr;x.beginPath();x.moveTo(-hs*.19,hy);x.quadraticCurveTo(-hs*.26,ny+hs*.12,-hs*.2+hsw,ny+hs*.3);x.lineTo(hs*.2+hsw,ny+hs*.3);x.quadraticCurveTo(hs*.26,ny+hs*.12,hs*.19,hy);x.closePath();x.fill();
  }
  if(sk.style==='twin'){
    for(const s of[-1,1]){
      const sy=Math.sin(now*2.5+s)*hs*.02;
      x.fillStyle=hr;x.beginPath();x.moveTo(s*hs*.15,hy+hs*.02);
      x.quadraticCurveTo(s*hs*.34+sy,hy+hs*.2,s*hs*.26+sy*1.6,ny+hs*.32);
      x.quadraticCurveTo(s*hs*.17,hy+hs*.2,s*hs*.12,hy+hs*.12);x.closePath();x.fill();
    }
  }
  x.strokeStyle=sk.pants;x.lineWidth=hs*.11;
  for(const s of[-1,1]){
    x.beginPath();x.moveTo(s*hs*.07,-hs*.3);x.lineTo(s*hs*.08,-hs*.04);x.stroke();
    x.fillStyle='#f7f7f7';x.beginPath();x.ellipse(s*hs*.085,-hs*.02,hs*.08,hs*.04,0,0,7);x.fill();
    x.fillStyle=sk.trim;x.fillRect(s*hs*.085-hs*.08,-hs*.012,hs*.16,hs*.012);
  }
  x.fillStyle=sk.jacket;x.beginPath();x.moveTo(-hs*.17,-hs*.3);x.lineTo(hs*.17,-hs*.3);x.lineTo(hs*.2,ny+hs*.03);x.quadraticCurveTo(0,ny-hs*.02,-hs*.2,ny+hs*.03);x.closePath();x.fill();
  x.fillStyle=sk.shirt;x.beginPath();x.moveTo(-hs*.05,ny+hs*.01);x.lineTo(hs*.05,ny+hs*.01);x.lineTo(0,-hs*.4);x.closePath();x.fill();
  x.fillStyle=sk.trim;x.fillRect(-hs*.17,-hs*.32,hs*.34,hs*.025);
  x.strokeStyle=sk.jacket;x.lineWidth=hs*.085;
  const sw=Math.sin(now*2.2)*hs*.012,out=al*hs*.35;
  for(const s of[-1,1]){
    const hx=s*(hs*.23+out),hy2=-hs*.34+sw*s;
    x.beginPath();x.moveTo(s*hs*.19,ny+hs*.06);x.lineTo(hx,hy2);x.stroke();
    x.fillStyle=skin;x.beginPath();x.arc(hx,hy2+hs*.02,hs*.04,0,7);x.fill();
  }
  if(sk.acc==='scarf'){x.fillStyle=sk.accc;x.beginPath();x.ellipse(0,ny+hs*.02,hs*.14,hs*.055,0,0,7);x.fill()}
  else if(sk.acc==='hood'){
    x.fillStyle=sk.accc;x.beginPath();x.ellipse(0,ny+hs*.03,hs*.17,hs*.07,0,0,7);x.fill();
    x.strokeStyle='#f4f4f8';x.lineWidth=hs*.012;x.beginPath();x.moveTo(-hs*.05,ny+hs*.06);x.lineTo(-hs*.06,ny+hs*.16);x.moveTo(hs*.05,ny+hs*.06);x.lineTo(hs*.06,ny+hs*.16);x.stroke();
  }else if(sk.acc==='ribbon'){
    x.fillStyle=sk.accc;x.beginPath();x.moveTo(0,ny+hs*.04);x.lineTo(-hs*.1,ny);x.lineTo(-hs*.1,ny+hs*.08);x.closePath();x.moveTo(0,ny+hs*.04);x.lineTo(hs*.1,ny);x.lineTo(hs*.1,ny+hs*.08);x.closePath();x.fill();
    x.beginPath();x.arc(0,ny+hs*.04,hs*.025,0,7);x.fill();
  }else{x.fillStyle=sk.trim;x.beginPath();x.ellipse(0,ny+hs*.025,hs*.13,hs*.045,0,0,7);x.fill()}
  x.fillStyle=hr;x.beginPath();x.arc(0,hy,hs*.19,0,7);x.fill();
  x.fillStyle=skin;x.beginPath();x.ellipse(0,hy+hs*.02,hs*.15,hs*.155,0,0,7);x.fill();
  const blink=((now%3.4)>3.27||expr==='cheer');
  for(const s of[-1,1]){
    const ex=s*hs*.065,ey=hy+hs*.02;
    if(blink){x.strokeStyle=hr;x.lineWidth=hs*.014;x.beginPath();if(expr==='cheer')x.arc(ex,ey+hs*.025,hs*.04,1.15*Math.PI,1.85*Math.PI);else x.arc(ex,ey,hs*.04,.15*Math.PI,.85*Math.PI);x.stroke()}
    else{
      x.fillStyle='#fff';x.beginPath();x.ellipse(ex,ey,hs*.045,hs*.058,0,0,7);x.fill();
      x.fillStyle=sk.eye;x.beginPath();x.ellipse(ex,ey+hs*.005,hs*.036,hs*.052,0,0,7);x.fill();
      const pr=(expr==='worry'||expr==='shock')?.6:1;x.fillStyle='#10213f';x.beginPath();x.ellipse(ex,ey+hs*.008,hs*.017*pr,hs*.032*pr,0,0,7);x.fill();
      x.fillStyle='#fff';x.beginPath();x.arc(ex-hs*.013,ey-hs*.02,hs*.013,0,7);x.arc(ex+hs*.012,ey+hs*.02,hs*.006,0,7);x.fill();
      x.strokeStyle=hr;x.lineWidth=hs*.012;x.beginPath();x.arc(ex,ey,hs*.047,1.15*Math.PI,1.85*Math.PI);x.stroke();
    }
    x.fillStyle='rgba(255,120,140,.35)';x.beginPath();x.ellipse(s*hs*.1,hy+hs*.07,hs*.03,hs*.016,0,0,7);x.fill();
  }
  x.strokeStyle='#8a4a3a';x.lineWidth=hs*.009;
  const my=hy+hs*.075;
  if(expr==='cheer'){x.fillStyle='#7a2230';x.beginPath();x.arc(0,hy+hs*.06,hs*.04,0,Math.PI);x.closePath();x.fill();x.fillStyle='#ff8fa0';x.beginPath();x.ellipse(0,hy+hs*.088,hs*.02,hs*.01,0,0,7);x.fill()}
  else if(expr==='shock'){x.fillStyle='#7a2230';x.beginPath();x.ellipse(0,my+hs*.01,hs*.025,hs*.035,0,0,7);x.fill()}
  else if(expr==='worry'){x.beginPath();x.moveTo(-hs*.03,my+hs*.01);x.quadraticCurveTo(-hs*.015,my-hs*.01,0,my+hs*.01);x.quadraticCurveTo(hs*.015,my+hs*.03,hs*.03,my+hs*.01);x.stroke()}
  else if(expr==='focus'){x.beginPath();x.moveTo(-hs*.025,my);x.lineTo(hs*.015,my);x.lineTo(hs*.03,my-hs*.01);x.stroke()}
  else{x.beginPath();x.arc(0,my,hs*.025,.15*Math.PI,.85*Math.PI);x.stroke()}
  if(expr==='worry'||expr==='shock'){x.fillStyle='#8fd3ff';x.beginPath();x.moveTo(hs*.225,hy-hs*.06);x.quadraticCurveTo(hs*.26,hy+hs*.02,hs*.225,hy+hs*.04);x.quadraticCurveTo(hs*.19,hy+hs*.02,hs*.225,hy-hs*.06);x.fill()}
  x.fillStyle=hr;x.beginPath();x.arc(0,hy,hs*.185,Math.PI,0);
  const P=[[.18,0],[.13,.07],[.09,0],[.04,.07],[-.01,0],[-.06,.07],[-.11,0],[-.15,.06],[-.18,0]];
  for(const p of P)x.lineTo(p[0]*hs,hy+p[1]*hs-hs*.1);
  x.closePath();x.fill();
  x.beginPath();x.moveTo(-hs*.18,hy-hs*.02);x.lineTo(-hs*.2,hy+hs*.13);x.lineTo(-hs*.14,hy+hs*.02);x.closePath();
  x.moveTo(hs*.18,hy-hs*.02);x.lineTo(hs*.2,hy+hs*.13);x.lineTo(hs*.14,hy+hs*.02);x.closePath();x.fill();
  x.fillStyle=sk.hl;x.beginPath();x.ellipse(-hs*.07,hy-hs*.12,hs*.05,hs*.018,-.4,0,7);x.fill();
  if(sk.style==='spiky'){x.strokeStyle=hr;x.lineWidth=hs*.03;x.beginPath();x.moveTo(0,hy-hs*.17);x.quadraticCurveTo(hs*.03,hy-hs*.24,Math.sin(now*3)*hs*.05+hs*.03,hy-hs*.29);x.stroke()}
  if(sk.acc==='phones'){
    x.strokeStyle=sk.accc;x.lineWidth=hs*.03;x.beginPath();x.arc(0,hy,hs*.2,Math.PI*1.04,Math.PI*1.96);x.stroke();
    for(const s of[-1,1]){x.fillStyle=sk.accc;x.beginPath();x.ellipse(s*hs*.2,hy+hs*.03,hs*.045,hs*.065,0,0,7);x.fill();x.fillStyle=sk.trim;x.beginPath();x.ellipse(s*hs*.2,hy+hs*.03,hs*.022,hs*.035,0,0,7);x.fill()}
  }
  if(sk.acc==='band'){
    x.strokeStyle=sk.accc;x.lineWidth=hs*.04;x.beginPath();x.arc(0,hy,hs*.185,Math.PI*1.12,Math.PI*1.88);x.stroke();
    const w=Math.sin(now*6)*hs*.02;x.fillStyle=sk.accc;x.beginPath();x.moveTo(-hs*.17,hy-hs*.07);x.lineTo(-hs*.33,hy-hs*.1+w);x.lineTo(-hs*.3,hy-hs*.03+w);x.closePath();x.fill();
  }
  if(sk.acc==='ribbon'){
    for(const s of[-1,1]){
      const bx=s*hs*.16,by=hy-hs*.05;x.fillStyle=sk.accc;x.beginPath();
      x.moveTo(bx,by);x.lineTo(bx-hs*.07,by-hs*.05);x.lineTo(bx-hs*.07,by+hs*.05);x.closePath();
      x.moveTo(bx,by);x.lineTo(bx+hs*.07,by-hs*.05);x.lineTo(bx+hs*.07,by+hs*.05);x.closePath();x.fill();
      x.beginPath();x.arc(bx,by,hs*.02,0,7);x.fill();
    }
  }
  x.restore();
}
function draw(now){
  x.save();
  if(shake>0)x.translate((Math.random()-.5)*20*shake,(Math.random()-.5)*20*shake);
  const g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,'#5fb0f5');g.addColorStop(.7,'#bfe3fb');g.addColorStop(1,'#fff1d6');
  x.fillStyle=g;x.fillRect(-20,-20,W+40,hz+20);
  const sg=x.createRadialGradient(W*.82,H*.05,0,W*.82,H*.05,H*.12);sg.addColorStop(0,'rgba(255,244,200,.95)');sg.addColorStop(.25,'rgba(255,236,170,.5)');sg.addColorStop(1,'rgba(255,236,170,0)');
  x.fillStyle=sg;x.fillRect(W*.82-H*.12,0,H*.24,H*.2);
  x.fillStyle='rgba(255,255,255,.85)';
  for(const cl of clouds){x.beginPath();x.ellipse(cl[0],cl[1],cl[2],cl[2]*.28,0,0,7);x.ellipse(cl[0]-cl[2]*.5,cl[1]+3,cl[2]*.6,cl[2]*.22,0,0,7);x.ellipse(cl[0]+cl[2]*.5,cl[1]+4,cl[2]*.55,cl[2]*.2,0,0,7);x.fill()}
  x.fillStyle='#b4cfe3';x.beginPath();x.moveTo(0,hz);
  for(let i=0;i<=W;i+=20)x.lineTo(i,H*.07+Math.sin(i*.008+1)*H*.025);
  x.lineTo(W,hz);x.fill();
  x.fillStyle='#8fb79d';x.beginPath();x.moveTo(0,hz);
  for(let i=0;i<=W;i+=20)x.lineTo(i,H*.1+Math.sin(i*.013)*H*.02);
  x.lineTo(W,hz);x.fill();
  for(const tr of trees){
    x.fillStyle='#5b3f27';x.fillRect(tr[0]-1.5,tr[1],3,tr[2]*.8);
    x.fillStyle=tr[3]<.5?'#2f7d4a':'#3e9a5b';x.beginPath();x.arc(tr[0],tr[1],tr[2]*.55,0,7);x.fill();
    x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.arc(tr[0]-tr[2]*.15,tr[1]-tr[2]*.15,tr[2]*.25,0,7);x.fill();
  }
  /* road: far away at the top, the bridge is near the player at the bottom */
  x.fillStyle='#7fb283';x.fillRect(-20,hz,W+40,bTop-hz);
  const off=roll%128;
  x.save();x.translate(0,off);x.fillStyle=x.createPattern(asph,'repeat');x.fillRect(W*.04,hz-off,W*.92,bTop-hz+128);x.restore();
  x.fillStyle='#e9e9e9';x.fillRect(W*.05,hz,3,bTop-hz);x.fillRect(W*.95-3,hz,3,bTop-hz);
  x.fillStyle='rgba(255,255,255,.78)';
  for(let y=hz-64+(roll%64);y<bTop;y+=64){const y1=Math.max(y,hz),y2=Math.min(y+30,bTop);if(y2>y1){x.fillRect(W*.35-2,y1,4,y2-y1);x.fillRect(W*.65-2,y1,4,y2-y1)}}
  const danger=vs.some(v=>v.lane===lane&&v.y+v.len/2<shY&&v.y+v.len/2>shY-VW*2.5);
  x.save();x.beginPath();x.rect(0,hz,W,bTop-hz);x.clip();for(const v of vs)drawCar(v);for(const q of coins)drawCoin(q,now);x.restore();
  const bg=x.createLinearGradient(0,bTop,0,bTop-H*.1);bg.addColorStop(0,'rgba(10,20,40,.55)');bg.addColorStop(1,'rgba(10,20,40,0)');
  x.fillStyle=bg;x.fillRect(0,bTop-H*.1,W,H*.1);
  /* shadow of the runner on the road */
  x.save();x.translate(pxs,shY);x.scale(1,.36);
  const rg=x.createRadialGradient(0,0,0,0,0,VW*.42);rg.addColorStop(0,'rgba(4,8,20,.9)');rg.addColorStop(.78,'rgba(4,8,20,.8)');rg.addColorStop(1,'rgba(4,8,20,0)');
  x.fillStyle=rg;x.beginPath();x.arc(0,0,VW*.42,0,7);x.fill();
  if(danger){x.strokeStyle='#ff3b30';x.lineWidth=3;x.beginPath();x.arc(0,0,VW*.4,0,7);x.stroke()}
  x.restore();
  /* bridge (near the player, at the bottom) */
  const bandH=H-bTop,rail=bTop+bandH*.03,dk=bTop+bandH*.22;
  for(const px of[W*.08,W*.92-14]){const q=x.createLinearGradient(px,0,px+14,0);q.addColorStop(0,'#8d98ab');q.addColorStop(.5,'#cfd6e2');q.addColorStop(1,'#7a859a');x.fillStyle=q;x.fillRect(px,bTop-H*.05,14,H*.05)}
  x.fillStyle='#7d889c';x.fillRect(0,bTop,W,bandH);
  const dg=x.createLinearGradient(0,dk,0,H);dg.addColorStop(0,'#eef1f7');dg.addColorStop(1,'#c3ccdb');
  x.fillStyle=dg;x.fillRect(0,dk,W,H-dk);
  x.fillStyle='rgba(0,0,0,.1)';
  for(let px=0;px<W;px+=90)x.fillRect(px,dk,2,H-dk);
  x.fillStyle='rgba(232,89,12,.55)';
  for(let px=10;px<W;px+=60)x.fillRect(px,deckY+hsDeck()*.08,28,3);
  x.fillStyle='#8793a8';
  for(let px=0;px<W;px+=30)x.fillRect(px,rail,3,dk-rail);
  x.fillStyle='#5d6a82';x.fillRect(0,rail-2,W,5);x.fillRect(0,rail+(dk-rail)*.5,W,2);
  x.fillStyle='#9aa5b8';x.fillRect(0,H-8,W,8);
  /* runner */
  const expr=state==='play'?((t<1.5||(t>15&&t<17)||(t>30&&t<33))?'cheer':(danger?'worry':'focus')):(state==='over'?'shock':'happy');
  drawAnime(pxs,deckY,Math.max(56,H*.115),now,mv,expr,skinOf(skinId));
  for(const fl of[[15,'FASTER!'],[30,'SUPER FAST!']]){if(state==='play'&&t>fl[0]&&t<fl[0]+2.5){x.save();x.globalAlpha=Math.min(1,fl[0]+2.5-t);x.font='bold 40px Impact,Arial Black,sans-serif';x.textAlign='center';x.fillStyle='#e8590c';x.strokeStyle='#fff';x.lineWidth=5;x.strokeText(fl[1],W/2,H*.4);x.fillText(fl[1],W/2,H*.4);x.restore()}}
  x.restore();
}
function hsDeck(){return Math.max(48,H*.1)}
function loop(n){
  const dt=Math.min((n-(last||n))/1000,.05);last=n;
  if(!paused){update(dt);pauseT=n/1000}
  draw(pauseT);
  if(paused){
    x.fillStyle='rgba(234,245,255,.6)';x.fillRect(0,0,W,H);
    x.textAlign='center';x.lineWidth=6;x.strokeStyle='#fff';x.fillStyle='#e8590c';x.font='bold 54px Impact,Arial Black,sans-serif';
    x.strokeText('PAUSED',W/2,H*.5);x.fillText('PAUSED',W/2,H*.5);
    x.font='bold 18px Trebuchet MS,Verdana,sans-serif';x.fillStyle='#1b2340';x.fillText('Tap the play button to continue',W/2,H*.5+36);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
