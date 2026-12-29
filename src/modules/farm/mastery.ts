import {upgradeCost,maxLevel,type Site} from './catalog'
export type MasteryChoice='a'|'b'
export type Masteries=Partial<Record<Site,MasteryChoice>>
type Mastery={name:string,detail:string,statBonus?:number}
export const masteries:Record<Site,Record<MasteryChoice,Mastery>>={
 well:{
  a:{name:'Артезианский источник',detail:'+10 воды, наполнение до 0,4 с быстрее; автонаполнение при половине бака',statBonus:10},
  b:{name:'Посевная станция',detail:'Автопосев пшеницы (до 6 посевов, пока в запасе меньше 10 колосьев), включается вручную'}
 },
 store:{
  a:{name:'Большое хранилище',detail:'+32 места на складе',statBonus:32},
  b:{name:'Сборочная артель',detail:'Забирает один готовый продукт с поляны каждые 2 с, если есть место'}
 },
 cart:{
  a:{name:'Караван',detail:'+12 мест в грузе',statBonus:12},
  b:{name:'Купеческая печать',detail:'+25% к премиям новых гильдейских контрактов'}
 },
 oven:{
  a:{name:'Праздничная печь',detail:'+1 изделие за каждую продвинутую выпечку (IV–IX)'},
  b:{name:'Пекарский конвейер',detail:'+120 п.п. к скорости; автоповтор держит до 5 ожидающих партий',statBonus:120}
 },
 mill:{
  a:{name:'Мастер жерновов',detail:'+1 изделие в каждой 3-й принятой партии'},
  b:{name:'Механический помол',detail:'+120 п.п. к скорости; автоповтор доступен независимо от выбора VII',statBonus:120}
 },
 dairy:{
  a:{name:'Сырный погреб',detail:'+1 выдержанный или сливочный сыр в каждой такой партии'},
  b:{name:'Бережная сыроварня',detail:'Каждая партия требует на 1 молоко меньше'}
 }
}
type Owner={levels:Record<Site,number>,masteries:Masteries}
export const hasMastery=(s:Owner,b:Site,choice:MasteryChoice)=>s.levels[b]===maxLevel&&s.masteries[b]===choice
export const masteryPrice=(b:Site)=>Math.ceil(upgradeCost(b,maxLevel-1)*.35/5)*5
// Separate terminal purchase: existing X upgrade, stages IV/VII and accepted work are untouched.
export function chooseMastery(s:Owner&{money:number},b:Site,choice:MasteryChoice){
 if(!Object.hasOwn(masteries,b)||!Object.hasOwn(masteries[b],choice))return 'Нет такого мастерства'
 if(s.levels[b]!==maxLevel)return 'Мастерство доступно на X уровне'
 if(s.masteries[b])return 'Мастерство уже выбрано'
 const price=masteryPrice(b)
 if(s.money<price)return 'Не хватает '+(price-s.money)+' мон.'
 s.money-=price;s.masteries[b]=choice
 return ''
}
