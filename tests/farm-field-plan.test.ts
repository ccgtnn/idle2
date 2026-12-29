import {describe,it,expect} from 'vitest'
import {initial,step,encodeSave,decodeSave,plant} from '../src/modules/farm'
import {fieldQuote,plantBatch} from '../src/modules/farm/field-plan'
import {plotLimit,tendField} from '../src/modules/farm/field-crops'
import {fieldHint} from '../src/modules/farm/feedback'
import {settleCalendar} from '../src/modules/farm/calendar'
import {advanceHarvest} from '../src/modules/farm/harvest'

describe('well and quick planting',()=>{
 it('charges the displayed amount and restores the actual crop, including sunny growth',()=>{
  const s=initial()
  s.season.active='sun';s.season.until=100;s.water=2
  const row=fieldQuote(s,'wheat')
  expect(row).toMatchObject({count:2,cost:2})
  expect(plantBatch(s,'wheat',row)).toBe('')
  expect(s.water).toBe(0)
  expect(s.wheat.map(w=>w.ready)).toEqual([40,40])
  const loaded=decodeSave(encodeSave(s,{wheat:false,muted:true,paused:false}))
  if(!loaded.ok)throw Error('invalid sowing save')
  const f=loaded.data.farm
  for(let i=0;i<40;i++)step(f)
  expect(f.wheat).toHaveLength(0)
  expect(f.drops.filter(d=>d.item==='wheat')).toHaveLength(2)
 })
 it('never spends a changed quote and honors the free third watering with an empty well',()=>{
  const s=initial()
  s.levels.well=6;s.paths.well={iv:'b',vii:'b'}
  s.season.active='rain'
  const free=fieldQuote(s,'wheat')
  expect(free).toMatchObject({count:3,cost:0})
  s.season.active=null
  const before=structuredClone(s)
  expect(plantBatch(s,'wheat',free)).toMatch(/изменились/)
  expect(s).toEqual(before)
  const normal=fieldQuote(s,'wheat')
  expect(normal).toMatchObject({count:3,cost:2})
  expect(plantBatch(s,'wheat',normal)).toBe('')
  expect([s.waterings,s.water]).toEqual([3,3])
  s.water=0;s.waterings=5
  expect(fieldHint(s,'',0,false)).not.toMatch(/колодец/)
  const last=fieldQuote(s,'wheat')
  expect(last).toMatchObject({count:1,cost:0})
  expect(plantBatch(s,'wheat',last)).toBe('')
  expect(s.waterings).toBe(6)
  expect(fieldQuote(s,'wheat').reason).toBe('Нет воды')
 })
 it('does not overfeed, overlap, feed a fleeing animal or assign a meal instantly',()=>{
  const s=initial()
  expect(fieldQuote(s,'grass').count).toBe(0)
  s.grass=[];s.animals[0].mood='flee'
  expect(fieldQuote(s,'grass').count).toBe(1)
  s.animals[0].mood='rest'
  const [a,b]=s.animals
  b.x=a.x;b.y=a.y
  const pair=fieldQuote(s,'grass')
  expect(pair.count).toBe(2)
  expect(plantBatch(s,'grass',pair)).toBe('')
  expect(a.satiety+b.satiety).toBe(0)
  expect(s.water).toBe(3)
  const [x,y]=s.grass
  expect(Math.hypot(x.x-y.x,(x.y-y.y)*1.8)).toBeGreaterThanOrEqual(6)
  expect(fieldQuote(s,'grass').count).toBe(0)
  expect(plantBatch(s,'grass',pair)).toBeTruthy()
  expect(s.water).toBe(3)
 })
 it('caps by remaining room without billing blocked plots or counting rain toward the perk',()=>{
  const s=initial()
  s.season.active='rain';s.water=0;s.waterings=2
  while(s.grass.length<plotLimit-1)expect(plant(s,45,65,false)).toBe('')
  const q=fieldQuote(s,'wheat')
  expect(q.count).toBe(1)
  expect(plantBatch(s,'wheat',q)).toBe('')
  expect(plantBatch(s,'wheat',q)).toBe('Поле заполнено')
  expect([s.water,s.waterings]).toEqual([0,2])
 })
 it('gives irrigation first use of water before automatic sowing',()=>{
  const s=initial()
  s.grass=[];s.water=2;s.tick=10
  s.levels.well=9;s.paths.well={iv:'a',vii:'a'};s.masteries.well='b'
  s.irrigation=true;s.autoSow=true
  tendField(s)
  expect([s.grass.length,s.wheat.length,s.water]).toEqual([1,0,1])
 })
 it('harvests a later sunny row before an older row and preserves the tenth-product bonus',()=>{
  const s=initial()
  s.harvest=9;plant(s,48,47,true);s.tick=10;s.season.active='sun';plant(s,64,47,true)
  s.tick=50;advanceHarvest(s)
  expect(s.wheat.map(w=>w.x)).toEqual([48])
  expect(s.drops.map(d=>d.item)).toEqual(['egg','wheat','amber'])
  s.tick=80;advanceHarvest(s)
  expect(s.wheat).toHaveLength(0);expect(s.harvest).toBe(11)
 })
 it('skips unrelated counters on an unfinished spring tick',()=>{
  const s=initial()
  const fail=()=>{throw Error('read unrelated stock')}
  s.crafted=new Proxy({},{get:fail})
  s.sold=new Proxy({},{get:fail})
  expect(settleCalendar(s)).toBeUndefined()
 })
})
