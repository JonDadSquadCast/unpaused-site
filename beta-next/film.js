/* One Board: the "What is Unpaused" film, silent timing cut. One continuous split-flap board;
   words come and go like a station board. Ace's existing hello clip plays in beat 4; the new
   lines show as captions until they are recorded. Ends by handing over to the claim screen. */
(()=>{
const ENV='3AGJKMNIIOOJC?EIKMKD=510000000332100441?IKQXXRTWUNIE<7CFIUWK:BFCHQTRLD:49=BA:>?<111;@DIJIGC?<>?<9:7310000000014JTUSNHDB>8:<FOLGUXPE=<9531000000000000000146@LQMC8=@AA<598100000000000000<FQPKTXXRPICEEQVTQLGGD=:65300000000';
const envAt=t=>{if(t<0)return 0;const i=t*30,a=i|0,k=i-a,v=c=>c<ENV.length?(ENV.charCodeAt(c)-48)/40:0;return v(a)*(1-k)+v(a+1)*k};
const PINK=[[42,4,24],[120,14,62],[255,46,136],[255,179,212],[255,240,246]];
const col=v=>{v=Math.max(0,Math.min(.999,v))*(PINK.length-1);const a=v|0,k=v-a,A=PINK[a],B=PINK[a+1];return `rgb(${A[0]+(B[0]-A[0])*k|0},${A[1]+(B[1]-A[1])*k|0},${A[2]+(B[2]-A[2])*k|0})`};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLAP=105,GLYPH='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
let C,R,NAR,cv,ctx,cells,cap,raf,t0,audioCtx,master,hello,done,onEnd,lastClack=0,beatI=-1,state={};

/* ---------- sound: synthesized in code, nothing licensed ---------- */
const A=()=>{if(!audioCtx){try{audioCtx=new(window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.gain.value=.55;master.connect(audioCtx.destination)}catch{return null}}return audioCtx};
const tone=(type,f,dur,peak,f2)=>{const a=A();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05)};
const emit=(n,x)=>{try{window.__snd&&window.__snd(n,x)}catch{}};
const clack=(v=1)=>{const n=performance.now();if(n-lastClack<22)return;lastClack=n;emit('clack',v);tone('square',1500+Math.random()*600,.028,.028*v)};
const thump=()=>{emit('thump');tone('sine',110,.45,.5,42)};
const chime=()=>{emit('chime');tone('sine',1318,.9,.07);tone('sine',1975,.7,.035)};

/* ---------- grid ---------- */
const blank=()=>Array.from({length:R},()=>Array.from({length:C},()=>null));
const wrap=(s,w)=>{const out=[];let line='';for(const word of s.split(' ')){if((line+' '+word).trim().length>w&&line){out.push(line);line=word}else line=(line+' '+word).trim()}if(line)out.push(line);return out};
const text=(g,row,s,ink='bone',x0)=>{const x=x0??Math.floor((C-s.length)/2);[...s].forEach((ch,i)=>{if(ch!==' '&&g[row]&&x+i>=0&&x+i<C)g[row][x+i]={ch,ink}})};
const lines=(g,row,s,ink,gap=2)=>{const L=wrap(s,C-2);L.forEach((l,i)=>text(g,row+i*gap,l,ink));return row+L.length*gap};
const MK={};
/* Archivo 900 sampled onto the tile grid: try sub-tile offsets and keep the placement where the
   fewest tiles are half covered, so strokes land on whole tiles instead of smearing. */
const mask=(word,rows,top,w=.94)=>{const key=[word,rows,w,C].join('|');if(!MK[key]){const o=document.createElement('canvas'),x=o.getContext('2d',{willReadFrequently:true}),S=32;o.width=C*S;o.height=rows*S;
  let fs=rows*S*1.3;x.font=`900 ${fs}px Archivo`;let tw=x.measureText(word).width;if(tw>o.width*w){fs*=o.width*w/tw;x.font=`900 ${fs}px Archivo`}
  const cap=x.measureText('E').actualBoundingBoxAscent;const cr=Math.max(3,Math.min(rows,Math.round(cap/S)));fs*=cr*S/cap;x.font=`900 ${fs}px Archivo`;tw=x.measureText(word).width;
  let best=null;for(let oy=0;oy<4;oy++)for(let ox=0;ox<4;ox++){x.clearRect(0,0,o.width,o.height);x.fillStyle='#fff';x.fillText(word,Math.round((o.width-tw)/2/S)*S+ox*S/4-S/2,(Math.floor((rows-cr)/2)+cr)*S-oy*S/4);
    const d=x.getImageData(0,0,o.width,o.height).data;let bad=0;const out=[];for(let r=0;r<rows;r++)for(let c=0;c<C;c++){let n=0;for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(d[(Math.floor((r+(b+.5)/4)*S)*o.width+Math.floor((c+(a+.5)/4)*S))*4+3]>128)n++;bad+=Math.min(n,16-n);if(n>=8)out.push([r,c])}
    if(!best||bad<best.bad)best={bad,out}}MK[key]=best.out}return MK[key].map(([r,c])=>[r+top,c])};
const lit=(g,cs,v)=>cs.forEach(([r,c])=>{if(g[r]&&c<C)g[r][c]={v}});
const same=(a,b)=>(!a&&!b)||(a&&b&&a.ch===b.ch&&a.ink===b.ink&&Math.abs((a.v||0)-(b.v||0))<.02);

/* set the board's target; changed tiles flip at real pace in a wave (dir: 'x' left to right, 'y' top down, 'o' from centre) */
const set=(g,{wave=900,dir='x',jit=120,sound=true}={})=>{const now=performance.now();for(let r=0;r<R;r++)for(let c=0;c<C;c++){const cell=cells[r][c],to=g[r][c];if(same(cell.to,to))continue;
  const k=dir==='y'?r/R:dir==='o'?Math.hypot((c-C/2)/C,(r-R/2)/R)*1.6:c/C;const at=reduce?now:now+k*wave+Math.random()*jit;
  const steps=reduce||!to||!to.ch?1:2+(Math.random()*2|0);const seq=[];for(let i=1;i<steps;i++)seq.push({ch:GLYPH[Math.random()*GLYPH.length|0],ink:'bone'});seq.push(to);
  cell.from=cell.shown;cell.to=to;cell.seq=seq;cell.at=at;cell.sound=sound}};

/* ---------- drawing ---------- */
const fit=()=>{const dpr=Math.min(2,devicePixelRatio||1),vw=innerWidth,vh=innerHeight;NAR=vw<700;const nC=NAR?18:48,nR=NAR?28:18;
  if(nC!==C||nR!==R){C=nC;R=nR;cells=Array.from({length:R},()=>Array.from({length:C},()=>({shown:null,to:null,seq:[],at:0})))}
  const capH=NAR?150:110;const tw=Math.floor(Math.min(vw*.94/C,(vh-capH-40)/R));cv.style.width=tw*C+'px';cv.style.height=tw*R+'px';cv.width=tw*C*dpr;cv.height=tw*R*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);state.tw=tw};
const draw=now=>{const tw=state.tw,W=tw*C,H=tw*R,p=Math.max(1,tw*.06),rad=tw*.14,x=ctx;x.fillStyle='#0d0709';x.fillRect(0,0,W,H);
  const gl=x.createRadialGradient(W/2,H/2,0,W/2,H/2,W*.6);gl.addColorStop(0,`rgba(255,46,136,${.05+(state.glow||0)*.12})`);gl.addColorStop(1,'rgba(255,46,136,0)');x.fillStyle=gl;x.fillRect(0,0,W,H);
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){const cell=cells[r][c];let q=cell.shown,sy=1;
    if(cell.seq.length&&now>=cell.at){const e=now-cell.at,i=Math.floor(e/FLAP),f=(e%FLAP)/FLAP;
      if(i>=cell.seq.length){cell.shown=cell.seq[cell.seq.length-1];cell.seq=[];q=cell.shown;if(cell.sound)clack(q?.8:.4)}
      else{const prev=i?cell.seq[i-1]:cell.from,next=cell.seq[i];q=f<.5?prev:next;sy=Math.abs(1-2*f);if(f>=.5&&i<cell.seq.length-1&&cell.sound&&Math.random()<.25)clack(.3)}}
    const X=c*tw+p,Y=r*tw+p,w=tw-2*p,h=tw-2*p,cy=Y+h/2,hh=h*Math.max(.08,sy);
    x.beginPath();x.roundRect?x.roundRect(X,cy-hh/2,w,hh,rad*sy):x.rect(X,cy-hh/2,w,hh);
    if(q&&q.v){const v=q.v*(q.blink?(.55+.45*Math.sin(now/420)):1);if(!NAR&&v>.5){x.shadowColor='rgba(255,46,136,.75)';x.shadowBlur=tw*.45*v}x.fillStyle=col(.25+v*.62);x.fill();x.shadowBlur=0}
    else{x.fillStyle=q&&q.ch?'#3a2830':'#21171d';x.fill()}
    x.fillStyle='rgba(10,5,8,.55)';x.fillRect(X,cy-.5,w,1);
    if(q&&q.ch&&sy>.15){x.save();x.translate(X+w/2,cy);x.scale(1,sy);x.font=`900 ${h*.8}px Archivo`;x.textAlign='center';x.textBaseline='middle';
      const pk=q.ink==='pink',hot=q.ink==='hot';x.fillStyle=hot?'#FF2E88':pk?'#ff8fc0':'#F8F2EA';if((pk||hot)&&!NAR){x.shadowColor='rgba(255,46,136,.9)';x.shadowBlur=h*.4}
      const a=q.blink?(.45+.55*(Math.sin(now/260)>0)):1;x.globalAlpha=a;x.fillText(q.ch,0,h*.04);x.restore()}}};

