import {total,variants,specie,tier,growMs,harvestMs,harvestCoins,seedPrice,ornaments,unlocked,expansionPrice,decorSlots,decorIndex,decorAllowed,exhibitionCount} from './catalog'
export type Flower={kind:'flower',cultivar:number,readyAt:number,collectAt:number,watered:boolean}
export type Decor={kind:'decor',decor:number}
export type Cell=Flower|Decor|null
export type Garden={version:2,started:number,clock:number,coins:number,capacity:8|12|16,cells:(Flower|null)[],decor:(number|null)[],awards:boolean[],seeds:number[],discovered:boolean[],decorStock:number[],cross:{cultivar:number,readyAt:number}|null}
export const maxTime=8_000_000_000_000,maxCoins=999_999,maxSeeds=999,maxDecorStock=1015
const int=(n:number,a:number,b:number)=>Number.isSafeInteger(n)&&n>=a&&n<=b
export const time=(s:Garden,n:number)=>Math.max(s.clock,Math.min(maxTime-200000,Number.isFinite(n)?Math.floor(n):s.clock))
const flower=(cultivar:number,at:number,grown=false):Flower=>{
 const readyAt=at+(grown?0:growMs(cultivar))
 return {kind:'flower',cultivar,readyAt,collectAt:readyAt+(grown?0:harvestMs(cultivar)),watered:false}
}
export function initial(now:number):Garden{
 const t=Math.max(0,Math.min(maxTime-200000,Math.floor(Number.isFinite(now)?now:0)))
 const cells:(Flower|null)[]=Array(16).fill(null)
 cells[4]=flower(0,t,true);cells[6]=flower(5,t,true);cells[8]=flower(10,t,true);cells[10]=flower(15,t)
 const seeds=variants.map(i=>i===0||i===5||i===10?1:0)
 return {version:2,started:t,clock:t,coins:65,capacity:8,cells,decor:decorSlots.map((_,i)=>i===0?0:i===2?1:null),awards:Array(exhibitionCount).fill(false),seeds,discovered:variants.map(i=>[0,5,10].includes(i)),decorStock:[1,0,0,0],cross:null}
}
export function at(s:Garden,i:number):Cell{
 if(unlocked(s.capacity,i))return s.cells[i]
 const d=decorIndex(i)
 return d>=0&&s.decor[d]!==null?{kind:'decor',decor:s.decor[d]!}:null
}
export const available=(s:Garden,i:number)=>unlocked(s.capacity,i)||decorIndex(i)>=0
export const blooming=(f:Cell,n:number):f is Flower=>f?.kind==='flower'&&f.readyAt<=n
export const canHarvest=(f:Cell,n:number)=>blooming(f,n)&&f.collectAt<=n
export function advance(s:Garden,n:number){
 s.clock=time(s,n)
 let changed=false
 for(const f of s.cells)if(blooming(f,s.clock)&&!s.discovered[f.cultivar]){
  s.discovered[f.cultivar]=true;changed=true
 }
 return changed
}
export const count=(s:Garden)=>s.discovered.filter(Boolean).length
export const night=(s:Garden)=>Math.floor((s.clock-s.started)/120000)%2===1
function addSeed(s:Garden,id:number){
 if(s.seeds[id]>=maxSeeds)return false
 s.seeds[id]++;return true
}
function reward(s:Garden,n:number){s.coins=Math.min(maxCoins,s.coins+n)}
export function plant(s:Garden,i:number,id:number){
 if(!unlocked(s.capacity,i)||s.cells[i]||!int(id,0,total-1)||s.seeds[id]<=0)return false
 s.seeds[id]--;s.cells[i]=flower(id,s.clock);return true
}
export function buySeed(s:Garden,id:number){
 if(!int(id,0,total-1)||tier(id)!==0||s.coins<seedPrice(id)||!addSeed(s,id))return false
 s.coins-=seedPrice(id);return true
}
export function water(s:Garden,i:number){
 const f=at(s,i)
 if(f?.kind!=='flower'||f.readyAt<=s.clock||f.watered)return false
 const before=f.readyAt
 f.readyAt=Math.max(s.clock,f.readyAt-6000);f.collectAt-=before-f.readyAt;f.watered=true
 advance(s,s.clock);return true
}
export function harvest(s:Garden,i:number){
 const f=at(s,i)
 if(f?.kind!=='flower'||!canHarvest(f,s.clock)||!addSeed(s,f.cultivar))return false
 f.collectAt=s.clock+harvestMs(f.cultivar);reward(s,harvestCoins(f.cultivar));return true
}
export function harvestAll(s:Garden){
 let n=0;for(let i=0;i<s.cells.length;i++)if(harvest(s,i))n++;return n
}
// The primary flower specifies the species. Another species of comparable rarity
// unlocks exactly the next cultivar, with a visible guaranteed outcome.
export function previewCross(s:Garden,a:number,b:number){
 const f=at(s,a),g=at(s,b)
 if(a===b||!blooming(f,s.clock)||!blooming(g,s.clock)||specie(f.cultivar)===specie(g.cultivar))return null
 if(tier(f.cultivar)>=4||tier(g.cultivar)<Math.max(0,tier(f.cultivar)-1))return null
 return f.cultivar+1
}
export function startCross(s:Garden,a:number,b:number){
 const id=previewCross(s,a,b)
 if(s.cross||id===null||s.seeds[id]>=maxSeeds)return false
 s.cross={cultivar:id,readyAt:s.clock+(14+tier(id)*6)*1000};return true
}
export function claimCross(s:Garden){
 if(!s.cross||s.cross.readyAt>s.clock||!addSeed(s,s.cross.cultivar))return false
 s.cross=null;return true
}
export function placeDecor(s:Garden,i:number,id:number){
 const d=decorIndex(i)
 if(d<0||s.decor[d]!==null||!int(id,0,ornaments.length-1)||!decorAllowed(i,id))return false
 if(s.decorStock[id]>0)s.decorStock[id]--
 else if(s.coins>=ornaments[id].price)s.coins-=ornaments[id].price
 else return false
 s.decor[d]=id;return true
}
export function remove(s:Garden,i:number){
 const f=at(s,i)
 if(!f)return false
 if(f.kind==='flower'){
  if(!addSeed(s,f.cultivar))return false
  s.cells[i]=null
 }else {
  if(s.decorStock[f.decor]>=maxDecorStock)return false
  s.decorStock[f.decor]++;s.decor[decorIndex(i)]=null
 }
 return true
}
export function move(s:Garden,from:number,to:number){
 if(!available(s,from)||!available(s,to)||at(s,to))return false
 const f=at(s,from)
 if(!f)return false
 if(f.kind==='flower'){
  if(!unlocked(s.capacity,to))return false
  s.cells[to]=f;s.cells[from]=null
 }else{
  if(!decorAllowed(to,f.decor))return false
  s.decor[decorIndex(to)]=f.decor;s.decor[decorIndex(from)]=null
 }
 return true
}
export function expand(s:Garden){
 const cost=expansionPrice(s.capacity)
 if(!cost||s.coins<cost)return false
 s.coins-=cost;s.capacity=s.capacity===8?12:16;return true
}
