export const territories=[
 ['Тёмная опушка','Найти следы роя'],
 ['Заражённый ручей','Перерезать поток скверны'],
 ['Разлом скверны','Удержать разлом'],
 ['Старый тракт','Освободить дорогу'],
 ['Пепельные поля','Пробиться через пепел'],
 ['Подгнивающие болота','Очистить болота'],
 ['Гнездовье роя','Разрушить гнездовье'],
 ['Сердце скверны','Закрыть источник']
] as const
export const perRegion=12
export const lastStage=territories.length*perRegion
export function completed(s:{forestCleared?:true,forestStage?:number}){
 return s.forestStage??(s.forestCleared?1:0)
}
