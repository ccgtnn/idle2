import {validateForge,type Forge} from './forge'
import {type Journey,validateJourney,chapterOf,lastCampaignStage} from './campaign'
import type {StarterState} from './starter'
import {lastStage} from '../../core/territories'
import type {Encounter} from '../../modules/bonds'
import {validateMeeting} from './meeting'
import {validateParty,type Party} from './recruit'
import {validateHouse,type Building} from "./house"
import {identify,identities,type Diary,type Fact} from '../../modules/special'
import {decode,encode} from '../../modules/special/ui'
import {balance,quote,type RateState} from '../../modules/economy/earned'
import {credit} from '../../modules/inventory/wallet'
import {day} from '../../core/time'
import {advance,emptyLimits,type Limits} from './limits'
import type {Snapshot} from './storage'

export type Receipt=Fact&ReturnType<typeof quote>&{
 from:number,at:number,day:string,chapter:number,rate:string,operation:string,revision:number
}
export type Game=Snapshot&StarterState&Journey&{
  dungeon?:{base:string,key:string,awardDay:string,awards:number[],resume?:string,localSlot?:string},forge?:Forge,forestCleared?:true,forestStage?:number,meeting?:Encounter,party?:Party,house?:Building,rows:Diary,limits:Limits,maxReachedChapter:number,rates:RateState,recent:Receipt[]
}
export function initialGame(rows:Diary,seed:number):Game{
 const limits=emptyLimits()
 advance(limits,rows,balance.excellent,true)
 return {version:2,migrated:true,revision:0,frozen:false,rows,limits,maxReachedChapter:balance.startChapter,
  rates:{seed,carry:{},reps:{}},wallet:{},recent:[]}
}
export function newRun(previous:Game,seed:number):Game{
 const next=initialGame([],seed)
 next.rows=previous.rows
 // Keep identities and high-water marks, even for deleted or edited entries.
 const {paid,baseline,...ids}=previous.limits
 const carried={...baseline}
 for(const [key,n] of Object.entries(paid))carried[key]=Math.max(carried[key]??0,n)
 next.limits={...ids,baseline:carried,paid:{}}
 return next
}
export function validateGame(s:Game,today:string){
 decode(encode(s.rows),today)
 if(s.generation!==undefined&&(typeof s.generation!=='string'||!/^[a-f0-9-]{36}$/i.test(s.generation)))throw Error('Повреждён идентификатор игры')
 if(s.starterClaimed!==undefined&&s.starterClaimed!==true)throw Error('Повреждена запись стартового подарка')
 if(s.forestCleared!==undefined&&s.forestCleared!==true)throw Error('Повреждён прогресс обороны')
 if(s.forestStage!==undefined&&(!s.forestCleared||!Number.isInteger(s.forestStage)||s.forestStage<1||s.forestStage>lastStage))
  throw Error('Повреждён этап обороны')
 if(s.campaignStage!==undefined&&(!Number.isInteger(s.campaignStage)||s.campaignStage<1||s.campaignStage>lastCampaignStage||
    !s.party||s.maxReachedChapter<chapterOf(s.campaignStage+1)))throw Error('Повреждён прогресс похода')
 validateJourney(s)
 validateParty(s.party)
 validateForge(s)
 validateMeeting(s)
 validateHouse(s.house,s.party)
 credit({},s.wallet)
 if(!Array.isArray(s.recent)||!s.limits?.paid||!s.limits.baseline||!s.rates?.carry||!s.rates.reps||
  !Number.isSafeInteger(s.limits.lastId)||s.limits.lastId<(s.rows.at(-1)?.id??0)||
  !Number.isSafeInteger(s.rates.seed)||!Number.isSafeInteger(s.maxReachedChapter)||s.maxReachedChapter<1)
  throw Error('Не удалось проверить прогресс')
}
export type Update={rows:Diary,restore:boolean,at:number,id:string,chapter:number}
// Only app code joins personal rows with economic facts. No personal text in receipts.
export function settle(s:Game,update:Update){
 const {rows,at,restore,id}=update
 // Bootstrap saves from before identities were stored, before replacing their rows.
 if(!s.limits.ids){
  s.limits.ids=identities()
  identify(s.limits.ids,s.rows)
  const nights=new Set(Object.values(s.limits.ids.nights))
  for(const key of [...Object.keys(s.limits.baseline),...Object.keys(s.limits.paid)]){
   const [kind,id]=key.split('/')
   if((kind==='sleep'||kind==='excellent')&&!nights.has(+id))
    throw Error('В старом сохранении нет даты оплаченного сна. Нужна сверка копий.')
  }
 }
 const existing=new Map(s.rows.map(r=>[r.id,r]))
 for(const r of rows){
  const old=existing.get(r.id)
  if(old&&(r.kind!==old.kind||(restore&&r.kind==='task'&&old.kind==='task'&&(r.date!==old.date||r.title!==old.title))))
   throw Error('Совпали номера разных записей. Сверьте копии дневника.')
  if(!restore&&!old&&r.kind!=='training'&&r.id<=s.limits.lastId)throw Error('Номер уже использован')
 }
 s.maxReachedChapter=Math.max(s.maxReachedChapter,update.chapter)
 const due=advance(s.limits,rows,balance.excellent,restore)
 const receipts:Receipt[]=[]
 for(const fact of due){
  const grant=quote(s.rates,fact,s.maxReachedChapter)
  s.wallet=credit(s.wallet,grant.amounts)
  receipts.push({...fact,...grant,at,operation:id,revision:s.revision+1,day:day(at),chapter:s.maxReachedChapter,rate:balance.version})
 }
 s.recent=[...receipts,...s.recent].slice(0,60)
 s.rows=rows
 return receipts
}
