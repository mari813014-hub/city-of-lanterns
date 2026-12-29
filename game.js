{
const $=i=>document.getElementById(i), cv=$('c'), g=cv.getContext('2d');
const H=270, GY=240, ARW=560; let W=480;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0], sgn=v=>v<0?-1:1;

/* ---------- картинки ---------- */
const img={}, names=['city1','city2','city3','city4','city5','boy','knight','rogue','warrior','moth','boss','props'];
const loads=names.map(n=>new Promise((ok,no)=>{const i=img[n]=new Image;i.onload=ok;i.onerror=no;i.src='img/'+n+'.png'}));
// ряды в листах героев: [ряд, кадров, кадров в секунду]
const HA={Idle:[0,10,9],Run:[1,10,15],Jump:[2,3,10],Mid:[3,2,10],Fall:[4,3,10],Hit1:[5,4,15],Hit2:[6,6,17],Low:[7,4,14],Crouch:[8,1,1],Creep:[9,8,11],Roll:[10,12,24],Hurt:[11,1,1],Die:[12,10,9]};
const BA={Idle:[0,8,8],Walk:[1,8,9],Swing:[2,8,11],Slam:[3,9,10],LanternFire:[4,8,9],Hurt:[5,3,8],Death:[6,11,7]};
const KIND={
  rogue:{hp:38,spd:62,want:125,near:70,reach:165,prep:.6,cw:128,ch:80,ax:58,ay:78,top:52,name:'Отступник'},
  warrior:{hp:72,spd:74,want:50,near:0,reach:62,prep:.5,cw:128,ch:96,ax:60,ay:91,top:54,name:'Проклятый воин'}};
const HERO={boy:{hp:100,spd:128,d1:10,d2:14},knight:{hp:135,spd:108,d1:13,d2:18}};
const ARENAS=[
  {x:420,title:'Чайная улица',waves:[['rogue','rogue'],['rogue','rogue','rogue']]},
  {x:1180,title:'Проклятые воины',waves:[['warrior','rogue'],['warrior','warrior'],['warrior','rogue','rogue']]},
  {x:1940,title:'Мотылёк бездны',waves:[['moth']]},
  {x:2700,title:'Страж храма',waves:[['boss']]}];
const END=ARENAS[3].x+ARW;
const PLATS=[{x:560,y:178},{x:1310,y:178},{x:1500,y:178},{x:2050,y:180},{x:2290,y:180}].map(p=>({...p,w:112}));
const CRATES=[330,354,1060,1084,1108,1800,1824,2570,2594,2618];

/* ---------- звук ---------- */
let ac,master,muted=false,mt0=0,step=0; try{muted=localStorage.getItem('lantern-mute')==='1'}catch{}
const audio=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A;master=ac.createGain();master.gain.value=muted?0:.5;master.connect(ac.destination);mt0=ac.currentTime+.1}ac.resume?.()};
const tone=(f,f2,d,type='square',v=.15,at=0)=>{if(!ac)return;const t=at||ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(master);o.start(t);o.stop(t+d)};
let nb;const noise=(d,f,v=.2,at=0)=>{if(!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=nb.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
  const t=at||ac.currentTime,s=ac.createBufferSource(),q=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nb;q.type='bandpass';q.frequency.value=f;q.Q.value=.8;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(a).connect(master);s.start(t,Math.random()*.5);s.stop(t+d)};
const S={slash:()=>noise(.13,2600,.22),hit:()=>{noise(.1,900,.4);tone(190,70,.12,'square',.12)},jump:()=>tone(260,520,.14,'square',.06),roll:()=>noise(.22,700,.14),hurt:()=>tone(300,90,.25,'sawtooth',.13),
  bell:()=>{for(const[k,v]of[[1,.22],[2.4,.1],[3.8,.05]])tone(110*k,108*k,1.3,'sine',v);noise(.3,160,.6)},fire:()=>noise(.7,420,.5),cast:()=>tone(700,220,.22,'triangle',.16),heal:()=>[523,659,784].forEach((f,i)=>tone(f,f,.16,'triangle',.14,ac&&ac.currentTime+i*.07)),wood:()=>noise(.12,420,.5),wave:()=>{tone(180,900,.3,'sawtooth',.09);noise(.3,1800,.2)},win:()=>[392,440,523,587,784].forEach((f,i)=>tone(f,f,.4,'triangle',.18,ac&&ac.currentTime+i*.14))};
const SC=[220,261.6,293.7,329.6,392,440,523.3,587.3,659.3], TUNE=[4,-1,5,3,-1,2,3,-1, 1,-1,2,4,-1,3,-1,-1, 5,-1,7,6,-1,5,4,-1, 3,-1,5,2,-1,1,-1,-1];
const music=()=>{if(!ac||muted)return;const hot=mode==='play'&&arena,sp=hot?.15:.21;if(mt0<ac.currentTime-.3)mt0=ac.currentTime;
  while(mt0<ac.currentTime+.15){const n=TUNE[step%32];if(mode!=='pause'){if(n>=0){tone(SC[n],SC[n],.5,'triangle',.07,mt0);tone(SC[n]*2,SC[n]*2,.16,'sine',.025,mt0)}
    if(step%8===0)tone(SC[[0,2,1,3][(step/8|0)%4]]/2,SC[[0,2,1,3][(step/8|0)%4]]/2,.8,'triangle',.08,mt0);
    if(hot){if(step%4===0)tone(120,42,.16,'sine',.26,mt0);if(step%8===4)noise(.09,1500,.1,mt0);if(step%2)noise(.03,6000,.04,mt0)}}step++;mt0+=sp}};

/* ---------- ввод ---------- */
const down={},press={};
const KEY={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyX:'hit',KeyJ:'hit',ShiftLeft:'roll',ShiftRight:'roll',KeyL:'roll',KeyC:'wave',KeyK:'wave'};
const on=k=>{if(!down[k])press[k]=.14;down[k]=true},off=k=>down[k]=false;
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)togglePause();return}if(e.code==='KeyM'&&!e.repeat){toggleMute();return}
  const k=KEY[e.code];if(k&&mode==='play'){e.preventDefault();if(!e.repeat)on(k)}});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)off(k)});
