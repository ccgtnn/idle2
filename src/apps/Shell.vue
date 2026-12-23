<script setup lang="ts">
import {ref,type Component} from 'vue'
import {DiaryScreen,type journal} from '../modules/special/ui'
import Clearing from './Clearing.vue'

const props=defineProps<{now:()=>number,today:string,openDiary:(date:string)=>ReturnType<typeof journal>,
 direct?:boolean,extra?:{title:string,panel:Component},backup?:Component,background?:string,music?:string}>()
const inside=ref(false)
let session:ReturnType<typeof journal>|undefined
function enter(){
 session??=props.openDiary(props.today)
 inside.value=true
}
function home(){inside.value=false}
if(props.direct)enter()
</script>
<template>
 <Clearing v-if="!inside" :background="background" :music="music" @open="enter"/>
 <!-- Keep drafts and scroll position when the player visits the clearing. -->
 <div v-if="session" v-show="inside">
  <DiaryScreen :session="session" :today="today" :now="now" :home="home" :backup="backup" :extra="extra"/>
 </div>
</template>
