import {makeBook} from './book'
import {tracks,scent,song,dance,storm,cherry,knock,episode,type Card} from './atlas'
import {mill,millClosing,knowsPortage} from './adventures'
import {cup} from './cup'
import {sequence,riverOutcome} from './forest'
import {turn,type Step} from './steps'
import {maze,stop,page,decoy,seventh,cups,type History} from './firstYear'

const cover=()=>[turn(['В лагере меня звали командиром. Я помнил, как наложить шину на сломанную ногу, как ночью вести людей по реке без огня. А вот кого я вёл и куда мы так спешили, вспомнить не мог. Иногда мне снилось, как я считаю в темноте. На слове «один» я всегда просыпался.', 'В то утро я ушёл за водой раньше остальных. У ручья ещё стоял туман. Обратно я решил срезать путь через поляну и почти дошёл до опушки, когда услышал скрип пера.',cup.intro,cup.opening,cup.prompt].join('\n\n'),
 ...cup.branches.map(b=>[b.answer,[b.response,b.action,b.closing,b.ending].join('\n')] as [string,string]))]
const chapter=(title:string,setting:string)=>episode(title,'Пока я считаю',setting,'','','','','')
const cupCard=chapter('Под чашкой',cup.setting)
const glass=chapter('Под стеклом','Конец лета · Терраса Селестии')
const name=chapter('По его просьбе','Осень · лаборатория над рекой')
const visit=chapter('Первый визит','Начало зимы · Окно кабинета')
const voice=chapter('Голос в камышах','Первая оттепель · Пристань у мельницы')
const door=chapter('Седьмой','После грозы · Окно на террасе')
const tea=chapter('Две чашки','Год спустя · Под старым дубом')
type Scene={stage:number;card:Card;line:string;write?:(h:History)=>Step[]}
export const scenes:Scene[]=[
 {stage:0,card:cupCard,line:'Образец № 17',write:cover},
 {stage:0,card:tracks,line:'Образец № 17'},
 {stage:0,card:mill,line:'Люди с переправы'},
 {stage:1,card:scent,line:'Образец № 17'},
 {stage:1,card:glass,line:'Железная дверь',write:maze},
 {stage:2,card:song,line:'Железная дверь'},
 {stage:2,card:name,line:'Железная дверь',write:stop},
 {stage:3,card:visit,line:'Дом над рекой',write:page},
 {stage:3,card:voice,line:'Люди с переправы',write:decoy},
 {stage:4,card:dance,line:'Дом над рекой'},
 {stage:5,card:storm,line:'Дом над рекой'},
 {stage:5,card:door,line:'Железная дверь',write:seventh},
 {stage:6,card:cherry,line:'Дом над рекой'},
 {stage:6,card:knock,line:'Дом над рекой'},
 {stage:6,card:tea,line:'Образец № 17',write:cups}
]
export const celestia=makeBook({
 id:'celestia',revision:4,name:'Селестия',title:'Пока я считаю',decisions:77,
 intro:'В первый день она назвала меня семнадцатым. Своего имени я ей тогда не сказал.'
},scenes,(scene,{at,answer,record})=>{
  const {card}=scene
  const river=riverOutcome(answer)
  const memory:History={
   river,boot:record(cupCard)===0,caught:at(scent,3)===0,
   paid:record(mill)===0,delivery:at(mill,2)===0&&at(mill,6)===0,told:at(mill,5)===0,portage:knowsPortage(at(mill,3)??1,at(mill,4)??1),
   wax:record(song)===1,leaves:at(song,4)===1,hand:at(name,0)===0,
   map:record(visit)===0,call:at(voice,2)===0,witness:at(voice,3)===0,
   shadows:record(dance)===0,held:at(storm,4)===0,first:record(door)===0,
   tree:record(cherry)??0,knock:record(knock)===0
  }
  const steps=scene.write?.(memory)
  return {steps,river,legacy(i){
    const part=sequence(card,answer)[i]
    if(i===0&&card===dance){
     const trust=memory.witness?'Всякий раз у двери она снимала с цепочки оба ключа и отдавала мне. Я сперва клал их в карман. Потом привык вешать на гвоздь у входа.':'С тех пор как я попросил её не записывать меня без спроса, она при мне даже птиц записывала только с моего разрешения. Однажды редкая белая цапля так и улетела, пока Селестия ругалась вполголоса, а я спросонья соображал, чего она хочет.'
     part.opening='После той истории с охотницей я месяц обходил её дом стороной. А потом у меня разболелся зуб. На четвёртую ночь я всё-таки дошёл до её крыльца. Селестия усадила меня у лампы и до рассвета меняла холодные примочки. Я спросил, почему она не приходила на переправу. «Хотела. Только ты ведь даже сейчас у меня сидишь лицом к двери». На следующий вечер я пришёл без всякой причины.\n'+trust+'\n\nВ канун праздника реки '+part.opening
    }
    if(i===0&&card===tracks)part.opening=cup.branches[memory.boot?0:1].echo+'\n\n'+part.opening
    return part
  },closing(answers){
    if(card===tracks)return sequence(card,answer).at(-1)!.closing
    if(card===mill)return millClosing(answers,river)
    return ''
  }}
},({record})=>record(tea)===0?'Книга на двоих':'С вашего места')
