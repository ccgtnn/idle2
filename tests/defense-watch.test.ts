import {it,expect} from 'vitest'
import {Watch,defenders,readMastery,spare,record,learn,watchWaves,passive} from '../src/modules/defense'
import {collection} from '../src/apps/game/defense/collection'
const full=collection([],true)
it('binds all portraits, caps copies and never grants album entries in game',()=>{
 expect(full).toHaveLength(70)
 expect(full.filter(h=>!!h.image)).toHaveLength(70)
 expect(full.filter(h=>h.skill>=0).map(h=>h.skill).sort()).toEqual([0,1,2,3,4,5])
 expect(full.filter(h=>passive(h.i))).toHaveLength(21)
 expect(collection([])).toEqual([])
 const owned=collection([{id:'cat',name:'Мира',copies:1,stars:1,skill:0}])
 expect(owned.map(h=>h.name)).toEqual(['Мира'])
 const w=new Watch(owned,readMastery())
 expect(w.place(0,1)).toBe(false)
 expect(w.place(0,0)).toBe(true)
 expect(w.place(1,0)).toBe(false)
 expect(w.view.gold).toBe(145)
 w.sell(0);w.sell(0)
 expect(w.view.gold).toBe(183)
})
it('starts only with attack, honors 5+2 and excludes debug progress',()=>{
 const w=new Watch(full,readMastery(),0,true,30)
 expect(w.place(0,8)).toBe(true)
 expect(w.launch()).toBe(false)
 expect(w.place(1,0)).toBe(true)
 for(const side of [0,1,0,1,0,0,0])expect(w.improve(1,side)).toBe(true)
 expect(w.improve(1,1)).toBe(false)
 expect(w.launch()).toBe(true)
 w.view.phase='won'
 expect(record(readMastery(),w)).toBe(false)
 expect(()=>new Watch(full,readMastery(),0,false,10)).toThrow()
})
it('allows 18 points, no repeats and rejects invalid allocations',()=>{
 const m=readMastery()
 for(const mode of [0,1] as const){
  const w=new Watch(full,m,mode)
  w.view.phase='won'
  expect(record(m,w)).toBe(true)
  expect(record(m,w)).toBe(false)
 }
 expect(spare(m)).toBe(18)
 expect(learn(m,1)).toBe(false)
 for(const i of [0,0,1])expect(learn(m,i)).toBe(true)
 expect(spare(readMastery(m))).toBe(15)
 expect(readMastery({...m,ranks:Array(9).fill(3)}).ranks).toEqual(Array(9).fill(0))
})
it('cycles every defender on each boss wave with both specializations',()=>{
 expect(watchWaves).toHaveLength(30)
 for(const wave of [10,20,30])for(const h of full)for(const side of [0,1]){
  const w=new Watch(full,readMastery(),0,true,wave)
  expect(w.place(2,h.i)).toBe(true)
  if(passive(h.i))w.place(0,0)
  for(let i=0;i<5;i++)expect(w.improve(2,side)).toBe(true)
  expect(w.launch()).toBe(true)
  let boss=0
  for(let t=0;t<3500&&w.view.phase==='fight';t++){
   w.step()
   const q=w.view.enemies.find(e=>e.brood)
   if(q)boss=q.elite??6
  }
  expect(boss).toBe(wave===10?3:wave===20?5:6)
  expect(['won','lost','ready']).toContain(w.view.phase)
  expect(w.world.units[2]?.damage).toBeGreaterThanOrEqual(0)
 }
},90000)
it('clears 30 without SSR with a developed tree',()=>{
 const w=new Watch(full.filter(h=>!defenders[h.i].key.startsWith('SSR')),readMastery({best:[22,0],ranks:[3,0,0,3,2,3,0,0,0]}))
 const ids=[10,40,20,14,21,26,10,20,14,40],pads=[0,2,1,3,4,5,6,7,8,9]
 for(let i=1;i<=30;i++){
  for(const p of pads)w.place(p,ids[p])
  if(i>=3)for(const p of pads){
   const h=w.world.units[p]
   if(h&&h.l[0]<5)w.improve(p,0)
   else if(h&&i>=10&&h.l[1]<2)w.improve(p,1)
  }
  expect(w.launch()).toBe(true)
  for(let t=0;t<3500&&w.view.phase==='fight';t++)w.step()
 }
 expect(w.view.phase).toBe('won')
},20000)
