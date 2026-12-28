import 'fake-indexeddb/auto'
import {expect,it} from 'vitest'
import {progress} from '../src/apps/progress/session'
import {pack,unpack} from '../src/apps/game/archive'
import {initialGame} from '../src/apps/progress/settle'
import {save} from '../src/modules/special'
import {castIds} from '../src/core/cast'
import {challenge,point,win} from '../src/apps/game/expedition/river'
import {plan} from '../src/apps/progress/training'
import type {Item} from '../src/modules/inventory/wallet'
import {sceneAt,chapters} from '../src/apps/game/expedition/story'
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
  expect(point(21)).toMatchObject({chapter:2,local:1})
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

it('keeps the two chapter boundaries, first-clear tables and enemy bonuses independent',()=>{
  for(const n of [0,201,1.5,NaN])expect(()=>point(n)).toThrow()
  for(let local=1;local<=20;local++){
    const a=point(local),b=point(local+20)
    expect([a.chapter,a.local,b.chapter,b.local]).toEqual([1,local,2,local])
    expect(a.kind).toBe(b.kind)
    expect(b.amounts).toEqual({...a.amounts,...(local%5===0?{essence:400}:{})})
    expect(!!sceneAt(b.n,[])).toBe(local%5===0)
    expect(b.enemies.every((e,i)=>e.health===Math.round(e.power*(i===0?1+b.bonus/100:1)))).toBe(true)
  }
  expect(point(21).enemies[0].power).toBe(1000)
  expect(point(40).enemies[0].health).toBe(1752)
})
it('allows an all-R lineup at level ten to finish both chapters without a breakthrough',()=>{
  const slots=['r02','r07','r05','r06','r08'] as const
  const book=Object.fromEntries(slots.map(k=>[k,{level:10,stars:3,breaks:[]}]))
  const team=teamOf(book,[...slots])
  for(let n=1;n<=40;n++)expect(simulate(challenge(n,team,false)).winner,'stage '+n).toBe('A')
})
it('resumes at chapter two, replays both chapters and rejects altered milestone grants',async()=>{
  const opts={name:'workshops',read:()=>null,now:()=>at,seed:()=>4055616904,win}
  let p=progress(opts)
  await p.load()
  await p.starter()
  await p.summon('normal',10)
  await p.summon('normal',10)
  const slots=arrange(p.current.value!.party!.book)
  for(const id of slots)if(id)await p.improve(id,'max')
  const team=teamOf(p.current.value!.party!.book,slots)
  for(let n=1;n<=40;n++){
    if(n===21){
      const old=await unpack(await pack(await p.archive()),at)
      expect(old.copy.current).toMatchObject({campaignStage:20,maxReachedChapter:2})
      p.close()
      p=progress(opts)
      await p.load()
      expect(p.current.value).toEqual(old.copy.current)
      await expect(p.victory(22,challenge(22,team,false))).rejects.toThrow()
      await expect(p.victory(21,challenge(1,team,false))).rejects.toThrow()
    }
    const input=challenge(n,team,false)
    await p.victory(n,input)
    expect(await p.victory(n,input)).toBeUndefined()
    expect(p.current.value!.maxReachedChapter).toBe(1+Math.floor(n/20))
  }
  const history=(await p.history()).filter(r=>r.source==='Поход')
  expect(history).toHaveLength(40)
  expect(history.map(h=>h.title)).toContain('Глава 2 · Этап 1')
  const {copy}=await unpack(await pack(await p.archive()),at)
  expect(copy.current.wallet).toMatchObject({essence:1600,ticket_normal:10,gold:6900,xp:9985})
  expect(copy.current).toMatchObject({campaignStage:40,maxReachedChapter:3})
  const op=copy.operations.find(o=>o.signature==='campaign/1/25')!
  if(!Array.isArray(op.result)&&op.result.type==='campaign')op.result.amounts.essence=401
  await expect(unpack(await pack(JSON.stringify(copy)),at)).rejects.toThrow()
  p.close()
},15000)

it('tells the story every five wins and only gives a line to a present heroine',()=>{
  expect(chapters).toHaveLength(10)
  for(let n=1;n<=200;n++){
    const stage=point(n)
    expect(stage.names).toHaveLength(stage.enemies.length)
    expect(stage.names.every(Boolean)).toBe(true)
    const scene=sceneAt(n,[])
    expect(!!scene).toBe(n%5===0)
    if(!scene)continue
    expect(scene.speaker).toBeUndefined()
    const original=chapters[stage.chapter-1].scenes[stage.local/5-1]
    expect(scene.text).toBe(original.text)
    if(original.speaker)expect(sceneAt(n,[castIds.indexOf(original.speaker)])).toEqual(original)
  }
})

it('saves a single route after the final victory and preserves first-clear teams',async()=>{
  let now=at
  const opts={name:'tower',read:()=>null,now:()=>now,seed:()=>2654435761,win}
  const p=progress(opts)
  const session=await p.load()
  await p.starter()
  await p.summon('normal',10)
  await p.summon('normal',10)
  const slots=arrange(p.current.value!.party!.book)
  for(const id of slots)if(id)await p.improve(id,'max')
  const first=teamOf(p.current.value!.party!.book,slots)
  for(let n=1;n<=200;n++){
    if(n===199)await expect(p.setDestination('coast')).rejects.toThrow()
    if(n%20===1){
      for(let day=0;day<7;day++){
        now+=86400000
        const rows=save(p.current.value!.rows,now,{kind:'training',strength:true,pushups:25,squats:0,abs:0})
        expect(await session.persist(rows)).toBe('')
      }
    }
    for(;;){
      const {party,wallet,maxReachedChapter}=p.current.value!
      const book=party!.book
      const id=slots.filter(x=>x!==null).sort((a,b)=>book[a]!.level-book[b]!.level).find(x=>{
        const step=plan(x,book[x]!,maxReachedChapter)
        return step&&Object.entries(step.cost).every(([key,value])=>(wallet[key as Item]??0)>=value)
      })
      if(!id)break
      await p.improve(id)
    }
    const team=teamOf(p.current.value!.party!.book,slots)
    expect(simulate(challenge(n,team,false)).winner,'stage '+n+' '+team.map(t=>t?.level)).toBe('A')
    await p.victory(n,challenge(n,team,false))
  }
  const wallet=p.current.value!.wallet
  await p.setDestination('coast')
  await expect(p.setDestination('mountains')).rejects.toThrow()
  const {copy}=await unpack(await pack(await p.archive()),now)
  expect(copy.current).toMatchObject({campaignStage:200,destination:'coast',wallet})
  copy.current.destination='mountains'
  await expect(unpack(await pack(JSON.stringify(copy)),now)).rejects.toThrow()
  p.close()
  const again=progress(opts)
  await again.load()
  const teams=await again.campaignTeams()
  expect(Object.keys(teams)).toHaveLength(40)
  expect(teams[5]).toEqual(first.flatMap(t=>t?[t.id]:[]))
  expect(again.current.value!.destination).toBe('coast')
  await again.reset()
  expect(again.current.value?.destination).toBeUndefined()
  expect(await again.campaignTeams()).toEqual({})
  again.close()
},30000)
