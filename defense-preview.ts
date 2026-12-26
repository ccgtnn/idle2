import {createApp,h} from 'vue'
import Battle from './src/apps/game/defense/Battle.vue'
import mage from './defense-mage.webp'
import artillery from './defense-artillery.webp'
import bomber from './defense-bomber.webp'
import fairy from './defense-fairy.webp'
import ranger from './defense-ranger.webp'
import atlas from './defense-cast.webp'
const team=['Арбалетчица','Перехватчица','Ловчая','Подрывница','Артиллеристка','Чародейка'].map((name,skill)=>({name,id:String(skill),stars:[4,3,3,4,5,5][skill],copies:skill<2?2:1,skill}))
createApp({render:()=>h(Battle,{team,atlas,ranger,fairy,bomber,mage,artillery,trial:true})}).mount('#app')
