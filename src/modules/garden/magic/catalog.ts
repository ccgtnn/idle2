// IDs are persisted. Append new entries without reordering existing rows.
export const families = ['Кристаллолист','Астролёт','Пожиратель','Янтарник','Сердце пламени','Луноспор']
export const resources = ['Кристалл','Звёздная пыль','Живица','Янтарь','Искра','Споры']
export const elements = ['Нектар','Лёд','Свет','Жизнь','Гроза','Астрал','Вода','Огонь','Яд','Земля','Тень']
export const wings = ['Медовка','Инейница','Солнцекрылка','Изумрудница','Грозница','Звёздница','Капельница','Огнекрылка','Ядовитая павлинка','Мохокрылка','Сумеречница']
export const colors = ['#ffe1a5','#a9e9ff','#ffdf7c','#9be8a2','#d5b0ff','#b7baff','#73e6eb','#ffac7e','#d0ed82','#f1c28a','#e4a9ff']
export const effects = {
 lure: ['Медонос','Вдвое сокращает время ловли своего вида.'],
 root: ['Корневая сеть','Соседи по вертикали и горизонтали дают на 1 ед. больше.'],
 lab: ['Катализатор','Сокращает настаивание всех зелий на 20% до предела 60%.'],
 yield: ['Накопитель','Даёт на 2 ед. больше за сбор.'],
 double: ['Двойник','Ловушка берёт сразу двух бабочек его стихии при наличии места.'],
 dew: ['Роса','Добавляет 2 ед. к предельному числу созревших сборов на своей поляне.']
} as const
export type Effect = keyof typeof effects
export type Branch = {name:string,element:number,cost:number,passive:Effect,paths:[Effect,Effect]}
const b=(name:string,element:number,cost:number,passive:Effect,a:Effect,c:Effect):Branch=>({name,element,cost,passive,paths:[a,c]})
export const tree:Branch[][]=[
 [b('Инеевое древо',1,5,'lure','double','root'),b('Солнечная призма',2,4,'lab','lure','yield'),b('Малахитовый плющ',3,2,'root','dew','lure')],
 [b('Громовая сфера',4,4,'lab','yield','double'),b('Звёздный узел',5,5,'lure','lab','dew'),b('Жемчужная роса',6,0,'dew','root','double')],
 [b('Огненная пасть',7,4,'yield','lure','lab'),b('Змеиный зев',8,3,'lure','root','double'),b('Зелёный ловец',3,1,'double','dew','root')],
 [b('Лавовая губка',7,2,'lab','yield','lure'),b('Медовые свечи',2,0,'lure','double','dew'),b('Мшистый дуб',9,5,'root','lab','yield')],
 [b('Угольная ветвь',7,3,'lure','double','root'),b('Грозовой венец',4,1,'double','lab','root'),b('Солнцецвет',2,0,'yield','lab','dew')],
 [b('Лунный иней',1,0,'dew','lure','root'),b('Колокола теней',10,1,'lure','lab','double'),b('Приливный лотос',6,3,'root','double','yield')]
]
export const form=(id:number)=>tree[Math.floor(id/4)]?.[id%4-1] as Branch|undefined
export const family=(id:number)=>Math.floor(id/4)
export const title=(id:number)=>form(id)?.name??families[family(id)]
export const sourceNames=(e:number)=>tree.flat().filter(x=>x.element===e).map(x=>x.name).join(' · ')
export const banks=['Левая поляна','Правая поляна']
export const bank=(slot:number)=>slot%4<2?0:1
export const open=(n:number,i:number)=>Number.isInteger(i)&&i>=0&&i<16&&(n===16||i<12&&(i>=4||n===12))
export const sum=(a:number[])=>a.reduce((v,x)=>v+x,0)
export const zeros=(n:number):number[]=>Array(n).fill(0)
export const seconds=(ms:number)=>Math.max(0,Math.ceil(ms/1000))+' с'
export const limit=999999
export const maxClock=8000000000000