addEventListener('blur',()=>{for(const k in down)down[k]=false;if(mode==='play')togglePause()});
for(const b of document.querySelectorAll('#pad button')){const k=b.dataset.k,u=()=>{off(k);b.classList.remove('on')};
  b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}on(k);b.classList.add('on')});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,u)}
addEventListener('contextmenu',e=>e.preventDefault());
const touch=()=>{document.body.classList.add('touch');fit()};
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');addEventListener('touchstart',touch,{once:true,passive:true});
const took=k=>{if(press[k]>0){press[k]=0;return true}return false};

/* ---------- состояние ---------- */
let mode='menu',who='boy',h,foes=[],shots=[],parts=[],nums=[],items=[],crates=[],arena=null,ai=0,wave=0,cam=0,shake=0,stop=0,T=0,run,deaths,banT=0,winT=0,warn=[];
const petals=Array.from({length:26},()=>({x:Math.random()*640,y:Math.random()*230,s:rnd(8,20),p:Math.random()*6}));
const box=(x,y,w,hh)=>({x,y,w,h:hh}),hitBox=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const fw=(e,a,b,top,bot)=>e.face>0?box(e.x+a,GY-top+(e.y-GY),b-a,top-bot):box(e.x-b,GY-top+(e.y-GY),b-a,top-bot);
const say=(t,s=2)=>{$('banner').textContent=t;$('banner').style.opacity=1;banT=s};
const HINT=['Беги вправо. Стрелки или A и D','Удар — X или J. Ящики можно разбить, внутри бывают баоцзы','Кувырок (Shift) проходит сквозь удары'], HT=['Беги вправо','Кнопка «Удар». В ящиках бывают баоцзы','Кувырок проходит сквозь удары'];
const newHero=x=>{const c=HERO[who];return{x,y:GY,vx:0,vy:0,face:1,st:'Idle',t:0,hp:c.hp,max:c.hp,en:0,inv:0,air:0,ground:true,hit:new Set,next:false,combo:0,c}};
const begin=()=>{ai=0;run=0;deaths=0;h=newHero(60);reset();mode='play';show(null);say('Чайная улица')};
const reset=()=>{foes=[];shots=[];parts=[];nums=[];items=[];warn=[];arena=null;wave=0;cam=clamp(h.x-W/2,0,END-W);crates=CRATES.filter(x=>x>h.x+20||ai===0).map(x=>({x,hp:1}));for(const k in press)press[k]=0};
const retry=()=>{const x=ai?ARENAS[ai].x-150:60;h=newHero(x);reset();mode='play';show(null)};
const burst=(x,y,n,cols,v=110)=>{for(let i=0;i<n;i++){const a=Math.random()*6.28,s=rnd(.2,1)*v;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,l:rnd(.2,.55),c:pick(cols),s:pick([1,1,2])})}};
const RED=['#d23a34','#ff7d45','#ffd07a'],GOLD=['#fff6d2','#ffd07a','#6fe0c8'],WHITE=['#fff','#c4d4e4','#7c8caa'];

/* ---------- герой ---------- */
const set=(e,s)=>{e.st=s;e.t=0};
const fr=e=>Math.min(HA[e.st][1]-1,e.t*HA[e.st][2]|0), len=s=>HA[s][1]/HA[s][2];
const heroBox=()=>{const t=h.st==='Roll'?18:['Crouch','Creep','Low'].includes(h.st)?26:36;return box(h.x-7,h.y-t,14,t)};
const hurtHero=(d,from)=>{if(h.inv>0||h.st==='Die'||h.st==='Roll'&&h.t>.02&&h.t<.44)return false;h.hp-=d;h.face=from<h.x?-1:1;h.vx=-h.face*120;h.vy=Math.min(h.vy,-90);h.ground=false;h.inv=1;shake=5;stop=.07;S.hurt();burst(h.x,h.y-22,8,RED);nums.push({x:h.x,y:h.y-44,v:d,l:.7,c:'#ff7d45'});
  if(h.hp<=0){h.hp=0;set(h,'Die')}else set(h,'Hurt');return true};
