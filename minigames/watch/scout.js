const ScoutPanel = Tf({
  props: { run: {}, icons: {} },
  emits: ['close', 'commit'],
  setup(props, { emit }) {
    const world = props.run.world,
      start = world.wave,
      page = lA(start),
      close = () => emit('close')
    const waveIntel = CA(() => scoutInfo(world, page.value))
    const mixing = lA(false)
    const gunners = world.units.filter(waveGunner),
      draft = lA(null),
      choice = lA(0),
      revision = lA(0)
    function begin(rows, wave) {
      choice.value = rows[0].k
      draft.value = gunners.map((u) => u.quarry?.[wave] ?? null)
    }
    function abort() {
      draft.value = null
    }
    function confirm() {
      const wave = page.value
      if (!draft.value || wave < world.wave) return
      let changed = false
      gunners.forEach((u, i) => {
        if (world.units.includes(u) && applyQuarry(u, wave, draft.value[i])) changed = true
      })
      if (changed) {
        revision.value++
        emit('commit')
      }
      abort()
    }
    function openOrders(wave, rows, picture) {
      const set = gunners.filter((u) => u.quarry?.[wave] != null)
      const icons = rows.filter((row) => set.some((u) => u.quarry[wave] === row.k))
      return gunners.length
        ? B(
            'button',
            {
              class: 'missionOpen',
              type: 'button',
              key: 'open' + revision.value,
              onClick: () => begin(rows, wave),
            },
            [
              B('strong', null, 'Цели отряда'),
              B('span', null, [
                ...icons.slice(0, 3).map((r) => picture(r.k)),
                set.length ? 'Назначено ' + set.length : 'Выбрать',
              ]),
              B('b', { 'aria-hidden': true }, '›'),
            ],
          )
        : B('div', { class: 'missionEmpty' }, 'Поставь атакующую героиню, чтобы выбрать ей цель.')
    }
    function editOrders(wave, rows, picture) {
      const selected = choice.value,
        plan = draft.value
      const dirty = plan.some((k, i) => k !== (gunners[i].quarry?.[wave] ?? null))
      const total = plan.filter((k) => k != null).length
      const key = (k, label, action) => B('button', { type: 'button', class: k, onClick: action }, label)
      return B(
        'section',
        {
          key: 'orders',
          class: 'scoutSheet missionSheet',
          onVnodeMounted: (v) => v.el.parentElement?.focus?.({ preventScroll: true }),
        },
        [
          B('header', { class: 'missionTitle' }, [
            B('small', null, 'Волна ' + wave + ' · пауза'),
            B('strong', null, 'Цели отряда'),
            B('p', null, 'Выбери врага и отметь героинь для этой волны.'),
          ]),
          B(
            'div',
            { class: 'missionPicker', role: 'group', 'aria-label': 'Враги волны' },
            rows.map(({ k, name }) =>
              B(
                'button',
                {
                  type: 'button',
                  key: k,
                  class: 'missionEnemy' + (k === 6 ? ' major' : ''),
                  'aria-label': name,
                  title: name,
                  'aria-pressed': selected === k,
                  onClick: () => (choice.value = k),
                },
                [picture(k), plan.includes(k) ? B('b', null, String(plan.filter((a) => a === k).length)) : null],
              ),
            ),
          ),
          B('div', { class: 'missionSubject', 'aria-live': 'polite' }, [
            B('strong', null, bugName(selected, wave)),
            B('span', null, 'Назначено ' + plan.filter((k) => k === selected).length),
          ]),
          B(
            'div',
            { class: 'missionTeam scoutBody' },
            gunners.map((u, i) => {
              const k = plan[i],
                name = gA[u.i].n,
                active = k === selected
              return B(
                'button',
                {
                  key: u.p,
                  class: 'missionHero',
                  type: 'button',
                  'aria-pressed': active,
                  onClick: () => {
                    plan[i] = active ? null : selected
                  },
                },
                [
                  B('img', { src: faceArt[u.i], alt: '', draggable: false }),
                  B('span', null, [
                    B('strong', null, name),
                    B(
                      'small',
                      { class: k != null ? 'tasked' : '' },
                      k != null ? bugName(k, wave) : orders[u.order || 0],
                    ),
                  ]),
                  active ? B('b', { 'aria-hidden': true }, '✓') : k != null ? picture(k) : null,
                ],
              )
            }),
          ),
          B(
            'div',
            { class: 'missionHelp' },
            'Повторное нажатие снимает цель. Если врага нет в радиусе, действует обычный приоритет.',
          ),
          B('div', { class: 'scoutNav' }, [
            key('missionBack', 'Отмена', abort),
            B(
              'button',
              {
                class: 'missionReset',
                type: 'button',
                disabled: !total,
                onClick: () => (draft.value = gunners.map(() => null)),
              },
              'Сбросить',
            ),
            B(
              'button',
              { class: 'missionApply scoutClose', type: 'button', disabled: !dirty, onClick: confirm },
              'Применить',
            ),
          ]),
        ],
      )
    }
    const go = (number) => {
      if (!mixing.value && !draft.value && number >= start && number <= x8.length) page.value = number
    }
    function keys(e) {
      if (e.key === 'Escape') mixing.value ? (mixing.value = false) : draft.value ? abort() : close()
      else if (e.key === 'ArrowLeft') go(page.value - 1)
      else if (e.key === 'ArrowRight') go(page.value + 1)
      else if (e.key === 'Tab') {
        const buttons = Array.from(e.currentTarget.querySelectorAll('button:not(:disabled)'))
        const at = buttons.indexOf(e.target)
        buttons[(at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus()
      } else return
      e.preventDefault()
      e.stopPropagation()
    }
    const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    return () => {
      const wave = page.value,
        { order, rows } = waveIntel.value,
        boss = bossBrief[wave]
      const spawned = wave === start && world.phase === 'fight' ? world.spawn : 0
      const jump = [10, 20, 30].find((i) => i > wave)
      const picture = (k, w = wave) => B('img', { src: props.icons[bugArt(k, w)], alt: '', draggable: false })
      const step = (delta, label) =>
        B(
          'button',
          {
            type: 'button',
            class: 'scoutStep',
            disabled: delta < 0 ? wave === start : wave === x8.length,
            'aria-label': label,
            onClick: (e) => {
              go(wave + delta)
              if (page.value === start || page.value === x8.length) e.currentTarget?.closest('.scoutVeil')?.focus()
            },
          },
          delta < 0 ? '‹' : '›',
        )
      return B(
        'div',
        {
          class: 'scoutVeil',
          role: 'dialog',
          'aria-label': 'Разведка волн',
          'aria-modal': 'true',
          tabindex: -1,
          onKeydown: keys,
          onVnodeMounted: (v) => v.el.focus?.({ preventScroll: true }),
          onClick: (e) => {
            if (!draft.value && e.target === e.currentTarget) close()
          },
        },
        [
          mixing.value
            ? blendPage(world, () => (mixing.value = false))
            : draft.value
              ? editOrders(wave, rows, picture)
              : B(
                  'section',
                  {
                    class: 'scoutSheet',
                    key: 'scout',
                    onVnodeMounted: (v) => v.el.parentElement?.focus?.({ preventScroll: true }),
                  },
                  [
                    B('div', { class: 'scoutHeading' }, [
                      step(-1, 'Предыдущая волна'),
                      B('div', { 'aria-live': 'polite' }, [
                        B('small', null, 'Разведка · пауза'),
                        B('strong', null, 'Волна ' + wave + ' из ' + x8.length),
                      ]),
                      step(1, 'Следующая волна'),
                    ]),
                    B('div', { key: wave, class: 'scoutBody' }, [
                      openOrders(wave, rows, picture),
                      B('button', { class: 'mixOpen', onClick: () => (mixing.value = true) }, [
                        B('strong', null, 'Синергии'),
                        B('span', null, 'За бой · ' + (world.blends?.reduce((a, b) => a + b, 0) || 0) + '  ›'),
                      ]),
                      boss ? B('div', { class: 'scoutDanger' }, 'Прорыв босса означает поражение') : null,
                      ...rows.map((row) =>
                        B('div', { key: row.k, class: 'scoutRow' + (row.k === 6 ? ' scoutElite' : '') }, [
                          B('div', { class: 'scoutPortrait' }, [picture(row.k)]),
                          B('div', { class: 'scoutFacts' }, [
                            B('div', null, [
                              B('strong', null, row.name),
                              B('b', null, '×' + row.n),
                              B('span', null, [
                                num(row.max) + ' ОЗ',
                                row.shield ? B('em', null, ' + ' + num(row.shield) + ' щит') : null,
                              ]),
                            ]),
                            B('p', null, row.note),
                          ]),
                        ]),
                      ),
                      B('div', { class: 'scoutOrder' }, [
                        B('div', null, [
                          B('strong', null, 'Порядок выхода'),
                          B(
                            'span',
                            null,
                            spawned ? 'Вышло ' + spawned + ' из ' + order.length : 'Всего ' + order.length,
                          ),
                        ]),
                        B(
                          'div',
                          { class: 'scoutTrack' },
                          order.map((k, i) =>
                            B(
                              'span',
                              {
                                key: i,
                                class:
                                  (k === 6 ? 'isBoss ' : '') +
                                  (i < spawned ? 'past' : i === spawned && spawned ? 'pending' : ''),
                                title: i + 1 + '. ' + bugName(k, wave),
                              },
                              [picture(k)],
                            ),
                          ),
                        ),
                        wave === 30 ? B('small', null, 'Без учёта призывов Матки') : null,
                      ]),
                    ]),
                    B('div', { class: 'scoutNav' }, [
                      wave !== start
                        ? B(
                            'button',
                            { type: 'button', class: 'scoutHome', onClick: () => go(start) },
                            'К волне ' + start,
                          )
                        : null,
                      jump
                        ? B('button', { type: 'button', class: 'scoutBoss', onClick: () => go(jump) }, [
                            picture(6, jump),
                            bossBrief[jump][0] + ' · ' + jump,
                          ])
                        : null,
                      B('button', { type: 'button', class: 'scoutClose', onClick: close }, 'Закрыть'),
                    ]),
                  ],
                ),
        ],
      )
    }
  },
})
