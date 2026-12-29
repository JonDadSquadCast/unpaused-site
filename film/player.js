/* The film, full screen, always skippable. FILM.play(box, done) must run inside a tap so the sound is allowed. */
{let v,fin,box;const small=()=>Math.min(screen.width,screen.height)<=600||navigator.connection?.saveData;
const end=()=>{if(!fin)return;const d=fin;fin=null;removeEventListener('keydown',key);v.pause();v.removeAttribute('src');v.load();v.remove();document.documentElement.style.overflow='';d()};
const key=e=>{if(e.key==='Escape')end()};
window.FILM={stop:()=>end(),play(b,done){if(fin)return;box=b;fin=done;v=document.createElement('video');v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.poster='/film/poster.jpg';v.className='fvid';v.setAttribute('aria-label','What Unpaused is, a 72 second film with captions');
v.src=small()?'/film/unpaused-720.mp4':'/film/unpaused-1080.mp4';v.onended=end;v.onerror=()=>{if(fin)end()};
v.onclick=()=>v.paused?v.play():v.pause();box.prepend(v);document.documentElement.style.overflow='hidden';addEventListener('keydown',key);v.play().catch(()=>{if(fin)v.controls=true})}}}
