/**
 * Agentes: a pane with every local Claude Code session. `collect.py` follows the transcripts and
 * writes one snapshot per line; this module keeps the last one and draws it.
 */
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Agent, Snapshot } from '../types'

const PANE = 'agentes'
const EMPTY: Snapshot = { agents: [], repos: [], at: 0, stopped: null }
const snapshot = atom({ plugin: 'agentes', key: 'snapshot' } as const, EMPTY, { shape: 'snapshot-2' })
const open = atom({ plugin: 'agentes', key: 'open' } as const, [], { shape: 'open-1' })

const COLORS = ['suggestion', 'success', 'claude', 'autoAccept', 'planMode', 'merged'] as const
// What each one works with: flag, code, pencil, sheet, stack, lens.
const FACES = { lead: ' ⚑ ', code: '</>', design: ' ✎ ', spec: ' ¶ ', server: ' ≡ ', review: ' ⌕ ', none: '• •' }

const group = (agent: Agent) =>
  agent.status === 'waiting' ? 'needs' : agent.status === 'idle' ? 'idle' : 'running'
const GROUPS = [
  ['needs', 'Te necesitan'],
  ['running', 'En marcha'],
  ['idle', 'Libres'],
] as const

const short = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`

const age = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.floor(s / 60)} min`
  if (s < 86400) return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`
  return `${Math.floor(s / 86400)} d`
}

const context = (agent: Agent) =>
  agent.window > 0
    ? `${Math.round((agent.ctx / agent.window) * 100)} % de ${agent.isEstimate ? '≈' : ''}${short(agent.window)}`
    : `${short(agent.ctx)}, límite desconocido`

const isFinished = (agent: Agent) => agent.mark !== null && agent.mark.done === agent.mark.total

// The status each session had, to say once when one stops or asks for the person.
const before = new Map<string, string>()
let isRunning = false
// The session that hands out the work, as the person named it in the mod's options.
let lead = ''

function announce($: EngineInterface, agents: readonly Agent[]) {
  for (const agent of agents) {
    const was = before.get(agent.id)
    const is = group(agent)
    before.set(agent.id, is)
    if (agent.isSelf || was === undefined || was === is) continue
    if (is === 'needs') $.ui.toast(`${agent.name} te necesita`, { timeoutMs: 8000 })
    if (is === 'idle') $.ui.toast(`${agent.name} terminó: ${agent.task?.title ?? 'su turno'}`)
  }
}

async function follow($: EngineInterface) {
  if (isRunning) return
  isRunning = true
  let reason = 'El lector de sesiones se detuvo.'
  try {
    const { context } = await $.session.usage({ breakdown: 'summary' })
    // The model's whole window: `collect.py` uses it only when settings.json sets no smaller one.
    const window = context.breakdown?.rawMaxTokens ?? context.window
    const argv = ['python3', `${$.plugin.root}/collect.py`, await $.session.id(), `${window}`, lead]
    // The reader also serves the page: a reload of this module starts a new one, with its last code.
    let rest = ''
    for await (const piece of $.process.spawn({ argv })) {
      if (piece.stream === 'stderr') {
        reason = piece.text.trim().split('\n').at(-1) ?? reason
        continue
      }
      const lines = (rest + piece.text).split('\n')
      rest = lines.pop() ?? ''
      const last = lines.at(-1)
      if (last === undefined) continue
      const seen = JSON.parse(last) as Pick<Snapshot, 'agents' | 'repos'>
      const at = (await $.clock.now()) / 1000
      announce($, seen.agents)
      await update($, snapshot, () => ({ ...seen, at, stopped: null }))
    }
  } catch (error) {
    reason = error instanceof Error ? error.message : String(error)
  } finally {
    isRunning = false
  }
  await update($, snapshot, now => ({ ...now, stopped: reason }))
}

/** Starts the reader if it is not running, and waits a little for its first answer. */
async function start($: EngineInterface) {
  if (isRunning) return
  // What an earlier reader left does not count as an answer.
  const { at } = await read($, snapshot)
  void follow($)
  for (let i = 0; i < 20 && isRunning; i++) {
    await $.clock.sleep(250)
    if ((await read($, snapshot)).at !== at) return
  }
}

/** The same list as text, for an app that draws no panes, and where the pane is now. */
async function report($: EngineInterface) {
  const now = await read($, snapshot)
  const pane = (await $.ui.panes()).find(one => one.id === PANE)
  const surfaces = await $.session.surfaces()
  const rows = now.agents.map(agent => {
    const is = group(agent)
    const doing = is === 'running' ? (agent.act?.text ?? 'pensando') : is === 'needs' ? 'espera tu respuesta' : 'libre'
    const progress =
      agent.mark === null
        ? 'avance sin declarar'
        : `${agent.mark.done}/${agent.mark.total} (${Math.round((agent.mark.done / agent.mark.total) * 100)} %) ${agent.mark.step}`
    const share = context(agent)
    return `- **${agent.name}** · ${doing} · ${age(now.at - agent.since)}\n  ${agent.task?.title ?? 'Sin encargo reciente'} · ${progress} · contexto ${share} (${short(agent.ctx)})`
  })
  const where = pane?.isPlaced === true ? 'El panel está dibujado' : 'El panel no tiene dónde dibujarse'

  return `${now.stopped ?? ''}${rows.join('\n')}\n\n${where} (pantallas conectadas: ${surfaces.join(', ') || 'ninguna'}). Como página: http://localhost:4777`
}

