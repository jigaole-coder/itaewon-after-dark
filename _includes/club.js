const $=id=>document.getElementById(id);
const club=$('club'), canvas=$('fx'), ctx=canvas.getContext('2d'); let floor=$('room-0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const palettes={acid:['#9fff4d','#23fca5','#caff39'],ultra:['#f080ff','#5f6bff','#ffd1fb'],heat:['#ff584d','#ffb857','#ff507f']};
const modes=Object.keys(palettes);
let mode='acid', live=false, sound=false, audio=null, nextBeat=0, peaks=[], pos=[.65,.48], w,h,d;
let note=0;
function resize(){const r=club.getBoundingClientRect(); d=Math.min(devicePixelRatio,1.5); w=Math.max(1,r.width);h=Math.max(1,r.height);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);}
new ResizeObserver(resize).observe(club);resize();
function say(text){$('status').textContent=text;}
function startVideo(){if(!reduced.matches)floor.play().catch(()=>{});}
function hitAudio(hard){
  if(!sound||!audio||audio.state!=='running')return;
  const t=audio.currentTime, osc=audio.createOscillator(), amp=audio.createGain();
  osc.frequency.setValueAtTime(hard?132:102,t);osc.frequency.exponentialRampToValueAtTime(42,t+.15);
  amp.gain.setValueAtTime(hard?.28:.16,t);amp.gain.exponentialRampToValueAtTime(.001,t+.21);
  osc.connect(amp).connect(audio.destination);osc.start(t);osc.stop(t+.23);
  if(hard||note%2===0){
    const bass=audio.createOscillator(), g=audio.createGain();
    bass.type='triangle';bass.frequency.value=[49,49,55,44][Math.floor(note/4)%4];
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.065,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.25);
    bass.connect(g).connect(audio.destination);bass.start(t);bass.stop(t+.26);
  }
}
async function toggleSound(force){
  const on=force??!sound;
  if(on){try{audio??=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();}catch{say('Sound is unavailable in this browser.');return;}}
  sound=on; soundtrack.muted=!on; if(on)startTransport(); $('sound').textContent=on?'Sound On':'Enable Sound';$('sound').setAttribute('aria-pressed',String(on));
}
function choose(m){mode=m;document.body.dataset.mode=m;document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));say('Lighting mode changed.');}
function pulse(hard=false,now=performance.now()){note++;peaks.push({t:now,x:pos[0],y:pos[1],hard});if(hard)hitAudio(true);}
function enter(){if(live)return;live=true;startTransport();club.classList.add('live');$('enter').disabled=true;startVideo();toggleSound(true).then(()=>pulse(true));$('hit').focus({preventScroll:true});}
function trigger(){startVideo();pulse(true);nextBeat=performance.now()+535;}
$('enter').onclick=enter;$('sound').onclick=()=>toggleSound();$('hit').onclick=trigger;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await club.requestFullscreen();}catch{say('Fullscreen is unavailable in this browser.');}};
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>choose(b.dataset.mode));
club.addEventListener('pointermove',e=>{const r=club.getBoundingClientRect();pos=[(e.clientX-r.left)/w,(e.clientY-r.top)/h];});
club.addEventListener('click',e=>{if(dragged){dragged=false;return;}if(!e.target.closest('button'))trigger();});
document.addEventListener('keydown',e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();trigger();}else if(/^[123]$/.test(e.key)){choose(modes[Number(e.key)-1]);}});
reduced.addEventListener('change',()=>{if(reduced.matches)floor.pause();else startVideo();});
function bloom(x,y,r,color,alpha){ctx.globalAlpha=alpha;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
const spotAim={x:.62,y:.56,following:0,active:false,last:0};
const fixturePositions=[.43,.63,.83];
club.addEventListener('pointerenter',e=>{spotAim.active=e.pointerType!=='touch';});
club.addEventListener('pointermove',()=>{spotAim.active=true;});
for(const event of ['pointerleave','pointercancel']){
  club.addEventListener(event,()=>{spotAim.active=false;});
}
club.addEventListener('pointerup',e=>{if(e.pointerType==='touch')spotAim.active=false;});
function drawSpotlights(t,colors){
  const elapsed=spotAim.last?Math.min(80,t-spotAim.last):16;
  spotAim.last=t;
  const followEase=1-Math.exp(-elapsed/160);
  const aimEase=1-Math.exp(-elapsed/78);
  spotAim.following+=(Number(spotAim.active)-spotAim.following)*followEase;
  spotAim.x+=(Math.max(.035,Math.min(.965,pos[0]))-spotAim.x)*aimEase;
  spotAim.y+=(Math.max(.18,Math.min(.96,pos[1]))-spotAim.y)*aimEase;
  const follow=spotAim.following;
  const hit=peaks.length?peaks[peaks.length-1]:null;
  const throb=hit?Math.exp(-Math.max(0,t-hit.t)/140)*(hit.drop?.38:.14):0;
  const lampY=h*.075;
  fixturePositions.forEach((position,i)=>{
    const lampX=w*position;
    const phase=t/1900+i*1.08;
    const autoX=position+Math.sin(phase)*.21;
    const autoY=.72+.14*Math.cos(phase);
    const targetX=w*(autoX*(1-follow)+(spotAim.x+(i-1)*.024)*follow);
    const targetY=h*(autoY*(1-follow)+spotAim.y*follow);
    const vx=targetX-lampX,vy=targetY-lampY;
    const len=Math.hypot(vx,vy);
    const nx=-vy/len,ny=vx/len;
    const fan=Math.max(13,Math.min(80,len*(.098-.038*follow)));
    const color=colors[i];
    const gradient=ctx.createLinearGradient(lampX,lampY,targetX,targetY);
    gradient.addColorStop(0,color+'bb');
    gradient.addColorStop(.24,color+'66');
    gradient.addColorStop(.77,color+'30');
    gradient.addColorStop(1,color+'08');
    ctx.globalAlpha=(live?.69:.56)+throb;
    ctx.fillStyle=gradient;
    ctx.beginPath();
    ctx.moveTo(lampX-nx*3,lampY-ny*3);
    ctx.lineTo(lampX+nx*3,lampY+ny*3);
    ctx.lineTo(targetX+nx*fan,targetY+ny*fan);
    ctx.lineTo(targetX-nx*fan,targetY-ny*fan);
    ctx.closePath();ctx.fill();
    bloom(lampX,lampY,19,color,.51+throb);
    ctx.fillStyle=color;ctx.globalAlpha=.89;
    ctx.beginPath();ctx.ellipse(lampX,lampY,5,3.6,0,0,Math.PI*2);ctx.fill();
    if(follow>.06)bloom(targetX,targetY,fan*1.7,color,follow*(.095+throb*.25));
  });
}
function paint(t){
  requestAnimationFrame(paint);
  updateAddedEffects(t);
  updateTransport(t);
  ctx.clearRect(0,0,w,h);
  if(reduced.matches){peaks=[];return;}
  const c=palettes[mode];
  const y=h*(.39+.13*Math.sin(t/1720)), x=w*(.68+.19*Math.sin(t/2490));
  bloom(x,y,h*.36,c[1],.12);
  bloom(pos[0]*w,pos[1]*h,h*.25,c[0],live?.25:.13);
  ctx.save();ctx.globalCompositeOperation='lighter';
  drawSpotlights(t,c);
  peaks=peaks.filter(p=>t-p.t<640);
  drawAddedEffects(t,c);
  for(const p of peaks){
    const a=(t-p.t)/640, radius=Math.min(w,h)*(.045+a*(p.drop?.53:.27));
    const cx=p.x*w,cy=p.y*h;
    bloom(cx,cy,radius,c[0],(1-a)**2*(p.hard?.48:.13));
    if(!p.hard)continue;
    ctx.globalAlpha=(1-a)*.78;ctx.strokeStyle=c[1];ctx.lineWidth=p.drop?3:1.2;ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();if(p.drop){ctx.beginPath();ctx.arc(cx,cy,radius*.68,0,Math.PI*2);ctx.stroke();}
    for(let i=0;i<18;i++){
      const phi=i*2.399, r=radius*(.55+(i%6)*.17), sx=cx+Math.sin(phi)*r,sy=cy+Math.cos(phi)*r;
      ctx.fillStyle=c[i%3];ctx.fillRect(sx,sy,3.4*(1-a)+1,3.4*(1-a)+1);
    }
  }
  ctx.restore();
}

const effects=new Set();
const laserPath=[];
const mirror=$('reflection');
const beatButton=$('drop');
let charge=null, dragging=false, dragged=false, dropUntil=0;
let lastTrace=0;
function setEffect(name,enabled){
  const button=$(name);
  if(enabled)effects.add(name);else effects.delete(name);
  button.setAttribute('aria-pressed',String(enabled));
  club.classList.toggle('fx-'+name,enabled);
  if(name==='mirror'){
    if(enabled){const activeSrc=floor.currentSrc||floor.querySelector('source').src;if(mirror.src!==activeSrc)mirror.src=activeSrc;mirror.currentTime=floor.currentTime; if(!reduced.matches)mirror.play().catch(()=>{});}
    else mirror.pause();
  }
  say(button.textContent.trim()+(enabled?' on':' off'));
}
for(const name of ['laser','mirror'])$(name).onclick=()=>setEffect(name,!effects.has(name));
function beginCharge(){
  if(charge!==null)return;
  charge=performance.now();
  club.classList.add('charging');
  beatButton.setAttribute('aria-pressed','true');
  say('Charging bass drop.');
}
function releaseCharge(){
  if(charge===null)return;
  const now=performance.now();
  const strength=Math.max(.38,Math.min(1,(now-charge)/1100));
  charge=null;
  club.classList.remove('charging');
  beatButton.setAttribute('aria-pressed','false');
  club.style.setProperty('--charge','0');
  dropUntil=now+500+strength*650;
  club.classList.add('drop-live');
  if(!reduced.matches)floor.playbackRate=1+strength*.25;
  startVideo();
  pulse(true,now);
  peaks[peaks.length-1].drop=strength;
  nextBeat=now+535;
  say('Bass drop triggered.');
}
beatButton.addEventListener('pointerdown',e=>{if(e.button!==0)return;beatButton.setPointerCapture(e.pointerId);beginCharge();});
beatButton.addEventListener('pointerup',releaseCharge);
beatButton.addEventListener('pointercancel',releaseCharge);
beatButton.addEventListener('click',e=>{if(e.detail===0&&charge===null){beginCharge();releaseCharge();}});
beatButton.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat){e.preventDefault();beginCharge();}});
beatButton.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();releaseCharge();}});
club.addEventListener('pointerdown',e=>{
  if(!effects.has('laser')||e.target.closest('button')||e.button!==0)return;
  dragging=true;dragged=false;
  if(laserPath.length)laserPath.push(null);
  const r=club.getBoundingClientRect();
  laserPath.push({x:(e.clientX-r.left)/w,y:(e.clientY-r.top)/h,t:performance.now()});
  club.setPointerCapture(e.pointerId);
});
club.addEventListener('pointermove',()=>{
  const now=performance.now();
  if(!dragging||!effects.has('laser')||now-lastTrace<13)return;
  dragged=true;lastTrace=now;
  laserPath.push({x:pos[0],y:pos[1],t:now});
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])club.addEventListener(type,()=>{dragging=false;});
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='KeyL')setEffect('laser',!effects.has('laser'));
  if(e.code==='KeyM')setEffect('mirror',!effects.has('mirror'));
  if(e.code==='KeyD')beginCharge();
});
document.addEventListener('keyup',e=>{if(e.code==='KeyD')releaseCharge();});
window.addEventListener('blur',()=>{dragging=false;releaseCharge();});
reduced.addEventListener('change',()=>{if(reduced.matches)mirror.pause();else if(effects.has('mirror'))mirror.play().catch(()=>{});});
function drawAddedEffects(t,c){
  if(!effects.has('laser'))return;
  while(laserPath.length&&(!laserPath[0]||t-laserPath[0].t>1150))laserPath.shift();
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=1;i<laserPath.length;i++){
    const a=laserPath[i-1],b=laserPath[i];
    if(!a||!b)continue;
    const alpha=Math.max(0,1-(t-b.t)/1150);
    ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);
    ctx.strokeStyle=c[1];ctx.globalAlpha=alpha*.34;ctx.lineWidth=13;ctx.stroke();
    ctx.strokeStyle=c[0];ctx.globalAlpha=alpha*.83;ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='#fff';ctx.globalAlpha=alpha*.71;ctx.lineWidth=1;ctx.stroke();
  }
}
function updateAddedEffects(t){
  if(charge!==null)club.style.setProperty('--charge',String(Math.min(1,(t-charge)/1100)));
  if(dropUntil&&t>=dropUntil){dropUntil=0;floor.playbackRate=1;club.classList.remove('drop-live');}
  if(effects.has('mirror')&&!reduced.matches&&!floor.paused&&mirror.readyState>=2){
    mirror.playbackRate=floor.playbackRate;
    if(Math.abs(mirror.currentTime-floor.currentTime)>.24)mirror.currentTime=floor.currentTime;
  }
}

