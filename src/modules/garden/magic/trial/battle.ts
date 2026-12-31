import {sideEffect,type Sample} from '../experiments/catalog'
export type {Sample} from '../experiments/catalog'
import {empower,skillName} from '../wings/combat'
import {extra,type Squad} from './squad'
import {grades,recipes} from '../formula'

export const moves=[
 {name:'Удар',plant:9,hit:42,block:0,heal:0,charge:26},
 {name:'Заслон',plant:1,hit:10,block:45,heal:0,charge:36},
 {name:'Лечение',plant:7,hit:0,block:0,heal:49,charge:20}
]
const intent=(name:string,power:number,armor=0,regen=0,drain=0)=>({name,power,armor,regen,drain})
export const foes=[
 {name:'Дубовый жук',hp:206,plan:[
  intent('Укус',42),intent('Таран',95,18),intent('Передышка',15)]},
 {name:'Ледяная оса',hp:240,plan:[
  intent('Стужа',61,0,0,30),intent('Укол',67),intent('Выпад',114,0,0,40),intent('Взлёт',56)]},
 {name:'Споровик',hp:226,plan:[
  intent('Пыльца',56),intent('Рост',31,10,27),intent('Топот',112,16),intent('Споры',64,0,15)]},
 {name:'Шипокрыл',hp:250,plan:[
  intent('Когти',57),intent('Вихрь',86,14,0,35),intent('Укус',59),intent('Дыхание',93,12),intent('Отдых',17,0,24)]}
]
export const thorn=foes.length
export const opponents=[...foes,{name:'Терновник',hp:325,plan:[
 intent('Колючки',60),intent('Кора',94,20),intent('Корни',48,0,18),intent('Захват',82,8,0,30)]}]
const fury=[intent('Шипы ярости',114,12),intent('Вытяжка',62,0,0,45),intent('Пекло',99),intent('Обугливание',71,20)]
export const turnLimit=8
export const burst=52
export type Result='fight'|'won'|'lost'|'timeout'
export const verdict={fight:'Бой идёт',won:'Победа',lost:'Поражение',timeout:'Время вышло'}
export function stats(sample:Sample|null,team?:Squad){
 const side=sample&&sideEffect(sample)
 const change=(stat:string)=>sample&&recipes[sample.id].stat===stat?1+grades[sample.grade].power/100:side?.stat===stat?1+side.power/100:1
 return {
  team,hp:Math.round(180*change('Здоровье')),defense:14*change('Защита'),heal:change('Лечение'),
  support:13*change('Скорость'),energy:change('Энергия'),attack:change('Атака'),
  accuracy:.88*change('Меткость'),dodge:.2*change('Уклонение')
 }
}
export const details:Record<string,string>={
 'Здоровье':'Меняет начальный и максимальный запас здоровья.',
 'Защита':'Меняет постоянное снижение урона от каждого удара.',
 'Лечение':'Меняет силу лечения отряда.',
 'Скорость':'Меняет урон от поддержки растений каждый ход.',
 'Энергия':'Меняет накопление энергии для бури.',
 'Атака':'Меняет силу прямого удара и контратаки из-за заслона.',
 'Меткость':'Меняет долю урона, которая достигает цели.',
 'Уклонение':'Меняет долю урона, которую отряд избегает до защиты.'
}
type Stats=ReturnType<typeof stats>
export type Battle={turn:number,hp:number,enemy:number,energy:number,result:Result,rage?:number,used?:number}
export function initial(foe:number,s:Stats):Battle{
 return {turn:0,hp:s.hp,enemy:opponents[foe].hp,energy:0,result:'fight'}
}
export function incoming(foe:number,turn:number,rage?:number){
 if(foe===thorn&&rage!==undefined)return fury[(turn-rage)%fury.length]
 const plan=opponents[foe].plan
 return plan[turn%plan.length]
}
// Codes 0–2 are regular moves. Codes 3–5 empower the same three roles once per encounter.
export const roleOf=(action:number)=>action%moves.length
export function actionName(action:number,team?:Squad){
 const role=roleOf(action)
 return (action>=moves.length?skillName(team?.[role]?.skill??0)+' · ':'')+moves[role].name
}
// Damage is an expectation. Both sides use identical inputs for a replay, without random rolls.
export function advance(foe:number,s:Stats,b:Battle,action:number){
 if(b.result!=='fight'||!Number.isInteger(action)||action<0||action>=moves.length*2)return null
 const role=roleOf(action),member=s.team?.[role]
 const skill=action>=moves.length?member?.skill:0
 if(action>=moves.length&&(!skill||b.used))return null
 const m=moves[role],enemy=opponents[foe],a=incoming(foe,b.turn,b.rage)
 const damage=Math.max(0,Math.round(a.power*(1-s.dodge)-s.defense))
 const bonus=empower(skill??0,damage,a.armor)
 const mod=extra(member,b.energy,b.hp*2<=s.hp,a.power,a.armor)
 const charged=b.energy+Math.round((m.charge+mod.charge+bonus.charge)*s.energy)
 const storm=charged>=100
 const hit=Math.min(b.enemy,Math.max(0,Math.round(((m.hit+mod.hit)*s.attack+s.support)*s.accuracy)-(mod.shadow?0:a.armor))+(storm?burst+mod.burst:0)+bonus.reflect)
 const killed=hit===b.enemy
 const healed=Math.min(s.hp-b.hp,Math.round((m.heal+mod.heal+bonus.heal)*s.heal)+(bonus.siphon?Math.min(hit,32):0))
 const block=m.block+mod.block+bonus.block
 const hurt=killed?0:Math.min(b.hp+healed,Math.max(0,damage-block))
 const regen=killed||mod.poison||bonus.siphon?0:Math.min(a.regen,enemy.hp-b.enemy+hit)
 const left=charged-(storm?100:0)
 const drained=hurt&&!mod.shadow&&!bonus.guard?Math.min(a.drain,left):0
 const turn=b.turn+1,hp=b.hp+healed-hurt
 const result:Result=killed?'won':!hp?'lost':turn>=turnLimit?'timeout':'fight'
 const next:Battle={turn,hp,enemy:b.enemy-hit+regen,energy:left-drained,result}
 if(skill||b.used)next.used=skill||b.used
 if(foe===thorn&&next.enemy<=enemy.hp/2&&!killed)next.rage=b.rage??turn
 return {next,action,hit,healed,hurt,regen,storm,drained,block,skill}
}
export function replay(foe:number,sample:Sample|null,actions:number[],team?:Squad){
 const s=stats(sample,team)
 let b=initial(foe,s)
 const log=[]
 for(const action of actions){
  const row=advance(foe,s,b,action)
  if(!row)break
  log.push(row)
  b=row.next
 }
 return {b,log,s}
}