const strike=(f,d,x,y)=>{if(f.dead)return;hurtFoe(f,d);h.en=Math.min(100,h.en+(f.kind==='boss'?7:11));burst(x,y,9,WHITE,140);S.hit();stop=.045;nums.push({x:x+rnd(-6,6),y:y-10,v:d,l:.7,c:'#fdebc8'})};
const heroStep=dt=>{const c=h.c;h.t+=dt;h.inv-=dt;const mv=(down.right?1:0)-(down.left?1:0);
  const atk=['Hit1','Hit2','Low'].includes(h.st);
  if(h.st==='Die'){h.vx*=.9;if(h.t>1.7&&mode==='play'){deaths++;mode='dead';card('Ты пал в бою',ai?`Можно продолжить с места: «${ARENAS[ai].title}».`:'Попробуй ещё раз.','Ещё раз',retry)}}
  else if(h.st==='Hurt'){if(h.t>.28)set(h,'Idle')}
  else if(h.st==='Roll'){h.vx=h.face*205;if(h.t>=len('Roll')-.02)set(h,'Idle')}
  else if(atk){
    const f=fr(h),A=h.st==='Hit1'?[1,2]:h.st==='Hit2'?[2,3]:[1,2];if(h.ground)h.vx*=.8;
    if(f>=A[0]&&f<=A[1]){const b=h.st==='Hit1'?fw(h,-6,58,58,0):h.st==='Hit2'?fw(h,-32,62,46,0):fw(h,-34,48,30,0),d=(h.st==='Hit2'?c.d2:c.d1)+(Math.random()*3|0);
      for(const q of foes)if(!h.hit.has(q)&&!q.dead){const z=foeBox(q);if(hitBox(b,z)){h.hit.add(q);strike(q,d,clamp(h.x+h.face*34,z.x,z.x+z.w),clamp(h.y-26,z.y,z.y+z.h))}}
      for(const k of crates)if(hitBox(b,box(k.x,GY-24,24,24)))smash(k)
      for(const s of shots)if(s.foe&&s.kind!=='flame'&&s.kind!=='rock'&&hitBox(b,shotBox(s))){s.l=0;burst(s.x,s.y,8,GOLD);S.hit();h.en=Math.min(100,h.en+5)}}
    if(took('hit'))h.next=true;
    if(took('roll')&&h.ground){if(mv)h.face=mv;set(h,'Roll');S.roll()}
    else if(h.t>=len(h.st)){if(h.next){swing(h.st==='Hit1'?'Hit2':'Hit1');if(mv)h.face=mv}else set(h,'Idle')}
  }else{
    if(mv)h.face=mv;const duck=down.down&&h.ground;h.vx=mv*c.spd*(duck?.42:1);
    if(took('jump')){if(duck&&h.plat){h.drop=.2;h.ground=false}else if(h.ground||h.coy>0||h.air<1){if(!(h.ground||h.coy>0))h.air++;h.vy=h.air?-285:-330;h.ground=false;h.coy=0;S.jump();burst(h.x,h.y,5,['#7d668c','#a58f8c'],50)}}
    if(took('roll')&&h.ground){set(h,'Roll');S.roll()}
    else if(took('hit'))swing(duck?'Low':'Hit1');
    else if(took('wave')){if(h.en>=100){h.en=0;swing('Hit2');shots.push({kind:'wave',x:h.x+h.face*20,y:h.y-24,vx:h.face*330,vy:0,l:1.1,d:46,face:h.face,seen:new Set});S.wave();shake=3}else{say('Волна ещё не готова: бей врагов',1)}}
    else{const s=!h.ground?(h.vy<-70?'Jump':h.vy<70?'Mid':'Fall'):duck?(mv?'Creep':'Crouch'):mv?'Run':'Idle';if(h.st!==s)set(h,s)}
  }
  h.vy+=900*dt;h.drop=(h.drop||0)-dt;h.coy=h.ground?.09:(h.coy||0)-dt;const oy=h.y;h.y+=h.vy*dt;h.x+=h.vx*dt;h.ground=false;h.plat=false;
  if(h.y>=GY){h.y=GY;h.vy=0;h.ground=true;h.air=0}
  else if(h.vy>=0&&h.drop<=0){for(const p of PLATS)if(h.x>p.x-4&&h.x<p.x+p.w+4&&oy<=p.y+1&&h.y>=p.y){h.y=p.y;h.vy=0;h.ground=h.plat=true;h.air=0}
    for(const k of crates)if(h.x>k.x-3&&h.x<k.x+27&&oy<=GY-23&&h.y>=GY-24){h.y=GY-24;h.vy=0;h.ground=true;h.air=0}}
  const a=arena?arena.x+12:12,b=arena?arena.x+ARW-12:END-12;h.x=clamp(h.x,a,b)};
const swing=s=>{set(h,s);h.next=false;h.hit=new Set;S.slash();if(h.ground)h.vx=h.face*110};
const smash=k=>{if(k.hp<=0)return;k.hp=0;S.wood();burst(k.x+12,GY-12,14,['#a8604c','#d08a5c','#5a2a35']);if(Math.random()<.6||h.hp<h.max*.5)items.push({x:k.x+12,y:GY-16,vy:-150})};

/* ---------- враги ---------- */
const foeBox=f=>f.kind==='boss'?box(f.x-30,GY-106,60,106):f.kind==='moth'?box(f.x-22,f.y-32,44,66):box(f.x-13,GY-KIND[f.kind].top,26,KIND[f.kind].top);
const spawn=k=>{const L=arena.x,s=pick([-1,1]);if(k==='boss')foes.push({kind:k,x:L+ARW+70,y:GY,face:-1,st:'Walk',t:0,hp:820,max:820,cd:1,mark:3,in:true,last:'',rep:0});
  else if(k==='moth')foes.push({kind:k,x:L+ARW-60,y:-60,face:-1,st:'hover',t:0,hp:260,max:260,cd:2.2,sg:0,side:1,vx:0,vy:0});
  else foes.push({kind:k,x:s<0?L-40:L+ARW+40,y:GY,face:-s,st:'go',t:rnd(0,1),hp:KIND[k].hp,max:KIND[k].hp,cd:rnd(.5,1.6),vx:0})};
