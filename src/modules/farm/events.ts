import type {Item,Site} from './catalog'

// A caller can request the successful outcomes of just one command or tick.
export type FarmEvent =
 | {kind:'pickup',item:Item,x:number,y:number}
 | {kind:'crafted',site:Site,item:Item}
 | {kind:'sale',amount:number}
