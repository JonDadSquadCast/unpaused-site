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
const clack=(v=1)=>{const n=performance.now();if(n-lastClack<22)return;lastClack=n;tone('square',1500+Math.random()*600,.028,.028*v)};
const thump=()=>{tone('sine',110,.45,.5,42)};
const chime=()=>{tone('sine',1318,.9,.07);tone('sine',1975,.7,.035)};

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

/* ---------- the ten beats (seconds) ---------- */
const seats=()=>{const s=window.__seats?.()||{total:150,open:150,confirmed:0,un:0};return s};
const station=(g,head,rows,status,top)=>{if(!NAR){text(g,top,head,'pink',4);text(g,top,status,'pink',C-4-12);rows.forEach(([a,b,ink],i)=>{text(g,top+3+i*2,a,'bone',4);text(g,top+3+i*2,b,ink||'bone',C-4-12)})}
  else{text(g,top,head,'pink',1);rows.forEach(([a,b,ink],i)=>{text(g,top+3+i*4,a,'bone',1);text(g,top+4+i*4,b,ink||'pink',C-1-b.length)})}};
const B=[
 {d:7,run(){set(blank(),{wave:0});at(.5,()=>{const g=blank();g[R>>1][C>>1]={v:.9};set(g,{wave:0})});
   at(1.3,()=>{const g=blank(),top=NAR?8:4;let r=lines(g,top,"YOU'VE WATCHED THOUSANDS",'bone');r=lines(g,r+1,'GET CAST AND WIN','bone');set(g,{wave:1300})});at(2.9,thump)}},
 {d:7,run(){const top=NAR?6:3,base=g=>{lines(g,top,'NEXT TIME IT','bone');return g};
   set(base(text2(blank(),top+(NAR?3:2),'COULD BE','bone')),{wave:700});at(1.7,()=>set(base(text2(blank(),top+(NAR?3:2),'SHOULD BE','pink')),{wave:600}));
   at(3.4,()=>set(base(text2(blank(),top+(NAR?3:2),'CAN BE','hot')),{wave:600}));
   at(4.8,()=>{const g=base(text2(blank(),top+(NAR?3:2),'CAN BE','hot'));lit(g,mask('YOU',NAR?12:10,NAR?top+8:top+5,NAR?.98:.5),.95);set(g,{wave:500,dir:'o'});state.glow=1;thump()})}},
 {d:10,run(){state.glow=0;const rows=[['ISLAND SURVIVAL','CASTING'],['DATING VILLA','CLOSING'],['CASH COMPETITION','CASTING'],['KITCHEN DUEL','OPEN']];
   const top=NAR?1:1;const build=n=>{const g=blank();station(g,'NOW CASTING',rows.slice(0,n),'STATUS',top);return g};
   for(let i=0;i<=4;i++)at(.2+i*.55,()=>set(build(i),{wave:500,dir:'x'}));
   say('Hundreds of thousands apply. Most of them walk in cold.',1);
   at(4.6,()=>{const g=build(4);const y=NAR?top+20:top+13;if(NAR){text(g,y,'NEXT WINNER','pink',1);text(g,y+1,'YOU?','hot',C-5)}else{text(g,y+1,'NEXT WINNER','pink',4);text(g,y+1,'YOU?','hot',C-16)}set(g,{wave:500})});
   at(5.6,()=>{chime();blinkWord('YOU?')})}},
 {d:12,run(){say('');set(blank(),{wave:600,dir:'o',sound:false});
   const top=NAR?4:0,rows=NAR?9:10,m=mask('ACE',rows,top,NAR?.86:.46);
   at(.9,()=>{const g=blank();lit(g,m,.88);set(g,{wave:1400,dir:'x'})});at(2.4,thump);
   at(3.0,()=>{if(hello){try{hello.currentTime=0;hello.muted=false;hello.play().catch(()=>{})}catch{}}state.voice=performance.now();say('I’m Ace. I’m going to coach you to get cast, and then to win.')});
   state.tick=now=>{if(!state.voice)return;const t=hello&&!hello.paused?hello.currentTime:(now-state.voice)/1000;if(t>4.6&&hello&&!hello.paused)hello.pause();
     const e=t<4.6?envAt(t):0,g=blank();lit(g,m,.88);const cy=NAR?top+rows+8:R-3,hm=NAR?5:3;
     for(let c=0;c<C;c++){const d=Math.abs(c-C/2+.5)/(C/2),wob=.55+.45*Math.sin(c*1.3+t*9),h=Math.round(e*hm*wob*(1-d*.7));for(let r=-h;r<=h;r++)if(g[cy+r])g[cy+r][c]={v:Math.max(.3,1-Math.abs(r)/(h+1)*.7)};if(!h)g[cy][c]={v:.25}}
     const w=t>2.98&&t<3.9?'CAST':t>4.2&&t<5.6?'WIN':'';if(w)text(g,cy+(NAR?7:4),w,'hot');set(g,{wave:0,jit:0,sound:false})}}},
 {d:10,run(){state.tick=null;state.voice=0;say('Every show is a game. I teach you the math the cameras never show.',1);
   const top=1,head=g=>{const r=lines(g,top,'THE OFFER $52,000','pink');lines(g,r,'PLAY NO DEAL 100 TIMES','bone');return g};
   set(head(blank()),{wave:800});const n=4,cw=NAR?3:8,gapc=Math.floor((C-n*cw)/(n+1)),tot=[52,27,14,7];
   const label=NAR?['LESS','','','MORE']:['WALK AWAY WITH LESS','','','MORE'];
   for(let s=1;s<=10;s++)at(1+s*.5,()=>{const g=head(blank());tot.forEach((T,i)=>{const h=Math.round(T/52*(R-(NAR?12:7))*s/10),x0=gapc+i*(cw+gapc);for(let k=0;k<h;k++)for(let w=0;w<cw;w++)g[R-2-k][x0+w]={v:.4+k/(R*1.2)}});
     if(s===10){text(g,R-1,NAR?'MOST GET LESS':'MOST TAKE HOME LESS','pink')}set(g,{wave:250,jit:60});clack(.6)});at(6.2,thump)}},
 {d:8,run(){say('Train for the challenge before it’s real.',1);const top=NAR?3:1;
   for(let s=0;s<8;s++)at(s,()=>{const g=blank();text(g,top,'HANG','pink');const sec=String(12+s).padStart(2,'0');lit(g,mask(NAR?sec:'0:'+sec,NAR?11:11,top+(NAR?6:2),NAR?.8:.55),.9);if(NAR)text(g,top+19,'SECONDS','bone');
     const y=R-2;for(let c=0;c<C;c++){const k=(c+s*3)%8;g[y-(k===0?2:k===1?1:0)][c]={v:.55}}set(g,{wave:200,jit:40});tone('sine',880,.05,.05)})}},
 {d:8,run(){say('And I keep you steady when the lights hit.',1);let lastW='';
   state.tick=now=>{const t=(now-state.b0)/1000,ph=t<3?t/3:t<4.5?1:1-(t-4.5)/3.5,w=t<3?'IN':t<4.5?'HOLD':'OUT',g=blank(),rad=2+ph*(NAR?11:8);
     for(let r=0;r<R;r++)for(let c=0;c<C;c++){const d=Math.hypot((c-C/2+.5)/(NAR?1:1.6),r-R/2+.5),k=Math.abs(d-rad),k2=Math.abs(d-rad*.55);if(k<.6)g[r][c]={v:.85};else if(k2<.45)g[r][c]={v:.5}}
     text(g,R>>1,w,'bone');if(w!==lastW){lastW=w;tone('sine',w==='IN'?220:w==='OUT'?165:196,1.2,.08)}set(g,{wave:0,jit:0,sound:false})}}},
 {d:10,run(){state.tick=null;say('');const rows=[['WORK THE ROOM','NOW BOARDING','pink'],['CLOSE YOUR GAP','NOW BOARDING','pink'],['ROAD TO CASTING','NOW BOARDING','pink']];
   const build=n=>{const g=blank();station(g,'YOUR ROAD',rows.slice(0,n),'STATUS',NAR?2:1);if(n===4)lines(g,NAR?R-3:R-2,'US PATENT PENDING','bone');return g};
   for(let i=1;i<=4;i++)at(.2+i*1.1,()=>{set(build(i),{wave:500});if(i<4)chime()})}},
 {d:10,run(){say('Wave one is 150 seats, for past Beast Games contestants only. Train five days a week to keep yours.',1);
   const top=0;const head=g=>{let r=lines(g,top,'WAVE ONE 150 SEATS','pink');r=lines(g,r,'PAST BEAST GAMES CONTESTANTS ONLY','bone');return r};
   const g0=blank(),r0=head(g0);set(g0,{wave:700});
   const s=seats(),slots=[],bw=NAR?15:30,bh=Math.ceil(s.total/bw),x0=Math.floor((C-bw)/2),y0=r0+Math.max(1,Math.floor((R-2-r0-bh)/2));for(let r=0;r<bh;r++)for(let c=0;c<bw;c++)slots.push([y0+r,x0+c]);const use=slots.slice(0,s.total);
   const ord=use.map((_,i)=>i).sort((a,b)=>((Math.sin(a*12.9898)*43758.5)%1+1)%1-((Math.sin(b*12.9898)*43758.5)%1+1)%1);
   at(1.4,()=>{const g=blank();head(g);use.forEach(([r,c],i)=>{const j=ord.indexOf(i);g[r][c]=j<s.confirmed?{v:.95}:j<s.confirmed+s.un?{v:.45,blink:1}:{v:.12}});set(g,{wave:1600,dir:'o'})});
   const cd=()=>{const ms=Math.max(0,Date.UTC(2027,0,14,5)-Date.now()),d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,sc=Math.floor(ms/1e3)%60;return NAR?`${d}D ${String(h).padStart(2,'0')}H ${String(m).padStart(2,'0')}M ${String(sc).padStart(2,'0')}S`:`CLAIMS CLOSE IN ${d}D ${String(h).padStart(2,'0')}H ${String(m).padStart(2,'0')}M ${String(sc).padStart(2,'0')}S`};
   for(let k=0;k<7;k++)at(3+k,()=>{const g=blank();head(g);use.forEach(([r,c],i)=>{const j=ord.indexOf(i);g[r][c]=j<s.confirmed?{v:.95}:j<s.confirmed+s.un?{v:.45,blink:1}:{v:.12}});text(g,R-1,cd(),'pink');set(g,{wave:120,jit:30})})}},
 {d:8,run(){say('Your number’s waiting. Go claim it.',1);const y=NAR?9:5;
   const build=d=>{const g=blank();text(g,y,'PLAYER','bone');const x=Math.floor((C-4)/2);[...d].forEach((ch,i)=>g[y+3][x+i]={ch,ink:'hot'});lines(g,y+(NAR?8:7),'YOUR NUMBER IS WAITING','bone');return g};
   for(let k=0;k<6;k++)at(.3+k*.6,()=>set(build(Array.from({length:4},()=>GLYPH[26+(Math.random()*10|0)]).join('')),{wave:200}));
   at(4.1,()=>set(build('____'),{wave:300}));at(6.2,()=>{thump();finish()})}}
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
  if(state.tick)state.tick(now);draw(now);raf=requestAnimationFrame(loop)}
function finish(){if(done)return;done=true;cancelAnimationFrame(raf);timers=[];if(hello)try{hello.pause()}catch{}
  const root=cv.closest('#film');root.classList.add('out');setTimeout(()=>onEnd&&onEnd(),reduce?0:650)}
const resize=()=>{if(!cv)return;fit()};
window.FILM={
  /* call inside the tap, so iPhone lets Ace's clip play later */
  prime(src){A();if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();hello=new Audio(src);hello.preload='auto';hello.muted=true;hello.playsInline=true;const p=hello.play();if(p)p.then(()=>{if(hello.muted)hello.pause()}).catch(()=>{})},
  play(canvas,caption,end){cv=canvas;ctx=cv.getContext('2d');cap=caption;onEnd=end;done=false;state={};cells=null;C=R=0;fit();addEventListener('resize',resize);
    (document.fonts?document.fonts.load('900 40px Archivo').then(start,start):start())},
  stop(){finish()},
  /* testing: jump the clock */
  seek(s){t0=performance.now()-s*1000;beatI=-1;timers=[]}
};
})();
