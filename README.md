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

Then delete the folder `~/Library/Application Support/Botville`, which holds the tiny app that notifies.

## What you can do

- **Review changes:** in an agent's conversation, its card or a mission to review. It shows its diff file by file (the commits of its branch and what it has not committed yet, against the branch it came from). Press a line number to comment on it; the comments reach it together as a message from you. It only reads: it does not touch its git index.
- **Its own copy:** when creating an agent, «Give it its own copy of the repository» opens it in a git worktree with a new branch, in `<repository>-agentes/<branch>`, beside the repository. That way two agents do not step on each other. When you close it from the page, or in the Repo tab, you can remove its copy. It is only removed if nobody works in it and it has no uncommitted changes, and it always asks you first; the branch stays with its commits. Files git ignores (like dependencies) go with it, and you are told how many.
- **Clashes between branches:** if two agents of one repository touch the same files on different branches (their commits or what they have not committed yet), the Radar, the log and the Repo tab warn you before the merge. If both branches already hold commits, `git merge-tree` tries the merge in memory, touching no checkout, and says which files would conflict. It looks every 20 seconds.
- **Repo:** each agent's branch, its uncommitted changes, whether it is up to date with its remote, and its pull request with its CI. If the CI is red, «See the CI error» brings the end of the log of each job that failed in GitHub Actions (with `gh run view --log-failed`) and «Send it» sends it to that branch's agent. The Radar also tells you about a red CI the tab has already read. It also draws the branch tree. The pull request and the CI need [`gh`](https://cli.github.com), signed in.
- **Spending**, in Stats: the tokens each agent, each project and each day spent (today, 7 days and total, subagents included; cache reads apart). With a daily limit per agent and per project (5 M and 20 M by default, 0 turns it off), the Radar and the log warn when one goes past it. The warning counts each live agent's main conversation.
- **Stats:** the same as `/stats`: tokens, favourite model, sessions, streaks, peak hour and an activity map.
- **A floor for each repository:** see every agent, or only the ones working in one repository.
- **See what each agent asks for.** While one waits you see its question with the options, or the tool with the exact command or file, in the Radar, its card, the bar and the notification. Whatever may delete, a `push --force` and anything written outside the project stands out. That comes from reading the text, so no mark does not mean it is safe. You answer in its session. When it cannot be told, it says so, mostly for sessions opened before Botville was installed or updated.
- **macOS notifications** when an agent needs you or finishes, with the page closed too, while the session that keeps it is open. Click one to go to that session; if it cannot be brought to the front, the page opens. The first time, macOS asks whether “Botville” may notify you. If you missed the question, turn it on in System Settings → Notifications → Botville. Until then, or if your Mac lacks Apple's developer tools (`xcode-select --install`), they come from Script Editor and clicking them does not take you to the session. Turn them off in the mod's “macOS notifications” option or in System Settings → Notifications. While the page has its own alerts on, these keep quiet.
- **See everyone at a glance.** Agents that work sit at a desk, free ones wander around, and the ones that need you raise a `!`.
- **Message without switching windows.** Pick an agent, write, press Enter. If it is busy, the message waits in its queue. `＋` creates an agent with the task you write; the two-robot icon writes to everyone who is free.
- **Stop, compact, close or reopen** an agent. Closing keeps its conversation.
- **Search:** the magnifier (or «Search the conversations» in the list) searches a text in all your Claude Code conversations, closed ones too, by project and dates. It searches what you, the agents and other sessions wrote, not what tools returned. It reads the transcripts in blocks, so it never loads a 1 GB one whole, and shows what it finds as it goes. A live conversation opens in the page; a closed one is reopened in Ghostty or VS Code.
- **While you were away:** if you come back to the page after 15 minutes or more, a summary tells you who finished and which files it edited, what failed (tools that ended in an error, red CI, clashes between branches), who waits for you and which missions are left to review. It also opens from the log. For the CI it asks `gh` only about the repositories of those who finished.
- **Missions:** a board of tasks to hand out, from pending to reviewed. With «After», a mission waits for another: once you mark the one before as done, it is handed over by itself to the same agent or to any free one in Ghostty. «Agents at a time» limits how many hold a mission at once, and «Pause all» stops the handing over without touching those in progress. All this happens while the page is open.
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

Botville runs on your computer. It reads Claude Code's own files (`~/.claude`) and does not change them. In your repositories it only writes when you ask: it creates an agent's copy when you hire it with that option and removes it when you confirm. While an agent waits, the mod notes what it asks for in its own folder (`~/.claude/plugins/data`) and deletes it when the turn ends; it never answers for you. Notifications show that text, on the lock screen too if your Mac shows previews there. **The Repo tab asks GitHub**, through `gh` and with your account, for the pull request and the CI of your agents' branches. Everything else stays on your computer. The page only opens from your own machine and other websites cannot use it. **Another program on your computer could**: whatever reaches an agent from the page counts as written by you. Messages to your agents use tokens like any other.

## Contributing

Raise `version` in `.claude-plugin/plugin.json` with every release. Claude Code compares that number: if it does not change, people who already installed Botville do not get the update.

## Author

Made by [Daniel Diab](https://danieldiab.github.io/) and [Jeronimo Lopez](https://github.com/Jeringa5).

[MIT](LICENSE) license.

An independent project, not affiliated with Anthropic. Claude is a trademark of Anthropic.
