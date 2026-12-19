import {name,ids,pts,cents,rec,seed,bracket,remainingChance,validate,scoreEvents} from './league.js';
import {portrait} from './coaches.js';
import {base,privateDesk,pickRows} from './data.js';
import {crest,icon,esc,pc,team,color,short,date,link,legacy,button,panel,sec,intro,share,cards,row,details,table,rank,tile,heroStat,award,trophies,player,badge,div} from './ui.js';
export function pairings(d){
 const pair=[];
 for(const g of d.live){
  if(g.matchup_id==null||!ids.includes(g.roster_id)||pair.some(p=>p.key===g.matchup_id))continue;
  const m=d.live.find(m=>m.matchup_id===g.matchup_id&&g.roster_id!==m.roster_id);
  if(!m||![g.points,m.points].every(Number.isFinite))continue;
  const champ=d.official.find(r=>r.r===d.week-14&&[r.t1,r.t2].includes(g.roster_id)&&[r.t1,r.t2].includes(m.roster_id));
  const title=d.week===15?[g,m].every(x=>d.seeds.slice(3).includes(x.roster_id)):d.week===16?!!champ:d.week===17?champ?.p===1:false;
  const r=d.teams.map(t=>t.id);
  const [a,b]=[g,m].sort((x,y)=>r.indexOf(x.roster_id)-r.indexOf(y.roster_id));
  const p=champ?.w?Number(champ.w===a.roster_id):remainingChance(d.weeks,a,b);
  pair.push({a,b,key:g.matchup_id,p,title,label:title?['Wild Card','Semifinal','Championship'][d.week-15]:d.week>14?(champ?.p===3?'Third place':'Consolation'):'Regular season',winner:champ?.w});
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
 const line=winner?name(winner)+(label==='Championship'?' wins the title.':' wins.'):label==='Wild Card'?`${won===lost?'Season series tied':'Regular season'} ${won}–${lost}. Winner faces #1 ${name(d.seeds[0])}.`:label==='Semifinal'?'Winner plays for the league title.':label==='Championship'?'One game for the title.':a.points===b.points?'Tied on points.':name(a.points>b.points?x:y)+' leads by '+pts(Math.abs(cents(a.points)-cents(b.points)))+'.';
 return `<section class="hero" style="--a:${color(x)};--b:${color(y)}"><div class="ribbon"><b>${d.year} ${pair.title?'Playoffs':'Season'} · Week ${d.week}</b></div>
 <h1>${label}</h1><div class="match">${side(a)}<div class="vs">VS</div>${side(b)}</div>
 <div class="herofoot"><div class="line"><span>${name(x)} ${pc(p)}</span><span class="tiny">${winner?'Final':'Win estimate'}</span><span>${pc(1-p)} ${name(y)}</span></div>
 <div class="meter"><i style="width:${p*100}%"></i><b></b></div><p>${line}</p><div class="actions">${link('live/'+pair.key,icon('live')+' Matchup','btn primary')}${link('playoffs',icon('cup')+' Bracket','btn soft')}</div></div></section>`;
}
export function cover(d){
 const c=d.issue.cards[0];
 return `<a class="cover" href="#hq/news"><img loading="lazy" src="${esc(d.issue.archive?.find(s=>s.url===c.url)?.large||base+c.image)}" alt=""><div><div class="eyebrow">Pregame Bugle · ${esc(d.issue.serial)}</div><h2>${esc(c.title)}</h2><p>${esc(c.sub)}</p><span class="text-link">Open the Bugle</span></div></a>`;
}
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
export function home(d){
 const games=pairings(d),lead=games[0],mine=d.teams.find(t=>t.id===d.me),news=update(d);
 const form=d.teams.slice().sort((a,b)=>b.power-a.power),picks=pickRows(d);
 const tableRows=d.teams.map((t,i)=>rank(t.id,i+1,d.weeks.length===14?d.seeds.includes(t.id)?'#'+(1+d.seeds.indexOf(t.id))+' · '+(d.seeds.indexOf(t.id)<3?'Round 1 bye':'Wild Card'):'Outside title bracket':div(t.id),rec(t.record),d.me)).join('');
 const card=mine?link('coach/'+d.me,`<div class="row"><div class="my-face">${portrait(d,d.me,true)}</div><div><span class="tiny">My franchise</span><h3>${team(d.me)}</h3></div></div>${row(rec(mine.record)+' · '+mine.streak,'Power #'+(form.indexOf(mine)+1))}<div class="gold">Open my report</div>`,'panel accent'):'';
 const desktop=privateDesk?link('desk',icon('bot')+' Commissioner desk','btn'):'';
 return `<div class="line sectionhead" style="margin-bottom:14px"><div class="eyebrow">${icon('live')} League HQ</div>${status(d)}</div>
 <div class="grid"><div class="stack">${simulator(d)}${news?'<div class="flash">'+news+'</div>':''}
 ${lead?scoreCard(d,lead):panel('Scoreboard','No confirmed pairings for Week '+d.week+'. '+link('playoffs','Open playoffs','text-link'))}
 ${games.length>1?cards(games.slice(1).map(g=>strip(d,g)).concat([link('live',`<div class="eyebrow">${icon('live')} RedZone</div><h3 style="margin:10px 0">All games &amp; lineups</h3><small>Scores, lead changes and the title race</small>`,'game')]),'screen'):''}
 <nav class="shortcut" aria-label="Coach tools">${link('coaches',icon('coaches')+' Coaches')}${link('compare','Coach vs. Coach')}${link('lab','Analytics')}</nav>
 ${cover(d)}${sec('Inside the league',link('lab','All analytics','text-link'))}
 ${cards([tile('swap','swap','Schedule Swap','Trade schedules. Keep the scores.'),tile('court','court','The Courtroom','Find the lineup that would have won.'),tile('rivals','rivals','Rivalries','Every meeting, margin and grudge.'),tile('film','film','Season rewind','Replay the season, week by week.')])}</div>
 <aside class="stack">${card}${panel('',sec(d.weeks.length===14?'Final standings':'Standings',legacy('standings','Full table','text-link'))+tableRows)}
 ${panel('',sec('Power rankings',link('power','All eight','text-link'))+form.slice(0,3).map((t,i)=>rank(t.id,i+1,rec(t.all)+' all-play',t.power.toFixed(1),d.me)).join(''))}
 ${records(d)}
 ${panel('League contests',row('Pick’em · W'+picks[0].week,esc(picks[0].coach)+' · '+picks[0].total)+details('Show all eight coaches',table(['Coach','Correct picks'],picks.map(p=>[esc(p.coach),p.total])))+row('Survivor',esc(d.contests.survivor_champion?.manager||'In progress'))+'<div class="actions">'+legacy('pickem','Pick’em')+legacy('survivor','Survivor')+'</div>')}
 ${desktop}${legacy('home','Original HQ · Install & alerts')}
 <div class="actions"><a class="btn" href="https://sleeper.com/leagues/${window.APSeason.leagueId}">Sleeper</a><a class="btn" href="https://discord.com/channels/1385692871704973473/1551370792695242763">War Room</a></div></aside></div>`;
}
export function model(d){
 const v=validate(d.weeks);
 return details('How these estimates work',`<p>We compare every regular-season score for each team with every score for its opponent. Each week has equal weight. Ties split evenly. The bracket combines each possible path, with official winners locked in.</p><p>For games underway, we keep points already scored and estimate each zero-point starter from that slot’s past scores. A player who finishes on zero can skew this estimate. These are scenarios, not betting lines.</p><p>${v.n?'Walk-forward check · '+v.n+' games from Week 5 onward, each using only earlier results. Mean squared probability error (Brier score) '+v.brier.toFixed(3)+' vs 0.250 for 50/50. Lower is better. Small sample.':'Too few prior weeks to back-test.'}</p>`);
}
export function playoffs(d){
 if(d.weeks.length!==14)return intro('Postseason','Playoff race')+legacy('standings','Open the What If simulator');
 const [a,b,c,x,y]=d.seeds,r=d.forecast;
 const pair=(a,b,p,w)=>`<div class="sep">${[a,b].map((id,i)=>id?link('coach/'+id,`<span class="row">${crest(id)} #${d.seeds.indexOf(id)+1} ${name(id)}</span><strong class="gold">${w?(w===id?'Won':''):p!=null?pc(i?1-p:p):''}</strong>`,'line'):'<div class="muted">Awaiting winner</div>').join('')}</div>`;
 const wild=r.matches.find(g=>g.r===1),s1=r.matches.find(g=>g.r===2&&g.x===a),s2=r.matches.find(g=>g.r===2&&g.x===b),fin=r.matches.find(g=>g.r===3);
 const match=g=>pair(g.x,g.y,g.p,g.winner);
 return intro('Road to the championship','Endgame HQ','Five franchises · Three rounds · One champion',share())+`<div class="stack">${d.bracketDelayed||(!d.online&&d.week>15)?'<div class="flash">Official bracket unavailable. Unconfirmed games remain open.</div>':''}
 ${cards([panel('W15 · Wild Card',match(wild)+'<p class="muted">Byes · '+[a,b,c].map(name).join(', ')+'</p>','accent'),panel('W16 · Semifinals',(s1?match(s1):pair(a,null))+match(s2),'accent'),panel('W17 · Final',fin?match(fin)+(fin.winner?'<h3 class="gold">'+name(fin.winner)+' wins the championship</h3>':''):pair(s1?.winner,s2?.winner) ,'accent')],'three')}
 ${panel('Championship estimates',d.seeds.slice().sort((a,b)=>r.odds[b]-r.odds[a]).map(i=>`<div class="sep"><div class="line"><span class="row">${crest(i)} ${name(i)}</span><strong class="metric">${pc(r.odds[i])}</strong></div><div class="meter"><i style="width:${r.odds[i]*100}%;background:${color(i)}"></i></div></div>`).join('')+model(d))}
 <div class="actions">${link('live','RedZone','btn primary')}${legacy('road-to-championship','What If simulator')}</div></div>`;
}
export function redzone(d,key){
 const pairs=pairings(d),cur=pairs.find(g=>g.key===Number(key))||pairs[0];
 const lineup=g=>panel(name(g.roster_id)+' · '+pts(cents(g.points)),table(['Starter','Points'],(g.starters||[]).map((p,i)=>[player(d,p),pts(cents(g.starters_points?.[i]??0))])));
 const event=d.events.length?d.events.map(e=>row(describe(e),date(e.last))).join(''):'<p class="muted">Score changes appear here while HQ is open. Checks every 45 seconds.</p>';
 const byes=d.week===15&&d.weeks.length===14?panel('Off this round',row('First-round byes',d.seeds.slice(0,3).map(name).join(' · '))+d.live.filter(g=>g.matchup_id==null&&!d.seeds.includes(g.roster_id)).map(g=>row(name(g.roster_id),'No scheduled game')).join('')):'';
 return intro('Week '+d.week,'RedZone',status(d),button('refresh','Refresh scores'))+`<div class="stack">${cards(pairs.map(g=>strip(d,g)),'screen')}${cur?scoreCard(d,cur)+cards([lineup(cur.a),lineup(cur.b)],'two'):panel('Matchups','No posted games.') }${byes}${panel('Scoring feed',event+model(d))}${legacy('league-schedule','Full game center & lineup simulator')}</div>`;
}


function records(d){
 if(d.book.verifiedThroughWeek!==d.weeks.length)return legacy('records','League record book');
 const list=[['Longest winning streak','Win streak','snapshot-record'],['Most fantasy points scored','Points for','snapshot-points'],['Highest score','Weekly high','snapshot-weekhigh']];
 const body=list.map(([field,label,target])=>{
  const r=d.book.rows.find(x=>x[2]===field);
  if(!r)return '';
  return legacy(target,`<div><span class="tiny">${label}</span><h3>${esc(r[3])}</h3><small>${esc(r[7])}</small></div><b class="metric gold">${r[6]==='games'?r[5]+' wins':Number(r[5]).toFixed(2)}</b>`,'line sep');
 }).join('');
 return panel('',sec('League leaders',legacy('records','Records','text-link'))+body+link('awards','Trophy room','text-link'));
}
function simulator(d){
 if(d.weeks.length>=14||d.weeks.length<12)return '';
 return `<a class="panel accent" href="${base}${privateDesk?'index':'classic'}.html?simulator=1#standings"><span class="eyebrow">Final ${14-d.weeks.length} ${d.weeks.length===13?'week':'weeks'}</span><h2>What If? Playoff Simulator</h2><p>Pick the winners and see who gets a bye.</p></a>`;
}

