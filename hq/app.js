import {countdown,markFinals,refreshNFL} from './final-four.js?v=218';
import {wrapped,lineupPage,museum} from './legacy.js';
import {coaches,ids,name,rec,pts,cents,standings,seed,bracket} from './league.js?v=216';
import {init,archiveOnly,published,read,save,poll,loadDraft,loadTrades,loadSimSchedule,privateDesk,base,league,cfg} from './data.js?v=213';
import {date,path,esc,awardDetail,icon,share,button,link,legacy,cards,details,select,panel,sec,intro,foot,trophies,navigation,row,crest,tools} from './ui.js';
import {directory,compare,leaderboard,coachProfile} from './coaches.js';
import {home,redzone,playoffs,update,pairings} from './broadcast.js?v=219';
import {hub,multiverse,court,shame,dynasty,awards,rivals,power,draft,trades} from './lab.js';
import {issues,rack,bindReader,bindHomeComic,fitStrip} from './comic.js?v=219';
import {seasonPage} from './season.js?v=213';
import {simulatorPage,bindSimulator} from './simulator.js';
import {film,news,recap,chapters,predictions,graphic} from './bugle.js';
const root=document.querySelector('#content'),modal=document.querySelector('#modal'),body=document.querySelector('#modal-content');
const viewport=document.getElementById('league-scroll')||document.scrollingElement;
let d,route='home',args=[],desk,timer,spoken,photo,loading=false,toastTimer,playTimer;
const valid=(n,defaultId=1)=>ids.includes(Number(n))?Number(n):defaultId;
function toast(text){
 const target=document.getElementById('toast');
 target.textContent=text;target.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>target.hidden=true,4400);
}
function dialog(html){body.innerHTML=html;if(!modal.open)modal.showModal()}
modal.addEventListener('close',()=>{if(photo)URL.revokeObjectURL(photo.url);photo=null});
document.addEventListener('error',ev=>{const el=ev.target;if(el.tagName==='IMG'){if(el.dataset.full&&el.getAttribute('src')!==el.dataset.full){el.src=el.dataset.full;return}if(el.closest('.brand'))el.parentElement.textContent='AVENGERS PREGAME';el.remove()}},true);
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast('Copied to clipboard')}
 catch{dialog('<label>Copy text<textarea readonly>'+esc(text)+'</textarea></label>');body.querySelector('textarea').select()}
}
async function shareLink(){
 const title=document.title,book=root.querySelector('[data-book]')?.dataset;
 let url=book?location.origin+path(['season',book.book,book.week,root.querySelector('[data-field=bookcoach]').value,book.mode].join('/')):location.href;
 const field=k=>root.querySelector('[data-field="'+k+'"]')?.value;
 if(route==='lineup')url=location.origin+location.pathname+'#hq/'+(root.querySelector('[data-lineup]')?.dataset.lineup||['lineup',field('moveid'),field('moveweek')].join('/'))+(args[4]===1?'/1':'');
 if(route==='wrapped')url=location.origin+location.pathname+'#hq/wrapped/'+field('rewind');
 if(route==='compare'||route==='court')url=location.origin+location.pathname+'#hq/compare/'+[field('left'),field('right'),field('rivalyear')||0,args[3]||0].join('/');
 if(route==='swap')url=location.origin+location.pathname+'#hq/swap/'+[field('left'),field('right'),args[2]==='perfect'?'perfect':'normal'].join('/');
 if(privateDesk&&route!=='desk'){
   const shareUrl=published+new URL(url).hash;
   if(navigator.share){try{await navigator.share({title,url:shareUrl});return}catch(e){if(e.name==='AbortError')return}}
   return copy(shareUrl);
 }
 if(privateDesk){
   const box=root.cloneNode(true);
   box.querySelectorAll('nav,button,select,footer,.crest,.tools,details:not([open])').forEach(el=>el.remove());
   await copy([...box.querySelectorAll('h1,h2,h3,p,.comparison,.rank,.coach-meta,.sep,.line,table,.score,.sb-side,.sb-result,.sb-row,.sb-moment')].filter(e=>!e.parentElement.closest('.comparison,.rank,.sep,.line,table')).map(e=>[...e.childNodes].map(n=>n.textContent.trim()).join(' ').replace(/\s+/g,' ').trim()).filter(Boolean).join('\n').slice(0,3500)||document.title);return
 }
 if(navigator.share){try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}}
 await copy(url);
}
async function makeCard(params){
 const {blob,lines}=await graphic(d,params);
 if(!blob)return toast('Card could not be created');
 photo={url:URL.createObjectURL(blob),file:new File([blob],'Pregame-'+params[0]+'.png',{type:'image/png'})};
 dialog(`<h2>Group chat card</h2><img style="display:block;width:100%;max-height:66dvh;object-fit:contain;margin:12px 0" src="${photo.url}" alt="${esc(lines.join('. '))}"><div class="actions"><a class="btn" href="${photo.url}" download="${photo.file.name}">Save PNG</a>${navigator.canShare?.({files:[photo.file]})?button('sendcard','Share image','primary'):''}</div>`)
}
function more(){
 const tool=(key,label)=>link(key,label,'btn');
 const group=(title,items)=>panel(title,'<div class="menu-list">'+items.join('')+'</div>');
 return intro('Avengers Pregame','League menu')+'<div class="stack">'+(privateDesk?link('desk',icon('bot')+' Commissioner desk','btn primary'):'')+
 cards([
   group('Game day',[tool('playoffs','Playoff bracket'),...(d.weeks.length>=12?[tool('simulator','What If? Simulator')]:[]),legacy('league-schedule','Game Center'),legacy('player-watch','Player Watch'),legacy('nfl','NFL scores'),tool('predictions','My playoff picks')]),
   group('Coaches & stats',[tool('compare','Coach vs. Coach'),tool('lineup','Replay a lineup'),tool('swap','Schedule Swap'),tool('power','Power rankings'),tool('leaders','Coach rankings'),legacy('accuracy','Lineup efficiency')]),
   group('Competitions',[legacy('pickem','Pick’em'),legacy('survivor','Survivor'),legacy('primetime','Prime time'),legacy('standings','Division standings'),legacy('draft-boards','Draft boards'),'<a class="btn" href="'+base+'commissioner-dues.html">League dues</a>']),
   group('League history',[tool('awards','Trophy room'),legacy('records','Record book'),tool('wrapped','My season rewind'),tool('film','League film'),tool('rack','Bugle covers'),legacy('rivalries','Rivalry stories'),tool('lab','More analytics')])
 ],'two')+tools('<a class="btn" href="https://sleeper.com/leagues/'+cfg.leagueId+'">Sleeper</a>','<a class="btn" href="https://discord.com/channels/1385692871704973473/1551370792695242763">War Room</a>',legacy('home','Classic HQ & alerts'))+'</div>';
}
function parse(){
 const [prefix,key,...parts]=location.hash.slice(1).split('/');
 route=prefix==='hq'&&key?key:'home';
 args=route==='simulator'?[Number(parts[0])||0,parts[1]||null]:parts.map(v=>/^\d{1,5}$/.test(v)?Number(v):v==='perfect'?'perfect':0);
}
function display(){
 const [a,b,c,f]=args,week=w=>Number.isInteger(w)&&w>=1&&w<=d.weeks.length?w:d.weeks.length;
 const x=valid(a,route==='rivals'?d.me||3:5),y=valid(b,route==='rivals'?5:1),z=x===y?x===1?5:1:y;
 const all=n=>valid(n,0);
 if(d.opening){
   if(route==='season')return seasonPage(d,a||d.books[0].year,b,all(c),f);
   return intro('Avengers Pregame',cfg.year+' season')+panel('Season archive','<p>Waiting for verified results from the new season. Browse the completed seasons below.</p>'+tools(...d.books.map(b=>link('season/'+b.year,b.year+' season book','btn primary')),legacy('home','Classic HQ'),'<a class="btn" href="">Refresh</a>'));
 }
 switch(route){
  case 'home':return home(d);
  case 'lab':return hub(d);
  case 'live':return redzone(d,a);
  case 'playoffs':return playoffs(d);
  case 'simulator':return simulatorPage(d,a,b);
  case 'power':return power(d,week(a));
  case 'coaches':return directory(d);
  case 'coach':return coachProfile(d,valid(a,d.me||1));
  case 'lineup':return lineupPage(d,valid(a,d.me||1),b,c,f,args[4]);
  case 'wrapped':return wrapped(d,valid(a,d.me||1));
  case 'compare':case 'court':return compare(d,valid(a,d.me||1),valid(b,8),c,f);
  case 'leaders':return leaderboard(d,Number.isInteger(a)&&a>=0&&a<=13?a:0);
  case 'swap':return multiverse(d,x,z,c==='perfect'?'perfect':'normal');
  
  case 'rivals':return rivals(d,x,z);
  case 'shame':return shame(d);
  case 'awards':return museum(d);
  case 'dynasty':return dynasty(d);
  case 'draft':return draft(d,all(a),b,c);
  case 'trades':return trades(d);
  case 'season':return seasonPage(d,a,b,c===undefined?d.me:all(c),f);
  case 'news':
    if(a&&d.weeks[a-1]&&!issues(d).some(x=>x.w===a))return seasonPage(d,d.year,a,all(b),0);
    const leaf=!a&&read('last-leaf',null);
    return news(d,a||leaf?.w,all(b),c||leaf?.n);
  case 'rack':return rack(d,a,all(b),c);
  case 'film':return film(d,Number.isInteger(a)&&a>0?a:1);
  case 'predictions':return predictions(d);
  case 'more':return more();
  case 'desk':if(privateDesk&&desk)return desk.render(d);return more();
  default:return home(d);
 }
}
function profile(){
 const el=document.getElementById('profile');
 el.innerHTML=select('me','My HQ',[[0,'My team'],...ids.map(i=>[i,name(i)])],d.me);
 el.querySelector('.tiny').style.display='none';
 el.querySelector('select').setAttribute('aria-label','Personalize League HQ');
 document.documentElement.style.setProperty('--team',coaches[d.me]?.[3]||'#ffda61')
}
function trial(box){
 const inputs=[...box.querySelectorAll('input')];
 const [a,b]=inputs.map(i=>cents(i.valueAsNumber));
 const names=inputs.map(i=>name(+i.dataset.id));
 box.querySelector('output').textContent=inputs.some(i=>!i.value||!i.validity.valid)?'Enter two valid scores':a===b?'Tied · tiebreaker needed':names[a>b?0:1]+' by '+pts(Math.abs(a-b));
}
root.addEventListener('input',e=>{
 const box=e.target.closest('.ff-trial');
 if(!box)return;
 d.trial??={};
 for(const el of box.querySelectorAll('input'))d.trial[el.dataset.id]=el.value;
 trial(box);
});
function refreshModel(){markFinals(d);d.forecast=bracket(d.weeks,d.seeds,d.official,d.live)}
function draw(focus=false){
 const old=new Map([...root.querySelectorAll('[data-score]')].map(n=>[n.dataset.score,n.textContent]));
 const previously=document.activeElement?.dataset?.field;
 const expanded=focus?[]:[...root.querySelectorAll('details[open] summary')].map(el=>el.innerText);
 try{
   root.innerHTML=display()+(d.opening?'':foot(d));navigation(route);root.querySelectorAll('.ff-trial').forEach(trial);if(route==='news')fitStrip();
   if(route==='news'&&root.querySelector('.ink[data-n]')){const {w,n}=root.querySelector('.ink').dataset;save('last-leaf',{w:+w,n:+n})}
   if(['compare','court','coach','awards','wrapped','lineup','swap'].includes(route)){
     const back=document.createElement('div');back.className='trail';
     back.innerHTML=link('home','League HQ')+link('more','League menu');
     const origin=read('last-leaf',null);
     const story=origin&&issues(d).flatMap(b=>b.pages).find(p=>p.n===origin.n);
     if(story)back.innerHTML+='<a href="'+esc(base+story.url)+'">Return to story #'+origin.n+'</a>';
     root.prepend(back);
   }
   root.querySelectorAll('details summary').forEach(n=>{if(expanded.includes(n.innerText))n.parentElement.open=true});
   document.title=(root.querySelector('h1')?.textContent||'League HQ')+' · Avengers Pregame';
   if(route==='news'&&root.querySelector('.ink-copy h2'))document.title='Week '+root.querySelector('.ink').dataset.w+' · '+root.querySelector('.ink-copy h2').textContent+' · The Pregame Bugle';
   const book=root.querySelector('[data-book]');
   if(book)document.title=book.dataset.book+' · Week '+book.dataset.week+' · Season book · Avengers Pregame';
   if(focus){
    root.classList.remove('enter');void root.offsetWidth;root.classList.add('enter');
    viewport.scrollTo(0,0);root.focus({preventScroll:true});
   }else if(previously)root.querySelector('[data-field="'+previously+'"]')?.focus({preventScroll:true});
   for(const el of root.querySelectorAll('[data-score]'))if(old.has(el.dataset.score)&&old.get(el.dataset.score)!==el.textContent)el.classList.add('bump');
 }catch(e){console.error(e);root.innerHTML=panel('Section unavailable','Unable to verify the information here. '+link('home','Return to HQ','text-link'))+foot(d)}
}
async function loadSection(){
 if(route==='simulator'){if(d.weeks.length>=14)return;if(!d.busy.simulator){d.busy.simulator=true;try{await loadSimSchedule(d)}finally{delete d.busy.simulator;if(route==='simulator'&&!root.contains(document.activeElement?.closest('[data-sim-score]')||null))draw()}}return;}
 if(!['draft','trades'].includes(route))return;
 const page=route;
 if(d.busy[page])return;
 d.busy[page]=true;
 try{
   if(page==='draft')await loadDraft(d);
   else await Promise.all([loadTrades(d),loadDraft(d).catch(()=>{})]);
   delete d.problem[page];
 }
 catch{d.problem[page]=true}
 finally{delete d.busy[page];if(page===route)draw()}
}
function move(page,focus=false,stayOpen=false){
 remember();
 if(stayOpen){history.replaceState({},'',path(page));historyUrl=location.href;parse();draw();return}
 history.pushState({},'',path(page));historyUrl=location.href;changeRoute(focus);
}
function changeRoute(focus=true){
 if(!d)return;
 if(modal.open)modal.close();parse();
 if(new URLSearchParams(location.search).get('from')==='flash-heroes'&&d.year===2026){
   save('last-leaf',{w:13,n:35});history.replaceState(history.state,'',location.pathname+location.hash);historyUrl=location.href;
 }
 if(route!=='film'){d.playing=false;clearTimeout(playTimer)}
 if(spoken){window.speechSynthesis.cancel();spoken=false}
 draw(focus);if(!d.opening)loadSection();
 if(route==='film'&&d.playing)play();
}
function play(){
 clearTimeout(playTimer);
 if(!d.playing)return;
 playTimer=setTimeout(()=>{
   const now=Number(args[0])||1;
   if(now>=chapters(d).length){d.playing=false;draw();return}
   history.replaceState({},'',path('film/'+(now+1)));parse();draw();play();
 },9500)
}
async function tick(manual=false){
 if(loading||document.hidden||!d||d.opening)return;
 loading=true;
 try{
  const before=d.online,week=d.week,old=JSON.stringify([d.live,d.official,d.nfl,d.nflFresh]),[events]=await Promise.all([poll(d),refreshNFL(d)]);
  refreshModel();
  const changed=old!==JSON.stringify([d.live,d.official,d.nfl,d.nflFresh])||before!==d.online||week!==d.week;
  if((changed||d.pendingDraw)&&['home','live','playoffs','awards','predictions','season','coach','dynasty','simulator'].includes(route)&&!modal.open&&!root.contains(document.activeElement?.closest('select,input,textarea')||null)){d.pendingDraw=false;draw()}
  else {if(changed&&route==='home')d.pendingDraw=true;document.querySelectorAll('.status').forEach(el=>{el.classList.toggle('fresh',d.online);el.textContent=(d.online?'Sleeper':'Saved scores')+' · '+date(d.last)});}
  if(manual)toast(d.online?'Scores refreshed':'Sleeper unavailable. Showing saved scores.');
  else if(events.length)toast(update(d));
 }finally{loading=false}
}
bindReader({viewport,state:()=>d,root,modal,body,dialog,toast,move,copy});
bindHomeComic({viewport,state:()=>d,root,move});
bindSimulator({viewport,state:()=>d,root,move,copy,toast,retry:()=>loadSimSchedule(d)});
document.querySelector('.skip').addEventListener('click',ev=>{ev.preventDefault();root.focus()});
document.addEventListener('change',ev=>{
 const el=ev.target,k=el.dataset.field,n=Number(el.value),get=key=>Number(root.querySelector('[data-field="'+key+'"]')?.value)||0;
 if(!k)return;
 if(k==='rewind')return move('wrapped/'+n);
 if(k==='rivalyear')return move('compare/'+get('left')+'/'+get('right')+'/'+n);
 if(['moveid','moveweek','movein','moveout'].includes(k)){
   const url=['lineup',get('moveid'),get('moveweek')];
   if(k==='movein'||k==='moveout')url.push(get('moveout'));
   if(k==='movein')url.push(n);
   return move(url.join('/'));
 }
 if(k==='bookyear'||k==='bookcoach'){
   const book=root.querySelector('[data-book]').dataset;
   move(['season',k==='bookyear'?n:book.book,k==='bookyear'?0:book.week,get('bookcoach'),book.mode].join('/'));return;
 }
 if(k==='me'){d.me=valid(n,0);if(!save('mine',d.me))toast('Preference only available in this tab');profile();move('home',true)}
 else if(k==='left'||k==='right'){
  let a=get('left'),b=get('right');
  if(a===b){const other=ids.find(i=>i!==n&&i===Number(el.querySelector('option[selected]')?.value))||ids.find(i=>i!==n);if(k==='left')b=other;else a=other}
  move(route+'/'+a+'/'+b+(args[2]==='perfect'?'/perfect':get('rivalyear')?'/'+get('rivalyear'):''));
 }else if(k==='edition'&&route==='news')move(route+'/'+root.querySelector('.ink').dataset.w+'/'+n+'/'+root.querySelector('.ink').dataset.n);
 else if(k==='period'||k==='edition')move(route+'/'+get('period')+'/'+get('edition'));
 else if(k==='metric')move('leaders/'+n);
 else if(k==='chapter')move('film/'+n);
 else if(['pick','other','draftcoach'].includes(k))move('draft/'+get('draftcoach')+'/'+(k==='draftcoach'?0:get('pick'))+'/'+(k==='other'?n:0));
});
document.addEventListener('focusin',ev=>{if(ev.target.tagName==='SELECT')ev.target.dataset.last=ev.target.value});
document.addEventListener('click',async ev=>{
 const command=ev.target.closest('button[data-do]')?.dataset.do;
 if(!command)return;
 const [op,...params]=command.split('/'),[a,b]=params;
 try{
 if(op==='share')await shareLink();
 else if(op==='sharesim'){const url=(privateDesk?published:location.origin+location.pathname)+'#hq/simulator';try{if(navigator.share){await navigator.share({title:'What If? · Avengers Pregame',text:'Pick winners and rewrite the playoff bracket.',url});return}}catch(err){if(err.name==='AbortError')return}await copy(url);}
 else if(op==='pin'){d.me=d.me===+a?0:+a;save('mine',d.me);profile();draw();toast(d.me?'Home personalized for '+name(d.me):'Personalization removed')}
 else if(op==='graphic')await makeCard(params);
 else if(op==='sendcard')await navigator.share({files:[photo.file]});
 else if(op==='copynews')await copy(recap(d,+a,+b).story);
 else if(op==='refresh'){
   if(loading)return toast('Checking scores…');
   const btn=ev.target.closest('button'),label=btn.textContent;
   btn.disabled=true;btn.textContent='Checking…';
   try{await tick(true)}finally{btn.disabled=false;btn.textContent=label}
 }
 else if(op==='play'){d.playing=!d.playing;if(d.playing&&args[0]>=chapters(d).length)move('film/1');else{draw();play()}}
 else if(op==='narrate'){
  const c=chapters(d)[(args[0]||1)-1];window.speechSynthesis.cancel();spoken=true;
  const voice=new SpeechSynthesisUtterance(c.title+'. '+c.copy);voice.onerror=()=>toast('Narration is unavailable on this device.');window.speechSynthesis.speak(voice)
 }
 else if(op==='award'){
  const t=trophies(d).find(t=>t[0]===+a&&t[1]===decodeURIComponent(b)&&t[3]===(+params[2]||d.year));
  if(t)dialog(awardDetail(t,d.year))
 }
 else if(op==='predict'){
  const g=d.forecast.matches.find(g=>g.r===+a&&[g.x,g.y].includes(+b)&&!g.winner);
  if(!g)return toast('This matchup is no longer open');
  const archive=read('predictions',[]);
  if(archive.some(r=>r.r===+a&&[g.x,g.y].includes(r.id)))return toast('This pick is already recorded.');
  if(!save('predictions',archive.concat({r:+a,id:+b,at:new Date().toISOString()})))return toast('Storage unavailable.');
  draw();
 }
 else if(op==='retry'){delete d.problem[a];draw();loadSection()}
 else if(privateDesk&&desk)await desk.handle(op,d,{copy,toast,draw});
 }catch(error){if(error.name!=='AbortError'){console.error(error);toast('Could not finish that action. Try again.')}}
});
document.addEventListener('click',ev=>{
 const anchor=ev.target.closest('a[href]');
 if(!anchor||ev.defaultPrevented||ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.button!==0)return;
 const url=new URL(anchor.href);
 if(url.origin!==location.origin||url.pathname!==location.pathname||!url.hash.startsWith('#hq/'))return;
 if(root.querySelector('.sb')&&url.hash.startsWith('#hq/season/')){
   ev.preventDefault();
   const inTable=anchor.classList.contains('sb-row');
   const idx=inTable?[...root.querySelectorAll('a.sb-row')].indexOf(anchor):-1;
   move(url.hash.slice(4),anchor.classList.contains('sb-moment')||!!anchor.closest('footer,#dock,#desktop'));
   const equivalent=idx>=0?root.querySelectorAll('a.sb-row')[idx]:root.querySelector('a[href="'+CSS.escape(anchor.getAttribute('href'))+'"]');
   if(equivalent&&!anchor.classList.contains('sb-moment'))equivalent.focus({preventScroll:true});
 }else if(url.hash.startsWith('#hq/compare/')&&anchor.closest('.duel-plot')){
   ev.preventDefault();move(url.hash.slice(4));
   root.querySelector('.duel-focus')?.scrollIntoView({block:'nearest'});
 }else if(url.hash===location.hash){
   ev.preventDefault();if(modal.open)modal.close();viewport.scrollTo(0,0);root.focus({preventScroll:true});
 }
});
// This app scrolls a contained viewport. Remember that position per history entry.
if('scrollRestoration' in history)history.scrollRestoration='manual';
let historyUrl=location.href;
function remember(){
 if(historyUrl!==location.href&&route!=='simulator'||!d)return;
 const old=history.state||{};
 if(old.top!==viewport.scrollTop)history.replaceState({...old,top:viewport.scrollTop},'');
}
let remembered;
viewport.addEventListener('scroll',()=>{clearTimeout(remembered);remembered=setTimeout(remember,140)},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('a[href]'))remember()},true);
window.addEventListener('pagehide',remember);
function restore(){
 const top=history.state?.top;
 if(Number.isFinite(top))viewport.scrollTop=top;
}
window.addEventListener('hashchange',()=>{historyUrl=location.href;changeRoute();restore()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&d)tick()});
async function boot(){
 try{
  // Public HQ has no private commissioner desk.
  d=await init();d.me=valid(read('mine',0),0);d.busy={};d.problem={};
  d.logos=coaches.map(c=>c?.[4]);d.teams=standings(d.weeks);d.seeds=seed(d.teams);refreshModel();
  profile();changeRoute();restore();tick();timer=setInterval(()=>tick(),45000);
  if(!privateDesk&&'serviceWorker' in navigator)navigator.serviceWorker.register(new URL('service-worker.js?v=212',document.baseURI),{updateViaCache:'none'}).catch(()=>{});
 }catch(error){
  console.error(error);
  const historyOnly=await archiveOnly().catch(()=>null);
  if(historyOnly){d=historyOnly;changeRoute();return}
  root.innerHTML=panel('League update pending','<p>Cannot verify this snapshot. '+esc(error.message)+'</p><div class="actions">'+legacy('home','Open original HQ')+'<a class="btn" href="">Reload</a></div>');
 }
}
setInterval(()=>{
 const node=root.querySelector('[data-kick]');
 if(!node||document.hidden)return;
 const left=Number(node.dataset.kick)-Date.now();
 if(left>0)node.textContent=countdown(left);
 else {draw();tick()}
},1000);
boot();
