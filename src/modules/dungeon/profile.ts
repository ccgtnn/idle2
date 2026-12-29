import {type Growth} from './tree'
import {minute} from '../../core/time'
import {type Daily} from "./depths"
import {type Battle} from './battle'
import {type Board} from './index'
export const portals=[3,7,11]
export const healStep=6*minute
export type Run={fight:Battle,board:Board}
export type Profile=Growth&{
 daily?:Daily,version:1,carry?:number,stamp:number,hp:number,day:string,used:number,crystals:number,
 inventory:Record<number,number>,best:number,starts:number,wins:number,
 gold:number,ore:number,run:Run|null
}
