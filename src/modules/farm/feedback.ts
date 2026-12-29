import {specialOrders} from './special-orders'
import {currentSeason} from './calendar'
import {guildRank} from './guild'
import {missions} from './journey'
import {used,stat,storageSpace} from './inventory'
import {waterCost} from './water'
import {starvation} from './herd'
import {step,type Farm} from './pasture'
import type {FarmEvent} from './events'

type Notice={text:string,hz:number}
export function advanceFrame(s:Farm,events:FarmEvent[]):Notice[]{
 const special=s.trip===1?s.special?.shipping:null
 const honey=s.apiary?.job?.readyAt===s.tick+1
 const ready=s.breeding?.job?.readyAt===s.tick+1
 const before=s.milestones.length,contractsBefore=s.guild.receipts.length
 // Reputation changes only upon a shipment return; the new-contract notice takes priority.
 const rankBefore=s.trip===1&&s.delivery!==null?guildRank(s).current.name:undefined
 const seasonBefore=s.calendar.index,sealsBefore=s.calendar.receipts.length,msg=step(s,events)
 const notices:Notice[]=[]
 const note=(text:string,hz:number)=>notices.push({text,hz})
 if(msg)note(special?specialOrders[special.id].name+' · '+msg:msg,640)
 if(honey)note('Пасека · мёд готов к сбору',880)
 if(ready&&s.breeding?.job)note('Питомник · потомство готово',880)
 const receipt=s.guild.receipts[contractsBefore]
 if(receipt)note('Контракт выполнен · +'+receipt.bonus+' мон. и +'+receipt.reputation+' реп.',880)
 else if(rankBefore!==undefined&&guildRank(s).current.name!==rankBefore)note('Новый ранг · '+guildRank(s).current.name,880)
 if(s.milestones.length>before){
  const earned=s.milestones.slice(before),reward=earned.reduce((n,r)=>n+r.coins,0)
  const title=earned.length===1?missions[before].title:'Этапов пройдено: '+earned.length
  note(title+' · +'+reward+' мон.',880)
 }
 const seasonal=s.calendar.receipts[sealsBefore]
 if(seasonal)note('Сезонная печать · +'+seasonal.coins+' мон.',880)
 else if(seasonBefore!==s.calendar.index)note('Новый сезон · '+currentSeason(s).name,720)
 return notices
}
export function fieldHint(f:Farm,message:string,until:number,wheat:boolean,direct=false){
 const danger=f.enemy?(f.enemy.blockedX!==undefined?'Собака держит зверя · поймай за '+f.enemy.hp+' кас.':'Поймай зверя! Осталось касаний · '+f.enemy.hp):''
 if(direct&&until>f.tick&&message)return message+(danger?' · '+danger:'')
 if(danger)return danger
 if(until>f.tick)return message
 if(f.cage)return 'Забери клетку · нужно '+storageSpace(f,f.cage.kind)+' места на складе'
 if(f.campaign&&!f.animals.length)return 'Купи животное или выращивай пшеницу'
 if(f.campaign&&f.animals.some(a=>a.hunger>=starvation-150))return 'Срочно вырасти траву! Животные голодают'
 if(used(f)>=stat(f,'store'))return f.trip?'Склад полон · переработай продукты':'Склад полон · отправь товары на рынок'
 if(!f.water&&waterCost(f)>0)return f.refill?'Колодец наполняется…':'Нажми на колодец, чтобы набрать воду'
 if(wheat)return 'Коснись поляны для посева пшеницы'
 if(f.animals.some(a=>!a.food&&!a.satiety)&&!f.grass.length)return 'Нужен корм · коснись поляны'
 if(f.tick>=80&&f.tick<135&&f.drops.length>1)return 'Проведи пальцем по продуктам для сбора'
 if(f.campaign)return 'Проба кампании · корми животных вовремя'
 return f.tick>=35&&f.tick<76?'Полив · коснись поляны для роста травы':''
}