/* ---------- captions ---------- */
const say=(s,ace)=>{cap.classList.remove('on');setTimeout(()=>{cap.innerHTML=s?`<span>${s}</span>`:'';cap.dataset.ace=ace?'1':'';if(s)cap.classList.add('on')},reduce?0:240)};

/* ---------- moments: each opens out of one tile. Swappable: {img}, {video} or {yt,start} ---------- */
const DEF={
 blindside:{label:'THE BLINDSIDE',img:'stage.jpg'},elim:{label:'ONE WRONG MOVE',img:'shows.webp'},wager:{label:'THE WAGER',img:'spirit.webp'},
 plate:{label:'THE PLATE',img:'stage.jpg'},dump:{label:'THE DUMPING',img:'seat.jpg'},finish:{label:'THE FINISH LINE',img:'squad.webp'},
 evict:{label:'THE EVICTION',img:'seat.jpg'},fall:{label:'THE FALL',img:'body.webp'},pitch:{label:'THE PITCH',img:'been.webp'},
 offer:{label:'THE OFFER',img:'mind.webp'},climb:{label:'THE CLIMB',img:'body.webp'},lights:{label:'THE LIGHTS',img:'spirit.webp'},
 room:{label:'THE ROOM',img:'seat.jpg'},casting:{label:'THE CASTING CALL',img:'been.webp'}};
