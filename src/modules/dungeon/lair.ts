import type {Floor,Rule} from './floorTypes'

export const lair:Floor[]=[
 {name:'Дозорный тенёт',face:0,hp:118,period:4400,hits:[7,11],n:7,tip:'Освободи поле от тенёт.'},
 {name:'Ядовитый ловец',face:0,hp:126,period:4300,hits:[7,9],n:7,tip:'После укуса собери сердца до следующего удара.'},
 {name:'Камнеспин',face:1,hp:128,period:4500,hits:[9,12],n:7,tip:'Кирки раскалывают панцирь перед ударом мечей.'},
 {name:'Выводок',face:0,hp:112,period:4600,hits:[7,10],n:7,duo:true,tip:'Два врага атакуют независимо.'},
 {name:'Страж коконов',face:1,hp:160,period:4200,hits:[8,11,15],n:7,rocks:[9,39],tip:'Разбей панцирь и освободи две клетки.'},
 {name:'Собиратель янтаря',face:0,hp:132,period:3900,hits:[7,10],n:7,thief:true,tip:'Сундук в центре возвращает украденное.'},
 {name:'Ткач сумрака',face:1,hp:146,period:4100,hits:[9,11,14],n:7,tip:'Проверь правило этажа перед первым ходом.'},
 {name:'Стражи гнезда',face:1,hp:121,period:4400,hits:[8,12],n:7,duo:true,tip:'Сначала устрани подручного или разбей защиту стража.'},
 {name:'Чёрная вдова',face:0,hp:142,period:3800,hits:[8,12],n:7,limit:60000,tip:'Победи за минуту. Сердца снимают яд.'},
 {name:'Мать тенёт',face:2,hp:188,period:4000,hits:[8,12,17],n:7,king:true,rocks:[9,19,29,39],tip:'При половине здоровья зовёт подручного. Остерегайся яда.'}
]
const traits:Rule[][]=[
 ['web'],['venom'],['shell'],['web','venom'],['shell'],
 ['vein','web'],['venom','shell'],['shell','web'],['venom'],['venom']
]
export function lairRule(round:number,seed:number){
 const options=traits[round-20]
 return options[((seed+round)>>>0)%options.length]
}
