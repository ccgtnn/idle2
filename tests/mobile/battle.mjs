import assert from 'node:assert/strict'
export default async ({ page, click, see }) => {
  await see('А · Отряд')
  await page.getByLabel('Боец 1', { exact: true }).selectOption('1')
  await click('Сразу итог')
  await see('Вклад за бой')
  assert(await page.getByLabel('Запись', { exact: true }).inputValue())
  await page.getByLabel('Число боёв').fill('2')
  await click('Запустить серию')
  await page.getByText(/Боёв 2/).waitFor()
  await click('Б · Противник')
  await page.getByLabel('Состав', { exact: true }).selectOption('9')
  await click('В бой')
  await click('Пауза')
}
