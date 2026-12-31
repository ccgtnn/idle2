import type {Grove,Plant} from './model'

// Persistent IDs. All milestones use cumulative counters already present in old saves.
export const hour=1, sail=2, hive=3, eye=4
export const secrets=[
 {id:hour,name:'Часоцвет',blooms:[6,5,7],vials:[2,5],material:1,tint:'#ffc95f',
  goal:'Приготовь 6 разных настоев',target:6,count:(s:Grove)=>s.brews.filter(Boolean).length,
  effect:'Сокращает время новой варки на 30% для двух родных рецептов. Для каждого рецепта бонус действует один раз.'},
 {id:sail,name:'Лунный парус',blooms:[5,3,9],vials:[1,10],material:0,tint:'#9de1ff',
  goal:'Поймай 7 видов стихийных бабочек',target:7,count:(s:Grove)=>s.caught.slice(1,11).filter(Boolean).length,
  effect:'На этой поляне полёты на 25% короче. Ловушка берёт ещё одну редкую бабочку, если есть место. Достаточно одного паруса.'},
 {id:hive,name:'Янтарный улей',blooms:[6,9,10],vials:[0,3],material:3,tint:'#ffb34f',
  goal:'Полей растения зельями 5 раз',target:5,count:(s:Grove)=>s.watered,
  effect:'При сборе урожая даёт ещё 2 янтаря за каждую созревшую порцию. Варка из урожая янтаря не даёт.'},
 {id:eye,name:'Око Бездны',blooms:[7,3,10],vials:[8,7],material:5,tint:'#de9dff',
  goal:'Открой двух хранительниц',target:2,count:(s:Grove)=>s.journal.found.filter(Boolean).length,
  effect:'При поливе любое зелье даёт +10 за сбор, даже медовый настой.'}
]
export const secret=(id?:number)=>secrets.find(x=>x.id===id)
export const fee=8
export function unlocked(s:Grove,p:Plant,id:number){
 const x=secret(id)
 return !!(p.gift&&x?.blooms.includes(p.bloom)&&x.count(s)>=x.target)
}
