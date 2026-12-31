import {freshExperiments} from './experiments/catalog'
import {freshSky} from './sky/catalog'
import {newNet} from './net/flight'
import {newJourney} from './journey/route'
import {freshSeals} from './trial/seals'
import {newHunts} from './legends'
import {wingNames} from './rare'
import {zeros} from './catalog'
import type {Grove,Cage,Plant} from './model'
export {newJournal} from './model'
import {newJournal} from './model'
export type {Grove,Plant,Cage,Order,Flask} from './model'
const cage=(now:number):Cage=>({level:1,target:-1,next:now+16000,cursor:0,catches:[]})
export const seedling=(id:number,t:number):Plant=>({id,bloom:0,gift:0,path:0,next:t+30000,stored:0,tonic:-1,charges:0})
export function start(t:number):Grove{
 const beds:(Plant|null)[]=Array(16).fill(null)
 for(const [i,k] of [[4,0],[5,3],[6,1],[7,4],[8,2],[10,5]])beds[i]={...seedling(k*4,t),stored:1}
 const cages=[cage(t),cage(t)]
 cages[1].catches=[0]
 return {version:17,experiments:freshExperiments(),sky:freshSky(),net:newNet(),journey:newJourney(),seals:freshSeals(),hunts:newHunts(),journal:newJournal(),clock:t,beds,size:8,stock:[],supply:12,materials:Array(6).fill(1),wings:zeros(wingNames.length),cages,
 known:Array.from({length:24},(_,i)=>i%4===0),caught:[true,...Array(wingNames.length-1).fill(false)],brews:zeros(11),twins:zeros(11),bottles:zeros(55),job:null,queue:[],watered:0}
}