let CL={};
const MONT=['blindside','elim','wager','plate','dump','finish','evict','fall','pitch'];
let layer,players={},ytReady=null,active=null;
const buildLayer=()=>{const wrap=document.createElement('div');wrap.className='fstage';cv.parentNode.insertBefore(wrap,cv);wrap.appendChild(cv);layer=document.createElement('div');layer.className='fdive';wrap.appendChild(layer);
  if(window.FILM_PRIVATE){const l=document.createElement('div');l.className='fpriv';l.textContent=window.FILM_PRIVATE;wrap.appendChild(l)}
  const needYT=Object.values(CL).some(c=>c.yt);if(needYT){ytReady=new Promise(res=>{window.onYouTubeIframeAPIReady=res;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)})}
  for(const [k,c] of Object.entries(CL)){const el=document.createElement('div');el.className='fclip';el.dataset.k=k;layer.appendChild(el);
    if(c.img){el.style.backgroundImage=`url(${c.img})`;c.ready=true}
    else if(c.video){const v=document.createElement('video');v.src=c.video;v.muted=true;v.playsInline=true;v.preload='auto';v.loop=true;el.appendChild(v);c.el=v;c.ready=true}
    else if(c.yt){const host=document.createElement('div');el.appendChild(host);ytReady.then(()=>{players[k]=new YT.Player(host,{videoId:c.yt,playerVars:{start:Math.max(0,Math.floor((c.start||0)-2)),autoplay:0,controls:0,disablekb:1,fs:0,iv_load_policy:3,cc_load_policy:0,modestbranding:1,playsinline:1,rel:0,mute:1},
      events:{onStateChange:e=>{if(e.data===1)try{e.target.setOption('captions','track',{});e.target.unloadModule('captions')}catch{}},onReady:e=>{e.target.mute();try{e.target.unloadModule('captions');e.target.unloadModule('cc')}catch{}sizeLayer();warm(e.target,c);c.ready=true}}})})}}
  sizeLayer()};
