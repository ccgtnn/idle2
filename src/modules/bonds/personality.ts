export const people={
 cel:{name:'Селестия',values:'Хранит мелочи на память. Для неё важнее всего держать слово.',sensitivity:12},
 tiger:{name:'Райна',values:'Любит состязания. Ценит прямоту и не терпит отговорок.',sensitivity:8}
} as const
export type Person=keyof typeof people
export const lines={cel:'Я и Селестия',tiger:'Я и Райна',pair:'Селестия и Райна'}
export type Line=keyof typeof lines
export const listener=(line:Line):Person=>line==='pair'?'cel':line
