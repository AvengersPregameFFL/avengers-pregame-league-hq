import {semifinalHeadline} from './final-four.js?v=218';
import {weekly} from './legacy.js';
import {titleWinner,name,ids,pts,cents,rec,seed,bracket,remainingChance,validate,scoreEvents} from './league.js?v=216';
import {portrait} from './coaches.js';
import {homeComic} from './comic.js?v=219';
import {simulatorBanner} from './simulator.js';
import {base,privateDesk,pickRows} from './data.js';
import {crest,icon,esc,pc,team,color,short,date,link,legacy,button,panel,sec,intro,share,cards,row,details,table,rank,tile,heroStat,award,trophies,player,badge,div} from './ui.js';
export function pairings(d){
 const pair=[];
 for(const g of d.live){
  if(g.matchup_id==null||!ids.includes(g.roster_id)||pair.some(p=>p.a.matchup_id===g.matchup_id))continue;
  const m=d.live.find(m=>m.matchup_id===g.matchup_id&&g.roster_id!==m.roster_id);
  if(!m||![g.points,m.points].every(Number.isFinite))continue;
  const champ=d.official.find(r=>r.r===d.week-14&&[r.t1,r.t2].includes(g.roster_id)&&[r.t1,r.t2].includes(m.roster_id));
  const title=d.week===15?[g,m].every(x=>d.seeds.slice(3).includes(x.roster_id)):d.week===16?!!champ:d.week===17?champ?.p===1:false;
  const r=d.teams.map(t=>t.id);
  const [a,b]=[g,m].sort((x,y)=>r.indexOf(x.roster_id)-r.indexOf(y.roster_id));
  const p=champ?.w?Number(champ.w===a.roster_id):remainingChance(d.weeks,a,b);
  pair.push({a,b,key:d.week===16&&title?100+champ.m:g.matchup_id,p,title,label:title?['Wild Card','Semifinal','Championship'][d.week-15]:d.week>14?(champ?.p===3?'Third place':d.week>=16&&!champ&&!d.official.some(q=>q.r===d.week-14&&q.t1&&q.t2)?'Matchup':'Consolation'):'Regular season',winner:champ?.w});
 }
 if(d.week===16&&d.live.length===8){
   for(const g of d.official.filter(g=>g.r===2&&g.t1&&g.t2)){
     const [a,b]=[g.t1,g.t2].map(id=>d.live.find(t=>t.roster_id===id));
     if(a&&b&&a.matchup_id==null&&b.matchup_id==null)pair.push({a,b,key:100+g.m,p:g.w?Number(g.w===g.t1):remainingChance(d.weeks,a,b),title:true,winner:g.w,label:'Semifinal'});
   }
 }
 return pair.sort((a,b)=>Number(b.title)-Number(a.title)||Number([b.a.roster_id,b.b.roster_id].includes(d.me))-Number([a.a.roster_id,a.b.roster_id].includes(d.me)));
}
function status(d){return `<span class="status ${d.online?'fresh':''}">${d.online?'Sleeper':'Saved scores'} · ${date(d.last)}</span>`}
function scoreCard(d,pair){
 const {a,b,p,label,winner}=pair,x=a.roster_id,y=b.roster_id;
 const side=g=>{
   const id=g.roster_id,t=d.teams.find(t=>t.id===id);
   return link('coach/'+id,`${crest(id,'lg')}<h2>${team(id)}</h2><small>${d.weeks.length===14&&d.seeds.includes(id)?'#'+(1+d.seeds.indexOf(id))+' · ':''}${name(id)} · ${rec(t.record)}</small><div class="score" data-score="${id}">${pts(cents(g.points))}</div>`);
 };
 const series=d.weeks.filter(w=>w[x].opp===y),won=series.filter(w=>w[x].diff>0).length,lost=series.filter(w=>w[x].diff<0).length;
 const line=winner?name(winner)+(label==='Championship'?' wins the title.':' wins.'):label==='Wild Card'?`${won===lost?'Season series tied':name(won>lost?x:y)+' leads the series'} ${Math.max(won,lost)}–${Math.min(won,lost)}. Winner faces #1 ${name(d.seeds[0])}.`:label==='Semifinal'?'Winner plays for the league title.':label==='Championship'?'One game for the title.':a.points===b.points?'Tied on points.':name(a.points>b.points?x:y)+' leads by '+pts(Math.abs(cents(a.points)-cents(b.points)))+'.';
 return `<section class="hero" style="--a:${color(x)};--b:${color(y)}"><div class="ribbon"><b>${d.year} ${pair.title?'Playoffs':'Season'} · Week ${d.week}</b></div>
 <h2 class="round-title">${label}</h2><div class="match">${side(a)}<div class="vs">VS</div>${side(b)}</div>
 <div class="herofoot"><div class="line"><span>${name(x)} ${pc(p)}</span><span class="tiny">${winner?'Final':'Win estimate'}</span><span>${pc(1-p)} ${name(y)}</span></div>
 <div class="meter"><i style="width:${p*100}%"></i><b></b></div><p>${line}</p><div class="actions">${link('compare/'+x+'/'+y,icon('coaches')+' Season series','btn primary')}${link('playoffs',icon('cup')+' Bracket','btn soft')}</div></div></section>`;
}
export function cover(d){return homeComic(d);}
export function update(d){
 const liveTop=d.live.filter(g=>g.matchup_id!=null&&cents(g.points)>Math.max(...d.weeks.flatMap(w=>w.slice(1).map(g=>g.score))));
 if(liveTop.length)return 'Record watch · '+liveTop.map(g=>name(g.roster_id)+' '+g.points.toFixed(2)).join(' · ')+' above the single-week high. Pending final scoring.';
 const ev=d.events[0];
 if(ev)return describe(ev);
 const all=d.weeks.flatMap(w=>w.slice(1)),last=d.weeks.at(-1);
 const g=last.slice(1).find(g=>g.score===Math.max(...all.map(x=>x.score)));
 if(g)return 'New scoring high · '+name(g.id)+' put up '+pts(g.score)+' in Week '+g.w+'.';
 return '';
}
const describe=e=>(e.comeback?'Comeback · ':e.flip?'Lead change · ':'')+name(e.id)+(e.delta>=0?' +':' ')+pts(e.delta)+(e.flip?' takes the lead over ':' vs. ')+name(e.opp);
function strip(d,item){
 const side=g=>`<div class="line"><span class="row">${crest(g.roster_id)}${name(g.roster_id)}</span><strong class="value">${pts(cents(g.points))}</strong></div>`;
 return link('live/'+item.key,`<div class="tiny">${item.label} · W${d.week}</div>${side(item.a)}${side(item.b)}`,'game')
}
function marquee(d,pair){
 const {a,b,p,label,winner}=pair,x=a.roster_id,y=b.roster_id;
 const side=(g,i)=>{
  const id=g.roster_id,t=d.teams.find(t=>t.id===id),num=d.seeds.indexOf(id)+1;
  const seed=d.weeks.length===14&&num?'#'+num+' · ':'';
  return link('coach/'+id,`<div class="arena-photo">${portrait(d,id,true)}</div>
   <div class="arena-caption"><small>${seed}${name(id)} · ${rec(t.record)}</small><h2>${short(id)}</h2>
   <strong data-score="${id}">${pts(cents(g.points))}</strong></div>`,'arena-side side-'+i);
 };
 const meetings=d.weeks.filter(w=>w[x].opp===y),wins=meetings.filter(w=>w[x].diff>0).length,loss=meetings.filter(w=>w[x].diff<0).length;
 const note=winner?name(winner)+' wins'+(label==='Championship'?' the title':'')+'.':
 label==='Wild Card'?'Winner faces #1 '+name(d.seeds[0])+' in the semifinals.':label==='Semifinal'?'Winner advances to the championship.':
 label==='Championship'?'Winner takes the league title.':a.points===b.points?'Tied on points.':name(a.points>b.points?x:y)+' leads by '+pts(Math.abs(cents(a.points)-cents(b.points)))+'.';
 const series=meetings.length?('Series · '+(wins===loss?'Tied ':name(wins>loss?x:y)+' ')+Math.max(wins,loss)+'–'+Math.min(wins,loss)):'First meeting';
 return `<section class="arena" style="--a:${color(x)};--b:${color(y)}">
 <header><span class="arena-week">Week ${d.week}</span><h1>${label}</h1>${link('playoffs',icon('cup')+' Bracket','arena-bracket')}</header>
 <div class="arena-match">${side(a,0)}<span class="arena-vs">VS</span>${side(b,1)}</div>
 <div class="arena-info">
 ${winner?'':`<div class="line"><strong>${name(x)} ${pc(p)}</strong><span>Win estimate</span><strong>${pc(1-p)} ${name(y)}</strong></div><div class="meter"><i style="width:${100*p}%"></i><b></b></div>`}
 <p>${note}</p><div class="actions">${link('live/'+pair.key,icon('live')+' View matchup','btn primary')}${link('compare/'+x+'/'+y,series,'btn soft')}</div></div></section>`;
}
function titleCard(d,id){
 return `<section class="champion"><div>${portrait(d,id,true)}</div><div><div class="eyebrow">${icon('cup')} ${d.year} champion</div><h1>${name(id)}</h1><h2>${team(id)}</h2>
 <div class="actions">${link('playoffs','Final bracket','btn primary')}${link('awards','Trophy room','btn')+link('wrapped/'+id,'Season rewind','btn')}</div></div></section>`;
}
function standingsCard(d){
 const rows=d.teams.map((t,i)=>rank(t.id,i+1,short(t.id)+' · '+t.streak,rec(t.record),d.me)).join('');
 const divisions=['Heroes','Villains'].map(key=>{
  const list=d.teams.filter(t=>div(t.id)===key);
  return '<div><h3>'+key+'</h3>'+list.map(t=>link('coach/'+t.id,'<span>'+name(t.id)+'</span><b>'+rec(t.record)+'</b>','line sep play-link')).join('')+'</div>';
 }).join('');
 return panel('',sec('Standings',link('season','By week','text-link'))+'<div class="tiny">Regular season · W1–'+d.weeks.length+'</div>'+rows+details('Division standings','<div class="two">'+divisions+'</div>'),'hq-standings');
}
function postseason(d){
 if(d.weeks.length!==14)return '';
 const odds=d.seeds.slice().sort((a,b)=>d.forecast.odds[b]-d.forecast.odds[a]);
 const winner=titleWinner(d.official);
 const line=id=>{
   const pct=d.forecast.odds[id],out=d.official.some(g=>g.l===id&&(g.r<3||g.p===1));
   return link('coach/'+id,`<span>#${d.seeds.indexOf(id)+1}</span><b>${name(id)}</b><i><i style="width:${100*pct}%;background:${color(id)}"></i></i><strong>${out?'Out':pc(pct)}</strong>`,'title-odds');
 };
 return panel('',sec(winner?'Trophy room':'Title chances',link(winner?'awards':'playoffs',winner?'All honors':'Full bracket','text-link'))+(winner?cards(trophies(d).map(award)):odds.map(line).join('')+details('How estimates work','<p>Past weekly scores are matched against every possible opponent score. Confirmed results lock each round. Open the bracket for the full method.</p>')));
}
function contestCard(d){
 const picks=pickRows(d),champ=d.contests.survivor_champion;
 return panel('',sec('League contests',legacy('primetime','Prime time','text-link'))+
   (picks.length?legacy('pickem',`<span>Pick’em · W${picks[0].week}</span><b>${picks.filter(p=>p.total===picks[0].total).map(p=>esc(p.coach)).join(' / ')} · ${picks[0].total}</b>`,'line sep'):'')+
   legacy('survivor','<span>Survivor</span><b>'+esc(champ?.season===d.year?champ.manager:'In progress')+'</b>','line sep'));
}

