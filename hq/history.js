import {ids,name,coaches,standings,tally,sum,mean,pts,titleWinner,cents,seed} from './league.js';

const idOf=n=>ids.find(i=>name(i)===n);
const record=games=>tally(games.map(g=>Math.sign(g.diff)));
const sort=(list,key)=>list.slice().sort((x,y)=>key(y)-key(x));
const level=(a,b)=>Number(a===b);
export function seasons(d){
 const years=new Map();
 for(const b of d.books||[]){
   if(!b.weeks?.length||b.year>=d.year)continue;
   years.set(b.year,{...b,teams:standings(b.weeks),champ:idOf(b.champion),
    post:(b.postseason||[]).map(([round,w,l])=>({round,w:idOf(w),l:idOf(l)})).filter(g=>g.w&&g.l&&g.w!==g.l)});
 }
 const post=(d.official||[]).filter(g=>[1,2,3].includes(g.r)&&(g.r!==3||g.p===1)&&ids.includes(g.w)&&ids.includes(g.l)&&g.w!==g.l&&[g.t1,g.t2].includes(g.w)&&[g.t1,g.t2].includes(g.l))
 .map(g=>({round:g.r,w:g.w,l:g.l}));
 years.set(d.year,{year:d.year,weeks:d.weeks,teams:d.teams,champ:titleWinner(d.official||[]),post,survivor:d.contests?.survivor_champion?.season===d.year?d.contests.survivor_champion.manager:null});
 return [...years.values()].sort((a,b)=>a.year-b.year);
}
export function stats(t){
 const scores=t.series.map(g=>g.score),avg=mean(scores);
 const volatility=Math.sqrt(mean(scores.map(n=>(n-avg)**2)));
 return {avg,volatility,expected:t.q*scores.length,bench:t.eff==null?null:sum(t.series.map(g=>g.best-g.score)),late:mean(scores.slice(-3)),close:record(t.series.filter(g=>Math.abs(g.diff)<=500))};
}
function streaks(gs){
 let current=0,win=0,loss=0;
 for(const g of gs){
   const s=Math.sign(g.diff);
   current=s===0?0:s===Math.sign(current)?current+s:s;
   win=Math.max(win,current);loss=Math.max(loss,-current);
 }
 return {win,loss,current};
}
export function career(d,id){
 const byYear=seasons(d).map(y=>{
   const t=y.teams.find(t=>t.id===id);
   return {year:y.year,rank:y.teams.findIndex(t=>t.id===id)+1,team:y.franchises?.[id]?.team||coaches[id][1],t,champ:y.champ===id,
    post:y.post.filter(g=>g.w===id||g.l===id).map(g=>({...g,year:y.year,diff:g.w===id?1:-1})),
    division:y.franchises?.[id]?.division||coaches[id][2],franchises:y.franchises};
 });
 const games=byYear.flatMap(y=>y.t.series.map(g=>({...g,year:y.year,division:y.division===(y.franchises?.[g.opp]?.division||coaches[g.opp][2])})));
 const post=byYear.flatMap(y=>y.post),regular=record(games),overall=record([...games,...post]);
 const opponents=ids.filter(n=>n!==id).map(n=>{
  const played=games.filter(g=>g.opp===n);
  return {id:n,games:played,margin:mean(played.map(g=>Math.abs(g.diff)))};
 }).filter(t=>t.games.length).sort((a,b)=>b.games.length-a.games.length||a.margin-b.margin);
 return {id,byYear,games,post,regular,overall,division:record(games.filter(g=>g.division)),playoffs:record(post),
  winPct:(overall[0]+overall[2]/2)/sum(overall),all:tally(games.flatMap(g=>g.all)),pf:sum(games.map(g=>g.score)),pa:sum(games.map(g=>g.against)),
  peak:sort(games,g=>g.score)[0],low:sort(games,g=>-g.score)[0],win:sort(games.filter(g=>g.diff>0),g=>g.diff)[0],
  loss:sort(games.filter(g=>g.diff<0),g=>-g.diff)[0],streak:streaks(games),rival:opponents[0],
  appearances:post.filter(g=>g.round===3).length,titles:byYear.filter(y=>y.champ).length};
}
export function rivalry(d,a,b,year=0){
 const years=seasons(d).filter(y=>!year||y.year===year);
 const weeks=years.flatMap(y=>y.weeks.map(w=>({year:y.year,w:w[a].w,a:w[a].score,b:w[b].score,diff:w[a].score-w[b].score,met:w[a].opp===b})));
 const meetings=weeks.filter(g=>g.met),post=years.flatMap(y=>y.post.filter(g=>[a,b].includes(g.w)&&[a,b].includes(g.l)).map(g=>({year:y.year,w:14+g.round,post:true,diff:g.w===a?1:-1})));
 const history=[...meetings,...post].sort((x,y)=>x.year-y.year||x.w-y.w);
 return {years,weeks,meetings,post,history,series:record(history),weekly:record(weeks),scheduled:record(meetings),playoff:record(post),
   run:streaks(history).current,closest:sort(meetings,g=>-Math.abs(g.diff))[0],rout:sort(meetings,g=>Math.abs(g.diff))[0],
   totals:['a','b'].map(k=>sum(weeks.map(g=>g[k]))),titles:[a,b].map(i=>sum(years.map(y=>level(y.champ,i))))};
}
export function cabinet(d){
 const list=[];
 for(const y of seasons(d)){
   const add=(id,title,note,rule,style)=>{if(ids.includes(id))list.push([id,title,note,y.year,rule,style])};
   add(y.champ,'League champion','Championship final','Win the official title game. Only the championship result counts.','crown');
   add(idOf(y.survivor),'Weapon X','Survivor champion','Win the official Survivor competition under the league’s revival rules.','claw');
   if(y.weeks.length!==14)continue;
   for(const div of ['Heroes','Villains']){
     const [t,u]=y.teams.filter(t=>(y.franchises?.[t.id]?.division||coaches[t.id][2])===div);
     if(t&&u&&(t.wins!==u.wins||t.pf!==u.pf))add(t.id,div+' division',t.record[0]+' wins · '+pts(t.pf)+' points for','Finish first in the '+div+' division by record, then points for.',div);
   }
   const unique=(key,label,format,rule,style)=>{
     const [x,z]=sort(y.teams,key);
     if(key(x)>key(z))add(x.id,label,format(x),rule,style);
   };
   unique(t=>t.pf,'The Galactus Award',t=>pts(t.pf)+' points','Score the most regular-season points.','planet');
   unique(t=>t.q,'Master of the Multiverse',t=>t.all[0]+' wins in '+sum(t.all)+' comparisons','Lead the regular season in all-play win percentage. A tie counts as half a win.','portal');
   unique(t=>t.wins,'Invincible',t=>(100*t.wins/y.weeks.length).toFixed(1)+'% wins','Post the highest regular-season win percentage. Exact ties await a ruling.','shield');
 }
 return list.sort((x,y)=>y[3]-x[3]);
}
export function finishes(d,id=0){
 const all=seasons(d).flatMap(y=>y.weeks.flatMap(w=>w.slice(1).filter(g=>g.diff>0||!g.diff&&g.id<g.opp).map(g=>({...g,year:y.year}))));
 return all.filter(g=>!id||[g.id,g.opp].includes(id)).sort((x,y)=>x.diff-y.diff||y.year-x.year||y.w-x.w);
}
// Find one-for-one legal swaps. A starting FLEX may slide into a vacated base slot.
export function options(g,players){
 const t=g.team,slots=['QB','RB','RB','WR','WR','TE','FLEX','FLEX','K','DEF'],flex=['RB','WR','TE'];
 if(!t?.players_points||t.starters?.length!==slots.length||!Array.isArray(t.players))return [];
 const pos=p=>players[p]?.position||(/^[A-Z]{2,3}$/.test(p)?'DEF':null);
 const seen=p=>p!=='0'&&Number.isFinite(t.players_points[p]);
 const result=[];
 for(const [index,out] of t.starters.entries()){
   if(!seen(out))continue;
   const slot=slots[index];
   for(const into of new Set(t.players)){
     if(t.starters.includes(into)||!seen(into))continue;
     const type=pos(into);
     const slide=flex.includes(type)&&flex.includes(slot)&&t.starters.slice(6,8).find(p=>pos(p)===slot);
     if(type!==slot&&!(slot==='FLEX'&&flex.includes(type))&&!slide)continue;
     const diff=cents(t.players_points[into])-cents(t.players_points[out]);
     if(g.best!=null&&g.score+diff>g.best)continue;
     result.push({out,into,slot,slide:type!==slot&&slide||null,diff,score:g.score+diff,index,bench:t.players.indexOf(into)});
   }
 }
 return sort(result,r=>r.diff);
}
export function rewrite(d,id,w,score){
 if(!Number.isSafeInteger(score)||!d.weeks[w-1]?.[id])throw Error('Unknown score');
 const weeks=d.weeks.slice(),week=weeks[w-1].slice(),g=week[id],other=week[g.opp];
 week[id]={...g,score,diff:score-other.score};
 week[g.opp]={...other,against:score,diff:other.score-score};
 weeks[w-1]=week;
 const teams=standings(weeks);
 return {weeks,teams,seeds:seed(teams)};
}