const beatLength=60/112;
const phraseBeats=16;
const roomLength=phraseBeats*beatLength;
const loopLength=roomLength*3;
const rooms=[{name:'Neon Entrance',video:'media/floor.mp4',poster:'{{ floor_poster }}'},{name:'Gold Dance Floor',video:'media/gold-room.mp4',poster:'{{ gold_room_poster }}'},{name:'UTOPIA Bar',video:'media/utopia.mp4',poster:'{{ utopia_poster }}'}];
const soundtrack=$('soundtrack');
const decks=rooms.map((_,i)=>$('room-'+i));
let room=0, follow=true, origin=0, lastMusicBeat=-1, soundtrackReady=false;
function transportTime(){
  if(soundtrackReady&&!soundtrack.paused&&soundtrack.readyState>=2)return soundtrack.currentTime%loopLength;
  return ((performance.now()-origin)/1000%loopLength+loopLength)%loopLength;
}
function startTransport(){
  if(origin)return;
  origin=performance.now();
  soundtrack.muted=!sound;
  soundtrack.play().then(()=>{soundtrackReady=true;lastMusicBeat=-1;}).catch(()=>{say('Music could not play. Scenes will still switch to the beat.');});
}
function changeRoom(index,offset=0){
  if(index===room)return;
  floor.classList.remove('room-active');
  floor.pause();
  room=index;
  floor=decks[index];
  floor.currentTime=offset;
  floor.classList.add('room-active');
  floor.playbackRate=1;
  club.style.setProperty('--room-poster','url("'+rooms[index].poster+'")');
  if(effects.has('mirror')){
    mirror.src=floor.currentSrc||floor.querySelector('source').src;
    mirror.currentTime=offset;
    if(!reduced.matches)mirror.play().catch(()=>{});
  }
  document.querySelectorAll('[data-room]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.room)===index)));
  $('room-name').textContent=rooms[index].name;
  say('Switched to '+rooms[index].name);
  startVideo();
}
function selectRoom(index){
  startTransport();
  const t=index*roomLength+.02;
  origin=performance.now()-t*1000;
  if(soundtrack.readyState>=1)soundtrack.currentTime=t;
  else soundtrack.addEventListener('loadedmetadata',()=>{soundtrack.currentTime=t;},{once:true});
  lastMusicBeat=-1;
  changeRoom(index);
}
function updateTransport(t){
  if(!origin){if(t>=nextBeat){pulse(false,t);nextBeat=t+535;}return;}
  const time=transportTime();
  const b=Math.min(47,Math.floor(time/beatLength));
  if(b===lastMusicBeat)return;
  lastMusicBeat=b;
  if(follow){const i=Math.floor(b/phraseBeats);changeRoom(i,time-i*roomLength);}
  pulse(false,t);
  const p=peaks[peaks.length-1];
  if(p&&origin&&b%phraseBeats===0){p.hard=true;p.drop=.42;}
  $('room-beat').textContent=Array.from({length:4},(_,i)=>i===b%4?'◆':'·').join(' ');
}
document.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>selectRoom(Number(b.dataset.room)));
$('room-auto').onclick=()=>{follow=!follow;$('room-auto').setAttribute('aria-pressed',String(follow));$('room-auto').textContent=follow?'Auto Scene On':'Auto Scene Off';if(follow){lastMusicBeat=-1;updateTransport(performance.now());}};

