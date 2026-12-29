// Personal relic v1: these values are part of recorded battle inputs.
import {castIds,type Hero} from './cast'
export const relicLevel=20
type Definition={name:string,mark:string,color:string,skills:readonly number[],effect:string,value:number}
const relics:Partial<Record<Hero,Definition>>={
 ssr01:{name:'Тетива сумерек',mark:'➶',color:'#dbb5ff',skills:[4],effect:'Ульта: за каждую ступень прицеливания +45% атаки вместо +35%.',value:.45},
 cel:{name:'Осколок двух лун',mark:'☾',color:'#a4dfff',skills:[2],effect:'Авто II: отражённая волна наносит 90% атаки вместо 60%.',value:.9},
 ssr21:{name:'Чаша гостеприимства',mark:'⚱',color:'#9bebb1',skills:[2],effect:'Авто II: в чаше накапливается 120% атаки вместо 90%. Предел прежний.',value:1.2},
 ssr31:{name:'Перо спящей звезды',mark:'✦',color:'#f4b5e3',skills:[1,2],effect:'Авто I и II: щит при усыплении равен 28% здоровья вместо 20%.',value:.28},
 ssr41:{name:'Сфера малой орбиты',mark:'◉',color:'#ffe1a0',skills:[4],effect:'Ульта: оглушение длится 2 с вместо 1,5 с.',value:20},
}
export const relicFor=(id:Hero)=>Object.hasOwn(relics,id)?relics[id]:undefined
export const battleRelic=(id:number)=>relicFor(castIds[id])
export type RelicDefinition=Definition
export type RelicAction='awaken'|'equip'|'remove'
