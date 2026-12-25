import {stat, talent, maxHp, roll} from './tree'
import {blades, scale} from './strikes'
import {fieldWave} from './depths'
import {bonuses, value} from './perks'
import {companions, cascadeArmor} from './companions'
import type {Wave} from './index'
import {multiplier as seriesMultiplier} from './series'
import {type Battle, chargeAfter} from './combatState'
import {hit} from './damage'
export function resolveWave(s:Battle,w:Pick<Wave,'before'|'removed'>&Partial<Wave>,chain=1){
 if(!s.hp)return s
 const field=s.depths&&w.origins?fieldWave(s.depths,w as Wave,s.hero,s.round):undefined
 if(field)s={...s,depths:field.depths}
 const count=[0,0,0,0,0,0]
 for(const k of w.removed)count[w.before[k].kind]++
 const [sword,shield,heart,coin,star,pick]=count
 const open=s.chest&&w.removed.includes(24)
 const multiplier=1+Math.floor(s.round/3)
 const r=s.perks
 const [attack,guard,heal,wealth,power,metal]=bonuses(r,count,chain)
 const {base,dodged,crits}=blades(s,sword,companions[s.hero].sword)
 const chance=(channel:number,p:number)=>roll(s.seed,s.round,s.waves??0,channel,p)
 const magic=(star&&chance(11,stat(s.build,'flow'))?2:0)+(chain>1&&chance(12,stat(s.build,'surge'))?1:0)
 const twice=chance(13,stat(s.build,'double'))?2:1
 const rhythm=chain===1&&s.streak>0&&s.streak%3===0?value(r,'rhythm'):0
 const gain=magic+star+power+(star&&s.rule==='eclipse'?2:0)+(star&&s.round>=6&&s.hero==='cel'?1:0)
  +(heart&&s.round>=6?value(r,'pulse'):0)
 const charge=chargeAfter(s,gain)
 const surge=(s.charge+gain-charge)*value(r,'surge')
 const health=s.hp+(field?.heal??0)+rhythm+Math.round(heart*(100+stat(s.build,'heal'))/100)*(s.rule==='bloom'?2:1)+heal+Math.ceil(base*value(r,'leech')/100)
 const extra=Math.ceil(Math.max(0,health-maxHp(s.build))*value(r,'overflow')/100)
 const gravity=s.hero==='astra'&&chain>1
 const armor=Math.min(30+value(r,'fort'),s.armor+(gravity?cascadeArmor:0)+(field?.shield??0)+pick*value(r,'steel')+shield*(s.rule==='eclipse'?1:2)+guard+extra)
 const boost=(amount:number)=>Math.round(amount*seriesMultiplier(s))
 const landed=sword-dodged
 const strike=(field?.attack??0)+(gravity?2*landed:0)+surge+boost(base)+attack+(s.hp<=40?landed*value(r,'blood'):0)+(sword?Math.ceil(armor*value(r,'bash')/100):0)
 const ward=s.rule==='shell'?Math.max(0,s.ward-4*pick):s.ward
 return hit({...s,ward,dodged,crits,waves:(s.waves??0)+1,freeze:s.freeze+(w.five&&talent(s.build,1)?2000:0),...(s.venom&&(heart||field?.heal)?{venom:false}:{}),armor,spores:heart||field?.heal?0:s.spores,hp:Math.min(maxHp(s.build),health),
  gold:s.gold+twice*scale(boost(coin*multiplier)+wealth+pick*value(r,'mine'),s.build,'gold')+(open?20+s.stolen:0),
  ore:s.ore+twice*scale(boost(pick*multiplier*(s.rule==='vein'?2:1))+metal+coin*value(r,'forge'),s.build,'ore'),
  chest:s.chest&&!open,stolen:open?0:s.stolen,
  charge},chain>1?Math.round(strike*(100+stat(s.build,'chain'))/100):strike)
}
