// Act I, route v1. Keep the enemies and rewards stable for saved victories.
import { castIds } from '../../../core/cast'
import { simulate, type Input, type Team, version } from '../../../modules/battle'
import { credit, type Wallet } from '../../../modules/inventory/wallet'
import { workshops, rescued } from './workshops'
import { chapterOf, chapterSize, withinChapter, type CampaignState, type CampaignReceipt } from '../../progress/campaign'

const river = [
  ['Пустая пристань', [72], 'Лодочник просит плату за переправу. Я смотрю вниз. Под лодкой сухой песок. «С вас полцены, командир. Дальше понесу».'],
  ['След на глине', [72], 'К полудню вода вернулась. На шесте осталась полоса свежей глины выше моей головы. Великану здесь едва по щиколотку.'],
  ['Камышовый дозор', [73], 'Из камышей доносится спор. Рыбаки с левого берега обвиняют правый. Правый берег занят тем же самым.'],
  ['Порванная сеть', [72,72], 'Сеть вывернуло против течения. В узлах застряли щепки с обеих пристаней. Ночью река текла вверх.'],
  ['Медный поплавок', [71], 'Тварь уносит в зубах медный шар. На боку шара две риски. Между ними нацарапано слово «Паводок».'],
  ['Ночной караул', [73,72], 'Ждём на пристани. Ровно в полночь в лесу трижды стучит металл. Вода начинает уходить.'],
  ['Обратный ход', [72,73], 'Бросаю за борт щепку. Она обгоняет лодку, сворачивает в заводь и исчезает под корнями.'],
  ['Мельничный рукав', [71,72], 'Колесо старой мельницы крутится назад. Мельник уверяет, что к утру вся мука снова станет зерном.'],
  ['Затопленный сад', [70,72], 'В саду висят мокрые корзины. Староста показывает зарубки на стволе. «Каждую ночь вода доходит ровно досюда».'],
  ['Страж брода', [70,73], 'За спиной Панцирника в камне обнаружилась решётка. Между прутьями пройдёт разве что мышь. Все поворачиваются ко мне.'],
  ['По ту сторону', [72,72,73], 'Я протискиваюсь внутрь с верёвкой на поясе. На стене тянется поручень. Впервые здесь мне удобно за него держаться.'],
  ['Гул в стене', [71,72,73], 'В трубе нарастает гул. Дёргаю верёвку, и отряд вытаскивает меня наружу за миг до удара воды.'],
  ['Ржавые ворота', [70,72,72], 'Под мхом проступает знак с медного поплавка. По канавкам в камне можно проследить, куда уходила река.'],
  ['Ложная тревога', [70,71,72], 'Шкала у входа показывает наводнение. Вода далеко внизу. Стрелка дрожит у верхней риски.'],
  ['Сторожевой пост', [71,71,73], 'В караулке лежит журнал дежурств. Последняя запись гласит «Заклинило датчик. Утром пришлют мастера».'],
  ['Сухой колодец', [70,71,72,72], 'Спускаюсь по цепи. Между рычагом и стеной застряла ветка. Фонарь выхватывает внизу две пары глаз.'],
  ['Машинный зал', [71,71,72,73], 'Вынимаю ветку. Стрелка падает, но насос продолжает работать. Из глубины отвечает знакомый тройной стук.'],
  ['Запасной затвор', [70,71,73,72], 'На стене план водовода. Если открыть боковой канал, можно вернуть воду до рассвета.'],
  ['Последний рычаг', [70,71,72,73,72], 'Отряд тянет цепь, я отпускаю защёлку. Затвор поднимается на ладонь. Из-под него выскальзывает огромная лапа.'],
  ['Страж шлюза', [74], 'Страж заслоняет проход. «Аварийный сброс. Не приближаться». За стеной скрипят лодки. До рассвета осталось совсем немного.'],
] as const
const savedBoats = 'Вода подхватила лодки и мягко поставила их к пристани. Лодочник вернул мне полмонеты. На рассвете оба берега прислали гонцов. Теперь каждый требует отдать шлюз ему.'
export const route=[...river,...workshops] as const
export const chapters=[
  {name:'Суд над рекой',ending:savedBoats},
  {name:'Нижний ярус',ending:rescued},
] as const
export const kind = (n:number) => n%chapterSize===0 ? 'Босс' : n%5===0 ? 'Элита' : 'Бой'
export function prize(n:number):Wallet {
  const x=n%chapterSize===0?4:n%5===0?2:1
  return {gold:120*x,xp:180*x,...(chapterOf(n)===2 && n%5===0 ? {essence:400} : {}),
    ...(withinChapter(n)===1||n%5===0 ? {ticket_normal:1} : {})}
}
export function point(n:number) {
  if(!Number.isInteger(n)||n<1||n>route.length)throw Error('Неизвестный этап')
  const [title,ids,story]=route[n-1]
  const chapter=chapterOf(n),local=withinChapter(n)
  const level=chapter===1?1+Math.floor((local-1)/5):local<=10?5:6
  const power=n===1?700:n===2?800:1000+(local-1)*5
  const bonus=local===chapterSize?60:local%5===0?20:0
  const enemies=ids.map((id,i)=>({
    id, level, stars:1, power,
    health:Math.round(power*(i===0 ? 1+bonus/100 : 1)),
  }))
  const ending=local===chapterSize?chapters[chapter-1].ending:undefined
  return {n,chapter,local,chapterName:chapters[chapter-1].name,ending,bonus,
    title,story,enemies,level,kind:kind(n),amounts:prize(n)}
}
export function challenge(n:number, team:Team, manual:boolean, commands:Input['commands']=[]):Input {
  return {version,teams:[team,point(n).enemies],manual,commands,seed:Math.imul(n+709,2654435761)>>>0}
}
export function win(state:CampaignState,n:number,input:Input,at:number):CampaignReceipt {
  if(n!==(state.campaignStage??0)+1||!Number.isSafeInteger(at)||at<0)throw Error('Этап недоступен')
  const team=input.teams[0]
  if(team.length!==5||input.commands.length>4500)throw Error('Некорректная запись боя')
  const expected=challenge(n,team.map(u=>{
    if(!u)return null
    const hero=state.party?.book[castIds[u.id]]
    if(!hero)throw Error('Героиня недоступна')
    return {id:u.id,level:hero.level,stars:hero.stars}
  }),input.manual,input.commands)
  if(JSON.stringify(expected)!==JSON.stringify(input)||simulate(expected).winner!=='A')
    throw Error('Победа не подтверждена')
  const amounts=prize(n)
  state.wallet=credit(state.wallet,amounts)
  state.campaignStage=n
  if(n%chapterSize===0)state.maxReachedChapter=Math.max(chapterOf(n+1),state.maxReachedChapter)
  return {type:'campaign',version:1,stage:n,input:expected,at,amounts}
}

export function rewardText(n:number) {
  const {gold,xp,essence,ticket_normal}=prize(n)
  return `+${gold} золота · +${xp} опыта`+(essence?' · +'+essence+' эссенции':'')+(ticket_normal?' · +1 билет':'')
}