const hurtFoe=(f,d)=>{f.hp-=d;f.fl=.08;
  if(f.hp<=0){f.hp=0;f.dead=true;f.t=0;shake=4;if(f.kind==='boss'){set(f,'Death');S.bell();shots=[];warn=[];winT=4.2}else if(f.kind==='moth'){f.vy=-60;items.push({x:f.x,y:f.y,vy:-120});items.push({x:f.x+20,y:f.y,vy:-160});burst(f.x,f.y,40,GOLD,180)}else{burst(f.x,GY-28,14,['#8246b0','#d41f35','#552a80']);if(Math.random()<.22)items.push({x:f.x,y:GY-30,vy:-130})}return}
  if(f.kind==='boss'){if(f.hp<f.max*f.mark/4){f.mark--;set(f,'Hurt');f.cd=.8;if(f.mark<2)items.push({x:arena.x+rnd(80,ARW-80),y:40,vy:0});if(f.mark===1)say('Страж в ярости',1.6)}}
  else if(f.kind==='moth'){f.sg+=d;if(f.sg>=75){f.sg=0;f.st='stun';f.t=0;f.vy=0}}
  else if(!(f.kind==='warrior'&&f.st==='prep'&&f.t>.2)&&f.st!=='attack'){f.st='hurt';f.t=0;f.vx=sgn(f.x-h.x)*90}};
const shotBox=s=>s.kind==='flame'?box(s.x-7,GY-24,14,24):s.kind==='wave'?box(s.x-12,s.y-28,24,50):s.kind==='rock'?box(s.x-7,s.y-8,14,16):box(s.x-6,s.y-8,12,16);
const fighter=(f,dt)=>{const k=KIND[f.kind],dx=h.x-f.x,d=Math.abs(dx);f.cd-=dt;
  if(f.st==='go'){f.face=sgn(dx);let v=0;const busy=foes.filter(q=>q.st==='prep'||q.st==='attack').length,inA=f.x>arena.x+8&&f.x<arena.x+ARW-8;
    if(f.cd<=0&&d<k.reach&&busy<2&&inA&&h.st!=='Die'){f.st='prep';f.t=0;return}
    if(d>k.want||!inA)v=f.face*k.spd*(d>190?1.6:1);else if(d<k.near)v=-f.face*k.spd*.8;f.mv=v;f.run=d>190&&inA;f.x+=v*dt;
    for(const q of foes)if(q!==f&&!q.dead&&Math.abs(q.x-f.x)<26)f.x+=sgn(f.x-q.x||f.t-1)*30*dt;
    if(inA)f.x=clamp(f.x,arena.x+10,arena.x+ARW-10)}
  else if(f.st==='prep'){if(f.t<.3)f.face=sgn(dx);if(f.t>k.prep){f.st='attack';f.t=0;f.done=false;if(f.kind==='rogue'){shots.push({kind:'cres',foe:1,x:f.x+f.face*28,y:GY-30,vx:f.face*175,vy:0,l:2.2,d:10,face:f.face});S.cast()}else S.slash()}}
  else if(f.st==='attack'){if(f.kind==='warrior'){if(f.t<.14)f.x+=f.face*170*dt;if(!f.done&&f.t<.2&&hitBox(fw(f,0,62,66,0),heroBox()))f.done=hurtHero(15,f.x)}if(f.t>.42){f.st='go';f.cd=rnd(.9,1.9)}}
  else if(f.st==='hurt'){f.x+=f.vx*dt;f.vx*=.9;if(f.t>.3){f.st='go';f.cd=Math.max(f.cd,.35)}f.x=clamp(f.x,arena.x+10,arena.x+ARW-10)}};
const moth=(f,dt)=>{const mad=f.hp<f.max*.5;f.cd-=dt;
  if(f.st==='hover'){f.face=sgn(h.x-f.x);if(Math.random()<.004)f.side*=-1;const tx=clamp(h.x+f.side*105,arena.x+50,arena.x+ARW-50),ty=GY-88+Math.sin(f.t*2.2)*12;f.vx+=((tx-f.x)*1.6-f.vx)*3*dt;f.vy+=((ty-f.y)*2.4-f.vy)*4*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.cd<=0&&f.y>90){f.st=Math.random()<.5?'rise':'charge';f.t=0}}
  else if(f.st==='rise'){f.face=sgn(h.x-f.x);f.y-=34*dt;if(f.t>.6){f.st='dive';f.t=0;const a=Math.atan2(GY-26-f.y,h.x-f.x);f.vx=Math.cos(a)*(mad?400:340);f.vy=Math.sin(a)*(mad?400:340);f.done=false;S.wave()}}
  else if(f.st==='dive'){f.x=clamp(f.x+f.vx*dt,arena.x+20,arena.x+ARW-20);f.y=Math.min(GY-34,f.y+f.vy*dt);if(Math.random()<.5)parts.push({x:f.x,y:f.y,vx:0,vy:0,l:.4,c:pick(GOLD),s:2});if(!f.done&&hitBox(box(f.x-20,f.y-20,40,44),heroBox()))f.done=hurtHero(14,f.x);if(f.t>.85){f.st='hover';f.side=-f.side;f.cd=mad?1:1.7;f.t=0}}
  else if(f.st==='charge'){f.face=sgn(h.x-f.x);if(Math.random()<.6)parts.push({x:f.x+f.face*24+rnd(-14,14),y:f.y+rnd(-14,14),vx:0,vy:0,l:.3,c:pick(GOLD),s:1});if(f.t>.55){f.st='cast';f.t=0;const n=mad?2:1,a=Math.atan2(h.y-20-f.y,h.x-f.x);for(let i=-n;i<=n;i++)shots.push({kind:'gold',foe:1,x:f.x+f.face*28,y:f.y,vx:Math.cos(a+i*.24)*165,vy:Math.sin(a+i*.24)*165,l:3,d:10,face:f.face});S.cast()}}
  else if(f.st==='cast'){if(f.t>.45){f.st='hover';f.t=0;f.cd=mad?1.1:1.9}}
  else if(f.st==='stun'){f.vy+=420*dt;f.y=Math.min(GY-36,f.y+f.vy*dt);if(f.t>1.5){f.st='hover';f.t=0;f.cd=1;f.vx=f.vy=0}}};
