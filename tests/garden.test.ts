import {it,expect} from 'vitest'
import {initial,advance,plant,buySeed,water,harvest,harvestAll,previewCross,startCross,claimCross,placeDecor,remove,move,expand,night} from '../src/modules/garden'
import {claimExhibition,exhibitionStats,exhibitions} from '../src/modules/garden/exhibitions'
import {variants,label,decorSlots} from '../src/modules/garden/catalog'
import {decode,encode} from '../src/modules/garden/save'
const start=1700000000000
it('has 8 species and 40 unique cultivars',()=>{
 expect(variants).toHaveLength(40);expect(new Set(variants.map(label)).size).toBe(40)
})
it('grows offline, watering once and collecting exactly once',()=>{
 const s=initial(start)
 expect(plant(s,5,0)).toBe(true);expect(plant(s,5,0)).toBe(false)
 expect(water(s,5)).toBe(true);expect(water(s,5)).toBe(false)
 expect(harvest(s,5)).toBe(false)
 advance(s,start+60000)
 const money=s.coins,seeds=s.seeds[0]
 expect(harvest(s,5)).toBe(true);expect(harvest(s,5)).toBe(false)
 expect(s.coins).toBe(money+7);expect(s.seeds[0]).toBe(seeds+1)
 advance(s,start);expect(harvest(s,5)).toBe(false)
 expect(s.discovered[15]).toBe(true)
})
it('shows a deterministic cultivar before breeding and preserves both parents',()=>{
 const s=initial(start),a=s.cells[4],b=s.cells[6]
 expect(previewCross(s,4,6)).toBe(1)
 expect(previewCross(s,4,4)).toBe(null)
 expect(startCross(s,4,6)).toBe(true)
 expect(startCross(s,4,6)).toBe(false);expect(claimCross(s)).toBe(false)
 advance(s,start+25000);expect(claimCross(s)).toBe(true);expect(claimCross(s)).toBe(false)
 expect(s.seeds[1]).toBe(1);expect(s.cells[4]).toEqual(a);expect(s.cells[6]).toEqual(b)
 expect(s.discovered[1]).toBe(false);expect(plant(s,5,1)).toBe(true)
 advance(s,start+120000);expect(s.discovered[1]).toBe(true);expect(night(s)).toBe(true)
})
it('allows progression through all tiers using compatible species',()=>{
 const s=initial(start)
 const put=(slot:number,id:number)=>{s.seeds[id]=1;remove(s,slot);expect(plant(s,slot,id)).toBe(true);advance(s,s.clock+100000)}
 for(let r=0;r<4;r++){
  put(4,r);put(6,5+r)
  expect(previewCross(s,4,6)).toBe(r+1)
  expect(startCross(s,4,6)).toBe(true)
  advance(s,s.clock+100000);expect(claimCross(s)).toBe(true)
 }
 put(4,4);expect(previewCross(s,4,6)).toBe(null)
})
it('expands, buys, moves and removes without duplicating objects',()=>{
 const s=initial(start)
 expect(plant(s,0,0)).toBe(false);expect(expand(s)).toBe(false)
 expect(harvestAll(s)).toBe(3);expect(harvestAll(s)).toBe(0)
 advance(s,start+30000);expect(harvestAll(s)).toBe(3)
 expect(expand(s)).toBe(true);expect(s.capacity).toBe(12)
 const f=s.cells[4];expect(move(s,4,0)).toBe(true);expect(s.cells[0]).toBe(f);expect(move(s,4,1)).toBe(false)
 const c=s.coins;expect(placeDecor(s,4,0)).toBe(false);expect(plant(s,17,0)).toBe(false);expect(placeDecor(s,17,0)).toBe(true);expect(s.coins).toBe(c)
 expect(move(s,17,1)).toBe(false);expect(move(s,0,18)).toBe(false);expect(placeDecor(s,20,0)).toBe(false)
 expect(remove(s,17)).toBe(true);expect(remove(s,17)).toBe(false);expect(s.decorStock[0]).toBe(1)
 expect(buySeed(s,0)).toBe(s.coins>=0&&c>=12)
})
it('rejects corrupt saves and keeps coherent timestamps and queued crosses',()=>{
 const s=initial(start);startCross(s,4,6);expect(decode(encode(s))).toEqual(s)
 for(const bad of [{version:3},{coins:-1},{seeds:[0]},{capacity:9},{cross:{cultivar:50,readyAt:start}},{clock:start-1},{cells:Array(16).fill({kind:'decor',decor:0})},{decor:[1,0,1,null,null,null,null]},{awards:[0,0,0,0,0]}]){
  expect(decode(JSON.stringify({...s,...bad}))).toBe(null)
 }
 expect(decode('broken')).toBe(null)
})
it('restores a breeding job and offline flowering without crediting currency twice',()=>{
 const s=initial(start)
 expect(startCross(s,4,6)).toBe(true)
 expect(plant(s,5,0)).toBe(true)
 const restored=decode(encode(s))!
 advance(restored,start+600000)
 expect(restored.coins).toBe(s.coins)
 expect(claimCross(restored)).toBe(true)
 const second=decode(encode(restored))!
 expect(claimCross(second)).toBe(false)
 expect(harvest(second,5)).toBe(true)
 expect(harvest(decode(encode(second))!,5)).toBe(false)
})
it('migrates v1 furniture to paved slots while preserving every old plant and item',()=>{
 const s=initial(start),{version,decor,awards,...base}=s
 const old={...base,version:1,cells:[...s.cells] as any[]}
 old.cells[5]={kind:'decor',decor:2};old.cells[7]={kind:'decor',decor:0}
 old.cells[9]={kind:'decor',decor:0};old.cells[11]={kind:'decor',decor:1}
 startCross(s,4,6);old.cross=s.cross
 const restored=decode(JSON.stringify(old))!
 expect(restored.version).toBe(2);expect(restored.coins).toBe(s.coins)
 expect(restored.cells).toEqual(s.cells);expect(restored.cross).toEqual(s.cross)
 expect(restored.decor).toEqual([0,0,1,null,2,null,null]);expect(restored.decorStock).toEqual(s.decorStock)
 expect(restored.seeds).toEqual(s.seeds);expect(restored.awards).toEqual(Array(5).fill(false))
 expect(decode(encode(restored))).toEqual(restored)
})
it('preserves even a full old stock when excess furniture does not fit',()=>{
 const {version,decor,awards,...base}=initial(start)
 const s=decode(JSON.stringify({...base,version:1,capacity:16,cells:Array(16).fill({kind:'decor',decor:3}),decorStock:[0,0,0,999]}))!
 expect(s.decor.filter(d=>d===3)).toHaveLength(1);expect(s.decorStock[3]).toBe(1014)
 expect(s.cells.every(c=>c===null)).toBe(true)
 expect(decode(encode(s))).toEqual(s)
})
it('exhibition claims require real blooming diversity and pay once, including after reload',()=>{
 const s=initial(start)
 expect(exhibitions).toHaveLength(s.awards.length)
 expect(claimExhibition(s,0)).toBe(false)
 advance(s,start+30000)
 const money=s.coins;expect(claimExhibition(s,0)).toBe(true)
 expect(s.coins).toBe(money+35);expect(claimExhibition(s,0)).toBe(false)
 expect(claimExhibition(decode(encode(s))!,0)).toBe(false)
 expect(exhibitionStats(s).species).toBe(4);expect(exhibitionStats(s).decor).toBe(2)
 expect(claimExhibition(s,1)).toBe(false)
 expect(placeDecor(s,20,2)).toBe(true)
 expect(exhibitionStats(s).pairs).toBe(0)
 // Two rows contain matching species on mirrored sides.
 expect(plant(s,7,0)).toBe(true);expect(plant(s,11,10)).toBe(true)
 expect(exhibitionStats(s).pairs).toBe(0)
 advance(s,start+90000);expect(exhibitionStats(s).pairs).toBe(2)
 expect(claimExhibition(s,1)).toBe(true)
 expect(claimExhibition(s,1)).toBe(false)
})
it('keeps decoration positions distinct and only allows compatible relocation',()=>{
 const s=initial(start)
 expect(s.decor).toHaveLength(decorSlots.length)
 expect(move(s,16,17)).toBe(true);expect(s.decor[0]).toBe(null);expect(s.decor[1]).toBe(0)
 expect(move(s,17,20)).toBe(false)
 expect(move(s,18,19)).toBe(true);expect(s.decor[3]).toBe(1)
 expect(move(s,4,16)).toBe(false)
 expect(placeDecor(s,16,2)).toBe(false)
})
