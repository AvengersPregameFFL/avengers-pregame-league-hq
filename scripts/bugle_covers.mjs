// Optimize responsive copies of the existing cover files. Originals stay untouched.
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const catalog=JSON.parse(readFileSync(resolve(root,'hq/editions.json'),'utf8'));
const dir=resolve(root,'hq/covers');
const converter=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
mkdirSync(dir,{recursive:true});
const covers={};
for (const {n,image,url} of catalog) {
 if(!existsSync(resolve(root,url))) throw Error('Missing article '+url);
 if(!image)continue;
 const src=resolve(root,decodeURIComponent(image));
 if(relative(root,src).startsWith('..')||!existsSync(src))throw Error('Missing cover '+image);
 if(!converter)continue;
 const record={};
 for(const [key,size,q] of [['mini',260,79],['large',1060,87]]){
   const target='hq/covers/'+n+'-'+key+'.webp';
   const out=spawnSync(converter,[src,'-auto-orient','-resize',size+'x'+size+'>','-strip','-quality',String(q),resolve(root,target)]);
   if(out.status===0)record[key]=target;
 }
 covers[n]=record;
}
writeFileSync(resolve(dir,'sizes.json'), JSON.stringify(covers));
console.log(Object.keys(covers).length+' original Bugle covers prepared for the reader');
