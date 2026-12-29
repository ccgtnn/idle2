import { castIds, type Hero } from '../../../core/cast'
import { Unit, example, validate, version, type Input, type Team } from '../../../modules/battle'
import { roster, equipped, type Gear } from '../../../modules/heroes'
import type { Party } from '../../progress/recruit'

export const formationKey='idle2.game.formation.v1'
export type Book = Party['book']
export type Formation = (Hero|null)[]
const empty = (): Formation => [null,null,null,null,null]
const known = (book:Book, id:unknown): id is Hero =>
  typeof id === 'string' && castIds.includes(id as Hero) && !!book[id as Hero]

export function restore(book:Book, value:unknown):Formation {
  const slots = empty()
  if (!Array.isArray(value) || value.length !== slots.length) return slots
  value.forEach((id,i) => {
    if (known(book,id) && !slots.includes(id)) slots[i] = id
  })
  return slots
}

export function place(slots:Formation, at:number, id:Hero|null):Formation {
  if (!Number.isInteger(at) || at < 0 || at >= slots.length) throw Error('Неизвестная позиция')
  const next = slots.slice()
  const old = id ? slots.indexOf(id) : -1
  if (old >= 0) next[old] = slots[at]
  next[at] = id
  return next
}

// Prefer the natural row. Fill the other row only after all specialists have a place.
export function arrange(book:Book):Formation {
  const slots = empty()
  const ordered = castIds.filter(id=>book[id]).sort((a,b) =>
    book[b]!.level-book[a]!.level || book[b]!.stars-book[a]!.stars)
  const spare:Hero[] = []
  for (const id of ordered) {
    const front = ['страж','воин'].includes(roster[id].combatRole)
    const i = slots.findIndex((unit,i) => !unit && (i<2)===front)
    if (i < 0) spare.push(id)
    else slots[i] = id
  }
  return slots.map(id => id ?? spare.shift() ?? null)
}

export const encounters = [
  {name:'Споровик', ids:[72], level:1},
  {name:'Дозор', ids:[70,71,72], level:5},
  {name:'Патруль', ids:[70,71,72,73,71], level:28},
  {name:'Страж шлюза', ids:[74], level:35},
]

// Only copy combat inputs. Never pass a reference to a mutable hero or a reward cursor.
export function teamOf(book:Book, slots:Formation, items?:Gear[]):Team {
  return slots.map(id=>{
    if (id === null) return null
    if (!known(book,id)) throw Error('Героиня недоступна')
    const {level,stars,relic} = book[id]!
    const gear=equipped(items,id)
    return {id:castIds.indexOf(id),level,stars,...(gear?{gear}:{}),...(relic==='equipped'?{relic:1 as const}:{})}
  })
}

export function training(book:Book, slots:Formation, encounter:number, manual:boolean, seed:number, items?:Gear[]):Input {
  if (slots.length !== 5 || !encounters[encounter]) throw Error('Проверьте отряд и противника')
  const team = teamOf(book,slots,items)
  const foe = encounters[encounter]
  const input:Input = {version,seed,manual,commands:[],teams:[team,example(foe.ids,foe.level)]}
  validate(input)
  return input
}

// Compare base stats against an attacker of equal growth. Skills and targeting are not simulated.
export function strength(team:Team):number {
  return Math.round(team.reduce((sum,p,i)=>{
    if (!p) return sum
    const u = new Unit(p,0,i)
    const durability = u.max * (1 + u.armor / (200 * u.g))
    return sum + Math.sqrt(durability * u.power * u.rate)
  },0))
}
