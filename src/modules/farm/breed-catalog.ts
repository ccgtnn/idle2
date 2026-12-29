// Rare breeds reuse the animated silhouettes, with a distinct crest in both renderers.
export const breeds={
 sapphire:{name:'Сапфировая курица',cow:false,price:150,item:'sapphireEgg',icon:102,color:'#4bcaff',tone:'hue-rotate(175deg) saturate(1.3)',counterTone:'hue-rotate(-175deg)',collection:'poultry'},
 lunar:{name:'Лунная корова',cow:true,price:220,item:'lunarMilk',icon:103,color:'#d4b4ff',tone:'hue-rotate(250deg) saturate(1.25)',counterTone:'hue-rotate(-250deg)',collection:'dairy'}
} as const
export type Breed=keyof typeof breeds
export const breedIds=Object.keys(breeds) as Breed[]
export const breedForIcon=(n:number)=>n===102?'sapphire':n===103?'lunar':undefined
export const baseBreedIcon=(n:number)=>n===102?9:n===103?19:n
