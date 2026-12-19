import {archivedWeeks,assemble,ids,name,gradeTrades,draftRows,scoreEvents} from './league.js';
export const cfg=window.APSeason,api='https://api.sleeper.app/v1',league=api+'/league/'+cfg.leagueId;
export const published='https://avengerspregameffl.github.io/avengers-pregame-league-hq/';
export const privateDesk=!!document.querySelector('meta[name=commissioner]');
export const base=privateDesk?published:'';
export const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ap2-'+cfg.year+'-'+key))??fallback}catch{return fallback}};
export function save(key,x){try{localStorage.setItem('ap2-'+cfg.year+'-'+key,JSON.stringify(x));return true}catch{return false}}
export async function json(url,timeout=10000){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout);
 try{
  const result=await fetch(url,{cache:'no-store',signal:abort.signal});
  if(!result.ok)throw Error('HTTP '+result.status);
  return await result.json();
 }finally{clearTimeout(timer)}
}
const local=key=>json('data/'+key+'.json');
export async function init(){
 const keys=['standings-daily','optimal-lineups','coach-history','sleeper-rosters','league-contests','record-book','hq-issue','coach-seasons'];
 let files=await Promise.all(keys.map(local));
 if(privateDesk){
   try{
     const synced=await Promise.all(keys.map((key,i)=>json(published+'data/'+key+'.json',2400).catch(err=>{if(key==='hq-issue')return files[i];throw err})));
     if(Date.parse(synced[0].updated_at)>=Date.parse(files[0].updated_at)){assemble(...synced.slice(0,3),cfg);synced[6]={...files[6],...synced[6],portraits:synced[6].portraits||files[6].portraits,archive:synced[6].archive||files[6].archive};files=synced}
   }catch{}
 }
 const [snap,opt,history,rosters,contests,book,issue,archive]=files;
 const data=assemble(snap,opt,history,cfg);
 if(String(rosters.league_id)!==cfg.leagueId||+rosters.season!==cfg.year)throw Error('Roster season does not match');
 // Recover older starters’ positions from the non-flex slots in their historical lineups.
 const slots=['QB','RB','RB','WR','WR','TE',null,null,'K','DEF'];
 for(const row of data.weeks)for(const g of row.slice(1)){
   (g.team.starters||[]).forEach((p,i)=>{
    if(p!=='0'&&slots[i]&&!rosters.players[p]?.position)rosters.players[p]={...rosters.players[p],position:slots[i]};
   });
 }
 const week=Math.min(17,Number(rosters.current_nfl_week));
 const confirmed=Array.isArray(rosters.winners_bracket)?rosters.winners_bracket:[];
 Object.assign(data,{schedule:{...snap.matchups,...rosters.weekly_matchups},draft:snap.league.draft_id,players:rosters.players,history,contests,book,issue,archive,week,live:rosters.weekly_matchups[week]||[],official:confirmed,books:[],last:rosters.generated_at_utc,events:[],online:false,
  ownerMap:Object.fromEntries(snap.rosters.map(r=>[r.owner_id,r.roster_id])),archives:[],unavailable:[]});
 await loadArchive(data,archive);
 return data;
}
async function loadArchive(data,archive){
 const previous=[...new Set(archive.seasons)].filter(year=>year<cfg.year&&Number.isInteger(year));
 await Promise.all(previous.map(async year=>{
   try{
     const root=base+'data/seasons/'+year+'/';
     const [hist,book]=await Promise.all([json(root+'coach-history.json'),json(root+'yearbook.json').catch(()=>null)]);
     if(hist.season!==year||!ids.every(i=>hist.coaches[name(i)]?.weeks?.length===hist.through_week))throw Error();
     data.archives.push(hist);
     if(!book)throw Error();
     const weeks=archivedWeeks(book,hist);
     if(ids.some(i=>name(i)===book.champion))hist.champion=book.champion;
     data.books.push({...book,weeks});
   }catch{data.unavailable.push(year)}
 }));
}
export async function archiveOnly(){
 const archive=await local('coach-seasons');
 const data={archives:[],unavailable:[],books:[],year:cfg.year,weeks:[],official:[],issue:{},opening:true};
 await loadArchive(data,archive);
 if(!data.books.length)return null;
 data.books.sort((a,b)=>b.year-a.year);
 return data;
}
export async function poll(data){
 try{
   const state=await json(api+'/state/nfl');
   if(+state.season!==cfg.year||!state.week||state.season_type!=='regular'||+state.week>17){
     if(data.weeks.length===14){
       const games=await json(league+'/winners_bracket');
       if(Array.isArray(games)&&games.length)data.official=games;
     }
     data.online=false;return [];
   }
   const week=Number(state.week);
   const [live,official]=await Promise.all([json(league+'/matchups/'+week),week>=15?json(league+'/winners_bracket').catch(()=>null):[]]);
   if(Array.isArray(official)&&official.length)data.official=official;
   if(!Array.isArray(live)||live.length!==8||!ids.every(id=>live.some(g=>g.roster_id===id&&Number.isFinite(g.points))))throw Error('Incomplete score feed');
   const events=data.week===week&&data.online?scoreEvents(data.live,live):[];
   const last=new Date().toISOString();
   data.events=[...events.map(ev=>({...ev,last})),...data.week===week?data.events:[]].slice(0,25);
   Object.assign(data,{week,live,online:true,last});
   data.bracketDelayed=!Array.isArray(official);
   return events;
 }catch{data.online=false;return []}
}
export async function loadSimSchedule(d){
 const missing=[];
 for(let w=Math.max(12,d.weeks.length+1);w<=14;w++){
   const rows=d.schedule?.[w]||[];
   const pairs=new Map();for(const g of rows)if(g.matchup_id!=null&&ids.includes(g.roster_id))pairs.set(g.matchup_id,(pairs.get(g.matchup_id)||0)+1);
   if(pairs.size!==4||[...pairs.values()].some(n=>n!==2))missing.push(w);
 }
 await Promise.all(missing.map(async w=>{try{const rows=await json(league+'/matchups/'+w,7000);if(Array.isArray(rows))d.schedule[w]=rows}catch{}}));
}
export async function loadDraft(d){
 if(d.picks)return;
 const picks=await json(api+'/draft/'+d.draft+'/picks');
 if(!Array.isArray(picks)||!picks.length)throw Error('No confirmed draft');
 for(const pick of picks){
  pick.roster_id=pick.roster_id||d.ownerMap[pick.picked_by];
  if(!ids.includes(pick.roster_id))throw Error('Unverified draft manager');
  const meta=pick.metadata||{};
  if(!d.players[pick.player_id]?.name)d.players[pick.player_id]={name:[meta.first_name,meta.last_name].filter(Boolean).join(' ')||pick.player_id,position:meta.position};
 }
 d.picks=draftRows(picks,d.weeks);
}
export async function loadTrades(d){
 if(d.trades&&!d.gaps.length)return;
 let all=[],gaps=[];
 const weeks=Array.from({length:Math.min(d.week,18)+1},(_,i)=>i);
 for(let offset=0;offset<weeks.length;offset+=4){
   await Promise.all(weeks.slice(offset,offset+4).map(async w=>{
     try{const tx=await json(league+'/transactions/'+w);if(!Array.isArray(tx))throw Error();
     all.push(...tx.map(t=>({...t,leg:t.leg??w})))}catch{gaps.push(w)}
   }));
 }
 d.trades=gradeTrades(all,d.weeks);d.gaps=gaps;d.txWeeks=weeks.length;
}
export function pickRows(d){
 if(d.contests.season&&+d.contests.season!==d.year)return [];
 return Object.entries(d.contests.pickem||{}).filter(([,rows])=>rows.length).map(([coach,rows])=>({coach:coach==='Dakota'?'DK':coach==='Allysa'?'Alyssa':coach,total:rows.reduce((s,r)=>s+r.correct,0),week:rows.at(-1)?.week})).sort((a,b)=>b.total-a.total)
}
