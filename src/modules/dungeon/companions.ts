import {pool} from '../../core/cast'
export const clawDamage=16
export const stasisMs=2500
export const trailArmor=6
export const flowerHp=2
export const cascadeArmor=2
export const gravityDamage=30
export const companions={
 iskra:{name:'Искра',faction:'Исследовательницы',passive:'Взрыв бочки задевает 4 соседние клетки по кресту. За каждую следующую бочку в цепи +5 урона.',power:'Детонатор',detail:'18 урона. Следующий ход взрывает все оставшиеся бочки.',sword:4},
 flora:{name:'Флора',faction:'Целительницы',passive:`Две волны у ростка дают +${flowerHp} HP и снимают яд.`,power:'Цветение',detail:`12 урона, +${flowerHp} HP за оставшийся росток, очищение и новые семена.`,sword:4},
 astra:{name:'Астрая',faction:'Пробуждённые',passive:`Руна меняет падение на ход. Со второй волны +${cascadeArmor} брони за волну и +2 урона за меч.`,power:'Гравитация',detail:`${gravityDamage} урона. Следующие два хода фишки падают вверх.`,sword:4},
 solo:{name:'Без героини',faction:'В одиночку',passive:'Каждый меч наносит 4 урона. Пассивных бонусов нет.',power:'Без ульты',detail:'Кристаллы участвуют в комбинациях, но не дают заряда.',sword:4},
 tiger:{name:pool.tiger.name,faction:'Охотницы',passive:'Каждый меч наносит 5 урона вместо 4.',power:'Алые когти',detail:`Три удара по ${clawDamage} урона по выбранной цели.`,sword:5},
 cel:{name:pool.cel.name,faction:'Исследовательницы',passive:'Волна с кристаллами даёт 1 дополнительный заряд.',power:'Звёздный стазис',detail:`24 урона цели. Все враги замирают на ${String(stasisMs/1000).replace('.',',')} секунды.`,sword:4}
} as const
export type Companion=keyof typeof companions
export const demoRoster:Exclude<Companion,'solo'>[]=['tiger','cel']
export const modes:Companion[]=[...demoRoster,'solo']
