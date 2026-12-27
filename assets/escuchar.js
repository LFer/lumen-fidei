/* Lumen Fidei · reproductor de narración compartido.
   Uso: <link rel="stylesheet" href="../../assets/escuchar.css"> y <script src="../../assets/escuchar.js" defer></script>.
   En cada sección: <div class="listen" data-src="audio/x.mp3" data-dur="4:01"></div>.
   Opcional: <button id="listenAll"> (escuchar todo) y data-at="segundos" en los párrafos para el texto sincronizado. */
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!document.querySelector('.listen'))return;
  document.body.insertAdjacentHTML('beforeend',`<div id="dock" hidden role="region" aria-label="Reproducción de la entrada">
  <div class="row top">
    <div class="d-info"><span class="d-num"></span><span class="d-title"></span></div>
    <button type="button" class="d-follow" aria-pressed="true" title="Desplazar la página siguiendo la narración">Seguir texto</button>
    <button type="button" class="d-here" aria-label="Ir al párrafo que se está leyendo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>
    <button type="button" class="d-close" aria-label="Cerrar reproductor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  </div>
  <div class="d-seek"><span class="d-cur">0:00</span>
    <div class="d-bar" role="slider" tabindex="0" aria-label="Posición en el capítulo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    <span class="d-dur">0:00</span></div>
  <div class="row ctrl">
    <button type="button" class="d-prev" aria-label="Capítulo anterior" title="Capítulo anterior"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg></button>
    <button type="button" class="d-back" aria-label="Retroceder 15 segundos" title="Retroceder 15 segundos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg><b>15</b></button>
    <button type="button" class="d-play" aria-label="Pausar"><svg viewBox="0 0 24 24" fill="currentColor"><path class="ico" d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/></svg></button>
    <button type="button" class="d-fwd" aria-label="Adelantar 15 segundos" title="Adelantar 15 segundos"><b>15</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg></button>
    <button type="button" class="d-next" aria-label="Capítulo siguiente" title="Capítulo siguiente"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg></button>
    <button type="button" class="d-rate" aria-label="Velocidad de reproducción">1×</button>
  </div>
</div>`);
  document.querySelectorAll('.listen').forEach(box=>{if(box.children.length)return;
    const label=box.dataset.label||'este capítulo',dur=box.dataset.dur||'';
    box.innerHTML=`<button type="button" class="play" aria-label="Escuchar el capítulo">
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="ico" d="M7 4.5v15l12-7.5z"/></svg></button>
<div class="meta"><div class="lt"><span>Escuchar<span class="long"> ${label}</span></span><span class="time">${dur}</span></div>
  <div class="bar" role="slider" tabindex="0" aria-label="Posición del audio" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
  <span class="who">Narración con voz sintética (ElevenLabs)</span></div>
<button type="button" class="rate" aria-label="Velocidad de reproducción">1×</button>`;});
  /* escuchar: reproductor por capítulo, lectura continua y texto sincronizado */
  const PLAY='M7 4.5v15l12-7.5z',PAUSE='M6 4.5h4v15H6zM14 4.5h4v15h-4z';
  const fmt=t=>{t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
  const players=[];
  const dock=document.getElementById('dock'),dPlay=dock.querySelector('.d-play'),dIco=dPlay.querySelector('.ico'),
    dTitle=dock.querySelector('.d-title'),dNum=dock.querySelector('.d-num'),dFill=dock.querySelector('.d-bar i'),
    dFollow=dock.querySelector('.d-follow'),dBar=dock.querySelector('.d-bar'),dCur=dock.querySelector('.d-cur'),dDur=dock.querySelector('.d-dur'),
    dRate=dock.querySelector('.d-rate'),dPrev=dock.querySelector('.d-prev'),dNext=dock.querySelector('.d-next');
  let current=null,follow=true,userScrollUntil=0,lastSpoken=null;
  const rates=[1,1.25,1.5,0.85];let ri=0;
  const setRate=r=>{players.forEach(p=>{p.au.playbackRate=r;});
    document.querySelectorAll('.listen .rate,#dock .d-rate').forEach(b=>{b.textContent=String(r).replace('.',',')+'×';});};
  function clearSpoken(){if(lastSpoken){lastSpoken.classList.remove('speaking');lastSpoken=null;}}
  function sync(p){
    const t=p.au.currentTime;let hit=null;
    for(const el of p.marks){if(+el.dataset.at<=t+0.15)hit=el;else break;}
    if(hit===lastSpoken)return;
    clearSpoken();if(!hit)return;
    hit.classList.add('speaking');lastSpoken=hit;
    const d=hit.closest('details');if(d&&!d.open)d.open=true;
    const panel=hit.closest('.duel-panel');
    if(panel&&panel.hidden){const tab=document.querySelector('[aria-controls="'+panel.id+'"]');if(tab)tab.click();}
    if(follow&&!p.au.paused&&Date.now()>userScrollUntil){
      const r=hit.getBoundingClientRect();
      if(r.top<innerHeight*.18||r.bottom>innerHeight*.78)hit.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
    }
  }
  ['wheel','touchmove','keydown'].forEach(ev=>addEventListener(ev,e=>{
    if(ev==='keydown'&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))return;
    userScrollUntil=Date.now()+8000;},{passive:true}));
  function dockUI(){
    if(!current){document.body.classList.remove('docked');dock.hidden=true;return;}
    dock.hidden=false;document.body.classList.add('docked');
    dIco.setAttribute('d',current.au.paused?PLAY:PAUSE);
    dPlay.setAttribute('aria-label',current.au.paused?'Reanudar':'Pausar');
    const i=players.indexOf(current),pre=current.num&&current.num!=='·'?current.num+' · ':'';
    dNum.textContent=players.length>1?pre+(i+1)+' de '+players.length:current.num;dTitle.textContent=current.title;
    dPrev.disabled=i===0&&current.au.currentTime<=5;dNext.disabled=i===players.length-1;
    dDur.textContent=current.au.duration?fmt(current.au.duration):current.box.dataset.dur;
    mediaSession();
  }
  /* controles de la pantalla bloqueada: el navegador trata la página como reproductor */
  const ms=navigator.mediaSession,img=document.querySelector('main img,section img,img');
  function mediaSession(){if(!ms||!current)return;
    try{ms.metadata=new MediaMetadata({title:(current.num&&current.num!=='·'?current.num+' · ':'')+current.title,
      artist:'Lumen Fidei',album:document.title.split(/[·—]/)[0].trim(),
      artwork:img?[{src:new URL(img.getAttribute('src'),location.href).href}]:[]});}catch(e){}
    ms.playbackState=current.au.paused?'paused':'playing';}
  if(ms){const h=(a,f)=>{try{ms.setActionHandler(a,f);}catch(e){}};
    h('play',()=>{if(current)current.start();});h('pause',()=>{if(current)current.au.pause();});
    h('previoustrack',()=>dock.querySelector('.d-prev').click());h('nexttrack',()=>dock.querySelector('.d-next').click());
    h('seekbackward',d=>{if(current)current.au.currentTime=Math.max(0,current.au.currentTime-(d.seekOffset||15));});
    h('seekforward',d=>{if(current)current.au.currentTime=Math.min(current.au.duration||0,current.au.currentTime+(d.seekOffset||15));});
    h('seekto',d=>{if(current)current.au.currentTime=d.seekTime;});}
  document.querySelectorAll('.listen').forEach((box,i)=>{
    const au=new Audio();au.preload='none';au.setAttribute('playsinline','');document.body.appendChild(au);
    const sec=box.closest('section,[data-listen-sec]'),nm=sec.querySelector('.eyebrow .num,.cnum');
    const p={au,box,sec,num:nm?nm.textContent.trim():'',
      title:sec.dataset.title||(sec.querySelector('h2')?sec.querySelector('h2').textContent.trim():''),marks:[...sec.querySelectorAll('[data-at]')].sort((a,b)=>a.dataset.at-b.dataset.at)};
    players.push(p);
    const btn=box.querySelector('.play'),ico=box.querySelector('.ico'),bar=box.querySelector('.bar'),fill=bar.querySelector('i'),
      tm=box.querySelector('.time'),rate=box.querySelector('.rate');
    function ui(){const on=!au.paused;ico.setAttribute('d',on?PAUSE:PLAY);
      btn.setAttribute('aria-label',(on?'Pausar':'Escuchar')+' el capítulo');if(current===p)dockUI();}
    p.start=()=>{if(!au.src)au.src=box.dataset.src;players.forEach(q=>{if(q!==p)q.au.pause();});
      if(current!==p)clearSpoken();current=p;au.playbackRate=rates[ri];au.play().catch(()=>{});dockUI();};
    btn.addEventListener('click',()=>{if(au.paused)p.start();else au.pause();});
    au.addEventListener('play',ui);au.addEventListener('pause',ui);
    au.addEventListener('ended',()=>{au.currentTime=0;ui();clearSpoken();const nx=players[i+1];
      if(nx){nx.start();if(follow)nx.box.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});}
      else{current=null;dockUI();}});
    au.addEventListener('timeupdate',()=>{const pc=au.duration?au.currentTime/au.duration*100:0;
      fill.style.width=pc+'%';bar.setAttribute('aria-valuenow',Math.round(pc));
      tm.textContent=fmt(au.currentTime)+' / '+(au.duration?fmt(au.duration):box.dataset.dur);
      if(current===p){dFill.style.width=pc+'%';dCur.textContent=fmt(au.currentTime);dBar.setAttribute('aria-valuenow',Math.round(pc));
        if(au.duration)dDur.textContent=fmt(au.duration);dPrev.disabled=players.indexOf(p)===0&&au.currentTime<=5;sync(p);
        if(ms&&ms.setPositionState&&au.duration)try{ms.setPositionState({duration:au.duration,playbackRate:au.playbackRate,position:Math.min(au.currentTime,au.duration)});}catch(e){}}});
    function seek(frac){if(!au.src)au.src=box.dataset.src;
      const go=()=>{au.currentTime=Math.min(.999,Math.max(0,frac))*au.duration;};
      if(au.duration)go();else au.addEventListener('loadedmetadata',go,{once:true}),au.load();}
    bar.addEventListener('click',e=>{const r=bar.getBoundingClientRect();seek((e.clientX-r.left)/r.width);});
    bar.addEventListener('keydown',e=>{if(!au.duration)return;
      if(e.key==='ArrowRight'){e.preventDefault();au.currentTime=Math.min(au.duration,au.currentTime+10);}
      if(e.key==='ArrowLeft'){e.preventDefault();au.currentTime=Math.max(0,au.currentTime-10);}});
    rate.addEventListener('click',()=>{ri=(ri+1)%rates.length;setRate(rates[ri]);});
    /* tocar un párrafo sincronizado mientras suena su capítulo salta a ese punto */
    p.marks.forEach(el=>el.addEventListener('click',e=>{
      if(current!==p||e.target.closest('a,button,summary,textarea'))return;
      au.currentTime=+el.dataset.at;if(au.paused)p.start();}));
  });
  /* escuchar todo */
  const total=players.reduce((s,p)=>{const [m,ss]=p.box.dataset.dur.split(':').map(Number);return s+m*60+ss;},0);
  const allBtn=document.getElementById('listenAll');
  if(allBtn){const t=allBtn.querySelector('.tot');if(t)t.textContent=Math.round(total/60)+' min';
  allBtn.addEventListener('click',()=>{follow=true;dFollow.setAttribute('aria-pressed','true');
    const p=current||players[0];p.box.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});p.start();});}
  /* barra fija */
  dPlay.addEventListener('click',()=>{if(!current)return;if(current.au.paused)current.start();else current.au.pause();});
  dock.querySelector('.d-prev').addEventListener('click',()=>{if(!current)return;
    if(current.au.currentTime>5){current.au.currentTime=0;return;}
    const i=players.indexOf(current);if(i>0){current.au.pause();players[i-1].au.currentTime=0;players[i-1].start();}});
  dock.querySelector('.d-next').addEventListener('click',()=>{if(!current)return;const i=players.indexOf(current);
    if(i<players.length-1){current.au.pause();current.au.currentTime=0;players[i+1].au.currentTime=0;players[i+1].start();
      if(follow)players[i+1].box.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});}});
  const skip=d=>{if(!current)return;const a=current.au;if(!a.duration)return;a.currentTime=Math.min(a.duration-.2,Math.max(0,a.currentTime+d));};
  dock.querySelector('.d-back').addEventListener('click',()=>skip(-15));
  dock.querySelector('.d-fwd').addEventListener('click',()=>skip(15));
  dRate.addEventListener('click',()=>{ri=(ri+1)%rates.length;setRate(rates[ri]);});
  /* barra de la barra fija: tocar o arrastrar para moverse dentro del capítulo */
  let dragging=false;
  const seekAt=x=>{if(!current||!current.au.duration)return;const r=dBar.getBoundingClientRect();
    const f=Math.min(1,Math.max(0,(x-r.left)/r.width));current.au.currentTime=f*current.au.duration;dFill.style.width=f*100+'%';};
  dBar.addEventListener('pointerdown',e=>{dragging=true;dBar.setPointerCapture(e.pointerId);seekAt(e.clientX);});
  dBar.addEventListener('pointermove',e=>{if(dragging)seekAt(e.clientX);});
  ['pointerup','pointercancel'].forEach(ev=>dBar.addEventListener(ev,()=>{dragging=false;}));
  dBar.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();skip(10);}if(e.key==='ArrowLeft'){e.preventDefault();skip(-10);}});
  dFollow.addEventListener('click',()=>{follow=!follow;dFollow.setAttribute('aria-pressed',follow);
    if(follow){userScrollUntil=0;if(lastSpoken)lastSpoken.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});}});
  dock.querySelector('.d-here').addEventListener('click',()=>{if(lastSpoken)lastSpoken.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
    else if(current)current.box.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});});
  dock.querySelector('.d-close').addEventListener('click',()=>{if(current){current.au.pause();}clearSpoken();current=null;dockUI();});
  document.addEventListener('keydown',e=>{if(e.key===' '&&current&&!e.target.closest('input,textarea,button,a,summary')){
    e.preventDefault();if(current.au.paused)current.start();else current.au.pause();}});

})();
