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
// The download opens in the same player-facing campaign UI. Laboratory tools
// remain accessible only via ?lab=1, with independent progress from the game.
const lab=new URLSearchParams(location.search).get('lab')==='1'
const intro=ref(lab)
const progressKey='idle2.forestPreview.stage'
const cleared=ref(0)
if(!lab)try{cleared.value=Math.max(0,Math.min(96,Number(localStorage.getItem(progressKey))||0))}catch{}
async function save(stage:number){
 if(stage===cleared.value+1){
  cleared.value=stage
  try{localStorage.setItem(progressKey,String(stage))}catch{/* standalone may forbid local storage */}
 }
}
createApp({render:()=>intro.value
 ?h(Battle,{team,atlas,ranger,fairy,bomber,artillery,mage,stage:1,trial:true,direct:true,onClose:()=>intro.value=false})
 :h(Campaign,{team,atlas,cleared:cleared.value,preview:true,trial:lab,save:lab?undefined:save})
}).mount('#app')
