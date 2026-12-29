<script setup lang="ts">
import {ref,toRaw,watch,computed,shallowReactive,onBeforeUnmount} from 'vue'
import {browserSlot,downloadSnapshot} from '../../core/browser-snapshot'
import {farmDesk} from './farm-desk'
import {campaignKey} from './campaign-save'
import type {ScenarioId} from './campaign'
import type {SaveData} from './save'
import CampaignMenu from './CampaignMenu.vue'
import FieldControls from './FieldControls.vue'
import {advanceFrame,fieldHint} from './feedback'
import FarmScene from './FarmScene.vue'
import FarmHeader from './FarmHeader.vue'
import {saveKey,type Farm} from './index'
import {craft,bestLoad,ship,slots,waterCost,refill,claimEgg,type Site,initial,collect,products,storeCage} from './index'
import {gesture} from './sweep'
import {plantAtTap} from './planting'
import Effects from './Effects.vue'
import {sec} from './layout'
import {project} from './motion'
import type {FarmEvent} from './events'
import './motion.css'
import './predators.css'
import Sound from './Sound.vue'
import {graphicsMode,nextGraphics} from './graphics-mode'
import Panel from './Panel.vue'
// The herd has one visual update per tick. Observe membership, not every steering adjustment.
function newFarm(campaign=false,restored?:Farm){
 const farm=restored??initial(campaign)
 farm.animals=shallowReactive(farm.animals)
 return farm
}
const slot=browserSlot(saveKey)
// Device preference, intentionally independent of portable farm snapshots.
const visualSlot=browserSlot('idle2.fellaria.effects.v1')
const graphics=ref(graphicsMode(visualSlot.read()))
const lowEffects=computed(()=>graphics.value==='low')
function toggleEffects(){
 graphics.value=nextGraphics(graphics.value)
 visualSlot.write(graphics.value)
}
const campaignSlot=browserSlot(campaignKey),desk=farmDesk(slot,campaignSlot)
const {restored,badSave}=desk.free
const saveView=ref(desk.view()),campaignView=ref(desk.campaign.view()),campaignState=ref(desk.state())
const scenario=ref<ScenarioId>(),campaignMenu=ref(false)
const s=ref(newFarm(false,restored?.farm)),tab=ref<Site|'shop'|'road'|'journey'|'encounter'|'calendar'|'scenario'|'apiary'|null>(null)
const paused=ref(restored?.prefs.paused??false)
const effects=ref<InstanceType<typeof Effects>|null>(null)
const session=ref(0)
const worldReady=ref(false)
const canvasField=computed(()=>graphics.value==='canvas'&&worldReady.value)
watch([session,graphics],()=>{worldReady.value=false},{flush:'sync'})
const events:FarmEvent[]=[]
function publish(){
 for(const event of events)effects.value?.add(project(event),s.value.tick)
 events.length=0
}
function pickup(id?:number){
 const msg=id===undefined?storeCage(s.value,events):collect(s.value,id,events)
 publish()
 note(msg,msg?180:id===undefined?760:820)
}
function restart(campaign=false){
 const seed=s.value.season.seed
 session.value++;sweep.cancel();events.length=0;dock.value=false;s.value=newFarm(campaign);s.value.season.seed=seed*16807%2147483647;paused.value=false;wheat.value=false;until.value=0;tab.value=null
 saveNow(badSave==='invalid')
}
function openSite(site:Site,repeat:boolean){
 const f=s.value
 if(site==='well'&&!f.water&&!f.refill&&waterCost(f)>0){
  note(refill(f)||'Набираем воду · '+sec(f.refill))
  return
 }
 const item=f.last[site]
 if(repeat&&item){
  const error=craft(f,item)
  note(error||'Повтор · '+products[item][0],error?180:820)
  return
 }
 dock.value=false
 tab.value=site
}
function market(repeat:boolean){
 const f=s.value
 if(repeat&&!f.trip){
  const goods=bestLoad(f)
  if(slots(goods)){
   note(ship(f,goods)||'В пути · '+f.payment+' мон. через '+sec(f.trip))
   return
  }
 }
 dock.value=true
 tab.value='cart'
}
const dock=ref(false)
const wheat=ref(restored?.prefs.wheat??false),message=ref(badSave?'Проверь сохранение в меню':restored?'Партия восстановлена':''),until=ref(s.value.tick+30)
const directFeedback=ref(false)
const sound=ref<InstanceType<typeof Sound>|null>(null)
const muted=ref(restored?.prefs.muted??false)
const prefs=()=>({muted:muted.value,wheat:wheat.value,paused:paused.value})
function syncViews(){
 const next=desk.view(),old=saveView.value
 if(next.status!==old.status||next.problem!==old.problem||next.backupReady!==old.backupReady)saveView.value=next
 if(campaignMenu.value){campaignView.value=desk.campaign.view();campaignState.value=desk.state()}
}
function saveNow(recover=false){desk.persist(toRaw(s.value),prefs(),recover);syncViews()}
function applyFarm(data:SaveData|undefined,stop:boolean){
 session.value++;sweep.cancel();events.length=0;tab.value=null;dock.value=false
 s.value=newFarm(false,data?.farm)
 muted.value=data?.prefs.muted??muted.value;wheat.value=data?.prefs.wheat??false;paused.value=stop
 until.value=0;message.value=''
}
function loadSnapshot(text:string|null){
 if(desk.active()){loadCampaign(text);return}
 const data=desk.freeLoad(text)
 if(!data){syncViews();return}
 applyFarm(data,true);saveNow(badSave==='invalid');saveView.value=desk.free.afterImport()
}
function openCampaign(){saveNow();campaignMenu.value=true;syncViews()}
function launch(id:ScenarioId|null){
 saveNow()
 const data=desk.enter(id,prefs())
 if(!data)return
 scenario.value=desk.state().run!.id;campaignMenu.value=false;applyFarm(data,false);saveNow()
}
function leaveCampaign(save=true){
 if(save)saveNow()
 const data=desk.leave();scenario.value=undefined;campaignMenu.value=false
 applyFarm(data,true);saveNow()
}
function closeCampaign(){
 if(desk.active()&&desk.state().run?.result){leaveCampaign();return}
 campaignMenu.value=false
}
function loadCampaign(text:string|null){
 if(!desk.importCampaign(text)){syncViews();return}
 if(desk.active()){
  const run=desk.state().run
  if(!run){leaveCampaign(false);return}
  scenario.value=run.id;applyFarm(run.data,true);campaignMenu.value=true;saveNow()
 }
 syncViews()
}
function exportCampaign(){if(desk.active())saveNow();downloadSnapshot(desk.campaignExport(),'Fellaria-campaign.json')}
function exportGame(){if(desk.active())exportCampaign();else downloadSnapshot(desk.freeExport(s.value,prefs()),'Fellaria-save.json')}
function restoreBackup(){loadSnapshot(desk.active()?desk.campaign.backup():desk.free.backup())}
const stopStorage=slot.listen(()=>{if(!desk.active())saveNow()},status=>{desk.free.statusInfo(status);syncViews()})
const stopCampaign=campaignSlot.listen(()=>{if(desk.active())saveNow()},status=>{desk.campaign.statusInfo(status);syncViews()})
onBeforeUnmount(()=>{saveNow();stopStorage();stopCampaign()})
watch([muted,wheat,paused],()=>saveNow(),{flush:'post'})
function unlock(e:PointerEvent){
 if(s.value.season.seed===17&&s.value.tick<150)s.value.season.seed=1+Math.floor(e.timeStamp*1000)%2147483646
 sound.value?.unlock()
}
function note(messageText='',hz=540,direct=false){
 if(messageText){message.value=messageText;until.value=s.value.tick+22;directFeedback.value=direct}
 sound.value?.play(hz)
}
function bonus(){
 if(claimEgg(s.value))note('Золотое яйцо · +15 монет',820)
}
function tick(){
 if(paused.value)return
 const count=s.value.animals.length
 const notices=advanceFrame(s.value,events)
 effects.value?.expire(s.value.tick)
 publish()
 for(const n of notices)note(n.text,n.hz)
 if(desk.settle(s.value,prefs(),count)){paused.value=true;campaignMenu.value=true;saveNow();return}
 if(s.value.tick%10===0)saveNow()
}
const sweep=gesture(()=>s.value,pickup,sow)
watch(tab,()=>sweep.cancel())
const encounter=computed(()=>s.value.encounter.active)
watch(encounter,current=>{if(!current&&tab.value==='encounter')tab.value=null})
watch(paused,(stop,_,cleanup)=>{
 sweep.cancel()
 if(stop)return
 const timer=setInterval(tick,100)
 cleanup(()=>clearInterval(timer))
},{immediate:true})
function sow(x:number,y:number){
 const result=plantAtTap(s.value,x,y,wheat.value)
 if(!result.ok){note(result.error,180,true);return}
 effects.value?.add({kind:'water',icon:65,...result.spot},s.value.tick)
 note((wheat.value?'Пшеница посеяна':'Трава посажена')+(result.relocated?' рядом':''),540,true)
}
const hint=computed(()=>fieldHint(s.value,message.value,until.value,wheat.value,directFeedback.value))
</script>
<template>
<main @pointerdown.capture="unlock" @pointerdown="!paused&&!tab&&sweep.begin($event)" @pointermove="sweep.move" @pointerup="sweep.end" @pointercancel="sweep.cancel" @lostpointercapture.self="sweep.cancel" :class="{paused,inspecting:!!tab&&!paused,'has-encounter':!!encounter&&!tab&&!paused,'weather-wind':s.season.active==='wind','low-effects':lowEffects,'canvas-field':canvasField}">
<Sound ref="sound" :farm="s" :quiet="muted||paused"/>
<FarmScene :key="session" :session="session" :s="s" :graphics="graphics" :paused="paused" :canvas="canvasField"
 @ready="worldReady=$event" @bonus="bonus" @open="openSite" @pickup="pickup" @feedback="note">
