# Botville

**Your Claude Code sessions, living in a cozy pixel-art office.** See what each agent is doing, message it, give it a task, stop it or hire a new one, all from one local page.

![A tour of the office](docs/botville.gif)

[Léelo en español](README.es.md)

## Install

```bash
claude plugin install agentes --marketplace DanielDiab/botville --config idioma=en
```

Then type `/agentes` in **one** of your sessions and open <http://localhost:4777>.

You need macOS, Python 3 and Claude Code 2.1.275 or later. To create agents, message them, stop them or jump to their session you also need [Ghostty](https://ghostty.org) (tested with 1.4) or VS Code with the Claude Code extension. The first time, macOS asks for permission to control Ghostty. Windows and Linux are untested.

## What you can do

- **See everyone at a glance.** Agents that work sit at a desk, free ones wander around, and the ones that need you raise a `!`.
- **Message without switching windows.** Pick an agent, write, press Enter. If it is busy, the message waits in its queue. `＋` creates an agent with the task you write; the two-robot icon writes to everyone who is free.
- **Stop, compact, close or reopen** an agent. Closing keeps its conversation.
- **Missions:** a board of tasks to hand out, from pending to reviewed.
- **Radar:** who is waiting for you, who is running out of context, who seems stuck, and which agents share a folder.
- **Make it yours:** five maps (office, café, library, greenhouse, spaceship), weather, time of day, parties, pets, and a wardrobe for every robot.
- **English and Spanish:** the switch is at the top right.

Walk with WASD, talk with `E`, write with Enter. `M` missions, `R` radar, `B` log, `N` new agent.

In VS Code the message is left written and you press Enter there. In Ghostty it is sent for you.

## Privacy

Everything runs on your computer. Botville reads Claude Code's own files (`~/.claude`), does not write to them and sends nothing out. The page only opens from your own machine and other websites cannot use it. **Another program on your computer could**: whatever reaches an agent from the page counts as written by you. Messages to your agents use tokens like any other.

## Author

Made by [Daniel Diab](https://danieldiab.github.io/). [MIT](LICENSE) license.

An independent project, not affiliated with Anthropic. Claude is a trademark of Anthropic.
