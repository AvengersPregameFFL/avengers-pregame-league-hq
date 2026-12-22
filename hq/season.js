import {name,ids,standings,rec,pts,titleWinner} from './league.js';
import {row,link,esc,crest,share,sec,color,legacy,panel,select,details,tools,pc,div} from './ui.js';
import {issues} from './comic.js';
import {base} from './data.js';

const route=(year,w,id=0,mode=0)=>['season',year,w,id,mode].join('/');
const byRecord=(rows,all)=>all?[...rows].sort((x,y)=>y.q-x.q||y.pf-x.pf):rows;
const winners=weeks=>weeks.flatMap(row=>row.slice(1).filter(g=>g.diff>0||g.diff===0&&g.id<g.opp));
export function moments(weeks,id=0){
 const scores=weeks.flatMap(w=>w.slice(1)).filter(g=>!id||g.id===id);
 const games=winners(weeks).filter(g=>!id||[g.id,g.opp].includes(id));
 const best=scores.slice().sort((a,b)=>b.score-a.score)[0];
 const close=games.slice().sort((a,b)=>a.diff-b.diff)[0];
 const loss=scores.filter(g=>g.diff<0).sort((a,b)=>b.score-a.score)[0];
 const rout=games.slice().sort((a,b)=>b.diff-a.diff)[0];
 return [['Weekly high',best,pts(best.score)],['Closest finish',close,pts(close.diff)],['Highest losing score',loss,pts(loss?.score)],['Largest margin',rout,pts(rout.diff)]].filter(x=>x[1]);
}
function movement(t,previous){
 const shift=previous.findIndex(r=>r.id===t.id);
 return shift<0?'':String(shift+1);
}
function board(year,w,id,mode,list,previous){
 const order=byRecord(list,mode),prior=byRecord(previous,mode);
 const line=(t,i)=>{
   const last=movement(t,prior),move=last?Number(last)-i-1:0;
   return link(route(year,w,id===t.id?0:t.id,mode),`<b>${i+1}</b><span class="row">${crest(t.id)}<span>${name(t.id)}<small class="block">${div(t.id)}</small></span></span>
   <span class="${move>0?'up':move<0?'down':'muted'}">${move>0?'+':''}${move||'–'}</span>
   <strong>${rec(mode?t.all:t.record)}</strong><span>${mode?pc(t.q):pts(t.pf)}</span>`,'sb-row'+(id===t.id?' current':''));
 };
 return `<div class="panel sb-board">${sec('Standings','<span class="tiny">Through W'+w+'</span>')}
 <div class="sb-switch">${['Record','All-play'].map((x,i)=>link(route(year,w,id,i),x,i===mode?'chosen':'')).join('')}</div>
 <div class="sb-row sb-label"><span>#</span><span>Coach</span><span>Move</span><span>W–L</span><span>${mode?'Win %':'Points'}</span></div>
 ${order.map(line).join('')}<p class="muted">${mode?'Each score faces the other seven scores that week. Ties count as half a win.':'Sorted by wins, then points scored. Move shows the change in rank since the previous week.'}</p></div>`;
}
function form(year,weeks,id,w,mode){
 const max=Math.max(1,...weeks.map(row=>row[id].score));
 const game=weeks[w-1][id];
 return `<section class="panel sb-form" style="--club:${color(id)}">
 ${sec(name(id)+' · Weekly scores','<span class="tiny">'+year+'</span>')}
 <div class="sb-bars">${weeks.map(row=>{
   const g=row[id],outcome=g.diff>0?'W':g.diff<0?'L':'T';
   return link(route(year,g.w,id,mode),`<i style="height:${Math.max(4,86*g.score/max)}%"></i><b>${g.w}</b>`,g.w===w?'current':'').replace('<a ',`<a aria-label="Week ${g.w}, ${outcome} against ${name(g.opp)}, ${pts(g.score)} to ${pts(g.against)}" `);
 }).join('')}</div>
 <div class="sb-result"><b>W${w} · ${game.diff>0?'Win':game.diff<0?'Loss':'Tie'}</b><span>vs. ${name(game.opp)}</span><strong>${pts(game.score)} – ${pts(game.against)}</strong></div></section>`;
}
export function seasonPage(d,year,week,coach,mode){
 if(d.opening&&(!year||year===d.year))year=d.books[0].year;
 const current=!year||year===d.year,book=current?d:d.books.find(b=>b.year===year);
 if(!book)return panel('Season unavailable',link('season','Current season','text-link'));
 const weeks=book.weeks,y=book.year,last=weeks.length,w=week>0&&week<=last?week:last;
 const id=ids.includes(coach)?coach:0,sort=mode===1?1:0;
 const rows=standings(weeks.slice(0,w)),previous=w===1?[]:standings(weeks.slice(0,w-1));
 const focus=id||byRecord(rows,sort)[0].id;
 const years=[...(d.opening?[]:[d.year]),...d.books.map(b=>b.year).sort((a,b)=>b-a)];
 const selected=weeks[w-1].slice(1).filter(g=>g.id<g.opp).sort((a,b)=>Number([b.id,b.opp].includes(id))-Number([a.id,a.opp].includes(id))||Math.abs(a.diff)-Math.abs(b.diff));
 const story=current?issues(d).find(x=>x.w===w)?.pages||[]:book.stories.filter(x=>x.w===w);
 const match=g=>{
   const side=(i,value,won)=>`<span class="sb-side ${won?'victor':''}"><span>${name(i)}</span><strong>${pts(value)}</strong></span>`;
   const content=side(g.id,g.score,g.diff>0)+side(g.opp,g.against,g.diff<0)+`<small>${g.diff?name(g.diff>0?g.id:g.opp)+' by '+pts(Math.abs(g.diff)):'Tied'}</small>`;
   return current?link('compare/'+g.id+'/'+g.opp,content,'sb-game'):'<div class="sb-game">'+content+'</div>';
 };
 const picks=weeks.map((r,j)=>link(route(y,j+1,id,sort),j+1,w===j+1?'chosen':'').replace('<a ','<a aria-label="Week '+(j+1)+'" '+(w===j+1?'aria-current="true" ':''))).join('');
 const hero=titleWinner(d.official);
 const title=current?(hero?name(hero):null):book.champion;
 const finals=current?d.official.filter(x=>x.w&&x.l&&(x.r<3||x.p===1)).map(x=>[x.r,name(x.w),name(x.l)]):book.postseason||[];
 return `<div class="stack sb" data-book="${y}" data-week="${w}" data-mode="${sort}">
 <div class="line sb-header"><div><div class="eyebrow">Avengers Pregame · ${y}</div><h1>Season book</h1></div>${tools(years.length>1?select('bookyear','Season',years.map(x=>[x,x]),y):'',select('bookcoach','Weekly scores',[[0,'Leader'],...ids.map(i=>[i,name(i)])],id),share())}</div>
 <section class="sb-weeks panel"><div class="line"><h2>Week ${w}</h2><span>Regular season</span></div><div>${picks}</div></section>
 <div class="sb-columns"><div class="stack">
 ${form(y,weeks,focus,w,sort)}
 <section class="panel">${sec('Week '+w+' results',current?link('film/'+w,'Rewind','text-link'):'')}<div class="sb-games">${selected.map(match).join('')}</div>
 ${story.length?details('Week '+w+' Bugle · '+story.length+' '+(story.length===1?'story':'stories'),story.map(s=>current?link('news/'+w+'/0/'+s.n,esc(s.title),'sb-story'):`<a class="sb-story" href="${esc(base+s.url)}">${esc(s.title)}</a>`).join('')):''}</section>
 <section class="panel">${sec((id?name(id)+' · ':'')+'Season highlights','<span class="tiny">W1–'+last+'</span>')}
 <div class="sb-games">${moments(weeks,id).map(([label,g,value])=>link(route(y,g.w,id,sort),`<span class="tiny">${label}</span><strong>${value}</strong><span>W${g.w} · ${name(g.id)} vs. ${name(g.opp)}</span>`,'sb-game sb-moment')).join('')}</div></section>
 </div><div class="stack">${board(y,w,id,sort,rows,previous)}
 <section class="panel">${sec('Postseason',current?link('playoffs','Bracket','text-link'):'')}
 ${title?'<h3 class="gold">'+esc(title)+' · League champion</h3>':''}
 ${finals.slice().sort((a,b)=>a[0]-b[0]).map(([r,a,b])=>'<div class="line sep"><span>W'+(14+r)+'</span><strong>'+esc(a)+' beat '+esc(b)+'</strong></div>').join('')||'<p class="muted">No confirmed playoff winners yet.</p>'}
 ${!current&&book.survivor?'<p>Survivor · '+esc(book.survivor)+'</p>':''}</section>
 ${!current&&book.format?details('Season rules',row('Franchises',book.format.franchises)+row('Points per catch',book.format.receptionPoints)+row('Passing touchdown',book.format.passingTouchdownPoints)+row('FLEX slots',book.format.flex)):''}
 ${current?tools(link('wrapped/'+focus,'Season rewind','btn'),link('lineup/'+focus+'/'+w,'Replay this lineup','btn'),link('awards','Trophy room','btn'),legacy('records','Record book'),link('leaders','Rank coaches','btn')):details('Published stories',book.stories.map(s=>`<a class="sb-story" href="${esc(base+s.url)}">W${s.w} · ${esc(s.title)}</a>`).join(''))}
 </div></div>${d.unavailable.length?'<p class="muted">Incomplete season archive · '+d.unavailable.join(', ')+'</p>':''}</div>`;
}
