import {hour} from './secrets'
import {sum} from './catalog'
import type {Grove} from './model'
import {labBoost,element} from './traits'
export const recipes=[
 {name:'Медовый настой',a:3,b:5,stat:'Здоровье'},
 {name:'Стеклянный иней',a:0,b:5,stat:'Защита'},
 {name:'Полуденное солнце',a:0,b:4,stat:'Лечение'},
 {name:'Сок жизни',a:2,b:3,stat:'Здоровье'},
 {name:'Громовой звон',a:1,b:4,stat:'Скорость'},
 {name:'Звёздный вихрь',a:1,b:5,stat:'Энергия'},
 {name:'Речной жемчуг',a:1,b:3,stat:'Лечение'},
 {name:'Жидкое пламя',a:2,b:4,stat:'Атака'},
 {name:'Змеиный шёпот',a:2,b:5,stat:'Меткость'},
 {name:'Дубовая кора',a:0,b:3,stat:'Защита'},
 {name:'Сумеречная вуаль',a:0,b:1,stat:'Уклонение'}
]
export const grades=[
 {name:'Новичок',count:0,kinds:0,power:-20},
 {name:'Ученик',count:18,kinds:3,power:-10},
 {name:'Исследователь',count:70,kinds:6,power:-3},
 {name:'Мастер',count:180,kinds:9,power:5},
 {name:'Архимаг',count:420,kinds:11,power:12}
]
export function research(s:Pick<Grove,'brews'>){
 const count=sum(s.brews),kinds=s.brews.filter(Boolean).length
 let level=0
 for(const [i,g] of grades.entries())if(count>=g.count&&kinds>=g.kinds)level=i
 return {count,kinds,level,next:grades[level+1]}
}
export const teamEffect=(id:number,g:number)=>recipes[id].stat+' '+(grades[g].power>0?'+':'−')+Math.abs(grades[g].power)+'%'
export const accelerated=(s:Grove,id:number)=>s.beds.some(p=>p?.mutation===hour&&(p.bloom===id||element(p)===id))
export function brewMs(s:Grove,id:number){
 const base=(id===0?12000:24000)*(100-labBoost(s))/100
 return Math.round(base*(s.journal.active===1 ? 0.75 : 1)*(accelerated(s,id) ? 0.7 : 1))
}
