import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ids,assemble,standings,seed,name,pts,sum,bracket,coaches} from '../hq/league.js';
import {stats,career,cabinet,options,rewrite,weeklyHonors,rivalry} from '../hq/history.js';
const get=f=>JSON.parse(readFileSync(new URL('../data/'+f+'.json',import.meta.url)));
const config=JSON.parse(readFileSync(new URL('../config/active-season.js',import.meta.url),'utf8').match(/\{[^]*\}/)[0]);
globalThis.window={APSeason:config};globalThis.document={querySelector:()=>null};globalThis.location={origin:'https://example.org',pathname:'/',search:''};
const {init,verifiedBracket,poll}=await import('../hq/data.js');
globalThis.fetch=async url=>({ok:true,json:async()=>get(url.slice(5,-5))});
const d=await init();d.teams=standings(d.weeks);d.seeds=seed(d.teams);d.forecast=bracket(d.weeks,d.seeds,d.official,d.live);d.logos=coaches.map(c=>c?.[4]);
const {wrapped,lineupPage,museum}=await import('../hq/legacy.js');
const {coachProfile,compare,leaderboard}=await import('../hq/coaches.js');
const {raceModel,routeToPlayoffs,simulatorPage,simulatorShareUrl}=await import('../hq/simulator.js');
const {redzone,home,playoffs}=await import('../hq/broadcast.js');
const {news,film,chapters,predictions}=await import('../hq/bugle.js');
const {hub,power,multiverse,shame,draft,trades}=await import('../hq/lab.js');
const clean=html=>{assert.ok(html.length>20);assert.doesNotMatch(html,/NaN|undefined|\[object Object\]|href=""|src=""/)};
const cfg=JSON.parse(readFileSync(new URL('../config/franchises.json',import.meta.url)));
test('Eight permanent identities, full regular-season coverage, career and division totals',()=>{
 for(const id of ids){
   assert.equal(cfg[id].coach,name(id));assert.equal(cfg[id].team,coaches[id][1]);assert.equal(cfg[id].division,coaches[id][2]);
   const c=career(d,id),t=d.teams.find(t=>t.id===id);
   assert.deepEqual(c.regular,t.record);assert.deepEqual(c.all,t.all);assert.equal(c.pf,t.pf);assert.equal(c.pa,t.pa);
   assert.equal(sum(c.division),t.series.filter(g=>cfg[g.opp].division===cfg[id].division).length);
   assert.equal(c.titles,0);assert.equal(c.appearances,0);
   const st=stats(t);assert.ok(Math.abs(st.expected-(t.all[0]+t.all[2]/2)/7)<1e-9);
   assert.ok(Math.abs(st.volatility**2-(sum(t.series.map(g=>g.score**2))/t.series.length-st.avg**2))<.01);
 }
});
test('Each pair reverses exactly and each week is selectable',()=>{
 for(const a of ids)for(const b of ids.filter(i=>i!==a)){
   const r=rivalry(d,a,b),back=rivalry(d,b,a);
   assert.equal(r.series[0],back.series[1]);assert.equal(r.weekly[0],back.weekly[1]);
   assert.equal(r.run,-back.run);assert.deepEqual(r.totals,back.totals.reverse());
   for(const g of r.weeks)clean(compare(d,a,b,d.year,g.w));
 }
});
test('No recorded award appears before it qualifies. Exclude placement games.',()=>{
 const list=cabinet(d);assert.ok(list.some(t=>t[0]===8&&t[1]==='Heroes division'));
 assert.ok(list.some(t=>t[0]===1&&t[1]==='Villains division'));
 assert.ok(list.some(t=>t[0]===2&&t[1]==='Weapon X'));
 assert.equal(cabinet({...d,weeks:d.weeks.slice(0,12),contests:{}}).length,0);
 assert.ok(!list.some(t=>t[1]==='League champion'));
 const awards=weeklyHonors(d.weeks);
 assert.equal(awards.filter(x=>x.title==='Battle Beast').length,14);
 for(const g of awards.filter(x=>x.title==='Doctor Strange')){
   assert.equal(g.points,Math.min(...d.weeks[g.w-1].slice(1).filter(x=>x.diff>0).map(x=>x.diff)));
 }
 const official=[{r:3,p:3,w:1,l:8,t1:1,t2:8}];assert.deepEqual(career({...d,official},1).post,[]);
});
test('Resume a new season with an archived year and a duplicate archive reference',()=>{
 const b={year:d.year,weeks:d.weeks,postseason:[],franchises:cfg,stories:d.issue.archive};
 const sample={...d,year:d.year+1,books:[b,b]};
 for(const i of ids){
   const c=career(sample,i);assert.equal(c.games.length,28);assert.equal(c.byYear.length,2);assert.equal(c.pf,2*career(d,i).pf);
   clean(coachProfile(sample,i));
 }
 clean(museum(sample));clean(compare(sample,1,8,d.year,8));
});
test('Every available substitution balances both scores, preserves official history and honors two FLEX spots',t=>{
 const before=JSON.stringify(d.weeks);let count=0,slides=0;
 for(const w of d.weeks)for(const g of w.slice(1)){
   const choices=options(g,d.players);
   for(const m of choices){
    count++;
    assert.ok(!g.team.starters.includes(m.into)&&g.team.starters.includes(m.out));
    const starters=g.team.starters.slice();
    if(m.slide){slides++;starters[starters.indexOf(m.slide)]=m.into;starters[m.index]=m.slide}
    else starters[m.index]=m.into;
    const positions=['QB','RB','RB','WR','WR','TE','FLEX','FLEX','K','DEF'];
    for(const i of starters.keys())if(starters[i]!==g.team.starters[i]){
      const pos=d.players[starters[i]]?.position||'DEF';
      assert.ok(positions[i]===pos||positions[i]==='FLEX'&&['RB','WR','TE'].includes(pos));
    }
    assert.equal(m.score,g.score+Math.round(g.team.players_points[m.into]*100)-Math.round(g.team.players_points[m.out]*100));
    const replay=rewrite(d,g.id,g.w,m.score);assert.equal(replay.weeks[g.w-1][g.opp].against,m.score);
    assert.equal(sum(replay.teams.map(t=>t.pf)),sum(replay.teams.map(t=>t.pa)));
    clean(lineupPage(d,g.id,g.w,m.index,m.bench,0));
   }
   clean(lineupPage(d,g.id,g.w,0,0,1));
 }
 assert.equal(before,JSON.stringify(d.weeks));assert.ok(count>100);assert.ok(slides>0);
 t.diagnostic(count+' eligible swaps including '+slides+' FLEX shifts');
});
test('All 256 winner combinations checked against independent division sorting and five seeds',()=>{
 const m=raceModel(d,12);assert.equal(m.paths.length,256);
 for(const p of m.paths){
   const rows=ids.map(id=>({id,wins:d.weeks.slice(0,12).reduce((a,w)=>a+(Math.sign(w[id].diff)+1)/2,0)+p.outcomes.filter(x=>x===id).length,
    score:sum(d.weeks.slice(0,12).map(w=>w[id].score))})).sort((a,b)=>b.wins-a.wins||b.score-a.score||a.id-b.id);
   const qualified=new Set();
   for(const div of ['Heroes','Villains'])for(const r of rows.filter(t=>cfg[t.id].division===div).slice(0,2))qualified.add(r.id);
   qualified.add(rows.find(r=>!qualified.has(r.id)).id);
   assert.deepEqual(rows.filter(t=>qualified.has(t.id)).map(r=>r.id),p.q);
 }
 for(const id of ids){
   const r=routeToPlayoffs(m,id);
   const paths=m.paths.filter(p=>r.route.every(g=>p.outcomes[g.i]===g.winner));
   if(r.admitted)assert.ok(paths.length>0&&paths.every(p=>p.q.includes(id)));
   if(r.control)assert.ok(m.paths.filter(p=>m.games.every((g,i)=>g.a!==id&&g.b!==id||p.outcomes[i]===id)).every(p=>p.safe.includes(id)));
   if(!r.alive)assert.ok(!m.paths.some(p=>p.q.includes(id)));
 }
});
test('Exact ties, reset, partial scores, unknown games and corrupt scenario URLs',()=>{
 const m=raceModel(d,13),key=m.games[0].key;
 const tie=raceModel(d,13,{[key]:{scores:['127.92','127.92']}});assert.equal(tie.total,8);assert.equal(tie.locked[0].winner,-1);
 for(const scores of [['1',''],['12.123','0'],['<img>','100']])assert.equal(raceModel(d,13,{[key]:{scores}}).total,16);
 const missing=raceModel({...d,weeks:d.weeks.slice(0,12),schedule:{}},12);assert.equal(missing.unavailable,true);
 const a={...d,sim:{start:13,mode:'race',selections:{[key]:{scores:['111','112']}},playoff:{},showScores:{},focus:4}};
 const token=simulatorShareUrl(a).split('/').at(-1);
 const s={...d};clean(simulatorPage(s,13,token));assert.equal(s.sim.focus,4);assert.deepEqual(s.sim.selections[key].scores,['111','112']);
 clean(simulatorPage({...d},12,'%XX'));assert.equal(raceModel(d,12).total,256);
});
test('Bad data fails closed and old scores survive a feed outage',async()=>{
 const snap=get('standings-daily'),opt=get('optimal-lineups'),hist=get('coach-history');
 const copy=structuredClone(snap);copy.rosters[1].roster_id=copy.rosters[0].roster_id;
 assert.throws(()=>assemble(copy,opt,hist,config));
 const opt2=structuredClone(opt);opt2.rows.push(opt2.rows[0]);assert.equal(assemble(snap,opt2,hist,config).weeks[0][1].best,null);
 const bracket=d.official;assert.equal(verifiedBracket([...bracket,bracket[0]],bracket),bracket);assert.equal(verifiedBracket([{r:1,t1:1,t2:8,w:2,l:8}],bracket),bracket);
 const alt={...d,online:true};const first=globalThis.fetch;
 globalThis.fetch=async()=>{throw Error('offline')};
 try{await poll(alt);assert.equal(alt.online,false);assert.equal(alt.live,d.live)}finally{globalThis.fetch=first}
});
test('Every coach, award, metric, issue, film chapter, score desk and menu route renders without placeholders',()=>{
 for(const id of ids){clean(coachProfile(d,id));clean(wrapped(d,id));clean(home({...d,me:id}));clean(lineupPage(d,id));}
 for(let i=0;i<14;i++)clean(leaderboard(d,i));
 for(const issue of d.issue.archive)clean(news(d,issue.w,0,issue.n));
 for(let i=1;i<=chapters(d).length;i++)clean(film(d,i));
 for(const game of d.live)clean(redzone(d,game.matchup_id));
 for(const fn of [hub,museum,shame,playoffs,predictions])clean(fn(d));
 for(let w=1;w<=14;w++)clean(power(d,w));
 for(const error of [false,true])for(const fn of [draft,trades])clean(fn({...d,problem:{draft:error,trades:error}},0));
 for(const a of ids)for(const b of ids.filter(x=>x>a))for(const mode of ['perfect','normal'])clean(multiverse(d,a,b,mode));
});
test('Every row of the seven-schedule comparison agrees with a full reciprocal schedule exchange',async()=>{
 const {scheduleRows}=await import('../hq/history.js'),{swap}=await import('../hq/league.js');
 for(const i of ids){
  const rows=scheduleRows(d,i);
  assert.equal(new Set(rows.map(r=>r.other)).size,7);
  for(const r of rows)assert.deepEqual(r.results,standings(swap(d.weeks,i,r.other)).find(t=>t.id===i).record);
 }
});