/* the moment opens into a 16:9 window inside the board, so nothing in the picture is cropped by the board's shape;
   only YouTube's own top title strip and bottom bar (a fixed ~60px band) are cut off */
const WIN={x:0,y:0,w:0,h:0};
const sizeLayer=()=>{if(!layer)return;const W=cv.clientWidth,H=cv.clientHeight;layer.style.width=W+'px';layer.style.height=H+'px';
  let w=W,h=W*9/16;if(h>H){h=H;w=H*16/9}WIN.w=w;WIN.h=h;WIN.x=(W-w)/2;WIN.y=(H-h)/2;
  layer.querySelectorAll('.fclip').forEach(e=>{e.style.inset='auto';e.style.left=WIN.x+'px';e.style.top=WIN.y+'px';e.style.width=w+'px';e.style.height=h+'px'});
  const bt=Math.min(40,h*.09),bb=Math.min(64,h*.14),ih=h+bt+bb,iw=ih*16/9;
  layer.querySelectorAll('iframe,video').forEach(f=>{f.style.width=iw+'px';f.style.height=ih+'px';f.style.left=(w-iw)/2+'px';f.style.top=-bt+'px'})};
/* open a moment out of tile [r,c], hold, then close back into it */
window.__fp=()=>Object.fromEntries(Object.entries(players).map(([k,p])=>{try{return[k,[p.getPlayerState(),+p.getCurrentTime().toFixed(1)]]}catch{return[k,'x']}}));
/* warm clips one at a time: many players buffering at once make some of them never start */
let warmQ=Promise.resolve();const warm=(p,c)=>{warmQ=warmQ.then(()=>new Promise(r=>{const at0=Math.max(0,(c.start||0)-2);try{p.seekTo(at0,true);p.playVideo()}catch{}setTimeout(()=>{try{p.pauseVideo();p.seekTo(at0,true)}catch{}r()},1300)}))};
const pre=(k,lead=2)=>{const cl=CL[k];if(!cl||!cl.yt||!players[k])return;try{players[k].unloadModule('captions');players[k].unloadModule('cc');players[k].seekTo(Math.max(0,(cl.start||0)-lead),true);players[k].playVideo();cl.pre=performance.now()}catch{}};
const dive=(k,[r,c],hold=1.1)=>{const now=performance.now();sizeLayer();for(const [kk,pl] of Object.entries(players))if(kk!==k&&!(CL[kk].pre&&now-CL[kk].pre<2600))try{pl.pauseVideo()}catch{};state.dive={k,r,c,t0:now,i:.42,h:hold,o:.34};const cl=CL[k];
  layer.querySelectorAll('.fclip').forEach(e=>e.classList.toggle('on',e.dataset.k===k));
  if(cl.yt&&players[k]){try{if(!(cl.pre&&now-cl.pre<3500))players[k].seekTo(cl.start||0,true);players[k].playVideo();cl.pre=0}catch{}}if(cl.el){cl.el.currentTime=cl.start||0;cl.el.play().catch(()=>{})}
  whoosh()};
const diveTick=now=>{const d=state.dive;if(!d){cv.style.transform='';cv.style.filter='';layer.style.clipPath='inset(50%)';return}
  const t=(now-d.t0)/1000;let e;if(t<d.i)e=t/d.i;else if(t<d.i+d.h)e=1;else if(t<d.i+d.h+d.o)e=1-(t-d.i-d.h)/d.o;else{const cl=CL[d.k];if(cl.yt&&players[d.k])try{players[d.k].pauseVideo()}catch{}if(cl.el)cl.el.pause();state.dive=null;diveTick(now);return}
  const E=t<d.i?1-Math.pow(1-e,3):e*e*(3-2*e),tw=state.tw,W=tw*C,H=tw*R,x0=d.c*tw,y0=d.r*tw,s=1+E*5;
  cv.style.transformOrigin=`${x0+tw/2}px ${y0+tw/2}px`;cv.style.transform=`scale(${s})`;cv.style.filter=`blur(${E*7}px) brightness(${1-E*.4})`;
  const lp=(p,q)=>p+(q-p)*E,L=lp(x0,WIN.x),T=lp(y0,WIN.y),Rr=lp(W-x0-tw,W-WIN.x-WIN.w),B2=lp(H-y0-tw,H-WIN.y-WIN.h),rad=tw*.14*(1-E)+E*10;layer.style.clipPath=`inset(${T}px ${Rr}px ${B2}px ${L}px round ${rad}px)`};
