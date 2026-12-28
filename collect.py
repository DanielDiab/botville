"""Follows the local Claude Code sessions and prints one JSON snapshot per line.

Reads ~/.claude/sessions/*.json (who is alive and its status) and the tail of each transcript,
incrementally: a transcript can weigh more than 1 GB. It never writes in them. The same snapshot is
served as a page on this machine alone (http://localhost:4777), for an app that draws no panes.
"""
import glob, json, os, re, secrets, shlex, signal, subprocess, sys, threading, time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urlsplit

import avisos, buscar, chat, choques, ci, copias, pide, revisar

HOME = os.path.expanduser(os.environ.get('CLAUDE_CONFIG_DIR') or '~/.claude')
SELF = sys.argv[1] if len(sys.argv) > 1 else ''
# The session that hands out the work, if any: its messages hold the titles of the others' tasks.
LEAD = sys.argv[3].strip() if len(sys.argv) > 3 else ''
# The tokens SELF's conversation may hold before it is compacted, as the engine says it.
WINDOW = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else 0
# The language of what this process says by itself, and whether it notifies: the page has its own switches.
ENGLISH = len(sys.argv) > 4 and sys.argv[4] == 'en'
NOTIFY = len(sys.argv) > 5 and sys.argv[5] == 'avisos' and sys.platform == 'darwin'
serving = threading.Event()  # of several readers, only the one that serves the page notifies
compacted = {}  # model -> the most tokens another session held when it was compacted by itself
ROLES = (('main', 'lead'), ('dev', 'code'), ('design', 'design'), ('diseñ', 'design'), ('spec', 'spec'),
         ('backend', 'server'), ('review', 'review'), ('qa', 'review'))
known = {}
BRIDGE = re.compile(r'session_[A-Za-z0-9]{1,64}')
bridges = {}  # session id -> its id in Remote Control
places = {}  # session id -> where the person writes to it: the kind of app, its terminal and its folder
UUID = re.compile(r'[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}')
VSCODE = '/Applications/Visual Studio Code.app'
# Ghostty knows each terminal by its tty. This only brings it to the front: nothing is ever typed in it.
FOCUS = '''on run argv
tell application "Ghostty"
repeat with t in terminals
if tty of t is item 1 of argv then
focus t
activate
return "ok"
end if
end repeat
end tell
return ""
end run'''
PORT = int(os.environ.get('AGENTES_PORT') or 4777)  # another one only to try a copy beside the one in use
latest = {'json': b'', 'v': 0}  # `v` grows at each change
fresh = threading.Condition()
RENEW = 600  # seconds a page's connection lasts: Safari keeps in memory all that came over an open one
# ponytail: a task given more than this many bytes ago is not found; raise it if a title is missing.
BACKFILL = 40_000_000
MARK = re.compile(r'^\s*: avance (\d+)/(\d+)\s*(.*)')
SKIP = (b'"type":"api-request', b'"type":"data-flow', b'"type":"file-history')
names = {}  # uds:<socket> -> the name of the session that listens there
summaries = {}  # msg_id -> the summary its sender gave, the best title a task has


def stamp(entry):
    try:
        return datetime.fromisoformat(entry['timestamp'].replace('Z', '+00:00')).timestamp()
    except (KeyError, ValueError, AttributeError):
        return time.time()


def line(text, size=160):
    first = next((l.strip() for l in str(text).splitlines() if l.strip()), '')
    first = re.sub(r'[*`#]{1,3}', '', first)
    return first if len(first) <= size else first[: size - 1] + '…'


def activity(name, args):
    base = os.path.basename(str(args.get('file_path', '')))
    if name == 'Bash':
        # Without a description, the command less what only prepares it (cd, S=/path).
        command = re.sub(r'^(\s*(cd|set|export)\s[^;&\n]*(;|&&|\n)|\s*\w+=\S*(;|&&|\n))+', '', str(args.get('command', '')))
        return line(args.get('description') or command or args.get('command', ''), 90)
    if name in ('Read', 'Edit', 'Write'):
        return {'Read': 'Lee ', 'Edit': 'Edita ', 'Write': 'Escribe '}[name] + base
    if name == 'SendMessage':
        return line(f"Mensaje a {names.get(args.get('to'), args.get('to', '?'))}: {args.get('summary') or args.get('message', '')}", 90)
    if name == 'Agent':
        return line(f"Lanza un subagente: {args.get('description', '')}", 90)
    if name.startswith('mcp__'):
        parts = name.split('__')
        return f"{parts[-1]} ({parts[1]})"
    return name


SKILLS = {'investigar': {'Read', 'Grep', 'Glob', 'LS', 'ToolSearch'}, 'construir': {'Edit', 'Write', 'MultiEdit', 'NotebookEdit'},
          'ejecutar': {'Bash', 'BashOutput', 'Monitor'}, 'explorar': {'WebFetch', 'WebSearch'}, 'coordinar': {'Agent', 'Task', 'SendMessage', 'TaskCreate', 'TaskUpdate'}}


def skill(name):
    # What comes from outside (the web, a browser, a connector) counts as exploring.
    return next((k for k, tools in SKILLS.items() if name in tools), 'explorar' if name.startswith('mcp__') else None)


