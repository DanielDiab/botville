# Botville

For anyone who keeps several Claude Code sessions open at once.

**Your Claude Code sessions, living in a cozy pixel-art office.** See what each agent is doing, message it, give it a task, stop it or hire a new one, all from one local page.

![A tour of the office](docs/botville.gif)

[Léelo en español](README.es.md)

## Install

```bash
claude plugin install agentes --marketplace DanielDiab/botville --config idioma=en
```

That command needs Claude Code 2.1.292 or later. From inside a session, since 2.1.275:

```
/plugin install agentes --marketplace DanielDiab/botville
```

Then type `/botville` (or `/agentes`) in **one** of your sessions and open [http://localhost:4777](http://localhost:4777).

You need macOS and Python 3. To create agents, message them or jump to their session you also need [Ghostty](https://ghostty.org) (tested with 1.4) or VS Code with the Claude Code extension. The first time, macOS asks for permission to control Ghostty. Windows and Linux are untested.

**Before you install:** Botville reads Claude Code's internal files, whose format can change with any update and break it until it is fixed. See [Privacy](#privacy).

**To uninstall:**

```bash
claude plugin uninstall agentes@mod-agentes
claude plugin marketplace remove mod-agentes
```

## What you can do

- **Repo:** each agent's branch, its uncommitted changes, whether it is up to date with its remote, and its pull request with its CI. It also draws the branch tree. The pull request and the CI need [`gh`](https://cli.github.com), signed in.
- **Stats:** the same as `/stats`: tokens, favourite model, sessions, streaks, peak hour and an activity map.
- **A floor for each repository:** see every agent, or only the ones working in one repository.
- **See everyone at a glance.** Agents that work sit at a desk, free ones wander around, and the ones that need you raise a `!`.
- **Message without switching windows.** Pick an agent, write, press Enter. If it is busy, the message waits in its queue. `＋` creates an agent with the task you write; the two-robot icon writes to everyone who is free.
- **Stop, compact, close or reopen** an agent. Closing keeps its conversation.
- **Missions:** a board of tasks to hand out, from pending to reviewed.
- **Radar:** who is waiting for you, who is running out of context, who seems stuck, and which agents share a folder.
- **Make it yours:** seven maps (office, café, library, greenhouse, spaceship, night pizzeria, and an arcade hall you win by playing), weather, time of day, parties, pets, and a wardrobe for every robot.
- **English and Spanish:** the switch is at the top right.
- **Games:** seven in the arcade and three with the pets in the garden; their records unlock prizes.

Walk with WASD, talk with `E`, write with Enter. `M` missions, `R` radar, `B` log, `N` new agent.

In VS Code the message is left written and you press Enter there. In Ghostty it is sent for you.

## Ghostty and VS Code

|                                         | Ghostty                                                                | VS Code (Claude Code extension)                                     |
| --------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| See its task, progress and conversation | Yes                                                                    | Yes                                                                 |
| Open its session                        | Yes, its exact terminal                                                | Yes, the folder's window and then the conversation                  |
| Write to it                             | Yes, sent for you                                                      | Only while it is free: the text is left written and you press Enter |
| Message queue                           | Yes, up to 20 per agent, while the session that keeps the page is open | No                                                                  |
| Stop it                                 | Yes, while it works                                                    | No                                                                  |
| Compact its context                     | Yes, while it is free                                                  | No                                                                  |
| Create an agent                         | Yes, it starts on its task                                             | Yes, the task is left written and you press Enter                   |
| Close it                                | Yes, except the session that keeps the page                            | Yes, except the session that keeps the page                         |

A `claude` that runs in VS Code's own terminal can be seen and closed, and its window opened, but not written to.

## Privacy

Botville runs on your computer. It reads Claude Code's own files (`~/.claude`) and does not write to them. **The Repo tab asks GitHub**, through `gh` and with your account, for the pull request and the CI of your agents' branches. Everything else stays on your computer. The page only opens from your own machine and other websites cannot use it. **Another program on your computer could**: whatever reaches an agent from the page counts as written by you. Messages to your agents use tokens like any other.

## Contributing

Raise `version` in `.claude-plugin/plugin.json` with every release. Claude Code compares that number: if it does not change, people who already installed Botville do not get the update.

## Author

Made by [Daniel Diab](https://danieldiab.github.io/) and [Jeronimo Lopez](https://github.com/Jeringa5).

[MIT](LICENSE) license.

An independent project, not affiliated with Anthropic. Claude is a trademark of Anthropic.