const bossStep=(f,dt)=>{const mad=f.hp<=f.max/2,[,n,fps]=BA[f.st],sp=mad&&!['Idle','Walk','Hurt'].includes(f.st)?1.22:1;f.t+=dt*(sp-1);const i=f.t*fps|0,dx=h.x-f.x,d=Math.abs(dx);f.i=i;f.cd-=dt;
  if(f.in){f.x-=70*dt;if(f.x<arena.x+ARW-120){f.in=false;set(f,'Idle');f.cd=.6}return}
  if(f.st==='Idle'||f.st==='Walk'){if(d>12)f.face=sgn(dx);
    if(f.cd<=0&&h.st!=='Die'){let o=d<118?['Swing','Slam','Swing']:d<185?['Slam','LanternFire','Slam']:['LanternFire','Walk','Walk'];if(f.rep>1)o=o.filter(q=>q!==f.last);const a=o.length?pick(o):'Slam';if(a!=='Walk'){f.rep=a===f.last?f.rep+1:0;f.last=a;f.ev=0;set(f,a);return}f.cd=.5}
    const s=d>95?'Walk':'Idle';if(f.st!==s)set(f,s);if(s==='Walk')f.x=clamp(f.x+f.face*(mad?84:64)*dt,arena.x+40,arena.x+ARW-40);return}
  if(f.st==='Swing'){if(i>=3&&!(f.ev&1)){f.ev|=1;S.roll()}if((i===4||i===5)&&hitBox(fw(f,i===4?-40:20,116,i===4?90:130,0),heroBox()))hurtHero(18,f.x)}
  if(f.st==='Slam'){if(i>=4&&!(f.ev&1)){f.ev|=1;S.bell();shake=9;const x=f.x+f.face*106;burst(x,GY-4,26,[...RED,'#757693','#4d4a68'],190);shots.push({kind:'flame',foe:1,x,y:GY,vx:f.face*165,vy:0,l:1.9,d:12});if(mad){shots.push({kind:'flame',foe:1,x,y:GY,vx:-f.face*165,vy:0,l:2.2,d:12});for(let q=0;q<4;q++)warn.push({x:clamp(h.x+(q-1.5)*78+rnd(-14,14),arena.x+20,arena.x+ARW-20),t:.75+q*.16})}}
    if((i===4||i===5)&&hitBox(fw(f,58,134,46,0),heroBox()))hurtHero(20,f.x)}
  if(f.st==='LanternFire'){if(i>=3&&!(f.ev&1)){f.ev|=1;S.fire()}const L=[62,112,122,92][i-3];if(L&&hitBox(fw(f,10,L+14,80,32),heroBox()))hurtHero(16,f.x)}
  if(i>=n){set(f,'Idle');f.cd=mad?rnd(.35,.8):rnd(.8,1.5)}};

