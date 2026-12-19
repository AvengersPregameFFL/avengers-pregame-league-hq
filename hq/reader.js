// Added only to published article copies by the Pages build.
(()=>{
 const script=document.currentScript;
 const root=new URL('../',script.src),info=script.dataset;
 const {apReader:year,number:n,week:w}=info;
 const storage='ap-reader-'+year+'-'+n;
 const to=path=>new URL(path,root).href;
 const url=to('#hq/news/'+w+'/0/'+n);
 const host=document.createElement('div'),shadow=host.attachShadow({mode:'open'});
 host.style.cssText='display:block;position:relative;height:calc(68px + env(safe-area-inset-bottom));width:100%';
 document.body.appendChild(host);
 shadow.innerHTML='<style>*{box-sizing:border-box}nav{font:700 15px system-ui;color:white;background:#091427;position:fixed;bottom:0;inset-inline:0;padding:5px max(5px,env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom)) max(5px,env(safe-area-inset-left));box-shadow:0 -2px 14px #0004;display:flex;justify-content:center;gap:3px;z-index:99999}a,button{flex:1 1 0;min-width:0;max-width:142px;font:inherit;text-decoration:none;color:inherit;display:grid;place-items:center;border:none;border-radius:6px;background:transparent;min-height:46px;cursor:pointer;padding:3px;text-align:center}a:first-of-type,button{color:#ffda61}a:hover,button:hover{background:#1d3351}i{position:absolute;top:0;left:0;height:3px;background:#ffd54b}a:focus-visible,button:focus-visible{outline:3px solid #ffd54b}@media(max-width:380px){nav{font-size:14px}}</style><nav aria-label="Article controls"><i></i></nav>';
 const nav=shadow.querySelector('nav');
 const anchor=(label,href)=>{const a=document.createElement('a');a.href=href;a.textContent=label;nav.append(a)};
 anchor('HQ',to('#hq/home'));anchor('Issue '+n,url);
 if(info.older)anchor('Older',to(info.older));
 if(info.newer)anchor('Newer',to(info.newer));
 const share=document.createElement('button');share.textContent='Share';nav.append(share);
 share.addEventListener('click',async()=>{
   const url=location.origin+location.pathname;
   try{if(navigator.share){await navigator.share({title:document.title,url});return}}catch(e){if(e.name==='AbortError')return}
   try{await navigator.clipboard.writeText(url);share.textContent='Copied';setTimeout(()=>share.textContent='Share',2000)}
   catch{prompt('Copy story link',url)}
 });
 if(year==='2026'&&n==='35'){
   for(const a of document.querySelectorAll('a[href*="from=flash-heroes"]')){
     const profile=a.hash==='#coach-Nick';
     a.href=to('?from=flash-heroes#hq/'+(profile?'coach/8':'compare/8/1'));
   }
 }
 let offset=0;
 try{
   offset=Number(sessionStorage.getItem(storage))||0;
   localStorage.setItem('ap2-'+year+'-last-leaf',JSON.stringify({w:+w,n:+n}));
 }catch{}
 const indicator=nav.querySelector('i');
 function progress(){
   const range=document.documentElement.scrollHeight-innerHeight;
   indicator.style.width=Math.min(100,range>0?scrollY/range*100:100)+'%';
 }
 function save(){try{sessionStorage.setItem(storage,String(scrollY))}catch{}}
 addEventListener('pagehide',save);
 addEventListener('scroll',progress,{passive:true});
 addEventListener('pageshow',e=>{
   if(offset&&!location.hash&&!e.persisted&&scrollY<4)scrollTo(0,offset);
   progress();
 });
 progress();
})();
