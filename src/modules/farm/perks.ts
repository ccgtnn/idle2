import type {Site} from './catalog'
// Levels are zero-based internally. Each entry describes the actual cumulative tier effect.
export const perks:Record<Site,readonly [string,string]>={
 well:['Автонаполнение при 0 воды','Автонаполнение уже при 2 воды'],
 store:['Защита изделий и редких товаров от кражи','Защита всех запасов от кражи'],
 cart:['Автопоставка выбранного груза','Автопоставка и автоматические заказы'],
 oven:['Автоповтор последнего рецепта','Автоповтор с одной партией в очереди'],
 mill:['Каждый 3-й помол экономит 1 колос','Каждый 2-й помол экономит 1 колос'],
 dairy:['Каждая 4-я партия даёт 2 изделия','Каждая 3-я партия даёт 2 изделия']
}
export const perkText=(site:Site,level:number)=>level>0?perks[site][Math.min(level,2)-1]:''
export const batchInterval=(site:'mill'|'dairy',level:number)=>level===0?0:site==='mill'?4-Math.min(2,level):5-Math.min(2,level)
