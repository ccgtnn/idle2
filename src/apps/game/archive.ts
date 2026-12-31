import {useRelic,relicKey,type RelicReceipt} from '../progress/relic'
import {smith,smithInfo,smithKey,type SmithReceipt,type Forge} from '../progress/forge'
import {claimStarter,starterId,starterKey,type StarterReceipt,type StarterState} from '../progress/starter'
import {win} from './expedition/river'
import {chooseDestination,routeKey,type Journey,type RouteReceipt,campaignKey,type CampaignReceipt} from '../progress/campaign'
import {lastStage} from '../../core/territories'
import {dungeonKey,dungeonOperation,type DungeonReceipt} from './dungeon'
import {readFrame} from './descent'
import {meet,meetingKey,type MeetingReceipt} from '../progress/meeting'
import {train,trainingKey,type Training} from '../progress/training'
import {recruit,signature,type Party,type Recruitment} from '../progress/recruit'
import {manage,houseKey,type Holding,type HouseReceipt} from '../progress/house'
import {day,calendarDate} from '../../core/time'
import {facts,identities,identify,validEntryId} from '../../modules/special'
import {encode,importDiary} from '../../modules/special/ui'
import {quote,balance,type RateState} from '../../modules/economy/earned'
import {credit,type Wallet} from '../../modules/inventory/wallet'
import {validateGame,type Game,type Receipt} from '../progress/settle'
import type {Operation} from '../progress/storage'