const whoosh=()=>{emit('whoosh');const a=A();if(!a)return;const t=a.currentTime,n=a.createBufferSource(),b=a.createBuffer(1,a.sampleRate*.5,a.sampleRate),dd=b.getChannelData(0);for(let i=0;i<dd.length;i++)dd[i]=(Math.random()*2-1)*Math.pow(1-i/dd.length,2);n.buffer=b;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(2400,t+.35);const g=a.createGain();g.gain.value=.12;n.connect(f);f.connect(g);g.connect(master);n.start(t)};

/* ---------- voice and music ---------- */
let VO={},bed=null,bedGain=null;
const vo=(k,cap)=>{emit('vo',k);const a=VO[k];if(cap)say(cap,1);if(!a)return;try{a.currentTime=0;a.muted=false;a.play().catch(()=>{})}catch{}duckBed(true);a.onended=()=>duckBed(false)};
const duckBed=on=>{emit('duck',on);if(!bedGain||!audioCtx)return;const t=audioCtx.currentTime;bedGain.gain.cancelScheduledValues(t);bedGain.gain.setTargetAtTime(on?.13:.32,t,.15)};
const startBed=async src=>{emit('bed',src);const a=A();if(!a||!src)return;try{const buf=await(await fetch(src)).arrayBuffer();const b=await a.decodeAudioData(buf);bed=a.createBufferSource();bed.buffer=b;bed.loop=true;bedGain=a.createGain();bedGain.gain.value=0;bed.connect(bedGain);bedGain.connect(a.destination);bed.start();bedGain.gain.setTargetAtTime(.32,a.currentTime,.8)}catch{}};
const stopBed=()=>{if(bedGain&&audioCtx)bedGain.gain.setTargetAtTime(0,audioCtx.currentTime,.25);setTimeout(()=>{try{bed&&bed.stop()}catch{}},1200)};

/* ---------- the beats (seconds) ---------- */
const station=(g,head,rows,status,top)=>{if(!NAR){text(g,top,head,'pink',4);text(g,top,status,'pink',C-4-12);rows.forEach(([a,b,ink],i)=>{text(g,top+3+i*2,a,'bone',4);text(g,top+3+i*2,b,ink||'bone',C-4-12)})}
  else{text(g,top,head,'pink',1);rows.forEach(([a,b,ink],i)=>{text(g,top+3+i*4,a,'bone',1);text(g,top+4+i*4,b,ink||'pink',C-1-b.length)})}};
