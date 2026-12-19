import {name,pts} from './league.js';
import {base,published,privateDesk,save,read} from './data.js';
import {esc,link,path,button,icon,color,select,short} from './ui.js';

// Archive numbers are permanent. Specials based on final scores have no story number.
const leads={7:10,9:22,10:25,11:27,13:35,15:36};
const labels={1:'Opening weekend',2:'Week two',3:'Photo finish',4:'First defeat',5:'The 200 club',6:'From the vault',7:'Breaking news',8:'The fallout',9:'Rivalry week',10:'The main event',11:'Record breakers',12:'Thanksgiving special',13:'Playoff race',14:'Season finale',15:'Wild Card',16:'Semifinals',17:'Championship'};
const artWide=new Set([14,15,18,20,21,23,25,28,29,30,34,36]);
const coverLines={1:'Prime time!',2:'Jugs are back!',3:'Lucky Nick!',4:'She did it!',5:'Luck runs out?',6:'Prime time!',7:'Moon shot!',8:'The favorite?',9:'HQ gets smarter',11:'Missing!',12:'Benched!',13:'Free facelift!'};
const retroLines={1:'182.26!',2:'Double trouble',3:'By 2.44!',4:'Wanda wins!',5:'201.00!',14:'Streak over!'};
const pad=n=>String(n).padStart(3,'0');
const num=s=>s.n?'No. '+pad(s.n):'Retro edition';
const routeFor=(s,id=0)=>'news/'+s.w+'/'+id+'/'+s.n;
const urlFor=s=>published+s.url;
const issueTitle=s=>s.w>=15?'Playoffs '+s.year:labels[s.w]||'Regular season';
const gridIcon='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>';
const lens='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3-3v6"/></svg>';
const badge='<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M5 3h14v18l-7-5-7 5z"/></svg>';
const mast=`<svg viewBox="0 0 530 97" aria-hidden="true" class="ink-logo">
 <path fill="#070b13" d="M4 32L48 18 48 7 522 3 515 32 529 28 504 51 515 55 483 87 22 94 32 75 0 82 22 54z"/>
 <g transform="skewX(-10)" font-family="Impact,Arial Black,Arial,sans-serif" font-weight="1000" stroke-linejoin="round" paint-order="stroke">
 <text x="29" y="68" fill="#ffda4d" font-size="72" stroke="#0a0e17" stroke-width="8" textLength="234" lengthAdjust="spacingAndGlyphs">PREGAME</text>
 <text x="30" y="73" fill="#d32333" font-size="72" stroke="#d32333" stroke-width="3" textLength="234" lengthAdjust="spacingAndGlyphs">PREGAME</text>
 <text x="29" y="67" fill="#ffe05a" font-size="72" stroke="#110d11" stroke-width="4" textLength="234" lengthAdjust="spacingAndGlyphs">PREGAME</text>
 <text x="272" y="77" fill="#e52938" font-size="88" stroke="#e52938" stroke-width="5" textLength="233" lengthAdjust="spacingAndGlyphs">BUGLE</text>
 <text x="271" y="70" fill="#fff5da" font-size="88" stroke="#090b11" stroke-width="5" textLength="233" lengthAdjust="spacingAndGlyphs">BUGLE</text>
 <path d="M22 81h468L21 88z" fill="#ffcd34"/>
 </g></svg>`;
