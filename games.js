/* =========================
   games.js  (FULL FILE, fixed)
   ========================= */

/* ---------- Small helpers / data ---------- */
const LETTER_ITEMS=[{emoji:"🍎",word:"Apple",letter:"A"},{emoji:"🏀",word:"Ball",letter:"B"},{emoji:"🐱",word:"Cat",letter:"C"},{emoji:"🐶",word:"Dog",letter:"D"},{emoji:"🥚",word:"Egg",letter:"E"},{emoji:"🐟",word:"Fish",letter:"F"},{emoji:"🍇",word:"Grapes",letter:"G"},{emoji:"🎩",word:"Hat",letter:"H"},{emoji:"🍦",word:"Ice Cream",letter:"I"},{emoji:"🧃",word:"Juice",letter:"J"},{emoji:"🪁",word:"Kite",letter:"K"},{emoji:"🦁",word:"Lion",letter:"L"},{emoji:"🌙",word:"Moon",letter:"M"},{emoji:"🪺",word:"Nest",letter:"N"},{emoji:"🍊",word:"Orange",letter:"O"},{emoji:"🍕",word:"Pizza",letter:"P"},{emoji:"👸",word:"Queen",letter:"Q"},{emoji:"🌈",word:"Rainbow",letter:"R"},{emoji:"☀️",word:"Sun",letter:"S"},{emoji:"🌳",word:"Tree",letter:"T"},{emoji:"☂️",word:"Umbrella",letter:"U"},{emoji:"🎻",word:"Violin",letter:"V"},{emoji:"🐳",word:"Whale",letter:"W"},{emoji:"🪀",word:"Yo-yo",letter:"Y"},{emoji:"🦓",word:"Zebra",letter:"Z"}];
const PICTURE_ITEMS=[{emoji:"🐱",name:"Cat"},{emoji:"🐶",name:"Dog"},{emoji:"🐰",name:"Rabbit"},{emoji:"🦊",name:"Fox"},{emoji:"🐵",name:"Monkey"},{emoji:"🦁",name:"Lion"},{emoji:"🐢",name:"Turtle"},{emoji:"🐸",name:"Frog"},{emoji:"🍎",name:"Apple"},{emoji:"🍌",name:"Banana"},{emoji:"🍇",name:"Grapes"},{emoji:"🍓",name:"Strawberry"}];

const rand = n => Math.floor(Math.random()*n);
function pick(arr,n){ const c=[...arr]; const out=[]; while(out.length<n&&c.length){ out.push(c.splice(rand(c.length),1)[0]); } return out; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a; }

/* Lazy DOM getters (avoid early undefined) */
const pr   = () => (window.promptEl || document.getElementById('prompt'));
const opts = () => (window.optionsEl || document.getElementById('options'));

/* ---------- Phonics (fixed correctness) ---------- */
window.nextPhonics = function(){
  const item = LETTER_ITEMS[rand(LETTER_ITEMS.length)];
  const target = item.letter;

  let picks = shuffle([...PICTURE_ITEMS]).slice(0,4);
  if(!picks.some(p=>p.name.toUpperCase().startsWith(target))){
    // ensure a correct choice exists
    const matchingEmoji = LETTER_ITEMS.find(x=>x.word===item.word)?.emoji || '⭐';
    picks[0] = {emoji: matchingEmoji, name: item.word};
  }
  const answer = picks.find(p=>p.name.toUpperCase().startsWith(target)) || picks[0];
  window.currentAnswer = answer.name;

  pr().innerHTML = `Which one starts with <strong>${target}</strong>?`;
  window.renderOptions(
    picks.map(p=>({label:p.emoji, sub:p.name, value:p.name})),
    val => window.correct(val, answer.name, val===answer.name)
  );
};

/* ---------- Letters ---------- */
window.nextLetters = function(){
  const item=LETTER_ITEMS[rand(LETTER_ITEMS.length)];
  window.currentAnswer=item.letter;
  pr().innerHTML=`Which letter starts <strong>${item.word}</strong>? ${item.emoji}`;
  const lettersPool='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const optsSet=new Set([item.letter]); while(optsSet.size<4){optsSet.add(lettersPool[rand(lettersPool.length)])}
  const options=shuffle([...optsSet]);
  window.renderOptions(options.map(l=>({label:l,sub:'Tap the letter',value:l})),
    val=>window.correct(val,`${item.word} → ${item.letter}`));
};