const seats=()=>window.__seats?.()||{total:150,open:150,confirmed:0,un:0};
const midRow=()=>R>>1;
const labelBoard=(head,label)=>{const g=blank();if(head)lines(g,NAR?2:1,head,'pink');const L=wrap(label,C-2);L.forEach((l,i)=>text(g,midRow()-(L.length-1)+i*2,l,'bone'));return g};
const tileOf=label=>{const L=wrap(label,C-2),l=L[0],x=Math.floor((C-l.length)/2);return [midRow()-(L.length-1),x+Math.floor(l.length/2)]};
const B=[
 {d:7,run(){set(blank(),{wave:0});at(.4,()=>{const g=blank();g[R>>1][C>>1]={v:.9};set(g,{wave:0})});
   at(.9,()=>{const g=blank(),top=NAR?8:5;let r=lines(g,top,"YOU'VE WATCHED THOUSANDS",'bone');lines(g,r+1,'GET CAST AND WIN','bone');set(g,{wave:1300})});
   at(1.2,()=>vo('cold','Hundreds of thousands apply. Most of them walk in cold.'));at(2.6,thump)}},
 {d:6,run(){say('');const top=NAR?6:3,row=top+(NAR?3:2),base=g=>{lines(g,top,'NEXT TIME IT','bone');return g};
   set(base(text2(blank(),row,'COULD BE','bone')),{wave:600});at(1.3,()=>set(base(text2(blank(),row,'SHOULD BE','pink')),{wave:500}));
   at(2.6,()=>set(base(text2(blank(),row,'CAN BE','hot')),{wave:500}));
   at(3.7,()=>{const g=base(text2(blank(),row,'CAN BE','hot'));lit(g,mask('YOU',NAR?12:10,NAR?top+8:top+5,NAR?.98:.5),.95);set(g,{wave:450,dir:'o'});state.glow=1;thump()})}},
 {d:MONT.length*1.65+.4,run(){state.glow=0;MONT.forEach((k,i)=>{const lab=CL[k].label;at(i*1.65,()=>set(labelBoard('EVERY MOMENT',lab),{wave:260,jit:50}));const t=i*1.65+.32,p=Math.max(0,t-2);at(p,()=>pre(k,t-p));at(t,()=>dive(k,tileOf(lab),.95))});at(MONT.length*1.65+.4-1.7,()=>pre('offer',2))}},
 {d:7.5,run(){const lab=CL.offer.label;set(labelBoard('',lab),{wave:300});at(.3,()=>dive('offer',tileOf(lab),2.3));at(5.8,()=>pre('climb',2));at(.5,()=>vo('mind','Every show is a game. I teach you the math the cameras never show.'));
   at(3.6,()=>{const head=g=>{const r=lines(g,1,'THE OFFER $52,000','pink');lines(g,r,'PLAY NO DEAL 100 TIMES','bone');return g};const n=4,cw=NAR?3:8,gapc=Math.floor((C-n*cw)/(n+1)),tot=[52,27,14,7];
     for(let s=1;s<=6;s++)at(3.6+s*.4,()=>{const g=head(blank());tot.forEach((T,i)=>{const h=Math.round(T/52*(R-(NAR?12:7))*s/6),x0=gapc+i*(cw+gapc);for(let k=0;k<h;k++)for(let w=0;w<cw;w++)g[R-2-k][x0+w]={v:.4+k/(R*1.2)}});if(s===6)text(g,R-1,NAR?'MOST GET LESS':'MOST TAKE HOME LESS','pink');set(g,{wave:200,jit:50})})})}},
 {d:6,run(){const lab=CL.climb.label;set(labelBoard('',lab),{wave:300});at(.3,()=>dive('climb',tileOf(lab),1.9));at(4.3,()=>pre('lights',2));at(.6,()=>vo('body','Train for the challenge before it’s real.'));
   const top=NAR?3:1;for(let s=0;s<4;s++)at(3+s*.75,()=>{const g=blank();text(g,top,'HANG','pink');const sec=String(14+s).padStart(2,'0');lit(g,mask(NAR?sec:'0:'+sec,11,top+(NAR?6:2),NAR?.8:.55),.9);if(NAR)text(g,top+19,'SECONDS','bone');set(g,{wave:200,jit:40});tone('sine',880,.05,.05)})}},
 {d:6,run(){const lab=CL.lights.label;set(labelBoard('',lab),{wave:300});at(.3,()=>dive('lights',tileOf(lab),1.7));at(.6,()=>vo('spirit','And I keep you steady when the lights hit.'));
   at(2.9,()=>{state.b1=performance.now();let lastW='';state.tick=now=>{const t=(now-state.b1)/1000,ph=Math.min(1,t/2.2),w='BREATHE',g=blank(),rad=2+ph*(NAR?11:8);
     for(let r=0;r<R;r++)for(let c=0;c<C;c++){const d=Math.hypot((c-C/2+.5)/(NAR?1:1.6),r-R/2+.5),k=Math.abs(d-rad),k2=Math.abs(d-rad*.55);if(k<.6)g[r][c]={v:.85};else if(k2<.45)g[r][c]={v:.5}}
     text(g,R>>1,w,'bone');if(w!==lastW){lastW=w;tone('sine',196,1.4,.08)}set(g,{wave:0,jit:0,sound:false})}})}},
 {d:12,run(){at(10.7,()=>pre('room',2));state.tick=null;say('');set(blank(),{wave:600,dir:'o',sound:false});
   const top=NAR?4:0,rows=NAR?9:10,m=mask('ACE',rows,top,NAR?.86:.46);
   at(.9,()=>{const g=blank();lit(g,m,.88);set(g,{wave:1400,dir:'x'})});at(2.4,thump);
   at(3.0,()=>{duckBed(true);emit('hello');if(hello){try{hello.currentTime=0;hello.muted=false;hello.play().catch(()=>{})}catch{}}state.voice=performance.now();say('I’m Ace. I’m going to coach you to get cast, and then to win.')});
   state.tick=now=>{if(!state.voice)return;const t=hello&&!hello.paused?hello.currentTime:(now-state.voice)/1000;if(t>4.6&&hello&&!hello.paused){hello.pause();emit('helloStop');duckBed(false)}
     const e=t<4.6?envAt(t):0,g=blank();lit(g,m,.88);const cy=NAR?top+rows+8:R-3,hm=NAR?5:3;
     for(let c=0;c<C;c++){const d=Math.abs(c-C/2+.5)/(C/2),wob=.55+.45*Math.sin(c*1.3+t*9),h=Math.round(e*hm*wob*(1-d*.7));for(let r=-h;r<=h;r++)if(g[cy+r])g[cy+r][c]={v:Math.max(.3,1-Math.abs(r)/(h+1)*.7)};if(!h)g[cy][c]={v:.25}}
     const w=t>2.98&&t<3.9?'CAST':t>4.2&&t<5.6?'WIN':'';if(w)text(g,cy+(NAR?7:4),w,'hot');set(g,{wave:0,jit:0,sound:false})}}},
 {d:9,run(){state.tick=null;state.voice=0;say('');const rows=[['WORK THE ROOM','NOW BOARDING','pink'],['CLOSE YOUR GAP','NOW BOARDING','pink'],['ROAD TO CASTING','NOW BOARDING','pink']];
   const top=NAR?2:1,build=n=>{const g=blank();station(g,'YOUR ROAD',rows.slice(0,n),'STATUS',top);if(n===4)lines(g,NAR?R-3:R-2,'US PATENT PENDING','bone');return g};
   const rowTile=i=>NAR?[top+3+i*4,3]:[top+3+i*2,8];
   at(.2,()=>{set(build(1),{wave:500});chime()});at(.7,()=>dive('room',rowTile(0),1.1));at(2.4,()=>pre('casting',2));
   at(2.8,()=>{set(build(2),{wave:500});chime()});
   at(3.9,()=>{set(build(3),{wave:500});chime()});at(4.4,()=>dive('casting',rowTile(2),1.1));
   at(6.6,()=>set(build(4),{wave:500}))}},
 {d:10,run(){vo('seats','Wave one is 150 seats, for past Beast Games contestants only. Train five days a week to keep yours.');
   const head=g=>{let r=lines(g,0,'WAVE ONE 150 SEATS','pink');r=lines(g,r,'PAST BEAST GAMES CONTESTANTS ONLY','bone');return r};
   const g0=blank(),r0=head(g0);set(g0,{wave:700});
   const s=seats(),slots=[],bw=NAR?15:30,bh=Math.ceil(s.total/bw),x0=Math.floor((C-bw)/2),y0=r0+Math.max(1,Math.floor((R-2-r0-bh)/2));for(let r=0;r<bh;r++)for(let c=0;c<bw;c++)slots.push([y0+r,x0+c]);const use=slots.slice(0,s.total);
   const ord=use.map((_,i)=>i).sort((a,b)=>((Math.sin(a*12.9898)*43758.5)%1+1)%1-((Math.sin(b*12.9898)*43758.5)%1+1)%1);
   const lamps=g=>use.forEach(([r,c],i)=>{const j=ord.indexOf(i);g[r][c]=j<s.confirmed?{v:.95}:j<s.confirmed+s.un?{v:.45,blink:1}:{v:.12}});
   at(1.2,()=>{const g=blank();head(g);lamps(g);set(g,{wave:1500,dir:'o'})});
   const cd=()=>{const ms=Math.max(0,Date.UTC(2027,0,14,5)-Date.now()),d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,sc=Math.floor(ms/1e3)%60,p=v=>String(v).padStart(2,'0');return (NAR?'':'CLAIMS CLOSE IN ')+`${d}D ${p(h)}H ${p(m)}M ${p(sc)}S`};
   for(let k=0;k<7;k++)at(3+k,()=>{const g=blank();head(g);lamps(g);text(g,R-1,cd(),'pink');set(g,{wave:120,jit:30})})}},
 {d:6.5,run(){const y=NAR?9:5;at(.2,()=>vo('claim','Your number’s waiting. Go claim it.'));
   const build=d=>{const g=blank();text(g,y,'PLAYER','bone');const x=Math.floor((C-4)/2);[...d].forEach((ch,i)=>g[y+3][x+i]={ch,ink:'hot'});lines(g,y+(NAR?8:7),'YOUR NUMBER IS WAITING','bone');return g};
   for(let k=0;k<5;k++)at(.3+k*.55,()=>set(build(Array.from({length:4},()=>GLYPH[26+(Math.random()*10|0)]).join('')),{wave:200}));
   at(3.2,()=>set(build('____'),{wave:300}));at(5.2,()=>{thump();finish()})}}
];
function text2(g,row,s,ink){lines(g,row,s,ink);return g}
function blinkWord(w){for(const row of cells)for(const cell of row)if(cell.to&&cell.to.ch&&w.includes(cell.to.ch)&&cell.to.ink==='hot'){cell.to={...cell.to,blink:1};cell.shown=cell.to}}

