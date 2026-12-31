import type {Hero} from '../../core/cast'
/** Design metadata, never a requirement to own both heroines or to play a card. */
export const archetypes=[
 {id:'ice',name:'Лёд',heroes:['ssr46','ssr35']},
 {id:'fire',name:'Огонь',heroes:['ssr44','ssr48']},
 {id:'copy',name:'Чужие карты',heroes:['cel','ssr38']},
 {id:'cult',name:'Культисты',heroes:['ssr42','ssr36']},
 {id:'secret',name:'Секреты',heroes:['ssr34','ssr16']},
 {id:'singleton',name:'Без повторов',heroes:['ssr26','ssr20']},
 {id:'revive',name:'Воскрешение',heroes:['ssr45','ssr30']},
 {id:'nature',name:'Природа',heroes:['ssr23','ssr25']},
 {id:'armor',name:'Броня',heroes:['ssr33','ssr27']},
 {id:'tempo',name:'Натиск',heroes:['tiger','ssr09']},
 {id:'poison',name:'Яды',heroes:['ssr07','ssr05']},
 {id:'totems',name:'Тотемы',heroes:['ssr18','ssr40']},
 {id:'handbuff',name:'Усиление руки',heroes:['ssr06','ssr29']},
 {id:'sacrifice',name:'Жертвоприношения',heroes:['ssr39','ssr47']},
 {id:'weapons',name:'Оружие',heroes:['ssr01','ssr04']},
 {id:'swarm',name:'Рой',heroes:['ssr03','ssr32']},
 {id:'restoration',name:'Исцеление',heroes:['ssr24','ssr22']},
 {id:'resonance',name:'Резонанс',heroes:['ssr13','ssr49']},
 {id:'wounded',name:'Добивание',heroes:['ssr08','ssr10']},
 {id:'mechs',name:'Механизмы',heroes:['ssr12','ssr15']},
 {id:'counter',name:'Контратака',heroes:['ssr31','ssr37']},
 {id:'maneuvers',name:'Манёвры',heroes:['ssr14','ssr43']},
 {id:'suppression',name:'Ослабление',heroes:['ssr17','ssr41']},
 {id:'wards',name:'Обереги',heroes:['ssr21','ssr28']},
 {id:'manaflow',name:'Поток маны',heroes:['ssr19','ssr50']},
] as const satisfies readonly {id:string;name:string;heroes:readonly [Hero,Hero]}[]
export const archetypeFor=(hero:Hero|''|undefined)=>archetypes.find(a=>a.heroes.some(id=>id===hero))
export const pairedHero=(hero:Hero|''|undefined):Hero|undefined=>archetypeFor(hero)?.heroes.find(id=>id!==hero)
export const singletonFocus=(hero:Hero|''|undefined)=>archetypeFor(hero)?.id==='singleton'
