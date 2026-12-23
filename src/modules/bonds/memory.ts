export const moves={
 promise:'Дать обещание',free:'Оставить вечер свободным',
 arrive:'Прийти до первого огонька',miss:'Пропустить вечер',
 sorry:'Попросить прощения',dismiss:'Отмахнуться',share:'Поделиться воспоминанием',
 listen:'Остаться рядом',visit:'Встретиться ещё раз',confess:'Признаться в любви',stay:'Заварить чай'
}
export type Move=keyof typeof moves
export type Memory=readonly Move[]
export function promise(m:Memory){
 if(!m.includes('promise'))return 'none'
 if(m.includes('arrive'))return 'kept'
 return m.includes('miss')?'broken':'pending'
}
export function choices(m:Memory,canConfess:boolean):Move[]{
 switch(m.length){
  case 0:return ['promise','free']
  case 1:return ['arrive','miss']
  case 2:return promise(m)==='broken'?['sorry','dismiss']:['share','listen']
  case 3:return ['visit']
  case 4:return canConfess?['confess','stay']:['stay']
  default:return []
 }
}
