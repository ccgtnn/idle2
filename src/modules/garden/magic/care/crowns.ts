import type {Plant} from '../model'
import {points,maxXP} from './effects'

export const crowns=['','Янтарная лоза','Крылья лазури','Грозовой аметист']
export function crownOf(p:Plant){
 const branch=p.care?.active
 return branch&&points(p,branch)===maxXP?branch:0
}
