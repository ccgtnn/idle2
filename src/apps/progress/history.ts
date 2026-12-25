import type {MeetingReceipt} from './meeting'
import type {Training} from './training'
import type {Recruitment} from './recruit'
import {pool} from '../../core/cast'
import type {Wallet} from '../../modules/inventory/wallet'
import type {Receipt} from './settle'
import type {HouseReceipt} from './house'
import type {Operation} from './storage'
export type Entry={key:string,source:'Подземелье'|'Дом'|'Pip-Boy'|'Алтарь'|'Прокачка',title:string,at:number,amounts:Wallet,cost?:Wallet,info:string}
type RecordOp=Operation&{result:Receipt[]|HouseReceipt|Recruitment|Training|MeetingReceipt|{type:'dungeon',request:{kind:string},floor:number,at:number,hero:'cel'|'tiger'|'solo',cost:Wallet,amounts:Wallet}}
const names={sleep:'Сон',excellent:'Отличный сон',task:'Дело',strength:'Силовая',pushups:'Отжимания',squats:'Приседания',abs:'Пресс'}
export function entries(ops:RecordOp[]){
 const rows:Entry[]=[]
 for(const {id,result:r} of [...ops].sort((a,b)=>b.revision-a.revision)){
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
  }else if(r.type==='meeting'){
   continue // Choices stay in the meeting, outside the resource ledger.
  }else if(r.type==='train'){
   const info=r.kind==='break'?'Прорыв · ур. '+r.from:'Уровень '+r.from+' → '+r.to
   rows.push({key:id,source:'Прокачка',title:pool[r.id].name,at:r.at,amounts:{},cost:r.cost,info})
  }else if(r.type==='recruit'){
   const name={normal:'Обычный призыв',cel:'Избранная · Селестия',tiger:'Избранная · Райна',chest_sr:'Сундук SR',chest_ssr:'Сундук SSR'}[r.source]
   const info=r.results.map(h=>pool[h.id].name+(h.shard?' +1 осколок':' '+h.stars+'★')+(h.forced?' (гарант)':'')).join(', ')
   rows.push({key:id,source:'Алтарь',title:name+' × '+r.count,at:r.at,amounts:r.amounts,cost:r.cost,info})
  }else if(r.kind!=='build'){
   rows.push({key:id,source:'Дом',title:r.kind==='upgrade'?'Улучшение до II уровня':'Сбор добычи',
    at:r.at,amounts:r.earned,cost:r.cost,info:'Главный дом'})
  }
 }
 return rows
}
