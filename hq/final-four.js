import {name,pts,cents,rec} from './league.js';
import {button,link,esc,pc,short,player,date,color} from './ui.js';
import {portrait} from './coaches.js';
import {json} from './data.js';
// ESPN Week 16 schedule fallback, Dec 22. Never infer a final from elapsed time.
const schedule=[["2026-12-25T01:15Z", "PHI", "HOU"], ["2026-12-25T18:00Z", "CHI", "GB"], ["2026-12-25T21:30Z", "DEN", "BUF"], ["2026-12-26T01:15Z", "SEA", "LAR"], ["2026-12-26T21:30Z", "IND", "CIN"], ["2026-12-27T01:00Z", "MIN", "WSH"], ["2026-12-27T18:00Z", "ATL", "TB"], ["2026-12-27T18:00Z", "MIA", "LAC"], ["2026-12-27T18:00Z", "NO", "ARI"], ["2026-12-27T18:00Z", "NYJ", "NE"], ["2026-12-27T18:00Z", "PIT", "CAR"], ["2026-12-27T18:00Z", "BAL", "CLE"], ["2026-12-27T21:05Z", "LV", "TEN"], ["2026-12-27T21:25Z", "KC", "SF"], ["2026-12-28T01:20Z", "DAL", "JAX"], ["2026-12-29T01:15Z", "DET", "NYG"]];
const teamCode=t=>({WSH:'WAS',LA:'LAR'}[t]||t);
const fallback=Object.fromEntries(schedule.flatMap(([time,...teams])=>teams.map(t=>[teamCode(t),{time:Date.parse(time)}])));
export function gameStates(feed){
 const map={};
 for(const e of feed.events||[]){
  if(e.season?.year!==2026||e.season.type!==2||e.week?.number!==16)continue;
  const time=Date.parse(e.date),status=e.status?.type;
  if(!Number.isFinite(time)||!status)continue;
  for(const c of e.competitions[0].competitors){
   const team=teamCode(c.team.abbreviation);
   if(fallback[team])map[team]={time,state:status.completed?'final':status.state==='in'?'playing':status.name==='STATUS_SCHEDULED'?'next':'pending'};
  }
 }
 if(Object.keys(map).length!==32)throw Error('Incomplete Week 16 feed');
 return map;
}
export async function refreshNFL(d){
 if(d.year!==2026||d.week!==16)return;
 try{
  d.nfl=gameStates(await json('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2026&seasontype=2&week=16',4500));
  d.nflFresh=true;
 }catch{d.nflFresh=false}
}
const start=d=>Math.min(...Object.values(d.nfl||fallback).map(g=>g.time));
const statusFor=(d,id)=>{
 const team=teamCode(d.players?.[id]?.team||id);
 const game=(d.nfl||fallback)[team];
 if(!game)return {};
 return {...game,state:game.state==='final'?'final':d.nflFresh?game.state:game.time>Date.now()?'next':'pending'};
};
export function markFinals(d){
 if(d.year!==2026||d.week!==16)return;
 for(const g of d.live)g.finished=(g.starters||[]).map(id=>statusFor(d,id).state==='final');
}
function remaining(d,g){
 const states=(g.starters||[]).filter(id=>id&&id!=='0').map(id=>statusFor(d,id).state);
 if(!d.nflFresh||!states.length||states.some(s=>!s||s==='pending'))return 'NFL status pending';
 const n=states.filter(s=>s!=='final').length;
 return n+' left · '+states.filter(s=>s==='playing').length+' active';
}
export function countdown(ms){
 const n=Math.max(0,Math.ceil(ms/1000)),pad=v=>String(v).padStart(2,'0');
 return Math.floor(n/86400)+'d '+pad(Math.floor(n/3600)%24)+':'+pad(Math.floor(n/60)%60)+':'+pad(n%60);
}
const trophy=`<svg class="ff-cup" viewBox="0 0 64 68" aria-hidden="true"><path fill="none" stroke="#ffd672" stroke-width="5" d="M16 11H4Q4 34 24 34M48 11H60Q60 34 40 34"/><path fill="#ffc04a" d="M13 4H51Q51 35 36 41V51L48 55V60H16V55L28 51V41Q13 35 13 4"/><path fill="#ffeb98" d="M13 4H32V41Q13 36 13 4"/><path fill="#86511d" d="M32 10l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/><path stroke="#ffdd85" stroke-width="4" d="M12 64H52"/></svg>`;
function starters(d,g){
 const slots=['QB','RB','RB','WR','WR','TE','FLEX','FLEX','K','DEF'];
 return (g.starters||[]).map((id,i)=>{
  const info=d.players?.[id],game=statusFor(d,id);
  const state=game.state==='next'?date(game.time):({playing:'In progress',final:'Final'}[game.state]||'Pending');
  const flag=info?.status&&info.status!=='Active'?esc(info.status)+' · ':'';
  return `<div><b>${player(d,id)}</b><small>${slots[i]||'Slot'} · ${pts(cents(g.starters_points?.[i]||0))} pts</small><small>${id==='0'?'Open':flag+state}</small></div>`;
 });
}
export function semifinalHeadline(d,games){
 const portraits={...d.issue.portraits};
 if(d.year===2026)for(const id of [1,2,5,8])portraits[id]='./hq/semis-'+id+'.webp';
 const art={...d,issue:{...d.issue,portraits}};
 const kickoff=d.year===2026?start(d):0;
 const started=games.some(g=>g.winner||g.a.points||g.b.points)||(kickoff&&Date.now()>=kickoff);
 const pre=kickoff&&!started;
 const card=({a,b,key,p,winner},index)=>{
  const x=a.roster_id,y=b.roster_id;
  const series=d.weeks.flatMap((w,i)=>w[x].opp===y?[{w:i+1,a:w[x].score,b:w[y].score}]:[]);
  const wx=series.filter(s=>s.a>s.b).length,wy=series.filter(s=>s.b>s.a).length;
  const history=!series.length?'First meeting':(wx===wy?'Tied ':name(wx>wy?x:y)+' leads ')+Math.max(wx,wy)+'–'+Math.min(wx,wy);
  const gap=cents(a.points)-cents(b.points);
  const margin=gap?name(gap>0?x:y)+(winner?' won by ':' leads by ')+pts(Math.abs(gap)):winner?'Tied on points':'Tie game';
  const side=(g,prob)=>{
   const id=g.roster_id,rank=d.seeds.indexOf(id)+1,record=d.teams.find(t=>t.id===id);
   return `<div class="ff-side" style="--tone:${color(id)}">${portrait(art,id,true)}
   <div class="ff-name"><b>#${rank} ${name(id)}</b><span>${rec(record.record)}</span></div>
   <div class="ff-stats"><strong${started?' data-score="'+id+'"':''}>${started?pts(cents(g.points)):pc(prob)}</strong>
   ${started&&!winner?'<span>'+remaining(d,g)+'</span>':''}
   <span>${winner?(winner===id?'Advances':'Eliminated'):started?pc(prob)+' win':'Win estimate'}</span>
   </div></div>`;
  };
  const l=starters(d,a),r=starters(d,b);
  const preview=d.issue.archive?.find(s=>s.w===16&&[x,y].includes(+s.coach)&&s.url&&Number.isInteger(s.n));
  const action=preview&&!started?link('news/16/0/'+preview.n,'Read preview','ff-action'):link('live/'+key,started?'Game center':'View matchup','ff-action');
  const scenario=(g,id)=>`<label>${name(id)}<input inputmode="decimal" type="number" step="0.01" max="999" min="-99" data-id="${id}" value="${esc(d.trial?.[id]??pts(cents(g.points)))}"></label>`;
  const compare=series.map(s=>`<div class="ff-line"><b>${name(x)} ${pts(s.a)}</b><span>W${s.w}</span><b>${name(y)} ${pts(s.b)}</b></div>`).join('');
  return `<section class="ff-card"><div class="ff-line ff-label"><span>Game 0${index+1}</span><span>${winner?'Final':'Series · '+history}</span></div>
   ${link('live/'+key,side(a,p)+'<i>VS</i>'+side(b,1-p),'ff-pair')}
   ${started?'<div class="ff-margin">'+margin+'</div>':''}
   <div class="ff-bar" aria-hidden="true" style="background:${color(y)}"><div style="background:${color(x)};width:${p*100}%"></div></div>
   <div class="ff-row">${action}${link('compare/'+x+'/'+y,'Compare')}</div>
   <details><summary>${name(x)} vs. ${name(y)} · Series &amp; starters</summary>
   ${compare}<div class="ff-trial"><b>What if? Try final scores</b><div class="ff-slots">${scenario(a,x)}${scenario(b,y)}</div><output aria-live="polite"></output></div><div class="ff-line"><b>${short(x)}</b><b>${short(y)}</b></div>
   ${l.map((el,i)=>'<div class="ff-slots">'+el+(r[i]||'')+'</div>').join('')}
   <p>Saved roster status · All times Eastern. Left includes starters whose games are in progress.</p></details></section>`;
 };
 const finalist=(g,i)=>g.winner?name(g.winner):'Game '+(i+1)+' winner';
 const odds=games.flatMap(g=>[g.a,g.b]).map(g=>g.roster_id);
 const top=pre?`<span>Kickoff · ${date(kickoff)}</span><b data-kick="${kickoff}">${countdown(kickoff-Date.now())}</b>`:
 games.every(g=>g.winner)?'Semifinals complete':button('refresh','Refresh scores','ff-refresh');
 return `<section class="ff"><div class="ff-line ff-top"><span>Week 16 · Playoffs</span>${link('playoffs','Full bracket →')}</div>
 <h1>The Final Four</h1><div class="ff-clock">${top}</div>
 <div class="ff-games">${card(games[0],0)}<div class="ff-medal">${trophy}</div>${card(games[1],1)}</div>
 <div class="ff-final"><div class="ff-line"><b>${finalist(games[0],0)}</b><span>Week 17<br>Championship</span><b>${finalist(games[1],1)}</b></div>
 <h2>Title chances</h2><div class="ff-odds">${odds.map(id=>link('coach/'+id,'<span>'+name(id)+'</span><b style="color:'+color(id)+'">'+pc(d.forecast.odds[id]||0)+'</b>')).join('')}</div>
 <div class="ff-row">${link('simulator','What If? Simulator')}${link('playoffs','Odds &amp; bracket')}</div>
 </div></section>`;
}
