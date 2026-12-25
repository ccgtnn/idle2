import {pool} from '../../core/cast'
export const companions={
 tiger:{name:pool.tiger.name,faction:'Охотницы',passive:'Каждый меч наносит 5 урона вместо 4.',power:'Алые когти',detail:'Три удара по 12 урона по выбранной цели.',sword:5},
 cel:{name:pool.cel.name,faction:'Исследовательницы',passive:'Волна с кристаллами даёт 1 дополнительный заряд.',power:'Звёздный стазис',detail:'24 урона цели. Все враги замирают на 4 секунды.',sword:4}
} as const
export type Companion=keyof typeof companions
export const demoRoster:Companion[]=['tiger','cel']