class Session:
    def __init__(self):
        self.path, self.offset = None, 0
        self.task = self.mark = self.act = self.said = None
        self.ctx, self.model, self.branch = 0, '', ''
        self.tokens, self.files, self.ended, self.isSelf = {}, [], None, False
        # All it has done in what was read of its transcript, not in this task alone.
        self.did, self.turns, self.compacts, self.touched = dict.fromkeys(SKILLS, 0), 0, 0, set()
        self.pending = {}  # tool call id -> its name, its input and when: those without a result yet
        self.fails = []  # the last tools that ended in an error: when, which and the first line of what it said
        self.spent = {}  # message id -> its day and the tokens it spent: written once per block, counted once

    def start(self, title, at, by):
        self.task, self.mark, self.tokens, self.files = {'title': title, 'at': at, 'by': by}, None, {}, []

    def peer(self, origin, at, lead):
        if not lead or origin.get('name') != lead:
            return
        body = line(origin.get('body', ''))
        # A message that opens with «Aviso» adds to the task in hand: it does not replace it.
        if body.lower().startswith('aviso'):
            return
        self.start(summaries.get(origin.get('msg_id')) or body, at, lead)
        self.task['id'] = origin.get('msg_id')

    def read(self, lead):
        try:
            size = os.path.getsize(self.path)
        except OSError:
            return
        if size < self.offset:
            self.offset = 0
        if size == self.offset:
            return
        with open(self.path, 'rb') as fh:
            fresh = self.offset == 0 and size > BACKFILL
            fh.seek(size - BACKFILL if fresh else self.offset)
            if fresh:
                fh.readline()
            self.offset = fh.tell()
            # One line at a time: read whole, 40 MB of transcript would stay in this process's memory.
            for raw in fh:
                if not raw.endswith(b'\n'):
                    break  # still being written: it is read whole the next time
                self.offset += len(raw)
                if raw[:200].replace(b'": "', b'":"').find(SKIP[0]) >= 0 or any(s in raw[:80] for s in SKIP):
                    continue
                try:
                    entry = json.loads(raw)
                    if isinstance(entry, dict):
                        self.entry(entry, lead)
                except (ValueError, KeyError, TypeError, AttributeError):
                    continue

    def entry(self, e, lead):
        if e.get('isSidechain'):
            return
        at, kind = stamp(e), e.get('type')
        self.branch = e.get('gitBranch') or self.branch
        if kind == 'assistant':
            self.assistant(e['message'], at)
        elif kind == 'system' and e.get('subtype') == 'turn_duration':
            self.ended = at
            self.turns += 1
            self.pending.clear()
        elif kind == 'system' and e.get('subtype') == 'compact_boundary':
            info = e.get('compactMetadata') or {}
            self.compacts += 1
            self.ctx = info.get('postTokens') or self.ctx
            if info.get('trigger') == 'auto' and self.model and not self.isSelf:
                compacted[self.model] = max(compacted.get(self.model, 0), info.get('preTokens') or 0)
        elif kind == 'attachment':
            a = e.get('attachment') or {}
            if a.get('type') == 'queued_command':
                self.queued(a, at, lead)
        elif kind == 'user':
            content = (e.get('message') or {}).get('content')
            blocks = [b for b in content if isinstance(b, dict) and b.get('type') == 'tool_result'] if isinstance(content, list) else []
            results = [b.get('tool_use_id') for b in blocks]
            for b in blocks:
                if b.get('is_error'):
                    said = line(chat.plain(b.get('content')), 140)
                    # A question the person turned down is not a failure.
                    if not said.startswith(("The user doesn't want", 'The user rejected', '[Request interrupted')):
                        self.fails = [*self.fails[-7:], [at, (self.pending.get(b.get('tool_use_id')) or ('',))[0], said]]
            for call in results:
                self.pending.pop(call, None)
            # The person wrote: nothing from before waits any more.
            if not results and not e.get('isMeta'):
                self.pending.clear()
            result = e.get('toolUseResult')
            if isinstance(result, dict) and result.get('msg_id'):
                quoted = re.match(r'“(.*?)” →', str(result.get('message', '')), re.S)
                if quoted:
                    summaries[result['msg_id']] = line(quoted[1])
                return
            origin = e.get('origin') or {}
            if origin.get('kind') == 'peer':
                self.peer(origin, at, lead)
            elif not e.get('isMeta') and not e.get('isCompactSummary') and result is None:
                self.human(e['message'].get('content'), at)

    def queued(self, a, at, lead):
        origin = a.get('origin') or {}
        prompt = a.get('prompt')
        if origin.get('kind') == 'peer':
            self.peer(origin, at, lead)
        elif isinstance(prompt, str) and prompt.lstrip().startswith('<cross-session-message'):
            sender = re.search(r'from-name="([^"]*)"', prompt)
            body = prompt.split('>', 1)[-1]
            self.peer({'name': sender and sender[1], 'body': body}, at, lead)
        elif not a.get('isMeta') and a.get('commandMode', 'prompt') == 'prompt':
            self.human(prompt, at)

    def human(self, content, at):
        if isinstance(content, list):
            if any(b.get('type') == 'tool_result' for b in content):
                return
            content = '\n'.join(b.get('text', '') for b in content if b.get('type') == 'text')
        text = re.sub(r'<system-reminder>.*?</system-reminder>', '', str(content or ''), flags=re.S).strip()
        # Anything that opens with a tag, or a continued session's summary, was not typed by a person.
        if text and not text.startswith(('<', '[Image', '[Request', 'This session is being')):
            # A short answer («Sí, continúa») or a question goes on with the task in hand.
            if self.task and (len(text) < 40 or text.rstrip().endswith('?')):
                return
            self.start(line(text), at, 'Tú')

    def assistant(self, message, at):
        if message.get('model') == '<synthetic>':
            return
        self.model = message.get('model') or self.model
        u = message.get('usage') or {}
        fresh = (u.get('input_tokens') or 0) + (u.get('cache_creation_input_tokens') or 0)
        self.ctx = fresh + (u.get('cache_read_input_tokens') or 0) or self.ctx
        # One message is written once per block with the same usage: its id counts it once.
        self.tokens[message.get('id')] = fresh + (u.get('output_tokens') or 0)
        if u:
            self.spent[message.get('id')] = (datetime.fromtimestamp(at).date().isoformat(), fresh + (u.get('output_tokens') or 0))
            if len(self.spent) > 40_000:
                today = datetime.now().date().isoformat()
                self.spent = {k: v for k, v in self.spent.items() if v[0] == today}
        for block in message.get('content') or []:
            if block.get('type') == 'text' and block.get('text', '').strip():
                self.said = line(block['text'], 300)
            if block.get('type') != 'tool_use':
                continue
            name, args = block.get('name', ''), block.get('input') or {}
            self.pending[block.get('id')] = (name, args, at)
            found = MARK.match(str(args.get('command', ''))) if name == 'Bash' else None
            if found:
                done, total = int(found[1]), int(found[2])
                if total:
                    self.mark = {'done': min(done, total), 'total': total, 'step': line(found[3].strip(' ·"\''), 90)}
                continue
            self.act = {'text': activity(name, args), 'at': at, 'tool': name}
            path = args.get('file_path')
            if skill(name):
                self.did[skill(name)] += 1
            if name in SKILLS['construir'] and path:
                self.touched.add(path)
            if name in ('Edit', 'Write') and path and path not in self.files:
                self.files.append(path)

    def view(self, info):
        if self.task and self.task.get('id') in summaries:
            self.task['title'] = summaries[self.task['id']]
        sid = info['sessionId']
        return {
            'id': sid, 'name': info.get('name') or os.path.basename(info.get('cwd', '')) or sid[:8],
            'isSelf': sid == SELF, 'status': info.get('status') or 'busy',
            'since': (info.get('statusUpdatedAt') or 0) / 1000, 'cwd': info.get('cwd', ''), 'repo': repo_of(info.get('cwd', '')), 'copy': copy_of(info.get('cwd', '')),
            'task': self.task and {k: self.task[k] for k in ('title', 'at', 'by')},
            'ask': pide.asking(info, list(self.pending.values()), repo_of(info.get('cwd', '')), pide.noted(HOME, info)), 'mark': self.mark, 'act': self.act, 'said': self.said, 'ctx': self.ctx, 'model': self.model,
            'tokens': sum(self.tokens.values()), 'files': [os.path.basename(f) for f in self.files][-6:],
            'role': 'lead' if LEAD and info.get('name') == LEAD else next((role for word, role in ROLES if word in str(info.get('name', '')).lower()), 'none'),
            'place': locate(info)['kind'], 'queue': list(outbox.get(sid, [])),
            'stats': {'did': self.did, 'turns': self.turns, 'compacts': self.compacts, 'files': len(self.touched)}, 'fails': self.fails[-5:],
            'today': sum(v for d, v in self.spent.values() if d == datetime.now().date().isoformat()),
            'canOpen': bool(BRIDGE.fullmatch(str(info.get('bridgeSessionId')))), 'fileCount': len(self.files), 'size': self.offset, 'subagents': subagents(self.path),
        }


