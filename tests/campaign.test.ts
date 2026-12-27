import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {pack,unpack} from '../src/apps/game/archive'
import {initialGame} from '../src/apps/progress/settle'
import {save} from '../src/modules/special'
import {castIds} from '../src/core/cast'
import {challenge,point,win} from '../src/apps/game/expedition/river'
import {arrange,teamOf} from '../src/apps/game/expedition/formation'
import {example,simulate} from '../src/modules/battle'

const at=1797997320000
it('lets each of the 70 level-one recruits win the opening fight in their natural row',()=>{
  for (const id of castIds) {
    const book={[id]:{level:1,stars:1,breaks:[]}}
    const input=challenge(1,teamOf(book,arrange(book)),false)
    expect(simulate(input).winner,id).toBe('A')
  }
})

it('completes the chapter with five R heroes and advances the economy only after the guardian',()=>{
  const ids=[62,64,66,68,69]
  const s=initialGame([],1)
  s.party={book:Object.fromEntries(ids.map(id=>[castIds[id],{level:20,stars:1,breaks:[10]}])),
    cursor:{seed:1,normal:0,featured:0},chestSeed:2}
  expect(point(5).enemies[0].health).toBe(1224)
  expect(point(20).enemies[0].health).toBe(1752)
  for(let n=1;n<=20;n++){
    expect(s.maxReachedChapter).toBe(1)
    const input=challenge(n,example(ids,20),false)
    win(s,n,input,at)
    expect(()=>win(s,n,input,at)).toThrow()
  }
  expect(s.wallet).toEqual({gold:3120,xp:4680,ticket_normal:5})
  expect(s.maxReachedChapter).toBe(2)
  expect(()=>point(21)).toThrow()
  const weak=initialGame([],2)
  weak.campaignStage=19
  weak.party={...s.party,book:{[castIds[62]]:{level:1,stars:1,breaks:[]}}}
  const defeat=challenge(20,[...example([62],1),null,null,null,null],false)
  expect(()=>win(weak,20,defeat,at)).toThrow(/Победа/)
  expect(weak.wallet).toEqual({})
  expect(weak.campaignStage).toBe(19)
})

it('commits victory once, checks the live party and replays a mixed forest and campaign archive',async()=>{
  const opts={name:'river',read:()=>null,now:()=>at,seed:()=>48998,win}
  const p=progress(opts),session=await p.load()
  await session.persist(save([],at,{kind:'training',strength:true,pushups:0,squats:0,abs:0}))
  await p.summon('chest_ssr',1)
  const book=p.current.value!.party!.book
  const team=teamOf(book,arrange(book))
  const input=challenge(1,team,true,[{slot:team.findIndex(Boolean),tick:1}])
  await expect(p.victory(2,challenge(2,team,false))).rejects.toThrow()
  await expect(p.victory(1,{...input,seed:0})).rejects.toThrow()
  await expect(p.victory(1,challenge(1,[...example([62],1),null,null,null,null],false))).rejects.toThrow()
  const inflated=structuredClone(input)
  inflated.teams[0].find(u=>u)!.level++
  await expect(p.victory(1,inflated)).rejects.toThrow()
  await p.clearForest()
  const wins=await Promise.all([p.victory(1,input),p.victory(1,input)])
  expect(wins.filter(Boolean)).toHaveLength(1)
  expect((await p.history()).filter(r=>r.source==='Поход')).toHaveLength(1)
  const {copy}=await unpack(await pack(await p.archive()),at)
  p.close()
  const other=progress(opts)
  await other.load()
  expect(other.current.value!.campaignStage).toBe(1)
  expect(await other.victory(1,input)).toBeUndefined()
  other.close()
  copy.current.campaignStage=2
  await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
  copy.current.campaignStage=1
  const op=copy.operations.find(o=>o.signature==='campaign/1/1')!
  if(!Array.isArray(op.result)&&op.result.type==='campaign')op.result.input.teams[1][0]!.health=100
  await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
})
