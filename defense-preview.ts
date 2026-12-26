import atlas from './src/apps/game/defense/defense-cast.webp'
import {createApp,h} from 'vue'
import Campaign from './src/apps/game/defense/Campaign.vue'
const team=['Арбалетчица','Перехватчица','Ловчая','Подрывница','Артиллеристка','Чародейка'].map((name,skill)=>({name,id:String(skill),stars:[4,3,3,4,5,5][skill],copies:skill<2?2:1,skill}))
createApp({render:()=>h(Campaign,{team,atlas,cleared:0,trial:true})}).mount('#app')
