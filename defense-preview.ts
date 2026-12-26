import atlas from './src/apps/game/defense/defense-cast.webp'
import {createApp,h,ref} from 'vue'
import Campaign from './src/apps/game/defense/Campaign.vue'
const team=['Арбалетчица','Перехватчица','Ловчая','Подрывница','Артиллеристка','Чародейка'].map((name,skill)=>({name,id:String(skill),stars:[18,3,3,4,5,5][skill],copies:skill<2?2:1,skill}))
const variant=ref(0)
createApp({render:()=>h(Campaign,{team,atlas,cleared:variant.value===7?5:0,trial:true,variant:variant.value===7?0:variant.value},{
 default:()=>h('button',{style:'font:600 13px system-ui;padding:5px',onClick:()=>variant.value=(variant.value+7)%8},variant.value===7?'Флаги 5/12':'Метки '+(variant.value||'✦'))
})}).mount('#app')