/* ---------- clock ---------- */
let timers=[];
function at(s,fn){timers.push({t:state.b0+s*1000,fn})}
const start=()=>{beatI=-1;let acc=0;B.forEach(b=>{b.s=acc;acc+=b.d});state.total=acc;t0=performance.now();loop(t0)};
function loop(now){if(done)return;const el=(now-t0)/1000;
  const i=B.findIndex(b=>el>=b.s&&el<b.s+b.d);if(i!==beatI&&i>=0){beatI=i;state.b0=t0+B[i].s*1000;state.tick=null;timers=timers.filter(x=>x.t<=now&&false);B[i].run()}
  const due=timers.filter(x=>x.t<=now);timers=timers.filter(x=>x.t>now);due.forEach(x=>x.fn());
  if(state.tick)state.tick(now);draw(now);diveTick(now);raf=requestAnimationFrame(loop)}
function finish(){if(done)return;done=true;emit('end');cancelAnimationFrame(raf);timers=[];if(hello)try{hello.pause()}catch{}Object.values(VO).forEach(a=>{try{a.pause()}catch{}});Object.values(players).forEach(p=>{try{p.pauseVideo()}catch{}});stopBed();state.dive=null;
  const root=cv.closest('#film');root.classList.add('out');setTimeout(()=>onEnd&&onEnd(),reduce?0:650)}
