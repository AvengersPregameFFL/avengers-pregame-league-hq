import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ids,name,assemble,archivedWeeks,standings,seed,bracket,rec,titleWinner} from '../hq/league.js';
const read=key=>JSON.parse(readFileSync(new URL('../data/'+key+'.json',import.meta.url),'utf8'));
const cfg=JSON.parse(readFileSync(new URL('../config/active-season.js',import.meta.url),'utf8').match(/\{[^]*\}/)[0]);
globalThis.window={APSeason:cfg};
globalThis.document={querySelector:()=>null};
globalThis.location={pathname:'/',search:'',origin:'https://example.org'};
const {issues,resolvePage,homeComic,rack}=await import('../hq/comic.js');
const {seasonPage}=await import('../hq/season.js');
const {home,playoffs}=await import('../hq/broadcast.js');
const {trophies}=await import('../hq/ui.js');
const {simulatorPage,raceModel,playoffModel}=await import('../hq/simulator.js');
const history=read('coach-history'),rosters=read('sleeper-rosters'),snap=read('standings-daily');
const d=assemble(snap,read('optimal-lineups'),history,cfg);
const teams=standings(d.weeks),seeds=seed(teams);
Object.assign(d,{teams,seeds,history,books:[],archives:[],unavailable:[],contests:read('league-contests'),book:read('record-book'),issue:read('hq-issue'),official:[],forecast:bracket(d.weeks,seeds),events:[],week:rosters.current_nfl_week,live:rosters.weekly_matchups[rosters.current_nfl_week]||[],players:rosters.players,last:rosters.generated_at_utc});
const book=read('seasons/2026/yearbook');
const archive=read('seasons/2026/coach-history');
test('Season one reconstructs every finalized game and both sets of standings',()=>{
 const weeks=archivedWeeks(book,archive);
 assert.equal(weeks.length,14);
 for(const t of standings(weeks)){
  const archived=archive.coaches[name(t.id)];
  assert.equal(t.pf,Math.round(100*archived.points));
  assert.equal(t.record[0],archived.wins);
  assert.equal(t.all[0],archived.all_play.wins);
  for(const g of t.series)assert.equal(weeks[g.w-1][g.opp].opp,t.id);
 }
 assert.equal(rec(standings(weeks.slice(0,11))[0].all),'65–12');
 const broken=structuredClone(book);broken.games[0][0][2]++;
 assert.throws(()=>archivedWeeks(broken,archive));
});
test('The reader never fills missing weeks, never uses unlinked articles and rejects duplicate numbers',()=>{
 const issue={year:2031,label:'Week 15',archive:[{n:1,w:13,title:'One',url:'stories/one.html'},{n:0,w:14,title:'Two'},{n:1,w:14,title:'Duplicate',url:'stories/duplicate.html'}],cards:[{n:2,title:'Three',url:'stories/three.html'}]};
 const sample={...d,year:2031,issue};
 assert.deepEqual(issues(sample).map(b=>b.w),[15,13]);
 assert.deepEqual(resolvePage(sample).all.map(s=>s.n),[2,1]);
 assert.equal(issues({...sample,year:2032}).length,0);
 assert.equal(homeComic({...sample,year:2032}),'');
 assert.doesNotMatch(rack(sample),/Special|Week 14|NaN|undefined/);
});
test('Week and coach views render all four games and keep the scorebook separate from articles',()=>{
 for(let w=1;w<=d.weeks.length;w++)for(const c of [0,...ids])for(const sort of [0,1]){
   const page=seasonPage(d,d.year,w,c,sort);
   assert.equal((page.match(/class="sb-game"/g)||[]).length,4);
   assert.doesNotMatch(page,/undefined|NaN|Scorebook special/);
   if(!issues(d).some(b=>b.w===w))assert.doesNotMatch(page,/hq\/news\//);
 }
 const view=seasonPage({...d,year:2032,books:[{...book,weeks:archivedWeeks(book,archive)}]},2026,14,1,1);
 assert.match(view,/142.24 – 152.28/);
 assert.match(view,/round-one-wild-card-2026.html/);
});
test('Official championship, third place and simulated picks remain distinct',()=>{
 const [a,b,c,x,y]=seeds;
 const game=(r,t1,t2,w,p)=>({r,t1,t2,w,p,l:w===t1?t2:t1});
 const official=[game(1,x,y,x),game(2,a,x,a),game(2,b,c,c),game(3,b,x,b,3)];
 const key=playoffModel(seeds).wild.key;
 const projected=playoffModel(seeds,{[key]:y},official);
 assert.equal(projected.wild.winner,x);
 assert.equal(projected.wild.locked,true);
 assert.equal(projected.champion,0);
 assert.equal(titleWinner(official),0);
 assert.ok(!trophies({...d,official}).some(t=>t[1]==='League champion'));
 const final=game(3,a,c,c,1);official.push(final);
 assert.equal(titleWinner(official),c);
 assert.equal(titleWinner([...official,final]),0);
 assert.equal(playoffModel(seeds,{},official).champion,c);
 const completed={...d,official,forecast:bracket(d.weeks,seeds,official)};
 assert.equal(completed.forecast.odds[c],1);
 assert.match(home(completed),/class="champion"/);
 assert.match(playoffs(completed),/wins the championship/);
 assert.equal(trophies(completed).filter(t=>t[1]==='League champion').length,1);
});
test('Two-week race enumerates every combination and exact scores reproduce all five final seeds',{skip:d.weeks.length!==14},()=>{
 const m=raceModel(d,12);
 assert.equal(m.total,256);
 const choices=Object.fromEntries(m.games.map(g=>[g.key,{scores:g.actual.map(x=>(x/100).toFixed(2))}]));
 const exact=raceModel(d,12,choices);
 assert.equal(exact.total,1);assert.deepEqual(exact.modal.q,seeds);
 assert.match(simulatorPage({...d}),/Pick your champion/);
});
test('Season series separates scheduled wins, weekly comparisons and league all-play for every pair',async()=>{
 const {court}=await import('../hq/lab.js');
 const {courtCase}=await import('../hq/league.js');
 const {graphicText}=await import('../hq/bugle.js');
 for(const a of ids)for(const b of ids.filter(i=>i!==a)){
  const c=courtCase(d,a,b);
  const actual=d.weeks.filter(w=>w[a].opp===b);
  const record=rows=>[1,-1,0].map(n=>rows.filter(w=>Math.sign(w[a].score-w[b].score)===n).length);
  assert.deepEqual(c.actual,record(actual));
  assert.deepEqual(c.weekly,record(d.weeks));
  const html=court(d,a,b);
  assert.ok(html.indexOf('Head-to-head')<html.indexOf('court-faces'));
  for(const t of c.teams)assert.ok(html.includes(rec(t.all)));
  for(const {w} of c.weeks)assert.ok(html.includes('#hq/season/'+d.year+'/'+w+'"'));
  assert.doesNotMatch(html,/Courtroom|THE VERDICT|NaN|undefined/);
  assert.equal(graphicText(d,['court',a,b])[2],'Head-to-head '+rec(c.actual)+' · Weekly '+rec(c.weekly));
 }
});
test('The league viewport ends above navigation and matchup photos have no dot overlay',()=>{
 const src=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
 assert.match(src('index.html'),/<div id="league-scroll">[\s\S]*?<\/main>\s*<\/div>\s*<nav id="dock"/);
 assert.doesNotMatch(src('hq/hq.css'),/#dock\s*\{[^}]*position:\s*(?:absolute|fixed)/);
 const overlay=src('hq/season.css').match(/\.arena-photo::?after\s*\{[^}]+\}/)[0];
 assert.match(overlay,/linear-gradient/);
 assert.doesNotMatch(overlay,/radial-gradient|repeating-/);
 for(const file of ['app','comic','simulator'])assert.doesNotMatch(src('hq/'+file+'.js'),/window\.scroll(?:By|To|Y)/);
});
