import {limit,resources} from './catalog'
import type {Grove} from './model'

// Until the supply contract is agreed, only the garden pays for substrate.
export function compost(g:Grove,id:number){
 if(!Number.isInteger(id)||id<0||id>=resources.length||!g.materials[id]||g.supply>limit-2)return false
 g.materials[id]--
 g.supply+=2
 return true
}
