import {ids,name,rec,tally,sum,mean,pts,cases} from './league.js';
import {base,pickRows} from './data.js';
import {esc,team,color,div,crest,button,link,legacy,share,heroStat,tools,picker,select,panel,cards,table,row,sec,details,intro,award,trophies,pc,plus} from './ui.js';
const lookup=(d,i)=>d.teams.find(t=>t.id===i);
const anchor=i=>i===1?'Dakota':i===5?'Allysa':name(i);
const record=t=>t.all.join('–');
const coachNav=route=>`<nav class="shortcut coach-nav" aria-label="Coach pages">${[['coaches','Franchises'],['leaders','Coach analytics'],['compare','Coach vs. Coach']].map(([p,label])=>link(p,label,route===p?'on':'')).join('')}</nav>`;
const original=(id,label='Original coach file',cls='btn')=>legacy('coach-'+anchor(id),label,cls);
export function portrait(d,id,priority=false){
 const src=d.issue.portraits[id];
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
 ${tools(legacy('teams','Original Coaches page'),legacy('coach-comparison','Original Coach vs. Coach'),legacy('accuracy','Optimal lineup tracker'),link('lab','League analytics','btn'))}</div>`;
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
 ['Correct Pick’em picks',1,(t,d)=>pickRows(d).find(x=>x.coach===name(t.id))?.total,String]
];
const value=(fmt,x)=>Number.isFinite(x)?fmt(x):'—';
function matchupLine(label,a,b,edge=1){
 const [x,y]=[a,b];
 return `<div class="comparison"><b class="${edge>0?'gold':''}">${x}</b><span>${label}</span><b class="${edge<0?'gold':''}">${y}</b></div>`;
}
function bars(d,a,b){
 const top=Math.max(...d.weeks.flatMap(w=>[w[a].score,w[b].score]),1);
 const side=(g,i)=>`<div class="barline"><i style="width:${Math.max(0,g.score/top*100)}%;background:${i?'#efb528':'#4498e9'}"></i><b>${pts(g.score)}</b></div>`;
 return `<div class="line"><strong style="color:#8ac7ff">${name(a)} · top</strong><strong class="gold">${name(b)} · bottom</strong></div>${d.weeks.map(w=>`<div class="duelbars"><b>W${w[a].w}</b><div>${side(w[a],0)}${side(w[b],1)}</div></div>`).join('')}`;
}
export function compare(d,a,b){
 if(a===b)b=ids.find(i=>i!==a);
 const x=lookup(d,a),y=lookup(d,b);
 const matches=x.series.filter(g=>g.opp===b),weekly=d.weeks.map(w=>Math.sign(w[a].score-w[b].score));
 const wins=tally(weekly),losses=tally(weekly.map(v=>-v));
 const statRows=metrics.map(([label,weight,calc,format])=>{
   const ax=calc(x,d),by=calc(y,d),edge=Number.isFinite(ax)&&Number.isFinite(by)?(ax-by)*weight:0;
   return matchupLine(label,value(format,ax),value(format,by),edge);
 }).join('');
 return intro('Coach intelligence','Coach vs. Coach',d.year+' · Through Week '+d.weeks.length,share())+`<div class="stack">
 ${coachNav('compare')}<div class="grid"><div class="stack">
 ${tools(picker('left','First coach',a),picker('right','Second coach',b))}
 <div class="shelf duel">${[x,y].map(t=>link('coach/'+t.id,portrait(d,t.id,true)+`<div class="coach-caption"><h2>${name(t.id)} · ${rec(t.record)}</h2><span>${record(t)} all-play</span></div>`,'photo-card')).join('')}</div>
 ${panel('By the numbers',matchupLine('Coach',name(a),name(b),0)+statRows+'<small>Gold leads the category. Opponent average and schedule luck are descriptive.</small>')}
 ${panel('Head-to-head history',matches.length?matchupLine('Series',rec(tally(matches.map(g=>Math.sign(g.diff)))),rec(tally(matches.map(g=>-Math.sign(g.diff)))),sum(matches.map(g=>Math.sign(g.diff))))+matches.map(g=>matchupLine('Week '+g.w,pts(g.score),pts(g.against),g.diff)).join(''):'<p>No meetings so far.</p>')}
 ${panel('Every week against each other',matchupLine('All-play',wins.join('–'),losses.join('–'),wins[0]-wins[1])+tools(link('rivals/'+a+'/'+b,'Series history','btn'),link('swap/'+a+'/'+b,'Swap schedules','btn')))}
 </div><aside class="stack">${panel('Weekly scoring comparison',bars(d,a,b))}${legacy('coach-comparison','Open original Coach vs. Coach')}
 <a class="btn" href="${base}all-play-records.html">Full all-play record book</a></aside></div></div>`;
}
export function leaderboard(d,idx){
 const [label,weight,calc,fmt]=metrics[idx],teams=d.teams.slice().sort((a,b)=>{
   const x=calc(a,d),y=calc(b,d);
   return !Number.isFinite(x)?1:!Number.isFinite(y)?-1:(y-x)*(weight||1);
 });
 return intro('League leaderboard','Coach analytics','Through Week '+d.weeks.length,share())+`<div class="stack">${coachNav('leaders')}
 ${select('metric','Ranking metric',metrics.map((m,i)=>[i,m[0]]),idx)}
 ${panel(label,teams.map((t,i)=>`<div class="line sep">${link('coach/'+t.id,`${i+1}. ${crest(t.id)} <b>${name(t.id)}</b>`,'row')}<strong>${value(fmt,calc(t,d))}</strong>${link('compare/'+t.id+'/'+(t.id===1?8:1),'Compare','btn')}</div>`).join(''))}
 ${tools(legacy('accuracy','Original coaching analytics & optimal lineups'),link('power','Power rankings','btn'),link('court','The Courtroom','btn'))}</div>`;
}
export function coachProfile(d,id){
 const t=lookup(d,id),key=anchor(id),p=d.contests.pickem[key]||d.contests.pickem[name(id)]||[],s=d.contests.survivor[key]||d.contests.survivor[name(id)];
 const cups=trophies(d).filter(c=>c[0]===id),peer=id===1?8:1;
 const avg=t.pf/t.series.length,highest=Math.max(...t.series.map(g=>g.score));
 const total=sum(p.map(x=>x.correct)),complete=p.every(x=>Number.isFinite(x.games)&&x.games>0);
 const archives=[...d.archives,d.history].sort((a,b)=>b.season-a.season);
 const highlights=`<section class="profile-hero" style="--team:${color(id)}">${portrait(d,id,true)}
 <div class="stack"><div class="eyebrow">${div(id)} division · Head coach</div>
 <h1>${name(id)}</h1><div class="row">${crest(id)}<h3>${team(id)}</h3></div>
 <div class="actions">${original(id,'Full coach file','btn primary')}${link('compare/'+id+'/'+peer,'Coach vs. Coach','btn')}</div>
 ${tools(button('pin/'+id,d.me===id?'My franchise ✓':'Make this my HQ'),button('graphic/coach/'+id,'Share card'))}</div></section>`;
 return `<div class="stack">${coachNav('coaches')}${highlights}
 <div class="grid"><div class="stack">${cards([heroStat('Record',rec(t.record),t.streak+' streak'),heroStat('All-play',rec(t.all),pc(t.q))])}
 ${panel('Coach dashboard',row('Fantasy points',pts(t.pf))+row('Lineup efficiency',value(pc,t.eff))+row('Pick’em',total+' correct'+(complete?' · '+pc(total/sum(p.map(x=>x.games))):''))+row('Lost with a winning lineup available',cases(d.weeks).filter(g=>g.id===id).length)+tools(link('court/'+id,'Courtroom verdict','btn'),link('news/'+d.weeks.length+'/'+id,'Franchise Bugle','btn')))}
 ${panel('Career file',details('Season & career records',table(['Year','Record','All-play','Points'],archives.map(y=>{const a=y.coaches[name(id)];return [y.season,rec([a.wins,a.losses,a.ties]),rec([a.all_play.wins,a.all_play.losses,a.all_play.ties]),a.points.toFixed(2)]}))+original(id,'Open full career view','text-link'))+
 details('Trophy cabinet',cups.length?cards(cups):'<p>No confirmed titles yet.</p>',true)+
 details('Pick’em · '+total+' correct',table(['Week','Correct','Games'],p.map(g=>[g.week,g.correct,g.games??'—']))+legacy('pickem','League standings','text-link'))+
 details('Scoring by week','<p>Average · '+pts(avg)+'</p>'+t.series.map(g=>`<div class="duelbars"><b>W${g.w}</b><div class="barline"><i style="width:${g.score/highest*100}%;background:${color(id)}"></i><b>${pts(g.score)}</b></div></div>`).join(''))+
 details('Matchup results',table(['Week','Opponent','Score'],t.series.map(g=>[g.w,link('compare/'+id+'/'+g.opp,name(g.opp),'text-link'),pts(g.score)+' – '+pts(g.against)])))+
 details('Survivor · '+esc(s?.status),s?'<p>Revives used · '+esc(s.revives_used)+'</p>'+table(['Week','Pick','Outcome'],s.weeks.map(r=>[r.week,esc(r.pick)||'—',esc(r.outcome)])):'No verified results')+
 details('Draft history',tools(link('draft/'+id,'Draft picks & grades','btn'),legacy('draft-boards','Full draft board'))))}
 </div><aside class="stack">${panel('Franchise tools',tools(link('rivals/'+id+'/'+peer,'Rivalries','btn'),link('swap/'+id+'/'+peer,'Schedule Swap','btn'),link('leaders','Coach analytics','btn'),original(id),legacy('teams','Original Coaches page')))}
 ${panel('League files',d.teams.filter(x=>x.id!==id).map(x=>link('coach/'+x.id,`<span class="row">${crest(x.id)} ${name(x.id)}</span><b>${rec(x.record)}</b>`,'line sep')).join(''))}</aside></div></div>`;
}
