import {cabinet} from './history.js';
import {titleWinner,coaches,name,ids,pts,rec} from './league.js';
import {base,privateDesk,published} from './data.js';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pc=p=>(100*p).toFixed(1)+'%',plus=n=>n>0?'+'+n:String(n),team=id=>coaches[id][1],color=id=>coaches[id][3],div=id=>coaches[id][2];
export const date=v=>new Date(v).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET';
export const short=id=>({1:'Juggernauts',2:'InfinityBrocklet',3:'Fantastic Four Skin',4:'Justice League',5:'Wanda WacksEmOff',6:'Venom',7:'Loki Down Bad',8:'Flash 23 Blast'})[id];
const art={
 season:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h2 M14 14h2 M8 17h2',
 coaches:'M8 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M1 21v-2a6 6 0 0 1 6-5h2a6 6 0 0 1 6 5v2 M16 4a4 4 0 0 1 0 7 M18 14q5 1 5 7',
 home:'M3 10 12 3l9 7v11H3z M9 21v-8h6v8',
 live:'M3 12h4l3-8 4 16 3-8h4',
 news:'M5 5h16v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9h2z M6 9v10 M10 9h7 M10 13h7 M10 17h4',
 lab:'M3 20h18 M6 16v-4 M12 16V5 M18 16V9',
 more:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
 swap:'M3 7h17l-4-4 M21 17H4l4 4',
 cup:'M6 3h12v6a6 6 0 0 1-12 0z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 15v5 M7 21h10',
 court:'M12 3v17 M7 21h10 M3 6h18 M6 6l-4 9h8z M18 6l-4 9h8z',
 draft:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h3',
 rivals:'M3 3l4 1 13 16 M15 20l5-5 M21 3l-4 1L4 20 M4 15l5 5',
 film:'M3 5h18v14H3z M10 9l5 3-5 3z',
 bot:'M12 3v3 M5 6h14l2 3v10H3V9z M8 11v1 M16 11v1 M9 16h6',
 share:'M12 15V3 M7 8l5-5 5 5 M4 12v9h16v-9'
};
export const icon=key=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${art[key]||art.more}"/></svg>`;
export const crest=(id,size='')=>`<span class="crest ${size}" style="--team:${color(id)}" aria-hidden="true">${name(id).slice(0,2).toUpperCase()}<img alt="" src="https://sleepercdn.com/${coaches[id][4]}"></span>`;
export const path=p=>location.pathname+location.search+'#hq/'+p;
export const link=(p,label,cls='')=>`<a class="${cls}" href="${esc(path(p))}">${label}</a>`;
export const legacy=(hash,label,cls='btn')=>`<a class="${cls}" href="${base}classic.html#${hash}">${label}</a>`;
export const button=(action,label,cls='')=>`<button type="button" data-do="${esc(action)}" class="${cls}">${label}</button>`;
export const tile=(route,key,title,sub)=>link(route,icon(key)+`<strong>${title}</strong><span>${sub}</span>`,'tile');
export const panel=(title,html,cls='')=>`<section class="panel ${cls}">${title?'<h2>'+title+'</h2>':''}${html}</section>`;
export const sec=(title,right='')=>`<div class="line sectionhead"><h2>${title}</h2>${right}</div>`;
export const intro=(eyebrow,title,sub='',action='')=>`<div class="intro"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub?'<p class="muted">'+sub+'</p>':''}</div>${action}</div>`;
export const share=()=>button('share',icon('share')+' Share','btn');
export const cards=(list,cls='shelf')=>`<div class="${cls}">${list.join('')}</div>`;
export const row=(label,value)=>`<div class="line sep"><span>${label}</span><strong>${value}</strong></div>`;
export const details=(title,html,open=false)=>`<details ${open?'open':''}><summary>${title}</summary>${html}</details>`;
export const table=(headers,rows)=>`<table><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
export const select=(id,title,options,selected)=>`<label><span class="tiny">${title}</span><select data-field="${id}">${options.map(([key,value])=>`<option value="${esc(key)}" ${String(key)===String(selected)?'selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
export const picker=(key,title,id,all=false)=>select(key,title,[...all?[[0,'All coaches']]:[],...ids.map(x=>[x,name(x)])],id);
export const tools=(...fields)=>'<div class="tools">'+fields.join('')+'</div>';
export const player=(d,p)=>esc(d.players[p]?.name||(/^[A-Z]{2,3}$/.test(p)?p+' defense':p==='0'?'Empty slot':'Sleeper #'+p));
export const rank=(id,idx,sub,value,me)=>link('coach/'+id,`<span class="muted">${idx}</span>${crest(id)}<span><strong>${name(id)}</strong><small>${sub}</small></span><span class="value">${value}</span>`,'rank'+(me===id?' me':''));
export const heroStat=(label,value,note='')=>`<div class="pair"><span class="tiny">${label}</span><b class="score">${value}</b><small>${note}</small></div>`;
export const game=(g)=>`<span>${name(g.id)} <b>${pts(g.score)}</b> · ${name(g.opp)} <b>${pts(g.against)}</b></span>`;
export const badge=(s)=>'<span class="tag">'+s+'</span>';
export const trophies=cabinet;
const pins={crown:'M3 6l5 5 4-8 4 8 5-5-2 12H5z M6 21h12',claw:'M3 21L9 3M8 21l6-18M13 21l6-18',Heroes:'M12 2l3 7h7l-5.5 4.7 2.1 7.3-6.6-4-6.6 4 2.1-7.3L2 9h7Z',Villains:'M2 4l6 3 4 8 4-8 6-3-10 17Z',planet:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M4 13C-8 28 31 2 20 7',portal:'M12 2a10 10 0 1 0 10 10A8 8 0 1 0 12 20a6 6 0 1 0-6-6 4 4 0 1 0 4-4',shield:'M12 2l9 4v6q-2 7-9 10-7-3-9-10V6Z M12 6v11'};
const emblem=t=>'<span class="medallion '+(t[5]||'')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(pins[t[5]]||art.cup)+'"/></svg></span>';
export const award=t=>button('award/'+t[0]+'/'+encodeURIComponent(t[1])+'/'+(t[3]||dYear()),emblem(t)+'<strong>'+esc(t[1])+'</strong><span>'+name(t[0])+' · '+(t[3]||dYear())+'</span>','tile cup');
export const awardDetail=(t,year)=>'<div class="stack honor">'+emblem(t)+'<h2>'+esc(t[1])+' · '+(t[3]||year)+'</h2><h3>'+name(t[0])+' · '+team(t[0])+'</h3><p class="gold">'+esc(t[2])+'</p><p>'+esc(t[4])+'</p>'+link('coach/'+t[0],'Open '+name(t[0])+'’s franchise','btn primary')+'</div>';
const dYear=()=>window.APSeason.year;
export function navigation(route){
 const items=[['home','HQ'],['live','RedZone'],['coaches','Coaches'],['season','Season'],['news','Bugle'],['more','More']];
 const section=({lab:'more',rack:'news',season:'season',playoffs:'live',simulator:'live',power:'more',coach:'coaches',compare:'coaches',leaders:'coaches',court:'coaches',wrapped:'season',lineup:'live',swap:'more',dynasty:'more',rivals:'more',draft:'more',trades:'more',shame:'more',film:'season',predictions:'news',desk:'more',awards:'more'})[route]||route;
 const nav=items.map(([key,label])=>link(key,icon(key)+label,'nav-'+key).replace('<a ',key===section?'<a aria-current="page" ':'<a ')).join('');
 for(const id of ['desktop','dock'])document.getElementById(id).innerHTML=nav;
 document.querySelector('.brand').href=path('home');
}
export function foot(d){return `<footer class="foot">${legacy('home','Classic HQ','')}${link('season','Season history')}${link('more','League menu')} ${privateDesk?link('desk','Commissioner desk'):''}<span>${d.year} · Regular season through Week ${d.weeks.length} · ${date(d.updated)}</span></footer>`}
