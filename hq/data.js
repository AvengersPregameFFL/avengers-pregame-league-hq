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
export function verifiedBracket(raw,prior=[]){
 if(!Array.isArray(raw)||raw.length>5)return prior;
 const keys=new Set(),participants=new Set();
 for(const g of raw){
   if(!g||![1,2,3].includes(g.r)||g.r===3&&![1,3].includes(g.p))return prior;
   const key=g.r+'-'+(g.m??[g.t1,g.t2].join('-'));
   if(keys.has(key))return prior;
   keys.add(key);
   const pair=[g.t1,g.t2];
   for(const id of pair.filter(i=>i!=null)){
     if(!ids.includes(id)||participants.has(g.r+'-'+id))return prior;
     participants.add(g.r+'-'+id);
   }
   if(g.w!=null||g.l!=null){
     if(!ids.includes(g.w)||!ids.includes(g.l)||g.w===g.l||!pair.includes(g.w)||!pair.includes(g.l))return prior;
   }
 }
 for(const r of [1,2,3])if(raw.filter(g=>g.r===r).length>(r===1?1:2))return prior;
 const wild=raw.find(g=>g.r===1),semis=raw.filter(g=>g.r===2),last=raw.find(g=>g.r===3&&g.p===1);
 if(wild?.l&&semis.some(g=>[g.t1,g.t2].includes(wild.l)))return prior;
 if(last?.w&&![last.t1,last.t2].every(i=>semis.some(g=>g.w===i)))return prior;
 if(prior.filter(g=>g.w).length>raw.filter(g=>g.w).length)return prior;
 return raw;
}
// Week rollover can precede the Sleeper bracket update. Respect any official correction.
function playoffState(data){
 const wild=data.official.find(g=>g.r===1);
 const semi=data.official.find(g=>g.r===2&&g.t1===1);
 const scores=data.schedule[15]||[];
 data.pendingWild=false;
 if(+cfg.year!==2026||data.week<16||wild?.t1!==3||wild.t2!==5||wild.w||!semi||semi.t2||
   ![3,5].every(id=>scores.some(g=>g.roster_id===id&&g.matchup_id===1&&g.points===(id===3?125.1:160.48))))return;
 data.pendingWild=true;
 data.official=data.official.map(g=>g===wild?{...g,w:5,l:3}:g===semi?{...g,t2:5}:g);
}
export async function init(){
 const keys=['standings-daily','optimal-lineups','coach-history','sleeper-rosters','league-contests','record-book','hq-issue','coach-seasons'];
 const fallback={1:{league_id:cfg.leagueId,rows:[]},4:{},5:{rows:[]},6:{archive:[],portraits:{}},7:{seasons:[]}};
 let files=await Promise.all(keys.map((k,i)=>local(k).catch(e=>{if(i in fallback)return fallback[i];throw e})));
 if(privateDesk){
   try{
     const synced=await Promise.all(keys.map((key,i)=>json(published+'data/'+key+'.json',2400).catch(err=>{if(key==='hq-issue')return files[i];throw err})));
     if(Date.parse(synced[0].updated_at)>=Date.parse(files[0].updated_at)&&String(synced[3].league_id)===cfg.leagueId&&+synced[3].season===cfg.year&&synced[2].through_week>=files[2].through_week){assemble(...synced.slice(0,3),cfg);synced[6]={...files[6],...synced[6],portraits:synced[6].portraits||files[6].portraits,archive:synced[6].archive||files[6].archive};files=synced}
   }catch{}
 }
 const [snap,opt,history,rosters,contestFile,book,issue,archive]=files;
 const contests=+(contestFile.season??2026)===cfg.year?contestFile:{};
 contests.pickem??={};contests.survivor??={};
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
 const confirmed=verifiedBracket(rosters.winners_bracket);
 Object.assign(data,{schedule:{...snap.matchups,...rosters.weekly_matchups},draft:snap.league.draft_id,players:rosters.players,history,contests,book,issue,archive,week,live:rosters.weekly_matchups[week]||[],official:confirmed,books:[],last:rosters.generated_at_utc,events:[],online:false,
  ownerMap:Object.fromEntries(snap.rosters.map(r=>[r.owner_id,r.roster_id])),archives:[],unavailable:[]});
 playoffState(data);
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
     if(!book)throw Error();
     const weeks=archivedWeeks(book,hist);
     if(ids.some(i=>name(i)===book.champion))hist.champion=book.champion;
     data.archives.push(hist);
     data.books.push({...book,weeks});
   }catch{data.unavailable.push(year)}
 }));
}
export async function archiveOnly(){
 const archive=await local('coach-seasons');
 const data={archives:[],unavailable:[],books:[],year:cfg.year,weeks:[],official:[],issue:{},opening:true};
 playoffState(data);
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
       data.official=verifiedBracket(games,data.official);
     }
     data.online=false;return [];
   }
   const week=Number(state.week);
   const [live,official]=await Promise.all([json(league+'/matchups/'+week),week>=15?json(league+'/winners_bracket').catch(()=>null):[]]);

   if(week<data.week||!Array.isArray(live)||live.length!==8||!ids.every(id=>live.some(g=>g.roster_id===id&&Number.isFinite(g.points))))throw Error('Incomplete score feed');
   for(const g of live){
     if(g.matchup_id!=null&&live.filter(x=>x.matchup_id===g.matchup_id).length!==2)throw Error('Unpaired live score');
   }
   const events=data.week===week&&data.online?scoreEvents(data.live,live):[];
   const last=new Date().toISOString();
   data.events=[...events.map(ev=>({...ev,last})),...data.week===week?data.events:[]].slice(0,25);
   Object.assign(data,{week,live,online:true,last});
   if(week>=15&&Array.isArray(official)&&official.length){
     const fallback=data.pendingWild?[]:data.official;
     const next=verifiedBracket(official,fallback);
     if(next.length){data.official=next;playoffState(data)}
   }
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
 if(!Array.isArray(picks)||!picks.length||new Set(picks.map(p=>p.pick_no)).size!==picks.length)throw Error('No confirmed draft');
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
 return Object.entries(d.contests.pickem||{}).filter(([,rows])=>Array.isArray(rows)&&rows.length&&new Set(rows.map(r=>r.week)).size===rows.length&&rows.every(r=>Number.isInteger(r.correct)&&r.correct>=0&&(r.games==null||r.games>=r.correct))).map(([coach,rows])=>({coach:coach==='Dakota'?'DK':coach==='Allysa'?'Alyssa':coach,total:rows.reduce((s,r)=>s+r.correct,0),week:rows.at(-1)?.week})).sort((a,b)=>b.total-a.total)
}
