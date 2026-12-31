import {describe,expect,it} from 'vitest'
import {catalog,campaignStages,campaignBattle,emptyCampaign,mergeCampaign,normalizeCampaign,recordVictory,stageStatus,startBattle,dispatch,heroPowerTargets,heroPowers,previewRoster,trainingOpponentSteps,validateDeck,type Battle,type Command,type Target,type StageId,type Unit,type CampaignProgress} from '../src/modules/cards/index'
import {loadProgress,progressKey,saveProgress} from '../src/apps/cards/progress'
import {planFx} from '../src/modules/cards/fx/plan'
const hero=(side:0|1):Target=>({kind:'hero',side})
const unit=(side:0|1,slot:0|1=0):Target=>({kind:'unit',side,slot})
const act=(b:Battle,a:Command)=>{const r=dispatch(catalog,b,a);if(!r.ok)throw Error(r.reason);return r.state}
const done=(count:number):CampaignProgress=>({version:1,cleared:campaignStages.slice(0,count).map(s=>s.id)})
const won=(b:Battle,winner:Battle['winner']=0):Battle=>({...b,winner})
const powerBattle=(i:number)=>{
 const b=act(campaignBattle(previewRoster,campaignStages[i].id,done(i)),{kind:'end',side:0})
 b.sides[1].mana=10
 return b
}
const troop=(id='cultist',uid=800):Unit=>{const c=catalog[id];if(c.type!=='unit')throw Error(id);return {uid,card:id,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}}
const cast=(b:Battle,target:Target)=>act(b,{kind:'heroPower',side:1,target})
describe('Campaign data and progression',()=>{
 it('thirteen ordered stages have unique powers, art, seeds and valid, longer decks',()=>{
  expect(campaignStages).toHaveLength(13)
  for(const key of ['id','power','art','seed'] as const)expect(new Set(campaignStages.map(s=>s[key])).size).toBe(13)
  for(const [i,s] of campaignStages.entries()){
   expect(s.deck.every(id=>!!catalog[id])).toBe(true)
   expect(heroPowers[s.power]).toBeDefined()
   if(i){expect(s.health).toBeGreaterThan(campaignStages[i-1].health);expect(s.deck.length).toBeGreaterThan(campaignStages[i-1].deck.length)}
   const b=campaignBattle(previewRoster,s.id,done(i),'ssr23',false,true)
   expect(b.sides[0].health).toBe(24);expect(b.sides[1].health).toBe(s.health);expect(b.sides[1].armor).toBe(s.armor)
   expect(b.sides[1].power).toBe(s.power)
   const player=[...b.sides[0].hand.map(h=>h.card),...b.sides[0].deck]
   expect(validateDeck(catalog,previewRoster,player)).toBeNull()
   expect(b).toEqual(campaignBattle(previewRoster,s.id,done(i),'ssr23',false,true))
  }
 })
 it('locks all subsequent stages; rejects empty collection and direct locked start',()=>{
  expect(stageStatus(emptyCampaign(),'novice')).toBe('available')
  expect(stageStatus(emptyCampaign(),'huntress')).toBe('locked')
  expect(()=>campaignBattle(previewRoster,'archon',emptyCampaign())).toThrow('Stage locked')
  expect(()=>campaignBattle([],'novice',emptyCampaign())).toThrow('Empty deck')
 })
 it('advances only on victory; replay, defeat, draw, incomplete and skipped fights do not advance it',()=>{
  const b=campaignBattle(previewRoster,'novice',emptyCampaign()),initial=emptyCampaign()
  for(const v of [null,1,'draw'] as const)expect(recordVictory(initial,'novice',won(b,v))).toEqual(initial)
  expect(recordVictory(initial,'archon',won(b))).toEqual(initial)
  const next=recordVictory(initial,'novice',won(b))
  expect(next).toEqual(done(1));expect(initial).toEqual(emptyCampaign())
  expect(recordVictory(next,'novice',won(b))).toEqual(next)
  expect(stageStatus(next,'novice')).toBe('cleared');expect(stageStatus(next,'huntress')).toBe('available')
  expect(campaignBattle(previewRoster,'novice',next).sides[1].health).toBe(18)
  let all=next
  for(const s of campaignStages.slice(1))all=recordVictory(all,s.id,won(campaignBattle(previewRoster,s.id,all)))
  expect(all).toEqual(done(13));expect(campaignStages.every(s=>stageStatus(all,s.id)==='cleared')).toBe(true)
 })
 it('sanitizes unsupported, out-of-order, duplicated, and malformed progress',()=>{
  for(const v of [null,{},[],{version:2,cleared:['novice']},{version:1,cleared:'novice'}])expect(normalizeCampaign(v)).toEqual(done(0))
  expect(normalizeCampaign({version:1,cleared:['novice','novice','archon','bogus']})).toEqual(done(1))
  expect(mergeCampaign(done(5),done(2))).toEqual(done(5))
  expect(mergeCampaign(done(2),done(5))).toEqual(done(5))
 })
 it('persists chapter progress independently of collection, settings and demo; handles stale tabs and blocked storage',()=>{
  const data=new Map<string,string>(),store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)}}
  const demo=progressKey(true),game=progressKey(false)
  expect(demo).not.toBe(game)
  expect(saveProgress(store,demo,done(2))).toEqual(done(2))
  expect(loadProgress(store,demo)).toEqual(done(2))
  expect(loadProgress(store,game)).toEqual(done(0))
  expect(saveProgress(store,demo,done(1))).toEqual(done(2))
  data.set(game,'not json');expect(loadProgress(store,game)).toEqual(done(0))
  expect(saveProgress({getItem:()=>null,setItem:()=>{throw Error('quota')}},game,done(1))).toBeNull()
 })
 it('supports unequal hero health, immutable start armor and rejects malformed starting values',()=>{
  const d=[Array(5).fill('cultist'),Array(5).fill('cultist')] as const
  const armor=[1,3] as const
  const b=startBattle(catalog,d,{health:[24,36],armor})
  expect(b.sides.map(x=>[x.health,x.maxHealth,x.armor])).toEqual([[24,24,1],[36,36,3]])
  expect(()=>startBattle(catalog,d,{health:[24,0]})).toThrow('Invalid health')
  expect(()=>startBattle(catalog,d,{armor:[0,-1]})).toThrow('Invalid armor')
 })
})
describe('Boss powers use the same legal targets, commands, resolution and effects as players',()=>{
 it('huntress can only target units and freeze or damage frozen units',()=>{
  const b=powerBattle(1);expect(heroPowerTargets(b,1)).toEqual([])
  b.sides[0].board[0]=troop()
  expect(heroPowerTargets(b,1)).toEqual([unit(0)])
  expect(dispatch(catalog,b,{kind:'heroPower',side:1,target:hero(0)}).ok).toBe(false)
  const n=cast(b,unit(0));expect(n.sides[0].board[0]?.frozenUntil).toBeGreaterThan(0)
  expect(n.sides[1].mana).toBe(8);expect(heroPowerTargets(n,1)).toEqual([])
  b.sides[0].board[0]!.frozenUntil=2
  expect(cast(b,unit(0)).sides[0].board[0]).toBeNull()
 })
 it('knight only grants itself armor, once per turn; cue is armor gain',()=>{
  const b=powerBattle(2),a:Command={kind:'heroPower',side:1,target:hero(1)}
  expect(heroPowerTargets(b,1)).toEqual([hero(1)])
  const n=act(b,a);expect(n.sides[1].armor).toBe(5)
  expect(n.events.some(e=>e.type==='armor')).toBe(true)
  expect(planFx(catalog,{before:b,after:n,command:a}).cues.some(e=>e.kind==='buff'&&e.armor===3)).toBe(true)
 })
 it('cantor summons one 1/1 cultist only when a free slot exists',()=>{
  const b=powerBattle(3);const n=cast(b,hero(1))
  expect(n.sides[1].board[0]).toMatchObject({card:'cultist-echo',attack:1,health:1})
  b.sides[1].board=Array.from({length:8},(_,i)=>troop('cultist',900+i))
  expect(heroPowerTargets(b,1)).toEqual([]);expect(dispatch(catalog,b,{kind:'heroPower',side:1,target:hero(1)}).ok).toBe(false)
 })
 it('inquisitor deals two damage and respects armor',()=>{
  const b=powerBattle(4);b.sides[0].armor=1
  const n=cast(b,hero(0));expect(n.sides[0].health).toBe(23);expect(n.sides[0].armor).toBe(0)
 })
 it('archon strikes every enemy only, with simultaneous deaths and a distinct effect',()=>{
  const b=powerBattle(5);b.sides[0].board[0]=troop();b.sides[0].board[1]=troop('cultist',801);b.sides[1].board[0]=troop('cultist',802)
  const a:Command={kind:'heroPower',side:1,target:hero(0)},n=act(b,a)
  expect(n.sides[0].health).toBe(22);expect(n.sides[0].board.slice(0,2)).toEqual([null,null])
  expect(n.sides[1].board[0]?.health).toBe(2);expect(n.sides[1].mana).toBe(6)
  const fx=planFx(catalog,{before:b,after:n,command:a});expect(fx.cues.filter(e=>e.kind==='impact')).toHaveLength(3)
 })
 it('the scripted campaign never uses invalid commands, deterministically spends mana, and ends turns',()=>{
  for(let i=0;i<campaignStages.length;i++){
   const b=powerBattle(i);b.sides[0].board[0]=troop();b.sides[1].turns=2
   const steps=trainingOpponentSteps(b,true)
   expect(steps).toEqual(trainingOpponentSteps(b,true))
   for(const s of steps)expect(dispatch(catalog,s.before,s.command)).toEqual({ok:true,state:s.after})
   expect(steps.at(-1)?.after.active).toBe(0)
  }
 })
})
describe('V0.18 Citadel chapter',()=>{
 it('a complete V0.17 save opens the Citadel without resetting the prior ten victories',()=>{
  const prior=done(10)
  expect(normalizeCampaign(prior)).toEqual(prior)
  expect(stageStatus(prior,'sentinel')).toBe('available')
  expect(stageStatus(prior,'priestess')).toBe('locked')
  expect(()=>campaignBattle(previewRoster,'sentinel',done(9))).toThrow('Stage locked')
  const advanced=recordVictory(prior,'sentinel',won(campaignBattle(previewRoster,'sentinel',prior)))
  expect(advanced).toEqual(done(11))
  expect(stageStatus(advanced,'priestess')).toBe('available')
  expect(mergeCampaign(prior,advanced)).toEqual(advanced)
 })
 it('Sentinel armor affects his own hero and troops only, with no combat special case',()=>{
  const b=powerBattle(10);b.sides[0].board[0]=troop();b.sides[1].board[1]=troop('cultist',801)
  const n=cast(b,hero(1))
  expect(n.sides[1].armor).toBe(6);expect(n.sides[1].board[1]?.armor).toBe(1)
  expect(n.sides[0].board[0]?.armor).toBe(0);expect(n.sides[1].mana).toBe(7)
  expect(heroPowerTargets(n,1)).toEqual([])
 })
 it('Priestess restores health and summons up to free slots, does not overflow the board',()=>{
  const b=powerBattle(11);b.sides[1].health=40
  b.sides[1].board=Array.from({length:8},(_,i)=>i===7?null:troop('cultist',800+i))
  const n=cast(b,hero(1))
  expect(n.sides[1].board[7]?.card).toBe('cultist-echo')
  expect(n.sides[1].board.filter(Boolean)).toHaveLength(8)
  expect(n.sides[1].health).toBe(42);expect(n.sides[1].mana).toBe(7)
  b.sides[1].board[7]=troop('cultist',807)
  expect(heroPowerTargets(b,1)).toEqual([])
 })
 it('Sovereign collapse hits both enemy rows, not allies, respects one use and ordinary cost',()=>{
  const b=powerBattle(12);b.sides[0].board[0]=troop();b.sides[0].board[7]=troop('cultist',801)
  b.sides[1].board[0]=troop('cultist',802)
  const before=structuredClone(b),cmd={kind:'heroPower',side:1,target:hero(0)} as const
  const n=act(b,cmd)
  expect(b).toEqual(before);expect(n.sides[0].board.every(v=>v===null)).toBe(true)
  expect(n.sides[0].health).toBe(23);expect(n.sides[1].board[0]).toEqual(before.sides[1].board[0])
  expect(n.sides[1].mana).toBe(5);expect(heroPowerTargets(n,1)).toEqual([])
  expect(planFx(catalog,{before:b,after:n,command:cmd}).cues.some(c=>c.kind==='death')).toBe(true)
 })
})