def subagents(path):
    now, count = time.time(), 0
    for f in glob.glob(os.path.join((path or '')[:-6], 'subagents', '*.jsonl')) if path else []:
        try:
            count += now - os.path.getmtime(f) < 45
        except OSError:
            pass
    return count


checked = {}  # folder -> when git was last asked about it, and its answer


def repo(cwd):
    at, seen = checked.get(cwd, (0, None))
    if time.time() - at > 10:
        seen = status(cwd)
        checked[cwd] = (time.time(), seen)
    return seen


def status(cwd):
    try:
        out = subprocess.run(['git', '--no-optional-locks', '-C', cwd, 'status', '--porcelain', '-b'],
                             capture_output=True, text=True, timeout=5)
    except (OSError, subprocess.SubprocessError):
        return None
    if out.returncode:
        return None
    head, *changes = out.stdout.splitlines()
    return {'name': os.path.basename(cwd), 'branch': head[3:].removeprefix('No commits yet on ').split('...')[0], 'changes': len(changes)}


TRANSCRIPTS = os.path.join(HOME, 'projects')
tally = {'read': {}, 'seen': set(), 'asked': set(), 'models': {}, 'days': {}, 'hours': [0] * 24, 'sessions': {}, 'tools': 0, 'messages': 0, 'ready': False,
         'spend': {}, 'projects': {}}
counting = threading.Lock()


def count_line(line):
    """One line of a transcript into the tally: its message once, even when a resumed session copies it, and the tokens of each answer once."""
    if b'"type":"assistant"' not in line and b'"type":"user"' not in line:
        return
    try:
        d = json.loads(line)
    except ValueError:
        return
    if d.get('type') not in ('user', 'assistant') or not d.get('timestamp') or d.get('uuid') in tally['seen']:
        return
    tally['seen'].add(d.get('uuid'))
    try:
        when = datetime.fromisoformat(d['timestamp'].replace('Z', '+00:00')).astimezone()
    except ValueError:
        return
    day = tally['days'].setdefault(when.date().isoformat(), {'messages': 0, 'tokens': 0, 'sessions': set()})
    day['messages'] += 1
    tally['messages'] += 1
    tally['hours'][when.hour] += 1
    sid = d.get('sessionId')
    if sid and not d.get('isSidechain'):
        day['sessions'].add(sid)
        t = when.timestamp()
        one = tally['sessions'].setdefault(sid, [t, t, 0])
        one[0], one[1], one[2] = min(one[0], t), max(one[1], t), one[2] + 1
    m = d.get('message') if isinstance(d.get('message'), dict) else {}
    if d['type'] == 'assistant':
        tally['tools'] += sum(1 for c in m.get('content') or [] if isinstance(c, dict) and c.get('type') == 'tool_use')
        use, model, key = m.get('usage'), m.get('model'), (m.get('id'), d.get('requestId'))
        if use and model and model != '<synthetic>' and key not in tally['asked']:
            tally['asked'].add(key)
            row = tally['models'].setdefault(model, {'input': 0, 'output': 0, 'cacheRead': 0, 'cacheWrite': 0})
            row['input'] += use.get('input_tokens') or 0
            row['output'] += use.get('output_tokens') or 0
            row['cacheRead'] += use.get('cache_read_input_tokens') or 0
            row['cacheWrite'] += use.get('cache_creation_input_tokens') or 0
            day['tokens'] += (use.get('input_tokens') or 0) + (use.get('output_tokens') or 0)
            # What it spent: what it read fresh, what it wrote to the cache and what it wrote back. Its subagents count for it.
            spent = (use.get('input_tokens') or 0) + (use.get('cache_creation_input_tokens') or 0) + (use.get('output_tokens') or 0)
            key, cwd = when.date().isoformat(), d.get('cwd') or ''
            one = tally['spend'].setdefault(sid or '?', {'tokens': 0, 'cwd': cwd, 'last': 0, 'days': {}})
            one['tokens'] += spent
            one['cwd'] = one['cwd'] or cwd
            one['last'] = max(one['last'], when.timestamp())
            one['days'][key] = one['days'].get(key, 0) + spent
            place = tally['projects'].setdefault(repo_of(cwd) if cwd and os.path.isdir(cwd) else cwd or '?', {'tokens': 0, 'days': {}})
            place['tokens'] += spent
            place['days'][key] = place['days'].get(key, 0) + spent
            day['spent'] = day.get('spent', 0) + spent


def count():
    """Reads what the transcripts gained since the last time: each one from where it was left, up to its last whole line."""
    with counting:
        for path in glob.glob(os.path.join(TRANSCRIPTS, '**', '*.jsonl'), recursive=True):
            try:
                size = os.path.getsize(path)
            except OSError:
                continue
            at = tally['read'].get(path, 0)
            if size <= at:
                # ponytail: a transcript that shrank is not read again, its old lines stay counted.
                tally['read'][path] = min(at, size)
                continue
            try:
                # One line at a time, as Session.read: a transcript can weigh more than 1 GB.
                with open(path, 'rb') as fh:
                    fh.seek(at)
                    for raw in fh:
                        if not raw.endswith(b'\n'):
                            break
                        at += len(raw)
                        count_line(raw)
            except OSError:
                pass
            tally['read'][path] = at
        tally['ready'] = True


