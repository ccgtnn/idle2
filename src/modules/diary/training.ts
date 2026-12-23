export const exercises={pushups:'Отжимания',squats:'Приседания',abs:'Пресс'}
export type Exercise=keyof typeof exercises
export type Training={kind:'training',strength:boolean}&Record<Exercise,number>
export const emptyTraining=():Training=>({kind:'training',strength:false,pushups:0,squats:0,abs:0})
export const active=(t:Training)=>t.strength||t.pushups+t.squats+t.abs>0
export function validateTraining(t:Training){
 if(typeof t.strength!=='boolean'||(Object.keys(exercises) as Exercise[]).some(k=>!Number.isSafeInteger(t[k])||t[k]<0))
  throw Error('Проверьте количество повторений')
}
