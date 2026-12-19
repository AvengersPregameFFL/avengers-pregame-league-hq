import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assemble,ids,name,standings,seed,rec,swap,cases,bestLineup,bracket,validate,chance,sum,scoreEvents,draftRows,gradeTrades} from '../hq/league.js';
const read=key=>JSON.parse(readFileSync(new URL('../data/'+key+'.json',import.meta.url)));
const snap=read('standings-daily'),opt=read('optimal-lineups'),history=read('coach-history'),rosters=read('sleeper-rosters');
const config=JSON.parse(readFileSync(new URL('../config/active-season.js',import.meta.url),'utf8').match(/\{[^]*\}/)[0]);
const data=assemble(snap,opt,history,config),weeks=data.weeks,all=standings(weeks),seeds=seed(all);
test('Finalized scores agree with standings, archives and recorded all-play',()=>{
 assert.ok(weeks.length>0);
 assert.equal(all.length,8);
 for(const t of all){
   const hist=history.coaches[name(t.id)];
   if(weeks.length===history.through_week){
    assert.equal(t.pf,Math.round(hist.points*100));
    assert.deepEqual(t.all,[hist.all_play.wins,hist.all_play.losses,hist.all_play.ties]);
   }
   assert.equal(sum(t.all),weeks.length*7);
   assert.ok(t.power>=0&&t.power<=100);
 }
 assert.equal(sum(all.map(x=>x.pf)),sum(all.map(x=>x.pa)));
});
test('Unknown data fails closed, incomplete optimum is not fabricated',()=>{
 const other=structuredClone(snap);other.matchups[1][1].points=null;
 assert.throws(()=>assemble(other,opt,history,config));
 assert.throws(()=>assemble(snap,opt,history,{...config,leagueId:'other'}));
 const unverified=assemble(snap,{...opt,rows:[]},history,config);
 assert.equal(standings(unverified.weeks,true),null);
 assert.equal(cases(unverified.weeks).length,0);
});
test('All 28 swaps preserve points, reciprocal games, original head-to-head and invertibility',()=>{
 let count=0;
 for(const a of ids)for(const b of ids.filter(x=>x>a)){
  const replacement=swap(weeks,a,b);count++;
  for(const [i,w] of replacement.entries()){
    for(const id of ids){
      const g=w[id];assert.notEqual(g.opp,id);assert.equal(w[g.opp].opp,id);assert.equal(g.diff,-w[g.opp].diff);
      assert.equal(g.score,weeks[i][id].score);
    }
    if(weeks[i][a].opp===b)assert.equal(w[a].opp,b);
  }
  assert.deepEqual(swap(replacement,a,b),weeks);
 }
 assert.equal(count,28);
});
test('2026 week 14 reference cases and first round', {skip:data.year!==2026||weeks.length<14},()=>{
 assert.deepEqual(seeds,[1,8,2,3,5]);
 const alternate=standings(swap(weeks,1,5));
 for(const i of [1,5])assert.equal(rec(alternate.find(t=>t.id===i).record),'10–4');
 const dk=weeks[13][1];
 assert.equal(dk.score,14224);assert.equal(dk.against,15228);
 if(dk.best!==null)assert.equal(dk.best,15398);
 const solution=bestLineup(dk.team,{...rosters.players,'6804':{position:'QB'},'12522':{position:'QB'}});
 if(solution)assert.equal(solution.score,15398);
});
test('Optimal scores and actual scores do not cross-contaminate',()=>{
 for(const g of cases(weeks))assert.ok(g.best>g.against&&g.score<g.against);
 const perfect=standings(weeks,true);
 if(perfect)for(const t of perfect){
  assert.ok(t.pf>=all.find(x=>x.id===t.id).pf);
  for(const g of t.series)assert.equal(g.against,weeks[g.w-1][g.opp].best);
 }
});
test('Playoff tree with official progression, byes and probability conservation',()=>{
 const [a,b,c,x,y]=seeds,rounds=[{r:1,t1:x,t2:y,w:y},{r:2,t1:y,t2:a,w:a},{r:2,t1:b,t2:c,w:b},{r:3,t1:b,t2:a,w:b,p:1}];
 for(let i=0;i<=rounds.length;i++){
   const out=bracket(weeks,seeds,rounds.slice(0,i));
   assert.ok(Math.abs(sum(Object.values(out.odds))-1)<1e-10);
   assert.ok(Object.values(out.odds).every(p=>p>=0&&p<=1+1e-10));
   if(i>=1)assert.equal(out.odds[x],0);
   if(i===4)assert.equal(out.odds[b],1);
 }
 const live=[x,y].map((roster_id,i)=>({roster_id,matchup_id:1,points:i*500,starters_points:Array(10).fill(1)}));
 const pending=bracket(weeks,seeds,[],live);
 assert.equal(pending.matches.some(m=>m.r===2&&m.x===a),false);
 assert.equal(pending.matches.some(m=>m.r===3),false);
});
test('Walk-forward tests include only earlier weeks and handle ties',()=>{
 const report=validate(weeks);
 assert.ok(report.n<=Math.max(0,weeks.length-4)*4);assert.ok(report.brier>=0&&report.brier<=1);
 assert.equal(chance([[null,{score:1},{score:1}]],1,2),.5);
});
test('Lead changes, comebacks and byes use prior matching games only',()=>{
 const before=[{roster_id:1,points:1,matchup_id:2},{roster_id:3,points:15,matchup_id:2},{roster_id:2,points:0,matchup_id:null}];
 const after=before.map(g=>({...g,points:g.roster_id===3?15:20}));
 assert.deepEqual(scoreEvents(before,after),[{id:1,opp:3,delta:1900,flip:true,comeback:true}]);
 assert.deepEqual(scoreEvents([],after),[]);
});
test('Draft position values and trade receipt accounting use only tracked periods',()=>{
 const sample=[[null,{team:{players:['p','q'],starters:['q'],players_points:{p:3,q:7}}},{team:{players:['r'],starters:['r'],players_points:{r:4}}}]];
 const picks=draftRows(['p','q','z'].map((player_id,i)=>({player_id,pick_no:i+1,metadata:{position:'WR'}})),sample);
 assert.equal(picks[1].rank,1);assert.equal(picks[1].grade,'B');assert.equal(picks[2].grade,'—');
 const tx={type:'trade',status:'complete',leg:1,adds:{q:1,r:2},drops:{r:1,q:2},roster_ids:[1,2],transaction_id:'42'};
 const result=gradeTrades([tx,tx,{...tx,status:'failed',transaction_id:'55'}],sample.concat(sample));
 assert.equal(result.length,1);assert.equal(result[0].sides[0].started,700);assert.equal(result[0].sides[0].undo,400);
});

