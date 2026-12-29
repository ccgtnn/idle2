import {describe,it,expect} from 'vitest'
import * as api from '../src/modules/farm'
import {scenarioIds,scenarios,startScenario,emptyCampaign,settleScenario,unlocked,scenarioProgress,medalFor,type ScenarioId} from '../src/modules/farm/campaign'
import {encodeCampaign,decodeCampaign,campaignKey} from '../src/modules/farm/campaign-save'
import {farmDesk} from '../src/modules/farm/farm-desk'
import {snapshotSlot} from '../src/core/browser-snapshot'
const prefs={muted:true,wheat:false,paused:false}
function policy(s:api.Farm,id:ScenarioId){
 if(s.enemy)while(s.enemy)api.catchTap(s)
 if(s.cage)api.storeCage(s)
 for(const d of [...s.drops])api.collect(s,d.id)
 if(!s.water&&!s.refill)api.refill(s)
 for(const a of s.animals)if(!a.satiety&&!a.food&&s.grass.length<s.animals.length)api.plant(s,a.x,a.y,false)
 const load=(items:api.Item[],reserve:api.Basket={})=>{
  if(s.trip)return
  const cargo:api.Basket={};let available=api.stat(s,'cart')
  for(const k of items){const n=Math.min(Math.max(0,(s.stock[k]??0)-(reserve[k]??0)),Math.floor(available/api.space(k)));if(n){cargo[k]=n;available-=n*api.space(k)}}
  if(api.slots(cargo))api.ship(s,cargo)
 }
 function sow(){
  if(s.wheat.length<4&&api.used(s)<api.stat(s,'store')-4)
   api.plant(s,44+(Math.floor(s.tick/10)%4)*6,47+(Math.floor(s.tick/40)%3)*6,true)
 }
 if(id==='market'){sow();if(!s.trip){const goods=api.bestLoad(s);if(api.slots(goods))api.ship(s,goods)}}
 if(id==='dairy'){
  if((s.crafted.cheese??0)<4&&api.planRecipe(s,api.recipes.cheese).ready)api.craft(s,'cheese')
  if((s.stock.cheese??0)>0)load(['cheese'])
  else if(api.used(s)>api.stat(s,'store')*.6)load(['egg','twins','nectar','amber','fox','bear'])
 }
 if(id==='bakery'){
  sow()
  if(!s.jobs.mill&&api.planRecipe(s,api.recipes.flour).ready)api.craft(s,'flour')
  if(!s.jobs.oven&&api.planRecipe(s,api.recipes.bread).ready)api.craft(s,'bread')
  if(s.stock.bread)load(['bread'])
  else if(api.used(s)>api.stat(s,'store')*.75)load(['twins','nectar','amber','fox','bear'])
 }
 if(id==='guard'){load(['fox','bear','egg','twins']);if(!s.armed&&!s.enemy&&s.money>=8)api.arm(s)}
 if(id==='guild'){
  if(!s.guild.active&&!s.guild.receipts.length)expect(api.startContract(s,'inn')).toBe('')
  if(s.guild.active){
   const plan=api.guildProductionPlan(s)
   if(plan.raw.wheat)sow()
   for(const key of Object.keys(plan.batches)){
    const r=api.recipes[key]
    if(api.hasFreeStation(s,r.site)&&api.planRecipe(s,r).ready)api.craft(s,key)
   }
   if(!s.trip&&api.slots(api.guildCargo(s)))api.shipContract(s)
   else if(!s.trip&&api.used(s)>api.stat(s,'store')*.75)load([...api.goods].reverse(),plan.required)
  }
 }
}
describe('separate campaign',()=>{
 it('all five missions can be completed with actual farming, production, catching and delivery commands',()=>{
  const state=emptyCampaign()
  for(const id of scenarioIds){
   expect(unlocked(state,id)).toBe(true)
   const run=state.run=startScenario(id,prefs),s=run.data.farm
   expect(decodeCampaign(encodeCampaign(state)).ok).toBe(true)
   while(!run.result&&s.tick<scenarios[id].limit){
    if(s.tick%10===0)policy(s,id)
    const before=s.animals.length
    api.step(s);settleScenario(state,before)
    if(s.tick%97===0)expect(decodeCampaign(encodeCampaign(state)).ok).toBe(true)
    expect(api.used(s)).toBeLessThanOrEqual(api.stat(s,'store'))
   }
   console.log('Campaign',id,s.tick/10,run.result,'goals',scenarioProgress(id,s).goals)
   expect(run.result?.kind).toBe('won')
   expect(state.records[id]?.medal).toBe(medalFor(id,s.tick))
   expect(decodeCampaign(encodeCampaign(state)).ok).toBe(true)
  }
  expect(Object.keys(state.records)).toHaveLength(5)
 })
 it('scores deadlines, starvation and immutable best medals; validates campaign receipts',()=>{
  const state=emptyCampaign(),run=state.run=startScenario('market',prefs),f=run.data.farm
  expect(unlocked(state,'dairy')).toBe(false)
  f.tick=scenarios.market.gold;f.revenue=180;f.campaign=false
  expect(settleScenario(state,2)).toEqual({kind:'won',tick:f.tick,medal:'gold'})
  expect(unlocked(state,'dairy')).toBe(true)
  expect(settleScenario(state,2)).toBeNull()
  const slower=state.run=startScenario('market',prefs)
  slower.data.farm.tick=scenarios.market.silver;slower.data.farm.revenue=180
  expect(settleScenario(state,2)?.kind).toBe('won')
  expect(state.records.market?.medal).toBe('gold')
  state.run=startScenario('guard',prefs) // locked unless previous stages completed
  expect(decodeCampaign(encodeCampaign(state)).ok).toBe(false)
  state.run=startScenario('market',prefs);state.run.data.farm.tick=450;state.run.data.farm.animals.pop()
  expect(settleScenario(state,2)?.kind).toBe('lost')
  state.run=startScenario('dairy',prefs);state.run.data.farm.tick=scenarios.dairy.limit
  expect(settleScenario(state,2)?.kind).toBe('timeout')
  const invalid=JSON.parse(encodeCampaign(state));invalid.records.market.medal='bronze'
  expect(decodeCampaign(JSON.stringify(invalid)).ok).toBe(false)
  expect(api.decodeSave(encodeCampaign(state)).ok).toBe(false)
 })
 it('never overwrites the free farm with campaign resources, including in-memory mode and reloads',()=>{
  const data=new Map<string,string>(),storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}
  const desk=farmDesk(snapshotSlot(storage,api.saveKey),snapshotSlot(storage,campaignKey)),main=api.initial()
  main.money=123
  desk.persist(main,{...prefs,paused:true})
  const before=data.get(api.saveKey)
  const run=desk.enter('market',prefs)!
  run.farm.money=999
  desk.persist(run.farm,prefs)
  expect(data.get(api.saveKey)).toBe(before)
  expect(desk.leave()?.farm.money).toBe(123)
  const reopened=farmDesk(snapshotSlot(storage,api.saveKey),snapshotSlot(storage,campaignKey))
  expect(reopened.free.restored?.farm.money).toBe(123)
  expect(reopened.enter(null,prefs)?.farm.money).toBe(999)
  expect(reopened.enter('guild',prefs)).toBeUndefined()
  expect(reopened.importCampaign(api.encodeSave(main,prefs))).toBe(false)
  const memory=farmDesk(snapshotSlot(null,api.saveKey),snapshotSlot(null,campaignKey))
  memory.persist(main,prefs);memory.enter('market',prefs);expect(memory.leave()?.farm.money).toBe(123)
 })
})