/* ---------- Numbers ---------- */
window.nextNumbers = function(){
  const count=rand(9)+1; window.currentAnswer=String(count);
  const symbol=['⭐','🔷','🔶','🟢','🟥','🟦'][rand(6)];
  const row=Array.from({length:count},()=>symbol).join(' ');
  pr().innerHTML=`How many? <span style="font-size:26px;display:block;margin-top:8px">${row}</span>`;
  const options=shuffle([count,rand(10)+1,rand(10)+1,rand(10)+1].map(n=>String(n)));
  window.renderOptions(options.map(n=>({label:n,sub:'Number',value:n})),
    val=>window.correct(val,`${count} ${symbol}`));
};

/* ---------- Picture Math ---------- */
window.nextMath = function(){
  const sets=[{icon:'🪙',name:'coin'},{icon:'🧸',name:'teddy'},{icon:'🍎',name:'apple'},{icon:'⭐',name:'star'}];
  const s=sets[rand(sets.length)];
  let a=rand(6)+2, b=rand(6)+1; const op = rand(2)?'+':'-'; if(op==='-'&&a<b){[a,b]=[b,a]}
  const ans=op==='+'?a+b:a-b; window.currentAnswer=String(ans);
  const rowA=Array.from({length:a},()=>s.icon).join(' '); const rowB=Array.from({length:b},()=>s.icon).join(' ');
  pr().innerHTML=`How many ${s.name}s? <div style="font-size:26px;margin-top:10px">${rowA} <strong style="margin:0 6px">${op}</strong> ${rowB}</div>`;
  const optsSet=new Set([ans]); while(optsSet.size<4){optsSet.add(Math.max(0,ans+(rand(5)-2)))}
  const options=shuffle([...optsSet]).map(n=>String(n));
  window.renderOptions(options.map(n=>({label:n,sub:'Answer',value:n})),
    val=>window.correct(val,`${a} ${op} ${b} = ${ans}`));
};

/* ---------- Patterns ---------- */
window.nextPatterns = function(){
  const symbols=['🐶','🐱','🦊','🐵','🐼','🐸','🍎','🍌','🍇','🍓'];
  const A=symbols[rand(symbols.length)],B=symbols[rand(symbols.length)];
  const type=rand(2)?'AB':'AABB';
  const seq = type==='AB'?[A,B,A,B,A]:[A,A,B,B,A];
  const answer=seq[seq.length-1]; window.currentAnswer=answer;
  const display=seq.slice(0,-1).join(' ')+' __';
  pr().innerHTML=`What comes next? <div style="font-size:26px;margin-top:8px">${display}</div>`;
  const set=new Set([answer]); while(set.size<4){ set.add(symbols[rand(symbols.length)]); }
  const options=shuffle([...set]);
  window.renderOptions(options.map(x=>({label:x,sub:'Next',value:x})),
    val=>window.correct(val,`${answer}`));
};

/* ---------- Missing Number ---------- */
window.nextMissing = function(){
  const start=rand(15)+1;
  const forward=rand(2)===1; const step=forward?1:-1;
  let seq=[start,start+step,start+2*step,start+3*step,start+4*step];
  const hole=rand(5); const ans=seq[hole]; seq[hole]='__';
  window.currentAnswer=String(ans);
  pr().innerHTML=`Fill the missing number: <strong>${seq.join(', ')}</strong>`;
  const set=new Set([ans]); while(set.size<4){ set.add(Math.max(0,Math.min(20, ans + (rand(5)-2)))); }
  const options=shuffle([...set]).map(n=>String(n));
  window.renderOptions(options.map(n=>({label:n,sub:'Number',value:n})),
    val=>window.correct(val, `${ans}`));
};

