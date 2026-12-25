import {pool} from '../../core/cast'
export const companions={
 solo:{name:'Без героини',faction:'В одиночку',passive:'Каждый меч наносит 4 урона. Пассивных бонусов нет.',power:'Без ульты',detail:'Кристаллы участвуют в комбинациях, но не дают заряда.',sword:4},
 tiger:{name:pool.tiger.name,faction:'Охотницы',passive:'Каждый меч наносит 5 урона вместо 4.',power:'Алые когти',detail:'Три удара по 12 урона по выбранной цели.',sword:5},
 cel:{name:pool.cel.name,faction:'Исследовательницы',passive:'Волна с кристаллами даёт 1 дополнительный заряд.',power:'Звёздный стазис',detail:'24 урона цели. Все враги замирают на 4 секунды.',sword:4}
} as const
export type Companion=keyof typeof companions
export const demoRoster:Exclude<Companion,'solo'>[]=['tiger','cel']
export const modes:Companion[]=[...demoRoster,'solo']
