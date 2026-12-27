import atlas from './src/apps/game/defense/defense-cast.webp'
import {createApp,h,ref} from 'vue'
import Campaign from './src/apps/game/defense/Campaign.vue'
const team=['Арбалетчица','Перехватчица','Ловчая','Подрывница','Артиллеристка','Чародейка'].map((name,skill)=>({name,id:String(skill),stars:[18,3,3,4,5,5][skill],copies:skill<2?2:1,skill}))
import Battle from './src/apps/game/defense/Battle.vue'
import ranger from './src/apps/game/defense/defense-ranger.webp'
import fairy from './src/apps/game/defense/defense-fairy.webp'
import bomber from './src/apps/game/defense/defense-bomber.webp'
import artillery from './src/apps/game/defense/defense-artillery.webp'
import mage from './src/apps/game/defense/defense-mage.webp'
const variant=ref(0),intro=ref(true)
createApp({render:()=>intro.value
 ?h(Battle,{team,atlas,ranger,fairy,bomber,artillery,mage,stage:1,trial:true,direct:true,onClose:()=>intro.value=false})
 :h(Campaign,{team,atlas,cleared:variant.value===7?5:0,trial:true,variant:variant.value===7?0:variant.value},{
 default:()=>h('button',{style:'font:600 13px system-ui;padding:5px',onClick:()=>variant.value=(variant.value+7)%8},variant.value===7?'Флаги 5/12':'Метки '+(variant.value||'✦'))
})}).mount('#app')
