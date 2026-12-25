import {createApp,h} from 'vue'
import Battle from './src/apps/game/defense/Battle.vue'
import atlas from './defense-cast.webp'
const team=['Арбалетчица','Перехватчица','Ловчая','Подрывница','Артиллеристка','Чародейка'].map((name,skill)=>({name,id:String(skill),stars:[4,3,3,4,5,5][skill],copies:skill<2?2:1,skill}))
createApp({render:()=>h(Battle,{team,atlas,trial:true})}).mount('#app')
