import {stat,talent,roll,type Build} from './tree'
import {foes} from './floors'
type Battle=Effects&{seed:number,round:number,build?:Build,targetAdd:boolean,rule?:string,hp:number,strikes:number,addStrikes:number,fast?:boolean}
export type Effects={waves?:number,casts?:number,revived?:boolean,dodged?:number,crits?:number}
export function evasion(s:Battle){
 const f=foes[s.round]
 if(!s.build||s.targetAdd||f.guard||s.rule==='shell')return 0
 const chance=f.thief?25:f.king?10:s.round<10?5:s.round<20?10:s.round<50?15:s.round<80?25:40
 return Math.max(0,chance-stat(s.build,'aim'))
}
export function blades(s:Battle,count:number,damage:number){
 const event=s.waves??0,b=s.build
 let dodged=0,crits=0
 for(let i=0;i<count;i++){
  if(dodged<count-1&&roll(s.seed,s.round,event,100+i,evasion(s)))dodged++
  else if(roll(s.seed,s.round,event,200+i,stat(b,'crit')))crits++
 }
 const force=100+stat(b,'sword')+(s.fast?stat(b,'rush'):0)
 const base=Math.round((count-dodged+crits*(.5+stat(b,'fury')/100))*damage*force/100)
 return {base,dodged,crits}
}
export function defend(s:Battle,amount:number){
 const b=s.build,event=s.strikes+s.addStrikes
 const dodge=roll(s.seed,s.round,event,21,stat(b,'evade'))
 return Math.round(amount*(100-stat(b,'guard'))/(dodge?200:100))
}
export function revive(s:Battle){
 if(s.hp||s.revived)return 0
 return talent(s.build,3)?30:roll(s.seed,s.round,s.strikes+s.addStrikes,22,stat(s.build,'revive'))?20:0
}
export const scale=(v:number,b:Build|undefined,key:'gold'|'ore'|'spell')=>Math.round(v*(100+stat(b,key))/100)
