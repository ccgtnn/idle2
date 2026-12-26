import type {Hero} from '../../core/cast'

export const factions=['Охотницы','Исследовательницы','Целительницы','Ленивые','Пробуждённые'] as const
export const ranks=['SSR','SR','R'] as const
type Rank=typeof ranks[number]
type Faction=typeof factions[number]
type Row=readonly [number,string,string,string,Faction,Rank]
type Entry={number:number,name:string,file:string,gameId?:Hero}
type Manifest={images:Entry[],faction:string}
const catalogs=import.meta.glob<Manifest>('../../../art/{ssr,sr,r}/*/manifest.json',{eager:true,import:'default'})
const images=import.meta.glob<string>('../../../art/{ssr,sr,r}/*/*.webp',{eager:true,import:'default'})
// Stable catalog numbers are independent of save and summon IDs.
const lineup:Row[]=[
 [1,'Веста','нага','Снайпер',factions[0],'SSR'],
 [2,'Райна','тигрица','Воительница',factions[0],'SSR'],
 [3,'Кайя','фея','Перехватчица',factions[0],'SSR'],
 [4,'Рута','нага','Таран',factions[0],'SSR'],
 [5,'Никса','нага','Диверсантка',factions[0],'SSR'],
 [6,'Фрея','нага','Вожак',factions[0],'SSR'],
 [7,'Юна','нага','Истребительница яда',factions[0],'SSR'],
 [8,'Брида','нага','Ловчая',factions[0],'SSR'],
 [9,'Эстель','русалка','Дуэлянтка',factions[0],'SSR'],
 [10,'Сафира','нага','Добивание',factions[0],'SSR'],
 [11,'Селестия','нага','Маг',factions[1],'SSR'],
 [12,'Тильда','фея','Инженер',factions[1],'SSR'],
 [13,'Марен','русалка','Акустик',factions[1],'SSR'],
 [14,'Одетта','нага','Навигатор',factions[1],'SSR'],
 [15,'Искра','нага','Подрывница',factions[1],'SSR'],
 [16,'Виола','нага','Иллюзионистка',factions[1],'SSR'],
 [17,'Нелла','нага','Контролёр',factions[1],'SSR'],
 [18,'Дара','нага','Археолог',factions[1],'SSR'],
 [19,'Лиора','фея','Хронометрист',factions[1],'SSR'],
 [20,'Зора','нага','Аналитик',factions[1],'SSR'],
 [21,'Мэйлин','нага','Полевой врач',factions[2],'SSR'],
 [22,'Нерис','русалка','Спасательница',factions[2],'SSR'],
 [23,'Флора','фея','Садовница',factions[2],'SSR'],
 [24,'Сана','нага','Регенератор',factions[2],'SSR'],
 [25,'Беата','нага','Алхимик',factions[2],'SSR'],
 [26,'Тайра','нага','Хранительница',factions[2],'SSR'],
 [27,'Ива','нага','Оберег',factions[2],'SSR'],
 [28,'Кора','русалка','Парамедик',factions[2],'SSR'],
 [29,'Люцетта','нага','Донор энергии',factions[2],'SSR'],
 [30,'Рената','нага','Хирург',factions[2],'SSR'],
 [31,'Дрёма','нага','Контрудар',factions[3],'SSR'],
 [32,'Плюма','фея','Уклонение',factions[3],'SSR'],
 [33,'Грета','нага','Крепость',factions[3],'SSR'],
 [34,'Мокка','нага','Засада',factions[3],'SSR'],
 [35,'Соль','русалка','Замедление',factions[3],'SSR'],
 [36,'Джуна','нага','Отложенный урон',factions[3],'SSR'],
 [37,'Петра','нага','Отражение',factions[3],'SSR'],
 [38,'Фиби','фея','Воровка',factions[3],'SSR'],
 [39,'Лота','нага','Связывание',factions[3],'SSR'],
 [40,'Нума','нага','Пассивная поддержка',factions[3],'SSR'],
 [41,'Астрая','фея','Гравитация',factions[4],'SSR'],
 [42,'Вейра','нага','Эхо',factions[4],'SSR'],
 [43,'Элида','русалка','Управление приливом',factions[4],'SSR'],
 [44,'Роксана','драконица','Смена стойки',factions[4],'SSR'],
 [45,'Оникс','ворона','Возвращение',factions[4],'SSR'],
 [46,'Иней','снежная лисица','Заморозка',factions[4],'SSR'],
 [47,'Кицуна','рыжая лисица','Перенос эффектов',factions[4],'SSR'],
 [48,'Тесса','саламандра','Разлом брони',factions[4],'SSR'],
 [49,'Луми','медуза','Проводник молний',factions[4],'SSR'],
 [50,'Хельга','манул','Страж времени',factions[4],'SSR'],
 [1,'Эйра','волчица','Защитница',factions[0],'SR'],
 [2,'Севра','нага','Загонщица',factions[0],'SR'],
 [3,'Вельма','фея','Сетемётчица',factions[0],'SR'],
 [1,'Мира','кошка','Лучница',factions[0],'R'],
 [2,'Шана','нага','Копейщица',factions[0],'R'],
 [4,'Ривена','нага','Магнитчица',factions[1],'SR'],
 [5,'Сильва','русалка','Гидрограф',factions[1],'SR'],
 [6,'Брина','нага','Энтомолог',factions[1],'SR'],
 [3,'Энни','фея','Сигнальщица',factions[1],'R'],
 [4,'Делла','нага','Землемер',factions[1],'R'],
 [7,'Лисса','лисица','Целительница',factions[2],'SR'],
 [8,'Ясна','нага','Костоправ',factions[2],'SR'],
 [9,'Мелисса','фея','Пчеловод',factions[2],'SR'],
 [5,'Агата','нага','Аптекарка',factions[2],'R'],
 [6,'Рони','русалка','Санитарка',factions[2],'R'],
 [10,'Тася','нага','Засадница',factions[3],'SR'],
 [11,'Нивея','нага','Хранительница покоя',factions[3],'SR'],
 [12,'Элирия','фея','Уклонистка',factions[3],'SR'],
 [7,'Бонита','нага','Привратница',factions[3],'R'],
 [8,'Лианна','нага','Запасливая',factions[3],'R'],
]
export function catalog(rows:Row[]){
 const cards=rows.map(([number,name,kind,role,faction,rank])=>({
  key:rank+':'+number,number,name,kind,role,faction,rank
 }))
 if(new Set(cards.map(c=>c.key)).size!==cards.length)throw Error('Повтор номера в альбоме')
 return cards
}
const cards=catalog(lineup)
const art=new Map<string,{src:string,id?:Hero}>()
for(const [path,group] of Object.entries(catalogs)){
 const rank=path.split('/').at(-3)?.toUpperCase()
 for(const item of group.images){
  const key=rank+':'+item.number
  const card=cards.find(c=>c.key===key)
  const src=images[path.replace('manifest.json',item.file)]
  if(!src||art.has(key)||!card||group.faction!==card.faction||card.name!==item.name)
   throw Error('Некорректная иллюстрация '+key)
  art.set(key,{src,id:item.gameId})
 }
}
export const album=cards.map(c=>({...c,...art.get(c.key)}))
export const portrait=(id:Hero)=>album.find(card=>card.id===id)?.src