def stats():
    """The same as /stats in Claude Code, from the tally: tokens by model, sessions, days, streaks and hours."""
    if not tally['ready']:
        # Reading them all takes seconds and memory: only once someone asks. The page asks again until it is ready.
        if not counting.locked():
            threading.Thread(target=count, daemon=True).start()
        return {'ready': False}
    count()
    models = {m: dict(r) for m, r in tally['models'].items()}
    days = {d: [v['messages'], v['tokens'], len(v['sessions'])] for d, v in tally['days'].items()}
    sessions, messages, tools = len(tally['sessions']), tally['messages'], tally['tools']
    longest = max(([v[1] - v[0], v[2], v[0]] for v in tally['sessions'].values()), default=None)
    first = min((v[0] for v in tally['sessions'].values()), default=None)
    # The transcripts Claude Code already deleted live on only in its own summary: it is added while it ends before them.
    try:
        with open(os.path.join(HOME, 'stats-cache.json')) as fh:
            old = json.load(fh)
        if old.get('lastComputedDate') and (not days or old['lastComputedDate'] < min(days)):
            for m, r in (old.get('modelUsage') or {}).items():
                row = models.setdefault(m, {'input': 0, 'output': 0, 'cacheRead': 0, 'cacheWrite': 0})
                for k, o in (('input', 'inputTokens'), ('output', 'outputTokens'), ('cacheRead', 'cacheReadInputTokens'), ('cacheWrite', 'cacheCreationInputTokens')):
                    row[k] += r.get(o) or 0
            for a in old.get('dailyActivity') or []:
                days.setdefault(a['date'], [a.get('messageCount', 0), 0, a.get('sessionCount', 0)])
                tools += a.get('toolCallCount', 0)
            sessions, messages = sessions + (old.get('totalSessions') or 0), messages + (old.get('totalMessages') or 0)
            ls = old.get('longestSession') or {}
            if ls.get('duration') and (not longest or ls['duration'] / 1000 > longest[0]):
                longest = [ls['duration'] / 1000, ls.get('messageCount', 0), datetime.fromisoformat(ls['timestamp'].replace('Z', '+00:00')).timestamp()]
            if old.get('firstSessionDate'):
                first = datetime.fromisoformat(old['firstSessionDate'].replace('Z', '+00:00')).timestamp()
    except (OSError, ValueError, KeyError, TypeError):
        pass
    order = sorted(days)
    streak, best, run, prev = 0, 0, 0, None
    for d in order:
        n = datetime.fromisoformat(d).toordinal()
        run = run + 1 if prev is not None and n == prev + 1 else 1
        best, prev = max(best, run), n
    today = datetime.now().date().toordinal()
    if prev is not None and today - prev <= 1:
        streak = run
    today = datetime.now().date()
    last = [(today.fromordinal(today.toordinal() - i)).isoformat() for i in range(30)]
    week = set(last[:7])
    spend = {
        'agents': sorted(({'sid': sid, 'cwd': v['cwd'], 'tokens': v['tokens'], 'today': v['days'].get(last[0], 0), 'week': sum(t for d, t in v['days'].items() if d in week), 'last': v['last']}
                          for sid, v in tally['spend'].items()), key=lambda r: -r['tokens'])[:40],
        'projects': sorted(({'cwd': cwd, 'tokens': v['tokens'], 'today': v['days'].get(last[0], 0), 'week': sum(t for d, t in v['days'].items() if d in week)}
                            for cwd, v in tally['projects'].items()), key=lambda r: -r['tokens'])[:20],
        'days': {d: tally['days'].get(d, {}).get('spent', 0) for d in last},
    }
    return {
        'ready': True, 'models': models, 'messages': messages, 'tools': tools, 'sessions': sessions, 'first': first, 'activeDays': len(days), 'spend': spend,
        'streak': streak, 'bestStreak': best, 'longest': longest and {'seconds': longest[0], 'messages': longest[1], 'at': longest[2]},
        'hours': tally['hours'], 'days': days,
    }


prs = {}


def git(where, *args):
    """A git command's answer, or nothing when it fails. It takes no optional locks: an agent may be using git there."""
    try:
        out = subprocess.run(['git', '--no-optional-locks', '-C', where, *args], capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.SubprocessError):
        return ''
    return out.stdout if out.returncode == 0 else ''


def verdict(check):
    """One CI check as gh tells it: passed, failed or still running."""
    if (check.get('status') or 'COMPLETED').upper() != 'COMPLETED':
        return 'pending'
    state = (check.get('conclusion') or check.get('state') or '').upper()
    if state in ('SUCCESS', 'NEUTRAL', 'SKIPPED'):
        return 'pass'
    return 'pending' if state in ('', 'PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS') else 'fail'


def pull_request(where, branch):
    """The pull request of a branch and its CI, by gh: asked at most once a minute, since it goes to GitHub."""
    hit = prs.get((where, branch))
    if hit and time.time() - hit[0] < 60:
        return hit[1]
    pr = None
    try:
        out = subprocess.run(['gh', 'pr', 'view', branch, '--json', 'number,title,state,isDraft,url,reviewDecision,mergedAt,statusCheckRollup'],
                             cwd=where, capture_output=True, text=True, timeout=15)
        if out.returncode == 0:
            pr = json.loads(out.stdout)
            raw = pr.pop('statusCheckRollup') or []
            checks = [(c.get('name') or c.get('context') or '?', verdict(c)) for c in raw]
            pr['failed'] = ci.failed(raw, verdict)[:8]
            pr['checks'] = {v: sum(1 for _, w in checks if w == v) for v in ('pass', 'fail', 'pending')}
            pr['checkNames'] = [list(c) for c in checks[:12]]
    except (OSError, ValueError, subprocess.SubprocessError):
        pr = None
    prs[(where, branch)] = (time.time(), pr)
    return pr


def worktree(where, names):
    """What Claude Code tells of a checkout: its branch against its upstream, the changes not committed and its pull request."""
    branch = git(where, 'branch', '--show-current').strip()
    up = git(where, 'rev-parse', '--abbrev-ref', '@{upstream}').strip()
    ahead = behind = 0
    if up:
        try:
            ahead, behind = map(int, git(where, 'rev-list', '--left-right', '--count', 'HEAD...@{upstream}').split())
        except ValueError:
            pass
    staged = unstaged = untracked = 0
    for line in git(where, 'status', '--porcelain=v1').splitlines():
        if line.startswith('??'):
            untracked += 1
        else:
            staged += line[0] not in ' ?'
            unstaged += line[1] != ' '
    # diff rewrites the index by itself even without optional locks, unless told not to.
    stat = git(where, '-c', 'diff.autoRefreshIndex=false', 'diff', 'HEAD', '--shortstat')
    num = lambda word: int((re.search(r'(\d+) ' + word, stat) or [0, 0])[1])
    last = git(where, 'log', '-1', '--format=%s%x1f%at').strip().split('\x1f')
    return {'path': where, 'agents': names, 'branch': branch, 'head': git(where, 'rev-parse', '--short', 'HEAD').strip(), 'upstream': up,
            'ahead': ahead, 'behind': behind, 'staged': staged, 'unstaged': unstaged, 'untracked': untracked,
            'added': num('insertion'), 'removed': num('deletion'), 'last': last[0] if last[0] else '', 'lastAt': int(last[1]) if len(last) > 1 else 0,
            'pr': pull_request(where, branch) if branch else None}


def agents_in(repo):
    """The checkouts of a repository where agents are now, each with its agents' names; only a repository of an agent is asked."""
    try:
        agents = json.loads(latest['json'] or b'{}').get('agents', [])
    except ValueError:
        return None
    if not repo or not any(a.get('repo') == repo for a in agents):
        return None
    tops = {}
    for a in agents:
        if a.get('repo') == repo:
            top = git(a['cwd'], 'rev-parse', '--show-toplevel').strip() or a['cwd']
            tops.setdefault(top, []).append(a.get('name') or '')
    return tops


def repo_view(repo):
    tops = agents_in(repo)
    if tops is None:
        return None
    live = [(i.get('name') or '', i.get('cwd', '')) for i in alive()]
    return {'repo': repo, 'checkouts': [worktree(top, names) for top, names in sorted(tops.items())], 'copies': copias.copies(repo, live)}


def checkout_on(repo, branch):
    """The checkout of a repository where agents are now that is on that branch, and its agents' names."""
    tops = agents_in(repo)
    for top, names in (tops or {}).items():
        if branch and git(top, 'branch', '--show-current').strip() == branch:
            return top, names
    return None, []


