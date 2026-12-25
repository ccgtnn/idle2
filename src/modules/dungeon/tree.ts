export const branches=['Мощь','Темп','Магия','Защита','Добыча','Удача']
export const talents=[
 ['Палач','Добиваешь обычного врага с остатком до 10% HP.'],
 ['Остановка времени','Ряд из пяти и более фишек останавливает врагов на 2 с.'],
 ['Эхо магии','20% повторить ульту без затрат.'],
 ['Второе дыхание','Один раз за забег возвращаешься с 30% HP после смертельного удара.'],
 ['Золотая лихорадка','Вторая золотая оправа на каждом этаже.'],
 ['Избранник судьбы','При каждом выборе берёшь два разных усиления.']
]
export const skills=[
 ['sword','Сила мечей',12,'% урона'],['crit','Критический удар',3,'% шанса'],['fury','Ярость',12,'% к криту ×1,5'],
 ['boss','Охота на боссов',6,'% урона'],['pierce','Пробитие',8,'% мимо щита'],['aim','Точность',4,'% против уклонения'],
 ['time','Длинная серия',100,' мс'],['cap','Предел серии',0.15,' к пику ×3'],['decay','Выдержка',100,' мс до спада'],
 ['chain','Каскад',8,'% урона со 2-й волны'],['start','Разгон',1,' ступень на старте'],['rush','Быстрый ход',5,'% мечам за ход до 2 с'],
 ['mana','Запас на старте',2,' маны'],['spell','Сила ульты',12,'% урона'],['flow','Поток',10,'% на +2 маны за звёзды'],
 ['free','Свободная магия',3,'% бесплатной ульты'],['capacity','Резерв',1,' ульта в запасе'],['surge','Всплеск',5,'% на +1 маны за каскад'],
 ['life','Живучесть',6,' HP'],['heal','Лечение',10,'% от сердец'],['armor','Стартовая броня',2,' за этаж'],
 ['guard','Стойкость',3,'% снижения урона'],['revive','Искра жизни',2,'% воскреснуть с 20% HP'],['evade','Уклонение',3,'% избежать половины удара'],
 ['gold','Золото',10,'% с поля'],['ore','Руда',10,'% с поля'],['gem','Самоцветы',5,'% на +1 ♦ за этаж'],
 ['xp','Опыт',5,'% за этажи'],['double','Двойная добыча',2,'% удвоить золото и руду с поля'],['rim','Ювелир',5,'% на +1 ♦ за оправу'],
 ['rare','Редкие дары',5,'% на редкую карту'],['legend','Легенды',3,'% на легендарную карту'],['reroll','Переброс',10,'% сменить набор один раз'],
 ['four','Ещё вариант',7,'% на 4-ю карту'],['upgrade','Совершенство',4,'% на двойной уровень'],['choice','Щедрость',3,'% взять вторую карту']
] as const
type Key=typeof skills[number][0]
export type Build=Partial<Record<Key,number>>
export type Growth={xp?:number,build?:Build,cleared?:number[]}
export const costs=[50,100,200,400,800,1400,2200,3200,4500,6000]
export const threshold=20
const values=new Map<Key,number>(skills.map(([id,,n])=>[id,n]))
export const stat=(b:Build|undefined,k:Key)=>(b?.[k]??0)*values.get(k)!
export const path=(i:number)=>skills.slice(i*6,i*6+6)
export const points=(b:Build|undefined,i:number)=>path(i).reduce((n,[k])=>n+(b?.[k]??0),0)
export const talent=(b:Build|undefined,i:number)=>!!b&&points(b,i)>=threshold
export const maxHp=(b?:Build)=>100+stat(b,'life')
export const spent=(b?:Build,i=-1)=>(i<0?skills.slice():path(i)).reduce((n,[k])=>n+costs.slice(0,b?.[k]??0).reduce((a,c)=>a+c,0),0)
export const balance=(p:Growth)=>(p.xp??0)-spent(p.build)
export function validGrowth(p:Growth){
 const b=p.build,c=p.cleared
 return (b===undefined||!!b&&typeof b==='object'&&!Array.isArray(b)&&Object.entries(b).every(([k,v])=>values.has(k as Key)&&Number.isInteger(v)&&v>=1&&v<=10))&&
 (c===undefined||Array.isArray(c)&&new Set(c).size===c.length&&c.every(n=>Number.isInteger(n)&&n>=0&&n<100))&&Number.isSafeInteger(p.xp??0)&&balance(p)>=0
}
export type Edit={kind:'tree',index:number,reset:boolean,fee:number,expected:string}
export const quote=(p:Growth)=>JSON.stringify([p.xp??0,p.build??{}])
export function editTree<P extends Growth&{run:unknown,crystals:number,hp:number}>(p:P,e:Edit,lab=false):P{
 const {index:i,reset}=e,build={...p.build}
 if(p.run||quote(p)!==e.expected||!Number.isInteger(i)||typeof reset!=='boolean')throw Error('Обновите карту глубин')
 const fee=lab||!reset?0:i===-1?300:100
 if(fee!==e.fee||fee>p.crystals)throw Error('Проверьте стоимость сброса')
 if(reset){
  if(i< -1||i>=branches.length||!spent(build,i))throw Error('Нет вложений')
  for(const [k] of i<0?skills:path(i))delete build[k]
 }else{
  if(!skills[i])throw Error('Нет навыка')
  const k=skills[i][0]
  build[k]=(build[k]??0)+1
 }
 const next={...p,build,crystals:p.crystals-fee,hp:Math.min(maxHp(build),p.hp+(p.hp?Math.max(0,maxHp(build)-maxHp(p.build)):0))}
 if(!validGrowth(next))throw Error('Проверьте уровень и опыт')
 return next
}
export function experience(p:Growth,from:number,through:number){
 const cleared=new Set(p.cleared)
 let gain=0
 for(let i=from;i<=through;i++){
  const base=[5,8,12,17,23,30,38,47,57,70][Math.floor(i/10)]
  gain+=base*((i%10===9?3:1)+Number(!cleared.has(i)))
  cleared.add(i)
 }
 return {xp:(p.xp??0)+Math.round(gain*(100+stat(p.build,'xp'))/100),cleared:[...cleared]}
}
export function roll(seed:number,round:number,event:number,channel:number,chance:number){
 if(!chance)return false
 let n=Math.imul(seed,2654435761)^Math.imul(round+1,2246822519)^Math.imul(event+1,3266489917)^Math.imul(channel,1597334677)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)%100<chance
}
