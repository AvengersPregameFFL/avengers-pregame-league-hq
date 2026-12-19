import {name,ids,pts,rec,sum,standings,tally,seed} from './league.js';
import {stats,career,seasons,finishes,options,rewrite,weeklyHonors} from './history.js';
import {issues} from './comic.js';
import {pickRows,base} from './data.js';
import {esc,pc,plus,team,color,div,crest,button,link,legacy,share,heroStat,tools,picker,select,panel,cards,table,row,sec,details,intro,award,trophies,player,icon} from './ui.js';
const find=(d,id)=>d.teams.find(t=>t.id===id);
const gameLabel=g=>'W'+g.w+' · '+name(g.id)+' '+pts(g.score)+' / '+name(g.opp)+' '+pts(g.against);
const weekLink=(g,label)=>link('season/'+g.year+'/'+g.w+'/'+g.id,label,'line sep play-link');
const tape=(t,y)=>'<div class="result-tape">'+t.series.map(g=>link('season/'+y+'/'+g.w+'/'+t.id,'<span>W'+g.w+'</span><b>'+(g.diff>0?'W':g.diff<0?'L':'T')+'</b>',g.diff>0?'won':'')).join('')+'</div>';
export function featureFiles(d,id){
 const c=career(d,id),r=c.rival;
 const related=issues(d).flatMap(b=>b.pages).filter(p=>p.coach===id||(d.year===2026&&p.n===36&&id===5)||new RegExp('\\b'+name(id)+'\\b','i').test(p.title));
 const mark=(label,g)=>g?weekLink(g,'<span>'+label+'<small class="block">'+g.year+' · W'+g.w+' vs. '+name(g.opp)+'</small></span><strong>'+pts(g.score)+' – '+pts(g.against)+'</strong>'):'';
 const names=[...new Set(c.byYear.map(y=>y.team))];
 return panel('Career totals',cards([heroStat('Overall',rec(c.overall),pc(c.winPct)+' win rate'),heroStat('Playoffs',rec(c.playoffs),c.appearances+' title games')])+
 row('Regular season',rec(c.regular))+row('Division games',rec(c.division))+row('All-play',rec(c.all))+
 row('Points for / against',pts(c.pf)+' / '+pts(c.pa))+
 row('Longest runs','W'+c.streak.win+' · L'+c.streak.loss)+
 '<p class="muted">Overall includes confirmed title-bracket games. Points, all-play and runs use regular seasons.</p>'+
 details('Personal records',mark('Highest score',c.peak)+mark('Lowest score',c.low)+mark('Biggest win',c.win)+mark('Biggest loss',c.loss))+
 details('Season history',c.byYear.slice().reverse().map(y=>link('season/'+y.year+'/0/'+id,'<span>'+y.year+' · '+esc(y.team)+'<small class="block">'+rec(y.t.record)+' · '+rec(y.t.all)+' all-play · '+pts(y.t.pf)+' PF</small></span><b>#'+y.rank+'</b>','line sep')).join('')+(names.length>1?'<p>'+names.map(esc).join(' · ')+'</p>':''))+
 (r?link('compare/'+id+'/'+r.id,'<span>Most frequent rival <b>· '+name(r.id)+'</b><small class="block">Closest average margin breaks equal meeting counts.</small></span><strong>'+rec(tally(r.games.map(g=>Math.sign(g.diff))))+'</strong>','line sep play-link'):'')+
 (d.unavailable?.length?'<small>Unavailable seasons excluded · '+d.unavailable.join(', ')+'</small>':''))+
 (related.length?panel('In the Bugle',related.map(p=>link('news/'+p.w+'/'+id+'/'+p.n,'<span class="tiny">#'+p.n+' · W'+p.w+'</span><b>'+esc(p.featureLabel||p.title)+'</b>','line sep play-link')).join('')):'');
}
export function wrapped(d,id){
 const t=find(d,id),s=stats(t),c=career(d,id),close=finishes(d,id).find(g=>g.year===d.year);
 const high=t.series.slice().sort((a,b)=>b.score-a.score)[0],lead=d.teams.filter(j=>j.pf>t.pf).length+1;
 const diff=t.luck.toFixed(2),facts=t.series.filter(g=>g.diff<0&&g.best!=null&&g.best>g.against);
 const rank=t.series.map(g=>standings(d.weeks.slice(0,g.w)).findIndex(a=>a.id===id)+1);
 return intro(d.year+' · Regular season','Season rewind',null,share())+'<div class="stack">'+tools(picker('rewind','Franchise',id),link('film','League film','btn'),button('graphic/wrapped/'+id,'Share recap','primary'))+
 '<section class="rewind" style="--club:'+color(id)+'"><div><div class="eyebrow">'+div(id)+' · '+name(id)+'</div><h2>'+team(id)+'</h2><strong>'+rec(t.record)+'</strong><p>#'+lead+' in scoring · '+pts(t.pf)+' points · '+rec(t.all)+' all-play</p></div><div class="poster-photo">'+face(d,id)+'</div></section>'+
 '<div class="grid"><div class="stack">'+panel('The season in '+d.weeks.length+' weeks',tape(t,d.year)+
 row('Best standing','#'+Math.min(...rank))+row('Finalized through','Week '+d.weeks.length)+
 '<small>Select a result to replay that week.</small>')+
 panel('The turning points',weekLink({...high,year:d.year},'<span>Best week</span><b>'+gameLabel(high)+'</b>')+
 (close?weekLink(close,'<span>Closest finish</span><b>'+gameLabel(close)+'</b>'):'')+
 row('Games within 5 points',rec(s.close))+
 (facts.length?link('lineup/'+id+'/'+facts[0].w+'/0/0/1',facts.length+(facts.length===1?' loss':' losses')+' with a winning lineup available','btn'):''))+'</div><aside class="stack">'+
 panel('Schedule luck',row('Expected wins',s.expected.toFixed(2))+row('Actual minus expected',plus(+diff))+
 '<p>Each week counts the share of the other seven teams '+name(id)+' would have beaten. A tie earns half credit.</p>'+link('swap/'+id+'/'+(c.rival?.id||1),'Swap schedules','btn'))+
 panel('Scoring profile',row('Weekly average',pts(s.avg))+row('Standard deviation',pts(s.volatility))+row('Last three average',pts(s.late))+row('Points left on bench',pts(s.bench))+link('coach/'+id,'Open franchise','btn'))+'</aside></div></div>';
}
function face(d,id){
 const p=d.issue.portraits?.[id];
 return p?'<img alt="'+name(id)+'" src="'+esc(p.startsWith('./')?base+p.slice(2):p)+'">':crest(id,'lg');
}
export function honors(d,id=0){
 const years=seasons(d).reverse();
 return years.map(y=>{
 const wins=weeklyHonors(y.weeks).filter(g=>!id||g.id===id);
 return details(y.year+' weekly awards · '+wins.length, '<small>From final regular-season scores using the original league criteria. Exact ties are left open.</small>'+
 Array.from(new Set(wins.map(g=>g.w))).reverse().map(w=>details('Week '+w,wins.filter(g=>g.w===w).map(g=>link('season/'+y.year+'/'+w+'/'+g.id,'<span><b>'+g.title+'</b><small class="block">'+g.rule+'</small></span><strong>'+name(g.id)+' · '+pts(g.points)+'</strong>','line sep play-link')).join(''),w===wins.at(-1)?.w)).join(''),!id&&y.year===d.year);
 }).join('');
}
export function museum(d){
 const cups=trophies(d),games=finishes(d),years=seasons(d).reverse(),scores=years.flatMap(y=>y.weeks.flatMap(w=>w.slice(1).map(g=>({...g,year:y.year}))));
 const recordLine=(label,g,val)=>g?weekLink(g,'<span>'+label+'<small class="block">'+g.year+' · '+gameLabel(g)+'</small></span><b class="gold">'+val(g)+'</b>'):'';
 const top=(list,metric)=>[...list].sort((a,b)=>metric(b)-metric(a))[0];
 const best=top(scores,g=>g.score),loss=top(scores.filter(g=>g.diff<0),g=>g.score),big=top(games,g=>g.diff);
 return intro('Avengers Pregame · Since 2026','Trophy room','Open a trophy for its criteria and recipient.',share())+'<div class="stack">'+
 years.map(y=>{
   const honors=cups.filter(t=>t[3]===y.year);
   return (y.champ?'<div class="title-banner">'+icon('cup')+'<div><span>'+y.year+' League champion</span><h2>'+name(y.champ)+' · '+esc(y.franchises?.[y.champ]?.team||team(y.champ))+'</h2></div></div>':'')+
     (honors.length?'<section>'+sec(y.year+' honors',link('season/'+y.year,'Season book','text-link'))+cards(honors.map(award),'three')+'</section>':'');
 }).join('')+
 '<div class="grid"><div class="stack">'+panel('All-time records',recordLine('Highest score',best,g=>pts(g.score))+recordLine('Highest losing score',loss,g=>pts(g.score))+recordLine('Biggest win',big,g=>pts(g.diff))+recordLine('Narrowest margin',games[0],g=>pts(g.diff))+
 details('First games on record',years.at(-1).weeks[0].slice(1).filter(g=>g.id<g.opp).map(g=>weekLink({...g,year:years.at(-1).year},gameLabel(g))).join(''))+legacy('records','Original record book'))+
 panel('Closest games',games.slice(0,6).map(g=>weekLink(g,'<span>'+g.year+' · '+gameLabel(g)+'</span><strong>'+pts(g.diff)+'</strong>')).join(''))+
 '</div><div class="stack">'+panel('Weekly awards',honors(d))+panel('Weekly scoring leaders',details('View all weeks',years.map(y=>'<h3>'+y.year+'</h3>'+y.weeks.map(w=>{
  const score=Math.max(...w.slice(1).map(g=>g.score));
  return link('season/'+y.year+'/'+w[1].w,'<span>W'+w[1].w+' · '+w.slice(1).filter(g=>g.score===score).map(g=>name(g.id)).join(' / ')+'</span><b>'+pts(score)+'</b>','line sep');
 }).join('')).join('')))+
 panel('League honors','<p>Season awards with settled scoring rules are calculated from finalized results. Commissioner rulings and open contests stay in the original awards file.</p>'+tools(legacy('awards','All awards & races')))+
 '</div></div></div>';
}
export function lineupPage(d,id,w,slot,bench,mode){
 const t=find(d,id),replay=t.series.map(g=>({g,m:options(g,d.players)}));
 const best=replay.filter(x=>x.m.length).sort((a,b)=>Number(b.g.diff<0&&b.m[0].score>b.g.against)-Number(a.g.diff<0&&a.m[0].score>a.g.against)||b.m[0].diff-a.m[0].diff)[0];
 const {g,m}=replay.find(x=>x.g.w===w)||best||replay.at(-1);
 const move=m.find(x=>x.index===slot&&x.bench===bench)||m.find(x=>x.index===slot)||m[0];
 const perfect=mode===1&&g.best!=null,score=perfect?g.best:move?.score;
 const route='lineup/'+id+'/'+g.w+'/'+(move?.index??0)+'/'+(move?.bench??0);
 const label=p=>(d.players[p]?.position||'')+' '+player(d,p)+' · '+pts(Math.round(g.team.players_points[p]*100));
 const start=intro('What If? · Hypothetical','One lineup change',null,share())+
 '<div class="stack">'+tools(picker('moveid','Coach',id),select('moveweek','Game',t.series.map(x=>[x.w,'W'+x.w+' vs. '+name(x.opp)]),g.w),link('lineup/'+id,'Best swap','btn'))+
 '<div class="pills">'+link(route,'One swap',!perfect?'on':'')+(g.best!=null?link(route+'/1','Best eligible lineup',perfect?'on':''):'')+'</div>';
 if(score==null)return start+panel('No verified swaps','This roster lacks eligible bench scores for the selected week.')+'</div>';
 const result=rewrite(d,id,g.w,score),other=g.opp,delta=score-g.score;
 const value=(s,opp)=>s===opp?'Tie':s>opp?'Win':'Loss';
 const seedText=(s,i)=>s.includes(i)?'#'+(s.indexOf(i)+1):'Out';
 const optText=perfect?'<p>Using the verified weekly optimum. The other seven lineups stay as played.</p>':
 (move.slide?'<p class="gold">'+player(d,move.slide)+' slides from FLEX to '+move.slot+'.</p>':'')+'<div class="move-fields">'+select('moveout','Sit',Array.from(new Set(m.map(q=>q.index))).map(i=>[i,(m.find(q=>q.index===i).slot==='FLEX'?'FLEX · ':'')+label(g.team.starters[i])]),move.index)+select('movein','Start',m.filter(q=>q.index===move.index).map(q=>[q.bench,label(q.into)]),move.bench)+'</div>'+
 '<small>Only eligible players with recorded points appear. A FLEX can move into a base slot.</small>';
 return start+'<div class="grid"><div class="stack"><section class="panel" data-lineup="'+route+'">'+sec('Week '+g.w+' · '+name(id)+' vs. '+name(other))+
 optText+'<div class="replay-score">'+cards([heroStat('Actual · '+value(g.score,g.against),pts(g.score),name(other)+' '+pts(g.against)),heroStat('Replay · '+value(score,g.against),pts(score),(delta>0?'+':'')+pts(delta)+' points')])+'</div>'+
 tools(link('season/'+d.year+'/'+g.w+'/'+id,'Original game','btn'),link('lineup/'+id+'/'+g.w,'Reset','btn'))+'</section>'+
 panel('One move away',replay.filter(x=>x.g.diff<0&&x.m.some(q=>q.score>x.g.against)).map(x=>link('lineup/'+id+'/'+x.g.w,'<span>W'+x.g.w+' vs. '+name(x.g.opp)+'</span><b>Lost by '+pts(-x.g.diff)+'</b>','line sep play-link')).join('')||'<p>No verified single swap flips a loss to a win.</p>')+'</div>'+
 panel('Replayed standings',table(['Coach','Actual','Replay','Seed'],result.teams.map(x=>[name(x.id),rec(find(d,x.id).record),rec(x.record),seedText(result.seeds,x.id)]))+
 '<p>Through Week '+d.weeks.length+'. Ranked by record and points for. Seeds are hypothetical.</p>'+tools(link('simulator','Playoff race','btn'),link('swap/'+id+'/'+(id===8?1:8),'Schedule swap','btn')))+'</div></div>';
}
export function weekly(d){
 const last=d.weeks.at(-1),g=last.slice(1).filter(x=>x.id<x.opp).sort((a,b)=>Math.abs(a.diff)-Math.abs(b.diff))[0];
 const high=last.slice(1).sort((a,b)=>b.score-a.score)[0];
 const mine=d.me&&last[d.me],id=mine?.id||high.id;
 const edge=mine||g;
 return '<section class="ticker">'+link('wrapped/'+id,'<span class="tiny">'+(mine?name(id)+' · My season':'W'+g.w+' · High score')+'</span><strong>'+(mine?rec(find(d,id).record)+' · Season rewind':name(id)+' · '+pts(high.score))+'</strong>')+
 link('compare/'+edge.id+'/'+edge.opp+'/0/'+edge.w,'<span class="tiny">W'+g.w+(mine?' · Last result':' · Closest game')+'</span><strong>'+name(edge.id)+' vs. '+name(edge.opp)+' · '+pts(Math.abs(edge.diff))+'</strong>')+
 link('lineup/'+id,'<span class="tiny">What If? · '+name(id)+'</span><strong>Replay a lineup</strong>')+'</section>';
}
