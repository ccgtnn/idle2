<script setup lang="ts">
import {computed,ref} from 'vue'
import {guildRank,guildProductionPlan,recipes,buildings,contracts,tiers,contractUnlocked,activeContract,contractRemaining,contractReserve,startContract,guildBonus,guildCargo,guildPayment,shipContract,contractAuto,cancelContract,finishesContract,products,goods,slots,stat,levelRank,type Farm,type Site} from './index'
import Icon from './Icon.vue'
import {sec} from './layout'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{openSite:[site:Site]}>()
const plan=computed(()=>guildProductionPlan(p.s))
const rank=computed(()=>guildRank(p.s))
const active=computed(()=>activeContract(p.s))
const remaining=computed(()=>contractRemaining(p.s))
const reserve=computed(()=>contractReserve(p.s))
const cargo=computed(()=>guildCargo(p.s))
const goodsIn=computed(()=>goods.filter(k=>active.value?.cost[k]))
const delivered=computed(()=>slots(p.s.guild.active?.delivered??{}))
const total=computed(()=>slots(active.value?.cost??{}))
const error=ref(''),confirm=ref(false)
function act(msg:string){error.value=msg;confirm.value=false}
function accept(id:string){act(startContract(p.s,id))}
function cancel(){if(confirm.value)act(cancelContract(p.s));else confirm.value=true}
</script>
<template>
<section class="guild">
 <div class="guild-rank">
  <Icon :n="68"/>
  <div><b>{{rank.current.name}}</b><span>Репутация {{rank.points}}<template v-if="rank.next"> / {{rank.next.at}}</template></span>
   <progress v-if="rank.next" :max="rank.next.at" :value="rank.points"/>
   <span v-if="rank.next" class="next-rank">Следующий ранг · {{rank.next.name}}</span>
   <span v-else class="next-rank">+10% к премиям новых контрактов</span>
  </div>
 </div>
 <div v-if="active&&s.guild.active" class="guild-active">
  <div class="guild-heading"><div><span>Активный контракт</span><h3>{{active.name}}</h3></div><strong>{{delivered}}/{{total}}</strong></div>
  <progress class="guild-progress" :value="delivered" :max="total" aria-label="Доставлено"/>
  <div class="guild-items">
   <div v-for="k in goodsIn" :key="k" class="guild-line" :class="{fulfilled:!(remaining[k]??0)}">
    <Icon :n="products[k][2]"/><div><b>{{products[k][0]}}</b><span>Доставлено {{s.guild.active.delivered[k]??0}}/{{active.cost[k]}}<template v-if="s.guild.active.shipping&&s.cargo[k]"> · в пути {{s.cargo[k]}}</template></span></div>
    <strong>{{!remaining[k]?'✓':!reserve[k]?'В пути':'Склад '+Math.min(reserve[k]!,s.stock[k]??0)+'/'+reserve[k]}}</strong>
   </div>
  </div>
  <details class="guild-plan">
   <summary>Подготовка поставки</summary>
   <p class="guild-note">Расчёт без будущих бонусов, с учётом склада, оплаченных партий и груза в пути.</p>
   <div v-if="Object.keys(plan.raw).length" class="guild-cost"><span v-for="k in goods.filter(k=>plan.raw[k])" :key="k" :title="products[k][0]"><Icon :n="products[k][2]"/> ещё {{plan.raw[k]}}</span></div>
   <button v-for="k in goods.filter(k=>plan.batches[k])" :key="k" class="guild-plan-link" :data-plan="k" @click="emit('openSite',recipes[k].site)">
    <Icon :n="products[k][2]"/><span>{{products[k][0]}} ×{{plan.batches[k]}}<small>{{buildings[recipes[k].site][0]}}<template v-if="s.levels[recipes[k].site]<(recipes[k].unlock??0)"> · нужен {{levelRank(recipes[k].unlock??0)}}</template></small></span><b>›</b>
   </button>
   <p v-if="!Object.keys(plan.raw).length&&!Object.keys(plan.batches).length" class="guild-note">Все необходимые товары уже на складе, в работе или в пути.</p>
  </details>
  <div class="guild-prize"><span>Премия после последнего рейса</span><b>+{{s.guild.active.bonus}} <Icon :n="69"/> · +{{active.reputation}} реп.</b></div>
  <button class="guild-ship" :disabled="!!s.trip||!slots(cargo)" @click="act(shipContract(s))">
   <template v-if="s.guild.active.shipping">Доставка · {{sec(s.trip)}} · {{s.payment}} мон.</template>
   <template v-else-if="s.trip">Повозка занята · {{sec(s.trip)}}</template>
   <template v-else>Отправить {{slots(cargo)}}/{{stat(s,'cart')}} · {{guildPayment(s,cargo)}} мон.<span v-if="finishesContract(s,cargo)">Последний рейс · с премией</span></template>
  </button>
  <button v-if="s.levels.cart>=6" class="perk-switch" :aria-pressed="s.guild.auto" aria-label="Автопоставка контракта" @click="act(contractAuto(s,!s.guild.auto))">Автопоставка · {{s.guild.auto?'вкл.':'выкл.'}}</button>
  <p v-if="s.guild.auto" class="guild-note">Отправляет полный груз или всё оставшееся по контракту. Остальные автомаршруты не забирают зарезервированные товары.</p>
  <p v-else class="guild-note">Нужные товары защищены от других автоматических продаж и переработки. Ручная торговля доступна.</p>
  <div class="guild-cancel">
   <button :disabled="s.guild.active.shipping" @click="cancel">{{confirm?'Подтвердить отмену':'Отказаться от контракта'}}</button><button v-if="confirm" @click="confirm=false">Оставить</button>
  </div>
  <p v-if="confirm" class="guild-note">Прогресс контракта будет сброшен. Деньги за уже доставленные товары останутся.</p>
 </div>
 <template v-else>
  <p class="guild-note">Обычный заказ даёт 1 репутацию. Каждый рейс контракта оплачивается по цене груза, после полной поставки — премия и репутация.</p>
  <details v-for="(tier,i) in tiers" :key="tier.name" class="guild-tier" :open="contractUnlocked(s,contracts[i*3])||undefined">
   <summary><span>{{tier.name}}</span><b v-if="!contractUnlocked(s,contracts[i*3])">{{levelRank(tier.level)}} · {{tier.rep}} реп.</b><b v-else>3 заказа</b></summary>
   <div v-for="c in contracts.filter(c=>c.tier===i)" :key="c.id" class="guild-offer">
    <h3>{{c.name}}</h3>
    <div class="guild-cost"><span v-for="k in goods.filter(k=>c.cost[k])" :key="k" :title="products[k][0]"><Icon :n="products[k][2]"/> ×{{c.cost[k]}}</span></div>
    <div class="guild-offer-footer"><b>+{{guildBonus(s,c.id)}} мон. · +{{c.reputation}} реп.</b><button :disabled="!contractUnlocked(s,c)" :data-contract="c.id" @click="accept(c.id)">Принять</button></div>
   </div>
  </details>
 </template>
 <p v-if="error" role="alert">{{error}}</p>
 <details v-if="s.guild.receipts.length" class="guild-history">
  <summary>Выполнено · {{s.guild.receipts.length}}</summary>
  <div v-for="r in s.guild.receipts.slice(-5).reverse()" :key="r.serial"><span>✓ {{contracts.find(c=>c.id===r.id)?.name}}</span><b>+{{r.bonus}} мон.</b></div>
 </details>
