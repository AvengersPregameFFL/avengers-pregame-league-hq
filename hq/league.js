// All comparisons and lineup calculations use integer hundredths of a point.
export const coaches=[null,
 ['DK','Juggernauts Jumbo Package','Villains','#fb625d','uploads/018203178766faed499e4b36730090e3.jpg'],
 ['Mike','InfinityBrocklet','Villains','#bf9afe','avatars/0edf3554d95521a562e3ae58a0495052'],
 ['Travis','Fantastic Four Skin','Heroes','#60bcff','uploads/19045337786ec00d1af294ae718391f8.jpg'],
 ['Aaron','Jerry’s Justice League','Heroes','#74dfb1','uploads/98b76591896740ed7601f42cfaba7cbe.jpg'],
 ['Alyssa','Wanda WacksEmOff','Heroes','#ff7eac','uploads/cd0b8639bf786b088789453ebbcb7141.jpg'],
 ['Hunter','Hurts Venom Inside Her','Villains','#64ddcf','avatars/56392fefa4e7b4a9d56a32c8a8b5ebc9'],
 ['Jake','Loki Down Bad','Villains','#a5db65','uploads/6a9a1bfc2b064674d7df66101a5de812.jpg'],
 ['Nick','Flash 23 Blast','Heroes','#ffbd43','uploads/d09a54d7cbc270079a31d432b2e8d152.jpg']
];
export const ids=coaches.slice(1).map((_,i)=>i+1),name=i=>coaches[i]?.[0]??'TBD';
export const cents=n=>Math.round(n*100),pts=n=>n==null?'—':(n/100).toFixed(2);
export const sum=arr=>arr.reduce((a,b)=>a+b,0),mean=arr=>arr.length?sum(arr)/arr.length:0;
export const tally=outcomes=>[1,-1,0].map(r=>outcomes.filter(x=>x===r).length);
export const rec=([w,l,t])=>w+'–'+l+(t?'–'+t:'');
export const compare=(a,b)=>b.wins-a.wins||b.pf-a.pf||a.id-b.id;
const check=(value,reason)=>{if(!value)throw new Error(reason)};
export function assemble(snap,opt,history,config){
 check(String(snap.league.league_id)===config.leagueId&&+snap.league.season===config.year&&
   opt.league_id===config.leagueId&&history.season===config.year,'Season or league ID mismatch');
 check(snap.rosters.length===8&&config.franchises===8&&config.playoffTeams===5&&config.playoffStartWeek===15,'League format changed');
 check(new Set(snap.rosters.map(t=>t.roster_id)).size===8&&ids.every(id=>snap.rosters.some(t=>t.roster_id===id)), 'Duplicate or missing franchise');
 const scoring=snap.league.scoring_settings;
 check(scoring?.pass_td===config.passingTouchdownPoints&&scoring?.rec===config.receptionPoints&&snap.league.roster_positions.filter(v=>v==='FLEX').length===2,'Unverified scoring settings');
 for(const id of ids){
  const h=history.coaches[name(id)],rid='AP-'+String(id).padStart(2,'0');
  check(h&&(!h.franchise_id||h.franchise_id===rid)&&new Set(h.weeks.map(g=>g.week)).size===h.weeks.length,'Invalid franchise history');
 }
 const count=Math.min(history.through_week,14,...snap.rosters.map(t=>t.settings.wins+t.settings.losses+t.settings.ties));
 check(Number.isInteger(count)&&count>0,'No finalized results yet');
 let weeks=[],notes=[];
 for(let w=1;w<=count;w++){
   const list=snap.matchups[w],rows=[null];
   check(list?.length===8,'Incomplete week '+w);
   for(const id of ids){
     const team=list.find(t=>t.roster_id===id);
     check(team&&Number.isFinite(team.points)&&team.matchup_id!=null,'Missing score W'+w);
     const others=list.filter(t=>t.matchup_id===team.matchup_id&&t.roster_id!==id);
     check(others.length===1,'Unpaired score W'+w);
     const score=cents(team.points),opp=others[0].roster_id,against=cents(others[0].points);
     const matches=opt.rows.filter(t=>t.week===w&&t.roster_id===id),row=matches.length===1?matches[0]:null;
     const best=row&&cents(row.actual)===score&&Number.isFinite(row.optimal)&&cents(row.optimal)>=score?cents(row.optimal):null;
     const past=history.coaches[name(id)]?.weeks.find(x=>x.week===w);
     check(past&&cents(past.points)===score&&cents(past.opponent_points)===against,'Coach archive differs in W'+w+' for '+name(id));
     if(best==null)notes.push('Optimal lineup unconfirmed · W'+w+' '+name(id));
     rows.push({id,w,score,opp,against,best,diff:score-against,team});
   }
   weeks.push(rows);
 }
 for(const id of ids){
   const r=snap.rosters.find(x=>x.roster_id===id).settings;
   if(r.wins+r.losses+r.ties===count){
     check(sum(weeks.map(w=>w[id].score))===100*r.fpts+r.fpts_decimal&&weeks.filter(w=>w[id].diff>0).length===r.wins&&weeks.filter(w=>w[id].diff===0).length===r.ties,'Standings reconciliation failed for '+name(id));
   }
 }
 return {weeks,notes,updated:snap.updated_at,year:config.year};
}
export function standings(weeks,perfect=false){
 const scores=weeks.map(w=>w.map(g=>g&&(perfect?g.best:g.score)));
 if(perfect&&scores.some(w=>w.slice(1).includes(null)))return null;
 const teams=ids.map(id=>{
   const series=weeks.map((w,i)=>{
     const s=scores[i],g=w[id],score=s[id],against=s[g.opp],all=ids.filter(j=>j!==id).map(j=>Math.sign(score-s[j]));
     return {...g,score,against,diff:score-against,all,quality:mean(all.map(v=>(v+1)/2))};
   });
   const record=tally(series.map(g=>Math.sign(g.diff))),wins=record[0]+record[2]/2;
   const pf=sum(series.map(g=>g.score)),pa=sum(series.map(g=>g.against));
   const eff=series.every(g=>g.best!=null)&&pf>0?pf/sum(series.map(g=>g.best)):null;
   const q=mean(series.map(g=>g.quality)),recent=mean(series.slice(-3).map(g=>g.quality));
   const streak=Math.sign(series.at(-1).diff);let run=0;
   for(const g of series.slice().reverse()){if(Math.sign(g.diff)!==streak)break;run++}
   return {id,record,wins,series,pf,pa,eff,q,recent,all:tally(series.flatMap(g=>g.all)),luck:wins-q*weeks.length,
     streak:(streak<0?'L':streak?'W':'T')+run};
 });
 for(const t of teams){
   const strength=mean(t.series.map(g=>teams[g.opp-1].q));
   t.strength=strength;
   t.power=100*(.45*t.q+.25*t.recent+.15*strength+.15*(t.eff??t.q));
 }
 return teams.sort(compare);
}
export function seed(teams){
 const groups=['Heroes','Villains'].map(div=>teams.filter(t=>coaches[t.id][2]===div).sort(compare));
 const wild=groups.flatMap(x=>x.slice(2)).sort(compare)[0];
 return [...groups.flatMap(x=>x.slice(0,2)),wild].sort(compare).map(t=>t.id);
}
export function swap(weeks,a,b){
 const index=i=>i===a?b:i===b?a:i;
 return weeks.map(w=>[null,...ids.map(id=>{
   const opp=index(w[index(id)].opp),against=w[opp].score;
   return {...w[id],opp,against,diff:w[id].score-against};
 })]);
}
export function cases(weeks){
 return weeks.flatMap(w=>w.slice(1)).filter(g=>g.diff<0&&g.best>g.against)
   .sort((a,b)=>b.best-b.against-(a.best-a.against)||b.w-a.w);
}
// A head-to-head case separates games actually scheduled from a weekly scoring comparison.
export function courtCase(d,a,b){
 if(!ids.includes(a))a=1;
 if(!ids.includes(b)||b===a)b=ids.includes(8)&&a!==8?8:1;
 const weeks=d.weeks.map(w=>({w:w[a].w,a:w[a].score,b:w[b].score,margin:w[a].score-w[b].score,meeting:w[a].opp===b}));
 const meetings=weeks.filter(w=>w.meeting),record=rows=>tally(rows.map(w=>Math.sign(w.margin)));
 const actual=record(meetings),weekly=record(weeks);
 const leader=r=>r[0]>r[1]?a:r[1]>r[0]?b:0;
 const h=leader(actual),v=leader(weekly);
 const head=meetings.length?(h?name(h)+' leads the season series':'The season series is tied'):'No scheduled meetings yet';
 const scoring=v?name(v)+' wins more scoring weeks':'The weekly comparison is tied';
 const verdict=h&&h===v?name(h)+' leads both the season series and the weekly comparison.':head+'. '+scoring+'.';
 return {a,b,weeks,meetings,actual,weekly,head,scoring,verdict,edge:sum(weeks.map(w=>w.margin)),totals:[sum(weeks.map(w=>w.a)),sum(weeks.map(w=>w.b))],teams:[a,b].map(id=>d.teams.find(t=>t.id===id))};
}
export function bestLineup(team,players){
 const slots={QB:1,RB:2,WR:2,TE:1,K:1,DEF:1},pool=[];
 for(const id of new Set(team.players)){
  const pos=players[id]?.position||(/^[A-Z]{2,3}$/.test(id)?'DEF':null);
  const points=cents(team.players_points?.[id]??0);
  if((!pos&&points)||!Number.isFinite(points))return null;
  if(pos) pool.push({id,pos,points});
 }
 pool.sort((a,b)=>b.points-a.points||Number(team.starters.includes(b.id))-Number(team.starters.includes(a.id)));
 const picked=[],flex=[];
 for(const p of pool){
  if(slots[p.pos]>0){picked.push(p);slots[p.pos]--}
  else if(['RB','WR','TE'].includes(p.pos))flex.push(p);
 }
 picked.push(...flex.slice(0,2));
 const selected=picked.map(p=>p.id);
 return {full:picked.length===10,score:sum(picked.map(p=>p.points)),start:selected.filter(id=>!team.starters.includes(id)),sit:team.starters.filter(id=>!selected.includes(id))};
}
// Probability from independent whole-week score draws, using only games before the forecast.
export function chance(weeks,a,b){
 const scores=weeks.map(w=>w[b].score);
 return mean(weeks.flatMap(w=>scores.map(s=>(Math.sign(w[a].score-s)+1)/2)));
}
export function validate(weeks){
 let errors=[];
 for(let i=4;i<weeks.length;i++)for(const g of weeks[i].slice(1)){
   if(g.id<g.opp&&g.diff!==0)errors.push((chance(weeks.slice(0,i),g.id,g.opp)-Number(g.diff>0))**2);
 }
 return {n:errors.length,brier:mean(errors)};
}
// A five-team knockout with three byes. Leverage observed winners, never advance a projected winner.
export function bracket(weeks,seeds,official=[],live=[]){
 const [a,b,c,d,e]=seeds,finals={},matches=[];
 function play(left,right,r){
   const out={};
   for(const x of Object.keys(left).map(Number))for(const y of Object.keys(right).map(Number)){
    let p=chance(weeks,x,y);
    const result=official.find(g=>g.r===r&&(r!==3||g.p===1)&&[g.t1,g.t2].includes(x)&&[g.t1,g.t2].includes(y));
    if(result?.w===x||result?.w===y){p=Number(result.w===x);finals[r+'-'+x+'-'+y]=result.w}
    else {
      const l=live.find(g=>g.roster_id===x),m=live.find(g=>g.roster_id===y);
      if(l&&m&&((l.matchup_id!=null&&l.matchup_id===m.matchup_id)||(r===2&&result&&l.matchup_id==null&&m.matchup_id==null&&l.finished&&m.finished))&&Number.isFinite(l.points)&&Number.isFinite(m.points)){
        p=remainingChance(weeks,l,m);
      }
    }
    out[x]=(out[x]||0)+p*left[x]*right[y];out[y]=(out[y]||0)+(1-p)*left[x]*right[y];
    const decided=i=>official.some(g=>g.r===r-1&&g.w===i);
    if(r===1||(r===2&&(x===b||decided(y)))||(r===3&&decided(x)&&decided(y)))matches.push({x,y,r,p,winner:finals[r+'-'+x+'-'+y]||null});
   }
   return out;
 }
 const one=id=>({[id]:1}),wc=play(one(d),one(e),1),s1=play(one(a),wc,2),s2=play(one(b),one(c),2);
 return {odds:play(s1,s2,3),wc,s1,s2,finals,matches};
}
export function remainingChance(weeks,l,m){
 const draw=g=>weeks.map(w=>{
   const past=w[g.roster_id].team.starters_points;
   const liveSlots=g.starters_points||[];
   if(!liveSlots.length||past.length!==liveSlots.length)return w[g.roster_id].score;
   return cents(g.points)+sum(past.map((n,i)=>liveSlots[i]===0&&!g.finished?.[i]&&g.starters?.[i]!=='0'?cents(n):0));
 });
 const other=draw(m);
 return mean(draw(l).flatMap(x=>other.map(y=>(Math.sign(x-y)+1)/2)));
}
export function scoreEvents(before,after){
 let changes=[];
 for(const g of after){
  const prev=before.find(x=>x.roster_id===g.roster_id&&x.matchup_id===g.matchup_id);
  if(!prev||prev.points===g.points||g.matchup_id==null)continue;
  const opp=after.find(x=>x.roster_id!==g.roster_id&&x.matchup_id===g.matchup_id);
  const oldOpp=before.find(x=>x.roster_id===opp?.roster_id);
  if(!opp||!oldOpp)continue;
  const flip=g.points>opp.points&&prev.points<=oldOpp.points;
  changes.push({id:g.roster_id,opp:opp.roster_id,delta:cents(g.points)-cents(prev.points),flip,comeback:flip&&oldOpp.points-prev.points>=10});
 }
 return changes;
}
export function draftRows(picks,weeks){
 const sorted=picks.slice().sort((a,b)=>a.pick_no-b.pick_no);
 const rows=sorted.map(p=>{
  const pid=String(p.player_id),shown=weeks.map(w=>w.slice(1).find(g=>g.team.players.includes(pid)));
  const values=shown.map(g=>g?cents(g.team.players_points?.[pid]??0):null);
  const total=sum(values.filter(v=>v!=null)),coverage=shown.filter(Boolean).length;
  return {...p,pid,total,coverage,values,pos:p.metadata?.position};
 });
 for(const p of rows){
  const peers=rows.filter(x=>x.pos===p.pos&&x.coverage>0);
  const ranked=peers.slice().sort((a,b)=>b.total-a.total);
  p.positionCost=peers.indexOf(p)+1;p.rank=ranked.findIndex(x=>x.total===p.total)+1;
  p.value=p.coverage?p.positionCost-p.rank:null;
  p.grade=!p.coverage?'—':p.value>=3?'A':p.value>=1?'B':p.value===0?'C':p.value>=-2?'D':'F';
 }
 return rows;
}
export function gradeTrades(transactions,weeks){
 const seen=new Set(),res=[];
 for(const tx of transactions){
  if(tx.status!=='complete'||tx.type!=='trade'||seen.has(tx.transaction_id))continue;
  seen.add(tx.transaction_id);
  const from=Number(tx.leg);
  if(!Number.isInteger(from)||from<0)continue;
  const sides=tx.roster_ids.map(id=>{
    const got=Object.entries(tx.adds||{}).filter(([,to])=>to===id).map(([p])=>p);
    const sent=Object.entries(tx.drops||{}).filter(([,by])=>by===id).map(([p])=>p);
    let started=0,undo=0,observed=0;
    for(const w of weeks.slice(from)){
      const g=w[id].team;
      for(const p of got)if(g.starters.includes(p))started+=cents(g.players_points?.[p]??0);
      for(const p of sent){
        const t=w.slice(1).find(x=>x.team.players.includes(p));
        if(t){undo+=cents(t.team.players_points?.[p]??0);observed++}
      }
    }
    return {id,got,sent,started,undo,observed};
  });
  res.push({from,sides:sides.sort((a,b)=>b.started-a.started),picks:tx.draft_picks||[],budget:tx.waiver_budget||[]});
 }
 return res.sort((a,b)=>b.from-a.from);
}

