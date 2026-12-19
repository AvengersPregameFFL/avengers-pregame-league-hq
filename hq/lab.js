import {name,ids,standings,rec,pts,cents,swap,seed,tally,cases,bestLineup,sum,mean} from './league.js';
import {base,pickRows} from './data.js';
import {esc,pc,plus,crest,color,short,team,div,share,link,legacy,button,panel,intro,cards,sec,row,details,table,select,picker,tools,player,rank,heroStat,badge,tile,trophies,award,game} from './ui.js';
export const order=arr=>arr.slice().sort((a,b)=>b.power-a.power);
export const grade=t=>t.eff===null?'—':t.eff>=.94?'A':t.eff>=.9?'B':t.eff>=.86?'C':t.eff>=.82?'D':'F';
const byId=(teams,id)=>teams.find(t=>t.id===id);
const tape=games=>'<div class="tape">'+games.map(g=>`<span class="${g.changed?'changed':''}"><small>W${g.w}</small>${g.diff>0?'W':g.diff<0?'L':'T'}</span>`).join('')+'</div>';
export function coach(d,id){
 const t=byId(d.teams,id),great=t.series.slice().sort((a,b)=>b.score-a.score)[0],p=pickRows(d).find(x=>x.coach===name(id));
 const cups=trophies(d).filter(c=>c[0]===id);
 const opponent=t.series.slice().sort((a,b)=>a.diff-b.diff)[0];
 return `<div class="stack" style="--team:${color(id)}">
 <section class="hero" style="--a:${color(id)};--b:${color(id)};padding:26px 16px"><div class="cluster" style="justify-content:center">${crest(id,'lg')}</div><h1>${team(id)}</h1><p>${name(id)} · ${div(id)} · ${rec(t.record)} · ${t.streak}</p>
 <div class="cluster" style="justify-content:center;margin-top:15px">${button('pin/'+id,d.me===id?'My franchise ✓':'Make this my HQ','primary')}${button('graphic/coach/'+id,'Share card','soft')}</div></section>
 ${cards([heroStat('Power rank','#'+(order(d.teams).indexOf(t)+1),t.power.toFixed(1)+' rating'),heroStat('All-play',rec(t.all),pc(t.q)+' win share')])}
 ${cards([panel('Season report',row('Points for',pts(t.pf))+row('Against',pts(t.pa))+row('Lineup grade',grade(t)+' · '+(t.eff===null?'Unverified':pc(t.eff)))+row('Pick’em',p?p.total+' through W'+p.week:'—')+row('Recoverable losses',cases(d.weeks).filter(g=>g.id===id).length)+link('court/'+id,'Review lineup decisions','text-link')),
 panel('Game log',tape(t.series)+details('All results',table(['Week','Opponent','Score'],t.series.map(g=>[g.w,name(g.opp),pts(g.score)+' – '+pts(g.against)])))+link('rivals/'+id+'/'+opponent.opp,'Compare rivals','text-link'))],'two')}
 ${panel('Your Pregame Bugle',`<h3>${name(id)}’s high mark came in Week ${great.w}</h3><p>${pts(great.score)} against ${name(great.opp)}. ${great.diff>0?'That bought a '+pts(great.diff)+'-point win.':'Even that wasn’t enough for a win.'} The toughest result came in Week ${opponent.w}, ${pts(opponent.score)} to ${pts(opponent.against)} against ${name(opponent.opp)}.</p>`+link('news/'+d.weeks.length+'/'+id,'Open the franchise edition','text-link'))}
 ${sec('Trophy cabinet',legacy('coach-'+(id===1?'Dakota':id===5?'Allysa':name(id)),'Full coach file','text-link'))}
 ${cups.length?cards(cups):'<p class="muted">No confirmed season titles yet.</p>'}</div>`;
}
export function hub(d){
 return intro('The multiverse','League analytics','Eight franchises · '+d.weeks.length+' completed weeks',share())+`<div class="stack">
 ${cards([tile('swap','swap','The TVA · Schedule Swap','Change opponents and replay the standings.'),tile('court','court','The Courtroom','See which lineup decisions cost a win.'),tile('power','lab','Power rankings','Track all-play, momentum and schedule luck.'),tile('dynasty','cup','Dynasty Index','Compare franchise results across archived seasons.'),tile('rivals','rivals','Rivalry Central','Look up any two coaches and settle the series.'),tile('draft','draft','Draft Autopsy','Grade each pick against its position group.'),tile('trades','swap','Trade Autopsy','Check returns and replay the other side.'),tile('shame','court','Hall of Shame','Lowest scores, worst losses and missed wins.'),tile('awards','cup','Trophy room','Open each official championship record.')],'three')}
 ${sec('Franchises',legacy('coach-comparison','Compare coaches','text-link'))}
 ${cards(d.teams.map(t=>link('coach/'+t.id,`<div class="row">${crest(t.id,'md')}<div><h3>${name(t.id)}</h3><small>${short(t.id)} · ${rec(t.record)}</small></div></div>`,'panel')))}</div>`;
}
export function power(d,w){
 const weeks=d.weeks.slice(0,w),list=order(standings(weeks)),prior=w>1?order(standings(weeks.slice(0,-1))):[];
 return intro('Weekly index','Power rankings','Open a team for its full report.',share())+`<div class="grid"><div class="stack">
 ${select('period','Through week',weeksList(d),w)}
 ${panel('',list.map((t,i)=>{const diff=prior.findIndex(x=>x.id===t.id)-i;return rank(t.id,i+1,(prior.length&&diff?plus(diff)+' places · ':'')+rec(t.record)+' · '+rec(t.all)+' all-play',t.power.toFixed(1),d.me)}).join(''))}
 ${panel('Inside the rankings','<p>45% all-play win share, 25% last three weeks’ all-play, 15% opponents’ all-play strength and 15% lineup efficiency. A tie earns half a win. An unverified efficiency value uses all-play instead.</p>'+table(['Coach','Last 3','Opp.','Lineup'],list.map(t=>[name(t.id),pc(t.recent),pc(t.strength),t.eff===null?'—':pc(t.eff)])))}</div>
 ${panel('Schedule luck','<p class="muted">Actual wins minus expected wins against a random opponent each week.</p>'+table(['Coach','Expected','Swing'],list.slice().sort((a,b)=>b.luck-a.luck).map(t=>[name(t.id),(t.q*w).toFixed(2),plus(+t.luck.toFixed(2))]))+link('swap','Try a different schedule','text-link'))}</div>`;
}
export const weeksList=d=>d.weeks.map((_,i)=>[i+1,'Week '+(i+1)]).reverse();
export function multiverse(d,a,b,mode){
 const altered=mode==='perfect'?standings(d.weeks,true):standings(swap(d.weeks,a,b));
 const start=intro('Dr. Strange · TVA','Schedule Swap','Every matchup is replayed using the original weekly points.',share())+`<div class="pills">${link('swap/'+a+'/'+b,'Trade schedules',mode!=='perfect'?'on':'')}${link('swap/'+a+'/'+b+'/perfect','Perfect lineups',mode==='perfect'?'on':'')}</div>`;
 if(!altered)return start+'<p>Waiting for eight verified optimal lineups for every week.</p>';
 const summary=id=>{
  const old=byId(d.teams,id),next=byId(altered,id),diff=next.wins-old.wins;
  return heroStat(name(id)+' · '+rec(old.record),rec(next.record),diff===0?'Same wins':plus(diff)+' win'+(Math.abs(diff)===1?'':'s'));
 };
 const flips=id=>byId(altered,id).series.map((g,i)=>({...g,changed:Math.sign(g.diff)!==Math.sign(d.weeks[i][id].diff)}));
 const s=seed(altered);
 return `<div class="stack">${start}${tools(picker('left','First coach',a),picker('right','Second coach',b))}
 ${cards([summary(a),summary(b)])}
 ${panel('Alternate season','<p class="muted">'+(mode==='perfect'?'Every coach starts their highest-scoring legal lineup.':'Only opponents change. Head-to-head meetings stay intact.')+' Gold marks a changed result.</p>'+[a,b].map(i=>details(name(i)+' · '+rec(byId(altered,i).record),tape(flips(i))+table(['Week','Opponent','Points','Faced'],flips(i).map(g=>[g.w,name(g.opp),pts(g.score),pts(g.against)])),false)).join('')+tape(flips(a))+'<small>'+name(a)+' · Weeks 1–'+d.weeks.length+'</small><div class="actions">'+button('graphic/swap/'+a+'/'+b+'/'+mode,'Share scenario','primary')+'</div>')}
 ${panel('Replayed standings',table(['Coach','Actual','Replay','Seed'],altered.map(t=>[name(t.id),rec(byId(d.teams,t.id).record),rec(t.record),s.includes(t.id)?'#'+(s.indexOf(t.id)+1):'—'])))}</div>`;
}
export function court(d,filter,w){
 const all=cases(d.weeks),items=all.filter(g=>(!filter||g.id===filter)&&(!w||g.w===w)).sort((a,b)=>b.w-a.w||b.best-a.best);
 const verdict=g=>{
   const solution=bestLineup(g.team,d.players),swapKnown=solution&&solution.score===g.best;
   const show=p=>player(d,p)+' ('+pts(cents(g.team.players_points[p]||0))+')';
   return panel('',`<div class="line">${badge('Week '+g.w)}<span class="tiny">Lost by ${pts(-g.diff)}</span></div><div class="row">${crest(g.id,'md')}<div><h2>The People v. ${name(g.id)}</h2><small>Against ${name(g.opp)}</small></div></div>
   ${row('Actual score',pts(g.score)+' – '+pts(g.against))}${row('Optimal lineup',pts(g.best))}${row('Could have won by','<span class="gold">'+pts(g.best-g.against)+'</span>')}
   ${swapKnown?details('Review the evidence','<p>Start · '+solution.start.map(show).join(', ')+'</p><p>Sit · '+solution.sit.map(show).join(', ')+'</p>',true):'<small>Verified optimum. Position data is incomplete for the substitutions.</small>'}
   <div class="actions">${button('graphic/court/'+g.id+'/'+g.w,'Share verdict')}${link('coach/'+g.id,'Coach file','btn')}</div>`);
 };
 return intro('Bench decisions','The Courtroom',all.length+' losses could have flipped against the actual opposing lineup.')+`<div class="stack">${tools(picker('defendant','Coach',filter,true),select('caseweek','Week',[[0,'All weeks'],...weeksList(d)],w))}
 ${items.length?cards(items.map(verdict),'two'):panel('Case dismissed','No verified recoverable losses for this selection.')}<small>Hindsight only. Injuries or late scratches can make the best lineup hard to predict.</small></div>`;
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
export function draft(d,id,pick,other){
 const header=intro('Front office','Draft Autopsy','Value relative to each player’s position. Regular season only.',share());
 if(!d.picks)return header+pending(d,'draft');
 const list=d.picks.filter(p=>!id||p.roster_id===id);
 const cur=list.find(p=>p.pick_no===pick)||list[0];
 if(!cur)return header+'No matching picks.';
 const alt=d.picks.filter(p=>p.pick_no>cur.pick_no&&p.pos===cur.pos).sort((a,b)=>b.total-a.total);
 const comp=alt.find(p=>p.pick_no===other)||alt[0];
 const label=p=>'#'+p.pick_no+' · '+(d.players[p.pid]?.name||p.pid);
 const compare=comp?select('other','Available later at '+cur.pos,alt.map(p=>[p.pick_no,label(p)]),comp.pick_no)+row('Original pick',pts(cur.total)+' · '+cur.coverage+' weeks')+row('Alternate pick',pts(comp.total)+' · '+comp.coverage+' weeks')+row('Tracked point swing',pts(comp.total-cur.total)):'<p>No later pick at this position.</p>';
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
  (tx.picks.length||tx.budget.length?'<small>'+tx.picks.length+' picks and '+tx.budget.length+' budget transfers excluded.</small>':''));
 });
 return header+'<div class="stack">'+(d.gaps.length?panel('Partial feed','Unavailable weeks · '+d.gaps.join(', ')+' '+button('retry/trades','Retry')):'')+(list.join('')||panel('Trade ledger',d.gaps.length?'No completed trades in the retrieved weeks.':'No completed trades across the '+d.txWeeks+' checked Sleeper transaction periods.'))+'</div>';
}
