import {writeQueue} from './queue'
import {useRelic,relicKey,type RelicReceipt} from './relic'
import type {RelicAction} from '../../core/relics'
import {smith,smithKey,type SmithAction,type SmithReceipt} from './forge'
import {claimStarter,starterId,starterKey,type StarterReceipt} from './starter'
import {routeKey,chooseDestination,type Choice,type RouteReceipt,campaignKey,type CampaignReceipt,type CampaignWin} from './campaign'
import {completed,lastStage} from '../../core/territories'
import {meet,meetingKey,type MeetingReceipt} from './meeting'
import type {Answer} from '../../modules/bonds'
import {train,trainingKey,type Quantity,type Training} from './training'
import type {Id} from '../../modules/heroes'
import {recruit,signature,type Source,type Recruitment} from './recruit'
import {readHistoryPage,type PageQuery} from './ledger-page'
import {entries} from "./history"
import {manage,houseKey,type Command,type HouseReceipt} from './house'
import {shallowRef} from 'vue'
import {calendarDate} from '../../core/time'
import {decode,encode,journal,type Session} from '../../modules/special/ui'
import type {Diary} from '../../modules/special'
import {restart,readOperations,commit,migrate,openProgress,readCurrent,snapshot} from './storage'
import {initialGame,newRun,settle,validateGame,type Game,type Receipt} from './settle'
import {balance} from '../../modules/economy/earned'