/* ---------- Shapes ---------- */
window.nextShapes = function(){
  const picks=pick([{emoji:'⚪',name:'Circle'},{emoji:'⬜',name:'Square'},{emoji:'🔺',name:'Triangle'},{emoji:'🟨',name:'Rectangle'}],4);
  const ans=picks[rand(picks.length)]; window.currentAnswer=ans.name;
  pr().innerHTML=`Pick the <strong>${ans.name}</strong>`;
  window.renderOptions(picks.map(p=>({label:p.emoji,sub:p.name,value:p.name})),
    val=>window.correct(val,`${ans.name}`));
};

/* ---------- Pictures ---------- */
window.nextPictures = function(){
  const picks=pick(PICTURE_ITEMS,4); const ans=picks[rand(picks.length)];
  window.currentAnswer=ans.name;
  pr().innerHTML=`Find: <strong>${ans.name}</strong>`;
  window.renderOptions(picks.map(p=>({label:p.emoji,sub:p.name,value:p.name})),
    val=>window.correct(val,`${ans.name}`));
};

/* ---------- LEGO Count ---------- */
window.nextLego = function(){
  const count=rand(5)+3; const row=Array.from({length:count},()=> '🧱').join(' ');
  window.currentAnswer=String(count);
  pr().innerHTML=`How many LEGO bricks? <div style="font-size:26px;margin-top:8px">${row}</div>`;
  const options=shuffle([count,count+1,Math.max(1,count-1),count+2]).map(n=>String(n));
  window.renderOptions(options.map(n=>({label:n,sub:'Count',value:n})),
    val=>window.correct(val,`${count} bricks`));
};

/* ---------- Shape Fit (drag + rotate) ---------- */
function drawShape(ctx,name,size,color,angle=0){
  ctx.save(); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.translate(ctx.canvas.width/2, ctx.canvas.height/2); ctx.rotate((angle||0)*Math.PI/180);
  ctx.strokeStyle=color; ctx.lineWidth=6;
  if(name==='Square'){ const s=size*1.6; ctx.strokeRect(-s/2,-s/2,s,s);}
  else if(name==='Rectangle'){ const w=size*2.2, h=size*1.2; ctx.strokeRect(-w/2,-h/2,w,h);}
  else if(name==='Triangle'){ const s=size*2; ctx.beginPath(); ctx.moveTo(0,-s/2); ctx.lineTo(-s/2,s/2); ctx.lineTo(s/2,s/2); ctx.closePath(); ctx.stroke();}
  else if(name==='Circle'){ ctx.beginPath(); ctx.arc(0,0,size*1.2,0,Math.PI*2); ctx.stroke(); }
  ctx.restore();
}
window.nextShapeFit = function(){
  document.getElementById('shapeFit').classList.remove('hidden');
  opts().classList.add('hidden');

  const shapes=['Triangle','Square','Rectangle','Circle'];
  const answer=shapes[rand(shapes.length)]; window.currentAnswer=answer;
  pr().innerHTML=`Make it fit: <strong>${answer}</strong>`;
  const sctx=document.getElementById('silhouette').getContext('2d');
  drawShape(sctx, answer, 90, '#0f172a');

  const pieces = document.getElementById('pieces'); pieces.innerHTML='';
  const pool = shuffle([answer, ...shuffle(shapes.filter(n=>n!==answer)).slice(0,2)]);
  pool.forEach(name=>{
    const w=document.createElement('div'); w.className='shape-card';
    const c=document.createElement('canvas'); c.width=110; c.height=110; w.appendChild(c);
    const r=document.createElement('div'); r.className='row';
    const rotL=document.createElement('button'); rotL.className='btn secondary'; rotL.textContent='↺'; rotL.style.padding='6px 10px';
    const rotR=document.createElement('button'); rotR.className='btn secondary'; rotR.textContent='↻'; rotR.style.padding='6px 10px';
    w.appendChild(r); r.appendChild(rotL); r.appendChild(rotR);
    pieces.appendChild(w);
    let angle=0; const ctx=c.getContext('2d'); drawShape(ctx, name, 42, '#2563eb', angle);
    rotL.onclick=()=>{ angle-=45; drawShape(ctx, name, 42, '#2563eb', angle); };
    rotR.onclick=()=>{ angle+=45; drawShape(ctx, name, 42, '#2563eb', angle); };
    w.draggable=true; w.addEventListener('dragstart',e=>{ e.dataTransfer.setData('text/plain', JSON.stringify({name,angle})); });
  });

  const dz = document.getElementById('dropzone');
  dz.ondragover = e=>{ e.preventDefault(); dz.style.borderColor='#2563eb'; };
  dz.ondragleave = ()=>{ dz.style.borderColor='#c7d5ff'; };
  dz.ondrop = e=>{
    e.preventDefault(); dz.style.borderColor='#c7d5ff';
    const data=JSON.parse(e.dataTransfer.getData('text/plain'));
    window.finishAnswer(data.name===answer, `Shape Fit ${answer}`);
  };

  window.startTimer(window.QUESTION_SECONDS);
};

