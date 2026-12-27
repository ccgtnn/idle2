<script setup lang="ts">
import {ref,shallowRef,onUnmounted,type Component} from 'vue'
import {DiaryScreen,type Session} from '../modules/special/ui'
import Clearing from "./Clearing.vue"
const stock=ref<InstanceType<typeof Rewards>>()
import Rewards from './progress/Rewards.vue'
import type {Progress} from './progress/session'

const props=defineProps<{now:()=>number,today:string,progress:Progress,transfer?:Component,
 away?:number,homeView?:Component,direct?:boolean,extra?:{title:string,panel:Component},backup?:Component,music?:string}>()
const inside=ref(!!props.direct)
const session=shallowRef<Session>()
props.progress.load().then(value=>session.value=value)
onUnmounted(()=>props.progress.close())
function home(){inside.value=false}
</script>
<template>
 <component :is="homeView" :away="away" v-if="!inside&&homeView" :progress="progress" :now="now" @open="inside=true" @crew="stock?.crew($event)" @stock="stock?.open($event)"/>
 <Clearing v-else-if="!inside" :music="music" @open="inside=true"/>
 <p v-if="inside&&!session">Открываем дневник…</p>
 <div v-if="session" v-show="inside">
  <DiaryScreen :session="session" :today="today" :now="now" :home="home" :backup="backup" :extra="extra"/>
 </div>
 <Rewards ref="stock" :starter="!!homeView" :progress="progress" :inside="inside||!!homeView" >
  <component v-if="transfer" :is="transfer"/>
 </Rewards>
</template>