export function weeklyHonors(weeks){
 const wins=[];
 weeks.forEach((week,i)=>{
   const games=week.slice(1);
   const add=(title,rule,rows,metric,readout=metric)=>{
     const [best,next]=sort(rows,metric);
     if(best&&Number.isFinite(metric(best))&&(!next||metric(best)>metric(next)))
       wins.push({w:i+1,id:best.id,title,rule,points:readout(best)});
   };
   const won=games.filter(g=>g.diff>0),lost=games.filter(g=>g.diff<0);
   add('Battle Beast','Highest score',games,g=>g.score);
   add('Uncle Ben','Lowest score',games,g=>-g.score,g=>g.score);
   add('Punisher','Largest winning margin',won,g=>g.diff);
   add('Doctor Strange','Closest win',won,g=>-g.diff,g=>g.diff);
   add('The Joker','Highest losing score',lost,g=>g.score);
   add('Suicide Squad','Lowest losing score',lost,g=>-g.score,g=>g.score);
   if(i){
     const fall=g=>weeks[i-1][g.id].score-g.score;
     add('Goblin Glider','Largest week-to-week drop',games.filter(g=>fall(g)>0),fall);
   }
   const total=g=>g.team?.players_points?sum(Object.entries(g.team.players_points).filter(([p])=>!g.team.starters.includes(p)).map(([,val])=>cents(val))):g.bench;
   if(games.every(g=>Number.isFinite(total(g))))add('The Watcher','Highest total bench score',games.filter(g=>total(g)>0),total);
 });
 return wins;
}

// Swap two schedules symmetrically, retaining their head-to-head games.
export function scheduleRows(d,id){
 const original=d.teams.find(t=>t.id===id);
 return ids.filter(other=>other!==id).map(other=>{
  const series=d.weeks.map(w=>{
    const opponent=w[other].opp===id?other:w[other].opp;
    return Math.sign(w[id].score-w[opponent].score);
  });
  const results=tally(series),change=results[0]+results[2]/2-original.wins;
  return {other,results,change};
 }).sort((x,y)=>y.change-x.change||x.other-y.other);
}