function retro(d,w){
 const round=d.weeks[w-1],high=round.slice(1).sort((a,b)=>b.score-a.score)[0];
 const hooks=d.year===2026?{
  1:[1,'Opening statement','DK opened with '+pts(round[1].score)+' points. Hunter got the first look at the damage.'],
  2:[8,'Double trouble','Nick scored '+pts(round[8].score)+'. Travis managed '+pts(round[3].score)+'. Almost twice the points, exactly one win.'],
  3:[8,'A 2.44-point escape','Alyssa put up 160.04 and still needed another 2.45 to beat Nick.'],
  4:[5,'Wanda stops the Jugs','DK led the league in scoring three weeks in a row. Then Alyssa hung '+pts(round[5].score)+' on him.'],
  5:[4,'Two hundred or bust','Aaron and Alyssa both broke 200. The weekly scoring crown came down to 0.26 points.'],
  14:[8,'Flash ends the streak','Eight straight wins for DK. Then Nick got his Week 7 revenge and closed the regular season with a 10.04-point win.']
 }: {};
 const [coach,title,byline]=hooks[w]||[high.id,name(high.id)+' takes Week '+w,pts(high.score)+' points led the league.'];
 return {w,coach,title,byline,n:0,image:'',year:d.year};
}
export function issues(d){
 const map=new Map();
 const add=s=>{if(!map.has(s.w))map.set(s.w,[]);map.get(s.w).push({...s,year:d.year})};
 const saved=d.year===2026?(d.issue.archive||[]):[];
 saved.forEach(add);
 const latest=Number(d.issue.label?.match(/week\s+(\d+)/i)?.[1])||d.week||d.weeks.length;
 for(const c of d.issue.cards||[]){
   if(!c.n||saved.some(s=>s.url===c.url||s.n===c.n))continue;
   add({...c,w:latest,byline:c.sub});
 }
 for(let w=1;w<=d.weeks.length;w++)if(!map.has(w))add(retro(d,w));
 return [...map].sort(([a],[b])=>b-a).map(([w,pages])=>{
   const pinned=pages.find(s=>s.n===leads[w])||pages[0];
   return {w,pages:[pinned,...pages.filter(s=>s!==pinned)]};
 });
}
export function resolvePage(d,w,n){
 const books=issues(d),slot=books.findIndex(b=>b.w===w);
 const index=slot<0?0:slot,{pages}=books[index];
 const page=pages.find(s=>s.n===n)||pages[0];
 const all=books.flatMap(b=>b.pages);
 return {books,index,pages,page,all,number:all.indexOf(page)};
}
function face(d,id){
 const src=d.issue.portraits[id];
 return src.startsWith('./')?base+src.slice(2):src;
}
function art(d,s,size='main'){
 const tiny=size==='mini',loading=tiny?'loading="lazy"':'fetchpriority="high"';
 const src=s.image?(tiny?s.mini:s.large)||base+s.image:face(d,s.coach);
 const alt=esc(s.image?s.title+' cover art':name(s.coach)+'’s coach portrait');
 const img=`<img alt="${tiny?'':alt}" draggable="false" decoding="async" ${loading} src="${esc(src)}" ${s.image?'data-full="'+esc(base+s.image)+'"':''}>`;
 if(s.image)return `<span class="ink-original">${img}<span class="ink-fallback">${esc(s.title)}</span></span>`;
 const caption=(s.n?coverLines[s.n]:retroLines[s.w])||name(s.coach);
 return `<span class="ink-special" style="--hero:${color(s.coach)};--tilt:${(s.n||s.w)*13}deg"><span class="ink-cameo">${img}</span>
 <b class="${!tiny&&caption.length>8?'ink-phrase':''}">${esc(tiny?name(s.coach):caption)}</b><span>${name(s.coach)} · ${s.n?'Story '+pad(s.n):'Week '+s.w}</span></span>`;
}
function matchup(d,s){
 if(s.n===36)return [3,5];
 const games=d.weeks[s.w-1];
 if(!games||!s.coach)return null;
 return [s.coach,games[s.coach].opp];
}
function versus(d,s){
 if(s.n===34)return '<span class="ink-vs ink-four">'+[3,5,4,6].map(i=>`<span style="--hero:${color(i)}"><img alt="" draggable="false" src="${esc(face(d,i))}"><b>${name(i)}</b></span>`).join('')+'</span>';
 const pair=matchup(d,s);
 if(!pair)return '';
 return `<span class="ink-vs">${pair.map(i=>`<span style="--hero:${color(i)}"><img alt="" draggable="false" src="${esc(face(d,i))}"><b>${esc(name(i))}</b></span>`).join('<em>VS</em>')}</span>`;
}
function thumbnail(d,s,cls='',active=false){
 return `<button type="button" class="ink-thumb ${cls}" data-page-no="${s.w}/${s.n}" aria-label="Week ${s.w}, ${num(s)}. ${esc(s.title)}" ${active?'aria-current="true"':''}><span class="ink-mini">${art(d,s,'mini')}</span><b>${cls==='ink-week'?'Week '+s.w:num(s)}</b></button>`;
}
function miniRow(d,items,active,cls){
 return `<div class="ink-row">${items.map(t=>thumbnail(d,t,cls,cls==='ink-week'?t.w===active.w:t.n===active.n)).join('')}</div>`;
}
function turnButton(page,dir){
 return `<button type="button" data-turn="${dir}" ${page?'aria-label="'+(dir<0?'Previous':'Next')+' cover, Week '+page.w+'"':'disabled'}>${dir<0?'‹ Previous':'Next ›'}${page?' · W'+page.w:''}</button>`;
}
function readLink(s){
 return s.url?`<a class="ink-read" href="${esc(base+s.url)}" ${privateDesk?'target="_blank" rel="noopener"':''}>Read story ${icon('news')}</a>`:button('scores','Read recap','ink-read');
}
function weeklyPanel(d,s){
 const pair=matchup(d,s);
 if(!pair)return '';
 const a=d.weeks[s.w-1]?.[pair[0]];
 const tally=a?pair.map(i=>pts(d.weeks[s.w-1][i].score)):pair.map(i=>'Seed '+(d.seeds.indexOf(i)+1));
 return `<div class="ink-match"><div class="ink-label">${a?'Week '+s.w+' · Final':'Wild Card matchup'}</div>
 <div class="ink-tally">${pair.map((i,k)=>`<div><b>${name(i)}</b><strong>${tally[k]}</strong></div>`).join('<i>VS</i>')}</div>
 ${link('compare/'+pair.join('/'),'Coach vs. Coach','ink-compare')}</div>`;
}
function article(d,v,id){
 const {page:s,pages}=v;
 const long=s.title.length>47;
 const alt=pages.length>1?`<section class="ink-inset"><div class="ink-label">Inside Week ${s.w} <span>${pages.indexOf(s)+1} / ${pages.length}</span></div>${miniRow(d,pages,s,'ink-alt')}</section>`:weeklyPanel(d,s);
 return `<article class="ink-copy">
 <div class="ink-meta"><span>${issueTitle(s)}</span><strong>${num(s)}</strong></div>
 <h2 class="${long?'ink-long':''}">${esc(s.title)}</h2>
 ${s.featureLabel?'<div class="ink-feature-label">'+esc(s.featureLabel)+' · Heroes Division Champion</div>':''}
 <p>${esc(s.byline)}</p>
 <div class="ink-actions">${readLink(s)}${s.url?button('sharearticle',icon('share')+' Share story','ink-share'):button('graphic/news/'+s.w+'/'+id,'Share card','ink-share')}</div>
 ${alt}</article>`;
}
function front(d,s){
 return `<button type="button" class="ink-front ${artWide.has(s.n)?'ink-wide':''}" data-do="enlarge" aria-label="View full cover for ${esc(s.title)}">
 <span class="ink-key"><strong>Avengers Pregame</strong><b>Week ${s.w}</b></span>
 ${art(d,s)}${artWide.has(s.n)?versus(d,s):''}
 <span class="ink-imprint"><i></i><b class="ink-swipe">Swipe to flip</b><strong>${s.image?'Original cover':s.n?'New archive cover':'Scorebook special'}</strong><span>${lens} Enlarge</span></span></button>`;
}
export function reader(d,w,id,n){
 const v=resolvePage(d,w,n),{page:s,books,index,all}=v;
 const saved=read('bugle-bookmark',null);
 const marked=saved?.w===s.w&&saved?.n===s.n;
 return `<div class="ink" data-w="${s.w}" data-n="${s.n}" data-franchise="${id}">
 <div class="ink-top">${link('rack/'+s.w+'/'+id+'/'+s.n,gridIcon+'<span>All covers</span>','btn ink-open').replace('<a ','<a aria-label="All covers" ')}
 <h1>${mast}<span class="ink-sr">The Pregame Bugle</span></h1>
 <button type="button" aria-pressed="${marked}" aria-label="Bookmark this cover" data-do="bookmark" class="ink-pin">${badge}<span>${marked?'Saved':'Bookmark'}</span></button></div>
 <div class="ink-nav">${turnButton(all[v.number-1],-1)}
 <label><span class="ink-sr">Jump to week</span><select data-field="issueweek">${books.map(b=>`<option value="${b.w}" ${b.w===s.w?'selected':''}>Week ${b.w}</option>`).join('')}</select></label>
 ${turnButton(all[v.number+1],1)}</div>
 <div class="ink-stage" data-flip="week"><div class="ink-book">${front(d,s)}${article(d,v,id)}</div></div>
 <div class="ink-guide"><span>${d.year} season</span><span>Swipe or use arrow keys to flip every cover</span><span>Cover ${v.number+1} / ${all.length}</span></div>
 <section class="ink-shelf"><div class="line"><h2>Weekly issues</h2>${link('rack/'+s.w+'/'+id+'/'+s.n,'All '+all.length+' covers','text-link')}</div>
 ${miniRow(d,books.map(b=>b.pages[0]),s,'ink-week')}</section></div>`;
}
// Compact, independent comic browser for the homepage. The selected cover survives live-score refreshes.
export function homeComic(d){
 const v=resolvePage(d,d.homeComic?.w,d.homeComic?.n),{page:s,books,all,number:i}=v;
 const near=all.slice(Math.max(0,Math.min(i-2,all.length-5)),Math.max(5,Math.min(i-2,all.length-5)+5));
 const spotlight=all.find(p=>p.featureLabel&&p.n===35);
 const pick=s=>`<button type="button" class="home-comic-thumb" data-home-page="${s.w}/${s.n}" ${s.w===v.page.w&&s.n===v.page.n?'aria-current="true"':''} aria-label="Week ${s.w}: ${esc(s.title)}"><span class="ink-mini">${art(d,s,'mini')}</span><b>W${s.w} · ${s.n?'#'+pad(s.n):'Special'}</b></button>`;
 return `<section class="home-comic ink" data-home-comic data-w="${s.w}" data-n="${s.n}" aria-label="Pregame Bugle cover browser">
 <div class="home-comic-mast"><div class="home-comic-logo">${mast}<span class="ink-sr">The Pregame Bugle</span></div>${link('rack/'+s.w+'/0/'+s.n,'All covers','home-comic-rack')}</div>
 ${spotlight?`${s.n===spotlight.n?'<a class="home-comic-spotlight" aria-current="true" href="'+esc(base+spotlight.url)+'">':'<button type="button" class="home-comic-spotlight" data-home-page="'+spotlight.w+'/'+spotlight.n+'">'}<span class="ink-mini">${art(d,spotlight,'mini')}</span><span><small>Heroes Division Champion</small><strong>${esc(spotlight.featureLabel)}</strong><span>Nick’s title story · Week ${spotlight.w}</span></span><b>${s.n===spotlight.n?'Read':'Open'}</b>${s.n===spotlight.n?'</a>':'</button>'}`:''}
 <div class="home-comic-nav">
 <button type="button" data-home-turn="-1" aria-label="Previous cover, newer story" ${i===0?'disabled':''}>‹ Previous</button>
 <label><span class="ink-sr">Jump to week</span><select data-home-week>${books.map(b=>`<option value="${b.w}" ${b.w===s.w?'selected':''}>Week ${b.w}</option>`).join('')}</select></label>
 <button type="button" data-home-turn="1" aria-label="Next cover, older story" ${i===all.length-1?'disabled':''}>Next ›</button>
 </div>
 <div class="home-comic-book" data-home-swipe tabindex="0" aria-label="Swipe or press arrow keys to flip covers">
 <button class="home-comic-cover" type="button" data-home-open aria-label="Open full comic cover: ${esc(s.title)}"><span class="home-comic-cover-meta"><b>AVENGERS PREGAME</b><b>W${s.w} · ${num(s)}</b></span>${art(d,s)}<span class="home-comic-cover-footer"><span>${s.image?'Original cover':'Archive special'}</span><span>Tap to open</span></span></button>
 <div class="home-comic-copy"><span class="home-comic-edition">${esc(issueTitle(s))}</span><h2>${esc(s.title)}</h2>${s.featureLabel?'<div class="ink-feature-label">'+esc(s.featureLabel)+' · Heroes Division Champion</div>':''}<p>${esc(s.byline)}</p><div class="home-comic-actions">${s.url?`<a class="home-comic-read" href="${esc(base+s.url)}" ${privateDesk?'target="_blank" rel="noopener"':''}>Read full story</a>`:link(routeFor(s),'Read weekly recap','home-comic-read')}${link(routeFor(s),'Open comic reader','home-comic-secondary')}</div></div>
 </div>
 <div class="home-comic-progress"><span>Cover ${i+1} of ${all.length}</span><span>Swipe to flip</span></div>
 <div class="home-comic-thumbs" role="group" aria-label="Nearby comic covers">${near.map(pick).join('')}</div>
 <span class="ink-sr" role="status" aria-live="polite">Week ${s.w}, ${esc(s.title)}</span>
 </section>`;
}
export function bindHomeComic({state,root,move}){
 const get=()=>root.querySelector('[data-home-comic]');
 const current=()=>{const el=get();return el&&resolvePage(state(),+el.dataset.w,+el.dataset.n)};
 const change=(s,dir,focus)=>{
   const el=get(),d=state();if(!el||!s||!d)return;
   const old=el.querySelector('.home-comic-cover').cloneNode(true);
   const prev=el.getBoundingClientRect().top;
   d.homeComic={w:s.w,n:s.n};
   el.outerHTML=homeComic(d);
   const next=get(),book=next.querySelector('.home-comic-book'),cover=next.querySelector('.home-comic-cover');
   if(dir&&window.matchMedia('(prefers-reduced-motion: no-preference)').matches){
     const leaf=document.createElement('div');leaf.className='home-comic-leaf '+(dir>0?'forward':'back');leaf.setAttribute('aria-hidden','true');leaf.inert=true;old.removeAttribute('data-home-open');leaf.append(old);cover.parentElement.append(leaf);leaf.addEventListener('animationend',()=>leaf.remove(),{once:true});setTimeout(()=>leaf.remove(),580);
     book.animate([{opacity:.9},{opacity:1}],{duration:250});
   }
   if(focus){const target=next.querySelector(focus);(target&&!target.disabled?target:next.querySelector('[data-home-week]'))?.focus({preventScroll:true});}
   // Keep the comic in the same viewport position despite titles of different lengths.
   const diff=next.getBoundingClientRect().top-prev;if(Math.abs(diff)>2)window.scrollBy(0,diff);
 };
 const turn=(dir,focus)=>{const v=current();if(v)change(v.all[v.number+dir],dir,focus)};
 let start=null,suppress=0;
 root.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-home-swipe]')||e.button!==0||!e.isPrimary||e.target.closest('a')){start=null;return}start={id:e.pointerId,x:e.clientX,y:e.clientY,time:Date.now()}},{passive:true});
 root.addEventListener('pointercancel',()=>{start=null},{passive:true});
 root.addEventListener('pointerup',e=>{const p=start;start=null;if(!p||p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-p.time<1500){suppress=Date.now()+360;turn(dx<0?1:-1)}},{passive:true});
 root.addEventListener('click',e=>{
   if(!e.target.closest('[data-home-comic]'))return;
   if(Date.now()<suppress&&e.detail&&e.target.closest('[data-home-swipe]')){e.preventDefault();e.stopImmediatePropagation();return}
   const btn=e.target.closest('button');if(!btn||btn.disabled)return;
   if(btn.dataset.homeTurn){const dir=+btn.dataset.homeTurn;turn(dir,'[data-home-turn="'+dir+'"]');}
   else if(btn.hasAttribute('data-home-open')){const v=current();if(v)move(routeFor(v.page),true);}
   else if(btn.dataset.homePage){const v=current(),[w,n]=btn.dataset.homePage.split('/').map(Number),dest=resolvePage(state(),w,n);if(v.number!==dest.number)change(dest.page,dest.number>v.number?1:-1,'[data-home-page="'+w+'/'+n+'"]')}
 },true);
 root.addEventListener('change',e=>{if(!e.target.matches('[data-home-week]'))return;const v=current(),dest=resolvePage(state(),+e.target.value);change(dest.page,dest.number>=v.number?1:-1,'[data-home-week]')});
 root.addEventListener('keydown',e=>{if(!e.target.closest('[data-home-swipe]')||!['ArrowLeft','ArrowRight'].includes(e.key)||e.target.closest('a,select,input'))return;e.preventDefault();turn(e.key==='ArrowRight'?1:-1,'[data-home-swipe]')});
}
export function rack(d,w,id,n){
 const {books,page,all}=resolvePage(d,w,n),saved=read('bugle-bookmark',null);
 const marked=all.find(s=>s.w===saved?.w&&s.n===saved?.n);
 return `<div class="ink ink-library"><div class="ink-top">${link(routeFor(page,id),'Back to issue','btn')}<h1>${mast}<span class="ink-sr">The Pregame Bugle</span></h1>${marked?link(routeFor(marked,id),badge+' Week '+marked.w,'btn'):'<span></span>'}</div>
 <div class="ink-browse"><h2>Cover collection</h2><strong>${all.length} covers · ${d.year}</strong></div>
 <label class="ink-search"><span class="ink-sr">Search covers</span><input type="search" placeholder="Find a coach, week or headline" autocomplete="off" data-covers-search></label>
 <p hidden role="status" class="ink-empty">No matching covers. Try a week number or another name.</p>
 ${books.map(b=>`<section class="ink-group"><h2>Week ${b.w} <span>${labels[b.w]||''}</span></h2><div class="ink-collection">${b.pages.map(s=>{
 const keywords=[s.title,s.byline,s.featureLabel,...(s.searchTerms||[]),'Week '+s.w,s.w,num(s),labels[s.w],...(s.n===34?[3,5,4,6]:matchup(d,s)||[]).map(i=>name(i)+' '+short(i))].join(' ');
 return `<a href="${esc(path(routeFor(s,id)))}" data-cover-week="${s.w}" data-cover-key="${esc(keywords.toLowerCase())}"><span class="ink-mini">${art(d,s,'mini')}</span><span>W${s.w} · ${num(s)} · ${s.image?'Original':s.n?'New cover':'Scorebook'}</span><b>${esc(s.title)}</b>${s.featureLabel?'<span class="ink-feature-label">'+esc(s.featureLabel)+'</span>':''}</a>`;
 }).join('')}</div></section>`).join('')}</div>`;
}