export const register: Register = (on, options) => {
  lead = String(options.coordinador ?? '')

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'agentes',
      description: 'Abre o cierra el panel con lo que hace cada agente',
    })
    await $.tool.register({
      name: 'estado',
      description: 'Lo que hace cada sesión local de Claude Code ahora: su tarea, su avance y su contexto',
      inputSchema: { type: 'object', properties: {} },
    })
    // Installed, the mod loads in every session: only the one that asks for the pane reads the rest.
    // After a reload with the pane up, the reader goes on.
    if ((await $.ui.panes()).some(pane => pane.id === PANE)) void follow($)

    return next(e)
  })

  on('command.run', { command: 'agentes' }, async $ => {
    // An open pane that waits undrawn is not one the person sees: that one is opened, not closed.
    if ((await $.ui.panes()).some(pane => pane.id === PANE && pane.isPlaced)) {
      await $.ui.close({ id: PANE })
      return { text: 'Panel cerrado. Escribe /agentes para volver a abrirlo.', isTextDisplayOnly: true }
    }
    const ready = start($)
    await $.ui.open({ id: PANE, title: 'Agentes' })
    await ready

    return { text: await report($), isTextDisplayOnly: true }
  })

  on('tool.run', { tool: 'mcp__agentes__estado' }, async $ => {
    await start($)
    return { result: await report($) }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const now = await read($, snapshot)
    const opened = await read($, open)
    const wide = Math.max(24, e.props.bodyColumns)
    const inner = wide - 7

    const bar = (value: number, size: number, color: string) => {
      const full = Math.round(Math.min(1, Math.max(0, value)) * size)
      return (
        <Text wrap="truncate-end">
          <Text color={color}>{'━'.repeat(full)}</Text>
          <Text color="subtle">{'━'.repeat(size - full)}</Text>
        </Text>
      )
    }

    const row = (agent: Agent) => {
      const index = now.agents.findIndex(one => one.id === agent.id)
      const color = COLORS[index % COLORS.length] ?? 'text'
      const is = group(agent)
      const share = agent.window > 0 ? agent.ctx / agent.window : 0
      const heat = share >= 0.8 ? 'error' : share >= 0.6 ? 'warning' : 'success'
      const isOpen = opened.includes(agent.id)
      const mark = is === 'needs' ? '!' : is === 'running' ? '●' : isFinished(agent) ? '✓' : '○'
      const tint = is === 'needs' ? 'warning' : is === 'running' ? 'success' : 'inactive'
      const toggle = () =>
        update($, open, list =>
          list.includes(agent.id) ? list.filter(id => id !== agent.id) : [...list, agent.id],
        )

      return (
        <Box flexDirection="row" marginBottom={1}>
          <Box flexDirection="column" width={7} flexShrink={0}>
            <Text color={is === 'idle' ? 'inactive' : color}>╭───╮</Text>
            <Text color={is === 'idle' ? 'inactive' : color}>│{FACES[agent.role]}│</Text>
            <Text color={is === 'idle' ? 'inactive' : color}>╰┬─┬╯</Text>
          </Box>
          <Box flexDirection="column" width={inner}>
            <Box flexDirection="row" justifyContent="space-between">
              <Button key={agent.id} plain onPress={toggle}>
                <Text bold color={color}>
                  {agent.name}
                </Text>
                <Text dimColor>
                  {agent.isSelf ? ' · esta sesión' : ''} {isOpen ? '▾' : '▸'}
                </Text>
              </Button>
              <Text color={tint}>{mark}</Text>
            </Box>
            <Text wrap={isOpen ? 'wrap' : 'truncate-end'}>
              {agent.task?.title ?? 'Sin encargo reciente'}
            </Text>
            <Text wrap="truncate-end" dimColor>
              {is === 'running'
                ? `${agent.act === null || agent.act.at < (agent.task?.at ?? 0) ? 'Pensando' : agent.act.text} · ${age(now.at - agent.since)}`
                : is === 'needs'
                  ? `Espera tu respuesta desde hace ${age(now.at - agent.since)}`
                  : `Libre desde hace ${age(now.at - agent.since)}`}
              {agent.subagents > 0 ? ` · ${agent.subagents} subagentes` : ''}
            </Text>
            {agent.mark !== null && (
              <Box flexDirection="column">
                <Text wrap="truncate-end">
                  {agent.mark.done}/{agent.mark.total} ·{' '}
                  {Math.round((agent.mark.done / agent.mark.total) * 100)} %
                  {agent.mark.step === '' ? '' : ` · ${agent.mark.step}`}
                </Text>
                {bar(agent.mark.done / agent.mark.total, inner, color)}
              </Box>
            )}
            <Text wrap="truncate-end">
              <Text dimColor>ctx </Text>
              <Text color={heat}>{context(agent)}</Text>
              <Text dimColor>
                {' '}
                ({short(agent.ctx)}) · tarea {short(agent.tokens)} tok
              </Text>
            </Text>
            {isOpen && (
              <Box flexDirection="column" marginTop={1}>
                <Text dimColor>
                  {agent.task === null
                    ? ''
                    : `Encargo de ${agent.task.by}, hace ${age(now.at - agent.task.at)}`}
                </Text>
                {agent.said !== null && <Text>«{agent.said}»</Text>}
                {agent.fileCount > 0 && (
                  <Text>
                    <Text dimColor>Editó {agent.fileCount}: </Text>
                    {agent.files.join(', ')}
                  </Text>
                )}
                {agent.mark === null && <Text dimColor>No ha declarado su avance.</Text>}
                <Text dimColor>{agent.model}</Text>
              </Box>
            )}
          </Box>
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        {now.repos.map(repo => (
          <Text wrap="truncate-end">
            <Text dimColor>{repo.name} </Text>
            <Text bold>{repo.branch}</Text>
            <Text color={repo.changes > 0 ? 'warning' : 'success'}>
              {repo.changes > 0 ? ` · ${repo.changes} sin commit` : ' · limpio'}
            </Text>
          </Text>
        ))}
        {now.stopped !== null && (
          <Box flexDirection="column" marginTop={1}>
            <Text color="error">{now.stopped}</Text>
            <Button key="retry" label="Volver a leer" onPress={() => void follow($)} />
          </Box>
        )}
        {now.agents.length === 0 && now.stopped === null && <Text dimColor>Leyendo las sesiones…</Text>}
        {GROUPS.map(([id, title]) => {
          const members = now.agents
            .filter(agent => group(agent) === id)
            .sort((a, b) => Number(b.isSelf) - Number(a.isSelf) || b.since - a.since)

          return members.length === 0 ? null : (
            <Box flexDirection="column" marginTop={1}>
              <Text dimColor>
                {title} · {members.length}
              </Text>
              {members.map(row)}
            </Box>
          )
        })}
      </Box>
    )
  })
}
