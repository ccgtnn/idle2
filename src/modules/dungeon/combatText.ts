import {companions} from './companions'
import {rules} from './floors'
import {foes, type Battle} from "./battle"








export function ruleFor(f:Battle){
 if(f.hero==='solo'&&f.rule==='eclipse')return {...rules.eclipse,tip:'Броня от щитов вдвое слабее.'}
 return f.rule?rules[f.rule]:null
}
export function combatNote(s:Battle){
 const hero=companions[s.hero],floor=foes[s.round]
 if(s.depths?.primed)return 'Детонатор готов · сделай ход'
 if(s.depths?.reverse)return '↑ Падение вверх · ходов '+s.depths.reverse
 if(s.hero==='solo'&&s.round===6)return hero.detail
 if(s.rule==='venom'&&s.enemy)return (floor.limit?'Осталось '+Math.ceil(s.remaining/1000)+' с · ':'')+(s.venom?'Яд +8 · Собери сердца!':'Каждый второй удар отравляет')
 if(s.rule==='shell'&&s.enemy&&!floor.limit)return 'Панцирь '+s.ward+'/16 · Кирки снимают защиту'
 if(floor.limit&&s.rule)return 'Осталось '+Math.ceil(s.remaining/1000)+' с · '+rules[s.rule].name+(s.rule==='spores'?' +'+s.spores:'')
 if(floor.guard&&s.rule)return 'Щит '+s.ward+' · '+rules[s.rule].name+(s.rule==='spores'?' +'+s.spores:'')
 if(s.rule==='spores')return 'Споры '+s.spores+'/5 · Сердца очищают споры'
 if(s.enemy&&s.add)return 'Коснись второго врага сверху для смены цели'
 if(s.chest)return 'Ряд на сундуке +20 · Украдено '+s.stolen+' золота'
 if(s.round>=10&&s.rule&&!floor.limit)return ruleFor(s)!.tip
 if(floor.thief)return 'Сундук открыт · Вор крадёт по 3 золота'
 if(floor.guard)return 'Щит врага '+s.ward+' · Обновляется раз в 2 удара'
 if(floor.limit)return 'Осталось '+Math.ceil(s.remaining/1000)+' с'
 return floor.tip
}