/* ---------- Superhero Game (images come from Parent Controls roster) ---------- */
const HERO_FACTS = {
  'Iron Man':{powers:['powered armor','repulsor beams'],friends:['Captain America','Spider-Man'],enemies:['Thanos','Whiplash'],story:'A genius builds a red-and-gold suit that lets him fly and shoot beams.'},
  'Captain America':{powers:['vibranium shield','super soldier'],friends:['Iron Man','Black Widow'],enemies:['Red Skull','Hydra'],story:'A brave soldier with a star shield leads his friends with courage.'},
  'Hulk':{powers:['super strength','smash'],friends:['Thor','Black Widow'],enemies:['Abomination'],story:'When angry, he turns big and green and leaps far!'},
  'Thor':{powers:['hammer','lightning'],friends:['Hulk','Iron Man'],enemies:['Loki'],story:'A thunder god who swings a mighty hammer that calls lightning.'},
  'Spider-Man':{powers:['web-shooting','wall-crawling','spider-sense'],friends:['Iron Man'],enemies:['Green Goblin','Doctor Octopus'],story:'A friendly teen hero who swings between buildings on webs.'},
  'Black Widow':{powers:['spy skills','martial arts'],friends:['Hawkeye','Captain America'],enemies:['Taskmaster'],story:'A super spy who is quiet, fast, and very clever.'},
  'Batman':{powers:['gadgets','stealth','detective'],friends:['Robin'],enemies:['Joker','Two-Face','Poison Ivy','Harley Quinn'],story:'A dark knight who uses gadgets and detective skills to protect Gotham.'},
  'Robin':{powers:['acrobatics','gadgets'],friends:['Batman'],enemies:['Joker','Two-Face'],story:'A cheerful partner who flips and helps the dark knight.'},
  'Joker':{powers:['tricks','chaos'],friends:[],enemies:['Batman','Robin'],story:'A clown-faced villain who loves causing trouble in Gotham.'},
  'Two-Face':{powers:['luck coin','criminal mastermind'],friends:[],enemies:['Batman'],story:'A villain who flips a coin to decide what to do.'},
  'Poison Ivy':{powers:['plants','vines'],friends:['Harley Quinn'],enemies:['Batman'],story:'A green villain who controls plants and vines.'},
  'Harley Quinn':{powers:['acrobatics','trick weapons'],friends:['Poison Ivy','Joker'],enemies:['Batman'],story:'A playful villain with a big mallet and bright colors.'},
};