def ci_view(repo, branch):
    """Why the CI of a branch's pull request fails: each failed job with the end of its log."""
    top, _ = checkout_on(repo, branch)
    if top is None:
        return None
    pr = pull_request(top, branch)
    if not pr:
        return {'pr': None, 'failed': []}
    return {'pr': pr['number'], 'url': pr['url'], 'failed': [{**f, 'log': ci.log(top, f['job']) if f['job'] else None} for f in pr.get('failed', [])[:5]]}


def ci_send(ask):
    """A failed job's error, sent to an agent that works on that branch."""
    repo, branch, job = str(ask.get('repo') or ''), str(ask.get('branch') or ''), str(ask.get('job') or '')
    top, _ = checkout_on(repo, branch)
    info = next((i for i in alive() if i['sessionId'] == ask.get('id')), None)
    if top is None or info is None or repo_of(info.get('cwd', '')) != repo or git(info['cwd'], 'branch', '--show-current').strip() != branch:
        return None
    pr = pull_request(top, branch) or {}
    failure = next((f for f in pr.get('failed', []) if f['job'] == job), None)
    found = failure and ci.log(top, job)
    if not found:
        return None
    text = ci.message(pr['number'], {**failure, **found}, ENGLISH if ask.get('en') is None else bool(ask.get('en')))
    done = say({'id': info['sessionId'], 'text': text})
    return {'how': done['how'] if done else None, 'text': text}


def graph(repo):
    """The latest commits of every branch, newest first, each with its parents and its names: enough to draw the tree."""
    if agents_in(repo) is None:
        return None
    out = git(repo, 'log', '--branches', '--remotes', '--tags', 'HEAD', '--date-order', '-n', '200', '--format=%H%x1f%P%x1f%D%x1f%s%x1f%an%x1f%at')
    rows = [line.split('\x1f') for line in out.splitlines()]
    return {'head': git(repo, 'rev-parse', 'HEAD').strip(), 'commits': [{'h': r[0], 'p': r[1].split(), 'refs': [x for x in r[2].split(', ') if x], 's': r[3], 'a': r[4], 't': int(r[5])} for r in rows if len(r) == 6]}


roots = {}


