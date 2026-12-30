import type {RelicReceipt} from './relic'
import {relicFor} from '../../core/relics'
import {smithInfo,type SmithReceipt} from './forge'
import type {StarterReceipt} from './starter'
import {type RouteReceipt,chapterOf,withinChapter,type CampaignReceipt} from './campaign'
import type {MeetingReceipt} from './meeting'
import type {Training} from './training'
import type {Recruitment} from './recruit'
import {starLabel} from '../../modules/heroes'
import {pool} from '../../core/cast'
import type {Wallet} from '../../modules/inventory/wallet'
import type {Receipt} from './settle'
import type {HouseReceipt} from './house'
import type {Operation} from './storage'
export type Entry={key:string,source:'Подземелье'|'Кузница'|'Поход'|'Дом'|'Pip-Boy'|'Алтарь'|'Прокачка',title:string,at:number,amounts:Wallet,cost?:Wallet,info:string}
export type RecordOp=Operation&{result:RelicReceipt|SmithReceipt|StarterReceipt|CampaignReceipt|RouteReceipt|{type:"forest"}|Receipt[]|HouseReceipt|Recruitment|Training|MeetingReceipt|{type:'dungeon',request:{kind:string},floor:number,at:number,hero:'cel'|'tiger'|'solo',cost:Wallet,amounts:Wallet}}
const names={sleep:'Сон',excellent:'Отличный сон',task:'Дело',strength:'Силовая',pushups:'Отжимания',squats:'Приседания',abs:'Пресс'}
export function entries(ops:RecordOp[]){
 return [...ops].sort((a,b)=>b.revision-a.revision).flatMap(receiptEntries)
}
export function receiptEntries({id,result:r}:RecordOp){
 const rows:Entry[]=[]
 if(Array.isArray(r)){
  for(const e of r){
   const count=e.units-e.from
   const info='Глава '+e.chapter+(e.rolls.length?' · Призов '+e.rolls.filter(Boolean).length+' из '+e.rolls.length:'')
   rows.push({key:id+'/'+e.key,source:'Pip-Boy',at:e.at,amounts:e.amounts,info,
    title:names[e.kind]+(e.kind==='task'?' '+ '★'.repeat(e.units):count>1?' × '+count:'')})
  }
 }else if(r.type==='dungeon'){
  rows.push({key:id,source:'Подземелье',at:r.at,amounts:r.amounts,cost:r.cost,
   title:r.request.kind==='tree'?'Древо глубин':r.request.kind==='start'?'Вход в подземелье':'Итог спуска',info:r.request.kind==='tree'?(r.cost.crystals?'Сброс навыков':'Улучшение навыка'):(r.hero==='solo'?'Без героини':pool[r.hero].name)+' · Этаж '+r.floor})
 }else if(r.type==='relic'){
  const info=({awaken:'Пробуждён',equip:'Надет',remove:'Снят'})[r.kind]+' · '+relicFor(r.hero)!.name
  rows.push({key:id,source:'Прокачка',title:pool[r.hero].name,at:r.at,amounts:{},info})
 }else if(r.type==='smith'){
  const hero='hero' in r.action?pool[r.action.hero].name:''
  rows.push({key:id,source:'Кузница',title:r.title,at:r.at,info:[hero,smithInfo(r.info)].filter(Boolean).join(' · '),cost:r.cost,amounts:r.amounts})
 }else if(r.type==='starter'){
  rows.push({key:id,source:'Алтарь',title:'Стартовый подарок',info:'Получен один раз',at:r.at,amounts:r.amounts})
 }else if(r.type==='campaign'){
  rows.push({key:id,source:'Поход',title:'Глава '+chapterOf(r.stage)+' · Этап '+withinChapter(r.stage),info:'Первая победа',at:r.at,amounts:r.amounts})
 }else if(r.type==='route'||r.type==='forest'||r.type==='meeting'){
  return rows // Choices stay in the meeting, outside the resource ledger.
 }else if(r.type==='train'){
  const info=r.kind==='break'?'Прорыв · ур. '+r.from:'Уровень '+r.from+' → '+r.to
  rows.push({key:id,source:'Прокачка',title:pool[r.id].name,at:r.at,amounts:{},cost:r.cost,info})
 }else if(r.type==='recruit'){
  const name=r.source==='normal'?'Обычный призыв':r.source==='chest_sr'?'Сундук SR':r.source==='chest_ssr'?'Сундук SSR':'Избранная · '+pool[r.source].name
  const info=r.results.map(h=>pool[h.id].name+(h.shard?' +1 осколок':' '+starLabel(h.stars))+(h.forced?' (гарант)':'')).join(', ')
  rows.push({key:id,source:'Алтарь',title:name+' × '+r.count,at:r.at,amounts:r.amounts,cost:r.cost,info})
 }else if(r.kind!=='build'){
  rows.push({key:id,source:'Дом',title:r.hero?(r.kind==='assign'?'Назначена · ':'Освобождена · ')+pool[r.hero].name:r.kind==='upgrade'?'Улучшение до II уровня':'Сбор добычи',
   at:r.at,amounts:r.earned,cost:r.cost,info:'Главный дом'})
 }
 return rows
}
