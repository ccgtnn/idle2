export const pool={
 cel:{name:'Селестия',weight:1,rank:'SSR'},tiger:{name:'Райна',weight:1,rank:'SSR'},
 wolf:{name:'Эйра',weight:1,rank:'SR'},fox:{name:'Лисса',weight:1,rank:'SR'},cat:{name:'Мира',weight:1,rank:'R'}
} as const
export type Hero=keyof typeof pool
