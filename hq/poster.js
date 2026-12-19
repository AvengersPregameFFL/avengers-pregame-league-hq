import {name,rec,pts} from './league.js';
import {color,team,div} from './ui.js';
import {base} from './data.js';
import {rivalry,stats} from './history.js';

async function image(src){
 if(!src)return null;
 const img=new Image();img.crossOrigin='anonymous';
 img.src=src.startsWith('./')?base+src.slice(2):src;
 try{return await Promise.race([img.decode().then(()=>img),new Promise(r=>setTimeout(()=>r(null),3500))])}catch{return null}
}
export async function poster(d,[kind,a,b,year]){
 a=Number(a);b=Number(b);
 const duel=kind==='duel',left=color(a),right=duel?color(b):'#ffda61';
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const c=canvas.getContext('2d'),lines=[];
 const portraits=await Promise.all((duel?[a,b]:[a]).map(id=>image(d.issue.portraits?.[id])));
 await document.fonts.ready;
 const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
 function write(s,x,y,size,fill='#fff',max=960,italic=false,align='center'){
   s=String(s);lines.push(s);
   c.fillStyle=fill;c.textAlign=align;
   do{c.font=(italic?'italic 900 ':'800 ')+size+'px "Barlow Condensed",sans-serif';size-=2}while(size>24&&c.measureText(s).width>max);
   c.fillText(s,x,y,max);
 }
 rect(0,0,1080,1350,'#091427');
 const picture=(i,x,id,width)=>{
   const img=portraits[i],tone=color(id);
   const bg=c.createLinearGradient(0,120,0,670);bg.addColorStop(0,tone);bg.addColorStop(1,'#132237');
   rect(x,118,width,545,bg);
   if(img){
    const k=Math.min(width/img.width,545/img.height);
    c.drawImage(img,x+(width-img.width*k)/2,118,img.width*k,img.height*k);
   }else{
    for(let j=0;j<12;j++)rect(x+width*j/12,118,3,545,'#ffffff20');
    write(div(id).toUpperCase(),x+width/2,265,50,'#0a1424',width-48,true);
    write(name(id).toUpperCase(),x+width/2,466,166,'white',width-48,true);
   }
   const shade=c.createLinearGradient(0,415,0,663);shade.addColorStop(0,'#09142700');shade.addColorStop(1,'#091427');rect(x,415,width,248,shade);
 };
 write('AVENGERS PREGAME FFL',56,77,50,'#ffdd74',620,true,'left');
 write(duel?(+year||'CAREER')+'   /   RIVALRY':d.year+'   /   REWIND',1024,77,40,'#e8f1fe',360,false,'right');
 const stat=(y,label,x,z)=>{
   rect(55,y-58,970,2,'#324665');
   write(x,65,y,55,left,274,false,'left');write(label,540,y-4,38,'#c6d5eb',365);write(z,1015,y,55,right,274,false,'right');
 };
 if(duel){
   const r=rivalry(d,a,b,+year);
   picture(0,0,a,540);picture(1,540,b,540);rect(538,118,4,510,'#ffda61');
   write(name(a).toUpperCase(),270,640,86,'white',470,true);write(name(b).toUpperCase(),810,640,86,'white',470,true);
   rect(486,335,108,93,'#ffda61');write('VS',540,406,75,'#091427',92,true);
   write(rec(r.series),540,809,166,'#ffda61',840,true);
   write('HEAD-TO-HEAD  /  INCLUDING PLAYOFFS',540,868,40,'white');
   stat(965,'WEEKS WON',r.weekly[0],r.weekly[1]);stat(1050,'POINTS FOR',...r.totals.map(pts));
   stat(1135,'PLAYOFF WINS',r.playoff[0],r.playoff[1]);stat(1220,'LEAGUE TITLES',...r.titles);
   write('Weekly comparisons and points use regular seasons only.',540,1302,32,'#b0c4dc');
 }else{
   const t=d.teams.find(x=>x.id===a),s=stats(t),high=t.series.slice().sort((x,y)=>y.score-x.score)[0];
   picture(0,0,a,1080);
   for(const [i,g] of t.series.entries()){
     const x=i<7?100:980,y=172+(i%7)*59;
     rect(x-80,y-34,160,46,'#07152aaa');
     write('W'+g.w,x-40,y,30,'#ffffff',70);
     write(g.diff===0?'T':g.diff>0?'W':'L',x+36,y,36,g.diff===0?'#ffe297':g.diff>0?'#b5ffe5':'#ffd2ca',75,true);
   }
   write(team(a).toUpperCase(),540,642,82,'white',990,true);
   write(name(a)+'   /   '+rec(t.record),540,798,138,left,950,true);
   write('REGULAR SEASON   /   THROUGH WEEK '+d.weeks.length,540,865,44,'white');
   stat(970,'POINTS FOR',pts(t.pf),'#'+(1+d.teams.filter(j=>j.pf>t.pf).length));stat(1060,'ALL-PLAY',rec(t.all),(t.q*100).toFixed(1)+'%');
   stat(1150,'BEST GAME','W'+high.w,pts(high.score));stat(1240,'AVG   /   STREAK',pts(s.avg),t.streak);
   write('HEROES   /   VILLAINS',540,1312,34,'#bacce7');
 }
 rect(0,0,540,10,left);rect(540,0,540,10,right);
 return {lines,blob:await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))};
}
