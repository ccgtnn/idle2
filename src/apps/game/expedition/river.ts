import {equipped} from '../../../modules/heroes'
// Campaign v1. Keep the enemies and rewards stable for saved victories.
import { castIds } from '../../../core/cast'
import { simulate, type Input, type Team, version } from '../../../modules/battle'
import { credit, type Wallet } from '../../../modules/inventory/wallet'
import { regions } from './regions'
import { chapters } from './story'
import { seaStage } from './sea'
import { firstActEnd, lastCampaignStage, type Journey, chapterOf, chapterSize, withinChapter, type CampaignState, type CampaignReceipt } from '../../progress/campaign'

export const kind = (n:number) => n%chapterSize===0 ? 'Босс' : n%5===0 ? 'Элита' : 'Бой'
export function prize(n:number):Wallet {
  const x=n%chapterSize===0?4:n%5===0?2:1
  return {gold:120*x,xp:180*x,...(chapterOf(n)>=2 && n%5===0 ? {essence:400} : {}),
    ...(withinChapter(n)===1||n%5===0 ? {ticket_normal:1} : {})}
}
export function point(n:number,journey:Journey={}) {
  if(!Number.isInteger(n)||n<1||n>lastCampaignStage)throw Error('Неизвестный этап')
  const chapter=chapterOf(n),local=withinChapter(n)
  const region=regions[chapter-1]
  const {title,ids,foes,chapterName}=n>firstActEnd ? seaStage(n,journey) : {
    title:region.stages[local-1][0],ids:region.stages[local-1][1],
    foes:region.names,chapterName:chapters[chapter-1].name,
  }
  const level=chapter===1?1+Math.floor((local-1)/5):chapter===2?(local<=10?5:6):chapter+4
  const power=n===1?700:n===2?800:1000+(local-1)*5
  const bonus=local===chapterSize?60:local%5===0?20:0
  const enemies=ids.map((id,i)=>({
    id, level, stars:1, power,
    health:Math.round(power*(i===0 ? 1+bonus/100 : 1)),
  }))
  const names=ids.map(id=>foes[id-70])
  return {n,chapter,local,chapterName,names,bonus,
    title,enemies,level,kind:kind(n),amounts:prize(n)}
}
export function challenge(n:number, team:Team, manual:boolean, commands:Input['commands']=[],journey:Journey={}):Input {
  return {version,teams:[team,point(n,journey).enemies],manual,commands,seed:Math.imul(n+709,2654435761)>>>0}
}
export function win(state:CampaignState,n:number,input:Input,at:number):CampaignReceipt {
  if(n!==(state.campaignStage??0)+1||!Number.isSafeInteger(at)||at<0)throw Error('Этап недоступен')
  const team=input.teams[0]
  if(team.length!==5||input.commands.length>4500)throw Error('Некорректная запись боя')
  const expected=challenge(n,team.map(u=>{
    if(!u)return null
    const hero=state.party?.book[castIds[u.id]]
    if(!hero)throw Error('Героиня недоступна')
    const gear=equipped(state.forge?.items,castIds[u.id])
    return {id:u.id,level:hero.level,stars:hero.stars,...(gear?{gear}:{}),...(hero.relic==='equipped'?{relic:1 as const}:{})}
  }),input.manual,input.commands,state)
  if(JSON.stringify(expected)!==JSON.stringify(input)||simulate(expected).winner!=='A')
    throw Error('Победа не подтверждена')
  const amounts=prize(n)
  state.wallet=credit(state.wallet,amounts)
  state.campaignStage=n
  if(n%chapterSize===0)state.maxReachedChapter=Math.max(chapterOf(n+1),state.maxReachedChapter)
  return {type:'campaign',version:1,stage:n,input:expected,at,amounts}
}

export function rewardText(n:number) {
  const {gold,xp,essence,ticket_normal}=prize(n)
  return `+${gold} золота · +${xp} опыта`+(essence?' · +'+essence+' эссенции':'')+(ticket_normal?' · +1 билет':'')
}