<Effects ref="effects"/>
<FarmHeader :s="s" :tab="tab" :scenario="scenario" @journey="tab=tab===(scenario?'scenario':'journey')?null:scenario?'scenario':'journey'" @calendar="tab=tab==='calendar'?null:'calendar'" @pause="paused=true"/>
</FarmScene>
<div v-if="hint" id="hint">{{hint}}</div>
<FieldControls :allow-apiary="!scenario&&!s.campaign" :s="s" :tab="tab" :paused="paused" :wheat="wheat" @tab="tab=$event" @market="market" @wheat="wheat=!wheat;note(wheat?'Пшеница · коснись поляны для посева':'Полив · вырастает трава')"/>
<CampaignMenu v-if="paused&&campaignMenu" :state="campaignState" :view="campaignView" :active="!!scenario" @start="launch" @resume="launch(null)" @leave="leaveCampaign()" @close="closeCampaign" @save="desk.campaignPersist();syncViews()" @export="exportCampaign" @import="loadCampaign" @restore="loadCampaign(desk.campaign.backup())"/>
<Panel v-else-if="paused" tab="pause" :scenario="scenario" @campaign="openCampaign" :graphics="graphics" @effects="toggleEffects" :s="s" :dock="false" :muted="muted" :save-status="saveView.status" :save-problem="saveView.problem" :backup="saveView.backupReady" @save="saveNow()" @export="exportGame" @import="loadSnapshot" @restore="restoreBackup" @sound="muted=!muted" @close="paused=false" @road="paused=false;tab='road'" @restart="restart"/>
<Panel v-if="tab" v-show="!paused" :scenario="scenario" @save="saveNow()" @feedback="note($event,820)" :muted="muted" @sound="muted=!muted" :key="tab" :dock="dock && tab==='cart'" :tab="tab" :s="s" @road="tab='road'" @open-site="tab=$event;dock=false" @close="tab=null" @restart="restart"/>
</main>
</template>
