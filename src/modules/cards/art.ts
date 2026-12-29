const images=import.meta.glob<string>('../../../art/cards/*.webp',{query:'?inline',eager:true,import:'default'})
export const portrait=(art:string)=>images['../../../art/cards/'+art+'.webp']??images['../../../art/cards/cultist.webp']
