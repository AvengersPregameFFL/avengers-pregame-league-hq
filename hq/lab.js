import {scheduleRows} from './history.js';
import {name,ids,standings,rec,pts,cents,swap,seed,tally,cases,bestLineup,sum,mean,replayMove,courtCase} from './league.js';
import {base,pickRows} from './data.js';
import {portrait} from './coaches.js';
import {esc,pc,plus,crest,color,short,team,div,share,link,legacy,button,panel,intro,cards,sec,row,details,table,select,picker,tools,player,rank,heroStat,badge,tile,trophies,award,game} from './ui.js';
export const order=arr=>arr.slice().sort((a,b)=>b.power-a.power);
export const grade=t=>t.eff===null?'—':t.eff>=.94?'A':t.eff>=.9?'B':t.eff>=.86?'C':t.eff>=.82?'D':'F';
const byId=(teams,id)=>teams.find(t=>t.id===id);
const tape=games=>'<div class="tape">'+games.map(g=>`<span class="${g.changed?'changed':''}"><small>W${g.w}</small>${g.diff>0?'W':g.diff<0?'L':'T'}</span>`).join('')+'</div>';
export function hub(d){
 const items=[
  tile('leaders','coaches','Coach rankings','Compare scoring, luck, lineup choices and form.'),
  tile('power','lab','Power rankings','Track form and schedule luck.'),
  tile('lineup','live','One lineup change','Test a bench decision in any completed game.'),
  tile('swap','swap','Schedule Swap','Swap opponents or play perfect lineups.'),
  tile('draft','draft','Draft Autopsy','Compare each pick with the players still available.'),
  tile('trades','swap','Trade Autopsy','Check the points each side started.'),
  tile('shame','court','Hall of Shame','Blowouts, bench mistakes and brutal losses.')
 ];
 if(d.archives.length)items.push(tile('dynasty','cup','Dynasty Index','Compare seasons and championships.'));
 return intro('Regular season · '+d.year,'League analytics')+cards(items,'three');
}
export function power(d,w){
 const weeks=d.weeks.slice(0,w),list=order(standings(weeks)),prior=w>1?order(standings(weeks.slice(0,-1))):[];
 return intro('Weekly index','Power rankings','An editorial formula. Open a team for its full report.',share())+`<div class="grid"><div class="stack">
 ${select('period','Through week',weeksList(d),w)}
 ${panel('',list.map((t,i)=>{const diff=prior.findIndex(x=>x.id===t.id)-i;return rank(t.id,i+1,(prior.length&&diff?plus(diff)+' places · ':'')+rec(t.record)+' · '+rec(t.all)+' all-play',t.power.toFixed(1),d.me)}).join(''))}
 ${panel('Inside the rankings','<p>45% all-play win share, 25% last three weeks’ all-play, 15% opponents’ all-play strength and 15% lineup efficiency. A tie earns half a win. An unverified efficiency value uses all-play instead.</p>'+table(['Coach','Last 3','Opp.','Lineup'],list.map(t=>[name(t.id),pc(t.recent),pc(t.strength),t.eff===null?'—':pc(t.eff)])))}</div>
 ${panel('Schedule luck','<p class="muted">Actual wins minus expected wins against a random opponent each week.</p>'+table(['Coach','Expected','Swing'],list.slice().sort((a,b)=>b.luck-a.luck).map(t=>[name(t.id),(t.q*w).toFixed(2),plus(+t.luck.toFixed(2))]))+link('swap','Try a different schedule','text-link'))}</div>`;
}
export const weeksList=d=>d.weeks.map((_,i)=>[i+1,'Week '+(i+1)]).reverse();
export function multiverse(d,a,b,mode){
 if(a===b)b=ids.find(i=>i!==a);
 const altered=mode==='perfect'?standings(d.weeks,true):standings(swap(d.weeks,a,b));
 const start=intro('What If? · Multiverse','Schedule Swap',mode==='perfect'?'All eight coaches start the optimal eligible lineup.':'Keep the points. Trade the opponents.',share())+`<div class="pills">${link('swap/'+a+'/'+b,'Trade schedules',mode!=='perfect'?'on':'')}${link('swap/'+a+'/'+b+'/perfect','Perfect lineups',mode==='perfect'?'on':'')}</div>`;
 if(!altered)return start+'<p>Waiting for eight verified optimal lineups for every week.</p>';
 const summary=id=>{
  const old=byId(d.teams,id),next=byId(altered,id),diff=next.wins-old.wins;
  return heroStat(name(id)+' · '+rec(old.record),rec(next.record),diff===0?'Same wins':plus(diff)+' win'+(Math.abs(diff)===1?'':'s'));
 };
 const flips=id=>byId(altered,id).series.map((g,i)=>({...g,changed:Math.sign(g.diff)!==Math.sign(d.weeks[i][id].diff)}));
 const s=seed(altered);
 const matrix=mode==='perfect'?'':panel(name(a)+' on every schedule','<p class="muted">Select an opponent list to replay it. A tie counts as half a win in the change column.</p><div class="swap-board">'+
 scheduleRows(d,a).map(({other,results,change})=>link('swap/'+a+'/'+other,'<span class="row">'+crest(other)+name(other)+'</span><strong>'+rec(results)+'</strong><span class="'+(change>0?'gold':'muted')+'">'+(change?plus(change)+' W':'Even')+'</span>',other===b?'chosen':'')).join('')+'</div>');
 return `<div class="stack">${start}${tools(picker('left','First coach',a),picker('right','Second coach',b))}
 ${cards([summary(a),summary(b)])}
 ${panel('Alternate season','<p class="muted">'+(mode==='perfect'?'Each score uses the verified eligible optimum.':'Only opponents change. Head-to-head meetings stay intact.')+' Gold marks a changed result.</p>'+[a,b].map(i=>details(name(i)+' · '+rec(byId(altered,i).record),tape(flips(i))+table(['Week','Opponent','Points','Faced'],flips(i).map(g=>[g.w,name(g.opp),pts(g.score),pts(g.against)])),false)).join('')+tape(flips(a))+'<small>'+name(a)+' · Weeks 1–'+d.weeks.length+'</small><div class="actions">'+button('graphic/swap/'+a+'/'+b+'/'+mode,'Share scenario','primary')+'</div>')}
 <div class="${matrix?'two':'stack'}">${matrix}${panel('Replayed standings',table(['Coach','Actual','Replay','Seed'],altered.map(t=>[name(t.id),rec(byId(d.teams,t.id).record),rec(t.record),s.includes(t.id)?'#'+(s.indexOf(t.id)+1):'—']))+tools(link('lineup/'+a,'Replay a lineup','btn'),link('simulator','Playoff simulator','btn')))}</div></div>`;
}
export function court(d,a=1,b=8){
 const c=courtCase(d,a,b);a=c.a;b=c.b;
 const [x,y]=c.teams;
 const outcome=w=>w.margin===0?'Tie':name(w.margin>0?a:b)+' +'+pts(Math.abs(w.margin));
 const tallyCard=(title,r,sub)=>`<section class="court-tally"><h2>${title}</h2><div class="court-counts"><strong style="--coach-color:${color(a)}">${r[0]}</strong><span>–</span><strong style="--coach-color:${color(b)}">${r[1]}</strong></div><div class="court-labels"><b>${name(a)}</b><b>${name(b)}</b></div><p>${sub}${r[2]?' · '+r[2]+' tied':''}</p></section>`;
 const allplay=t=>`<div class="court-ap"><strong>${rec(t.all)}</strong><span>${pc(t.q)} win share</span></div>`;
 const biggest=Math.max(1,...c.weeks.map(w=>Math.abs(w.margin)));
 const scores=c.weeks.map(w=>`<tr class="${w.meeting?'court-meeting':''}"><td>${link('season/'+d.year+'/'+w.w,'W'+w.w,'court-week')}${w.meeting?'<small class="block">Actual game</small>':''}</td><td class="${w.margin>0?'court-winner':''}">${pts(w.a)}</td><td class="${w.margin<0?'court-winner':''}">${pts(w.b)}</td><td style="--gap:${100*Math.abs(w.margin)/biggest}%;--winner:${color(w.margin>0?a:b)}">${outcome(w)}</td></tr>`).join('');
 const ranked=d.teams.slice().sort((a,b)=>b.q-a.q||b.pf-a.pf);
 return `<div class="court-page">
 ${intro(d.year+' · Regular season','Season series',name(a)+' vs. '+name(b)+' · '+d.weeks.length+' weeks',share())}
 <section class="court-select panel"><div class="court-pickers">${picker('left','First coach',a)}${picker('right','Second coach',b)}</div></section>
 <div class="court-tallies">
   ${tallyCard('Head-to-head',c.actual,c.meetings.length+' scheduled game'+(c.meetings.length===1?'':'s'))}
   ${tallyCard('Weeks won',c.weekly,'Higher score each week')}
   <section class="court-tally"><h2>League all-play</h2><div class="court-allplay">${allplay(x)}<span>VS</span>${allplay(y)}</div><div class="court-labels"><b>${name(a)}</b><b>${name(b)}</b></div><p>Against all seven opponents each week.</p></section>
 </div>
 <section class="court-docket">
   <div class="court-faces">
   ${[a,b].map((id,i)=>link('coach/'+id,portrait(d,id,true)+`<div class="court-identity"><h2>${name(id)}</h2><span>${esc(team(id))}</span><strong>${rec(c.teams[i].record)} regular season</strong></div>`,'court-face-card')).join('<div class="court-vs" aria-hidden="true">VS</div>')}
   </div>
   <div class="court-verdict"><h2>${esc(c.verdict)}</h2><div class="actions">${button('graphic/court/'+a+'/'+b,'Share comparison','primary')}${link('compare/'+a+'/'+b,'Full Coach vs. Coach','btn')}</div></div>
 </section>
 <div class="court-evidence">
   <section class="panel"><h2>Official matchup history</h2>${c.meetings.length?c.meetings.map(w=>`<div class="court-actual"><span>Week ${w.w}</span><strong class="${w.margin>0?'court-winner':''}">${name(a)} ${pts(w.a)}</strong><span>–</span><strong class="${w.margin<0?'court-winner':''}">${pts(w.b)} ${name(b)}</strong><b>${outcome(w)}</b></div>`).join(''):'<p>No official games between these coaches yet.</p>'}</section>
   <section class="panel"><h2>Season scoring</h2><div class="court-total"><div><span>${name(a)}</span><strong>${pts(c.totals[0])}</strong></div><div><span>${name(b)}</span><strong>${pts(c.totals[1])}</strong></div></div><p class="gold">${c.edge?name(c.edge>0?a:b)+' scored '+pts(Math.abs(c.edge))+' more points across the season.':'Exactly even on total points.'}</p></section>
 </div>
 <section class="panel court-weekly"><h2>Weekly scores</h2><p>Select a week to open the season book. Gold marks the higher score. The bars show the margin.</p><div class="court-table-wrap"><table><thead><tr><th scope="col">Week</th><th scope="col">${name(a)}</th><th scope="col">${name(b)}</th><th scope="col">Edge</th></tr></thead><tbody>${scores}</tbody></table></div></section>
 <section class="panel"><div class="line"><h2>League all-play leaderboard</h2><a class="text-link" href="${base}all-play-records.html">Full records</a></div><p class="muted">All eight coaches ranked by their results against all seven opponents, every week.</p><div class="court-leaderboard">${ranked.map((t,i)=>`<div class="court-rank ${[a,b].includes(t.id)?'court-selected':''}"><span>${i+1}</span>${link('coach/'+t.id,crest(t.id)+' <strong>'+name(t.id)+'</strong>','row')}<div class="court-rankbar"><i style="width:${100*t.q}%;background:${color(t.id)}"></i></div><b>${rec(t.all)}</b><strong>${pc(t.q)}</strong></div>`).join('')}</div></section>
 <details class="panel"><summary>How the records are different</summary><p>Official head-to-head counts only scheduled games. Every-week comparison counts the higher score from each completed week, even if the coaches never played each other that week. League all-play compares each coach with every other coach each week. Each tie counts as half a win in the win percentage. No hypothetical result changes the actual standings.</p></details>
 </div>`;
}
export function rivals(d,a,b){
 const match=d.weeks.map(w=>w[a]).filter(g=>g.opp===b),every=d.weeks.map(w=>w[a].score-w[b].score);
 const latest=match.at(-1),big=match.slice().sort((x,y)=>Math.abs(y.diff)-Math.abs(x.diff))[0],edge=sum(match.map(g=>g.diff));
 return intro('Rivalry Central',name(a)+' vs. '+name(b),'Regular season · '+d.year,share())+`<div class="stack">${tools(picker('left','First coach',a),picker('right','Second coach',b))}${cards([heroStat('Head-to-head',rec(tally(match.map(g=>Math.sign(g.diff)))),name(a)+'’s record'),heroStat('Every week',rec(tally(every.map(Math.sign))),'If they played every week')])}
 ${panel('Series history',match.length?match.map(g=>row('W'+g.w,game(g))).join('')+row('Points edge',edge?name(edge>0?a:b)+' +'+pts(Math.abs(edge)):'Even')+row('Largest margin','W'+big.w+' · '+pts(Math.abs(big.diff)))+'<p class="gold">'+(latest.diff?name(latest.diff>0?b:a)+' gets the next shot at revenge.':'The last game ended level.')+'</p>':'No games yet.')}
 ${cards([link('swap/'+a+'/'+b,'Swap schedules','btn primary'),legacy('rivalries','Rivalry stories')])}</div>`;
}
export function dynasty(d){
 const years=[...d.archives,d.history].sort((a,b)=>a.season-b.season);
 const rows=ids.map(id=>{
  const history=years.map(y=>y.coaches[name(id)]),wins=sum(history.map(x=>x.wins)),played=sum(history.map(x=>x.weeks.length));
  const champs=years.filter(y=>y.champion===name(id)||y.season===d.year&&d.official.some(g=>g.r===3&&g.w===id&&g.p===1)).length;
  const all=sum(history.map(x=>x.all_play.wins+x.all_play.ties/2))/(7*played);
  const good=history.filter(x=>x.wins>x.losses).length;
  return {id,wins,played,champs,score:40*wins/played+30*all+20*good/history.length+10*champs/history.length};
 }).sort((a,b)=>b.score-a.score);
 return intro('Franchise history','Dynasty Index',years.map(y=>y.season).join(' · ')+' · '+(years.length===1?'Inaugural season, provisional':'Archived seasons'),share())+panel('Franchise standings',rows.map((t,i)=>rank(t.id,i+1,t.wins+' wins · '+t.champs+' confirmed titles',t.score.toFixed(1),d.me)).join('')+details('Scoring and coverage','<p>40% regular-season win rate, 30% all-play share, 20% winning-season rate and 10% confirmed championship rate. Unconfirmed titles earn no bonus. Missing archives are excluded.</p>'+(d.unavailable.length?'Missing · '+d.unavailable.join(', '):'')));
}
export function shame(d){
 const all=d.weeks.flatMap(w=>w.slice(1));
 const categories=[['Lowest score',all.slice().sort((a,b)=>a.score-b.score)],['Biggest blowout',all.filter(g=>g.diff<0).sort((a,b)=>a.diff-b.diff)],['Most bench regret',cases(d.weeks).sort((a,b)=>b.best-b.score-(a.best-a.score))],['Highest losing score',all.filter(g=>g.diff<0).sort((a,b)=>b.score-a.score)]];
 return intro('Permanent receipts','Hall of Shame','Regular-season results · '+d.year,share())+cards(categories.map(([label,games])=>panel(label,games.slice(0,5).map(g=>row('W'+g.w,game(g)+(label==='Most bench regret'?'<small class="block">Available · '+pts(g.best-g.score)+'</small>':''))).join('')||'None')),'two');
}
export function awards(d){
 return intro('Season honors','Trophy room','Select an award for the record behind it.')+`<div class="stack">${cards(trophies(d).map(award),'three')}${legacy('awards','All awards and races')}${legacy('records','League record book')}</div>`;
}
function replay(d,id,outgoing,incoming,week){
 const rows=replayMove(d.weeks,id,outgoing,incoming,d.players,week);
 if(!rows.length)return '<p class="muted">No weeks with verified legal lineups on both sides of this change.</p>';
 const total=sum(rows.map(g=>g.diff)),flips=rows.filter(g=>g.base<=g.opponent&&g.alternate>g.opponent).length;
 return row(name(id)+' · Optimal point swing',(total>0?'+':'')+pts(total))+
  '<p>Across '+rows.length+' verified weeks, '+flips+' additional wins would have been possible against actual opponent scores.</p>'+
  table(['Week','Best','Replayed','Change'],rows.map(r=>[r.week,pts(r.base),pts(r.alternate),pts(r.diff)]))+
  '<small>Only weeks with both players tracked and the original player still rostered count. Other players and opponent scores stay fixed.</small>';
}
export function draft(d,id,pick,other){
 const header=intro('Front office','Draft Autopsy','Value relative to each player’s position. Regular season only.',share());
 if(!d.picks)return header+pending(d,'draft');
 const list=d.picks.filter(p=>!id||p.roster_id===id);
 const cur=list.find(p=>p.pick_no===pick)||list[0];
 if(!cur)return header+'No matching picks.';
 const alt=d.picks.filter(p=>p.pick_no>cur.pick_no&&p.pos===cur.pos).sort((a,b)=>b.total-a.total);
 const comp=alt.find(p=>p.pick_no===other)||alt[0];
 const label=p=>'#'+p.pick_no+' · '+(d.players[p.pid]?.name||p.pid);
 const compare=comp?select('other','Available later at '+cur.pos,alt.map(p=>[p.pick_no,label(p)]),comp.pick_no)+row('Original pick',pts(cur.total)+' · '+cur.coverage+' weeks')+row('Alternate pick',pts(comp.total)+' · '+comp.coverage+' weeks')+row('Tracked point swing',pts(comp.total-cur.total))+details('Replay '+name(cur.roster_id)+'’s lineups',replay(d,cur.roster_id,[cur.pid],[comp.pid],0)):'<p>No later pick at this position.</p>';
 return header+`<div class="stack">${tools(picker('draftcoach','Coach',id,true),select('pick','Revisit a pick',list.map(p=>[p.pick_no,label(p)]),cur.pick_no))}
 ${panel('What if?',compare+details('How the grades work','<p>Each player’s positional draft order minus their positional rank by points in league rosters. A gains 3+ spots, B gains 1–2, C holds, D loses 1–2, F loses 3+. Waiver periods outside the league are untracked. The comparison measures player production. Actual lineup gains depend on starters.</p>'))}
 ${panel('The board',table(['Pick / coach','Tracked','Rank','Grade'],list.map(p=>[link('draft/'+id+'/'+p.pick_no,'#'+p.pick_no+' '+player(d,p.pid)+'<small>'+name(p.roster_id)+' · '+esc(p.pos)+'</small>'),pts(p.total)+'<small>'+p.coverage+' wks</small>',p.coverage?p.positionCost+' → '+p.rank:'—',badge(p.grade)])))}
 ${legacy('draft-boards','Original draft board')}</div>`;
}
function pending(d,key){return panel('',d.problem?.[key]?'Sleeper did not return verified data. '+button('retry/'+key,'Try again'):'Checking Sleeper…')}
export function trades(d){
 const header=intro('Front office','Trade Autopsy','Completed Sleeper trades · Results start the following week.',share());
 if(!d.trades)return header+pending(d,'trades');
 const list=d.trades.map(tx=>{
  const sides=tx.sides,who=sides[0];
  return panel('Week '+tx.from+' · '+sides.map(t=>name(t.id)).join(' / '),sides.map(t=>row(name(t.id)+' received',t.got.map(p=>player(d,p)).join(', ')||'No players')+row('Started for '+name(t.id),pts(t.started))).join('')+
  '<p class="gold">'+(sides[1]&&who.started>sides[1].started?name(who.id)+' leads in starter points.':'No starter-points leader.')+'</p>'+
  details('Undo the trade · player production',sides.map(t=>row(name(t.id)+' would keep',t.sent.map(p=>player(d,p)).join(', ')||'No players')+row('Return if retained',t.observed?pts(t.undo)+' over '+t.observed+' player-weeks':'No observed games')).join('')+
  '<p>Tracked points on all rosters, regardless of starting status. Missing weeks, draft picks and budget have no assigned value. This does not change official results.</p>')+
  sides.filter(t=>t.sent.length&&t.got.length).map(t=>details('Reverse the deal for '+name(t.id),replay(d,t.id,t.got,t.sent,tx.from))).join('')+
  (tx.picks.length||tx.budget.length?'<small>'+tx.picks.length+' picks and '+tx.budget.length+' budget transfers excluded.</small>':''));
 });
 return header+'<div class="stack">'+(d.gaps.length?panel('Partial feed','Unavailable weeks · '+d.gaps.join(', ')+' '+button('retry/trades','Retry')):'')+(list.join('')||panel('Trade ledger',d.gaps.length?'No completed trades in the retrieved weeks.':'No completed trades across the '+d.txWeeks+' checked Sleeper transaction periods.'))+'</div>';
}