// Preserve the previous leaf until the new spread is mounted. Only the turning
// sheet rotates. The facing page remains still, as it would in a bound issue.
function animateTurn(old,dir){
 const stage=document.querySelector('.ink-stage');
 if(!old||!stage||!window.matchMedia('(prefers-reduced-motion: no-preference)').matches)return;
 const small=window.matchMedia('(max-width:740px)').matches;
 const layer=document.createElement('div');
 layer.setAttribute('aria-hidden','true');layer.inert=true;
 layer.className='ink-motion '+(dir>0?'ink-forward':'ink-back')+(small?' ink-single':'');
 const before=small?old:old.children[dir>0?1:0]?.cloneNode(true);
 const after=small?null:stage.firstElementChild.children[dir>0?0:1]?.cloneNode(true);
 function part(cls,el){
   if(!el)return;
   const node=document.createElement('div');node.className=cls;node.append(el);layer.append(node);
 }
 if(!small)part('ink-still',old.children[dir>0?0:1].cloneNode(true));
 part('ink-out',before);part('ink-in',after);
 stage.append(layer);setTimeout(()=>layer.remove(),620);
}
export function fitStrip(){
 for(const el of document.querySelectorAll('.ink-row [aria-current]')){
   const parent=el.parentElement;
   parent.scrollLeft=el.offsetLeft-(parent.clientWidth-el.clientWidth)/2;
 }
}
export function bindReader({state,root,modal,body,dialog,toast,move,copy}){
 const book=()=>document.querySelector('.ink[data-w]');
 const current=()=>{const el=book();return el&&resolvePage(state(),+el.dataset.w,+el.dataset.n)};
 let zoomed=false;
 const status=document.createElement('span');
 status.setAttribute('role','status');status.className='ink-sr';document.body.append(status);
 function openArt(v,dir=0){
   const s=v.page,old=body.querySelector('.ink-poster');
   modal.classList.add('ink-modal');zoomed=true;
   const src=s.image?esc(base+s.image):'';
   dialog(`<div class="ink-viewer">
   <div class="ink-label">Week ${s.w} · ${num(s)}</div>
   <div class="ink-poster" data-flip="art">${art(state(),s,'zoom')}</div>
   <div class="ink-zoom-nav"><button type="button" data-zoom="-1" ${v.number===0?'disabled':''}>Previous</button>
   <span aria-live="polite">${v.number+1} / ${v.all.length}</span>
   <button type="button" data-zoom="1" ${v.number===v.all.length-1?'disabled':''}>Next</button></div>
   <strong>${esc(s.title)}</strong>
   <div class="ink-zoom-tools">${s.url?readLink(s):button('backbook','Back to issue')}${src?`<a class="btn" href="${src}" target="_blank" rel="noopener">Original art</a>`:''}</div></div>`);
   if(old&&dir&&window.matchMedia('(prefers-reduced-motion: no-preference)').matches){
     const poster=body.querySelector('.ink-poster');
     poster.animate([{transform:'perspective(900px) rotateY('+dir*66+'deg)',opacity:.5},{transform:'none',opacity:1}],{duration:310,easing:'ease-out'});
   }
   modal.scrollTop=0;
 }
 function go(s,dir,zoom=false){
   const el=book();if(!el||!s)return;
   const id=+el.dataset.franchise;
   const old=el.querySelector('.ink-book');
   const focus=document.activeElement;
   const which=focus?.dataset.turn,field=focus?.dataset.field,thumb=focus?.dataset.pageNo;
   const pos=el.querySelector('.ink-nav').getBoundingClientRect().top;
   const offset=window.scrollY;
   const bar=window.matchMedia('(min-width:961px)').matches?document.querySelector('.mast').offsetHeight:0;
   move(routeFor(s,id),false,zoom);
   if(zoom){
     openArt(current(),dir);
     body.querySelector('[data-zoom="'+dir+'"]:not(:disabled)')?.focus({preventScroll:true});
   }else{
     if(pos<bar-4||thumb&&focus.closest('.ink-shelf'))window.scrollTo(0,Math.max(0,offset+pos-bar-6));
     animateTurn(old,dir);
     const action=which?'[data-turn="'+which+'"]:not(:disabled)':field==='issueweek'?'[data-field="issueweek"]':thumb?'[data-page-no="'+thumb+'"]':null;
     if(action)(book().querySelector(action)||book().querySelector('[data-field="issueweek"]')).focus({preventScroll:true});
   }
   status.textContent='Week '+s.w+'. '+s.title;
 }
 function turn(dir){
   const v=current();if(!v)return;
   const zoom=modal.open&&zoomed;
   const dest=v.all[v.number+dir];
   if(dest)go(dest,dir,zoom);
 }
 function jump(w,n){
   const v=current();if(!v)return;
   const to=resolvePage(state(),w,n);
   if(to.page.n===v.page.n&&to.page.w===v.page.w)return;
   go(to.page,to.number>v.number?1:-1);
 }
 modal.addEventListener('close',()=>{zoomed=false;modal.classList.remove('ink-modal')});
 document.addEventListener('change',e=>{if(e.target.dataset.field==='issueweek')jump(+e.target.value)});
 document.addEventListener('input',e=>{
   if(!e.target.matches('[data-covers-search]'))return;
   const q=e.target.value.trim().toLowerCase();
   const week=q.match(/^(?:w(?:eek)?\s*)?(\d{1,2})$/);
   let found=0;
   for(const group of root.querySelectorAll('.ink-group')){
     let count=0;
     for(const el of group.querySelectorAll('[data-cover-key]')){
       el.hidden=week?Number(el.dataset.coverWeek)!==Number(week[1]):!el.dataset.coverKey.includes(q);if(!el.hidden)count++;
     }
     group.hidden=!count;found+=count;
   }
   root.querySelector('.ink-empty').hidden=!!found;
 });
 document.addEventListener('keydown',e=>{
   if(!book()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest('input,select,textarea,[contenteditable]')||modal.open&&!zoomed)return;
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();if(!e.repeat)turn(e.key==='ArrowRight'?1:-1);
 });
 let start=null,blockUntil=0;
 document.addEventListener('pointerdown',e=>{
   const target=e.target.closest('[data-flip]');
   if(!target||e.button!==0||!e.isPrimary||e.target.closest('.ink-row,input,select,a')){start=null;return}
   start={x:e.clientX,y:e.clientY,id:e.pointerId,at:Date.now()};
 },{passive:true});
 document.addEventListener('pointercancel',()=>{start=null},{passive:true});
 document.addEventListener('pointerup',e=>{
   const p=start;start=null;
   if(!p||p.id!==e.pointerId)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;
   if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.55||Date.now()-p.at>1500)return;
   blockUntil=Date.now()+350;
   turn(dx<0?1:-1);
 },{passive:true});
 document.addEventListener('click',async e=>{
   if(!book())return;
   if(Date.now()<blockUntil&&e.detail&&e.target.closest('[data-flip]')){e.preventDefault();e.stopImmediatePropagation();return}
   const el=e.target.closest('button');if(!el||el.disabled)return;
   const {turn:step,pageNo,zoom,do:op}=el.dataset;
   if(step||zoom){turn(Number(step||zoom));return}
   if(pageNo){jump(...pageNo.split('/').map(Number));return}
   if(!['enlarge','sharearticle','bookmark','backbook','scores'].includes(op))return;
   const v=current(),s=v.page;
   if(op==='enlarge')openArt(v);
   if(op==='backbook')modal.close();
   if(op==='scores'){const node=root.querySelector('.ink-extras');node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'})}
   if(op==='sharearticle'&&s.url){
     const url=urlFor(s);
     try{if(navigator.share){await navigator.share({title:s.title,url});return}}
     catch(err){if(err.name==='AbortError')return}
     await copy(url);
   }
   if(op==='bookmark'){
     const marked=el.getAttribute('aria-pressed')==='true';
     if(!save('bugle-bookmark',marked?null:{w:s.w,n:s.n}))return toast('Could not store this bookmark on this device.');
     el.setAttribute('aria-pressed',String(!marked));el.querySelector('span').textContent=marked?'Bookmark':'Saved';
     toast(marked?'Bookmark removed':'Saved in All covers on this device');
   }
 },true);
}

