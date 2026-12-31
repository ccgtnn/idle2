import type {Report} from './studies/catalog'
export type Care={xp:number[],active:number,wing:number,rate:number,used:number[]}
export type Leg={foe:number,rest:number,slot:number,actions:number[]}
export type Trek={crew:Plant[],legs:Leg[]}
export type Session={side:number,wing:number,bait:number,marks:number[]}
export type Plant={reserve?:true,care?:Care,learned?:number[],skill?:number,role?:number,mutation?:number,hold?:number, id:number, bloom:number, gift:0|1|2, path:0|1|2, next:number, stored:number, tonic:number, charges:number}
export type Cage={bait?:number,level:number, target:number, next:number, cursor:number, catches:number[]}
export type Order={id:number,wing:number}
export type Flask={id:number, grade:number, amount:1|2, ready:number}
export const newJournal=()=>({step:0,focus:0,found:Array<boolean>(4).fill(false),active:-1})
export type Grove={
 version:17, experiments:{reports:(Report|null)[],made:number[],stock:number[]}, sky:{last:number,haul:number[]}, net:{best:number[],run:Session|null}, journey:{best:number[],rare:boolean[],run:Trek|null}, seals:number[], hunts:{wins:number,path:number[]}[], journal:ReturnType<typeof newJournal>, clock:number, beds:(Plant|null)[], size:number,
 stock:Plant[], supply:number, materials:number[], wings:number[], cages:Cage[],
 known:boolean[], caught:boolean[], brews:number[], twins:number[], bottles:number[], job:Flask|null, queue:Order[], watered:number
}
