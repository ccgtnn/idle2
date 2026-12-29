<script setup lang="ts">
import Facade from './Facade.vue'
import {type Farm,buildings,sites,recipes,products,perks,stat,baseStat,statAt,levelRank,visualTier,branches,selectedPaths,masteries} from './index'
import Upgrade from './Upgrade.vue'
import Mastery from './Mastery.vue'
import Icon from './Icon.vue'
defineProps<{s:Farm}>()
const emit=defineEmits<{act:[message:string,success?:string]}>()
</script>
<template>
<details><summary>Все этапы и правила</summary>
 <p>У каждого здания 10 уровней. На IV и VII выбери специализацию, на X доступно мастерство. Рецепты открываются на IV, VII и IX; дополнительные станки — на VI и X.</p>
 <p>Оплаченные партии проходят общую очередь. Повозка платит только по возвращении, а бонусы гильдии — после полной поставки. Открытые здания и рынок не останавливают время.</p>
 <p>Задания фермы и сезонные испытания доступны сверху. Сохранение, перенос партии и пауза — в меню.</p>
</details>
<p class="development-total">Уровни хозяйства · {{sites.reduce((n,b)=>n+s.levels[b]+1,0)}} / 60</p>
<section v-for="b in sites" :key="b" class="plans">
 <div class="planHead">
  <div><strong>{{buildings[b][0]}} · {{levelRank(s.levels[b])}}</strong><br>{{buildings[b][4]}} {{stat(s,b)}}</div>
 </div>
 <div class="models">
  <div v-for="(label,lv) in ['I–III','IV–VI','VII–X']" :key="label" :aria-current="visualTier(s.levels[b])===lv">
   <div class="model" :class="['site-'+b,'lv'+lv]">
    <Facade :site="b" :level="lv"/>
   </div>
   {{label}}<span v-if="visualTier(s.levels[b])===lv"> ✓</span>
  </div>
 </div>
 <div class="stat-note">{{buildings[b][4]}} {{baseStat(b,0)}} → {{baseStat(b,1)}} → {{baseStat(b,2)}} · далее до X</div>
 <div class="levels-grid">
  <div v-for="n in 10" :key="n" :class="{achieved:s.levels[b]>=n-1,current:s.levels[b]===n-1,choice:n===4||n===7}" :title="'Уровень '+levelRank(n-1)">
   <b>{{levelRank(n-1)}}</b><span>{{statAt(s,b,n-1)}}</span>
  </div>
 </div>
 <div v-if="b==='oven'||b==='mill'||b==='dairy'" class="recipe-road">
  <span v-for="r in Object.values(recipes).filter(r=>r.site===b&&r.unlock&&!r.apiary)" :key="r.output" :class="{unlocked:s.levels[b]>=(r.unlock??0)}"><Icon :n="products[r.output][2]"/>{{levelRank(r.unlock??0)}} · {{products[r.output][0]}}</span>
  <span :class="{unlocked:s.levels[b]>=5}">VI · 2 рабочих места</span>
  <span :class="{unlocked:s.levels[b]>=9}">X · 3 рабочих места</span>
 </div>
 <div v-if="b==='cart'" class="recipe-road"><span v-for="lv in [3,6,8]" :key="lv" :class="{unlocked:s.levels.cart>=lv}">{{levelRank(lv)}} · новые заказы</span></div>
 <div v-for="(perk,i) in perks[b]" :key="i" class="tierPerk" :class="{unlocked:s.levels[b]>i}"><strong>{{i===0?'II':'III'}}</strong> {{perk}}</div>
 <div v-if="selectedPaths(s,b).length" class="active-paths"><span v-for="path in selectedPaths(s,b)" :key="path.stage"><b>{{path.name}}</b> · {{path.detail}}</span></div>
 <details class="branch-preview"><summary>Специализации IV и VII</summary>
  <div v-for="stage in (['iv','vii'] as const)" :key="stage" class="branch-stage">
   <b>{{stage==='iv'?'IV':'VII'}}</b>
   <p v-for="(option,key) in branches[b][stage]" :key="key"><span>{{s.paths[b]?.[stage]===key?'✓ ':''}}{{option.name}}</span> · {{option.detail}}</p>
  </div>
 </details>
 <details v-if="s.levels[b]<9" class="branch-preview"><summary>Мастерство X · два варианта</summary><div class="branch-stage"><p v-for="m in masteries[b]" :key="m.name"><span>{{m.name}}</span> · {{m.detail}}</p></div></details>
 <Upgrade :s="s" :site="b" road @act="emit('act',$event)"/>
 <Mastery :s="s" :site="b" @done="emit('act','',$event)"/>
</section>
</template>
<style>
.plans{padding:10px 0;border-top:1px solid #ffce7747}
.planHead{display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:clamp(12px,3.4cqw,15px);color:#c1e2dd}
.planHead strong{font-size:1.2em;color:#ffdf99}
article.road .planHead button{margin:0;width:auto;padding:0 9px;color:#ffdf99;white-space:nowrap}
.planHead i{width:23px}
.models{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:7px}
.models>div{border:1px solid #497776;background:#062e30;border-radius:12px;text-align:center;color:#bcdad1;font:bold 13px/1.6 Georgia,serif}
.models [aria-current=true]{background:radial-gradient(ellipse at center,#537844,#124e41);color:#ffe7a9;border-color:#ffce69}
.model{position:relative;aspect-ratio:1;width:88%;margin:4% auto 0}
.model i{width:100%;display:block}
.tierPerk{font-size:12px;color:#b4cfca;margin-top:5px}.tierPerk strong{display:inline-block;min-width:24px;color:#ffdf99}.tierPerk.unlocked{color:#b8f1a8}
.recipe-road{display:flex;flex-wrap:wrap;gap:4px;margin:7px 0;font-size:11px;color:#a9c5ba}.recipe-road span{display:flex;align-items:center;gap:3px;border:1px solid #5d8376;border-radius:6px;padding:2px 5px}.recipe-road .unlocked{color:#c5eeac;background:#235641}.recipe-road i{width:22px}
.development-total{color:#cce9db;font-size:13px}
.stat-note{font-size:11px;color:#b9d9cc;margin:5px 0 3px}
.levels-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;margin:4px 0 8px}
.levels-grid>div{background:#073638;border:1px solid #4b706d;border-radius:7px;text-align:center;padding:3px 1px;font-size:10px;color:#b5d4cb}
.levels-grid b,.levels-grid span{display:block}
.levels-grid span{font-variant-numeric:tabular-nums;font-size:12px}
.levels-grid .achieved{color:#bff3af;background:#20513c}
.levels-grid .current{border-color:#ffcf72;color:#ffe3a0}
.levels-grid .choice b{color:#ffd888}
article.road .branch-preview{margin:5px 0}
.branch-preview summary{font-size:12px}
.branch-stage{font-size:11px;font-weight:500;margin:4px 0;color:#c5e0d2}
.branch-stage>b{color:#ffe1a0}
.branch-stage p{margin:3px 0 3px 12px}
.branch-stage p span{color:#ffe8b3;font-weight:650}
.road>header{position:sticky;top:-3.6cqw;background:#0c504f;z-index:2}
</style>
