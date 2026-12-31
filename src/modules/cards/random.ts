// The same explicit battle seed drives deck order and random effects.
export interface SeedState {seed:number}
export function advanceSeed(state:SeedState,count:number):number{
 state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0
 return Math.floor(state.seed/4294967296*count)
}
export function shuffleDeck<T>(state:SeedState,deck:T[]):void{
 for(let i=deck.length-1;i>0;i--){const j=advanceSeed(state,i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
}