/* ---------- шаг игры ---------- */
const step1=dt=>{
  T+=dt;for(const k in press)press[k]-=dt;if(banT>0&&(banT-=dt)<=0)$('banner').style.opacity=0;shake=Math.max(0,shake-dt*22);
  if(mode!=='play'&&mode!=='dead'){cam+=dt*18;return}
  if(stop>0){stop-=dt;return}
  if(mode==='play'&&!(foes[0]?.kind==='boss'&&foes[0].dead))run+=dt;heroStep(dt);
  const A=ARENAS[ai];
  if(!arena&&A&&h.x>A.x+(ai===3?90:60)){arena=A;wave=0;say(A.title);A.waves[0].forEach(spawn)}
  for(const f of foes){f.t+=dt;f.fl=(f.fl||0)-dt;if(f.dead){if(f.kind==='moth'){f.vy+=300*dt;f.y=Math.min(GY-30,f.y+f.vy*dt)}continue}f.kind==='boss'?bossStep(f,dt):f.kind==='moth'?moth(f,dt):fighter(f,dt)}
  foes=foes.filter(f=>!f.dead||f.kind==='boss'||f.t<(f.kind==='moth'?2:1.3));
  if(arena&&foes.every(f=>f.dead)&&ai<3&&foes.length===0){if(++wave<arena.waves.length)arena.waves[wave].forEach(spawn);else{arena=null;ai++;shots=[];h.hp=Math.min(h.max,h.hp+20);say('Путь свободен');S.heal()}}
  if(winT>0&&(winT-=dt)<=0)win();
  for(const s of shots){s.l-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(s.kind==='rock'&&s.y>GY-6){s.l=0;burst(s.x,GY-4,12,RED);S.wood()}
    if(s.foe){if(s.l>0&&hitBox(shotBox(s),heroBox())&&hurtHero(s.d,s.x-s.vx)&&s.kind!=='flame')s.l=0}
    else for(const f of foes)if(!f.dead&&!s.seen.has(f)&&hitBox(shotBox(s),foeBox(f))){s.seen.add(f);hurtFoe(f,s.d);burst(s.x,s.y,14,GOLD,150);S.hit();nums.push({x:f.x,y:s.y-20,v:s.d,l:.8,c:'#ffd07a'})}
    if(!s.foe)for(const k of crates)if(hitBox(shotBox(s),box(k.x,GY-24,24,24)))smash(k);
    if(s.kind!=='flame'&&s.y>GY)s.l=0}
  shots=shots.filter(s=>s.l>0);crates=crates.filter(k=>k.hp>0);
  for(const w of warn){w.t-=dt;if(w.t<=0)shots.push({kind:'rock',foe:1,x:w.x,y:-10,vx:0,vy:330,l:2,d:12})}warn=warn.filter(w=>w.t>0);
  for(const i of items){i.vy+=500*dt;i.y=Math.min(GY-8,i.y+i.vy*dt);if(!i.got&&h.st!=='Die'&&hitBox(box(i.x-9,i.y-9,18,18),heroBox())){i.got=1;h.hp=Math.min(h.max,h.hp+30);S.heal();burst(i.x,i.y,10,['#9be8a0','#fdebc8']);nums.push({x:h.x,y:h.y-44,v:30,l:.8,c:'#9be8a0'})}}items=items.filter(i=>!i.got);
  for(const p of parts){p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt}parts=parts.filter(p=>p.l>0);for(const n of nums){n.l-=dt;n.y-=26*dt}nums=nums.filter(n=>n.l>0);
  let tx=h.x+h.face*26-W/2;if(arena)tx=clamp(tx,arena.x,arena.x+ARW-W);cam+=(clamp(tx,0,END-W)-cam)*Math.min(1,dt*5)};

/* ---------- рисование ---------- */
const mk=(w,hh,f)=>{const c=document.createElement('canvas');c.width=w;c.height=hh;f(c.getContext('2d'));return c};
const crescent=(R,cols)=>mk(R,R*2,q=>cols.forEach((c,i)=>{q.fillStyle=c;for(let y=-R;y<R;y++)for(let x=0;x<R;x++){const a=x*x+y*y<=(R-i*R*.09)**2,b=(x+R*.42)**2+y*y>=(R*(1.04+i*.035))**2;if(a&&b)q.fillRect(x,y+R,1,1)}}));
let art;const buildArt=()=>art={cres:crescent(16,['#6e0d24','#c81a32','#ff5b48']),gold:crescent(14,['#1c6e70','#f0b040','#fff6d2']),wave:crescent(34,['#1d6f7c','#6fe0c8','#f4fff6'])};
const DIG=['757','262','717','717','551','747','747','711','757','757'],D5={0:[7,5,5,5,7],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,1,1,1],8:[7,5,7,5,7],9:[7,5,7,1,7]};
const digits=(v,x,y,c)=>{const s=String(v);x=Math.round(x-s.length*2);y=Math.round(y);for(const[o,col]of[[1,'#120a18'],[0,c]]){g.fillStyle=col;[...s].forEach((ch,i)=>D5[ch].forEach((r,yy)=>{for(let b=0;b<3;b++)if(r&(4>>b))g.fillRect(x+i*4+b+o,y+yy+o,1,1)}))}};
const spr=(im,sx,sy,w,hh,x,y,ax,flip,fl,al=1)=>{x=Math.round(x);y=Math.round(y);g.save();g.globalAlpha=al;if(flip){g.translate(x+ax,y);g.scale(-1,1);x=0;y=0}g.drawImage(im,sx,sy,w,hh,flip?0:x-ax,y,w,hh);
  if(fl>0){const b=spr.b||(spr.b=mk(288,208,()=>{})),q=b.getContext('2d');q.globalCompositeOperation='source-over';q.clearRect(0,0,288,208);q.drawImage(im,sx,sy,w,hh,0,0,w,hh);q.globalCompositeOperation='source-in';q.fillStyle='#fff3dc';q.fillRect(0,0,288,208);g.globalAlpha=.65;g.drawImage(b,0,0,w,hh,flip?0:x-ax,y,w,hh)}g.restore()};