// Counterfactual lineups retain all unrelated players and require an observed score
// and a known position. Compare legal optima on both sides of the substitution.
export function replayMove(weeks,id,remove,add,players,from=0){
 const rows=[];
 for(const w of weeks.slice(from)){
  const g=w[id],t=g.team;
  if(!remove.every(p=>t.players.includes(p))||add.some(p=>t.players.includes(p)))continue;
  const seen=add.map(p=>w.slice(1).find(x=>x.team.players.includes(p)));
  if(seen.some(x=>!x)||g.best==null||bestLineup(t,players)?.score!==g.best)continue;
  const next={...t,players:[...t.players.filter(p=>!remove.includes(p)),...add],players_points:{...t.players_points}};
  for(const [i,p] of add.entries())next.players_points[p]=seen[i].team.players_points[p]??0;
  const alt=bestLineup(next,players);
  if(!alt||!alt.full)continue;
  rows.push({week:g.w,base:g.best,alternate:alt.score,diff:alt.score-g.best,opponent:g.against});
 }
 return rows;
}


// Only paired, resolved Sleeper results can advance a team. Placement games
// are kept out of title calculations, even if the same coaches meet again.
export function titleWinner(games){
 const finals=games.filter(g=>g.r===3&&g.p===1&&ids.includes(g.w)&&[g.t1,g.t2].includes(g.w)&&g.t1!==g.t2&&ids.includes(g.t1)&&ids.includes(g.t2));
 return finals.length===1?finals[0].w:0;
}
export function archivedWeeks(book,history){
 if(book?.year!==history.season||book.games?.length!==history.through_week)throw Error('Season book does not match');
 if(book.franchises&&!ids.every(id=>book.franchises[id]?.id==='AP-'+String(id).padStart(2,'0')&&book.franchises[id].coach===name(id)))throw Error('Franchise mismatch');
 return book.games.map((matches,i)=>{
   const week=[null];
   const put=(coach,opponent,score,against)=>{
     const id=ids.find(x=>name(x)===coach),opp=ids.find(x=>name(x)===opponent);
     const result=history.coaches[coach]?.weeks?.[i];
     if(!id||!opp||id===opp||week[id]||result?.week!==i+1||!Number.isInteger(score)||!Number.isInteger(against)||
       cents(result?.points)!==score||cents(result?.opponent_points)!==against)throw Error('Unverified season game');
     week[id]={id,opp,score,against,diff:score-against,w:i+1,best:book.optimal?.[i]?.[id-1]??null,bench:book.bench?.[i]?.[id-1]};
   };
   for(const [a,b,x,y] of matches){put(a,b,x,y);put(b,a,y,x)}
   if(!ids.every(id=>week[id]))throw Error('Missing matchup');
   return week;
 });
}