function getRoster(){
  const fromParent = (window.Parental && Parental.getSuperRoster) ? Parental.getSuperRoster() : [];
  return (fromParent||[]).map(c=>({ ...c, facts: HERO_FACTS[c.name] || null }));
}
function heroThumb(entry){
  return entry.img
    ? `<img src="${entry.img}" alt="${entry.name}" style="width:100%;height:130px;object-fit:cover;border-radius:12px;border:2px solid #e5e7f5">`
    : `<div style="width:100%;height:130px;display:flex;align-items:center;justify-content:center;border-radius:12px;border:2px solid #e5e7f5;background:#111827;color:#fff;font-weight:900">${entry.name.split(' ').map(x=>x[0]).join('')}</div>`;
}
function superheroQuestion(picks){
  const withFacts = picks.filter(p=>p.facts);
  if(withFacts.length){
    const target = withFacts[rand(withFacts.length)];
    const kind = rand(4);
    if(kind===0 && target.facts.powers?.length){
      const h = target.facts.powers[rand(target.facts.powers.length)];
      return {question:`Who uses <strong>${h}</strong>?`, answer:target.name};
    }
    if(kind===1 && target.facts.friends?.length){
      const f = target.facts.friends[rand(target.facts.friends.length)];
      return {question:`Who is friends with <strong>${f}</strong>?`, answer:target.name};
    }
    if(kind===2 && target.facts.enemies?.length){
      const en = target.facts.enemies[rand(target.facts.enemies.length)];
      return {question:`Who fights <strong>${en}</strong>?`, answer:target.name};
    }
    return {question:`Who fits this story: <em>${target.facts.story}</em>`, answer:target.name};
  }
  const t = picks[rand(picks.length)];
  return {question:`Find: <strong>${t.name}</strong>`, answer:t.name};
}
window.nextAvengers = function(){ // (renamed Superhero in UI)
  const roster = getRoster();
  const picks = (roster.length>=4) ? pick(roster,4)
              : (roster.length? roster : [{name:'Batman'},{name:'Spider-Man'},{name:'Joker'},{name:'Hulk'}]);
  const {question, answer} = superheroQuestion(picks);
  window.currentAnswer = answer;

  pr().innerHTML = question;
  const render = opts(); render.innerHTML='';
  picks.forEach((p,idx)=>{
    const b = document.createElement('button');
    b.className='opt';
    b.innerHTML = `${heroThumb(p)}<div class="sub">${p.name} ( ${idx+1} )</div>`;
    b.setAttribute('data-idx', String(idx+1));
    b.addEventListener('click', ()=> window.correct(p.name));
    render.appendChild(b);
  });
  document.getElementById('btn-next').disabled = true;
  (render.querySelector('.opt')||{}).focus?.();
  window.startTimer(window.QUESTION_SECONDS);
};

/* ---------- Ping Pong ---------- */
const pongCanvas = document.getElementById('pongCanvas');
const pongCtx    = pongCanvas.getContext('2d');
let pongLoop=null, ball=null, paddle=null;

function initPong(){ ball={x:pongCanvas.width/2,y:pongCanvas.height/2,r:10,vx:4,vy:3}; paddle={x:20,y:pongCanvas.height/2-50,w:16,h:100,speed:8}; }
function drawPong(){ pongCtx.clearRect(0,0,pongCanvas.width,pongCanvas.height); pongCtx.fillStyle='#13233a'; pongCtx.fillRect(pongCanvas.width/2-2,0,4,pongCanvas.height); pongCtx.fillStyle='#fcd34d'; pongCtx.beginPath(); pongCtx.arc(ball.x,ball.y,ball.r,0,Math.PI*2); pongCtx.fill(); pongCtx.fillStyle='#60a5fa'; pongCtx.fillRect(paddle.x,paddle.y,paddle.w,paddle.h); }
function updatePong(){
  ball.x+=ball.vx; ball.y+=ball.vy;
  if(ball.y-ball.r<0||ball.y+ball.r>pongCanvas.height){ ball.vy*=-1; }
  if(ball.x+ball.r>pongCanvas.width){ ball.vx*=-1; }
  if(ball.x-ball.r < paddle.x+paddle.w && ball.y>paddle.y && ball.y<paddle.y+paddle.h){
    ball.vx=Math.abs(ball.vx)+0.15;
    window.addScore?.(1); window.soundGood();
    const hit=(ball.y-(paddle.y+paddle.h/2))/(paddle.h/2); ball.vy=4*hit; ball.x=paddle.x+paddle.w+ball.r+1;
  }
  if(ball.x+ball.r<0){
    window.addScore?.(-2); window.resetStreak?.(); window.soundOops(); initPong();
  }
  drawPong();
}
function loopPong(){ updatePong(); pongLoop=requestAnimationFrame(loopPong); }
window.startPong = function(){
  if(window.Parental?.isGameLocked?.('pong')){ window.feedback('Not allowed 🔒','This game is locked by a parent.'); return; }
  if(!ball) initPong(); if(pongLoop) cancelAnimationFrame(pongLoop); loopPong();
};
function stopPong(){ if(pongLoop){ cancelAnimationFrame(pongLoop); pongLoop=null; } }
function resetPong(){ initPong(); drawPong(); }
function showPong(show){
  const wrap=document.getElementById('pongWrap');
  if(show){ wrap.classList.remove('hidden'); window.startPong(); } else { wrap.classList.add('hidden'); stopPong(); }
}
pongCanvas.addEventListener('mousemove', (e)=>{ const rect=pongCanvas.getBoundingClientRect(); const y=e.clientY-rect.top; if(paddle) paddle.y=Math.max(0,Math.min(pongCanvas.height-paddle.h,y-paddle.h/2)); });
document.getElementById('pongStart').addEventListener('click', window.startPong);
document.getElementById('pongPause').addEventListener('click', stopPong);
document.getElementById('pongReset').addEventListener('click', resetPong);

