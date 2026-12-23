import { expect, test } from 'claude-code/testing'

const agent = {
  id: 'a', name: 'Programador', isSelf: false, status: 'busy', since: 100, cwd: '/x',
  task: { title: 'Implementar la spec', at: 90, by: 'Coordinador' },
  mark: { done: 2, total: 5, step: 'R5' }, act: { text: 'Edita Page.tsx', at: 110 },
  said: 'Voy por R5', ctx: 250000, window: 500000, isEstimate: false, role: 'code', model: 'claude-opus', tokens: 38000, files: [], fileCount: 0, subagents: 0,
}
// How an atom with a `shape` is stored: the tag beside the value.
const kept = (shape: string, value: unknown) => ({ value: { value: { shape, value }, version: 1 } })
const seen = (agents: unknown[]) =>
  kept('snapshot-2', { agents, repos: [{ name: 'app', branch: '094', changes: 3 }], at: 160, stopped: null })
const PANE = {
  plugin: 'agentes', component: 'Pane', requestId: 'agentes',
  props: { title: 'Agentes', isFocused: false, bodyColumns: 44, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('a running agent shows its task, its progress and its context, on every surface', async ($, on) => {
  on('state.get', (_, e) => (e.key === 'snapshot' ? seen([agent]) : kept('open-1', [])))
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    for (const text of [/En marcha · 1/, /Implementar la spec/, /2\/5 · 40 %/, /50 % de 500k/, /Edita Page/])
      expect(await ui.find({ type: 'Text', text })).toBeDefined()
    await ui.unmount()
  }
})

test('without a declared progress there is no percentage of the task', async ($, on) => {
  on('state.get', (_, e) =>
    e.key === 'snapshot' ? seen([{ ...agent, status: 'idle', mark: null }]) : kept('open-1', []))
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Libres · 1/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /40 %/ })).toBeUndefined()
  await ui.unmount()
})

for (const command of ['agentes', 'botville']) {
  test(`/${command} opens the pane, and closes it when it is up`, async ($, on) => {
    let isUp = false
    on('state.get', (_, e) => (e.key === 'snapshot' ? seen([agent]) : kept('open-1', [])))
    // The reader never starts here: it would outlive the test.
    on('session.usage', () => new Promise<never>(() => {}))
    on('clock.sleep', () => ({ value: undefined }))
    on('session.surfaces', () => ({ value: ['terminal'] }))
    on('ui.panes', () => ({ value: isUp ? [{ id: 'agentes', title: 'Agentes', isPlaced: true, isShown: true, isFocused: false }] : [] }))
    on('ui.open', () => { isUp = true; return { value: { isPlaced: true } } })
    on('ui.close', () => { isUp = false; return { value: undefined } })
    const run = () =>
      $.command.run({
        command, args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 160 },
      })

    await run()
    expect(isUp).toBe(true)
    await run()
    expect(isUp).toBe(false)
    await run()
    expect(isUp).toBe(true)
  })
}
