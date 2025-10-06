(() => {
  /* ---------- Tiny util ---------- */
  const q = id => document.getElementById(id);
  const on = (el, ev, fn) => el && el.addEventListener(ev, fn);
  const rand = n => Math.floor(Math.random()*n);
  const pct = (a,b)=> b ? Math.round((a/b)*100) : 0;

  /* ---------- Global error banner ---------- */
  function installGlobalErrorTrap(){
    if (window.__trapInstalled) return;
    window.__trapInstalled = true;
    window.addEventListener('error', e => showFatal(`${e.message} @ ${e.filename}:${e.lineno}`));
    window.addEventListener('unhandledrejection', e => showFatal(`Promise error: ${e.reason}`));
  }
  function showFatal(msg){
    let bar = q('fatal-bar');
    if(!bar){
      bar = document.createElement('div');
      bar.id = 'fatal-bar';
      bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;background:#fee2e2;color:#7f1d1d;padding:10px 14px;font-weight:900;z-index:99999';
      document.body.appendChild(bar);
    }
    bar.textContent = `⚠️ Script error: ${String(msg)}`;
    console.error('Script error:', msg);
  }

  /* ---------- Sounds & Confetti ---------- */
  function beep(freq=880,dur=0.12,type='sine',vol=0.07){
    try{
      const ctx=new (window.AudioContext||window.webkitAudioContext)();
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type=type; o.frequency.value=freq; g.gain.value=vol;
      o.connect(g); g.connect(ctx.destination);
      o.start(); setTimeout(()=>{o.stop(); ctx.close()}, dur*1000);
    }catch{}
  }
  const soundGood = ()=>{ beep(660,0.11); setTimeout(()=>beep(880,0.11,'triangle'),130); };
  const soundGreat = ()=>{ beep(523,0.09,'square'); setTimeout(()=>beep(659,0.1,'square'),120); setTimeout(()=>beep(784,0.14,'square'),260); };
  const soundOops = ()=> beep(220,0.18,'sawtooth',0.08);
  function confetti(){
    const root = q('confetti'); if(!root) return;
    const colors = ['#f97316','#22c55e','#3b82f6','#eab308','#ef4444','#a78bfa','#14b8a6'];
    for(let i=0;i<48;i++){
      const d=document.createElement('div');
      d.className='confetti-bit';
      d.style.left=(Math.random()*100)+'%';
      d.style.top='-12px';
      d.style.background=colors[rand(colors.length)];
      d.style.animationDelay=(i*6)+'ms';
      d.style.width=(8+Math.random()*8)+'px';
      d.style.height=(12+Math.random()*14)+'px';
      root.appendChild(d);
      setTimeout(()=>d.remove(),1600);
    }
  }

  /* ---------- Public state ---------- */
  let mode = 'letters';
  let currentAnswer = null;
  let timerId = null, timeLeft = 60;
  let QUESTION_SECONDS = 60;
  const MAZE_SECONDS = 300;

  const stats = {
    score:0, correct:0, total:0, streak:0,
    bestStreak: Number(localStorage.getItem('kidGameBestStreak'))||0,
    high: Number(localStorage.getItem('kidGameHighScore'))||0
  };

  // Real DOM nodes (so games.js lines like `promptEl.innerHTML=...` work)
  let promptEl, optionsEl;

  /* ---------- UI helpers ---------- */
  function updateDashboard(){
    const s = stats;
    const set = (id, v)=>{ const n=q(id); if(n) n.textContent=v; };
    set('stat-score', s.score);
    set('stat-ct', `${s.correct} / ${s.total}`);
    set('stat-acc', `${pct(s.correct,s.total)}%`);
    set('stat-streak', s.streak);
    set('stat-beststreak', s.bestStreak);
    set('stat-high', s.high);
  }
  function feedback(title, sub){
    const f = q('feedback'); if(!f) return;
    f.innerHTML = `<span class="${title.includes('Oops')?'no':'ok'}">${title}</span>
      <span style="color:#64748b;font-weight:700">${sub?(' — '+sub):''}</span>`;
  }
  function pushChip(text){
    const host = q('recent'); if(!host) return;
    const chip=document.createElement('div'); chip.className='chip'; chip.textContent=text;
    host.prepend(chip);
    const all = host.querySelectorAll('.chip'); if(all.length>10) all[all.length-1].remove();
  }

  /* ---------- Timer ---------- */
  function startTimer(sec=QUESTION_SECONDS){
    timeLeft=sec; updateTimerUI(sec); stopTimer();
    timerId = setInterval(()=>{
      timeLeft--; updateTimerUI(sec);
      if(timeLeft<=0) timesUp();
    },1000);
  }
  function stopTimer(){ if(timerId){ clearInterval(timerId); timerId=null; } }
  function updateTimerUI(max){
    const bar = q('timerBar'), txt=q('timerText');
    if(!bar||!txt) return;
    const p = Math.max(0,Math.min(100,(timeLeft/max)*100));
    bar.style.width = p + '%';
    txt.textContent = Math.max(0,timeLeft)+'s';
  }
  function timesUp(){
    stopTimer();
    feedback("Time's up ⏰",'');
    const next = q('btn-next'); if(next) next.disabled = false;
    stats.total++; stats.score = Math.max(0, stats.score-1); stats.streak = 0;
    updateDashboard();
  }

  /* ---------- Render choices & scoring ---------- */
  function renderOptions(items, onPick){
    if(!optionsEl) return;
    optionsEl.innerHTML = '';
    items.forEach((o,idx)=>{
      const b=document.createElement('button');
      b.className='opt';
      const label = o.isHTML ? o.label : String(o.label);
      b.innerHTML = `${label}${o.sub?`<div class="sub">${o.sub} ( ${idx+1} )</div>`:''}`;
      b.setAttribute('data-idx', String(idx+1));
      b.addEventListener('click', ()=> onPick(o.value ?? String(o.label)));
      optionsEl.appendChild(b);
    });
    const n = q('btn-next'); if(n) n.disabled = true;
    const first = optionsEl.querySelector('.opt'); if(first) first.focus();
    startTimer(QUESTION_SECONDS);
  }

  function finishAnswer(ok, prettyText){
    if(!optionsEl) return;
    const opts=[...optionsEl.querySelectorAll('.opt')];
    if(ok){
      soundGood(); confetti();
      stats.score+=10; stats.correct++; stats.total++; stats.streak++;
      feedback('Great job! ✅', prettyText?`You chose ${prettyText}.`:'' );
      pushChip('✔ ' + (prettyText||''));
      opts.forEach(o=>o.classList.remove('wrong'));
    }else{
      stats.score=Math.max(0,stats.score-2); stats.total++; stats.streak=0;
      soundOops(); feedback('Oops, try again ✋', `Answer was ${currentAnswer}.`);
      opts.forEach(o=>{
        const t=(o.innerText||'').trim();
        if(t.includes(String(currentAnswer))) o.classList.add('right'); else o.classList.add('wrong');
      });
    }
    if(stats.streak>stats.bestStreak){ stats.bestStreak=stats.streak; localStorage.setItem('kidGameBestStreak', String(stats.bestStreak)); }
    if(stats.score>stats.high){ stats.high=stats.score; localStorage.setItem('kidGameHighScore', String(stats.high)); }
    updateDashboard();
    const n = q('btn-next'); if(n) n.disabled = false;
  }

  function correct(val, pretty, forcedOK){
    stopTimer();
    const ok = forcedOK ?? (String(val).toUpperCase()===String(currentAnswer).toUpperCase());
    finishAnswer(ok, pretty||val);
  }

  /* ---------- Mode switching ---------- */
  function setCurrentNav(id){
    document.querySelectorAll('.sidenav .nav button').forEach(b=>b.setAttribute('aria-current','false'));
    const btn=q('nav-'+id); if(btn) btn.setAttribute('aria-current','true');
  }

  function hideAllPanels(){
    ['shapeFit','avengerUploader','pongWrap','mazeWrap','listenUI'].forEach(id=>{
      const n=q(id); if(n) n.classList.add('hidden');
    });
  }

  function isLocked(game){
    try{
      return !!(window.Parental && typeof window.Parental.isGameLocked==='function' && window.Parental.isGameLocked(game));
    }catch{ return false; }
  }

  function switchMode(m){
    if (isLocked(m)) { feedback('Not allowed 🔒','This game is locked by a parent.'); return; }
    mode = m; setCurrentNav(m);
    feedback('','');
    if (promptEl) promptEl.textContent = 'Press ▶️ Start to play!';
    if (optionsEl) optionsEl.innerHTML = '';
    stopTimer();
    hideAllPanels();
  }

  function demoQuestion(){
    currentAnswer = 'APPLE';
    if (promptEl) promptEl.innerHTML = 'Which word spells <strong>APPLE</strong>?';
    renderOptions([
      {label:'APPLE', sub:'word', value:'APPLE'},
      {label:'APLE', sub:'word', value:'APLE'},
      {label:'APPEL', sub:'word', value:'APPEL'},
      {label:'APLPE', sub:'word', value:'APLPE'},
    ], v => correct(v,'APPLE'));
  }

  function step(){
    stopTimer();
    try{
      if      (mode==='letters'  && typeof window.nextLetters==='function')  window.nextLetters();
      else if (mode==='phonics'  && typeof window.nextPhonics==='function')  window.nextPhonics();
      else if (mode==='numbers'  && typeof window.nextNumbers==='function')  window.nextNumbers();
      else if (mode==='math'     && typeof window.nextMath==='function')     window.nextMath();
      else if (mode==='patterns' && typeof window.nextPatterns==='function') window.nextPatterns();
      else if (mode==='missing'  && typeof window.nextMissing==='function')  window.nextMissing();
      else if (mode==='shapes'   && typeof window.nextShapes==='function')   window.nextShapes();
      else if (mode==='shapefit' && typeof window.nextShapeFit==='function'){ q('shapeFit')?.classList.remove('hidden'); window.nextShapeFit(); }
      else if (mode==='pictures' && typeof window.nextPictures==='function') window.nextPictures();
      else if (mode==='lego'     && typeof window.nextLego==='function')     window.nextLego();
      else if (mode==='avengers' && typeof window.nextAvengers==='function') window.nextAvengers();
      else if (mode==='pong'){
        q('pongWrap')?.classList.remove('hidden');
        if (typeof window.startPong==='function') window.startPong();
      }
      else if (mode==='maze'){
        q('mazeWrap')?.classList.remove('hidden');
        if (typeof window.newMaze==='function') window.newMaze();
      }
      else if (mode==='listen'   && typeof window.startListeningGame==='function') window.startListeningGame();
      else {
        demoQuestion();
      }
    }catch(err){
      console.error(err);
      showFatal(err && err.message ? err.message : err);
      demoQuestion();
    }
  }

  function startGame(){
    if (isLocked(mode)) { feedback('Not allowed 🔒','This game is locked by a parent.'); return; }
    stats.score=0; stats.correct=0; stats.total=0; stats.streak=0;
    feedback('',''); if (promptEl) promptEl.textContent='Ready… Go!';
    step(); updateDashboard();
  }
  function restartGame(){ startGame(); }

  /* ---------- Boot once DOM is ready ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    installGlobalErrorTrap();

    // set real element refs and also expose for games.js
    promptEl = q('prompt');
    optionsEl = q('options');
    window.promptEl = promptEl;
    window.optionsEl = optionsEl;

    // nav buttons
    [
      'letters','phonics','numbers','math','patterns','missing','shapes','shapefit',
      'pictures','lego','avengers','pong','maze','listen'
    ].forEach(id=>{
      on(q('nav-'+id), 'click', ()=> switchMode(id));
    });

    // control buttons
    on(q('btn-start'),   'click', startGame);
    on(q('btn-restart'), 'click', restartGame);
    on(q('btn-next'),    'click', ()=>{ feedback('',''); step(); });
    on(q('btn-reset'),   'click', ()=>{
      if(confirm('Reset all records?')){
        localStorage.removeItem('kidGameHighScore');
        localStorage.removeItem('kidGameBestStreak');
        stats.score=0; stats.correct=0; stats.total=0; stats.streak=0; stats.bestStreak=0; stats.high=0;
        updateDashboard(); feedback('All stats reset ✅','');
      }
    });

    // keyboard shortcuts
    document.addEventListener('keydown',e=>{
      if(['1','2','3','4'].includes(e.key)){
        const btn=optionsEl?.querySelector(`.opt[data-idx="${e.key}"]`); if(btn) btn.click();
      }
      if(/^[a-zA-Z]$/.test(e.key) && (mode==='letters')){
        correct(e.key.toUpperCase(), e.key.toUpperCase());
      }
      if(e.key==='Enter'){ const n=q('btn-next'); if(n && !n.disabled) n.click(); }
    });

    updateDashboard();
    setCurrentNav('letters');
    console.log('%cCore boot OK','color:#16a34a;font-weight:900');
  });

  /* ---------- Expose to games.js / parental.js ---------- */
  Object.defineProperties(window, {
    mode: { get(){return mode;}, set(v){mode=v;} },
    currentAnswer: { get(){return currentAnswer;}, set(v){currentAnswer=v;} }
  });

  window.renderOptions = renderOptions;
  window.correct = correct;
  window.finishAnswer = finishAnswer;
  window.startTimer = startTimer;
  window.stopTimer = stopTimer;
  window.updateDashboard = updateDashboard;
  window.feedback = feedback;
  window.soundGood = soundGood;
  window.soundGreat = soundGreat;
  window.soundOops = soundOops;
  window.confetti = confetti;
  window.MAZE_SECONDS = MAZE_SECONDS;
  window.QUESTION_SECONDS = QUESTION_SECONDS;
})();
// Add below the other window.* exports in core.js
window.addScore = (delta=0) => { 
  try { 
    // internal stats is in closure; mutate via known effects
    // positive adds points, negative subtracts (no floor below 0)
    const before = stats.score;
    stats.score = Math.max(0, stats.score + Number(delta||0));
    updateDashboard();
  } catch {}
};
window.resetStreak = () => { try { stats.streak = 0; updateDashboard(); } catch {} };
