import {baseStat,type Site} from './catalog'
import {masteries,type Masteries} from './mastery'
export type Branch='a'|'b'
export type Milestone='iv'|'vii'
export type Paths=Partial<Record<Site,Partial<Record<Milestone,Branch>>>>
type Choice={name:string,detail:string,statBonus?:number}
type Track=Record<Branch,Choice>
export const branches:Record<Site,Record<Milestone,Track>>={
 well:{
  iv:{a:{name:'Большая цистерна',detail:'+4 воды к вместимости',statBonus:4},b:{name:'Глубокий источник',detail:'Наполнение на 0,8 с быстрее'}},
  vii:{a:{name:'Орошение',detail:'Автополив травы для голодного стада (включается вручную)'},b:{name:'Капельный полив',detail:'Каждый 3-й полив вне дождя бесплатен'}}
 },
 store:{
  iv:{a:{name:'Стеллажи',detail:'+8 мест на складе',statBonus:8},b:{name:'Зверинец',detail:'Лиса занимает 1, медведь 2 места на складе'}},
  vii:{a:{name:'Резерв сырья',detail:'Автопоставки оставляют по 2 единицы сырья и полуфабрикатов'},b:{name:'Амбар',detail:'+16 мест на складе',statBonus:16}}
 },
 cart:{
  iv:{a:{name:'Грузовая упряжка',detail:'+3 места в грузе',statBonus:3},b:{name:'Быстрые кони',detail:'Поездка на 1,5 с короче'}},
  vii:{a:{name:'Торговая гильдия',detail:'+10% к цене проданных товаров'},b:{name:'Контракты',detail:'+50% к бонусам заказов'}}
 },
 oven:{
  iv:{a:{name:'Жаркая печь',detail:'+60 п.п. к скорости',statBonus:60},b:{name:'Экономное тесто',detail:'Каждая 3-я партия требует на 1 яйцо меньше'}},
  vii:{a:{name:'Двойной противень',detail:'Каждая 4-я партия даёт 2 изделия'},b:{name:'Поточная выпечка',detail:'Автоповтор держит до 3 ожидающих партий'}}
 },
 mill:{
  iv:{a:{name:'Точный помол',detail:'Каждый помол экономит 1 колос'},b:{name:'Мощные жернова',detail:'+60 п.п. к скорости',statBonus:60}},
  vii:{a:{name:'Высокий выход',detail:'Каждая 4-я партия даёт 2 изделия'},b:{name:'Автопомол',detail:'Автоповтор с одной ожидающей партией (включается вручную)'}}
 },
 dairy:{
  iv:{a:{name:'Большая форма',detail:'Каждая 2-я партия даёт 2 изделия'},b:{name:'Горячий чан',detail:'+60 п.п. к скорости',statBonus:60}},
  vii:{a:{name:'Мастер сыра',detail:'Каждая 5-я партия даёт ещё +1 изделие, вместе с обычным бонусом'},b:{name:'Автосыроварня',detail:'Автоповтор с одной ожидающей партией (включается вручную)'}}
 }
}
export type Progression={levels:Record<Site,number>,paths:Paths,masteries?:Masteries}
export const levelRank=(level:number)=>['I','II','III','IV','V','VI','VII','VIII','IX','X'][level]??'—'
export const visualTier=(level:number)=>level>=6?2:level>=3?1:0
export const milestoneAt=(level:number):Milestone|undefined=>level===3?'iv':level===6?'vii':undefined
export function hasBranch(s:Progression,site:Site,stage:Milestone,branch:Branch){
 return s.levels[site]>=(stage==='iv'?3:6)&&s.paths[site]?.[stage]===branch
}
export function statAt(s:Progression,b:Site,level=s.levels[b],choice?:Branch){
 let n=baseStat(b,level)
 for(const stage of ['iv','vii'] as const){
  if(level<(stage==='iv'?3:6))continue
  const branch=milestoneAt(level)===stage&&choice?choice:s.paths[b]?.[stage]
  if(branch)n+=branches[b][stage][branch].statBonus??0
 }
 const mastery=s.masteries?.[b]
 if(level>=9&&mastery)n+=masteries[b][mastery].statBonus??0
 return n
}
export function selectedPaths(s:Progression,b:Site){
 return (['iv','vii'] as const).flatMap(stage=>{
  const branch=s.paths[b]?.[stage]
  return branch&&hasBranch(s,b,stage,branch)?[{stage,...branches[b][stage][branch]}]:[]
 })
}
