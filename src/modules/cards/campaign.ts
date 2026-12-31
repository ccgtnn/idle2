import {citadelStages} from './campaign-citadel'
import {riftStages} from './campaign-rift'
import {catalog} from './catalog'
import {startBattle} from './engine'
import {battleDeck,type CustomBattleDeck} from './decks'
import {trainingDeck} from './scenario'
import type {ArenaId} from './arena'
import type {Battle,HeroPowerId,HeroStars} from './model'

export const campaignChapters=[
 {id:'order',number:'I',name:'След Скверны',description:'Путь к сердцу ордена',completed:'Архонт повержен',art:'boss-archon',victory:'Глава I завершена. Открыт путь за Разлом.'},
 {id:'rift',number:'II',name:'За гранью Разлома',description:'В глубинах тайного ордена',completed:'Разлом запечатан',art:'boss-hierophant',victory:'Глава II завершена. Разлом запечатан. Открыта Цитадель Скверны.'},
 {id:'citadel',number:'III',name:'Цитадель Скверны',description:'Последняя твердыня Ордена',completed:'Владыка повержен',art:'boss-sovereign',victory:'Глава III завершена. Владыка Скверны повержен.'},
] as const
export type ChapterId=typeof campaignChapters[number]['id']
interface Stage {
 id:string;chapter:ChapterId;name:string;role:string;art:string;arena:ArenaId;health:number;armor:number;
 power:HeroPowerId;intro:string;tactic:string;deck:readonly string[];seed:number
}
// The deck lists are deliberate encounter scripts, rather than AI-controlled hidden information.
const deck=(...groups:readonly string[][])=>groups.flat()
export const campaignStages=[
 {id:'novice',chapter:'order',name:'Послушник',role:'Дозор у ворот',art:'boss-novice',arena:'forest',health:18,armor:0,power:'priest',intro:'След Скверны ведёт к заброшенному лесному святилищу.',tactic:'Слабо защищён, но восстанавливает здоровье. Не давайте ему собрать отряд.',seed:101,deck:deck(['cultist','cultist','cultist-guard','cultist'],['cultist','cultist-guard','cultist','cultist'],['cultist-guard','cultist','cultist','cultist-guard'])},
 {id:'huntress',chapter:'order',name:'Ловчая',role:'Лесная засада',art:'boss-huntress',arena:'forest',health:22,armor:0,power:'order-snare',intro:'На тропе срабатывают ловушки. Охотница ордена ждёт в тени.',tactic:'Секреты и заморозка. Не оставляйте ударную силу в одном существе.',seed:102,deck:deck(['cultist','snare-thread','cultist','order-chain'],['thorn-ambush','cultist-guard','false-trail','cultist'],['order-chain','cultist-guard','snare-thread','cultist'],['thorn-ambush','cultist-guard','order-chain','cultist'])},
 {id:'knight',chapter:'order',name:'Чёрный рыцарь',role:'Врата кузни',art:'boss-knight',arena:'forge',health:25,armor:2,power:'order-bulwark',intro:'Путь в подземелья охраняет рыцарь в тяжёлой броне.',tactic:'Броня, провокация и оружие. Разрушайте защиту и берегите здоровье героя.',seed:103,deck:deck(['cultist','cultist-guard','order-blade','cultist'],['order-knight','cultist-guard','cultist','order-blade'],['order-knight','cultist','cultist-guard','order-blade'],['cultist','order-knight','cultist-guard','cultist'],['order-blade','cultist','order-knight','cultist-guard'])},
 {id:'cantor',chapter:'order',name:'Певец усопших',role:'Склеп ордена',art:'boss-cantor',arena:'observatory',health:28,armor:0,power:'order-echo',intro:'Из древних могил раздаётся хор. Каждая павшая тень лишь усиливает обряд.',tactic:'Создаёт культистов и возвращает погибших. Массовый урон контролирует рой.',seed:104,deck:deck(['cultist','cultist','cultist-guard','order-necromancer'],['echo-warden','cultist','order-necromancer','cultist-guard'],['echo-rite','cultist','order-necromancer','echo-warden'],['cultist','order-necromancer','cultist-guard','echo-rite'],['cultist','echo-warden','order-necromancer','cultist-guard'],['echo-rite','cultist'])},
 {id:'inquisitor',chapter:'order',name:'Инквизитор',role:'Зал приговора',art:'boss-inquisitor',arena:'dawn',health:30,armor:2,power:'order-brand',intro:'Инквизитор раскрывает истинную цель ордена: разжечь Скверну в сердце Фелларии.',tactic:'Сильный прямой урон и ловушки. Исцеление, щиты и быстрый натиск помогают выжить.',seed:105,deck:deck(['cultist','cultist-guard','order-brand','snare-thread'],['order-blade','cultist','order-knight','order-brand'],['thorn-ambush','cultist-guard','order-brand','order-blade'],['cultist','order-knight','order-brand','cultist-guard'],['false-trail','order-brand','cultist','order-knight'],['order-brand','cultist-guard','order-blade','cultist'])},
 {id:'archon',chapter:'order',name:'Архонт Скверны',role:'Сердце ордена',art:'boss-archon',arena:'ice',health:36,armor:3,power:'order-judgment',intro:'Портал уже открыт. Победите Архонта, пока Скверна не прорвалась наружу.',tactic:'Массовый урон, тяжёлые аватары и возрождение. Не выкладывайте всю руку под один приговор.',seed:106,deck:deck(['cultist','cultist-guard','order-brand','cultist'],['order-knight','order-necromancer','order-chain','order-brand'],['order-avatar','cultist','order-blade','order-knight'],['order-necromancer','order-brand','order-avatar','cultist-guard'],['order-chain','order-knight','order-brand','order-avatar'],['cultist','order-necromancer','order-avatar','order-blade'],['order-brand','cultist-guard','order-knight','order-avatar'])},
 ...riftStages,
 ...citadelStages,
] as const satisfies readonly Stage[]
export type StageId=typeof campaignStages[number]['id']
export type CampaignStage=typeof campaignStages[number]
export interface CampaignProgress {version:1;cleared:StageId[]}
export const emptyCampaign=():CampaignProgress=>({version:1,cleared:[]})
export const stageMeta=(id:unknown)=>campaignStages.find(s=>s.id===id)
export const chapterMeta=(id:ChapterId)=>campaignChapters.find(c=>c.id===id)!
export const chapterStages=(id:ChapterId)=>campaignStages.filter(s=>s.chapter===id)
export function chapterSelection(progress:CampaignProgress,id:ChapterId):StageId{
 const stages=chapterStages(id)
 return (stages.find(s=>stageStatus(progress,s.id)==='available')??(stages.every(s=>stageStatus(progress,s.id)==='cleared')?stages.at(-1):stages[0]))!.id
}
export function previousChapter(id:ChapterId){const i=campaignChapters.findIndex(c=>c.id===id);return i>0?campaignChapters[i-1]:undefined}
export function chapterInfo(progress:CampaignProgress,id:ChapterId){
 const stages=chapterStages(id)
 const cleared=stages.filter(s=>stageStatus(progress,s.id)==='cleared').length
 return {cleared,total:stages.length,locked:stageStatus(progress,stages[0].id)==='locked'}
}
export function victoryMessage(id:StageId){
 const stage=stageMeta(id)
 return stage&&chapterStages(stage.chapter).at(-1)?.id===id?chapterMeta(stage.chapter).victory:'Победа над орденом. Следующий бой доступен.'
}
// Keep only a valid consecutive prefix; corrupt/unrecognized records never unlock a later stage.
export function normalizeCampaign(value:unknown):CampaignProgress{
 if(!value||typeof value!=='object'||!('version' in value)||value.version!==1||!('cleared' in value)||!Array.isArray(value.cleared))return emptyCampaign()
 const claimed=new Set(value.cleared)
 const cleared:StageId[]=[]
 for(const stage of campaignStages){if(!claimed.has(stage.id))break;cleared.push(stage.id)}
 return {version:1,cleared}
}
export function stageStatus(progress:CampaignProgress,id:StageId):'cleared'|'available'|'locked'{
 const n=normalizeCampaign(progress).cleared.length,i=campaignStages.findIndex(s=>s.id===id)
 return i<0||i>n?'locked':i<n?'cleared':'available'
}
export function recordVictory(progress:CampaignProgress,id:StageId,battle:Battle):CampaignProgress{
 const clean=normalizeCampaign(progress)
 return battle.winner===0&&stageStatus(clean,id)==='available'?{version:1,cleared:[...clean.cleared,id]}:clean
}
export function mergeCampaign(a:CampaignProgress,b:CampaignProgress):CampaignProgress{
 const left=normalizeCampaign(a),right=normalizeCampaign(b)
 return left.cleared.length>=right.cleared.length?left:right
}
export function campaignBattle(roster:readonly HeroStars[],id:StageId,progress:CampaignProgress,focus?:HeroStars['id'],unique?:boolean,paired=false,custom?:CustomBattleDeck,opening=false){
 const stage=stageMeta(id)
 if(!stage||stageStatus(progress,id)==='locked')throw Error('Stage locked')
 const player=custom?battleDeck(catalog,roster,custom):trainingDeck(roster,focus,unique,paired)
 if(!player.length)throw Error('Empty deck')
 return startBattle(catalog,[player,stage.deck],{seed:custom?.seed??stage.seed,opening,shuffle:custom?[true,false]:false,health:[24,stage.health],armor:[0,stage.armor],powers:['mage',stage.power]})
}
