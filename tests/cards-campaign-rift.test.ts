import {describe,it,expect} from 'vitest'
import {catalog,campaignStages,campaignChapters,chapterStages,chapterInfo,chapterSelection,stageStatus,normalizeCampaign,mergeCampaign,recordVictory,campaignBattle,emptyCampaign,victoryMessage,dispatch,heroPowerTargets,heroPowers,trainingOpponentSteps,previewRoster,availableCards,handView,startBattle,type Battle,type Command,type Target,type StageId,type Unit} from '../src/modules/cards/index'
import {planFx} from '../src/modules/cards/fx/plan'
import {loadProgress,saveProgress,progressKey} from '../src/apps/cards/progress'
const stage1=chapterStages('order').map(s=>s.id)
const stage2=chapterStages('rift').map(s=>s.id)
const prior={version:1,cleared:stage1} as const
const hero=(side:0|1):Target=>({kind:'hero',side})
const at=(side:0|1,slot:0|1|2|7=0):Target=>({kind:'unit',side,slot})
const unit=(id='cultist',uid=500,extras:Partial<Unit>={}):Unit=>{
 const c=catalog[id];if(c.type!=='unit')throw Error(id)
 return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0,...extras}
}
function act(b:Battle,a:Command){
 const old=structuredClone(b),result=dispatch(catalog,b,a)
 expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason)
 expect(b).toEqual(old);expect(dispatch(catalog,b,a)).toEqual(result);return result.state
}
function setup(i:number){
 const id=stage2[i],p={version:1 as const,cleared:[...stage1,...stage2.slice(0,i)]}
 const b=act(campaignBattle(previewRoster,id,p),{kind:'end',side:0});b.sides[1].mana=10;return b
}
function cast(b:Battle,target:Target){
 return act(b,{kind:'heroPower',side:1,target})
}
describe('V0.13 chapter migration and selection',()=>{
 it('the previous complete v1 save immediately unlocks Chapter II, without resetting Chapter I',()=>{
  expect(campaignChapters.map(c=>c.id)).toEqual(['order','rift','citadel'])
  expect(stage1).toEqual(['novice','huntress','knight','cantor','inquisitor','archon'])
  expect(normalizeCampaign(prior)).toEqual(prior)
  expect(chapterInfo(prior,'order')).toEqual({cleared:6,total:6,locked:false})
  expect(chapterInfo(prior,'rift')).toEqual({cleared:0,total:4,locked:false})
  expect(chapterSelection(prior,'rift')).toBe('alchemist')
  expect(chapterSelection(prior,'order')).toBe('archon')
  expect(stageStatus(prior,'alchemist')).toBe('available')
  expect(stageStatus(prior,'oracle')).toBe('locked')
  expect(victoryMessage('archon')).toContain('Глава I завершена')
  expect(victoryMessage('hierophant')).toContain('Глава II завершена')
 })
 it('does not allow chapter preview, a gap, or a stale old tab to bypass the first chapter',()=>{
  const incomplete={version:1 as const,cleared:stage1.slice(0,5)}
  expect(chapterInfo(incomplete,'rift')).toEqual({cleared:0,total:4,locked:true})
  expect(chapterSelection(incomplete,'rift')).toBe('alchemist')
  expect(()=>campaignBattle(previewRoster,'alchemist',incomplete)).toThrow('Stage locked')
  expect(normalizeCampaign({version:1,cleared:[...incomplete.cleared,...stage2]})).toEqual(incomplete)
  const won={...campaignBattle(previewRoster,'alchemist',prior),winner:0} as Battle
  const advanced=recordVictory(prior,'alchemist',won)
  expect(advanced.cleared).toEqual([...stage1,'alchemist'])
  expect(mergeCampaign(advanced,prior)).toEqual(advanced)
  expect(recordVictory(advanced,'alchemist',won)).toEqual(advanced)
  expect(recordVictory(advanced,'hierophant',won)).toEqual(advanced)
  expect(normalizeCampaign({version:1,cleared:[...stage1,'oracle','hierophant']})).toEqual(prior)
  const data=new Map<string,string>()
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}
  data.set(progressKey(true),JSON.stringify(prior))
  expect(loadProgress(store,progressKey(true))).toEqual(prior)
  expect(saveProgress(store,progressKey(true),advanced)).toEqual(advanced)
  expect(saveProgress(store,progressKey(true),prior)).toEqual(advanced)
  expect(loadProgress(store,progressKey(false))).toEqual(emptyCampaign())
 })
 it('all eight new enemy cards are distinct and not added to the collectible roster',()=>{
  const ids=['order-vial','order-leech','order-stone-idol','order-rune','order-herald','order-infusion','order-thrall','order-offering']
  expect(new Set(ids.map(id=>catalog[id].art)).size).toBe(8)
  const owned=availableCards(catalog,previewRoster)
  for(const id of ids){
   expect(catalog[id].hero).toBeUndefined()
   expect(owned.some(c=>c.id===id)).toBe(false)
   expect(chapterStages('rift').some(s=>s.deck.includes(id))).toBe(true)
  }
  expect(owned.length).toBe(291)
 })
})
describe('Chapter II boss powers work through normal dispatch',()=>{
 it('Alchemist poisons only enemy creatures, caps at 5 and yields green visual cues',()=>{
  const b=setup(0)
  expect(heroPowerTargets(b,1)).toEqual([])
  b.sides[0].board[7]=unit('tiger',501,{poison:4})
  b.sides[1].board[0]=unit('cultist',502)
  expect(heroPowerTargets(b,1)).toEqual([at(0,7)])
  for(const t of [hero(0),at(1),at(0)])expect(dispatch(catalog,b,{kind:'heroPower',side:1,target:t}).ok).toBe(false)
  const cmd={kind:'heroPower',side:1,target:at(0,7)} as const
  const n=act(b,cmd)
  expect(n.sides[0].board[7]?.poison).toBe(5)
  expect(n.sides[1].mana).toBe(8)
  expect(heroPowerTargets(n,1)).toEqual([])
  expect(planFx(catalog,{before:b,after:n,command:cmd}).cues.some(c=>c.kind==='poison'&&c.tint==='grove')).toBe(true)
 })
 it('Oracle summons a real totem in the usual slots; rune buffs only those totems',()=>{
  const b=setup(1)
  let n=cast(b,hero(1))
  expect(n.sides[1].board[0]).toMatchObject({card:'order-stone-idol',attack:0,health:3})
  n.sides[1].board[7]=unit('cultist',520)
  n.sides[1].hand=[{uid:900,card:'order-rune'}]
  n=act(n,{kind:'play',side:1,hand:900})
  expect(n.sides[1].board[0]).toMatchObject({attack:1,health:4})
  expect(n.sides[1].board[1]).toMatchObject({card:'order-stone-idol',attack:1,health:4})
  expect(n.sides[1].board[7]).toMatchObject({attack:1,health:2})
  b.sides[1].board=Array.from({length:8},(_,i)=>unit('order-stone-idol',600+i))
  expect(heroPowerTargets(b,1)).toEqual([])
  expect(dispatch(catalog,b,{kind:'heroPower',side:1,target:hero(1)}).ok).toBe(false)
 })
 it('Weaver draws normally, enhances one hand instance without changing catalogue or enemy hand',()=>{
  const b=setup(2)
  b.sides[1].hand=[{uid:900,card:'order-herald'},{uid:901,card:'order-herald'},{uid:902,card:'order-infusion'}]
  b.sides[1].deck=['order-chain']
  const n=cast(b,hero(1)),enhanced=n.sides[1].hand.filter(h=>h.healthBonus)
  expect(n.sides[1].hand).toHaveLength(4);expect(enhanced).toHaveLength(1)
  expect(handView(catalog,enhanced[0])).toMatchObject({type:'unit',attack:3,health:4})
  expect(catalog['order-herald']).toMatchObject({attack:2,health:2})
  expect(n.sides[0].hand).toEqual(b.sides[0].hand)
  expect(n.events.filter(e=>e.type==='handBuff')).toHaveLength(1)
  expect(n.sides[1].mana).toBe(7)
 })
 it('Hierophant pays a real armored sacrifice, triggers death and deals three damage only to enemies',()=>{
  const b=setup(3)
  expect(heroPowerTargets(b,1)).toEqual([])
  b.sides[1].board[0]=unit('order-thrall',510,{armor:8})
  b.sides[1].board[1]=unit('order-knight',511)
  b.sides[0].board[0]=unit('cultist',512)
  b.sides[0].armor=1
  expect(heroPowerTargets(b,1)).toEqual([at(1),at(1,1)])
  const a={kind:'heroPower',side:1,target:at(1)} as const,n=act(b,a)
  expect(n.sides[0].health).toBe(22);expect(n.sides[0].armor).toBe(0);expect(n.sides[0].board[0]).toBeNull()
  expect(n.sides[1].board[0]?.card).toBe('cultist-echo')
  expect(n.sides[1].board[1]).toEqual(b.sides[1].board[1])
  expect(n.sides[1].grave).toContain('order-thrall')
  expect(n.events.filter(e=>e.type==='sacrifice')).toHaveLength(1)
  expect(planFx(catalog,{before:b,after:n,command:a}).cues.filter(e=>e.kind==='death').length).toBeGreaterThanOrEqual(2)
 })
 it('script chooses least-poisoned enemy and weakest sacrifice; no illegal or nondeterministic moves',()=>{
  const a=setup(0);a.sides[1].turns=2
  a.sides[0].board[0]=unit('tiger',1,{poison:3});a.sides[0].board[1]=unit('tiger',2)
  const poison=trainingOpponentSteps(a,true).find(s=>s.command.kind==='heroPower')
  expect(poison?.command).toMatchObject({kind:'heroPower',target:at(0,1)})
  const h=setup(3);h.sides[1].turns=2
  h.sides[1].board[0]=unit('order-knight',3,{canAttack:false})
  h.sides[1].board[7]=unit('order-thrall',4,{health:1,canAttack:false})
  const steps=trainingOpponentSteps(h,true)
  expect(steps).toEqual(trainingOpponentSteps(h,true))
  expect(steps.find(s=>s.command.kind==='heroPower')?.command).toMatchObject({target:at(1,7)})
  for(const s of steps)expect(dispatch(catalog,s.before,s.command)).toEqual({ok:true,state:s.after})
 })
})