function quickLinks(d){
 const tools=[
   ...(d.weeks.length>=12?[['simulator','cup','What If?']]:[]),
   ['compare','coaches','Coach vs. Coach'],[d.me?'wrapped/'+d.me:'film','film','Season rewind'],['awards','cup','Trophies']
 ];
 return '<nav class="action-row" aria-label="League shortcuts">'+tools.map(([route,key,title])=>link(route,icon(key)+'<span>'+title+'</span>')).join('')+'</nav>';
}
function semiDesk(d){
 if(d.year!==2026||d.week!==17||titleWinner(d.official))return '';
 const scores=d.schedule[16]||[];
 const games=[[5,1,39],[2,8,38]].map(([a,b,n])=>{
   const match=d.official.find(g=>g.r===2&&[g.t1,g.t2].includes(a)&&[g.t1,g.t2].includes(b));
   const [x,y]=[a,b].map(id=>scores.find(t=>t.roster_id===id)?.points);
   if(!match||!Number.isFinite(x)||!Number.isFinite(y)||x===y)return null;
   const id=match.w||(x>y?a:b);
   return {id,other:id===a?b:a,confirmed:!!match.w,story:link('news/16/0/'+n,name(a)+' '+x.toFixed(2)+' · '+name(b)+' '+y.toFixed(2)+' →','text-link')};
 });
 if(!games.every(Boolean))return '';
 const pending=games.some(g=>!g.confirmed);
 return panel(pending?'Projected championship':'Championship matchup','<h2>'+games.map(g=>name(g.id)).join(' vs ')+'</h2><p>Third place · '+games.map(g=>name(g.other)).join(' vs ')+'</p>'+(pending?'<p class="gold">Based on Week 16 scores. Awaiting Sleeper’s bracket.</p>':'')+'<div class="eyebrow">Semifinal recaps</div>'+games.map(g=>'<div class="sep">'+g.story+'</div>').join(''),'accent');
}
export function home(d){
 const games=pairings(d),lead=games[0],mine=d.teams.find(t=>t.id===d.me),news=update(d),winner=titleWinner(d.official);
 const semis=d.week===16?games.filter(g=>g.title).sort((g,h)=>d.seeds.indexOf(g.a.roster_id)-d.seeds.indexOf(h.a.roster_id)):[];
 const double=semis.length===2;
 const desk=semiDesk(d);
 const feature=winner?titleCard(d,winner):double?semifinalHeadline(d,semis):desk&&!lead?.title?desk:lead?marquee(d,lead):panel('Scoreboard','No confirmed matchups for Week '+d.week+'. '+link('playoffs','Open playoffs','text-link'));
 const comic=cover(d);
 const card=mine?link('coach/'+d.me,`<div class="row"><div class="my-face">${portrait(d,d.me,true)}</div><div><span class="tiny">My franchise</span><h3>${team(d.me)}</h3></div></div>${row(rec(mine.record)+' · '+mine.streak,rec(mine.all)+' all-play')}`,'panel accent'):'';
 const byes=d.week===15&&d.weeks.length===14&&!winner;
 const phase=winner?'Season complete':d.week===17?'Championship':d.week>=15?'Playoffs':d.weeks.length>=12?'Playoff race':'Regular season';
 const additional=(winner?[]:double?games.filter(g=>!g.title):games.slice(feature===desk?0:1)).map(g=>strip(d,g));
 if(byes)additional.push(link('playoffs','<span class="tiny">First-round byes</span><strong>'+d.seeds.slice(0,3).map(name).join(' · ')+'</strong>','game bye-card'));
 return `<div class="new-home">
 <div class="hq-meta"><div class="eyebrow">${d.year} ${phase}</div>${status(d)}</div>
 ${d.weeks.length>=12&&d.weeks.length<14?simulatorBanner(d):''}
 ${double?feature:''}
 ${news&&!winner?'<div class="flash">'+news+'</div>':''}
 <div class="hq-feature"><div class="stack">${double?'':feature}${lead?.title&&desk?desk:""}${quickLinks(d)}${additional.length?cards(additional,'screen'):''}</div>${comic||standingsCard(d)}</div>
 ${weekly(d)}<div class="hq-below"><div class="stack">${card}${comic?standingsCard(d):records(d)}</div>
 <div class="stack">${postseason(d)}${contestCard(d)}${comic?records(d):''}</div></div>
 ${privateDesk?link('desk',icon('bot')+' Commissioner desk','btn'):''}</div>`;
}
export function model(d){
 const v=validate(d.weeks);
 return details('How these estimates work',`<p>We compare every regular-season score for each team with every score for its opponent. Each week has equal weight. Ties split evenly. The bracket combines each possible path, with official winners locked in.</p><p>For games underway, we keep points already scored and estimate zero-point starters from past scores in their slots. In Week 16 we exclude confirmed NFL finals. A player who finishes on zero can skew this estimate. These are scenarios, not betting lines.</p><p>${v.n?'Walk-forward check · '+v.n+' games from Week 5 onward, each using only earlier results. Mean squared probability error (Brier score) '+v.brier.toFixed(3)+' vs 0.250 for 50/50. Lower is better. Small sample.':'Too few prior weeks to back-test.'}</p>`);
}
export function playoffs(d){
 if(d.weeks.length!==14)return intro('Postseason','Playoff race')+simulatorBanner(d)+link('season','Current standings','btn primary');
 const [a,b,c,x,y]=d.seeds,r=d.forecast;
 const pair=(a,b,p,w)=>`<div class="sep">${[a,b].map((id,i)=>id?link('coach/'+id,`<span class="row">${crest(id)} #${d.seeds.indexOf(id)+1} ${name(id)}</span><strong class="gold">${w?(w===id?'Won':''):p!=null?pc(i?1-p:p):''}</strong>`,'line'):'<div class="muted">Awaiting winner</div>').join('')}</div>`;
 const wild=r.matches.find(g=>g.r===1),s1=r.matches.find(g=>g.r===2&&g.x===a),s2=r.matches.find(g=>g.r===2&&g.x===b),fin=r.matches.find(g=>g.r===3);
 const match=g=>g?pair(g.x,g.y,g.p,g.winner):pair(null,null);
 return intro(d.year+' postseason','Playoff bracket','',share())+`<div class="stack">${semiDesk(d)}${!titleWinner(d.official)&&(d.bracketDelayed||(!d.online&&d.week>15&&!d.official.length))?'<div class="flash">Official bracket unavailable. Unconfirmed games remain open.</div>':''}
 ${cards([panel('W15 · Wild Card',match(wild)+(d.year===2026&&wild?.winner===5&&d.schedule[15]?.some(g=>g.roster_id===5&&g.points===160.48)?link('news/15/0/37','Alyssa 160.48 · Travis 125.10 →','text-link')+(d.pendingWild?'<p>Based on final scores. Sleeper bracket pending.</p>':''):'')+'<p class="muted">Byes · '+[a,b,c].map(name).join(', ')+'</p>','accent'),panel('W16 · Semifinals',(s1?match(s1):pair(a,null))+match(s2),'accent'),panel('W17 · Final',fin?match(fin)+(fin.winner?'<h3 class="gold">'+name(fin.winner)+' wins the championship</h3>':''):pair(s1?.winner,s2?.winner) ,'accent')],'three')}
 ${panel('Championship estimates',d.seeds.slice().sort((a,b)=>r.odds[b]-r.odds[a]).map(i=>`<div class="sep"><div class="line"><span class="row">${crest(i)} ${name(i)}</span><strong class="metric">${pc(r.odds[i])}</strong></div><div class="meter"><i style="width:${r.odds[i]*100}%;background:${color(i)}"></i></div></div>`).join('')+model(d))}
 <div class="actions">${link('live','RedZone','btn primary')}${link('simulator','What If? Simulator','btn')}${link('predictions','My picks','btn')}</div></div>`;
}
export function redzone(d,key){
 const pairs=pairings(d),cur=pairs.find(g=>g.key===Number(key))||pairs[0];
 const lineup=g=>panel(name(g.roster_id)+' · '+pts(cents(g.points)),table(['Starter','Points'],(g.starters||[]).map((p,i)=>[player(d,p),pts(cents(g.starters_points?.[i]??0))])));
 const event=d.events.length?d.events.map(e=>row(describe(e),date(e.last))).join(''):'<p class="muted">Score changes appear here while HQ is open. Checks every 45 seconds.</p>';
 const byes=d.week===15&&d.weeks.length===14?panel('Off this round',row('First-round byes',d.seeds.slice(0,3).map(name).join(' · '))+d.live.filter(g=>g.matchup_id==null&&!d.seeds.includes(g.roster_id)).map(g=>row(name(g.roster_id),'No scheduled game')).join('')):'';
 return intro('Week '+d.week,'RedZone',status(d),button('refresh','Refresh scores')+share())+`<div class="stack">${cards(pairs.map(g=>strip(d,g)),'screen')}${cur?scoreCard(d,cur)+cards([lineup(cur.a),lineup(cur.b)],'two'):panel('Matchups','No posted games.') }${byes}${panel('Scoring feed',event+model(d))}${legacy('league-schedule','Full game center & lineup simulator')}</div>`;
}


function records(d){
 if(d.book.verifiedThroughWeek!==d.weeks.length||d.book.season!==d.year)return legacy('records','League record book');
 const list=[['Longest winning streak','Win streak','snapshot-record'],['Most fantasy points scored','Points for','snapshot-points'],['Highest score','Weekly high','snapshot-weekhigh']];
 const body=list.map(([field,label,target])=>{
  const r=d.book.rows.find(x=>x[2]===field);
  if(!r)return '';
  return legacy(target,`<div><span class="tiny">${label}</span><h3>${esc(r[3])}</h3><small>${esc(r[7])}</small></div><b class="metric gold">${r[6]==='games'?r[5]+' wins':Number(r[5]).toFixed(2)}</b>`,'line sep');
 }).join('');
 return panel('',sec('League leaders',legacy('records','Records','text-link'))+body+link('awards','Trophy room','text-link'));
}