/* ---------- Maze (5 min timer) ---------- */
const mazeCanvas = document.getElementById('mazeCanvas');
const mctx = mazeCanvas.getContext('2d');
let maze=null, cellSize=24, rows=Math.floor(mazeCanvas.height/cellSize), cols=Math.floor(mazeCanvas.width/cellSize), player=null, goal=null;

function buildMaze(){ const grid=[...Array(rows)].map(()=>[...Array(cols)].map(()=>({v:false,w:[true,true,true,true]}))); function carve(r,c){ grid[r][c].v=true; const dirs=shuffle([[0,1],[1,0],[0,-1],[-1,0]]); for(const [dr,dc] of dirs){ const nr=r+dr,nc=c+dc; if(nr>=0&&nr<rows&&nc>=0&&nc<cols&&!grid[nr][nc].v){ if(dr===-1){grid[r][c].w[0]=false; grid[nr][nc].w[2]=false} if(dc===1){grid[r][c].w[1]=false; grid[nr][nc].w[3]=false} if(dr===1){grid[r][c].w[2]=false; grid[nr][nc].w[0]=false} if(dc===-1){grid[r][c].w[3]=false; grid[nr][nc].w[1]=false} carve(nr,nc); } } } carve(0,0); return grid; }
function drawMaze(){ mctx.clearRect(0,0,mazeCanvas.width,mazeCanvas.height); mctx.strokeStyle='#334155'; mctx.lineWidth=2; for(let r=0;r<rows;r++){ for(let c=0;c<cols;c++){ const x=c*cellSize,y=r*cellSize; const w=maze[r][c].w; if(w[0]){mctx.beginPath(); mctx.moveTo(x,y); mctx.lineTo(x+cellSize,y); mctx.stroke();} if(w[1]){mctx.beginPath(); mctx.moveTo(x+cellSize,y); mctx.lineTo(x+cellSize,y+cellSize); mctx.stroke();} if(w[2]){mctx.beginPath(); mctx.moveTo(x,y+cellSize); mctx.lineTo(x+cellSize,y+cellSize); mctx.stroke();} if(w[3]){mctx.beginPath(); mctx.moveTo(x,y); mctx.lineTo(x,y+cellSize); mctx.stroke();} } } mctx.fillStyle='#22c55e'; mctx.fillRect(goal.c*cellSize+6, goal.r*cellSize+6, cellSize-12, cellSize-12); mctx.fillStyle='#0b1220'; mctx.font='16px Inter'; mctx.fillText('⭐', goal.c*cellSize+cellSize/2-8, goal.r*cellSize+cellSize/2+6); mctx.fillStyle='#60a5fa'; mctx.beginPath(); mctx.arc(player.c*cellSize+cellSize/2, player.r*cellSize+cellSize/2, cellSize/3, 0, Math.PI*2); mctx.fill(); }
window.newMaze = function(){
  if(window.Parental?.isGameLocked?.('maze')){ window.feedback('Not allowed 🔒','This game is locked by a parent.'); return; }
  maze=buildMaze(); player={r:0,c:0}; goal={r:rows-1,c:cols-1}; window.mode='maze'; drawMaze(); window.startTimer(window.MAZE_SECONDS);
};
function resetPlayer(){ player={r:0,c:0}; drawMaze(); }
function canMove(r,c,dir){ const w=maze[r][c].w; if(dir==='up'&& !w[0]) return true; if(dir==='right'&& !w[1]) return true; if(dir==='down'&& !w[2]) return true; if(dir==='left'&& !w[3]) return true; return false; }
function movePlayer(dir){ const {r,c}=player; if(dir==='up'&&r>0&&canMove(r,c,'up')) player.r--; if(dir==='right'&&c<cols-1&&canMove(r,c,'right')) player.c++; if(dir==='down'&&r<rows-1&&canMove(r,c,'down')) player.r++; if(dir==='left'&&c>0&&canMove(r,c,'left')) player.c--; drawMaze(); if(player.r===goal.r && player.c===goal.c){ window.finishAnswer(true,'Maze'); window.stopTimer(); } }
document.addEventListener('keydown',e=>{ const wrap=document.getElementById('mazeWrap'); if(maze && !wrap.classList.contains('hidden')){ if(['ArrowUp','w','W'].includes(e.key)) movePlayer('up'); if(['ArrowRight','d','D'].includes(e.key)) movePlayer('right'); if(['ArrowDown','s','S'].includes(e.key)) movePlayer('down'); if(['ArrowLeft','a','A'].includes(e.key)) movePlayer('left'); } });
document.getElementById('mazeStart').addEventListener('click', window.newMaze);
document.getElementById('mazeReset').addEventListener('click', resetPlayer);
function showMaze(show){ const wrap=document.getElementById('mazeWrap'); if(show){ wrap.classList.remove('hidden'); window.newMaze(); } else { wrap.classList.add('hidden'); } }

