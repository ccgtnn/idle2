export type Report={slot:number,actions:number[]}
// Order doubles as save IDs. Each specimen studies a single ingredient in either role.
export const studies=[
 {name:'Точный удар',item:0,foe:0,q:0,goal:'Победи за 7 ходов или быстрее',wing:16},
 {name:'Второе дыхание',item:2,foe:0,q:0,goal:'Победи и восстанови хотя бы 35 ОЗ',wing:13},
 {name:'Янтарный щит',item:3,foe:1,q:1,goal:'Победи и дважды прими удар под заслоном',wing:11},
 {name:'Споровый разряд',item:5,foe:2,q:1,goal:'Победи в ход срабатывания бури',wing:15},
 {name:'Огненный натиск',item:4,foe:3,q:2,goal:'Победи за 7 ходов или быстрее',wing:14},
 {name:'Двойная буря',item:1,foe:4,q:2,goal:'Победи и вызови две бури',wing:12}
]
export const freshReports=()=>studies.map(():Report|null=>null)
