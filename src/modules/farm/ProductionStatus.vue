<script setup lang="ts">
import {computed} from 'vue'
import {activeJobs,stationLimit,queueLimit,products,type Farm,type WorkshopSite} from './index'
import {sec} from './layout'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,site:WorkshopSite}>()
const jobs=computed(()=>activeJobs(p.s,p.site))
const limit=computed(()=>stationLimit(p.s,p.site))
const queue=computed(()=>p.s.waiting[p.site]??[])
</script>
<template>
<section v-if="jobs.length||limit>1" class="production-status" role="status">
 <div v-if="limit>1" class="station-heading"><b>Рабочие места</b><strong>{{jobs.length}} / {{limit}}</strong></div>
 <div v-for="(job,i) in jobs" :key="i" class="running-job">
  <Icon :n="products[job.output][2]"/>
  <div><span>{{products[job.output][0]}}{{job.qty>1?' ×'+job.qty:''}}</span><progress :max="job.duration" :value="job.duration-job.ticks"/></div>
  <strong>{{sec(job.ticks)}}</strong>
 </div>
 <p v-if="!jobs.length" class="station-idle">Все места свободны</p>
 <div v-if="jobs.length||queue.length" class="queue-status">
  <span>Очередь {{queue.length}}/{{queueLimit(s,site)}}</span>
  <div v-if="queue.length" class="queued-jobs">
   <span v-for="(batch,i) in queue" :key="i" :title="products[batch.item][0]"><Icon :n="products[batch.item][2]"/> <template v-if="batch.qty>1">×{{batch.qty}}</template></span>
  </div>
 </div>
</section>
</template>
<style>
.production-status{padding:5px 6px;border:1px solid #80b19275;border-radius:9px;background:#093b36;display:grid;gap:4px;flex-shrink:0;color:#d6ead1;font-size:12px}
.station-heading,.running-job,.queue-status{display:flex;align-items:center;justify-content:space-between;gap:5px}
.station-heading{color:#ffe09e}
.running-job>i{width:25px!important;flex:none}
.running-job>div{flex:1;min-width:0;display:grid;gap:2px}
.running-job>div>span{font-size:11px;line-height:1.15}
.running-job progress{height:4px;width:100%;accent-color:#f7ce76}
.running-job strong,.station-heading strong{white-space:nowrap;color:#ffdfa0;font-variant-numeric:tabular-nums}
.queue-status{flex-wrap:wrap;font-size:11px;color:#bddccc}
.queued-jobs{display:flex;flex-wrap:wrap;gap:2px;align-items:center}
.queued-jobs span{font-size:10px;white-space:nowrap}
.queued-jobs i{width:18px!important}
.station-idle{font-size:11px;font-weight:500;color:#b9d9c7}
</style>
