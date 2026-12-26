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
  for (const [id, level] of [['14', '32'], ['15', '28']]) {
    await page.getByLabel('Состав', { exact: true }).selectOption(id)
    assert.equal(await page.getByLabel('Уровень 1', { exact: true }).inputValue(), level)
  }
  await page.getByLabel('Состав', { exact: true }).selectOption('17')
  assert.equal(await page.getByLabel('Уровень 1', { exact: true }).inputValue(), '29')
  assert.equal(await page.getByLabel('Уровень 5', { exact: true }).inputValue(), '28')
  await page.getByLabel('Состав', { exact: true }).selectOption('9')
  await click('В бой')
  await click('Пауза')
}
