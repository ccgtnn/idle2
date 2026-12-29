const images=import.meta.glob<string>('../../../art/cards/*.webp',{query:'?inline',eager:true,import:'default'})
export const portrait=(art:string)=>images['../../../art/cards/'+art+'.webp']??images['../../../art/cards/cultist.webp']

const arenaImages=import.meta.glob<string>('../../../art/cards/arenas/*.webp',{query:'?inline',eager:true,import:'default'})
// Separate from portraits, so a missing arena never resolves to a character image.
export const arenaArt=(id:string)=>arenaImages['../../../art/cards/arenas/'+id+'.webp']??arenaImages['../../../art/cards/arenas/forest.webp']

const heroToolImages=import.meta.glob<string>('../../../art/cards/hero-tools/*.webp',{query:'?inline',eager:true,import:'default'})
export const heroToolArt=(id:string)=>heroToolImages['../../../art/cards/hero-tools/'+id+'.webp']??heroToolImages['../../../art/cards/hero-tools/weapon.webp']
