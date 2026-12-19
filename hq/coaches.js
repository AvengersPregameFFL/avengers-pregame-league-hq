import {career,rivalry,stats} from './history.js';
import {featureFiles,honors} from './legacy.js';
import {ids,name,rec,tally,sum,mean,pts,cases} from './league.js';
import {base,pickRows} from './data.js';
import {esc,team,color,div,crest,button,link,legacy,share,heroStat,tools,picker,select,panel,cards,table,row,sec,details,intro,award,trophies,pc,plus} from './ui.js';
const lookup=(d,i)=>d.teams.find(t=>t.id===i);
const anchor=i=>i===1?'Dakota':i===5?'Allysa':name(i);
const record=t=>t.all.join('–');
const coachNav=route=>`<nav class="shortcut coach-nav" aria-label="Coach pages">${[['coaches','Franchises'],['leaders','Coach analytics'],['compare','Coach vs. Coach']].map(([p,label])=>link(p,label,route===p?'on':'')).join('')}</nav>`;
const original=(id,label='Original coach file',cls='btn')=>legacy('coach-'+anchor(id),label,cls);
export function portrait(d,id,priority=false){
 const src=d.issue.portraits?.[id]||"";
 const url=src.startsWith('./')?base+src.slice(2):src;
 return `<div class="face face-${id}" style="--team:${color(id)}">${crest(id,'lg')}<img src="${esc(url)}" alt="${name(id)}’s custom coach portrait" decoding="async" ${priority?'fetchpriority="high"':'loading="lazy"'}></div>`;
}
function photoCard(d,id,priority=false){
 const t=lookup(d,id);
 return link('coach/'+id,`${portrait(d,id,priority)}<div class="coach-caption">
 <div class="tiny" style="color:${color(id)}">${div(id)} division</div>
 <div class="line"><h2>${name(id)}</h2>${crest(id)}</div>
 <strong>${team(id)}</strong>
 <div class="coach-meta"><b>${rec(t.record)}</b> · ${rec(t.all)} all-play</div></div>`,'photo-card')
}
export function directory(d){
 return intro('Official league files','Coaches &amp; franchises','Heroes and Villains · '+d.year,share())+`<div class="stack">${coachNav('coaches')}
 <div class="faces">${[1,3,6,5,2,4,7,8].map((id,i)=>photoCard(d,id,i<4)).join('')}</div>
 ${tools(legacy('accuracy','Optimal lineup tracker'),link('season','Season history','btn'))}</div>`;
}
const metrics=[
 ['All-play win %',1,t=>t.q,pc],
 ['Points scored',1,t=>t.pf,pts],
 ['Points per week',1,t=>t.pf/t.series.length,pts],
 ['Opponent average',0,t=>t.pa/t.series.length,pts],
 ['Lineup efficiency',1,t=>t.eff,pc],
 ['Points left on bench',-1,t=>t.eff===null?null:sum(t.series.map(g=>g.best-g.score)),pts],
 ['Highest weekly score',1,t=>Math.max(...t.series.map(g=>g.score)),pts],
 ['Last 3 weeks avg',1,t=>mean(t.series.slice(-3).map(g=>g.score)),pts],
 ['Wins above all-play expectation',0,t=>t.luck,v=>v.toFixed(2)],
 ['Correct Pick’em picks',1,(t,d)=>pickRows(d).find(x=>x.coach===name(t.id))?.total,String],
 ['Expected wins',1,t=>stats(t).expected,v=>v.toFixed(2)],
 ['Scoring volatility',-1,t=>stats(t).volatility,pts],
 ['Opponent strength',1,t=>t.strength,pc],
 ['Recent all-play win %',1,t=>t.recent,pc]
];
const value=(fmt,x)=>Number.isFinite(x)?fmt(x):'—';
const explain=[
 'Your score against each of the other seven teams every week. Ties earn half a win.',
 'Total regular-season points.', 'Points scored divided by games played.', 'Average score of the teams faced on your schedule.',
 'Total points scored divided by the sum of verified optimal lineup scores.', 'Verified optimum minus actual points across all weeks. Lower is better.',
 'Highest finalized regular-season score.', 'Mean score in up to three most recent finalized games.',
 'Actual wins, with ties counting half, minus expected wins. Positive means a favorable schedule.',
 'Total correct picks from the verified contest ledger.', 'Weekly all-play win fractions added together. A tied score earns half credit.',
 'Population standard deviation in points. Smaller numbers mean steadier scores.',
 'Mean season all-play win rate of scheduled opponents, counting each meeting.', 'All-play win rate across the last three completed weeks or fewer.'
];
function matchupLine(label,a,b,edge=1){
 const [x,y]=[a,b];
 return `<div class="comparison"><b class="${edge>0?'gold':''}">${x}</b><span>${label}</span><b class="${edge<0?'gold':''}">${y}</b></div>`;
}
export function compare(d,a,b,year=0,w=0){
 if(a===b)b=ids.find(i=>i!==a);
 const x=lookup(d,a),y=lookup(d,b);
 if(year&&year!==d.year&&!d.books?.some(t=>t.year===year))year=0;
 const r=rivalry(d,a,b,year),focus=r.weeks.find(g=>g.year===(year||d.year)&&g.w===w)||r.meetings.at(-1)||r.weeks.at(-1);
 const one=r.years.length===1,body=r.weeks.filter(g=>g.year===focus.year);
 const top=Math.max(1,...body.flatMap(g=>[g.a,g.b]));
 const prefix='compare/'+a+'/'+b;
 const run=r.run?name(r.run>0?a:b)+(Math.abs(r.run)===1?' won the last game':' won '+Math.abs(r.run)+' straight'):r.history.length?'Last meeting tied':'No meetings yet';
 const statRows=metrics.map(([label,weight,calc,format])=>{
   const ax=calc(x,d),by=calc(y,d),edge=Number.isFinite(ax)&&Number.isFinite(by)?(ax-by)*weight:0;
   return matchupLine(label,value(format,ax),value(format,by),edge);
 }).join('');
 const face=(t,i)=>link('coach/'+t.id,portrait(d,t.id,true)+'<div class="duel-info"><small>'+div(t.id)+'</small><h2>'+name(t.id)+'</h2><span>'+team(t.id)+'</span></div>','duel-side');
 const when=g=>(one?'':g.year+' · ')+'W'+g.w;
 const line=g=>link('season/'+g.year+'/'+g.w+'/'+a,'<b>'+when(g)+'</b><span>'+(g.post?'Playoffs · '+name(g.diff>0?a:b)+' won':name(a)+' '+pts(g.a)+' / '+name(b)+' '+pts(g.b))+'</span>','line sep play-link');
 const note=g=>g?when(g)+' · '+pts(Math.abs(g.diff)):'—';
 const score=(n,id)=>'<i style="width:'+Math.max(0,n/top*100)+'%;background:'+color(id)+'"></i>';
 const plot=body.map(g=>'<div class="duelbars">'+link(prefix+'/'+year+'/'+g.w,'<b>'+g.w+'</b><span>'+score(g.a,a)+score(g.b,b)+'</span><strong>'+pts(g.a)+' / '+pts(g.b)+'</strong>',(g.w===focus.w?'selected ':'')+(g.met?'met':''))+'</div>').join('');
 return intro('Avengers Pregame · Rivalries','Coach vs. Coach',null,share())+'<div class="stack rival-page" style="--one:'+color(a)+';--two:'+color(b)+'">'+coachNav('compare')+
 '<div class="duel-controls">'+picker('left','First coach',a)+picker('right','Second coach',b)+(r.years.length>1||d.books?.length?select('rivalyear','Season',[[0,'Career'],...[d.year,...(d.books||[]).map(t=>t.year)].map(n=>[n,n])],year):'')+'</div>'+
 '<div class="duel-layout"><div class="stack"><section class="showdown"><div class="duel-top"><span>'+(year||'Career')+' · Head-to-head</span><b>'+run+'</b></div><div class="poster">'+face(x,0)+face(y,1)+'<span class="arena-vs">VS</span></div>'+
 '<div class="duel-result"><strong>'+r.series[0]+'</strong><span>Series wins'+(r.series[2]?' · '+r.series[2]+' tied':'')+'</span><strong>'+r.series[1]+'</strong></div>'+
 '<div class="duel-summary">'+matchupLine('Regular season',r.scheduled[0],r.scheduled[1],r.scheduled[0]-r.scheduled[1])+matchupLine('Playoff wins',r.playoff[0],r.playoff[1],r.playoff[0]-r.playoff[1])+
 matchupLine('Weeks won',r.weekly[0],r.weekly[1],r.weekly[0]-r.weekly[1])+matchupLine('Titles',...r.titles,r.titles[0]-r.titles[1])+
 matchupLine('Points for',...r.totals.map(pts),r.totals[0]-r.totals[1])+matchupLine('Weekly avg',...r.totals.map(v=>pts(v/r.weeks.length)),r.totals[0]-r.totals[1])+
 '<small>Weeks won compares every regular-season score, even when you played different opponents. Ties · '+r.weekly[2]+'.</small><div class="actions">'+button('graphic/duel/'+a+'/'+b+'/'+year,'Share comparison','primary')+link('swap/'+a+'/'+b,'Swap schedules','btn')+'</div></div></section>'+
 panel('Head-to-head history',(r.history.map(line).join('')||'<p>No meetings yet.</p>')+row('Closest regular game',note(r.closest))+row('Largest regular margin',note(r.rout)))+
 details(d.year+' · By the numbers',matchupLine('Coach',name(a),name(b),0)+statRows+'<small>Gold leads each performance category. League all-play includes all seven possible opponents per week.</small>'+link('leaders','Metric definitions','btn'))+
 tools(legacy('coach-comparison','Original comparison'),'<a class="btn" href="'+base+'all-play-records.html">All-play record book</a>')+
 '</div><aside class="stack">'+panel('Weekly scoring · '+focus.year,'<div class="chart-legend"><b>'+name(a)+'</b><b>'+name(b)+'</b></div>'+
 '<p class="muted">Select a week. Gold week numbers mark scheduled games.</p><div class="duel-focus"><b>Week '+focus.w+' · '+(focus.met?'Head-to-head':'All-play')+'</b><h3>'+(focus.diff?name(focus.diff>0?a:b)+' by '+pts(Math.abs(focus.diff)):'Tied on points')+'</h3>'+
 link('season/'+focus.year+'/'+focus.w+'/'+a,'Open game','text-link')+'</div><div class="duel-plot">'+plot+'</div>')+
 panel(d.year+' · League all-play',row(name(a),rec(x.all))+row(name(b),rec(y.all))+link('season/'+d.year+'/0/0/1','All-play standings','btn'))+'</aside></div></div>';
}
export function leaderboard(d,idx){
 const [label,weight,calc,fmt]=metrics[idx],teams=d.teams.slice().sort((a,b)=>{
   const x=calc(a,d),y=calc(b,d);
   return !Number.isFinite(x)?Number(Number.isFinite(y)):!Number.isFinite(y)?-1:(y-x)*(weight||1);
 });
 return intro('League leaderboard','Coach analytics','Through Week '+d.weeks.length,share())+`<div class="stack">${coachNav('leaders')}
 ${select('metric','Ranking metric',metrics.map((m,i)=>[i,m[0]]),idx)}
 ${panel(label,'<p class="muted">'+explain[idx]+'</p>'+teams.map((t,i)=>`<div class="line sep">${link('coach/'+t.id,`${Number.isFinite(calc(t,d))?teams.findIndex(j=>calc(j,d)===calc(t,d))+1:'—'}. ${crest(t.id)} <b>${name(t.id)}</b>`,'row')}<strong>${value(fmt,calc(t,d))}</strong>${link('compare/'+t.id+'/'+(t.id===1?8:1),'Compare','btn')}</div>`).join(''))}
 ${tools(legacy('accuracy','Original coaching analytics & optimal lineups'),link('power','Power rankings','btn'),link('court','Season series & all-play','btn'))}</div>`;
}
export function coachProfile(d,id){
 const t=lookup(d,id),key=anchor(id),p=d.contests.pickem[key]||d.contests.pickem[name(id)]||[],s=d.contests.survivor[key]||d.contests.survivor[name(id)];
 const cups=trophies(d).filter(c=>c[0]===id),peer=career(d,id).rival?.id||(id===1?8:1);
 const avg=t.pf/t.series.length,highest=Math.max(...t.series.map(g=>g.score));
 const total=sum(p.map(x=>x.correct)),complete=p.length>0&&p.every(x=>Number.isFinite(x.games)&&x.games>0);

 const highlights=`<section class="profile-hero" style="--team:${color(id)}">${portrait(d,id,true)}
 <div class="stack"><div class="eyebrow">${div(id)} division · Head coach</div>
 <h1>${name(id)}</h1><div class="row">${crest(id)}<h3>${team(id)}</h3></div>
 <div class="actions">${original(id,'Full coach file','btn primary')}${link('compare/'+id+'/'+peer,'Coach vs. Coach','btn')}</div>
 ${tools(button('pin/'+id,d.me===id?'My franchise ✓':'Make this my HQ'),link('wrapped/'+id,'Season rewind','btn'),button('graphic/coach/'+id,'Share card'))}</div></section>`;
 return `<div class="stack">${coachNav('coaches')}${highlights}
 <div class="grid"><div class="stack">${cards([heroStat('Record',rec(t.record),t.streak+' streak'),heroStat('All-play',rec(t.all),pc(t.q))])}
 ${panel('Coach dashboard',row('Fantasy points',pts(t.pf))+row('Lineup efficiency',value(pc,t.eff))+row('Pick’em',total+' correct'+(complete?' · '+pc(total/sum(p.map(x=>x.games))):''))+row('Lost with a winning lineup available',cases(d.weeks).filter(g=>g.id===id).length)+tools(link('lineup/'+id,'Replay a lineup','btn'),link('season/'+d.year+'/'+d.weeks.length+'/'+id,'Season highlights','btn')))}
 ${panel('Franchise archive',details('Trophy cabinet',(cups.length?cards(cups.map(award)):'<p>No confirmed season titles yet.</p>')+honors(d,id)+link('awards','Trophy room','text-link'),true)+
 details('Pick’em · '+total+' correct',table(['Week','Correct','Games'],p.map(g=>[g.week,g.correct,g.games??'—']))+legacy('pickem','League standings','text-link'))+
 details('Scoring by week','<p>Average · '+pts(avg)+'</p>'+t.series.map(g=>`<div class="duelbars"><b>W${g.w}</b><div class="barline"><i style="width:${g.score/highest*100}%;background:${color(id)}"></i><b>${pts(g.score)}</b></div></div>`).join(''))+
 details('Matchup results',table(['Week','Opponent','Score'],t.series.map(g=>[g.w,link('compare/'+id+'/'+g.opp,name(g.opp),'text-link'),pts(g.score)+' – '+pts(g.against)])))+
 details('Survivor · '+esc(s?.status||'No result'),s?'<p>Revives used · '+esc(s.revives_used)+'</p>'+table(['Week','Pick','Outcome'],s.weeks.map(r=>[r.week,esc(r.pick)||'—',esc(r.outcome)])):'No verified results')+
 details('Draft history',tools(link('draft/'+id,'Draft picks & grades','btn'),legacy('draft-boards','Full draft board'))))}
 </div><aside class="stack">${featureFiles(d,id)}${panel('Franchise tools',tools(link('swap/'+id+'/'+peer,'Schedule Swap','btn'),link('leaders','Coach analytics','btn'),link('rack','Bugle covers','btn')))}
 ${panel('League files',d.teams.filter(x=>x.id!==id).map(x=>link('coach/'+x.id,`<span class="row">${crest(x.id)} ${name(x.id)}</span><b>${rec(x.record)}</b>`,'line sep')).join(''))}</aside></div></div>`;
}
