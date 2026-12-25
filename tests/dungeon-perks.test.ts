import {it,expect} from 'vitest'
import {advance,begin,cast,choose,draft,resolveWave,tick} from '../src/modules/dungeon/battle'
import {bonuses,catalog,offers,raise,value,type Ranks} from '../src/modules/dungeon/perks'
const match=(kind:number,n=3)=>({before:Array.from({length:n},(_,id)=>({kind,id})),removed:Array.from({length:n},(_,id)=>id)})
it('all entries have stable unique IDs and three working ranks',()=>{
 expect(new Set(catalog.map(p=>p.id)).size).toBe(67)
 for(const p of catalog){
  let r:Ranks={}
  for(let i=0;i<3;i++){
   r=raise(r,p.id)
   expect(value(r,p.id)).toBe(p.values[i])
   if(p.id.startsWith('w')){
    const count=[0,0,0,0,0,0]
    count[Number(p.id[1])%6]=4
    expect(bonuses(r,count,2)[p.kind]).toBe(p.values[i])
   }
  }
  expect(raise(r,p.id)).toBe(r)
 }
})
it('draft is deterministic and excludes maxed and locked entries',()=>{
 for(let seed=0;seed<120;seed++){
  const r={w00:1,leech:3}
  const picks=offers(r,seed,0)
  expect(picks).toEqual(offers(r,seed,0))
  expect(new Set(picks.map(p=>p.id)).size).toBe(3)
  expect(picks[0].id).toBe('w00')
  expect(picks.every(p=>p.from===0&&p.id!=='leech')).toBe(true)
 }
})
it('requires exactly one choice after the fifth floor',()=>{
 const s={...begin(4,'tiger'),enemy:0}
 expect(advance(s)).toBe(s)
 const list=draft(s)
 expect(choose(s,'unknown')).toBe(s)
 const win=choose(s,list[1].id)
 expect(choose(win,list[2].id)).toBe(win)
 expect(advance(win)).toMatchObject({hero:'tiger',round:5,perks:{[list[1].id]:1}})
 expect(draft({...s,round:99})).toEqual([])
 expect(draft({...s,hp:0})).toEqual([])
})
it('never changes heroine across ten accelerated drafts or leaks perks on restart',()=>{
 for(const id of ['tiger','cel'] as const){
  let s=begin(0,id,197,true)
  for(let i=0;i<10;i++){
   const cards=draft(s,!i)
   expect(cards.length).toBe(3)
   s=choose(s,cards[0].id,!i)
   if(i)s=advance(s)
   expect(s.hero).toBe(id)
   expect(s.round).toBe(i)
   expect(Object.values(s.perks).reduce((a,b)=>a!+b!,0)).toBe(i+1)
   s={...s,enemy:0,add:0}
  }
  expect(begin(0,id).perks).toEqual({})
 }
})
it('lifesteal overflows into armor and shield bash without recursion',()=>{
 const s={...begin(0,'cel'),perks:{leech:3,overflow:3,bash:3}}
 expect(resolveWave(s,match(0))).toMatchObject({armor:5,hp:100,enemy:19})
 expect(resolveWave({...s,hp:90},match(0))).toMatchObject({armor:0,hp:95,enemy:24})
})
it('handles armor cap, block charge, refund and healing once per ultimate',()=>{
 const s={...begin(6,'tiger'),hp:62,armor:29,charge:8,perks:{fort:1,block:2,refund:2,renew:3}}
 const wave=resolveWave(s,match(1,6))
 expect(wave.armor).toBe(40)
 const charged=tick(wave,4800)
 expect(charged.charge).toBe(10)
 expect(cast(charged)).toMatchObject({charge:3,hp:84,enemy:48})
})
it('combines loot, low health, entry bonuses and chain thresholds',()=>{
 const s={...begin(6),hp:30,perks:{mine:2,forge:3,blood:2,start:2,rest:2,w70:1,w60:1}}
 expect(resolveWave(s,match(5))).toMatchObject({gold:6,ore:9})
 expect(resolveWave(s,match(3))).toMatchObject({gold:9,ore:9})
 expect(resolveWave(s,match(0,4),2).enemy).toBe(58)
 expect(advance({...s,enemy:0})).toMatchObject({armor:12,hp:40})
})
