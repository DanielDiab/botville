export type Agent = {
  id: string
  name: string
  isSelf: boolean
  /** As the session writes it: `busy`, `idle`, `shell`, `waiting`… */
  status: string
  since: number
  cwd: string
  task: { title: string; at: number; by: string } | null
  /** What the agent last declared with `: avance 2/5 paso`; null until it does. */
  mark: { done: number; total: number; step: string } | null
  act: { text: string; at: number; tool?: string } | null
  said: string | null
  ctx: number
  /** The tokens it may hold before it is compacted; 0 when that is not known. */
  window: number
  /** Whether `window` was worked out from where its model was compacted before. */
  isEstimate: boolean
  role: 'lead' | 'code' | 'design' | 'spec' | 'server' | 'review' | 'none'
  model: string
  tokens: number
  files: string[]
  fileCount: number
  /** How far its transcript has been read, in bytes. */
  size: number
  subagents: number
  /** The messages that wait for it to be free. */
  queue?: string[]
  /** What it has done so far, for the office's levels. */
  stats?: { did: Record<string, number>; turns: number; compacts: number; files: number }
  /** The app that holds it, if it can be brought to the front. */
  place?: '' | 'ghostty' | 'vscode' | 'vscode-terminal'
}

export type Snapshot = {
  agents: Agent[]
  repos: { name: string; branch: string; changes: number }[]
  at: number
  /** Why nothing is being read any more; null while the reader runs. */
  stopped: string | null
}

declare module 'claude-code' {
  interface PluginState {
    agentes: { snapshot: Shaped<Snapshot>; open: Shaped<string[]> }
  }
}