const resize=()=>{if(!cv)return;fit();sizeLayer()};
window.FILM={
  /* call inside the tap, so iPhone lets Ace's clip play later */
  /* call inside the tap, so iPhone lets every clip play later */
  prime(base){A();if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();const mk=src=>{const a=new Audio(src);a.preload='auto';a.muted=true;a.playsInline=true;const p=a.play();if(p)p.then(()=>{if(a.muted)a.pause()}).catch(()=>{});return a};
    hello=mk(base.hello);for(const k of ['cold','mind','body','spirit','seats','claim'])VO[k]=mk(base.ace+'film.'+k+'.mp3');state.bedSrc=base.bed},
  play(canvas,caption,end){cv=canvas;ctx=cv.getContext('2d');cap=caption;onEnd=end;done=false;const bs=state.bedSrc;state={};cells=null;C=R=0;
    CL={};for(const [k,d] of Object.entries(DEF)){const o=(window.FILM_CLIPS||{})[k];CL[k]=Object.assign({},d,{img:(window.FILM_IMG||'')+d.img},o||{});if(o&&(o.yt||o.video))delete CL[k].img}
    fit();if(!layer)buildLayer();else sizeLayer();addEventListener('resize',resize);startBed(bs);
    (document.fonts?document.fonts.load('900 40px Archivo').then(start,start):start())},
  stop(){finish()},
  /* testing: jump the clock */
  seek(s){t0=performance.now()-s*1000;beatI=-1;timers=[]}
};
})();
