// Host passes an isolated snapshot, never the database, inventory or wallet.
window.launchWatch = ({ team, cleared, save, close }) => {
  if (!team.length || !Number.isInteger(cleared) || cleared < 0 || cleared > _f)
    throw Error('Некорректные данные дозора')
  if (RP(team, false).length !== team.length) throw Error('Состав дозора изменился')
  const stage = lA(cleared)
  async function victory(level) {
    if (level <= stage.value) return
    if (level !== stage.value + 1 || level > _f) throw Error('Этап закрыт')
    await save(level)
    stage.value = level
  }
  const app = ul({
    render: () =>
      Si(Fa, {
        team,
        atlas: Di,
        cleared: stage.value,
        save: victory,
        onClose() {
          app.unmount()
          close()
        },
      }),
  })
  app.mount('#app')
}
