import {ids,name,coaches,pts,cents,rec,seed,standings} from './league.js';
import {esc,crest,color,div,link,legacy,icon,button} from './ui.js';
import {base,read,save,published,privateDesk} from './data.js';

const END=14;
const gameKey=(w,a,b)=>w+':'+Math.min(a,b)+':'+Math.max(a,b);
const ordered=list=>list.slice().sort((a,b)=>b.wins-a.wins||b.pf-a.pf||a.id-b.id);
export function replayWeeks(d){
 const last=Math.min(END,d.weeks.length);
 return Array.from(new Set([Math.min(12,last),Math.min(13,last),last].filter(w=>w>=1))).sort((a,b)=>a-b);
}
export function raceGames(d,start){
 const games=[],missing=[];
 for(let w=start+1;w<=END;w++){
  const fw=d.weeks[w-1];
  if(fw){for(const a of ids){const g=fw[a],b=g.opp;if(a<b)games.push({w,a,b,key:gameKey(w,a,b),actual:[g.score,fw[b].score]})}continue}
  const rows=d.schedule?.[w]||[],pairs=new Map();
  for(const r of rows){if(r.matchup_id==null||!ids.includes(r.roster_id))continue;const pair=pairs.get(r.matchup_id)||[];pair.push(r.roster_id);pairs.set(r.matchup_id,pair)}
  if(pairs.size!==4||Array.from(pairs.values()).some(p=>p.length!==2)||new Set(Array.from(pairs.values()).flat()).size!==8){missing.push(w);continue}
  for(const pair of pairs.values()){const [a,b]=pair.sort((x,y)=>x-y);games.push({w,a,b,key:gameKey(w,a,b),actual:null})}
 }
 return {games,missing};
}
const validScore=s=>typeof s==='string'&&/^-?\d{1,4}(?:\.\d{1,2})?$/.test(s.trim())&&Math.abs(Number(s))<=1000;
export function scoreChoice(choice){
 const xs=choice?.scores;if(!Array.isArray(xs)||xs.length!==2||!xs.every(validScore))return null;
 return xs.map(s=>cents(Number(s)));
}
export function raceModel(d,start,selections={}){
 const {games,missing}=raceGames(d,start);
 const baseline=standings(d.weeks.slice(0,start)).map(t=>({id:t.id,record:t.record.slice(),pf:t.pf,wins:t.wins}));
 if(missing.length||!baseline.length||games.length>12)return {games,missing,baseline,unavailable:true};
 const locked=games.map(g=>{const c=selections[g.key],scores=scoreChoice(c);return {scores,winner:scores?(scores[0]===scores[1]?-1:scores[0]>scores[1]?g.a:g.b):[g.a,g.b].includes(c?.winner)?c.winner:0}});
 const undecided=locked.filter(x=>!x.winner).length,scored=locked.filter(x=>x.scores).length;
 const total=2**undecided,counts=Object.fromEntries(ids.map(id=>[id,{in:0,bye:0,seeds:[0,0,0,0,0]}]));
 const paths=[],boards=new Map(),impacts=games.map(()=>[{total:0,counts:Object.fromEntries(ids.map(id=>[id,0]))},{total:0,counts:Object.fromEntries(ids.map(id=>[id,0]))}]);let exactTie=false,oneList=null;
 for(let mask=0;mask<total;mask++){
  let bit=0;const outcomes=[];const list=baseline.map(t=>({...t,record:t.record.slice()}));const by=id=>list.find(t=>t.id===id);
  for(let i=0;i<games.length;i++){const g=games[i],l=locked[i],a=by(g.a),b=by(g.b),winner=l.winner||((mask>>bit++)&1?g.b:g.a);
   outcomes.push(winner);if(l.scores){a.pf+=l.scores[0];b.pf+=l.scores[1]}
   if(winner===-1){a.record[2]++;b.record[2]++;a.wins+=.5;b.wins+=.5}
   else{const win=winner===g.a?a:b,loss=winner===g.a?b:a;win.record[0]++;win.wins++;loss.record[1]++}
  }
  const q=seed(list);
  // Move a coach behind or ahead of every equal-record rival to bound all points tiebreaks.
  const bound=(id,high)=>seed(list.map(t=>t.id===id?{...t,pf:high?Infinity:-Infinity}:t)).includes(id);
  const tied=list.filter(t=>list.some(v=>v!==t&&t.wins===v.wins&&t.pf===v.pf)).map(t=>t.id);
  const safe=[],possible=[],ambiguous=[];
  for(const id of ids){
   if(bound(id,false))safe.push(id);
   if(bound(id,true))possible.push(id);
   if(tied.includes(id)){
    const before=list.filter(t=>t.pf===by(id).pf&&t.wins===by(id).wins);
    const inside=n=>seed(list.map(t=>before.includes(t)?{...t,pf:t.pf+(t.id===id?n:0)}:t)).includes(id);
    if(inside(.1)!==inside(-.1))ambiguous.push(id);
   }
  }
  paths.push({outcomes,q,safe,possible,ambiguous});
  const sig=q.join('-'),row=boards.get(sig)||{q,count:0};row.count++;boards.set(sig,row);
  q.forEach((id,i)=>{counts[id].in++;if(i<3)counts[id].bye++;counts[id].seeds[i]++});
  outcomes.forEach((winner,i)=>{if(!locked[i].winner){const side=winner===games[i].a?0:1;const r=impacts[i][side];r.total++;q.forEach(id=>r.counts[id]++)}});
  if(list.some((a,i)=>list.slice(i+1).some(b=>a.wins===b.wins&&a.pf===b.pf)))exactTie=true;
  if(total===1)oneList=ordered(list);
 }
 const alternatives=[...boards.values()].sort((a,b)=>b.count-a.count||a.q.join('-').localeCompare(b.q.join('-')));
 const modal=alternatives[0];
 const swings=games.map((g,i)=>{const [a,b]=impacts[i];if(!a.total||!b.total)return null;
  const teams=ids.map(id=>({id,a:a.counts[id]/a.total,b:b.counts[id]/b.total})).sort((x,y)=>Math.abs(y.a-y.b)-Math.abs(x.a-x.b));
  return {g,teams,total:teams.reduce((n,t)=>n+Math.abs(t.a-t.b),0)};
 }).filter(Boolean).sort((a,b)=>b.total-a.total);
 return {paths,swings,games,missing,baseline,total,counts,modal,alternatives,exactTie,oneList,selected:games.length-undecided,scored,locked,unavailable:false};
}
// Smallest sufficient set of winners. Check every completion of the remaining picks.
export function routeToPlayoffs(m,id){
 if(m.unavailable)return null;
 const open=m.games.map((g,i)=>({...g,i})).filter(g=>!m.locked[g.i].winner);
 const own=open.filter(g=>[g.a,g.b].includes(id));
 const out=m.paths.filter(p=>own.every(g=>p.outcomes[g.i]===id));
 const lost=m.paths.filter(p=>own.every(g=>p.outcomes[g.i]!==id));
 const enter=p=>p.q.includes(id)&&!p.ambiguous.includes(id);
 const safe=p=>p.safe.includes(id);
 const no=p=>!p.possible.includes(id);
 const alive=m.paths.some(p=>p.possible.includes(id));
 const secure=m.paths.every(safe);
 const control=own.length>0&&out.every(safe);
 const certain=out.every(enter);
 const threat=open.flatMap(g=>[g.a,g.b].filter(i=>i!==id).filter(i=>m.paths.filter(p=>p.outcomes[g.i]===i).every(no)).map(i=>({id:i,w:g.w})));
 const guaranteed=m.paths.some(safe);
 const predicate=guaranteed?safe:enter;
 const good=m.paths.filter(predicate);
 let route=[];
 if(good.length&&good.length<m.paths.length){
   // Project winners onto subsets, starting with the fewest required picks.
   const bad=m.paths.filter(p=>!predicate(p));
   const project=(mask,p)=>open.reduce((k,g,i)=>k+((mask>>i&1)&&p.outcomes[g.i]===g.a?1<<i:0),0);
   const masks=Array.from({length:2**open.length-1},(_,i)=>i+1).sort((a,b)=>a.toString(2).replaceAll('0','').length-b.toString(2).replaceAll('0','').length);
   for(const mask of masks){
     const blocked=new Set(bad.map(p=>project(mask,p)));
     const example=good.find(p=>!blocked.has(project(mask,p)));
     if(example){route=open.filter((g,i)=>mask>>i&1).map(g=>({...g,winner:example.outcomes[g.i]}));break}
   }
 }
 return {route,secure,alive,control,certain,threat,guaranteed,own:own.length,
    wins:out.filter(enter).length,winTotal:out.length,losses:lost.filter(enter).length,lossTotal:lost.length,
    unresolved:m.paths.filter(p=>p.ambiguous.includes(id)).length,admitted:m.paths.filter(enter).length};
}
function pathCard(d,s,m){
 const id=s.focus||d.me||m.games.find(g=>!d.seeds.includes(g.a))?.a||1,r=routeToPlayoffs(m,id);
 if(!r)return '';
 const status=r.unresolved&&m.scored===m.games.length?'Tiebreak ruling needed':m.total===1&&m.scored===m.games.length?(r.admitted?'Qualified in this replay':'Eliminated in this replay'):r.secure?'In on record alone':!r.alive?'Out on record alone':r.control?'Controls own destiny':r.admitted===m.total?'In at current points':r.own&&r.certain?'Win out and hold the points tiebreak':r.admitted?'Needs help':'Needs a points swing';
 const move=g=>'W'+g.w+' · '+name(g.winner)+' over '+name(g.winner===g.a?g.b:g.a);
 return '<section class="path-card"><div class="line"><h3>Path to the playoffs</h3><select aria-label="Playoff path for" data-path-id>'+ids.map(i=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+name(i)+'</option>').join('')+'</select></div><h2>'+status+'</h2>'+
 '<p>'+r.admitted+' of '+m.total+(m.total===1?' outcome qualifies at the points shown.':' combinations qualify at the points shown.')+(r.unresolved?' '+r.unresolved+' require a ruling.':'')+'</p>'+
 (r.own?'<div class="path-split"><span>Win out <b>'+r.wins+' / '+r.winTotal+'</b></span><span>Lose out <b>'+r.losses+' / '+r.lossTotal+'</b></span></div>':'')+
 (r.route.length?'<h3>'+(r.guaranteed?'One guarantee on record':'One route at these points')+'</h3><p>'+r.route.map(move).join(' · ')+'</p><button data-path-apply="'+id+'">Apply these winners</button>':'')+
 (r.alive&&r.threat.length?'<p>Eliminated on record if any wins · '+r.threat.map(g=>name(g.id)+' W'+g.w).join(', ')+'</p>':'')+
 '<small>Counts use your picks and entered points. Open games split into wins and losses. Enter both scores to include a tie. A record guarantee survives every points order.</small></section>';
}
const sharePct=(n,total)=>total?(100*n/total).toFixed(1).replace(/\.0$/,'')+'%':'—';
const queryState=(d,w)=>d.sim?.start===w?d.sim:{start:w,selections:{},playoff:{},mode:'race',bracketSource:'actual',showScores:{},sharedToken:null};
function cleanState(d,w,token){
 if(!token||token.length>6500)return null;
 try{const raw=JSON.parse(decodeURIComponent(token));const {games}=raceGames(d,w);const selections={};for(const g of games){const c=raw.s?.[g.key];if(!c)continue;const scores=Array.isArray(c.scores)?c.scores.slice(0,2).map(x=>typeof x==='string'?x.slice(0,8):''):['',''];selections[g.key]={winner:[g.a,g.b].includes(c.winner)?c.winner:0,scores};}
 const playoff={};for(const [key,id] of Object.entries(raw.p||{}))if(/^r[1-4]\d?-\d{1,2}-\d{1,2}$/.test(key)&&ids.includes(id))playoff[key]=id;
 return {start:w,selections,playoff,focus:ids.includes(raw.f)?raw.f:null,mode:raw.m==='bracket'?'bracket':'race',bracketSource:raw.b==='race'?'race':'actual',showScores:Object.fromEntries(Object.entries(selections).filter(([k,c])=>c.scores.some(Boolean)).map(([k])=>[k,true])),sharedToken:token};
 }catch{return null}
}
function getState(d,requested,token){
 const choices=replayWeeks(d),last=d.weeks.length;
 const w=choices.includes(requested)?requested:d.sim&&choices.includes(d.sim.start)?d.sim.start:(last>=14?Math.min(12,last):last);
 if(token&&d.sim?.sharedToken!==token){const restored=cleanState(d,w,token);if(restored){d.sim=restored;return restored}}
 if(!d.sim&&last===END&&!requested){
   d.sim=queryState(d,w);d.sim.mode='bracket';
 }
 return d.sim=queryState(d,w);
}
const choiceKey=(round,a,b)=>'r'+round+'-'+Math.min(a,b)+'-'+Math.max(a,b);
export function playoffModel(q,picks={},official=[]){
 const match=(round,a,b)=>{const key=a&&b?choiceKey(round,a,b):'',result=key&&official.find(g=>g.r===(round===1?1:round===4?3:2)&&(round!==4||g.p===1)&&[a,b].includes(g.w)&&[g.t1,g.t2].includes(a)&&[g.t1,g.t2].includes(b)),winner=result?result.w:key&&[a,b].includes(picks[key])?picks[key]:0;return {round,a,b,key,winner,locked:!!result}};
 if(q.length!==5)return null;
 const wild=match(1,q[3],q[4]),semiA=match(2,q[0],wild.winner),semiB=match(3,q[1],q[2]),final=match(4,semiA.winner,semiB.winner);
 return {wild,semiA,semiB,final,champion:final.winner};
}
function gameCard(g,m,s){
 const i=m.games.indexOf(g),lock=m.locked?.[i],c=s.selections[g.key]||{},score=scoreChoice(c),show=s.showScores[g.key]??c.scores?.some(Boolean);
 const side=(id)=>`<button type="button" class="sim-team-choice" data-sim-winner="${g.key}/${id}" aria-pressed="${lock?.winner===id}" ${score?'disabled':''} style="--coach-color:${color(id)}">${crest(id)}<span>${name(id)}</span></button>`;
 return `<div class="sim-game"><div class="sim-game-top"><span>Week ${g.w}</span><button type="button" class="sim-any" data-sim-winner="${g.key}/0" aria-pressed="${!lock?.winner}" ${score?'disabled':''}>Any winner</button></div>
 <div class="sim-versus">${side(g.a)}<span>VS</span>${side(g.b)}</div>
 <button type="button" class="sim-score-toggle" data-sim-score-toggle="${g.key}" aria-expanded="${!!show}">${show?'Hide':'Enter'} scores ${score?'· '+pts(score[0])+' – '+pts(score[1]):''}</button>
 ${show?`<div class="sim-scores">${[g.a,g.b].map((id,j)=>`<label><span>${name(id)} score</span><input type="text" inputmode="decimal" maxlength="8" data-sim-score="${g.key}/${j}" placeholder="0.00" value="${esc(c.scores?.[j]||'')}" aria-label="${name(id)} Week ${g.w} score"></label>`).join('')}<button type="button" class="sim-clear-score" data-sim-clear="${g.key}">Clear</button></div><p class="sim-score-note">${score?(score[0]===score[1]?'Tie game':name(score[0]>score[1]?g.a:g.b)+' wins · scores count toward PF'):c.scores?.some(Boolean)?'Enter both valid scores to apply points.':'Optional: enter both scores to change points-for tiebreaks.'}</p>`:''}</div>`;
}
const teamSeed=(id,q,sub='')=>id?`<div class="sim-seed" style="--coach-color:${color(id)}">${crest(id)}<span><b>#${q.indexOf(id)+1} ${name(id)}</b><small>${div(id)}${sub?' · '+sub:''}</small></span></div>`:'<div class="sim-seed sim-tbd">TBD</div>';
function matchup(m,q,label,interactive){
 return `<div class="sim-play-match"><h3>${label}</h3>${[m.a,m.b].map(id=>id?interactive&&m.key?`<button type="button" class="sim-bracket-pick ${m.winner===id?'sim-advances':''}" data-sim-playoff="${m.key}/${id}" ${m.locked?'disabled':''} aria-pressed="${m.winner===id}">${teamSeed(id,q)}<span>${m.locked?m.winner===id?'Won':'Final':m.winner===id?'Advances':'Pick'}</span></button>`:teamSeed(id,q):'<div class="sim-seed sim-tbd">Winner TBD</div>').join('')}</div>`;
}
function bracketHtml(q,state,interactive=false){
 const p=playoffModel(q,interactive?state.playoff:{},interactive&&state.bracketSource==='actual'?state.official:[]);if(!p)return '';
 return `<div class="sim-bracket">
 <div class="sim-round"><h3>W15 · Wild Card</h3>${matchup(p.wild,q,'#4 vs. #5',interactive)}<div class="sim-byes"><h3>First-round byes</h3>${q.slice(0,3).map(id=>teamSeed(id,q)).join('')}</div></div>
 <div class="sim-round"><h3>W16 · Semifinals</h3>${matchup(p.semiA,q,'Semifinal 1',interactive)}${matchup(p.semiB,q,'Semifinal 2',interactive)}</div>
 <div class="sim-round"><h3>W17 · Championship</h3>${matchup(p.final,q,'Title game',interactive)}<div class="sim-champ"><span>${icon('cup')}</span><h3>${p.champion?esc(name(p.champion)):'Champion TBD'}</h3><small>${p.final.locked?'Official champion':p.champion?'Simulated champion':'Pick semifinal winners'}</small></div></div>
 </div>`;
}
function outputHtml(d,s,m){
 if(s.mode==='bracket'){
  if(s.bracketSource==='race'&&m.unavailable)return '<section class="panel"><p>Waiting for a verified schedule. Check the playoff race.</p></section>';
  const q=s.bracketSource==='race'&&!m.unavailable?m.modal.q:d.seeds;
  if((s.bracketSource!=='race'&&d.weeks.length<END)||q.length!==5)return '<section class="panel"><h2>Playoff bracket</h2><p>The regular season is not final. Use Playoff Race to model the possible seeds.</p></section>';
  s.official=d.official;const p=playoffModel(q,s.playoff,s.bracketSource==='actual'?d.official:[]);
  return `<section class="panel sim-output"><div class="sim-result-head"><div><div class="eyebrow">WHAT IF · POSTSEASON</div><h2>Pick your champion</h2><p>${p.final.locked?'Official champion · '+name(p.champion):p.champion?'Scenario complete · '+name(p.champion)+' wins the title.':'Tap a team in each matchup to advance it.'}</p></div><button type="button" data-sim-reset-playoff>Reset bracket</button></div>${bracketHtml(q,s,true)}<p class="muted">${s.bracketSource==='race'?(m.total>1?'Using the most common field from the remaining outcomes.':'Uses the seeds from your simulated playoff race.'):'Confirmed playoff results are locked. Replay the regular season to change the field.'} Picks are hypothetical and never alter official results.</p></section>`;
 }
 if(m.unavailable)return `<section class="panel sim-output"><h2>Schedule unavailable</h2><p>Verified matchups for ${m.missing?.map(w=>'Week '+w).join(', ')||'the remaining weeks'} are needed to simulate results. ${legacy('standings','Open Classic standings','text-link')}</p><button type="button" data-sim-retry>Retry schedule</button></section>`;
 const {modal,alternatives,total,counts,oneList}=m,q=modal.q;
 const current=d.weeks.length===END?d.seeds:seed(m.baseline),done=total===1;
 const description=done?'This bracket uses your selected results and entered points.':sharePct(modal.count,total)+' of the '+total+' remaining combinations produce this bracket.';
 const rankRows=ids.slice().sort((a,b)=>counts[b].in-counts[a].in||counts[b].bye-counts[a].bye||a-b).map(id=>{
  const c=counts[id],before=current.indexOf(id),after=q.indexOf(id),tag=after<0?'Out':before===after?'#'+(after+1):before<0?'New #'+(after+1):'#'+(before+1)+' → #'+(after+1);
  return `<div class="sim-chance-row"><span class="row">${crest(id)}<b>${name(id)}</b></span><div class="sim-prob"><i style="width:${100*c.in/total}%;background:${color(id)}"></i><b>${sharePct(c.in,total)}</b></div><b>${sharePct(c.bye,total)}</b><b class="${after>=0?'gold':'muted'}">${tag}</b></div>`;
 }).join('');
 return `<section class="panel sim-output">
 <div class="sim-result-head"><div><div class="eyebrow">WHAT IF · PLAYOFF RACE</div><h2>${done?'Your simulated bracket':'Most common remaining bracket'}</h2><p>${description}</p></div><div class="sim-result-summary"><b>${m.selected}/${m.games.length}</b><small>Games set</small></div></div>
 ${pathCard(d,s,m)}
 ${m.exactTie?'<p class="tie-notice">Equal record and points. The displayed bracket uses roster order only as a provisional illustration. A league ruling is required to settle tied seeds.</p>':''}
 ${bracketHtml(q,s)}<button type="button" class="primary sim-play-bracket" data-sim-play-bracket>Play out this bracket</button><div class="sim-qualification"><h2>Playoff qualification</h2><p class="muted">Share of win/loss combinations at entered points. Unscored games add no points. These are scenario counts, not forecasts.</p><div class="sim-chance-head"><span>Coach</span><span>Playoff</span><span>Bye</span><span>Seed*</span></div>${rankRows}<p class="muted">*Seed column compares the ${d.weeks.length===END?'actual final seed':'baseline projected seed'} with the displayed scenario.</p></div>
 ${m.swings?.some(v=>v.total>0)?`<details class="sim-details"><summary>Biggest remaining games</summary>${m.swings.filter(v=>v.total>0).slice(0,4).map(v=>{const t=v.teams[0];return `<div class="sim-alternative"><b>W${v.g.w}</b><span><strong>${name(v.g.a)} vs. ${name(v.g.b)}</strong><small class="block">${name(t.id)} playoff chance: ${sharePct(t.a,1)} if ${name(v.g.a)} wins · ${sharePct(t.b,1)} if ${name(v.g.b)} wins.</small></span></div>`}).join('')}</details>`:''}
 ${total>1?`<details class="sim-details"><summary>Possible seeds for every coach</summary>${ids.slice().sort((a,b)=>counts[b].in-counts[a].in).map(id=>`<div class="sim-alternative"><b>${name(id)}</b><span>${counts[id].seeds.map((n,i)=>n?'#'+(i+1)+': '+sharePct(n,total):'').filter(Boolean).join(' · ')||'No playoff path under these picks'}</span></div>`).join('')}</details>`:''}
 ${alternatives.length>1?`<details class="sim-details"><summary>Other possible playoff brackets (${alternatives.length})</summary>${alternatives.slice(0,10).map(x=>`<div class="sim-alternative"><b>${sharePct(x.count,total)}</b><span>${x.q.map((id,i)=>'#'+(i+1)+' '+name(id)).join(' · ')}</span></div>`).join('')}${alternatives.length>10?'<p>Showing the ten most frequent brackets.</p>':''}</details>`:''}
 ${oneList?`<details class="sim-details" open><summary>Simulated final standings</summary><div class="sim-standings">${oneList.map((t,i)=>`<div><b>${i+1}.</b><span class="row">${crest(t.id)} ${name(t.id)}</span><strong>${rec(t.record)}</strong><b>${pts(t.pf)} PF</b><span class="${q.includes(t.id)?'gold':'muted'}">${q.includes(t.id)?'#'+(q.indexOf(t.id)+1):'Out'}</span></div>`).join('')}</div></details>`:''}
 <p class="sim-method">${m.scored} of ${m.games.length} exact scorelines entered. ${m.scored<m.games.length?'Games without scores add no points. Unselected winners count equally.':''}${m.exactTie?' An exact record and PF tie exists: confirm the league tiebreaker in Sleeper.':''}</p>
 </section>`;
}
export function simulatorPage(d,requested,token){
 if(d.weeks.length<12)return '<div class="sim-page"><div class="sim-intro"><h1>What If? Playoff Simulator</h1><p>The playoff race simulator opens after Week 12, when two regular-season weeks remain.</p>'+link('lineup','Replay a lineup','btn')+link('swap','Swap schedules','btn')+link('home','League HQ','btn')+'</div></div>';
 const s=getState(d,requested,token),m=raceModel(d,s.start,s.selections),weeks=replayWeeks(d),actual=m.games.some(g=>g.actual);
 return `<div class="sim-page" data-simulator>
 <div class="sim-intro"><div class="sim-kicker">AVENGERS PREGAME · WHAT IF?</div><h1>Playoff Simulator</h1><p>Pick winners, test tiebreaks and find a path to the title.</p><div class="sim-head-actions"><button type="button" data-sim-share>${icon('share')} Share scenario</button>${link('playoffs','Official bracket','btn')}${link('lineup/'+(d.me||1),'Replay a lineup','btn')}${link('swap','Schedule swap','btn')}${link('swap/'+(d.me||1)+'/'+(d.me===8?1:8)+'/perfect','Optimal lineups','btn')}</div></div>
 <div class="sim-modes" role="group" aria-label="Simulator mode"><button type="button" data-sim-mode="race" aria-pressed="${s.mode==='race'}">Playoff race</button><button type="button" data-sim-mode="bracket" aria-pressed="${s.mode==='bracket'}">Pick a champion</button></div>
 ${s.mode==='race'?`<div class="sim-workspace"><section class="panel sim-controls"><div class="sim-controls-head"><div><h2>Change the timeline</h2><p>Choose any starting point from the final two regular-season weeks.</p></div><label><span>Start after</span><select data-sim-start>${weeks.map(w=>`<option value="${w}" ${s.start===w?'selected':''}>Week ${w}${w===END?' · Final seeds':''}</option>`).join('')}</select></label></div>
 <div class="sim-controls-actions"><button type="button" data-sim-reset>Reset picks</button>${actual?'<button type="button" data-sim-actual>Use actual results</button>':''}<button type="button" data-sim-scores-all>${m.games.length&&m.games.every(g=>s.showScores[g.key])?'Hide score fields':'Enter exact scores'}</button></div>
 <div class="sim-counter"><b>${m.selected??0}/${m.games.length} games selected</b><span>${m.total||'—'} possible outcome${m.total===1?'':'s'}</span><button type="button" data-sim-results>View bracket</button></div>
 ${m.games.length?Array.from(new Set(m.games.map(g=>g.w))).map(w=>`<section class="sim-week"><h3>Week ${w}</h3><div class="sim-games">${m.games.filter(g=>g.w===w).map(g=>gameCard(g,m,s)).join('')}</div></section>`).join(''):'<p class="muted">The regular season is final. Select an earlier week to replay the playoff race, or pick a champion.</p>'}
 ${m.missing?.length?'<p class="muted">Loading or missing a verified schedule for Week '+m.missing.join(', ')+'.</p>':''}</section><div data-sim-output>${outputHtml(d,s,m)}</div></div>`:`<div data-sim-output>${outputHtml(d,s,m)}</div>`}
 <details class="panel sim-details"><summary>League rules &amp; calculation</summary><p>Eight teams. Top two in each division plus the next-best at-large team qualify, ranked by regular-season record and points for. Seeds 1–3 receive a bye; seeds 4–5 meet Week 15. This simulator keeps official scores untouched, excludes unselected ties from the combinations, and uses exact scores when both are supplied.</p></details></div>`;
}
export function simulatorBanner(d){
 if(d.weeks.length<12)return '';
 return `<section class="sim-banner"><div><div class="eyebrow">WHAT IF? · PLAYOFF SIMULATOR</div><h2>${d.weeks.length>=END?'Rewrite the bracket':'Change the timeline'}</h2><p>Pick winners, enter scores, see who makes the playoffs.</p></div><div>${link('simulator','Launch simulator','btn primary')}${button('sharesim','Share simulator','btn')}</div></section>`;
}
function tokenFor(s){return encodeURIComponent(JSON.stringify({s:s.selections,p:s.playoff,m:s.mode,b:s.bracketSource,f:s.focus}))}
export function simulatorShareUrl(d){
 const s=d.sim,hash=s?'#hq/simulator/'+s.start+'/'+tokenFor(s):'#hq/simulator';
 return (privateDesk?published:location.origin+location.pathname)+hash;
}
export function bindSimulator({viewport=document.scrollingElement,state,root,move,copy,toast,retry}){
 const container=()=>root.querySelector('[data-simulator]');
 function persist(d){
   const token=tokenFor(d.sim);d.sim.sharedToken=token;
   history.replaceState({...history.state,top:viewport.scrollTop},'','#hq/simulator/'+d.sim.start+'/'+token);
 }

 const repaint=(focus=null)=>{const el=container(),d=state();if(!el||!d?.sim)return;const active=focus||document.activeElement?.dataset?.simScore,scroll=viewport.scrollTop;
  const caret=active&&document.activeElement?.matches('[data-sim-score]')?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
  persist(d);el.outerHTML=simulatorPage(d,d.sim.start);const next=container();viewport.scrollTo(0,scroll);
  if(active){const selector=typeof active==='string'&&active.startsWith('[')?active:'[data-sim-score="'+active+'"]';const node=next.querySelector(selector);node?.focus({preventScroll:true});if(caret&&node?.setSelectionRange)try{node.setSelectionRange(...caret)}catch{}}
 };
 const updateScore=(input)=>{const d=state(),s=d.sim,[key,j]=input.dataset.simScore.split('/');const c=s.selections[key]||{winner:0,scores:['','']};c.scores=c.scores||['',''];c.scores[+j]=input.value;s.selections[key]=c;persist(d);
  // Keep the typing element mounted: update only results and the card status.
  const m=raceModel(d,s.start,s.selections),g=m.games.find(x=>x.key===key),score=scoreChoice(c),card=input.closest('.sim-game');
  if(g&&card){const toggle=card.querySelector('.sim-score-toggle');if(toggle)toggle.textContent='Hide scores'+(score?' · '+pts(score[0])+' – '+pts(score[1]):'');const winner=score?(score[0]===score[1]?-1:score[0]>score[1]?g.a:g.b):c.winner||0;card.querySelectorAll('[data-sim-winner]').forEach(b=>{b.disabled=!!score;b.setAttribute('aria-pressed',String(+b.dataset.simWinner.split('/')[1]===winner))});card.querySelector('.sim-score-note').textContent=score?(winner===-1?'Tie game':name(winner)+' wins · scores count toward PF'):c.scores.some(Boolean)?'Enter both valid scores to apply points.':'Optional: enter both scores to change points-for tiebreaks.';}
  const out=container().querySelector('[data-sim-output]');if(out)out.innerHTML=outputHtml(d,s,m);
  const count=container().querySelector('.sim-counter');if(count)count.innerHTML='<b>'+(m.selected??0)+'/'+m.games.length+' games selected</b><span>'+(m.total||'—')+' possible outcome'+(m.total===1?'':'s')+'</span><button type="button" data-sim-results>View bracket</button>';
 };
 root.addEventListener('input',e=>{if(e.target.matches('[data-sim-score]')&&state()?.sim)updateScore(e.target)});
 root.addEventListener('change',e=>{if(e.target.matches('[data-path-id]')){state().sim.focus=+e.target.value;repaint('[data-path-id]');return}
  if(!e.target.matches('[data-sim-start]'))return;const d=state();d.sim=queryState(d,+e.target.value);move('simulator/'+e.target.value,false)});
 root.addEventListener('click',async e=>{
  const el=e.target.closest('button');if(!el||el.disabled||!el.closest('[data-simulator]'))return;const d=state(),s=d.sim;if(!s)return;
  if(el.dataset.pathApply){
    const p=routeToPlayoffs(raceModel(d,s.start,s.selections),+el.dataset.pathApply);
    s.focus=+el.dataset.pathApply;
    for(const g of p?.route||[])s.selections[g.key]={winner:g.winner,scores:['','']};
    repaint('[data-path-id]');toast('Scenario updated. Official results are unchanged.');
  }else if(el.dataset.simMode){s.mode=el.dataset.simMode;if(s.mode==='bracket')s.bracketSource=d.weeks.length===END?'actual':'race';repaint('[data-sim-mode="'+s.mode+'"]')}
  else if(el.hasAttribute('data-sim-results')){const output=container().querySelector('[data-sim-output]');output?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  else if(el.hasAttribute('data-sim-play-bracket')){s.bracketSource='race';s.mode='bracket';repaint('[data-sim-mode=bracket]');container().scrollIntoView({block:'start'})}
  else if(el.dataset.simWinner){const [key,id]=el.dataset.simWinner.split('/'),c=s.selections[key]||{scores:['','']};c.winner=+id;s.selections[key]=c;repaint('[data-sim-winner="'+el.dataset.simWinner+'"]')}
  else if(el.dataset.simScoreToggle){const key=el.dataset.simScoreToggle;s.showScores[key]=!(s.showScores[key]??s.selections[key]?.scores?.some(Boolean));repaint('[data-sim-score-toggle="'+key+'"]')}
  else if(el.dataset.simClear){const key=el.dataset.simClear;if(s.selections[key])s.selections[key].scores=['',''];repaint('[data-sim-score-toggle="'+key+'"]')}
  else if(el.hasAttribute('data-sim-scores-all')){const {games}=raceGames(d,s.start),show=!games.every(g=>s.showScores[g.key]);games.forEach(g=>s.showScores[g.key]=show);repaint('[data-sim-scores-all]')}
  else if(el.hasAttribute('data-sim-reset')){s.selections={};s.showScores={};s.playoff={};repaint('[data-sim-reset]')}
  else if(el.hasAttribute('data-sim-actual')){const {games}=raceGames(d,s.start);for(const g of games)if(g.actual){s.selections[g.key]={winner:0,scores:g.actual.map(pts)};s.showScores[g.key]=true}repaint('[data-sim-actual]')}
  else if(el.dataset.simPlayoff){const [key,id]=el.dataset.simPlayoff.split('/');s.playoff[key]=s.playoff[key]===+id?0:+id;repaint('[data-sim-playoff="'+el.dataset.simPlayoff+'"]')}
  else if(el.hasAttribute('data-sim-reset-playoff')){s.playoff={};repaint('[data-sim-reset-playoff]')}
  else if(el.hasAttribute('data-sim-retry')){await retry();repaint()}
  else if(el.hasAttribute('data-sim-share')){const url=simulatorShareUrl(d);try{if(navigator.share){await navigator.share({title:'What If? · Avengers Pregame',text:'Try this playoff scenario.',url});return}}catch(err){if(err.name==='AbortError')return}await copy(url);toast('Scenario link copied.')}
 });
}
