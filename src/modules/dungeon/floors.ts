import {lower,realms,deepRule} from './ascent'
import {lair,lairRule} from './lair'
import type {Floor,Rule} from './floorTypes'
export type {Rule} from './floorTypes'
export const biomes=['Заброшенные шахты','Грибные пещеры','Паучье логово',...realms]
import {board} from './index'

export const helper={name:'Подручный',face:0,hp:24,period:5700,hits:[5]}
const encounters:Floor[]=[
 {name:'Гоблин-разведчик',face:0,hp:36,period:7000,hits:[6],n:5,tip:'Мечи атакуют, щиты защищают, сердца лечат.'},
 {name:'Налётчик',face:1,hp:54,period:6200,hits:[5,11],n:5,tip:'Перед каждым вторым ударом запасай щиты.'},
 {name:'Капитан гоблинов',face:2,hp:78,period:5800,hits:[6,6,13],n:5,tip:'Собирай кирки для добычи руды.'},
 {name:'Страж завала',face:0,hp:66,period:5300,hits:[8],n:6,rocks:[14,15,20,21],tip:'Собери ряд рядом с камнем, чтобы разбить его.'},
 {name:'Щитоносец',face:2,hp:84,period:5200,hits:[7,12],n:6,guard:true,tip:'Каждый второй удар врага восстанавливает его щит.'},
 {name:'Дозорный',face:1,hp:60,period:4800,hits:[6,8],n:6,duo:true,tip:'Коснись второго врага, чтобы сменить цель.'},
 {name:'Колдун шахт',face:1,hp:96,period:4800,hits:[8,8,15],n:7,tip:'Каждые 9 зарядов дают ещё одну ульту.'},
 {name:'Гоблин-вор',face:0,hp:82,period:4100,hits:[7],n:7,thief:true,tip:'Вор крадёт золото. Собери ряд на сундуке.'},
 {name:'Страж ворот',face:2,hp:96,period:4200,hits:[8,13],n:7,limit:60000,tip:'Победи за 60 секунд активной игры.'},
 {name:'Король гоблинов',face:2,hp:132,period:4000,hits:[7,9,17],n:7,king:true,tip:'При половине здоровья король зовёт подручного.'},
 {name:'Сборщик спор',face:0,hp:102,period:4500,hits:[7,8],n:7,tip:'Сердца снимают накопленные споры.'},
 {name:'Ловчий',face:1,hp:108,period:4400,hits:[7,12],n:7,tip:'Следи за свойством пещеры.'},
 {name:'Копатель',face:0,hp:116,period:4300,hits:[7,10],n:7,tip:'В шахте особенно ценны кирки.'},
 {name:'Дозор мицелия',face:1,hp:92,period:4600,hits:[6,8],n:7,duo:true,tip:'Подручный бьёт независимо.'},
 {name:'Панцирник',face:2,hp:134,period:4100,hits:[8,13],n:7,guard:true,tip:'Каждый второй удар обновляет щит до 12.'},
 {name:'Теневой вор',face:0,hp:115,period:3800,hits:[7,9],n:7,thief:true,tip:'Сундук в центре вернёт украденное.'},
 {name:'Страж корней',face:2,hp:130,period:4000,hits:[8,10,14],n:7,tip:'Усиленный удар каждый третий раз.'},
 {name:'Засада в чаще',face:1,hp:108,period:4000,hits:[7,9],n:7,duo:true,tip:'Два противника. Выбирай цель.'},
 {name:'Вестник тьмы',face:1,hp:120,period:3800,hits:[8,12],n:7,limit:60000,tip:'Победи за минуту.'},
 {name:'Владыка спор',face:2,hp:158,period:3800,hits:[8,11,16],n:7,king:true,tip:'При половине здоровья вызывает подручного.'},
 ...lair,...lower
]
export const foes=encounters.map((foe,i)=>({...foe,hp:Math.round(foe.hp*(1+0.032*Math.max(0,i-7)))}))
export function layout(round:number,seed:number,runSeed=seed){
 const floor=foes[round]
 const webs=caveRule(round,runSeed)==='web'
 const traps=webs?(seed%2?[9,19,29,39]:[11,15,33,37]):floor.rocks
 return board(floor.n,seed,false,round<2?[0,1,2,3]:round<6?[0,1,2,3,5]:[0,1,2,3,4,5],traps)
}

// Each visit keeps the encounter identity. A seed selects a compatible cave rule.
export const rules:Record<Rule,{name:string,tip:string}>={
 venom:{name:'Яд',tip:'Каждый второй удар отравляет. Сердца снимают +8 урона следующего удара.'},
 shell:{name:'Панцирь',tip:'Каждая кирка снимает 4 защиты. После каждого третьего удара панцирь восстанавливается до 16.'},
 spores:{name:'Ядовитые споры',tip:'Каждый удар добавляет спору. Сердца очищают их.'},
 web:{name:'Паутина',tip:'Разорви сети совпадением рядом или на самой клетке.'},
 vein:{name:'Богатая жила',tip:'Кирки приносят двойную руду, враг бьёт на 2 сильнее.'},
 bloom:{name:'Цветение',tip:'Сердца лечат вдвое сильнее. Враг лечится на 4 за удар.'},
 eclipse:{name:'Затмение',tip:'За волну кристаллов +2 заряда. Броня от щитов вдвое слабее.'}
}
export function caveRule(round:number,seed:number):Rule|undefined{
 if(round<10)return
 if(round>=30)return deepRule(round,seed)
 if(round>=20)return lairRule(round,seed)
 const choices:Rule[][]=[
  ['spores'],['web','bloom'],['vein','eclipse'],['spores','web'],['bloom','vein'],
  ['web','eclipse'],['spores','bloom','vein'],['eclipse','web'],['vein','spores'],['spores']
 ]
 const pool=choices[round-10]
 return pool[((seed+round*13)>>>0)%pool.length]
}
export const chambers=[
 {name:'Подземный источник',text:'В трещине скалы бьёт тёплый ключ. Хватит на один глоток.',a:'Выпить · +25 HP',b:'Получить одну ульту'},
 {name:'Заброшенная штольня',text:'Балка трещит. Успеешь забрать только одну тележку.',a:'Забрать 120 золота',b:'Забрать 90 руды'},
 {name:'Алтарь спор',text:'Алтарь пульсирует в такт сердцу. За кровь он отдаст золото.',a:'Отдать 10 HP · +200 золота',b:'Сорвать цветок · +12 HP'}
]
export function chamber(round:number,seed:number){
 if(round>=20)round=10+round%10
 if(round===11||round===17)return 3+((seed>>>0)+(round===17?1:0))%3
 const idx=[10,13,16].indexOf(round)
 return idx<0?-1:((seed>>>0)+idx)%3
}
