<script setup lang="ts">
import {computed,ref} from 'vue'
import {portrait} from '../../../core/gallery'
import {pool} from '../../../core/cast'
import {firstActEnd,assaultStage,lastCampaignStage,withinChapter,chapterOf,type Choice} from '../../progress/campaign'
import type {Progress} from '../../progress/session'
import {plans} from './voyage'
import {actName,roads,sceneAt} from './story'

const props=defineProps<{stage:number,team:number[],progress:Progress}>()
const journey=computed(()=>props.progress.current.value)
const scene=computed(()=>sceneAt(props.stage,props.team,journey.value))
const planning=computed(()=>props.stage===assaultStage)
const options=computed(()=>planning.value?plans:roads)
const picked=computed(()=>planning.value?journey.value?.assault:journey.value?.destination)
const descriptions={...roads,...plans}
const pending=ref<Choice>()
const saving=ref(false)
const error=ref('')
async function confirm(){
  if(!pending.value||saving.value)return
  saving.value=true
  try { await props.progress.setDestination(pending.value) }
  catch { error.value='Не удалось сохранить маршрут. Попробуйте ещё раз.' }
  finally {saving.value=false}
}
</script>

<template>
  <section v-if="scene" class="passage">
    <small>{{actName(stage)}} · {{chapterOf(stage)}}–{{withinChapter(stage)}}</small>
    <h3>{{scene.title}}</h3>
    <p>{{scene.text}}</p>
    <div class="remark" v-if="scene.speaker">
      <img :src="portrait(scene.speaker)" alt="">
      <div><b>{{pool[scene.speaker].name}}</b><p>{{scene.line}}</p></div>
    </div>
    <template v-if="stage===firstActEnd||planning">
      <div v-if="picked" class="road">
        <h3>{{descriptions[picked].title}}</h3><p>{{descriptions[picked].text}}</p>
        <small v-if="!planning">Акт I завершён · Скорость ×4 доступна</small>
      </div>
      <div v-else class="road">
        <small>{{planning?'Последние пять боёв и финал зависят от плана.':'Путь определит первые три главы акта II.'}} После подтверждения выбор сохранится.</small>
        <div class="options">
          <button v-for="(road,key) in options" :key="key" :disabled="saving"
            :aria-pressed="pending===key" @click="pending=key">{{road.title}}</button>
        </div>
        <button v-if="pending" class="confirm" :disabled="saving" @click="confirm">{{planning?'Утвердить план':'Подтвердить путь'}}</button>
        <p v-if="error" role="alert">{{error}}</p>
      </div>
    </template>
    <div class="road" v-if="stage===lastCampaignStage"><small>Акт II завершён</small></div>
  </section>
</template>

<style scoped>
.passage{margin:12px;padding:14px;border-radius:16px;background:linear-gradient(135deg,#1c4041,#10283c);border:1px solid #826d49;color:#f7e9d3;text-align:left}
small{color:#acd8c8;letter-spacing:.02em;font:13px/1.45 system-ui}
h3{margin:4px 0 8px;font:22px/1.16 Georgia;color:#ffda96}
.passage p{font:17px/1.42 Georgia;color:#fff1de;text-align:left;margin:0}
.remark{margin-top:12px;display:flex;align-items:center;gap:10px;background:#081c2980;border-radius:12px;padding:10px;font-size:13px;color:#ffda96}
.remark img{width:48px;height:48px;border:1px solid #b4945f;border-radius:50%;object-fit:cover;object-position:center 5%}
.remark p{font-size:16px}
.road{border-top:1px solid #637367;margin-top:12px;padding-top:10px}
.road small{display:block;margin:6px 0}
.options{display:flex;gap:6px;margin:8px 0}
.road button{flex:1;padding:6px;min-height:44px;font:14px system-ui;border:1px solid #c7a567;border-radius:10px;color:#ffda96;background:#11263d;cursor:pointer}
.road button[aria-pressed=true],.road button.confirm{background:#ffda96;color:#10283c}
.confirm{width:100%}
</style>