type Options={win?:CampaignWin,name:string,read:()=>string|null,now:()=>number,seed:()=>number,chapter?:()=>number}
export function progress({name,read,now,seed,chapter,win}:Options){
 const current=shallowRef<Game>()
 const reward=shallowRef<Receipt[]>([])
 const warning=shallowRef('')
 let db:IDBDatabase|undefined
 const {enqueue:schedule,idle}=writeQueue()
 // Revisions may advance in the queue, but a write belongs to the run that requested it.
 function enqueue<T>(work:()=>Promise<T>){
  const generation=current.value?.generation
  return schedule(()=>{
   if(current.value?.generation!==generation)throw Error('Игра начата заново. Обновите страницу.')
   return work()
  })
 }
 let closed=false
 const stamp=(s:Game)=>s.generation?{generation:s.generation,revision:s.revision}:{revision:s.revision}
 const today=()=>calendarDate(now())
 const message=(e:unknown)=>e instanceof Error&&!(e instanceof DOMException)?e.message:'Ошибка хранилища. Скачайте копию в истории.'
 // A receipt replay can refresh the game without refreshing the open diary editor.
 let diaryBase:{rows:Diary,lastId:number}
 function acceptDiary(s:Game){
  diaryBase={rows:s.rows,lastId:s.limits.lastId}
  current.value=s
  return diaryBase
 }
 async function start(replacement?:Diary){
  db??=await openProgress(name)
  const state=await migrate(db,read,raw=>{
   const rows=replacement??(raw===null?[]:decode(raw,today()))
   if(encode(decode(encode(rows),today()))!==encode(rows))throw Error('Не удалось проверить копию дневника')
   const game=initialGame(rows,seed())
   if(replacement)game.revision++
   return game
  },s=>validateGame(s,today()))
  if(state.frozen)throw Error('Сохранение остановлено для отката')
  if(replacement&&encode(state.rows)!==encode(replacement))throw Error('Другая вкладка уже восстановила данные')
  acceptDiary(state)
 }
 async function write(rows:Diary,restore:boolean,at:number,id:string,level:number){
  const s=current.value!
  if(s.limits.lastId!==diaryBase.lastId||s.rows!==diaryBase.rows&&encode(s.rows)!==encode(diaryBase.rows))
   throw Error('Другая вкладка изменила дневник. Загрузите актуальные записи в «Истории».')
  // Bind operation keys to the whole request without copying personal text into the log.
  const bytes=new TextEncoder().encode(JSON.stringify([rows,restore,at,level]))
  const signature=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('.')
  const committed=await commit<Game,Receipt[]>(db!,read,{id,...stamp(s),signature},
   state=>settle(state,{rows,restore,at,id,chapter:level}))
  acceptDiary(committed.state)
  if(!committed.replay&&committed.result.length)reward.value=committed.result
 }
 function persist(next:Diary,restore=false){
  const at=now(),level=chapter?.()??balance.startChapter
  const serialized=encode(next)
  return enqueue(async()=>{
   const rows=decode(serialized,calendarDate(at))
   if(!current.value){
    if(!restore)throw Error(warning.value||'Восстановите дневник')
    await start(rows)
   }else await write(rows,restore,at,crypto.randomUUID(),level)
   warning.value=''
   return ''
  }).catch(e=>warning.value=message(e))
 }
 function perform<R>(id:string,signature:string,apply:(game:Game)=>R){
  const origin=current.value&&stamp(current.value)
  return enqueue(async()=>{
   if(!db||closed||!origin)throw Error('Сохранение недоступно')
   const outcome=await commit<Game,R>(db,read,{id,...origin,signature},apply)
   current.value=outcome.state
   return outcome.result
  })
 }
 function building(kind:Command,hero?:Id){
  const at=Math.floor(now()),id=crypto.randomUUID(),expected=current.value?.house?.level
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   const signature=houseKey(kind,at,hero)
   const outcome=await commit<Game,HouseReceipt>(db,read,{id,...stamp(current.value),signature},s=>{
    if(s.house?.level!==expected)throw Error('Уровень дома изменился')
    return manage(s,kind,at,hero)
   })
   current.value=outcome.state
   return outcome.result
  })
 }
 function reset(){
  const expected=current.value
  return enqueue(async()=>{
   if(!db||!expected||closed)throw Error('Сохранение недоступно')
   current.value=await restart(db,read,expected,s=>{
    validateGame(s,today())
    const next=newRun(s,seed())
    validateGame(next,today())
    return next
   })
   reward.value=[]
   warning.value=''
  })
 }
 function starter(){
  const at=Math.floor(now())
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   const op={id:starterId,signature:starterKey,...stamp(current.value)}
   const outcome=await commit<Game,StarterReceipt>(db,read,op,s=>claimStarter(s,at))
   current.value=outcome.state
   return outcome.result
  })
 }
 function summon(source:Source,count:number){
  const expected=current.value
  const at=Math.floor(now()),id=crypto.randomUUID()
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   if(current.value!==expected)throw Error('Прогресс изменился. Проверьте остаток и гарант перед призывом.')
   const op={id,...stamp(current.value),signature:signature(source,count,at)}
   const outcome=await commit<Game,Recruitment>(db,read,op,s=>recruit(s,source,count,at,s.rates.seed))
   current.value=outcome.state
   return outcome.result
  })
 }
 function smithing(action:SmithAction){
  const at=Math.floor(now()),id=crypto.randomUUID(),expected=current.value
  const request=structuredClone(action)
  return enqueue(async()=>{
   if(!db||!expected||closed)throw Error('Сохранение недоступно')
   if(current.value!==expected)throw Error('Прогресс изменился. Проверьте заказ.')
   const op={id,...stamp(expected),signature:smithKey(request,at)}
   const outcome=await commit<Game,SmithReceipt>(db,read,op,s=>smith(s,request,at))
   current.value=outcome.state
   return outcome.result
  })
 }
 function relic(hero:Id,kind:RelicAction){
  const at=Math.floor(now()),id=crypto.randomUUID(),expected=current.value
  return enqueue(async()=>{
   if(!db||!expected||closed)throw Error('Сохранение недоступно')
   if(current.value!==expected)throw Error('Прогресс изменился. Проверьте артефакт.')
   const op={id,...stamp(expected),signature:relicKey(hero,kind,at)}
   const outcome=await commit<Game,RelicReceipt>(db,read,op,s=>useRelic(s,hero,kind,at))
   current.value=outcome.state
   return outcome.result
  })
 }
 function improve(hero:Id,quantity:Quantity=1){
  const at=Math.floor(now()),id=crypto.randomUUID(),revision=current.value?.revision
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   if(revision!==current.value.revision)throw Error('Прогресс изменился. Проверьте цену.')
   const chapter=current.value.maxReachedChapter
   const op={id,...stamp(current.value),signature:trainingKey(hero,chapter,at,quantity)}
   const outcome=await commit<Game,Training>(db,read,op,s=>train(s,hero,s.maxReachedChapter,at,quantity))
   current.value=outcome.state
   return outcome.result
  })
 }
 function answer(choice:Answer){
  const at=Math.floor(now()),id=crypto.randomUUID()
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   const op={id,...stamp(current.value),signature:meetingKey(choice,at)}
   const result=await commit<Game,MeetingReceipt>(db,read,op,s=>meet(s,choice,at))
   current.value=result.state
  })
 }
 function reload(){
  return schedule(async()=>{
   try{
    const state=await readCurrent<Game>(db!,read)
    validateGame(state,today())
    const diary=acceptDiary(state)
    reward.value=[]
    warning.value=''
    return diary
   }catch(e){
    warning.value=message(e)
    throw Error(warning.value)
   }
  })
 }
 async function load():Promise<Session>{
  try{
   await start()
   if(closed)db?.close()
   const s=current.value!
   return {rows:s.rows,lastId:s.limits.lastId,blocked:false,future:false,original:null,persist,reload}
  }catch(e){
   warning.value=message(e)
   const fallback=journal(today(),{read,write:()=>false})
   // A late v1 writer must never replace the migrated state, even after a reload.
   if(db){
    try{
     const saved=(await snapshot<Game>(db)).current
     validateGame(saved,today())
     current.value=saved
    }catch{ /* no readable game snapshot */ }
   }
   if(current.value){
    let original:string|null=null
    try{original=read()}catch{ /* legacy storage may be unavailable */ }
    return {...fallback,rows:current.value.rows,original,blocked:true,notice:warning.value,persist:()=>warning.value}
   }
   return {...fallback,notice:warning.value,persist}
  }
 }
 // Count actual summons, including duplicates converted into shards.
 async function defenseCopies(){
  await idle()
  if(!db||!current.value)throw Error('Коллекция недоступна')
  const counts:Partial<Record<Id,number>>={}
  const ops=await readOperations<{result?:Recruitment}>(db,current.value.revision,current.value.generation,'recruit')
  for(const {result} of ops)if(result?.type==='recruit'){
   for(const hit of result.results)counts[hit.id]=(counts[hit.id]??0)+1
  }
  return counts
 }
 function victory(stage:number,input:CampaignReceipt['input']){
  const copy=structuredClone(input),at=Math.floor(now()),id=crypto.randomUUID()
  return enqueue(async()=>{
   if(!db||!current.value||closed||!win)throw Error('Сохранение недоступно')
   if(stage<=(current.value.campaignStage??0))return
   const op={id,signature:campaignKey(stage),...stamp(current.value)}
   const outcome=await commit<Game,CampaignReceipt>(db,read,op,s=>win(s,stage,copy,at))
   current.value=outcome.state
   return outcome.result
  })
 }
 async function campaignTeams(){
  await idle()
  if(!db||!current.value||closed)throw Error('Журнал недоступен')
  const teams:Record<number,number[]>={}
  const ops=await readOperations<{result?:CampaignReceipt}>(db,current.value.revision,current.value.generation,'campaign')
  for(const {result:r} of ops)if(r?.type==='campaign'&&r.stage%5===0)
   teams[r.stage]=r.input.teams[0].flatMap(u=>u?[u.id]:[])
  return teams
 }
 function setDestination(destination:Choice){
  const id=crypto.randomUUID()
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   const op={id,signature:routeKey(destination),...stamp(current.value)}
   const outcome=await commit<Game,RouteReceipt>(db,read,op,s=>chooseDestination(s,destination))
   current.value=outcome.state
  })
 }
 function clearForest(stage=1){
  return enqueue(async()=>{
   if(!db||!current.value||closed)throw Error('Сохранение недоступно')
   if(!Number.isInteger(stage)||stage<1||stage>lastStage)throw Error('Неизвестный этап')
   if(stage<=completed(current.value))return
   const op={id:stage===1?'defense-forest-v1':'defense-stage-'+stage,...stamp(current.value),signature:'defense/forest/'+stage}
   const outcome=await commit<Game,{type:'forest'}>(db,read,op,s=>{
    if(stage!==completed(s)+1)throw Error('Этап закрыт')
    s.forestCleared=true
    s.forestStage=stage
    return {type:'forest'}
   })
   current.value=outcome.state
  })
 }
 async function archive(){
  await idle()
  const copy=await snapshot<Game>(db!)
  const text=JSON.stringify(copy)
  const parsed=JSON.parse(text)
  validateGame(parsed.current,today())
  if(encode(parsed.current.rows)!==encode(copy.current.rows)||parsed.operations.length!==copy.operations.length)
   throw Error('Проверка копии не прошла')
  return text
 }
 async function history(){
  await idle()
  if(!db||!current.value)throw Error("Хранилище недоступно")
  return entries(await readOperations(db,current.value.revision,current.value.generation))
 }
 // A page belongs to the snapshot shown on screen. A new snapshot restarts the list.
 async function historyPage(query:PageQuery){
  if(!db||!current.value||closed)throw Error('Журнал недоступен')
  return readHistoryPage(db,current.value,query)
 }
 function close(){closed=true;db?.close()}
 return {perform,relic,smithing,reset,starter,victory,campaignTeams,setDestination,defenseCopies,clearForest,current,reward,warning,load,archive,close,building,history,historyPage,summon,improve,answer}
}
export type Progress=ReturnType<typeof progress>
