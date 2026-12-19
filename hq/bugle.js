import {ids,name,pts,cents,standings,rec,cases,mean,chance,tally,sum,swap} from './league.js';
import {base,read,save,pickRows} from './data.js';
import {esc,pc,crest,team,share,link,legacy,button,panel,intro,cards,sec,row,details,table,select,picker,tools,rank,tile,game,date} from './ui.js';
import {grade,weeksList,order} from './lab.js';
import {reader,resolvePage} from './comic.js';
export function recap(d,w,id=0){
 const games=d.weeks[w-1].slice(1),top=games.slice().sort((a,b)=>b.score-a.score)[0];
 const tight=games.filter(g=>g.diff>0).sort((a,b)=>a.diff-b.diff)[0];
 const leader=standings(d.weeks.slice(0,w))[0];
 const previous=d.weeks.slice(0,w-1).flatMap(r=>r.slice(1));
 const high=w>1&&top.score>Math.max(...previous.map(g=>g.score));
 const g=id?games.find(x=>x.id===id):top;
 const title=id?name(id)+(g.diff>0?' beats ':g.diff<0?' falls to ':' ties ')+name(g.opp):name(top.id)+(high?' sets a league high':' tops the week')+' with '+pts(top.score);
 const text=`${name(g.id)} ${pts(g.score)}, ${name(g.opp)} ${pts(g.against)}. ${g.diff>0?'A '+pts(g.diff)+'-point win.':g.diff<0?'A '+pts(-g.diff)+'-point loss.':'A dead heat.'}`;
 const report=[text];
 const results=standings(d.weeks.slice(0,w)),t=results.find(x=>x.id===g.id);
 if(id){
   report.push(`${name(id)} finished Week ${w} at ${rec(t.record)}. Against every other franchise each week, that record would be ${rec(t.all)}.`);
   if(g.best>g.against&&g.diff<0)report.push(`The bench had other plans. The best legal lineup scores ${pts(g.best)} and wins by ${pts(g.best-g.against)}.`);
   if(g.best!=null&&g.best===g.score)report.push('A perfect lineup. The bench had nothing to add.');
 }else{
   if(tight&&tight.id!==top.id)report.push(`${name(tight.id)} squeezed past ${name(tight.opp)} by ${pts(tight.diff)}, the closest call of the week.`);
   const bad=cases([d.weeks[w-1]])[0];
   if(bad)report.push(`${name(bad.id)} left ${pts(bad.best-bad.score)} points out of the lineup and lost by ${pts(-bad.diff)}. The Courtroom has the receipts.`);
   report.push(`${name(leader.id)} led the standings at ${rec(leader.record)} with ${pts(leader.pf)} points for.`);
 }
 return {title,report,story:['THE PREGAME BUGLE · WEEK '+w,title,...report].join('\n\n'),high};
}
export function reportCards(d,w){
 const rows=standings(d.weeks.slice(0,w));
 return panel((w===7?'Midseason':'Season')+' report cards',table(['Coach','Record','Efficiency','Grade'],rows.slice().sort((a,b)=>b.eff-a.eff).map(t=>[link('coach/'+t.id,name(t.id)),rec(t.record),t.eff==null?'—':pc(t.eff),grade(t)]))+details('Grading scale','<p>Actual points divided by the verified optimal lineup total. A from 94%, B from 90%, C from 86%, D from 82%. Below 82% earns an F.</p>'));
}
export function news(d,week,id,n){
 const {page}=resolvePage(d,week,n),w=page.w;
 const spread=reader(d,w,id,page.n);
 const archive=`<div class="actions"><a class="btn" href="${base}stories/index.html">Original issue</a><a class="btn" href="${base}stories/archive.html">Original archive</a>${link('film/'+Math.min(w,d.weeks.length),'Season rewind','btn')}</div>`;
 if(!d.weeks[w-1])return spread+`<div class="stack ink-extras" tabindex="-1">${tools(link('playoffs','Playoff bracket','btn primary'),link('live','RedZone','btn'),link('news/'+d.weeks.length,'Final regular season grades','btn'))}${archive}</div>`;
 const r=recap(d,w,id);
 return spread+`<div class="grid ink-extras" tabindex="-1"><div class="stack">
 ${sec('Week '+w+' scorebook',link('film/'+w,'Season rewind','text-link'))}
 ${tools(picker('edition','Franchise',id,true))}
 ${panel('',`<div class="eyebrow">${id?name(id)+' · ':''}W${w} · Automated recap</div><h2>${r.title}</h2>${r.report.map(p=>'<p>'+p+'</p>').join('')}<div class="actions">${button('graphic/news/'+w+'/'+id,'Share card','primary')}${button('copynews/'+w+'/'+id,'Copy recap')}</div>`)}
 ${panel('Final scores',d.weeks[w-1].slice(1).filter(g=>g.id<g.opp).map(g=>row(game(g),link('rivals/'+g.id+'/'+g.opp,'Series','text-link'))).join(''))}
 ${archive}</div>
 <aside class="stack">${reportCards(d,w)}${w!==7&&d.weeks.length>=7?link('news/7/'+id,'View midseason grades','btn'):''}
 ${tile('predictions','draft','Prediction archive','Review picks against the results.')}${tile('shame','court','Hall of Shame','The season’s most painful losses.')}</aside></div>`;
}
const art=['DD0CE6DF-7526-48EE-8F8E-1981A454414E.png','stories/week11-jugs.png','stories/week11-nick-mike.png','stories/week11-short-bus.png','stories/week11-venom.png'];
export function chapters(d){
 const list=d.weeks.map((_,idx)=>{
  const r=recap(d,idx+1);
  const high=d.weeks[idx].slice(1).sort((a,b)=>b.score-a.score)[0];
  const t=standings(d.weeks.slice(0,idx+1))[0];
  return {title:r.title,copy:r.report.join(' '),label:'Week '+(idx+1),art:idx===10?base+art[1]:'https://sleepercdn.com/'+(d.logos[high.id]),line:name(t.id)+' · '+rec(t.record)+' · League leader'};
 });
 for(const g of d.official.filter(g=>g.w&&g.l&&(g.r<3||g.p===1)).sort((a,b)=>a.r-b.r)){
  list.push({title:name(g.w)+(g.r===3?' wins the championship':' advances'),label:['Wild Card','Semifinal','Championship'][g.r-1],copy:name(g.w)+' defeated '+name(g.l)+' in Week '+(14+g.r)+'.',art:'https://sleepercdn.com/'+d.logos[g.w],line:team(g.w)});
 }
 return list;
}
export function film(d,w){
 const list=chapters(d),i=Math.min(w,list.length),c=list[i-1];
 return intro('The Pregame Bugle','Season rewind',d.year+' · '+list.length+' chapters',share())+`<div class="stack">
 <section class="chapter"><img src="${esc(c.art)}" alt=""><div class="eyebrow">${c.label} · ${i} / ${list.length}</div><h2>${c.title}</h2><p>${c.copy}</p><div class="gold">${c.line}</div></section>
 <div class="actions">${link('film/'+Math.max(i-1,1),'Previous','btn')}${button('play',d.playing?'Pause':'Play season','primary')}${link('film/'+(i===list.length?1:i+1),i===list.length?'Restart':'Next','btn')}</div>
 ${tools(select('chapter','Jump to',list.map((c,i)=>[i+1,c.label+' · '+c.title]),i))}
 ${'speechSynthesis' in window?button('narrate','Read this chapter aloud'):''}
 ${i<=d.weeks.length?link('news/'+i,'Open this week’s newspaper','btn'):''}</div>`;
}
export function predictions(d,w){
 const games=d.weeks.flatMap((row,i)=>i<4?[]:row.slice(1).filter(g=>g.id<g.opp).map(g=>{
  const p=chance(d.weeks.slice(0,i),g.id,g.opp);
  return {w:i+1,p,choice:p===.5?0:p>.5?g.id:g.opp,winner:g.diff===0?0:g.diff>0?g.id:g.opp,match:g};
 }));
 const decided=games.filter(g=>g.choice&&g.winner),hits=decided.filter(g=>g.choice===g.winner).length;
 const my=read('predictions',[]),matches=d.forecast.matches.filter(g=>!g.winner&&g.r+14>=d.week);
 return intro('Pregame Bugle','Prediction archive','Manual picks are timestamped on this device.')+`<div class="stack">
 ${panel('My picks',matches.map(g=>row('W'+(14+g.r),[g.x,g.y].map(id=>button('predict/'+g.r+'/'+id,name(id))).join(' '))).join('')+my.map(r=>{
  const game=d.official.find(g=>g.r===r.r&&[g.t1,g.t2].includes(r.id));
  return row(name(r.id)+' · W'+(r.r+14)+'<small class="block">'+date(r.at)+'</small>',game?.w?game.w===r.id?'Correct':'Miss':'Pending');
 }).join('')+'<small>One saved pick per game here. These personal picks can be made during play and do not affect league contests.</small>')}
 ${panel('Historical replay',`<p>${hits} of ${decided.length} decided games. Each forecast uses prior weeks only. Reconstructed after the fact, separate from saved picks.</p>`+table(['Week','Model pick','Winner'],games.slice().reverse().map(g=>[g.w,g.choice?name(g.choice)+' · '+pc(Math.max(g.p,1-g.p)):'Even',g.winner?name(g.winner):'Tie'])))}
 ${legacy('primetime','Official prime-time predictions')}</div>`;
}
export function graphicText(d,[kind,a,b,mode]){
 const id=+a,k=+b;
 if(kind==='court'){
   const g=d.weeks[k-1][id];
   return ['THE COURTROOM · WEEK '+k,'The People v. '+name(id),pts(g.score)+' – '+pts(g.against),'Lost to '+name(g.opp)+' by '+pts(-g.diff)+'. The best lineup scores '+pts(g.best)+' and wins by '+pts(g.best-g.against)+'.'];
 }
 if(kind==='swap'){
   const replay=mode==='perfect'?standings(d.weeks,true):standings(swap(d.weeks,id,k));
   const result=i=>name(i)+'  '+rec(d.teams.find(t=>t.id===i).record)+' → '+rec(replay.find(t=>t.id===i).record);
   return ['THE MULTIVERSE',mode==='perfect'?'Perfect lineups':'Schedule swap',result(id),result(k)+' · '+(mode==='perfect'?'Every coach plays their optimal lineup.':'Same points. Different opponents.')];
 }
 if(kind==='coach'){
  const t=d.teams.find(t=>t.id===id);
  return [name(id).toUpperCase()+' · '+d.year,team(id),rec(t.record),pts(t.pf)+' points · '+rec(t.all)+' all-play · '+t.streak];
 }
 const r=recap(d,id,k);
 return ['THE PREGAME BUGLE','Week '+id,r.title,r.report[0]];
}
export async function graphic(d,params){
 const lines=graphicText(d,params);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;
 const ctx=canvas.getContext('2d');
 const bg=ctx.createLinearGradient(50,60,880,1010);bg.addColorStop(0,'#213f69');bg.addColorStop(1,'#080e1e');
 ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1080);
 ctx.fillStyle='#da2d50';ctx.fillRect(0,0,1080,20);
 ctx.fillStyle='#ffffff09';for(let i=0;i<12;i++){ctx.beginPath();ctx.moveTo(690+i*44,0);ctx.lineTo(720+i*44,0);ctx.lineTo(300+i*44,1080);ctx.lineTo(270+i*44,1080);ctx.fill()}
 await document.fonts.ready;
 function draw(text,size,y,color,maxLines=2){
   let blocks=[];
   do{
     blocks=[];ctx.font='800 '+size+'px "Barlow Condensed",sans-serif';
     for(const word of text.split(' ')){
        if(!blocks.length||ctx.measureText(blocks.at(-1)+' '+word).width>930)blocks.push(word);
        else blocks[blocks.length-1]+=' '+word;
     }
     if(blocks.length<=maxLines&&blocks.every(t=>ctx.measureText(t).width<=930))break;
     size-=3;
   }while(size>20);
   ctx.fillStyle=color;for(const block of blocks){ctx.fillText(block,74,y);y+=size*1.12}
 }
 draw(lines[0],42,130,'#ffda61',1);draw(lines[1].toUpperCase(),90,300,'#fff');
 draw(lines[2],96,552,'#ffda61');draw(lines[3],52,790,'#fff',3);
 draw('AVENGERS PREGAME FFL   /   '+d.year,36,1010,'#b9cee9',1);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 return {blob,lines};
}
