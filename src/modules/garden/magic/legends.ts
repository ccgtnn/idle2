import {hour,sail,hive,eye} from './secrets'

// Stable inventory IDs. These visitors can only be caught on a trail.
export const legends=[
 {id:17,name:'Солнечный часовой',host:hour,bait:2,recipes:[1,4,5]},
 {id:18,name:'Серебряная луна',host:sail,bait:1,recipes:[2,6,10]},
 {id:19,name:'Медовая искра',host:hive,bait:0,recipes:[3,7,9]},
 {id:20,name:'Изумрудный взор',host:eye,bait:7,recipes:[0,4,8]}
]
export const legend=(id:number)=>legends.find(x=>x.id===id)
export const newHunts=()=>legends.map(()=>({wins:0,path:[] as number[]}))
