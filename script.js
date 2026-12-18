'use strict';
const $=selector=>document.querySelector(selector);
const main=$('main'), dialog=$('dialog'), key='bloom.serology.1', intervals=[1,3,7,14,30];
const topics=[...new Set(questions.map(q=>q.topic))];
const paths={
 home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
 mark:'M6 3H18V21L12 17L6 21Z',
 chart:'M4 20V11M12 20V4M20 20V8',
 moon:'M21 13A9 9 0 1 1 11 3A7 7 0 0 0 21 13Z',
 sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
 gear:'M10 2H14L15 5L17 6L20 6L22 10L20 12L22 15L20 18L17 18L15 19L14 22H10L9 19L7 18L4 18L2 14L4 12L2 9L4 6L7 6L9 5Z M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
 arrow:'M4 12H20M14 6L20 12L14 18',right:'M9 6L15 12L9 18',
 flame:'M12 22C3 22 2 13 7 7Q7 11 10 11Q14 8 12 2C22 8 24 22 12 22ZM12 22Q6 19 13 14Q18 20 12 22Z',
 target:'M21 12A9 9 0 1 1 12 3M17 12A5 5 0 1 1 12 7M12 12L21 3M17 7V3M17 7H21',
 cap:'M2 9L12 4L22 9L12 14ZM6 12V17Q12 21 18 17V12M22 9V16',
 clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',
 edit:'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',
 spark:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2V8M16 5H22',
 shuffle:'M3 6H6C11 6 13 18 18 18H22L19 15M22 18L19 21M3 18H6Q8 18 10 15M14 9Q16 6 18 6H22L19 3M22 6L19 9',
 exam:'M8 5H5V22H19V5H16M9 3H15V7H9ZM9 12H15M9 16H13',
 retry:'M3 4V10H9M3 10A9 9 0 1 1 4 17',
 grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 close:'M6 6L18 18M6 18L18 6',check:'M4 12L10 18L20 6'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="'+paths[name]+'"/></svg>'}
function tool(action,image,name,on=false){return '<button class="tool '+(on?'on':'')+'" data-act="'+action+'" title="'+name+'" aria-label="'+name+'">'+icon(image)+'</button>'}
const modes=['Smart Review','Practice Mode','Mock Exam','Mistakes Review','Bookmarks','Topic Review'];
const symbols=['spark','shuffle','exam','retry','mark','grid'];
const descriptions=['Focus on due and weak questions','Shuffle all 500 questions','Test yourself with an optional timer','Try missed questions again','Revisit your saved questions','Choose a topic to study'];
const tabs=['Dashboard','Study','Bookmarks','Activity'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fresh=()=>({version:1,goal:20,theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',marks:[],stats:{},history:[],session:null});
let state=fresh(),page=0,sessionView=false,results=null,noticeTimer;
try{state=JSON.parse(localStorage.getItem(key))||state}catch{}
function toast(message){$('#notice').textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',3200)}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{toast('Storage unavailable. Export progress before closing.')}}
function day(time=Date.now()){let d=new Date(time);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
const pct=(a,b)=>b?Math.round(a/b*100):0;
const duration=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const all=questions.map(q=>q.id);
const missed=()=>all.filter(id=>state.stats[id]?.misses);
const due=()=>all.filter(id=>state.stats[id]?.due<=day());
function shuffle(items){
 let a=items.slice();
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function smart(){
 const priority=id=>{
 const s=state.stats[id];
 return s?100+day()-s.due+s.misses*3+(5-s.level):0
 };
 return shuffle([...due(),...all.filter(i=>!state.stats[i])]).sort((a,b)=>priority(b)-priority(a))
}
function appearance(){
 document.documentElement.dataset.theme=state.theme;
 $('#controls').innerHTML=tool('theme',state.theme==='dark'?'sun':'moon','Switch theme')+tool('settings','gear','Settings')
}
function theme(){
 const r=$('[data-act=theme]').getBoundingClientRect();
 const change=()=>{state.theme=state.theme==='dark'?'light':'dark';appearance();save();$('[data-act=theme]').focus()};
 if(!document.startViewTransition||reduced.matches)return change();
 document.documentElement.style.setProperty('--origin',(r.x+r.width/2)+'px '+(r.y+r.height/2)+'px');
 document.startViewTransition(change)
}
$('nav').innerHTML='<i></i>'+tabs.map((x,i)=>'<button data-go="'+i+'">'+icon(['home','book','mark','chart'][i])+x+'</button>').join('');
function nav(){
 const b=$('nav [data-go="'+page+'"]');
 document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-current',x===b?'page':'false'));
 $('nav i').style.cssText='width:'+b.offsetWidth+'px;transform:translateX('+b.offsetLeft+'px)'
}
window.addEventListener('resize',nav);document.fonts.ready.then(nav);
function show(html){
 main.innerHTML=html;nav();main.focus({preventScroll:true});window.scrollTo(0,0)
}
function modal(title,html,trigger=document.activeElement){
 const r=trigger?.getBoundingClientRect();
 dialog.innerHTML='<div class="between"><h2 id="dialogTitle">'+title+'</h2>'+tool('close','close','Close')+'</div>'+html;
 dialog.showModal();
 const box=dialog.getBoundingClientRect();
 dialog.style.transformOrigin=(r.x+r.width/2-box.x)+'px '+(r.y+r.height/2-box.y)+'px';
 if(!reduced.matches)dialog.animate([{opacity:0,scale:'.88'},{opacity:1,scale:'1'}],{duration:210,easing:'ease-out'})
}
const button=(act,label,cls='primary')=>'<button class="'+cls+'" data-act="'+act+'">'+label+'</button>';
function metrics(){
 const stats=Object.values(state.stats),total=stats.reduce((a,x)=>a+x.count,0),wrong=stats.reduce((a,x)=>a+x.misses,0);
 const days=new Set(state.history.map(h=>day(h.time)));
 let n=0,d=day();if(!days.has(d))d--;while(days.has(d--))n++;
 return '<section class="stats">'+[
 ['flame','Study streak',n+' <small>day'+(n===1?'':'s')+'</small>',3],
 ['target','Overall accuracy',pct(total-wrong,total)+'%',2],
 ['cap','Mastered',stats.filter(x=>x.level===5).length+' <small>/ 500</small>',1],
 ['clock','Due for review',due().length,0]
 ].map(([image,label,value,c])=>'<div class="panel row">'+badge(image,c)+'<div>'+label+'<strong>'+value+'</strong></div></div>').join('')+'</section>'
}
const badge=(name,i)=>'<span class="badge c'+i+'">'+icon(name)+'</span>';
function cards(){
 return '<div class="modes">'+modes.map((m,i)=>'<button class="panel row mode" data-mode="'+i+'">'+badge(symbols[i],i)+'<span><b>'+m+'</b><small>'+descriptions[i]+'</small></span>'+icon('right')+'</button>').join('')+'</div>'
}
function hero(){
 const count=state.history.filter(h=>day(h.time)===day()).length;
 const percent=Math.min(100,pct(count,state.goal));
 return '<section class="top"><div class="hero panel"><div class="copy"><div class="eyebrow">'+icon('book')+' Immunology &amp; Serology</div><h1>Welcome back!</h1><p>'+(state.session?'Pick up where you left off in '+modes[state.session.mode]+'.':'Little by little, you’re building lasting knowledge.')+'</p>'+button('continue','Continue Studying '+icon('arrow'))+'</div>'+$('#art').innerHTML+'</div><div class="panel goal"><div class="between"><h2>Daily goal</h2>'+tool('goal','edit','Edit daily goal')+'</div><div class="ring" style="--p:'+percent+'%"><div><strong>'+percent+'%</strong><small>complete</small></div></div><div><b>'+count+' / '+state.goal+'</b> questions</div></div></section>'
}
function recent(limit){
 const groups=new Map();
 for(let h of state.history.slice().reverse()){
 let k=day(h.time)+'/'+h.sid;
 if(!groups.has(k))groups.set(k,{...h,n:0,right:0});
 let g=groups.get(k);g.n++;g.right+=Number(h.ok)
 }
 return '<div class="panel list">'+([...groups.values()].slice(0,limit).map(g=>'<div class="row item">'+badge(symbols[g.mode],g.mode)+'<div><b>'+modes[g.mode]+'</b><small>'+new Date(g.time).toLocaleString()+'</small></div><span class="push">'+g.right+' / '+g.n+' correct</span></div>').join('')||'<p>Your study activity will appear here after your first answer.</p>')+'</div>'
}
function browse(i=page){
 sessionView=false;results=null;page=i;
 if(!i)return show(hero()+metrics()+'<h2>Study modes</h2>'+cards()+'<div class="between heading"><h2>Recent activity</h2><button data-go="3">View all '+icon('right')+'</button></div>'+recent(3));
 if(i===1)return show('<h1>Study</h1><p>Immunology & Serology · 500 questions</p>'+(state.session?button('continue','Resume '+modes[state.session.mode]):'')+'<h2>Study modes</h2>'+cards()+'<h2>Topics</h2>'+topicList());
 if(i===2)return show('<div class="between"><h1>Bookmarks</h1>'+(state.marks.length?button('saved','Study saved'):'')+'</div><div class="panel list">'+(state.marks.map(id=>'<div class="row item"><div><small>'+questions[id].topic+'</small>'+questions[id].prompt+'</div><span class="push">'+tool('remove'+id,'mark','Remove bookmark',true)+'</span></div>').join('')||'<p>Use the bookmark on a question to save it here.</p>')+'</div>');
 show('<h1>Activity</h1>'+metrics()+'<h2>Performance by topic</h2>'+topicList()+'<h2>Study history</h2>'+recent(Infinity))
}
function topicList(){
 return '<div class="panel list">'+topics.map((t,i)=>{
 let ids=all.filter(id=>questions[id].topic===t),h=state.history.filter(x=>questions[x.id].topic===t);
 return '<button class="row item" data-topic="'+i+'">'+t+'<small class="push">'+(page===3?(h.length?pct(h.filter(x=>x.ok).length,h.length)+'% correct':'Unstudied'):ids.length+' questions')+'</small>'+icon('right')+'</button>'
 }).join('')+'</div>'
}
function pool(mode,t){
 return [smart,()=>shuffle(all),()=>shuffle(all),()=>shuffle(missed()),()=>shuffle(state.marks),()=>shuffle(all.filter(id=>questions[id].topic===topics[t]))][mode]()
}
let pending;
function setup(mode,t){
 if(mode===5&&t===undefined)return modal('Topic Review',topicList());
 const ids=pool(mode,t);
 if(!ids.length)return modal(modes[mode],'<p>'+({0:'All reviews are up to date. Come back when a question is due or choose Practice Mode.',3:'No missed questions yet. Incorrect answers will appear here.',4:'Bookmark a question during study to save it here.'})[mode]+'</p>'+button('close','Got it'));
 const exam=mode===2;
 pending={mode,t,ids};
 const sizes=exam?[10,25,50,100,500]:[...new Set([10,20,25,50,100,ids.length].filter(n=>n<=ids.length))];
 modal(topics[t]||modes[mode],'<p>'+descriptions[mode]+'. '+(exam?'Answers are revealed after submission. A timer keeps running if you leave.':'Missed questions return after 3–5 others, adding practice if needed. Smaller saved or mistake sets may repeat sooner.')+'</p><label>Questions<select id="size">'+sizes.map(n=>'<option '+(n===20?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+(exam?'<label class="between">Timer <input type="checkbox" id="timer" role="switch"></label><label hidden id="mins">Minutes<input id="minutes" type="number" min="1" max="720" value="15"></label>':'')+(state.session?'<p>Starting replaces your unfinished '+modes[state.session.mode]+'. Recorded progress stays saved.</p>'+button('continue','Resume current session','secondary'):'')+button('start',state.session?'Replace and start':'Start session'))
}
function start(mode,ids,minutes=0){
 const now=Date.now();
 state.session={sid:now,mode,queue:ids,log:[],order:shuffle([0,1,2,3]),picked:null,deadline:minutes?now+60000*minutes:0,elapsed:0,since:now};
 page=1;save();card()
}
function pause(){
 const s=state.session;
 if(s?.since&&sessionView){s.elapsed+=Math.max(0,Date.now()-s.since);s.since=0;save()}
}
function resume(){
 dialog.close();
 if(!state.session){
 const ids=smart();
 return ids.length?start(0,ids.slice(0,state.goal)):setup(0)
 }
 state.session.since=Date.now();page=1;save();card()
}
const letters='ABCD';
function feedback(q,pick,order){
 const x=state.stats[q.id];
 const progress=x?'<small>Mastery '+x.level+'/5 · '+x.accuracy+'% accuracy · '+x.streak+' consecutive correct · Due '+(x.due<=day()?'now':new Date(x.due*86400000).toLocaleDateString(undefined,{timeZone:'UTC'}))+'</small>':'';
 return '<div class="feedback"><h3 class="'+(pick===q.answer?'good':'bad')+'">'+(pick===null?'Unanswered':pick===q.answer?'Correct!':'Incorrect')+' · Answer '+letters[order.indexOf(q.answer)]+'</h3>'+order.map((v,i)=>'<p><b>'+letters[i]+(pick===v?' · Your choice':'')+(q.answer===v?' · Correct':'')+'</b> '+q.explanations[v]+'</p>').join('')+'<small>'+q.source+'</small>'+progress+'</div>'
}
function card(){
 sessionView=true;
 const s=state.session,q=questions[s.queue[0]],done=s.picked!==null,exam=s.mode===2,n=s.log.length+Number(!done),total=s.log.length+s.queue.length-Number(done);
 const bookmarked=state.marks.includes(q.id);
 show('<section class="session"><div class="between"><b>'+modes[s.mode]+'</b><span id="time"></span>'+button('exit','Save & exit','secondary')+'</div><div class="between"><span>Question '+n+' of '+total+'</span>'+(exam?button('submit','Submit exam','link'):button('end','End session','link'))+'</div><progress max="'+total+'" value="'+s.log.length+'"></progress><article class="panel"><div class="between"><small>'+q.topic+' · '+q.difficulty+'</small>'+tool('bookmark','mark',bookmarked?'Remove bookmark':'Bookmark question',bookmarked)+'</div><h2>'+q.prompt+'</h2>'+s.order.map((v,i)=>{
 const mark=done&&!exam?(v===q.answer?'good':v===s.picked?'bad':''):done&&v===s.picked?'chosen':'';
 return '<button class="option row '+mark+'" data-choice="'+i+'" '+(done?'disabled':'')+'><b>'+letters[i]+'</b>'+q.options[v]+(mark?icon(mark==='bad'?'close':'check'):'')+'</button>'
 }).join('')+'<div class="between footer"><small>'+(done?'Enter to continue':'A–D to answer')+'</small>'+(done?button('next',(s.queue.length===1?'Finish':'Next Question')+' '+icon('arrow')):'')+'</div>'+(done&&!exam?feedback(q,s.picked,s.order):'')+'</article></section>');
 if(done)$('[data-act=next]').focus({preventScroll:true});
 tick()
}
function record(s,id,ok){
 const x=state.stats[id]??={count:0,misses:0,level:0,streak:0};
 x.count++;x.misses+=Number(!ok);x.streak=ok?x.streak+1:0;
 x.level=Math.min(5,x.streak);x.accuracy=pct(x.count-x.misses,x.count);
 x.due=day()+(ok?intervals[x.level-1]:0);
 state.history.push({id,ok,mode:s.mode,sid:s.sid,time:Date.now()})
}
function answer(i){
 const s=state.session;
 if(!s||s.picked!==null||expired())return;
 const id=s.queue[0],pick=s.order[i],ok=questions[id].answer===pick;
 s.picked=pick;s.log.push({id,pick,order:s.order});
 if(s.mode!==2){
 record(s,id,ok);
 if(!ok){
   // At the end of a session, use other eligible items to space the retry.
   const gap=3+Math.floor(Math.random()*3);
   if(s.queue.length<4){
    const eligible=s.mode===4?state.marks:s.mode===3?missed():s.mode===5?all.filter(i=>questions[i].topic===questions[id].topic):all;
    const extras=shuffle(eligible.filter(i=>!s.queue.includes(i)));
    s.queue.push(...extras.slice(0,4-s.queue.length))
   }
   s.queue.splice(1+gap,0,id)
  }
 }
 save();card()
}
function next(){
 const s=state.session;
 if(!s||s.picked===null||expired())return;
 s.queue.shift();
 if(!s.queue.length)return finish();
 s.order=shuffle([0,1,2,3]);s.picked=null;save();card();
 if(!reduced.matches)$('article').animate([{opacity:.3,transform:'translateX(36px) scale(.96)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
}
function finish(){
 const s=state.session;
 if(!s)return;
 dialog.close();pause();
 if(s.mode===2){
 for(let a of s.log)record(s,a.id,a.pick===questions[a.id].answer);
 for(let id of s.queue.slice(s.picked===null?0:1))s.log.push({id,pick:null,order:[0,1,2,3]})
 }
 state.session=null;save();sessionView=false;results=s;
 const right=s.log.filter(a=>a.pick===questions[a.id].answer).length,n=s.log.length,blank=s.log.filter(a=>a.pick===null).length;
 const seconds=Math.floor((s.deadline?Math.min(s.deadline,Date.now())-s.sid:s.elapsed)/1000);
 show('<section class="session"><div class="panel summary">'+badge('cap',1)+'<h1>'+modes[s.mode]+' complete</h1><h2>'+right+' / '+n+' · '+pct(right,n)+'%</h2><p>'+right+' correct · '+(n-right-blank)+' incorrect · '+blank+' unanswered</p><p>Time spent '+duration(seconds)+'</p>'+(n?button('review','Review answers'):'')+button('home','Dashboard','secondary')+'</div><div id="review"></div></section>')
}
function expired(){
 const s=state.session;
 if(s?.deadline&&Date.now()>=s.deadline){finish();toast('Time is up. Exam submitted.');return true}
 return false
}
function tick(){
 if(expired()||!sessionView||!state.session)return;
 const s=state.session;
 $('#time').textContent=s.deadline?duration(Math.ceil((s.deadline-Date.now())/1000))+' left':duration(Math.floor((s.elapsed+(s.since?Date.now()-s.since:0))/1000))
}
setInterval(tick,1000);
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',()=>{if(sessionView&&state.session)state.session.since||=Date.now()});
function settings(){
 modal('Settings','<p>Progress is stored in this browser. Export a backup to move it to another device.</p>'+button('goal','Daily goal · '+state.goal,'secondary')+button('export','Export progress','secondary')+button('import','Import progress','secondary')+button('reset','Reset progress','danger'))
}
function valid(data){
 const id=x=>Number.isInteger(x)&&!!questions[x],nat=x=>Number.isSafeInteger(x)&&x>=0,mode=x=>nat(x)&&x<6;
 const order=o=>Array.isArray(o)&&o.length===4&&[0,1,2,3].every(i=>o.includes(i));
 const s=data.session;
 return data.version===1&&nat(data.goal)&&data.goal>0&&data.goal<=500&&['light','dark'].includes(data.theme)&&Array.isArray(data.marks)&&data.marks.every(id)&&new Set(data.marks).size===data.marks.length&&Array.isArray(data.history)&&data.history.every(h=>id(h.id)&&nat(h.time)&&typeof h.ok==='boolean'&&mode(h.mode)&&nat(h.sid))&&data.stats?.constructor===Object&&Object.entries(data.stats).every(([k,x])=>id(+k)&&String(+k)===k&&nat(x.count)&&nat(x.misses)&&x.misses<=x.count&&nat(x.level)&&x.level<=5&&nat(x.streak)&&nat(x.due)&&nat(x.accuracy))&&(s===null||(mode(s.mode)&&nat(s.sid)&&nat(s.elapsed)&&nat(s.deadline)&&nat(s.since)&&Array.isArray(s.queue)&&s.queue.length&&s.queue.every(id)&&order(s.order)&&(s.picked===null||s.order.includes(s.picked))&&Array.isArray(s.log)&&s.log.every(a=>id(a.id)&&order(a.order)&&a.order.includes(a.pick))))
}
let imported;
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 e.target.value='';
 try{imported=JSON.parse(await f.text());if(!valid(imported))throw Error();
 modal('Import progress?','<p>This replaces your current progress, settings and session.</p>'+button('restore','Replace progress'))
 }catch{dialog.close();toast('Invalid Bloom backup. Progress unchanged.')}
};
document.addEventListener('change',e=>{if(e.target.id==='timer')$('#mins').hidden=!e.target.checked});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const {go,mode,topic,choice,act}=b.dataset;
 if(go!==undefined){pause();return browse(+go)}
 if(mode!==undefined)return setup(+mode);
 if(topic!==undefined)return setup(5,+topic);
 if(choice!==undefined)return answer(+choice);
 if(act.startsWith('remove')){
 const id=+act.slice(6);state.marks=state.marks.filter(x=>x!==id);save();
 const row=b.closest('.item');b.disabled=true;
 if(reduced.matches)return browse();
 row.animate([{height:row.offsetHeight+'px'},{height:0,opacity:0,padding:0,transform:'scale(.9)'}],{duration:240}).onfinish=()=>{if(page===2&&!sessionView)browse()};
 return
 }
 switch(act){
 case 'close':dialog.close();break;
 case 'theme':theme();break;
 case 'settings':settings();break;
 case 'saved':setup(4);break;
 case 'continue':resume();break;
 case 'start':{
 const min=$('#timer')?.checked?Number($('#minutes').value):0;
 if($('#timer')?.checked&&(!min||!$('#minutes').reportValidity()))return $('#minutes').focus();
 const ids=pending.ids.slice(0,+$('#size').value);dialog.close();start(pending.mode,ids,min);break}
 case 'next':next();break;
 case 'bookmark':{
 const id=state.session.queue[0],had=state.marks.includes(id);
 state.marks=had?state.marks.filter(v=>v!==id):[id,...state.marks];save();
 b.classList.toggle('on',!had);b.ariaLabel=b.title=had?'Bookmark question':'Remove bookmark';toast(had?'Bookmark removed':'Bookmarked');break}
 case 'exit':pause();browse(0);break;
 case 'submit':case 'end':modal('Finish now?','<p>'+(act==='submit'?'Unanswered questions count against your score.':'Your summary will include completed attempts.')+'</p>'+button('finish','Finish now'));break;
 case 'finish':finish();break;
 case 'home':browse(0);break;
 case 'review':$('#review').innerHTML=results.log.map((a,i)=>'<details class="panel"><summary>'+(i+1)+'. '+questions[a.id].prompt+'</summary>'+a.order.map((v,j)=>'<p>'+letters[j]+'. '+questions[a.id].options[v]+'</p>').join('')+feedback(questions[a.id],a.pick,a.order)+'</details>').join('');$('#review').scrollIntoView();break;
 case 'goal':modal('Daily goal','<label>Questions per day<input id="goal" type="number" min="1" max="500" required value="'+state.goal+'"></label>'+button('set','Save goal'));break;
 case 'set':if($('#goal').reportValidity()){state.goal=+$('#goal').value;save();dialog.close();if(page===0)browse();toast('Goal updated')}break;
 case 'export':{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.download='bloom-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);break}
 case 'import':$('#file').click();break;
 case 'reset':modal('Reset progress?','<p>All answers, bookmarks, history and unfinished sessions will be deleted.</p>'+button('erase','Delete progress','danger')+button('close','Cancel','secondary'));break;
 case 'erase':case 'restore':
 state=act==='restore'?imported:{...fresh(),theme:state.theme,goal:state.goal};
 if(state.session)state.session.since=0;
 dialog.close();save();appearance();browse(0);break
 }
});
document.addEventListener('keydown',e=>{
 if(!sessionView||dialog.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(/^[a-d]$/i.test(e.key)){e.preventDefault();answer(letters.indexOf(e.key.toUpperCase()))}
 if(e.key==='Enter'&&!e.target.closest('button')){e.preventDefault();next()}
});
let drag;
main.addEventListener('pointerdown',e=>{
 const a=e.target.closest('article');
 if(a&&!e.target.closest('.tool')&&e.isPrimary)drag={a,x:e.clientX,y:e.clientY}
});
main.addEventListener('pointermove',e=>{
 if(!drag)return;
 const x=e.clientX-drag.x;
 if(Math.abs(x)>15&&Math.abs(e.clientY-drag.y)<Math.abs(x)*.6){
 drag.a.setPointerCapture(e.pointerId);drag.a.classList.add('lift');
 drag.a.style.transform='translateX('+x*.34+'px) scale(1.012)';drag.active=true
 }
});
function release(e){
 if(!drag)return;
 const {a,x,y,active}=drag;drag=null;a.style.transform='';a.classList.remove('lift');
 if(!active||e.type==='pointercancel'||Math.abs(e.clientY-y)>65)return;
 if(!a.isConnected)return;
 if(e.clientX-x>95)$('[data-act=bookmark]')?.click();
 if(x-e.clientX>95&&state.session?.picked!=null)next()
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
appearance();browse();tick();

