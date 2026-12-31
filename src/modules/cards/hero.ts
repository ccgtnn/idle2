import type {Aim,Effect,HeroPowerId,Weapon} from './model'

export interface HeroPower {
 id:HeroPowerId;name:string;cost:number;kind:'damage'|'heal'|'freeze'|'armor'|'summon'|'sweep'|'poison'|'handbuff'|'sacrifice'
 aim:Aim|'self'|'enemyHero';effect:Effect;text:string;art:string;requiresSpace?:boolean
}
export const heroPowers:Readonly<Record<HeroPowerId,HeroPower>>={
 mage:{id:'mage',name:'Огненный выстрел',cost:2,kind:'damage',aim:'enemyCharacter',effect:{kind:'damage',amount:1},text:'Наносит 1 урон вражескому герою или существу. Один раз за ход.',art:'mage'},
 priest:{id:'priest',name:'Свет исцеления',cost:2,kind:'heal',aim:'allyCharacter',effect:{kind:'heal',amount:2},text:'Восстанавливает 2 здоровья союзному герою или существу. Один раз за ход.',art:'priest'},
 'order-snare':{id:'order-snare',name:'Капкан тени',cost:2,kind:'freeze',aim:'enemyUnit',effect:{kind:'freezeOrDamage',amount:2},text:'Замораживает вражеское существо. Если оно уже заморожено — наносит 2 урона.',art:'order-chain'},
 'order-bulwark':{id:'order-bulwark',name:'Чёрный бастион',cost:2,kind:'armor',aim:'self',effect:{kind:'buffStats',scope:'hero',armor:3},text:'Даёт герою 3 брони.',art:'order-knight'},
 'order-echo':{id:'order-echo',name:'Зов усопших',cost:2,kind:'summon',aim:'self',effect:{kind:'summon',card:'cultist-echo',count:1},requiresSpace:true,text:'Призывает эхо культа 1/1. Требуется свободная ячейка.',art:'order-necromancer'},
 'order-brand':{id:'order-brand',name:'Клеймо Скверны',cost:2,kind:'damage',aim:'enemyCharacter',effect:{kind:'damage',amount:2},text:'Наносит 2 урона вражескому герою или существу.',art:'order-brand'},
 'order-judgment':{id:'order-judgment',name:'Приговор Скверны',cost:4,kind:'sweep',aim:'enemyHero',effect:{kind:'damageGroup',scope:'enemies',amount:2},text:'Наносит 2 урона всем врагам, включая героя.',art:'order-avatar'},
 'order-toxin':{id:'order-toxin',name:'Капли Скверны',cost:2,kind:'poison',aim:'enemyUnit',effect:{kind:'poison',scope:'target',amount:2},text:'Накладывает яд 2 на вражеское существо. В конце хода его владельца яд наносит урон, равный зарядам, и ослабевает на 1. Максимум 5.',art:'order-vial'},
 'order-effigy':{id:'order-effigy',name:'Каменная клятва',cost:2,kind:'summon',aim:'self',effect:{kind:'summon',card:'order-stone-idol',count:1},requiresSpace:true,text:'Призывает каменного идола 0/3 с провокацией. Требуется свободная ячейка.',art:'order-stone-idol'},
 'order-augment':{id:'order-augment',name:'Нити Пустоты',cost:3,kind:'handbuff',aim:'self',effect:{kind:'sequence',effects:[{kind:'draw',count:1},{kind:'buffHand',scope:'randomUnit',attack:1,health:2}]},text:'Берёт карту и даёт случайному существу в своей руке +1/+2.',art:'order-infusion'},
 'order-tribute':{id:'order-tribute',name:'Дань Разлому',cost:3,kind:'sacrifice',aim:'allyUnit',effect:{kind:'sacrifice',scope:'target',then:{kind:'damageGroup',scope:'enemies',amount:3}},text:'Жертвует выбранным союзным существом независимо от брони. Наносит 3 урона всем врагам, включая героя.',art:'order-offering'},
 'order-bastion':{id:'order-bastion',name:'Обсидиановый заслон',cost:3,kind:'armor',aim:'self',effect:{kind:'sequence',effects:[{kind:'buffStats',scope:'hero',armor:2},{kind:'buffStats',scope:'allAllies',armor:1}]},text:'Даёт герою 2 брони и всем его существам 1 броню.',art:'order-knight'},
 'order-procession':{id:'order-procession',name:'Чёрная процессия',cost:3,kind:'summon',aim:'self',requiresSpace:true,effect:{kind:'sequence',effects:[{kind:'summon',card:'cultist-echo',count:2},{kind:'heal',hero:true,amount:2}]},text:'Призывает до двух эхо культа 1/1 и лечит героя на 2. Требуется свободная ячейка.',art:'order-necromancer'},
 'order-collapse':{id:'order-collapse',name:'Крушение врат',cost:5,kind:'sweep',aim:'enemyHero',effect:{kind:'sequence',effects:[{kind:'damageGroup',scope:'enemyUnits',amount:3},{kind:'damageGroup',scope:'enemyHero',amount:1}]},text:'Наносит 3 урона всем вражеским существам и 1 урон вражескому герою.',art:'order-avatar'},
}
export function validWeapon(w:Weapon){
 return !!w.id&&!!w.name&&Number.isSafeInteger(w.attack)&&w.attack>0&&Number.isSafeInteger(w.durability)&&w.durability>0
}