setEffect('mirror',true);
startVideo();requestAnimationFrame(paint);

const ticketMenu = $('ticket-menu');
const ticketMinus = $('ticket-minus');
const ticketPlus = $('ticket-plus');
const ticketOrder = $('ticket-order');
const ticketStatus = $('ticket-status');
const ticketPrice = 15000;
const ticketLimit = 99;
const won = new Intl.NumberFormat('en-KR', { style: 'currency', currency: 'KRW', currencyDisplay: 'narrowSymbol' });
let ticketQuantity = 0;

function updateTicketQuantity(quantity) {
  ticketQuantity = Math.max(0, Math.min(ticketLimit, quantity));
  $('ticket-count').textContent = ticketQuantity;
  $('ticket-total').textContent = won.format(ticketPrice * ticketQuantity);
  ticketMinus.disabled = ticketQuantity === 0;
  ticketPlus.disabled = ticketQuantity === ticketLimit;
  ticketOrder.disabled = ticketQuantity === 0;
}

$('ticket-price').textContent = won.format(ticketPrice);
$('ticket-open').onclick = () => ticketMenu.showModal();
$('ticket-close').onclick = () => ticketMenu.close();
ticketMenu.addEventListener('keydown', event => event.stopPropagation());
ticketMenu.addEventListener('pointerdown', event => event.stopPropagation());
ticketMenu.addEventListener('click', event => event.stopPropagation());
ticketMinus.onclick = () => {
  ticketStatus.textContent = '';
  updateTicketQuantity(ticketQuantity - 1);
};
ticketPlus.onclick = () => {
  ticketStatus.textContent = '';
  updateTicketQuantity(ticketQuantity + 1);
};
ticketOrder.onclick = () => {
  if (!ticketQuantity) return;
  const label = ticketQuantity === 1 ? 'ticket' : 'tickets';
  ticketStatus.textContent = 'Demo booking confirmed · ' + ticketQuantity + ' ' + label + ' · ' + $('ticket-total').textContent;
  updateTicketQuantity(0);
  $('ticket-close').focus();
};
updateTicketQuantity(0);
