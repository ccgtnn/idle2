import type {Plant} from '../model'

// Stable IDs for saves. Each pair belongs to one route.
export const arts=[
 {id:1,trail:0,wing:1,recipe:1,name:'Стужа',description:'Блокирует ещё 42 урона и не даёт украсть энергию.'},
 {id:2,trail:0,wing:11,recipe:6,name:'Зеркало',description:'Добавляет 26 блока. Возвращает врагу до 26 урона по силе его атаки после защиты.'},
 {id:3,trail:1,wing:3,recipe:3,name:'Живая роса',description:'Добавляет 40 к силе лечения до ответной атаки.'},
 {id:4,trail:1,wing:13,recipe:6,name:'Пиявка',description:'Отменяет лечение врага. Возвращает отряду до 32 ОЗ из нанесённого урона.'},
 {id:5,trail:2,wing:7,recipe:7,name:'Искра',description:'Добавляет 44 энергии. Может вызвать бурю в этот же ход.'},
 {id:6,trail:2,wing:14,recipe:4,name:'Комета',description:'Наносит ещё 32 урона сквозь броню. Против брони наносит 44.'}
]
export const artFor=(id?:number)=>id&&Number.isInteger(id)?arts[id-1]:undefined
export function validArts(p:Plant){
 if(!Object.hasOwn(p,'learned')&&!Object.hasOwn(p,'skill'))return true
 const a=p.learned
 return p.id%4!==0&&Array.isArray(a)&&a.length>0&&a.length<=arts.length&&
  new Set(a).size===a.length&&a.every(id=>!!artFor(id)&&(id%2||a.includes(id-1)))&&
  (p.skill===0||a.includes(p.skill!))
}
