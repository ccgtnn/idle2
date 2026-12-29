<script setup lang="ts">
import {sec} from './layout'
import {ref} from 'vue'
import {hasBranch,perkText,untilPerk,untilExtra,selectedPaths,autoUnlocked,productionAuto,setProductionAuto,refillThreshold,type Farm,type Site,type Item,products,craft} from './index'
import Automation from './Automation.vue'
import WellPanel from './WellPanel.vue'
import Trade from './Trade.vue'
import Recipes from './Recipes.vue'
import ProductionStatus from './ProductionStatus.vue'
import Upgrade from './Upgrade.vue'
import Mastery from './Mastery.vue'
const props=defineProps<{s:Farm,tab:Site,scenario:boolean}>()
const emit=defineEmits<{feedback:[text:string],close:[],openSite:[site:Site],save:[]}>()
const managing=ref(false)
const error=ref('')
const failed=ref<Item|null>(null)
function act(message:string,success=''){
 failed.value=null
 error.value=message
 if(message)return
 emit('close')
 emit('feedback',success)
}
function produce(item:Item){
 const s=props.s
 error.value=craft(s,item)
 failed.value=error.value?item:null
 if(!error.value)emit('feedback',(s.waiting[props.tab]?.length?'В очереди или в работе · ':'Готовится · ')+products[item][0])
}
</script>
<template>
<button v-if="tab==='store'" class="manage-entry" :aria-expanded="managing" @click="managing=!managing;error=''">{{managing?'← К складу':'Автоматизация'}}</button>
<Automation v-if="managing" :s="s" @save="emit('save')" @open="emit('openSite',$event)"/>
<template v-else>
<p v-if="s.levels[tab]>0" class="perk-current">
 <template v-if="tab==='well'">Автонаполнение при {{refillThreshold(s)}} воды</template>
 <template v-else-if="(tab==='mill'||tab==='dairy')&&s.levels[tab]>=3">{{tab==='mill'?'Экономный помол':'Увеличенный выход'}}</template>
 <template v-else-if="tab==='oven'&&hasBranch(s,'oven','vii','b')">Автоповтор с 3 ожидающими партиями</template>
 <template v-else>{{perkText(tab,s.levels[tab])}}</template>
 <template v-if="(tab==='mill'||tab==='dairy'||tab==='oven')&&untilPerk(s,tab)"> · {{untilPerk(s,tab)===1?'Бонус в следующей партии':'До бонуса: '+untilPerk(s,tab)}}</template>
 <template v-if="(tab==='mill'||tab==='dairy'||tab==='oven')&&untilExtra(s,tab)"> · Доп. выход через {{untilExtra(s,tab)}} парт.</template>
</p>
<details v-if="selectedPaths(s,tab).length" class="path-details"><summary>Специализации · {{selectedPaths(s,tab).map(p=>p.name).join(' / ')}}</summary><div class="active-paths"><span v-for="path in selectedPaths(s,tab)" :key="path.stage"><b>{{path.name}}</b> · {{path.detail}}</span></div></details>
<p v-if="tab==='store'&&s.guardUntil>s.tick" class="perk-current">Охрана склада · {{sec(s.guardUntil-s.tick)}}</p>
<Trade :allow-special="!scenario&&!s.campaign" @save="emit('save')" v-if="tab==='cart'||tab==='store'" :s="s" :market="tab==='cart'" @open-site="emit('openSite',$event)" @act="act($event,'В пути · '+s.payment+' мон. через '+sec(s.trip))"/>
<WellPanel v-if="tab==='well'" :s="s" @act="act" @save="emit('save')"/>
<ProductionStatus v-if="tab==='oven'||tab==='mill'||tab==='dairy'" :s="s" :site="tab"/>
<button v-if="(tab==='oven'||tab==='mill'||tab==='dairy')&&autoUnlocked(s,tab)" class="perk-switch" :disabled="!s.last[tab]" :aria-pressed="productionAuto(s,tab)" :aria-label="tab==='oven'?'Автоповтор пекарни':tab==='mill'?'Автоповтор мельницы':'Автоповтор сыроварни'" @click="setProductionAuto(s,tab,!productionAuto(s,tab))">Автоповтор · {{productionAuto(s,tab)?'вкл.':'выкл.'}}<span v-if="s.last[tab]"> · {{products[s.last[tab]!][0]}}</span><span v-else> · выбери рецепт</span></button>
<Recipes :allow-apiary="!scenario&&!s.campaign" v-if="tab==='oven'||tab==='mill'||tab==='dairy'" :s="s" :site="tab" :error="error" :failed="failed" @start="produce"/>
<Upgrade :s="s" :site="tab" @act="act"/>
<Mastery :s="s" :site="tab" @done="emit('feedback',$event)"/>
<p v-if="error&&!failed" role="alert">{{error}}</p>
</template>
</template>
