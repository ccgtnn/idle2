import {start,seedling} from '../state'
import {hive,hour,sail,eye} from '../secrets'
import {maxSteps} from './rules'

type Spec={mutation:number,id:number,bloom:number,stored:number,charges?:number}
const feeder=(stored=2):Spec=>({mutation:hive,id:1,bloom:6,stored})
const clock=(stored=2):Spec=>({mutation:hour,id:1,bloom:6,stored})
const moon=(bloom:number,stored=2):Spec=>({mutation:sail,id:bloom===5?2:bloom===3?6:1,bloom,stored})
const abyss=(charges:number,stored=2):Spec=>({mutation:eye,id:5,bloom:7,charges,stored})
export type Lesson={
 key:string,title:string,brief:string,plants:Spec[],jobs:number,free:number,
 wings?:number[],brews?:number,materials?:[number,number][],moves:number
}
// Each row is one pair of beds on the left lawn. Stable keys identify saved solutions.
export const lessons:Lesson[]=[
 {key:'square',title:'Первый круг',moves:4,free:3,jobs:3,
  brief:'Начни с Улья. Он подкормит соседей. Пройди квадрат без диагоналей.',
  plants:[feeder(),moon(5,0),clock(0),abyss(3)]},
 {key:'opal',title:'Последнее место',moves:3,free:1,jobs:3,brews:3,wings:[13],
  brief:'В ловушке осталось одно место. Выбери нужный Парус и закончи варку.',
  plants:[feeder(),moon(5,0),moon(3,0),clock(),abyss(3),feeder(0)]},
 {key:'split',title:'Пыль и искра',moves:4,free:3,jobs:3,materials:[[1,10],[4,15]],
  brief:'Выбери ресурс перед каждым Оком. Разделить его заряды нельзя.',
  plants:[abyss(3),clock(),feeder(),moon(5,0),abyss(2,0),clock(0)]},
 {key:'batch',title:'Пять настоев',moves:4,free:1,jobs:5,brews:5,wings:[12],
  brief:'Один Часоцвет завершит до трёх варок. Подкорми сразу два и призови Лунную княгиню.',
  plants:[clock(0),feeder(),moon(5),clock(0),feeder(0),moon(3)]},
 {key:'duet',title:'Янтарный дуэт',moves:4,free:2,jobs:3,wings:[12,16],materials:[[3,20]],
  brief:'Три Паруса и два места в ловушке. Добудь янтарь и поймай нужную пару.',
  plants:[moon(5,0),abyss(4),feeder(),moon(9),moon(3,0),clock(0)]},
 {key:'eclipse',title:'Ночь затмения',moves:maxSteps,free:1,jobs:3,wings:[13],brews:3,materials:[[0,25]],
  brief:'Сложи силы двух Очей. Оставь два хода для варки и ловли.',
  plants:[abyss(3),moon(3),clock(),abyss(2),feeder(),moon(9,0),abyss(4,0),clock(0)]}
]
export function practiceGarden(k=0){
 const lesson=lessons[k]
 const s=start(0)
 s.beds.fill(null)
 s.size=16
 const offset=lesson.plants.length===4?4:0
 lesson.plants.forEach(({id,charges,...fields},n)=>{
  const i=offset+Math.floor(n/2)*4+n%2
  s.beds[i]={...seedling(id,0),...fields,path:1,gift:1,
   ...(charges?{tonic:1,charges}:{})}
 })
 s.cages[0].catches=Array(3-lesson.free).fill(0)
 s.job={id:0,grade:0,amount:1,ready:12000}
 s.queue=[3,4,1,5].slice(0,lesson.jobs-1).map(id=>({id,wing:id}))
 return s
}
