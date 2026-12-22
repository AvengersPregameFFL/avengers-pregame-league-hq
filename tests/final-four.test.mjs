import {test} from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={APSeason:{year:2026}};
globalThis.document={querySelector:()=>null};
globalThis.location={pathname:'/',search:'',origin:'https://example.org'};
const {gameStates,countdown,markFinals}=await import('../hq/final-four.js');
const {remainingChance}=await import('../hq/league.js');
test('Kickoff timer clamps and completed zeroes do not earn projected points',()=>{
 assert.equal(countdown(90061000),'1d 01:01:01');
 assert.equal(countdown(-1000),'0d 00:00:00');
 assert.throws(()=>gameStates({events:[]}));
 const a={roster_id:1,starters:['p'],starters_points:[0],points:0};
 const b={roster_id:2,starters:['q'],starters_points:[5],points:5};
 const weeks=[[null,{team:{starters_points:[12]}},{team:{starters_points:[15]}}]];
 assert.equal(remainingChance(weeks,a,b),1);
 markFinals({year:2026,week:16,nflFresh:true,live:[a,b],players:{p:{team:'WAS'}},nfl:{WAS:{state:'final'}}});
 assert.equal(remainingChance(weeks,a,b),0);
});