/* ---------- Listening Game ---------- */
const LISTENING_STORY = {
  story: "One sunny day, Vihaan went to the park. He found a red ball near a big green tree. A friendly dog wanted to play. Vihaan threw the ball and the dog chased it happily. They played until it was time to go home.",
  questions: [
    {q: "What color was the ball?", options: ["Red","Blue","Yellow","Green"], answer: "Red"},
    {q: "Who played with Vihaan?", options: ["A dog","A cat","A bird","A rabbit"], answer: "A dog"},
    {q: "Where did Vihaan find the ball?", options: ["Under a tree","On a bench","Near the swing","By the pond"], answer: "Under a tree"}
  ]
};
function speak(text){ if('speechSynthesis' in window){ const u=new SpeechSynthesisUtterance(text); window.speechSynthesis.speak(u); } }
window.startListeningGame = function(){
  const ui=document.getElementById('listenUI');
  ui.classList.remove('hidden');
  opts().innerHTML=''; window.feedback('','');
  ui.innerHTML = `
    <div class="listen-story"><b>Listen to the story:</b><br>${LISTENING_STORY.story}</div>
    <div class="listen-btns">
      <button class="btn" id="btnPlayStory">🔊 Listen</button>
      <button class="btn" id="btnStartQs">Start Questions</button>
    </div>`;
  document.getElementById('btnPlayStory').onclick = ()=> speak(LISTENING_STORY.story);
  document.getElementById('btnStartQs').onclick  = ()=> askListeningQ(0, []);
  speak(LISTENING_STORY.story);
};
function askListeningQ(i, results){
  const ui=document.getElementById('listenUI');
  const q = LISTENING_STORY.questions[i];
  ui.innerHTML = `<div class="listen-story"><b>Question ${i+1}:</b> ${q.q}</div><div id="listenOpts"></div>`;
  const box=document.getElementById('listenOpts');
  q.options.forEach(opt=>{
    const b=document.createElement('button');
    b.className='btn secondary'; b.textContent=opt;
    b.onclick = ()=>{
      const ok = (opt===q.answer);
      if(ok){ window.soundGreat(); window.confetti(); } else { window.soundOops(); }
      const next = i+1;
      if(next<LISTENING_STORY.questions.length) askListeningQ(next, [...results, ok]);
      else {
        const score = [...results, ok].filter(Boolean).length;
        ui.innerHTML = `<div class="listen-story"><b>Done!</b> You got ${score} of 3 correct.<br><br><button class="btn" id="btnTryAgain">Try Again</button></div>`;
        document.getElementById('btnTryAgain').onclick = window.startListeningGame;
      }
    };
    box.appendChild(b);
  });
}
