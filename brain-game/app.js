(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BrainGame = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const SETTINGS = {easy:{duration:75,pairs:4,max:10,multiplier:1},normal:{duration:60,pairs:6,max:20,multiplier:1.5},hard:{duration:45,pairs:8,max:50,multiplier:2}};
  const COLORS = [{name:'قرمز',value:'#fb7185'},{name:'آبی',value:'#60a5fa'},{name:'سبز',value:'#4ade80'},{name:'زرد',value:'#facc15'}];
  const shuffle = (items, random=Math.random) => items.map(value=>({value,sort:random()})).sort((a,b)=>a.sort-b.sort).map(x=>x.value);
  function calculateScore(correct, streak=0, difficulty='normal') { return correct ? Math.round(100 * SETTINGS[difficulty].multiplier * (1 + Math.min(streak,10)*.1)) : 0; }
  function generateQuestion(difficulty='normal', random=Math.random) {
    const max=SETTINGS[difficulty].max, ops=['+','−','×'], op=ops[Math.floor(random()*ops.length)]; let a=1+Math.floor(random()*max), b=1+Math.floor(random()*max);
    if(op==='−'&&b>a)[a,b]=[b,a]; if(op==='×'){a=1+Math.floor(random()*Math.min(max,12));b=1+Math.floor(random()*10);}
    const answer=op==='+'?a+b:op==='−'?a-b:a*b; const wrong=new Set(); let attempts=0; while(wrong.size<3){let n=Math.max(0,answer+Math.floor(random()*11)-5);if(n===answer||wrong.has(n))n=answer+attempts+1;wrong.add(n);attempts++;}
    return {text:`${a} ${op} ${b}`,answer,choices:shuffle([answer,...wrong],random)};
  }
  function createCardPairs(count=6, random=Math.random){const icons=['🍉','🚀','🎸','🌙','🦊','💎','🌵','🎯'];return shuffle(icons.slice(0,count).flatMap((icon,i)=>[{id:`${i}a`,pair:i,icon},{id:`${i}b`,pair:i,icon}]),random);}
  function readRecord(storage){const value=Number(storage && storage.getItem('brainGameRecord'));return Number.isFinite(value)&&value>0?value:0;}
  function isTimeUp(remaining){return remaining<=0;}

  class GameController {
    constructor(doc=document, storage=localStorage){this.doc=doc;this.storage=storage;this.record=readRecord(storage);this.sound=storage.getItem('brainGameSound')!=='off';this.timer=null;this.locked=false;this.bind();this.updateRecord();this.updateSound();}
    bind(){const $=id=>this.doc.getElementById(id);this.$=$;$('start-button').onclick=()=>this.start();$('restart-button').onclick=()=>this.start();$('home-button').onclick=()=>this.show('start-screen');$('pause-button').onclick=()=>this.pause();$('resume-button').onclick=()=>this.resume();$('sound-toggle').onclick=()=>this.toggleSound();this.doc.querySelectorAll('[name=difficulty]').forEach(x=>x.onchange=()=>this.storage.setItem('brainGameDifficulty',x.value));const saved=this.storage.getItem('brainGameDifficulty');if(saved&&this.doc.querySelector(`[name=difficulty][value=${saved}]`))this.doc.querySelector(`[name=difficulty][value=${saved}]`).checked=true;this.doc.addEventListener('keydown',e=>{if(e.key==='Enter'&&$('start-screen').classList.contains('active'))this.start();if(e.key==='Escape'&&$('game-screen').classList.contains('active'))this.pause();});}
    show(id){this.doc.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===id));}
    start(){clearInterval(this.timer);this.difficulty=this.doc.querySelector('[name=difficulty]:checked').value;this.total=SETTINGS[this.difficulty].duration;this.remaining=this.total;this.score=0;this.streak=0;this.bestStreak=0;this.correct=0;this.paused=false;this.show('game-screen');this.renderStats();this.tickView();this.nextRound();this.timer=setInterval(()=>this.tick(),1000);}
    tick(){if(this.paused)return;this.remaining--;this.tickView();if(isTimeUp(this.remaining))this.finish();}
    tickView(){this.$('timer-text').textContent=`${this.remaining.toLocaleString('fa-IR')} ثانیه`;this.$('timer-bar').style.width=`${Math.max(0,this.remaining/this.total*100)}%`;}
    nextRound(){this.locked=false;this.$('feedback').textContent='';const types=['memory','math','color'];this.render(types[Math.floor(Math.random()*types.length)]);}
    render(type){if(type==='memory')this.renderMemory();else if(type==='math')this.renderMath();else this.renderColor();}
    renderMath(){const q=generateQuestion(this.difficulty);this.$('game-area').innerHTML=`<div><p class="eyebrow">محاسبات سریع</p><h2>پاسخ درست را انتخاب کن</h2><div class="question" dir="ltr">${q.text} = ؟</div><div class="answers">${q.choices.map(x=>`<button class="answer" data-value="${x}">${x.toLocaleString('fa-IR')}</button>`).join('')}</div></div>`;this.$('game-area').querySelectorAll('button').forEach(b=>b.onclick=()=>this.answer(Number(b.dataset.value)===q.answer));this.focusFirst();}
    renderColor(){const word=COLORS[Math.floor(Math.random()*COLORS.length)];let ink=COLORS[Math.floor(Math.random()*COLORS.length)];while(ink===word)ink=COLORS[Math.floor(Math.random()*COLORS.length)];this.$('game-area').innerHTML=`<div><p class="eyebrow">تشخیص رنگ</p><h2>رنگ نوشته چیست؟ (نه معنای کلمه)</h2><div class="color-word" style="color:${ink.value}">${word.name}</div><div class="answers">${shuffle(COLORS).map(c=>`<button class="color-answer" data-name="${c.name}">${c.name}</button>`).join('')}</div></div>`;this.$('game-area').querySelectorAll('button').forEach(b=>b.onclick=()=>this.answer(b.dataset.name===ink.name));this.focusFirst();}
    renderMemory(){const cards=createCardPairs(SETTINGS[this.difficulty].pairs);this.flipped=[];this.matched=0;this.$('game-area').innerHTML=`<div><p class="eyebrow">حافظهٔ کارتی</p><h2>جفت‌ها را پیدا کن</h2><div class="cards">${cards.map(c=>`<button class="memory-card" aria-label="کارت بسته" data-pair="${c.pair}">${c.icon}</button>`).join('')}</div></div>`;this.$('game-area').querySelectorAll('.memory-card').forEach(card=>card.onclick=()=>this.flip(card));this.focusFirst();}
    flip(card){if(this.locked||card.classList.contains('flipped')||card.classList.contains('matched')||this.flipped.length===2)return;card.classList.add('flipped');card.setAttribute('aria-label',`کارت ${card.textContent}`);this.flipped.push(card);if(this.flipped.length===2){this.locked=true;const [a,b]=this.flipped;if(a.dataset.pair===b.dataset.pair){a.classList.add('matched');b.classList.add('matched');this.matched++;this.flipped=[];this.locked=false;if(this.matched===SETTINGS[this.difficulty].pairs)this.answer(true);}else setTimeout(()=>{a.classList.remove('flipped');b.classList.remove('flipped');this.flipped=[];this.locked=false;a.focus();},500);}}
    answer(correct){if(this.locked)return;this.locked=true;this.$('game-area').querySelectorAll('button').forEach(b=>b.disabled=true);if(correct){const gained=calculateScore(true,this.streak,this.difficulty);this.score+=gained;this.streak++;this.correct++;this.bestStreak=Math.max(this.bestStreak,this.streak);this.feedback(`درست! +${gained.toLocaleString('fa-IR')}`,true);}else{this.streak=0;this.feedback('اشتباه بود؛ مرحلهٔ بعد!',false);}this.renderStats();setTimeout(()=>{if(this.remaining>0&&!this.paused)this.nextRound();},650);}
    feedback(text,good){this.$('feedback').textContent=text;const area=this.$('game-area');area.classList.remove('feedback-good','feedback-bad');void area.offsetWidth;area.classList.add(good?'feedback-good':'feedback-bad');if(this.sound){const C=window.AudioContext||window.webkitAudioContext;if(C){const ctx=new C(),osc=ctx.createOscillator();osc.frequency.value=good?660:180;osc.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.08);}}}
    renderStats(){this.$('score').textContent=this.score.toLocaleString('fa-IR');this.$('streak').textContent=`🔥 ${this.streak.toLocaleString('fa-IR')}`;}
    pause(){if(this.paused)return;this.paused=true;this.$('pause-dialog').hidden=false;this.$('resume-button').focus();}
    resume(){this.paused=false;this.$('pause-dialog').hidden=true;this.$('pause-button').focus();}
    finish(){clearInterval(this.timer);const fresh=this.score>this.record;if(fresh){this.record=this.score;this.storage.setItem('brainGameRecord',String(this.record));}this.updateRecord();this.$('final-score').textContent=this.score.toLocaleString('fa-IR');this.$('best-streak').textContent=this.bestStreak.toLocaleString('fa-IR');this.$('correct-count').textContent=this.correct.toLocaleString('fa-IR');this.$('new-record').hidden=!fresh;this.show('result-screen');this.$('restart-button').focus();}
    updateRecord(){this.doc.querySelectorAll('[data-record]').forEach(x=>x.textContent=this.record.toLocaleString('fa-IR'));}
    toggleSound(){this.sound=!this.sound;this.storage.setItem('brainGameSound',this.sound?'on':'off');this.updateSound();}
    updateSound(){const b=this.$('sound-toggle');b.textContent=this.sound?'🔊':'🔇';b.setAttribute('aria-pressed',String(this.sound));b.setAttribute('aria-label',this.sound?'قطع صدا':'فعال کردن صدا');}
    focusFirst(){const b=this.$('game-area').querySelector('button');if(b)b.focus();}
  }
  if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>new GameController());
  return {SETTINGS,calculateScore,generateQuestion,createCardPairs,readRecord,isTimeUp,GameController};
});