const layer=(im,k)=>{let o=-(((Math.round(cam*k))%640+640)%640);for(;o<W;o+=640)g.drawImage(im,o,0)};
const shadow=(x,w,a=.35)=>{g.fillStyle=`rgba(18,8,24,${a})`;x=Math.round(x-cam);g.fillRect(x-w,GY-1,w*2,3);g.fillRect(x-w+4,GY+2,w*2-8,1)};
const flame=(x,y,s,t)=>{for(const[i,c]of['#7e1a2c','#d23a34','#ff7d45','#ffd07a'].entries()){g.fillStyle=c;const L=(26-i*5)*s;for(let q=0;q<L;q++){const u=q/L,w=(6-i*1.4)*s*Math.pow(1-u,.7)*(.8+.3*Math.sin(u*5));if(w>.4)g.fillRect(Math.round(x-w+Math.sin(t*14-u*4)*3*u),Math.round(y-q),Math.max(1,Math.round(w*2)),1)}}};
const bar=(x,y,w,hh,v,a,b)=>{g.fillStyle='#120a18';g.fillRect(x-2,y-2,w+4,hh+4);g.fillStyle='#bd8842';g.fillRect(x-1,y-1,w+2,hh+2);g.fillStyle='#2a0e22';g.fillRect(x,y,w,hh);const n=Math.round(w*clamp(v,0,1));g.fillStyle=a;g.fillRect(x,y,n,hh);g.fillStyle=b;g.fillRect(x,y,n,Math.max(1,hh>>2))};
let lag=1;
const draw=()=>{
  const real=cam;const sh=shake>.5?Math.round(rnd(-shake,shake)*.5):0;cam=Math.round(cam);g.setTransform(1,0,0,1,0,sh);g.imageSmoothingEnabled=false;
  layer(img.city1,.04);layer(img.city2,.12);layer(img.city3,.35);layer(img.city4,1);layer(img.city5,1);
  if(mode!=='menu'){
    const boss=foes.find(f=>f.kind==='boss');if(ai===3&&arena){g.fillStyle='rgba(126,20,40,.17)';g.fillRect(0,0,W,H)}
    for(const p of PLATS)if(p.x>cam-120&&p.x<cam+W)g.drawImage(img.props,48,0,112,GY-p.y>59?59:GY-p.y,p.x-cam,p.y,112,GY-p.y>59?59:GY-p.y),GY-p.y>59&&[10,98].forEach(o=>g.drawImage(img.props,48+o,20,4,20,p.x-cam+o,p.y+58,4,GY-p.y-58));
    for(const k of crates){shadow(k.x+12,13);g.drawImage(img.props,0,0,24,24,k.x-cam,GY-24,24,24)}
    if(arena)for(const x of[arena.x,arena.x+ARW])for(let y=0;y<GY;y+=4){g.fillStyle=`rgba(255,${90+60*Math.sin(y*.1+T*5)|0},72,${.12+.4*(y/GY)*(.6+.4*Math.sin(y*.3-T*6))})`;g.fillRect(x-cam-2,y,4,3)}
    for(const w of warn){g.fillStyle=T*12%2<1?'#ff7d45':'#7e1a2c';g.fillRect(Math.round(w.x-cam-10),GY-1,20,2)}
    for(const f of foes){const X=f.x-cam,al=f.dead&&f.kind!=='boss'?clamp(f.kind==='moth'?2-f.t:(1.3-f.t)*2,0,1):1;
      if(f.kind==='boss'){const[r,n,fps]=BA[f.st],lp=f.st==='Idle'||f.st==='Walk',i=lp?(f.t*fps|0)%n:Math.min(n-1,f.t*fps|0);if(!f.dead)shadow(f.x,44);spr(img.boss,i*288,r*208,288,208,X,GY-196,f.face>0?130:158-1+1,f.face<0,f.fl)}
      else if(f.kind==='moth'){const i=f.dead||f.st==='stun'?7:f.st==='rise'?4:f.st==='dive'?5:f.st==='cast'?6:f.st==='charge'?1:Math.abs(f.vx)>95?3:[0,1,2,1][(f.t*7|0)%4];shadow(f.x,24,.22);spr(img.moth,i*140,0,140,120,X,f.y-62,70,f.face<0,f.fl,al)}
      else{const k=KIND[f.kind],b=(f.t*6|0)%2;let i=0,dy=0;if(f.dead)i=7;else if(f.st==='prep')i=4;else if(f.st==='attack')i=5;else if(f.st==='hurt')i=6;else if(f.run&&f.mv){i=3;dy=-b*2}else if(f.mv){i=b?2:0;dy=-b}else dy=(f.t*2|0)%2;
        shadow(f.x,16,.35*al);spr(img[f.kind],i*k.cw,0,k.cw,k.ch,X+(f.st==='prep'&&f.t>.25?rnd(-1,1):0),GY-k.ay+dy,f.face>0?k.ax:k.cw-k.ax,f.face<0,f.st==='prep'&&f.t>k.prep-.12?1:f.fl,al);
        if(!f.dead&&f.hp<f.max)bar(Math.round(X-14),GY-k.top-12,28,2,f.hp/f.max,'#d23a34','#ff7d45')}}
    if(h.y<GY+1)shadow(h.x,10,clamp(.4-(GY-h.y)/260,.1,.4));
    if(!(h.inv>0&&h.st!=='Die'&&h.st!=='Hurt'&&(T*18|0)%2)){const[r,n]=HA[h.st],lp=['Idle','Run','Mid','Fall','Creep'].includes(h.st),i=lp?(h.t*HA[h.st][2]|0)%n:fr(h);spr(img[who],i*120,r*80,120,80,h.x-cam,h.y-80,h.face>0?56:64,h.face<0,0)}
    for(const i of items)g.drawImage(img.props,26,0,16,16,Math.round(i.x-cam-8),Math.round(i.y-8),16,16);
    for(const s of shots){const X=Math.round(s.x-cam);if(s.kind==='flame')flame(X,GY,clamp(s.l*2,.3,1),T+s.x*.01);else if(s.kind==='rock')flame(X,s.y+8,.8,T),g.fillStyle='#ffd07a',g.fillRect(X-3,Math.round(s.y)+2,6,6);
      else{const a=art[s.kind];g.save();g.translate(X,Math.round(s.y));if(s.kind==='gold')g.rotate(Math.atan2(s.vy,s.vx));else if(s.vx<0)g.scale(-1,1);g.drawImage(a,-a.width/2|0,-a.height/2|0);g.restore()}}
    for(const p of parts){g.fillStyle=p.c;g.fillRect(Math.round(p.x-cam),Math.round(p.y),p.s,p.s)}
    for(const n of nums)digits(n.v,n.x-cam,n.y,n.c)}
  for(const p of petals){const x=((p.x-cam*.6-T*p.s)%640+640)%640,y=(p.y+T*p.s*.8)%236;g.fillStyle=p.s>14?'#ffc0b8':'#c4577a';if(x<W)g.fillRect(Math.round(x+Math.sin(T+p.p)*6),Math.round(y),p.s>14?2:1,1)}
  g.setTransform(1,0,0,1,0,0);
  if(mode!=='menu'){bar(12,12,110,7,h.hp/h.max,'#d23a34','#ff7d45');bar(12,25,74,3,h.en/100,h.en>=100&&T*6%2<1?'#f4fff6':'#34a08c','#9df0dc');
    const b=foes.find(f=>f.kind==='boss'||f.kind==='moth'),bw=Math.min(260,W-60);if(b){lag+=(b.hp/b.max-lag)*.08;bar(Math.round((W-bw)/2),H-14,bw,5,lag,b.kind==='boss'?'#d23a34':'#34a08c',b.kind==='boss'?'#ff7d45':'#9df0dc')}else lag=1;}
  cam=real};
