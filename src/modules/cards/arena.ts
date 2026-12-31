// Identifiers remain stable for saved cosmetic settings.
export const arenas=[
 {id:'tavern',name:'Таверна',base:'#3f2113',accent:'#e7b373'},
 {id:'forest',name:'Лесной алтарь',base:'#102e26',accent:'#b5d88f'},
 {id:'ice',name:'Ледяной предел',base:'#112f4a',accent:'#a8ddff'},
 {id:'forge',name:'Кузня Скверны',base:'#311818',accent:'#f78a4a'},
 {id:'observatory',name:'Обсерватория',base:'#2c1538',accent:'#e7bf89'},
 {id:'dawn',name:'Зал рассвета',base:'#503c2b',accent:'#ffdc92'}
] as const
export type ArenaId=typeof arenas[number]['id']
export const defaultArena:ArenaId='forest'
export const arenaMeta=(id:unknown)=>arenas.find(a=>a.id===id)??arenas[1]
