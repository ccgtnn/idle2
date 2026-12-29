import {globSync,statSync} from 'node:fs'
import {resolve} from 'node:path'

// Branch by task, not by the entire module. The live graph still supplies exact imports.
const routes={
 automation:{files:['automation','Automation','automation.css','BuildingPanel','inventory','production','trade','market'],tests:['automation','production','orders','save'],mobile:['automation']},
 economy:{files:['economy','economy-state','progression','mastery'],tests:['progression','perks','long-run']},
 inventory:{files:['inventory','catalog','traps'],tests:['base','traps','rare']},
 production:{files:['production','BuildingPanel','Recipes','ProductionStatus'],tests:['production','perks'],mobile:['production']},
 specials:{files:['special-orders','special-trade','save-special','SpecialOrders','Trade'],tests:['specials','orders','save'],mobile:['specials']},
 trade:{files:['trade','market','orders','Trade','Orders'],tests:['orders','balance','perks']},
 guild:{files:['guild','Guild','trade','mastery'],tests:['guild','long-run'],mobile:['guild']},
 water:{files:['water','field-crops','field-plan','WellPanel','Crops','planting'],tests:['perks','planting','field-plan'],mobile:['planting','field-plan']},
 animals:{files:['herd','field-herd','animal-care','forage','helpers','Animals','HerdShop'],tests:['animal-care','herd','helpers','life'],mobile:['animal-care']},
 apiary:{files:['apiary','apiary-state','save-apiary','Apiary','Recipes'],tests:['apiary','production','save'],mobile:['apiary']},
 breeding:{files:['breeding','breeding-state','save-breeding','Breeding','HerdShop'],tests:['breeding','animal-care','save'],mobile:['breeding']},
 collections:{files:['collections','breeds','breed-catalog','Collections','BreedShop'],tests:['collections','animal-care','save'],mobile:['collections']},
 pasture:{files:['pasture','farm-state','field-herd','field-crops','harvest','planting','paths','sweep','FieldObjects'],tests:['planting','field-plan','life','rare','replay'],mobile:['planting','field-plan']},
 predators:{files:['traps','helpers','FieldObjects'],tests:['traps','helpers','motion']},
 weather:{files:['season','Weather','WeatherCanvas','WeatherCss','weather-art','graphics-mode','Glade','Sound'],tests:['season','weather-art'],mobile:['weather']},
 calendar:{files:['calendar','Calendar','Glade'],tests:['calendar','save'],mobile:['save']},
 journey:{files:['journey','Journey'],tests:['journey']},
 campaign:{files:['campaign','campaign-save','farm-desk','CampaignMenu','CampaignGoals','Screen'],tests:['campaign','session','save'],mobile:['campaign']},
 encounters:{files:['encounters','Encounter'],tests:['encounters'],mobile:['encounters']},
 save:{files:['save','session-save','save-checks','save-economy','save-trade','save-pasture','save-progress','SavePanel'],tests:['save','session','replay'],mobile:['save']},
 screen:{files:['Screen','FarmScene','BuildingPanel','FarmHeader','FieldObjects','feedback','Panel','panels.css','farm.css'],tests:['life','motion','save'],mobile:['standalone','save']},
 graphics:{files:['WorldCanvas','FarmScene','world-scene','building-scene','facade-art','canvas-sprites','actor-motion','Buildings','Facade','Glade','Icon','Effects','layout','motion','forest.css','life.css','predators.css','motion.css'],tests:['graphics','motion','world-scene','building-scene'],mobile:['world','buildings-canvas','base']},
 progression:{files:['progression','mastery','Upgrade','Mastery','Road'],tests:['progression','perks','long-run'],mobile:['progression','guild']}
}
const prefix='modules/farm/'
const stem=f=>f.split('/').at(-1).replace(/\.(vue|ts|css)$/i,'').toLowerCase()
const testName=n=>n==='base'?'tests/farm.test.ts':'tests/farm-'+n+'.test.ts'
const mobileName=n=>n==='base'?'tests/mobile/farm.mjs':'tests/mobile/farm-'+n+'.mjs'
const fileSize=(root,f)=>statSync(resolve(root,'src',f)).size
const budget=12_000
export function farmAudit(root=process.cwd()){
 const sizes=globSync('src/modules/farm/**/*.{ts,vue,css}',{cwd:root}).map(f=>({file:f,bytes:statSync(resolve(root,f)).size})).sort((a,b)=>b.bytes-a.bytes)
 return {sizes,budget,oversized:sizes.filter(f=>f.bytes>budget),docBytes:statSync(resolve(root,'docs/farm.md')).size}
}
// Count the target once even if a component has several imports from one module.
export function farmLinks(edges){
 const incoming=new Map(),outgoing=[]
 for(const [file,imports] of edges){
  if(!file.startsWith(prefix))continue
  const unique=new Set(imports)
  outgoing.push({file,count:unique.size})
  for(const target of unique)if(target.startsWith(prefix))incoming.set(target,(incoming.get(target)??0)+1)
 }
 const rank=(a,b)=>b.count-a.count||a.file.localeCompare(b.file)
 return {outgoing:outgoing.sort(rank),incoming:Array.from(incoming,([file,count])=>({file,count})).sort(rank)}
}
export function farmContext(edges,key,root=process.cwd()){
 if(key==='farm/audit'){
  const {sizes,budget,oversized,docBytes}=farmAudit(root)
  const {outgoing,incoming}=farmLinks(edges)
  const top=rows=>rows.slice(0,6).map(r=>r.file.slice(prefix.length)+' ('+r.count+')').join(', ')
  return ['Аудит фермы · без чтения исходников/арта',
   'Файлов '+sizes.length+' · '+sizes.reduce((n,f)=>n+f.bytes,0)+' байт; бюджет одного файла '+budget+' байт',
   ...sizes.slice(0,10).map(f=>f.bytes+' Б · '+f.file),
   'Прямые зависимости, включая типы и реэкспорты · '+top(outgoing),
   'Чаще всего подключаются внутри фермы · '+top(incoming),
   'Превышения: '+(oversized.map(f=>f.file).join(', ')||'нет'),
   'Карта docs/farm.md: '+docBytes+' Б; история версий в docs/farm-history.md (только по запросу).']
 }
 if(key==='farm')return [
  'Ферма · V0.3.42 · автономный модуль',
  'Карта владельцев и инварианты: docs/farm.md. История: docs/farm-history.md (не читать целиком).',
  'Выбери одну задачу: npm run ctx -- farm/<задача>',
  ...Object.entries(routes).map(([id,r])=>id+' → '+r.files.slice(0,3).join(', ')+' · тесты: '+r.tests.join(', ')),
  'Размеры файлов: npm run ctx -- farm/audit. Полная приемка: npm run farm; npx vue-tsc --noEmit.',
  'Не читать: HTML-сборку, атласы, архивы, README всего проекта, все тесты.']
 const part=key.slice('farm/'.length),id=stem(part)
 const files=[...edges.keys()].filter(f=>f.startsWith(prefix)).concat(globSync('src/modules/farm/**/*.css',{cwd:root}).map(f=>f.slice(4)))
 const exact=files.find(f=>f.split('/').at(-1).toLowerCase()===part.toLowerCase())??files.find(f=>stem(f)===id)
 const route=routes[id]??Object.values(routes).find(r=>r.files.some(f=>stem(f)===id))
 if(!exact&&!route)throw Error('Нет задачи farm/'+part+'. Используй npm run ctx -- farm')
 // An explicitly named file remains the first read. A route offers a small list, not their source.
 const routeFile=n=>files.find(f=>f.split('/').at(-1)===n)??files.find(f=>f.split('/').at(-1)===n+'.ts')??files.find(f=>f.split('/').at(-1)===n+'.vue')??files.find(f=>stem(f)===stem(n))
 const primary=(routes[id]&&part===id)?routeFile(routes[id].files[0]):exact
 const selected=[primary??routeFile(route.files[0])].filter(Boolean)
 const related=route?.files.filter(n=>!selected.includes(routeFile(n)))??[]
 const deps=[...new Set(selected.flatMap(f=>edges.get(f)??[]))].filter(f=>!selected.includes(f)&&!/(^|\/)(art|assets?)(\.|\/)/i.test(f)&&f!==prefix+'index.ts')
 const bytes=selected.reduce((n,f)=>n+fileSize(root,f),0)
 const tests=(route?.tests??['base']).map(testName)
 const lines=['Задача · farm/'+part,
  ...selected.map(f=>'Читай: src/'+f+' ('+fileSize(root,f)+' Б)'),
  'Прямые зависимости (по необходимости): '+(deps.join(', ')||'—'),
  'Связанные файлы (по необходимости): '+(related.join(', ')||'—'),
  'Первичное чтение: '+bytes+' Б · примерно '+Math.ceil(bytes/4)+'–'+Math.ceil(bytes/2)+' токенов',
  'Локально: npx vitest run '+tests.join(' '),
  'Инварианты: docs/farm.md · файлы выбирать по задаче.']
 if(route?.mobile)lines.push('UI: '+route.mobile.map(mobileName).map(f=>'CHROME=/path/to/chrome node '+f).join(' ; '))
 lines.push('Общая приёмка: npm run farm. Не читать все тесты и сборку.')
 return lines
}