type Copy={backup:{source:string|null,completed:true,importSource?:string|null},current:Game,operations:(Operation&{result:DungeonReceipt|RelicReceipt|SmithReceipt|StarterReceipt|CampaignReceipt|RouteReceipt|{type:"forest"}|Receipt[]|HouseReceipt|Recruitment|Training|MeetingReceipt})[]}
function check(ok:unknown):asserts ok{
 if(!ok)throw Error('Копия повреждена или несовместима')
}
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0
const record=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
async function checksum(data:string){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
export async function pack(text:string){
 return JSON.stringify({format:'idle2-game',version:1,sha256:await checksum(text),payload:text})
}
function verifyKey(key:string,n:number,last:number){
 const [kind,id,...more]=key.split('/')
 check(!more.length&&natural(n)&&n>0&&Object.hasOwn(balance.rates,kind))
 if(['task','sleep','excellent'].includes(kind)){
  check(validEntryId(+id)&&+id<=last&&String(+id)===id&&n<=(kind==='task'?3:1))
 }else check(/^\d{4}-\d\d-\d\d$/.test(id)&&(kind!=='strength'||n===1))
}
function verifyHistory({current:s,operations}:Copy){
 const seen=new Set<string>(),paid:Record<string,number>={}
 let revision=s.revision-operations.length
 check(revision===0||revision===1)
 const holding:Holding&StarterState&Journey&{dungeon?:Game["dungeon"],forge?:Forge,party?:Party,meeting?:Game['meeting'],maxReachedChapter:number}={wallet:{},maxReachedChapter:1}
 let forest=0
 let recent:Receipt[]=[]
 const rates:RateState={seed:1,reps:{},carry:{}}
 for(const op of [...operations].sort((a,b)=>a.revision-b.revision)){
  check(op.revision===revision++&&typeof op.id==='string'&&!seen.has(op.id))
  seen.add(op.id)
  if(!Array.isArray(op.result)&&op.result?.type==='starter'){
   check(op.id===starterId&&op.signature===starterKey&&same(claimStarter(holding,op.result.at),op.result))
   continue
  }
  if(!Array.isArray(op.result)&&op.result?.type==='forest'){
   forest++
   check(forest<=lastStage&&op.id===(forest===1?'defense-forest-v1':'defense-stage-'+forest)&&op.signature==='defense/forest/'+forest)
   continue
  }
  check(/^[a-f0-9-]{36}$/i.test(op.id))
  if(!Array.isArray(op.result)){
   const r=op.result
   if(r?.type==='relic'){
    check(r.version===1&&op.signature===relicKey(r.hero,r.kind,r.at)&&same(useRelic(holding,r.hero,r.kind,r.at),r))
    continue
   }
   if(r?.type==='smith'){
    check(r.version===1&&op.signature===smithKey(r.action,r.at)&&same(smith(holding,r.action,r.at),{...r,info:smithInfo(r.info)}))
    continue
   }
   if(r?.type==='route'){
    check(op.signature===routeKey(r.destination)&&same(chooseDestination(holding,r.destination),r))
    continue
   }
   if(r?.type==='campaign'){
    check(r.version===1&&op.signature===campaignKey(r.stage))
    check(same(win(holding,r.stage,r.input,r.at),r))
    continue
   }
   if(r?.type==='dungeon'){
    check(op.signature===dungeonKey(r.request,r.at))
    check(same(dungeonOperation(holding,r.request,r.at,op.id),r))
    continue
   }
   if(r?.type==='meeting'){
    check(op.signature===meetingKey(r.answer,r.at))
    check(same(meet(holding,r.answer,r.at),r))
    continue
   }
   if(r?.type==='train'){
    const q=r.version===2?r.quantity:1
    check(r.chapter<=s.maxReachedChapter&&op.signature===trainingKey(r.id,r.chapter,r.at,q))
    check(same(train(holding,r.id,r.chapter,r.at,q),r))
    continue
   }
   if(r?.type==='recruit'){
    check(op.signature===signature(r.source,r.count,r.at))
    check(r.version===1||r.version===2||r.version===3)
    check(same(recruit(holding,r.source,r.count,r.at,r.before,r.version),r))
    continue
   }
   check(r?.type==='house'&&op.signature===houseKey(r.kind,r.at,r.hero))
   check(same(manage(holding,r.kind,r.at,r.hero),r))
   continue
  }
  check(typeof op.signature==='string'&&/^(\d{1,3}\.){31}\d{1,3}$/.test(op.signature)&&Array.isArray(op.result))
  for(const r of op.result){
   check(r.operation===op.id&&r.revision===revision&&r.rate===balance.version&&r.chapter<=s.maxReachedChapter)
   check(Number.isFinite(r.at)&&day(r.at)===r.day&&r.key.split('/')[0]===r.kind)
   verifyKey(r.key,r.units,s.limits.lastId)
   check(r.from>=(paid[r.key]??0)&&r.from<=Math.max(paid[r.key]??0,s.limits.baseline[r.key]??0))
   paid[r.key]=r.units
   // Reconstruct fixed grants and threshold counts, never reroll a stored prize.
   const grant=quote(rates,r,r.chapter)
   check(r.duration===grant.duration&&Array.isArray(r.rolls)&&r.rolls.length===grant.rolls.length)
   for(const key of Object.keys(balance.loot))delete grant.amounts[key as keyof typeof balance.loot]
   for(const id of r.rolls){
    if(id===null)continue
    check(typeof id==='string'&&Object.hasOwn(balance.loot,id))
    grant.amounts[id]=(grant.amounts[id]??0)+1
   }
   check(same(grant.amounts,r.amounts))
   holding.wallet=credit(holding.wallet,r.amounts)
  }
  recent=[...op.result,...recent].slice(0,60)
 }
 check(same(holding.forge,s.forge))
 check(holding.starterClaimed===s.starterClaimed)
 check(holding.destination===s.destination&&holding.assault===s.assault)
 check(holding.campaignStage===s.campaignStage&&holding.maxReachedChapter===s.maxReachedChapter)
 check(forest===(s.forestStage??(s.forestCleared?1:0)))
 if(s.dungeon?.resume!==undefined){check(!!s.dungeon.key);readFrame(s,s.dungeon.resume)}
 check(same(holding.dungeon,s.dungeon&&{...s.dungeon,resume:undefined,localSlot:undefined}))
 check(same(holding.meeting,s.meeting))
 check(same(holding.party,s.party)&&same(holding.house,s.house)&&same(holding.wallet,s.wallet)&&same(recent,s.recent)&&same(paid,s.limits.paid))
 check(same(rates.reps,s.rates.reps)&&same(rates.carry,s.rates.carry))
}
export async function unpack(text:string,now:number){
 const file=JSON.parse(text)
 const legacy=!('format' in file)&&!('payload' in file)
 if(!legacy){
  check(file.format==='idle2-game'&&file.version===1&&typeof file.payload==='string')
  if(await checksum(file.payload)!==file.sha256)throw Error('Контрольная сумма не совпала')
 }
 const copy:Copy=legacy?file:JSON.parse(file.payload)
 const {current:s,backup,operations}=copy
 check(backup.completed===true&&(backup.source===null||typeof backup.source==='string')&&Array.isArray(operations))
 check(s.version===2&&s.migrated===true&&s.frozen===false&&natural(s.revision))
 check(natural(s.rates.seed)&&s.rates.seed<=0xffffffff&&record(s.wallet))
 validateGame(s,calendarDate(now))
 s.rows=importDiary(encode(s.rows),now)
 const l=s.limits
 for(const map of [l.paid,l.baseline]){
  check(record(map))
  for(const [key,n] of Object.entries(map))verifyKey(key,n,l.lastId)
 }
 verifyHistory(copy)
 if(!l.ids){l.ids=identities();identify(l.ids,s.rows)}
 const {aliases,tasks,nights}=l.ids
 for(const map of [aliases,tasks,nights])check(record(map))
 const valid=(id:number)=>validEntryId(id)&&id<=l.lastId
 for(const [id,key] of Object.entries(aliases))check(valid(+id)&&valid(key)&&aliases[key]===key)
 for(const [id,t] of Object.entries(tasks))check(valid(+id)&&typeof t.title==='string'&&typeof t.date==='string')
 const nightIds=new Set<number>()
 for(const [date,id] of Object.entries(nights)){
  check(/^\d{4}-\d\d-\d\d$/.test(date)&&valid(id))
  nightIds.add(id)
 }
 const normalized=structuredClone(l.ids)
 identify(normalized,s.rows)
 check(same(normalized,l.ids))
 for(const f of facts(s.rows,balance.excellent,aliases))check(f.units<=Math.max(l.baseline[f.key]??0,l.paid[f.key]??0))
 for(const key of [...Object.keys(l.paid),...Object.keys(l.baseline)]){
  const [kind,id]=key.split('/')
  if(kind==='sleep'||kind==='excellent')check(nightIds.has(+id))
  if(kind==='task')check(Object.hasOwn(tasks,id))
 }
 return {copy,legacy}
}
