import type {Item,Site} from './catalog'

// A caller can request the successful outcomes of just one command or tick.
export type FarmEvent =
 | {kind:'pickup',item:Item,x:number,y:number}
 | {kind:'crafted',site:Site,item:Item,qty?:number,lane?:number}
 | {kind:'sale',amount:number}
 | {kind:'escape',icon:number,x:number,y:number,loot?:Item}