def repo_of(cwd):
    """The repository a folder belongs to, the same for all its worktrees; outside git, the folder itself."""
    if cwd and cwd not in roots:
        try:
            out = subprocess.run(['git', '-C', cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir'], capture_output=True, text=True, timeout=5)
            roots[cwd] = os.path.dirname(out.stdout.strip().rstrip('/')) if out.returncode == 0 else cwd
        except (OSError, subprocess.SubprocessError):
            roots[cwd] = cwd
    return roots.get(cwd, '')


tops = {}


def copy_of(cwd):
    """The worktree a folder is in, when it is not the repository's main checkout: one of the agents' own copies."""
    if cwd and cwd not in tops:
        top = git(cwd, 'rev-parse', '--show-toplevel').strip()
        tops[cwd] = top if top and repo_of(cwd) and os.path.realpath(top) != os.path.realpath(repo_of(cwd)) else ''
    return tops.get(cwd, '')


def uncopy(ask):
    """Removes an agent's copy once its work is committed: only of a repository an agent of this page was in."""
    repo, path = str(ask.get('repo') or ''), str(ask.get('path') or '')
    if not repo or repo not in set(roots.values()) or not os.path.isdir(repo):
        return {'error': 'notfound'}
    return copias.remove(repo, path, [(i.get('name') or '', i.get('cwd', '')) for i in alive()], ask.get('really') is True)


def locate(info):
    """Which app holds a session, by the programs above it; asked once for each."""
    sid = info['sessionId']
    if sid in places and places[sid]['pid'] == info['pid']:
        return places[sid]
    kind, tty, pid = '', '', info['pid']
    try:
        for _ in range(12):
            out = subprocess.run(['ps', '-o', 'ppid=,tty=,comm=', '-p', str(pid)], capture_output=True, text=True, timeout=5)
            parent, term, app = out.stdout.strip().split(None, 2)
            tty = tty or (term if term.startswith('ttys') else '')
            if '/Ghostty.app/' in app and tty:
                kind = 'ghostty'
            elif app.startswith(VSCODE + '/'):
                kind = 'vscode' if info.get('entrypoint') == 'claude-vscode' else 'vscode-terminal'
            pid = int(parent)
            if kind or pid <= 1:
                break
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    places[sid] = {'pid': info['pid'], 'kind': kind, 'tty': '/dev/' + tty, 'cwd': info.get('cwd', '')}
    return places[sid]


def bring(sid):
    """Brings a session's own window to the front. Says whether it could."""
    place = places.get(sid) or {'kind': ''}
    run = lambda *argv: subprocess.run(argv, capture_output=True, text=True, timeout=20)
    try:
        if place['kind'] == 'ghostty':
            return run('osascript', '-e', FOCUS, place['tty']).stdout.strip() == 'ok'
        if place['kind'].startswith('vscode') and os.path.isdir(place['cwd']):
            # The folder first: the link opens in the window in front.
            if run('open', '-a', VSCODE, place['cwd']).returncode:
                return False
            if place['kind'] == 'vscode' and UUID.fullmatch(sid):
                time.sleep(1)
                return run('open', f'vscode://anthropic.claude-code/open?session={sid}').returncode == 0
            return True
    except (OSError, subprocess.SubprocessError):
        pass
    return False


GHOSTTY = '/Applications/Ghostty.app'
OPEN = '''on run argv
tell application "Ghostty"
set c to new surface configuration
set initial working directory of c to item 1 of argv
set initial input of c to item 2 of argv
if (count of windows) is 0 then
new window with configuration c
else
new tab in front window with configuration c
end if
activate
end tell
return "ok"
end run'''
chosen = []  # folders the person picked in the system's own dialog
gone = {}  # session id -> its place, for those closed from the page: they can be opened again


def apps():
    return [k for k, path in (('ghostty', GHOSTTY), ('vscode', VSCODE)) if os.path.isdir(path)]


def folders():
    """Where the person has worked with Claude, the latest first. A new agent opens in one of these alone."""
    seen = {}
    try:
        with open(os.path.join(HOME, 'history.jsonl')) as fh:
            for raw in fh:
                try:
                    entry = json.loads(raw)
                    seen[entry['project']] = entry['timestamp']
                except (ValueError, KeyError, TypeError):
                    continue
    except OSError:
        pass
    past = [f for f, _ in sorted(seen.items(), key=lambda p: -p[1])]
    return [f for f in dict.fromkeys(chosen[::-1] + past) if isinstance(f, str) and os.path.isdir(f)][:12]


def choose_folder(english=False):
    prompt = 'Which folder will the new agent work in?' if english else '¿En qué carpeta trabajará el nuevo agente?'
    script = f'POSIX path of (choose folder with prompt "{prompt}")'
    try:
        done = subprocess.run(['osascript', '-e', 'activate', '-e', script], capture_output=True, text=True, timeout=180)
    except (OSError, subprocess.SubprocessError):
        return None
    path = done.stdout.strip().rstrip('/')
    if done.returncode or not os.path.isdir(path):
        return None
    chosen.append(path)
    return path


def clean(text, size):
    # One line without control characters: in a terminal a line break would run what is only being written.
    return re.sub(r'[\x00-\x1f\x7f-\x9f\u2028\u2029]+', ' ', str(text or '')).strip()[:size]


def launch(app, folder, command='', link=''):
    try:
        if app == 'ghostty':
            done = subprocess.run(['osascript', '-e', OPEN, folder, command], capture_output=True, text=True, timeout=30)
            return done.stdout.strip() == 'ok'
        if app == 'vscode':
            if subprocess.run(['open', '-a', VSCODE, folder], capture_output=True, timeout=20).returncode:
                return False
            time.sleep(1.5)
            return subprocess.run(['open', 'vscode://anthropic.claude-code/open' + link], capture_output=True, timeout=20).returncode == 0
    except (OSError, subprocess.SubprocessError):
        pass
    return False


def hire(ask):
    """Opens a new session, which starts with its task. In VS Code the task is left written."""
    app, folder = ask.get('app'), ask.get('folder')
    if app not in apps() or folder not in folders():
        return False
    name, task = clean(ask.get('name'), 60), clean(ask.get('task'), 4000)
    if ask.get('worktree'):
        # Its own copy of the repository, with its own branch: it opens there.
        folder, why = copias.create(folder, clean(ask.get('branch'), 120))
        if why:
            return {'error': why}
    command = 'claude' + (' --name=' + shlex.quote(name) if name else '')
    command += (' -- ' + shlex.quote(task) if task else '') + '\n'
    return {'folder': folder} if launch(app, folder, command, '?prompt=' + quote(task) if task else '') else False


KEYS = '''on run argv
tell application "Ghostty"
repeat with t in terminals
if tty of t is item 1 of argv then
if item 2 of argv is "text" then
input text (item 3 of argv) to t
else
send key (item 3 of argv) to t
end if
return "ok"
end if
end repeat
end tell
return ""
end run'''
# session id -> the messages that wait for it to be free. They survive a renewal of this reader, not its end.
outbox = {k: v for k, v in json.loads(os.environ.pop('AGENTES_COLA', '{}')).items()}
sent = {}  # session id -> its status stamp when the last message left, and when that was
sending = threading.RLock()


def press(place, kind, value):
    try:
        done = subprocess.run(['osascript', '-e', KEYS, place['tty'], kind, value], capture_output=True, text=True, timeout=15)
        return done.stdout.strip() == 'ok'
    except (OSError, subprocess.SubprocessError):
        return False


def is_claude(pid):
    try:
        out = subprocess.run(['ps', '-o', 'comm=', '-p', str(pid)], capture_output=True, text=True, timeout=5).stdout
    except (OSError, subprocess.SubprocessError):
        return False
    return os.path.basename(out.strip()) == 'claude'


def find(sid):
    """A session that is still Claude's own process. A number used again by another program, or a child
    of some terminal, would take what is written here to the wrong place."""
    info = next((i for i in alive() if i['sessionId'] == sid), None)
    return info if info and is_claude(info['pid']) else None


def flush(sid):
    """Sends the first message that waits for a session, only while it is free: with a question on
    screen, an Enter from here would answer it."""
    with sending:
        info, queue = find(sid), outbox.get(sid)
        if info is None:
            outbox.pop(sid, None)
            return False
        if not queue or info.get('status') != 'idle' or locate(info)['kind'] != 'ghostty':
            return False
        # The last one may not have changed the status yet.
        stamp_, at = sent.get(sid, (None, 0))
        if stamp_ == info.get('statusUpdatedAt') and time.time() - at < 20:
            return False
        if not press(locate(info), 'text', queue[0]):
            return False
        queue.pop(0)
        if not queue:
            outbox.pop(sid, None)
        time.sleep(.3)
        again = find(sid)
        if again is None or again.get('status') != 'idle':
            return False
        sent[sid] = (again.get('statusUpdatedAt'), time.time())
        return press(locate(info), 'key', 'enter')


def say(ask):
    """A message the person wrote on the page: sent, kept until the agent is free, or left written."""
    sid, text = str(ask.get('id')), clean(ask.get('text'), 4000)
    info = find(sid)
    if info is None or not text or not UUID.fullmatch(sid):
        return None
    # A leading «!» would run a command of the shell with no permission asked.
    text = ' ' + text if text.startswith('!') else text
    place = locate(info)
    if place['kind'] == 'ghostty':
        with sending:
            if len(outbox.get(sid, [])) >= 20:
                return None
            outbox.setdefault(sid, []).append(text)
            return {'how': 'sent' if flush(sid) else 'queued'}
    if place['kind'] == 'vscode' and info.get('status') == 'idle' and os.path.isdir(place['cwd']):
        # The extension takes a text but leaves the sending to the person.
        return {'how': 'written'} if launch('vscode', place['cwd'], link=f'?session={sid}&prompt=' + quote(text, safe='')) else None
    return None


def changes(sid):
    """The work of a live session to review, by its id alone: the folder is never taken from the request."""
    info = next((i for i in alive() if i['sessionId'] == sid), None)
    return revisar.review(git, info['cwd']) if info and os.path.isdir(info.get('cwd', '')) else None


def comment(ask):
    """The comments made on a review, sent to its agent as one message. Its text comes back too: when it cannot be
    sent, the page copies it for the person."""
    notes = [c for c in ask.get('comments') or [] if isinstance(c, dict) and str(c.get('text') or '').strip() and c.get('path')]
    if not notes or len(notes) > 100:
        return None
    text = revisar.message(notes, ENGLISH if ask.get('en') is None else bool(ask.get('en')))
    if len(text) > 4000:
        return {'how': 'long', 'text': text}
    done = say({'id': ask.get('id'), 'text': text})
    return {'how': done['how'] if done else None, 'text': text}


def unsay(sid):
    with sending:
        return outbox.pop(sid, None) is not None


def stop(sid):
    """Escape, as the person would press it, while the agent works: never on a question."""
    info = find(sid)
    if info is None or info.get('status') in ('idle', 'waiting') or locate(info)['kind'] != 'ghostty':
        return False
    return press(locate(info), 'key', 'escape')


def move(sid):
    """Takes a session of VS Code to Ghostty, where it can be sent messages."""
    info = find(sid)
    if info is None or locate(info)['kind'] != 'vscode' or 'ghostty' not in apps() or not dismiss(sid):
        return False
    gone[sid] = {**gone[sid], 'kind': 'ghostty'}
    return reopen(sid)


def dismiss(sid):
    """Ends a session as closing its terminal would. Its conversation stays on disk."""
    info = find(sid)
    if info is None or sid == SELF:
        return False
    try:
        gone[sid] = locate(info)
        os.kill(info['pid'], signal.SIGTERM)
        for _ in range(80):
            time.sleep(.1)
            os.kill(info['pid'], 0)
    except ProcessLookupError:
        return True
    except (OSError, subprocess.SubprocessError):
        pass
    return False


def reopen(sid):
    place = gone.get(sid)
    if not place or not UUID.fullmatch(sid) or not os.path.isdir(place['cwd']):
        return False
    app = 'vscode' if place['kind'] == 'vscode' else 'ghostty'
    return app in apps() and launch(app, place['cwd'], f'claude --resume {sid}\n', f'?session={sid}')


def find_text(query):
    """A search in every transcript, closed ones too, from where its cursor says: see buscar.py."""
    one = lambda k: (query.get(k) or [''])[0]
    try:
        cursor = json.loads(one('cursor')) if one('cursor') else None
        since, until = (int(one(k) or 0) for k in ('from', 'to'))
    except ValueError:
        return None
    found = buscar.search(TRANSCRIPTS, one('q')[:200], one('project'), since, until, cursor if isinstance(cursor, dict) else None)
    live = {i['sessionId']: i.get('name') or '' for i in alive()}
    for h in found['hits']:
        h['alive'], h['name'] = h['sid'] in live, live.get(h['sid'], '')
    return found


def resume(sid):
    """Opens a closed conversation again, in its own folder; a live one is brought to the front."""
    if not UUID.fullmatch(sid):
        return False
    if find(sid):
        return bring(sid)
    path = next(iter(glob.glob(os.path.join(TRANSCRIPTS, '*', sid + '.jsonl'))), None)
    cwd = ''
    try:
        with open(path or '', 'rb') as fh:
            for _ in range(400):
                raw = fh.readline()
                m = re.search(rb'"cwd":\s*"((?:[^"\\]|\\.)*)"', raw)
                if m or not raw:
                    cwd = json.loads(b'"' + m[1] + b'"') if m else ''
                    break
    except (OSError, ValueError):
        return False
    app = next((a for a in ('ghostty', 'vscode') if a in apps()), '')
    return bool(app) and os.path.isdir(cwd) and launch(app, cwd, f'claude --resume {sid}\n', f'?session={sid}')


def alive():
    found = []
    for f in glob.glob(os.path.join(HOME, 'sessions', '*.json')):
        try:
            with open(f) as fh:
                info = json.load(fh)
            os.kill(info['pid'], 0)
            info['sessionId']
        except (OSError, ValueError, KeyError, TypeError):
            continue
        if info.get('kind', 'interactive') == 'interactive':
            found.append(info)
    # The coordinator first: its sent messages hold the titles of the others' tasks.
    return sorted(found, key=lambda i: (i.get('name') != LEAD, i.get('name') or ''))


def transcript(info):
    folder = re.sub(r'[^A-Za-z0-9]', '-', info.get('cwd', ''))
    path = os.path.join(HOME, 'projects', folder, info['sessionId'] + '.jsonl')
    if os.path.exists(path):
        return path
    return next(iter(glob.glob(os.path.join(HOME, 'projects', '*', info['sessionId'] + '.jsonl'))), None)


def limit(agent):
    """The window an agent's context is a share of, and whether that is an estimate."""
    try:
        with open(os.path.join(HOME, 'settings.json')) as fh:
            own = json.load(fh)['modelSettings'][agent['model']]['autoCompactWindow']
        return int(own), False
    except (OSError, ValueError, KeyError, TypeError):
        pass
    if agent['isSelf'] and WINDOW:
        return WINDOW, False
    # The engine compacts some 32k tokens short of the window: measured with a window of 500k.
    seen = compacted.get(agent['model'], 0)
    return (round((seen + 32_000) / 50_000) * 50_000, True) if seen else (0, False)


CLASH = 20  # seconds between two looks for clashes between branches: each one asks git several times per checkout
clashing = {'at': 0, 'found': []}


def clashes(infos):
    """Agents of one repository on different branches that touch the same files, looked at every CLASH seconds."""
    if time.time() - clashing['at'] < CLASH:
        return clashing['found']
    groups = {}
    for i in infos:
        cwd = i.get('cwd', '')
        if not cwd or repo(cwd) is None:
            continue
        top = copy_of(cwd) or repo_of(cwd)
        groups.setdefault(repo_of(cwd), {}).setdefault(top, []).append(i.get('name') or os.path.basename(cwd))
    found = []
    for root, tops in sorted(groups.items()):
        if len(tops) > 1:
            checkouts = [(top, git(top, 'branch', '--show-current').strip(), names) for top, names in sorted(tops.items())]
            found += choques.clashes(git, lambda w, *a: copias.run(w, *a)[:2], root, checkouts)
    clashing.update(at=time.time(), found=found)
    return found


def snapshot(known):
    infos = alive()
    bridges.update({i['sessionId']: str(i.get('bridgeSessionId')) for i in infos})
    names.update({'uds:' + str(i.get('messagingSocketPath')): i.get('name') for i in infos if i.get('name')})
    for info in infos:
        s = known.setdefault(info['sessionId'], Session())
        s.path, s.isSelf = s.path or transcript(info), info['sessionId'] == SELF
        if s.path:
            s.read(LEAD)
            # The status may come a moment before what is asked is written.
            if info.get('status') == 'waiting' and not s.pending and time.time() - (info.get('statusUpdatedAt') or 0) / 1000 < 2 and not pide.noted(HOME, info):
                time.sleep(.6)
                s.read(LEAD)
    repos = [r for r in map(repo, sorted({i.get('cwd', '') for i in infos if i.get('cwd')})) if r]
    agents = [known[i['sessionId']].view(i) for i in infos]
    for a in agents:
        a['window'], a['isEstimate'] = limit(a)
    return {'agents': agents, 'repos': repos, 'apps': apps(), 'home': os.path.expanduser('~'), 'clashes': clashes(infos)}


WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web')
INCLUDE = re.compile(r'/\*@include ([\w.-]+)\*/\n')


def page():
    """web/page.html with each of its parts in its place: one answer, as before, read again at each visit."""
    def part(m):
        with open(os.path.join(WEB, m[1])) as fh:
            return fh.read()
    with open(os.path.join(WEB, 'page.html')) as fh:
        return INCLUDE.sub(part, fh.read())


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        # Only a page opened as localhost may read this: another site's name pointed here is refused.
        if self.headers.get('Host') not in (f'localhost:{PORT}', f'127.0.0.1:{PORT}'):
            return self.send_error(403)
        url = urlsplit(self.path)
        if url.path == '/data':
            return self.answer(latest['json'], 'application/json', "default-src 'none'")
        if url.path == '/events':
            query = parse_qs(url.query)
            return self.events(15 if 'slow' in query else 0, 'avisa' in query)
        if url.path in ('/git', '/graph', '/ci'):
            query = parse_qs(url.query)
            repo = (query.get('repo') or [''])[0]
            body = ci_view(repo, (query.get('branch') or [''])[0]) if url.path == '/ci' else (repo_view if url.path == '/git' else graph)(repo)
            if body is None:
                return self.send_error(404)
            return self.answer(json.dumps(body, ensure_ascii=False).encode(), 'application/json', "default-src 'none'")
        if url.path == '/stats':
            return self.answer(json.dumps(stats()).encode(), 'application/json', "default-src 'none'")
        if url.path == '/diff':
            body = changes((parse_qs(url.query).get('id') or [''])[0])
            if body is None:
                return self.send_error(404)
            return self.answer(json.dumps(body, ensure_ascii=False).encode(), 'application/json', "default-src 'none'")
        if url.path == '/search':
            body = find_text(parse_qs(url.query))
            if body is None:
                return self.send_error(400)
            return self.answer(json.dumps(body, ensure_ascii=False).encode(), 'application/json', "default-src 'none'")
        if url.path == '/projects':
            return self.answer(json.dumps(buscar.projects(TRANSCRIPTS), ensure_ascii=False).encode(), 'application/json', "default-src 'none'")
        if url.path == '/folders':
            return self.answer(json.dumps(folders(), ensure_ascii=False).encode(), 'application/json', "default-src 'none'")
        if url.path == '/chat':
            return self.chat(parse_qs(url.query))
        if self.path != '/':
            return self.send_error(404)
        nonce = secrets.token_urlsafe(16)
        self.answer(page().replace('__NONCE__', nonce).encode(), 'text/html', f"default-src 'none'; connect-src 'self'; script-src 'nonce-{nonce}'; "
                    f"style-src 'nonce-{nonce}'; base-uri 'none'; form-action 'none'")

    def events(self, pause, notifies):
        # Each change as it comes, over one connection that lasts while the page is open.
        self.head(200, 'text/event-stream', "default-src 'none'")
        seen, until = None, time.time() + RENEW
        if notifies:
            avisos.pages.add(self.connection)
        try:
            self.wfile.write(b'retry: 500\n\n')
            while time.time() < until:
                with fresh:
                    changed = fresh.wait_for(lambda: latest['v'] != seen and latest['json'], 20)
                    seen, body = latest['v'], latest['json']
                # Without news, a comment: writing is how a closed page is noticed.
                self.wfile.write(b'data: ' + body + b'\n\n' if changed else b':\n\n')
                time.sleep(pause)
        except OSError:
            pass
        finally:
            avisos.pages.discard(self.connection)

    def do_POST(self):
        # What the person does from the page, messages included, as they asked for. Another site cannot reach this
        # (see the header below), but another program of this machine could: a message from here passes for the person's.
        url = urlsplit(self.path)
        sid = parse_qs(url.query).get('id', [''])[0]
        bridge = bridges.get(sid, '')
        # The header cannot be set by another site's page without a preflight, which is not answered.
        if self.headers.get('Host') != f'localhost:{PORT}' or self.headers.get('X-Agentes') != '1':
            return self.send_error(403)
        done = {'/close': dismiss, '/reopen': reopen, '/stop': stop, '/unsay': unsay, '/move': move, '/resume': resume}.get(url.path)
        if done:
            return self.answer(b'{}' if done(sid) else b'', 'application/json', "default-src 'none'")
        if url.path == '/choose':
            return self.answer(json.dumps(choose_folder(url.query == 'en'), ensure_ascii=False).encode(), 'application/json', "default-src 'none'")
        if url.path in ('/new', '/say', '/review', '/uncopy', '/ci'):
            try:
                size = int(self.headers.get('Content-Length') or 0)
                ask = json.loads(self.rfile.read(size)) if 0 < size < 200_000 else None
            except ValueError:
                ask = None
            done = isinstance(ask, dict) and {'/new': hire, '/say': say, '/review': comment, '/uncopy': uncopy, '/ci': ci_send}[url.path](ask)
            return self.answer(json.dumps(done).encode() if done else b'', 'application/json', "default-src 'none'")
        if url.path == '/focus':
            return self.answer(b'{}' if bring(sid) else b'', 'application/json', "default-src 'none'")
        if url.path != '/open' or not BRIDGE.fullmatch(bridge):
            return self.send_error(404)
        done = subprocess.run(['open', f'claude://code/{bridge}'], capture_output=True, timeout=10)
        self.answer(b'{}' if done.returncode == 0 else b'', 'application/json', "default-src 'none'")

    def chat(self, query):
        # Only a session of the list, by its id: a path is never taken from the request.
        session = known.get(query.get('id', [''])[0])
        try:
            limits = {k: int(query[k][0]) for k in ('before', 'after') if k in query}
            if session is None or session.path is None or any(v < 0 for v in limits.values()):
                return self.send_error(404)
            found = chat.page(session.path, activity, **limits)
        except (OSError, ValueError):
            return self.send_error(404)
        self.answer(json.dumps(found, ensure_ascii=False).encode(), 'application/json', "default-src 'none'")

    def answer(self, body, kind, policy):
        self.head(200 if body else 503, kind, policy, len(body))
        self.wfile.write(body)

    def head(self, status, kind, policy, size=None):
        self.send_response(status)
        for name, value in (('Content-Type', kind + '; charset=utf-8'), ('Content-Length', size),
                            ('Cache-Control', 'no-store'), ('Content-Security-Policy', policy),
                            ('X-Content-Type-Options', 'nosniff'), ('Cross-Origin-Resource-Policy', 'same-origin')):
            if value is not None:
                self.send_header(name, str(value))
        self.end_headers()

    def log_message(self, *_):
        pass


def serve():
    # The copy a reload replaces may hold the port for a moment.
    while True:
        try:
            page = ThreadingHTTPServer(('127.0.0.1', PORT), Page)
            serving.set()
            return page.serve_forever()
        except OSError:
            time.sleep(3)


def renew(since):
    """Starts over with its own new code when this file changes, if that code can be read."""
    try:
        if os.path.getmtime(__file__) == since:
            return
        with open(__file__) as fh:
            compile(fh.read(), __file__, 'exec')
        with sending:
            os.environ['AGENTES_COLA'] = json.dumps(outbox)
        os.execv(sys.executable, [sys.executable, *sys.argv])
    except (OSError, SyntaxError, ValueError):
        pass


def main():
    last, printed, own = None, 0, os.path.getmtime(__file__)
    if '--once' not in sys.argv:
        threading.Thread(target=serve, daemon=True).start()
    while True:
        now = snapshot(known)
        # Unchanged, it is sent every 10 s all the same, so the ages on screen move.
        if now != last:
            with fresh:
                latest['v'] += 1
                latest['json'] = json.dumps(now, ensure_ascii=False).encode()
                fresh.notify_all()
        if now != last or time.time() - printed > 10:
            print(json.dumps(now, ensure_ascii=False), flush=True)
            last, printed = json.loads(json.dumps(now)), time.time()
        if NOTIFY and serving.is_set():
            avisos.watch(now['agents'], PORT, ENGLISH)
        if '--once' in sys.argv:
            return
        for sid in list(outbox):
            flush(sid)
        time.sleep(2)
        renew(own)


if __name__ == '__main__':
    try:
        main()
    except (KeyboardInterrupt, BrokenPipeError):
        pass