</section>
</template>
<style>
.compact article.cart:has(.guild){max-height:70cqh;top:18%;width:min(91%,350px)}
.guild{display:grid;gap:7px;flex-shrink:0;color:#d0e7d6}
.guild-rank{display:flex;gap:9px;align-items:center;border:1px solid #d3ac5b;background:linear-gradient(135deg,#544422,#15473b);padding:7px;border-radius:10px}
.guild-rank>i{width:43px!important;flex:none}
.guild-rank>div{flex:1;min-width:0;display:grid;gap:3px}
.guild-rank b{color:#ffe0a0;font-size:15px}.guild-rank span{font-size:11px}.guild-rank .next-rank{color:#d0e1be;font-size:10px}
.guild progress{display:block;width:100%;height:6px;accent-color:#eac16b}
.guild-active{display:grid;gap:6px;border:1px solid #d4af64;border-radius:10px;padding:7px;background:#103d36}
.guild-heading,.guild-line,.guild-prize,.guild-offer-footer{display:flex;align-items:center;justify-content:space-between;gap:6px}
.guild-heading h3,.guild-offer h3{font-size:14px;color:#ffe0a0;margin:2px 0;line-height:1.2}
.guild-heading span{font-size:10px;color:#b9d8bd}.guild-heading strong{color:#ffe0a0;white-space:nowrap;font-size:14px}
.guild-items{display:grid;gap:4px}
.guild-line{border-bottom:1px solid #b3d1ac30;padding:2px 0}
.guild-line>i{width:29px!important;flex:none}
.guild-line>div{flex:1;min-width:0;display:grid;gap:2px;font-size:11px}
.guild-line>div span{font-size:10px;color:#b4cfc4}
.guild-line>strong{font-size:10px;white-space:nowrap;color:#ffcf90}
.guild-line.fulfilled>strong{color:#a7e6a6}
.guild-prize{font-size:11px;color:#b7d6c2;align-items:baseline}
.guild-prize b{color:#ffe1a0;white-space:nowrap}.guild-prize i{width:17px!important}
.guild .guild-ship{background:linear-gradient(#eebd63,#be8235);color:#372510;text-shadow:none;min-height:46px}
.guild-ship span{display:block;font-size:10px}
.guild-note{font-weight:500;font-size:11px;color:#c5ddcf;line-height:1.25;margin:1px!important}
.guild-cancel{display:flex;gap:4px}.guild .guild-cancel button{background:#173c35;color:#c8e0d1;font-size:11px;min-height:42px}
article .guild-tier,article .guild-history,article .guild-plan{margin:0;padding:5px;border:1px solid #658a755e;background:#0c3c37;border-radius:8px}
.guild-tier summary,.guild-history summary,.guild-plan summary{display:flex;justify-content:space-between;gap:6px;font-size:12px;align-items:center;padding:5px 2px;min-height:26px;cursor:pointer;color:#f6ddac}
.guild-tier summary::before{content:'▸';color:#dcb562}.guild-tier[open] summary::before{content:'▾'}
.guild-tier summary span{flex:1}.guild-tier summary b{font-size:10px;color:#c0d9c1;white-space:nowrap}
.guild-offer{display:grid;gap:4px;border-top:1px solid #7ca28b50;padding:6px 0}
.guild-cost{display:flex;flex-wrap:wrap;gap:6px;font-size:11px;color:#deebd1}
.guild-cost span{display:flex;align-items:center;gap:2px}.guild-cost i{width:25px!important}
.guild-offer-footer b{font-size:11px;color:#ffdb93}
.guild .guild-offer-footer button{width:auto;flex:none;padding:0 10px;min-height:42px;margin:0;background:linear-gradient(#326c4b,#164938);font-size:12px}
.guild-history>div{display:flex;justify-content:space-between;gap:5px;font-size:10px;padding:4px;color:#bce1b7}.guild-history b{white-space:nowrap;color:#ffe0a1}
.guild-plan .guild-plan-link{display:flex;align-items:center;gap:5px;text-align:left;min-height:42px;padding:3px;background:#20523e;margin:4px 0;color:#ffe4b1;font-size:11px}.guild-plan-link>i{width:25px!important}.guild-plan-link>span{flex:1}.guild-plan-link small{display:block;font-weight:500;font-size:10px;color:#c1e0cf}
.tradeTabs button{font-size:12px;flex:1;min-width:0;padding:2px}
</style>