let htxt='',btxt='';const hud=()=>{const bf=mode==='menu'?0:foes.find(f=>f.kind==='boss'||f.kind==='moth'),bn=bf?(bf.kind==='boss'?'Страж храма':'Мотылёк бездны'):'';if(bn!==btxt)$('boss').textContent=btxt=bn;const tch=document.body.classList.contains('touch'),L=tch?HT:HINT;let t='';if(mode==='play'&&ai===0&&!arena)t=h.x<190?L[0]:L[1];else if(mode==='play'&&arena&&ai===0&&wave===0)t=L[2];else if(mode==='play'&&!arena&&ai<4&&ai>0)t='Дальше — вправо';
  else if(mode==='play'&&arena&&ai<2&&h.en>=100)t=tch?'Волна готова':'Волна готова — C или K';if(t!==htxt)$('hint').textContent=htxt=t};

/* ---------- экраны ---------- */
const show=id=>{document.body.classList.toggle('play',id===null);for(const s of['menu','msg'])$(s).hidden=s!==id;$('pause').hidden=id==='menu';$('hud').hidden=id==='menu'};
let act=()=>{};const card=(t,p,b,f)=>{$('mt').textContent=t;$('mp').textContent=p;$('mgo').textContent=b;act=f;show('msg');$('mgo').focus()};
const togglePause=()=>{if(mode==='play'){mode='pause';card('Пауза','Город подождёт.','Продолжить',togglePause)}else if(mode==='pause'){mode='play';show(null)}};
const tm=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const win=()=>{mode='win';S.win();let best=run;try{const o=+localStorage.getItem('lantern-best');best=o?Math.min(o,run):run;localStorage.setItem('lantern-best',best)}catch{}card('Город свободен',`Время ${tm(run)}. Поражений: ${deaths}. Лучшее время ${tm(best)}.`,'Сыграть ещё',begin)};
const toggleMute=()=>{muted=!muted;try{localStorage.setItem('lantern-mute',muted?'1':'0')}catch{}audio();if(master)master.gain.value=muted?0:.5;$('waves').style.opacity=muted?0:1};
$('waves').style.opacity=muted?0:1;
$('mute').onclick=()=>{toggleMute();$('mute').blur()};$('pause').onclick=()=>{$('pause').blur();togglePause()};$('mgo').onclick=()=>{audio();act()};$('mmenu').onclick=()=>{mode='menu';foes=[];show('menu')};
$('start').onclick=()=>{audio();$('start').blur();begin()};
for(const b of document.querySelectorAll('#pick button'))b.onclick=()=>{who=b.dataset.h;for(const q of document.querySelectorAll('#pick button'))q.setAttribute('aria-pressed',q===b)};
const cards=()=>{for(const b of document.querySelectorAll('#pick button')){const q=b.firstElementChild.getContext('2d'),sel=b.dataset.h===who,[r,n,f]=sel?HA.Run:HA.Idle;q.clearRect(0,0,84,56);q.drawImage(img[b.dataset.h],((T*f*.8|0)%n)*120+16,r*80+26,84,54,0,1,84,54)}};
const fit=()=>{const w=innerWidth,hh=innerHeight,tall=w/hh<1;W=clamp(Math.round(H*w/hh),320,ARW)&~1;const s=Math.min(w/W,hh/H);cv.width=W;cv.height=H;cv.style.width=W*s+'px';cv.style.height=H*s+'px';$('stage').style.alignItems=tall&&document.body.classList.contains('touch')?'start':'';$('view').style.marginTop=tall&&document.body.classList.contains('touch')?'60px':0};
addEventListener('resize',fit);fit();show('menu');

let last=0,acc=0;const loop=t=>{const d=Math.min(.05,(t-last)/1000||0);last=t;if(mode!=='pause'){acc+=d;while(acc>=1/60){step1(1/60);acc-=1/60}}music();draw();hud();if(mode==='menu')cards();requestAnimationFrame(loop)};
Promise.all(loads).then(()=>{buildArt();h=newHero(60);requestAnimationFrame(loop)}).catch(()=>{$('start').textContent='Картинки не загрузились, обнови страницу'});
window.lanternTest={get s(){return{mode,h,foes,shots,arena,ai,wave,cam,W,run}},down,on,off,jump(i){ai=i;h=newHero(ARENAS[i].x-20);reset()},step:step1,draw};
}
