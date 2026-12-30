import type {Floor,Rule} from './floorTypes'

export const maxRank=120
export const rankOf=(xp=0)=>Math.floor(xp/10)
export const boostOf=(rank:number)=>rank*2
export function train(xp:number,paidBefore:number,paidAfter:number){
 return Math.min(maxRank*10,xp+Math.min(10,paidAfter)-Math.min(10,paidBefore))
}

const zones:[string,string,string,Rule,Rule][]=[
 ['Янтарные гроты','янтаря','Янтарная матка','vein','shell'],
 ['Сад шипов','шипов','Садовник тлена','bloom','spores'],
 ['Чёрные пруды','омута','Змей глубин','venom','web'],
 ['Лунный разлом','луны','Пожиратель света','eclipse','vein'],
 ['Костяные залы','костей','Костяной князь','shell','venom'],
 ['Багровая чаща','чащи','Багровая королева','spores','web'],
 ['Сердце бездны','бездны','Хранитель бездны','eclipse','venom']
]
export const realms=zones.map(z=>z[0])
export function deepRule(round:number,seed:number){
 const zone=zones[Math.floor(round/10)-3]
 return (round%10===9||(seed+round)%3===0)?zone[4]:zone[3]
}
const roles=['Разведчик','Охотник','Страж','Свита','Рыцарь','Вор','Колдун','Дозор','Вестник']
export const lower:Floor[]=zones.flatMap(([,title,boss],z)=>Array.from({length:10},(_,i)=>{
 const duo=i===3||i===7,king=i===9,d=z*10+i
 const hp=155+Math.round(d*2.8)+(king?35:duo?-32:i===4?12:0)
  const limit=king?85000-z*5000:undefined
 return {name:king?boss:roles[i]+' '+title,face:king?2:i%2,hp,n:7,duo,king,limit,thief:i===5,
  period:4200-d*10+(duo?500:0),hits:[8+Math.floor(d/7),10+Math.floor(d/6),13+Math.floor(d/5)],
  rocks:i===4?[9,39]:king?[9,19,29,39]:undefined,
  tip:king?`Победи за ${limit!/1000} с. На половине HP зовёт подручного.`:duo?'Два врага атакуют независимо.':i===5?'Верни золото из сундука в центре.':'Усиленный удар каждый третий раз.'}
}))
