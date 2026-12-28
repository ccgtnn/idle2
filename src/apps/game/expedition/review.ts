import { Fight, displacement } from '../../../modules/battle'

type Moment = {tick:number, text:string}

// Observe the same resolved steps during playback, replay and fast-forward.
// Keep at most three facts, never the combatants or a second replay log.
export class ExpeditionFight extends Fight {
  firstLoss?: {tick:number, slots:number[]}
  dash?: Moment
  forced?: Moment

  override step() {
    super.step()
    if (this.firstLoss && this.dash && this.forced) return
    for (const u of this.units) {
      if (!u.side && u.dead && !this.firstLoss) {
        const slots=this.units.filter(x=>!x.side && x.dead).map(x=>x.slot)
        this.firstLoss={tick:this.t,slots}
      }
      if (!u.side || this.dash && this.forced) continue
      const move=displacement(u,this.t)
      if (!move) continue
      if (move.kind==='dash' && !this.dash) {
        const text=u.id===71 && u.row===1
          ? u.name+' · рывок в свой тыл. Оттуда можно атаковать дальнюю цель.'
          : u.name+' · '+move.action
        this.dash={tick:this.t,text}
      }
      if (move.kind==='forced' && !this.forced) {
        this.forced={tick:this.t,text:move.action+' · '+move.label}
      }
    }
  }
}

export function review(fight:ExpeditionFight, owned:number) {
  const allies=fight.units.filter(u=>!u.side)
  const enemies=fight.units.filter(u=>u.side)
  const standing=enemies.filter(u=>!u.dead)
  const remaining=standing.reduce((sum,u)=>sum+u.hp,0)
  const maximum=enemies.reduce((sum,u)=>sum+u.max,0)
  const percent=100*remaining/maximum
  const health=percent>0 && percent<0.1?'<0,1%':percent>99.9 && percent<100?'>99,9%':
    percent.toLocaleString('ru',{maximumFractionDigits:1})+'%'
  const timeout=fight.outcome==='draw' && standing.length>0
  const heading=fight.outcome==='A'?'Победа':fight.outcome==='B'?'Поражение':
    timeout?'Время вышло':'Оба отряда выбыли'
  const first=fight.firstLoss
  const lost=allies.filter(u=>first?.slots.includes(u.slot))
  const moments:Moment[]=[]
  if (first) {
    const names=lost.map(u=>u.name+(u.dead?'':' (вернулась в бой)')).join(', ')
    moments.push({tick:first.tick,text:(lost.length>1?'Первыми выбыли ':'Первой выбыла ')+names+'.'})
  }
  if (fight.dash) moments.push(fight.dash)
  if (fight.forced) moments.push(fight.forced)
  moments.sort((a,b)=>a.tick-b.tick)

  let advice=''
  if (fight.outcome!=='A') {
    if (allies.length<Math.min(5,owned)) advice='В резерве есть героини. Заполните свободные места в отряде.'
    else if (fight.input.manual && allies.some(u=>u.e>=100 && !u.dead))
      advice='К концу боя осталась полная шкала энергии. Попробуйте включить автоульты.'
    else if (timeout) advice='За 90 секунд отряд не успел добить врагов. Попробуйте усилить бойца с высоким уроном.'
    else if (allies.length===1) advice='В бою одна героиня. Усильте её или призовите союзниц на Алтаре.'
    else if (allies.every(u=>u.slot>=2)) advice='Фронт пуст. Поставьте вперёд стража или воина, чтобы прикрыть тыл.'
    else if (lost.length && lost.every(u=>u.slot>=2)) advice='Попробуйте прикрыть тыл щитом или добавить лекаря.'
    else advice='Попробуйте усилить бойца на фронте или поставить туда более стойкую героиню.'
  }
  return {heading,percent,health,survivors:standing.length,count:enemies.length,moments,advice,
    focus:lost.length===1?lost[0].slot:-1}
}