test('All eight custom portrait mappings, coach links, career sections and pair comparisons',async()=>{
 globalThis.window={APSeason:config};
 globalThis.document={querySelector:()=>null};
 globalThis.location={pathname:'/',search:''};
 const {directory,coachProfile,compare,leaderboard}=await import('../hq/coaches.js');
 const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const portraits={};
 for(const id of ids){
   const anchor=id===1?'Dakota':id===5?'Allysa':name(id);
   const section=source.split('id="coach-'+anchor+'" data-coach-design=')[1].split('</section>')[0];
   portraits[id]=section.match(/<img src="([^"]+)"/)[1];
 }
 assert.equal(new Set(Object.values(portraits)).size,8);
 const state={...data,teams:all,contests:read('league-contests'),issue:{portraits},official:[],archives:[],history};
 const list=directory(state);
 for(const id of ids){
   assert.ok(list.includes(portraits[id].replace(/^\.\//,'')));
   const profile=coachProfile(state,id);
   for(const label of ['Trophy cabinet','Scoring by week','Matchup results','Survivor','Draft history','Pick’em','Full coach file'])assert.ok(profile.includes(label));
   for(const other of ids.filter(i=>id!==i)){
     const html=compare(state,id,other);
     assert.ok([id,other].every(i=>html.includes(portraits[i].replace(/^\.\//,''))));
     assert.equal(html.split('class="duelbars"').length-1,weeks.length);
     assert.ok(html.includes('Head-to-head history')&&html.includes('Correct Pick’em picks'));
   }
 }
 for(let i=0;i<10;i++)assert.equal((leaderboard(state,i).match(/>Compare<\/a>/g)||[]).length,8);
});
test('All weekly and personalized Bugle editions render with verified names',async()=>{
 globalThis.window={APSeason:config};globalThis.document={querySelector:()=>null};globalThis.location={pathname:'/',search:''};
 const {recap}=await import('../hq/bugle.js');
 for(let i=1;i<=weeks.length;i++)for (const id of [0,...ids]){
  const article=recap(data,i,id);
  assert.ok(article.story.includes('WEEK '+i));
  if(id)assert.ok(article.story.includes(name(id)));
  assert.ok(!/undefined|NaN/.test(article.story));
 }
});

test('Replaying a draft or trade holds unrelated players fixed and rejects unknown substitutions',async()=>{
 const {replayMove}=await import('../hq/league.js');
 const positions=['QB','RB','RB','WR','WR','TE','RB','WR','K','DEF'];
 const starters=positions.map((_,i)=>String(i+1));
 const players=Object.fromEntries(starters.map((pid,i)=>[pid,{position:positions[i]}]));
 players.alt={position:'QB'};
 const side={id:1,w:1,against:10500,best:10000,team:{players:starters,starters,players_points:Object.fromEntries(starters.map(id=>[id,10]))}};
 const other={id:2,w:1,team:{players:['alt'],starters:['alt'],players_points:{alt:22}}};
 const round=[[null,side,other]];
 const replay=replayMove(round,1,['1'],['alt'],players);
 assert.equal(replay[0].diff,1200);
 assert.equal(replay[0].alternate,11200);
 assert.deepEqual(replayMove(round,1,['1'],['missing'],players),[]);
 assert.deepEqual(replayMove(round,1,['1'],['alt'],players,1),[]);
 assert.deepEqual(side.team.players,starters);
});
test('All public broadcast screens render with real saved data and no private desk',async()=>{
 globalThis.window={APSeason:config};globalThis.document={querySelector:()=>null};globalThis.location={pathname:'/',search:''};
 const {home,playoffs,redzone}=await import('../hq/broadcast.js');
 const d={...data,teams:all,contests:read('league-contests'),book:read('record-book'),issue:{cards:[{title:'League story',url:'stories/index.html'}],serial:'QA'},official:[],archives:[],history,me:0,seeds,forecast:bracket(weeks,seeds),events:[],last:rosters.generated_at_utc,week:rosters.current_nfl_week,live:rosters.weekly_matchups[rosters.current_nfl_week]||[],players:rosters.players};
 for(const screen of [home(d),playoffs(d),redzone(d)]){
   assert.ok(!screen.includes('Commissioner desk'));
   assert.ok(!screen.includes('NaN'));
 }
 assert.ok(home(d).includes('Coach vs. Coach'));
});
test('Trophy details name the franchise and return to the matching coach file',async()=>{
 globalThis.window={APSeason:config};globalThis.document={querySelector:()=>null};globalThis.location={pathname:'/',search:''};
 const {award,awardDetail,team}=await import('../hq/ui.js');
 for(const id of ids){
  const t=[id,'League champion','Championship final'];
  assert.ok(award(t).includes('award/'+id+'/League%20champion'));
  const html=awardDetail(t,config.year);
  assert.ok(html.includes(team(id))&&html.includes('Open '+name(id))&&html.includes('#hq/coach/'+id+'"'));
 }
});
