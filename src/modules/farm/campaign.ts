// Scenarios run the same authoritative farm rules, with an independent local result ledger.
import {initial,type Farm} from './farm-state'
import {animal} from './herd'
import {adopt} from './helpers'
import {seasonMetrics,seasonTier} from './calendar'
import type {Item} from './catalog'
import type {SaveData,FarmPreferences} from './save'

type Goal={label:string,target:number,read:(f:Farm)=>number}
const sold=(item:Item,label:string,target:number):Goal=>({label,target,read:f=>f.sold[item]??0})
const made=(item:Item,label:string,target:number):Goal=>({label,target,read:f=>f.crafted[item]??0})
type Definition={name:string,icon:number,start:string,tip:string,gold:number,silver:number,limit:number,goals:Goal[]}
export const scenarios={
 market:{name:'Первые поставки',icon:68,start:'60 мон. · 2 курицы · базовые здания',tip:'Голод смертелен. Корми животных и получи 180 монет выручки.',gold:750,silver:1200,limit:1800,goals:[{label:'Выручка, мон.',target:180,read:f=>f.revenue}]},
 dairy:{name:'Молочный двор',icon:20,start:'80 мон. · корова и курица · сыроварня II · 2 молока',tip:'Корми корову, перерабатывай молоко и отправляй сыр на рынок.',gold:1200,silver:1800,limit:2700,goals:[sold('cheese','Сыра продано',4),made('cheese','Сыра изготовлено',4)]},
 bakery:{name:'Тёплый хлеб',icon:63,start:'90 мон. · 1 курица · мельница и пекарня II · зерно и яйца',tip:'Выращивай пшеницу, мели муку и пеки хлеб. Само зерно цель не заменяет.',gold:900,silver:1500,limit:2400,goals:[sold('bread','Хлеба продано',5),made('flour','Муки изготовлено',5)]},
 guard:{name:'Лесной караул',icon:42,start:'70 мон. · 2 курицы · собака · готовая ловушка',tip:'Поймай лису и медведя, забери клетки и доставь обе на рынок.',gold:950,silver:1400,limit:2100,goals:[sold('fox','Лис поймано и продано',1),sold('bear','Медведей поймано и продано',1)]},
 guild:{name:'Гильдейский обоз',icon:68,start:'100 мон. · 2 курицы · повозка IV · репутация 5 · часть груза',tip:'Возьми контракт трактира, приготовь недостающие товары и завези весь груз несколькими рейсами.',gold:1100,silver:1800,limit:3000,goals:[{label:'Контракт трактира',target:1,read:f=>f.guild.receipts.filter(r=>r.id==='inn').length}]}
} satisfies Record<string,Definition>
export type ScenarioId=keyof typeof scenarios
export const scenarioIds=Object.keys(scenarios) as ScenarioId[]
export type Medal='gold'|'silver'|'bronze'
export const medalNames:Record<Medal,string>={gold:'Золото',silver:'Серебро',bronze:'Бронза'}
export type CampaignResult={kind:'won',tick:number,medal:Medal}|{kind:'timeout'|'lost',tick:number}
export type Run={id:ScenarioId,data:SaveData,result:CampaignResult|null}
export type CampaignState={records:Partial<Record<ScenarioId,{tick:number,medal:Medal}>>,run:Run|null}
export const emptyCampaign=():CampaignState=>({records:{},run:null})
export const unlocked=(state:CampaignState,id:ScenarioId)=>scenarioIds.includes(id)&&scenarioIds.slice(0,scenarioIds.indexOf(id)).every(k=>!!state.records[k])
export function medalFor(id:ScenarioId,tick:number):Medal{
 const d=scenarios[id];return tick<=d.gold?'gold':tick<=d.silver?'silver':'bronze'
}
export function scenarioProgress(id:ScenarioId,f:Farm){
 const goals=scenarios[id].goals.map(g=>({label:g.label,target:g.target,current:g.read(f)}))
 return {goals,done:goals.every(g=>g.current>=g.target),fraction:goals.reduce((sum,g)=>sum+Math.min(1,g.current/g.target),0)/goals.length,remaining:Math.max(0,scenarios[id].limit-f.tick)}
}
export function startScenario(id:ScenarioId,prefs:FarmPreferences):Run{
 const f=initial(id==='market'),number=scenarioIds.indexOf(id)+1
 f.seed=271+number*17;f.season.seed=103+number*29
 if(id==='dairy'){
  f.money=80;f.animals[0]=animal(1,true,36,48);f.levels.dairy=1;f.levels.store=1;f.levels.cart=1;f.stock={milk:2}
 }else if(id==='bakery'){
  f.money=90;f.animals.splice(1,1);f.levels.mill=1;f.levels.oven=1;f.levels.store=1;f.stock={wheat:4,egg:2}
 }else if(id==='guard'){
  f.money=100;adopt(f,'dog');f.money=70;f.levels.store=1;f.levels.cart=1;f.armed=true
 }else if(id==='guild'){
  f.money=100;f.levels.store=2;f.levels.cart=3;f.paths.cart={iv:'a'};f.levels.mill=1;f.levels.oven=1;f.completed=[2,2,1]
  f.stock={bread:4,cake:3,egg:4,wheat:8,flour:2}
 }
 f.calendar.tier=seasonTier(f.levels.cart);f.calendar.baseline=seasonMetrics(f)
 return {id,data:{farm:f,prefs:{...prefs,wheat:false,paused:false}},result:null}
}
// Run only after the authoritative 100ms step. A finished receipt is immutable.
export function settleScenario(state:CampaignState,previousHerd:number){
 const run=state.run
 if(!run||run.result)return null
 const f=run.data.farm,{id}=run
 const result:CampaignResult|null=id==='market'&&f.animals.length<previousHerd?{kind:'lost',tick:f.tick}:
  scenarioProgress(id,f).done?{kind:'won',tick:f.tick,medal:medalFor(id,f.tick)}:
  f.tick>=scenarios[id].limit?{kind:'timeout',tick:f.tick}:null
 if(!result)return null
 run.result=result;f.campaign=false
 if(result.kind==='won'&&(!state.records[id]||state.records[id]!.tick>result.tick))state.records[id]={tick:result.tick,medal:result.medal}
 return result
}
