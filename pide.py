"""What a session that waits is asking for: the question with its options, or the tool with its exact command or file.

The mod, loaded in each session, notes it down as Claude Code asks (hooks/register.tsx). A session without the mod, or
opened before it was updated, leaves only its transcript: a tool called that has no result yet, which is often written
once it has been answered. When it cannot be told for sure, this says so. The marks (deletes, forces a push, writes outside
the project) are found by reading the text: they are a help to look twice, and the lack of one is no guarantee.
"""
import glob, json, os, re, shlex

FULL = 6000  # characters of a command that reach the page; what is left out is counted and told
LATE = 20  # seconds between a call and its question: past that, something else may be the one that asks
FILES = {'Edit': 'file_path', 'Write': 'file_path', 'MultiEdit': 'file_path', 'NotebookEdit': 'notebook_path', 'Read': 'file_path'}
AGENTS = ('Agent', 'Task')
DELETES = re.compile(r'''(?:^|[\s;&|(`"'/\\])(?:rm|rmdir|unlink|shred|srm|trash|truncate|mkfs[.\w]*)(?=\s)
  |\bfind\b[^;&|\n]*\s-delete\b | \bdd\b[^;&|\n]*\bof= | \bdiskutil\s+(?:erase|zero|secureErase|partition)
  |\bgit\b[^;&|\n]*\s(?:clean\b|reset\b[^;&|\n]*--hard|restore\b|checkout\b[^;&|\n]*\s(?:--(?=\s)|\.(?=\s|$))|branch\b[^;&|\n]*\s(?:-[a-zA-Z]*[dD]|--delete)\b|stash\s+(?:drop|clear)
    |push\b[^;&|\n]*\s(?:--delete\b|-d\b|--prune\b|--mirror\b|:\w)|tag\s+(?:-d|--delete)\b|worktree\s+remove)
  |\brsync\b[^;&|\n]*\s--del | \b(?:docker|podman)\b[^;&|\n]*\sprune\b | \b(?:kubectl|gh|gcloud|aws|az)\b[^;&|\n]*\s(?:delete|destroy)[\w-]*
  |\bterraform\s+destroy\b | \b(?:rmtree|unlinkSync|rmSync|rmdirSync|os\.remove|os\.unlink)\b | (?i:\bdrop\s+(?:table|database|schema)\b|\bdelete\s+from\b|\btruncate\s+table\b)''', re.X | re.M)
FORCES = re.compile(r'\bgit\b[^;&|\n]*\spush\b[^;&|\n]*?\s(?:--force(?:-with-lease|-if-includes)?\b|--mirror\b|-[a-zA-Z]*f[a-zA-Z]*(?=\s|$)|["\']?\+\S)', re.M)
HIDDEN = re.compile('[\x00-\x08\x0b-\x1f\x7f-\x9f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]')
SAFE = re.compile(r'/dev/(?:null|stdout|stderr|tty|fd/\d+)$')
# Which of a command's arguments it writes to: all of them, or the last one alone.
WRITES = {**dict.fromkeys(('rm', 'rmdir', 'unlink', 'shred', 'trash', 'touch', 'mkdir', 'mv', 'tee', 'truncate', 'chmod', 'chown'), 'all'),
          **dict.fromkeys(('cp', 'ln', 'install', 'rsync', 'ditto', 'scp'), 'last')}


def seen(text, size=FULL):
    """The text as it is, but nothing in it can hide: what would not be seen, or would turn the line around, is spelled out."""
    text = HIDDEN.sub(lambda m: f'\\u{ord(m[0]):04x}', str(text))
    return text[:size], max(0, len(text) - size)


def inside(path, root):
    path, root = os.path.realpath(path), os.path.realpath(root)
    # The disk of a Mac does not tell capitals apart.
    return (path + os.sep).lower().startswith(root.rstrip(os.sep).lower() + os.sep)


def written(command, cwd):
    """The paths a shell command writes to, as far as its text tells."""
    try:
        lexer = shlex.shlex(command.replace('\\\n', ' ').replace('\n', ' ; '), posix=True, punctuation_chars=';&|()<>')
        lexer.whitespace_split, lexer.commenters = True, ''
        words = list(lexer)
    except ValueError:
        return []
    out, base, part = [], cwd, []
    full = lambda p: os.path.join(base, os.path.expanduser(re.sub(r'^\$(HOME\b|\{HOME\})', '~', p)))

    def close():
        nonlocal base
        args = part[:]
        while args and (re.match(r'\w+=', args[0]) or args[0] in ('sudo', 'command', 'env', 'nohup', 'time', 'then', 'do', 'else', '{')):
            args.pop(0)
        if args:
            name, rest = os.path.basename(args[0]), [a for a in args[1:] if not a.startswith('-')]
            if name == 'cd' and rest:
                base = full(rest[0])
            elif name == 'sed' and any(a.startswith(('-i', '--in-place')) for a in args):
                out.extend(map(full, rest[1:]))
            elif name in ('curl', 'wget'):
                out.extend(full(b) for a, b in zip(args, args[1:]) if a in ('-o', '-O', '--output', '--output-document', '--output-dir', '-P') and not b.startswith(('-', 'http')))
            elif name == 'dd':
                out.extend(full(a[3:]) for a in args if a.startswith('of='))
            elif name == 'find' and '-delete' in args and rest:
                out.append(full(rest[0]))
            elif WRITES.get(name) == 'all':
                out.extend(map(full, rest[1:] if name in ('chmod', 'chown') else rest))
            elif WRITES.get(name) == 'last' and len(rest) > 1:
                out.append(full(rest[-1]))
        part.clear()

    i = 0
    while i < len(words):
        word = words[i]
        if re.fullmatch(r'[;&|()]+', word):
            close()
        elif re.fullmatch(r'[<>&|]*>[>&|]*', word):
            target = words[i + 1] if i + 1 < len(words) else ''
            # «2>&1» joins two outputs: it writes to no file.
            if target and not (word.endswith('&') and re.fullmatch(r'\d+|-', target)):
                out.append(full(target))
            i += 1
        elif re.fullmatch(r'<+', word):
            i += 1
        else:
            part.append(word)
        i += 1
    close()
    # A path with a variable in it cannot be told.
    return [p for p in out if '$' not in p and '`' not in p and not SAFE.match(p)]


def risks(name, args, cwd, root):
    found = []
    if name == 'Bash':
        command = str(args.get('command', ''))
        joined = command.replace('\\\n', ' ')
        if DELETES.search(joined):
            found.append(['borra', ''])
        if FORCES.search(joined):
            found.append(['fuerza', ''])
        paths = written(command, cwd or '/')
    else:
        paths = [os.path.join(cwd or '/', str(args[FILES[name]]))] if name in FILES and name != 'Read' and args.get(FILES[name]) else []
    away = next((p for p in paths if root and not inside(p, root)), None)
    if away:
        found.append(['fuera', seen(os.path.normpath(away), 300)[0]])
    return found


def item(name, args, cwd, root):
    if name == 'AskUserQuestion':
        ask = [q for q in args.get('questions') or [] if isinstance(q, dict)]
        return {'tool': name, 'text': '', 'cut': 0, 'risks': [], 'questions': [
            {'text': seen(q.get('question', ''), 2000)[0], 'many': bool(q.get('multiSelect')), 'options': [
                {'label': seen(o.get('label', ''), 300)[0], 'about': seen(o.get('description', ''), 600)[0]}
                for o in q.get('options') or [] if isinstance(o, dict)]} for q in ask]}
    if name == 'Bash':
        text = args.get('command', '')
    elif name in FILES:
        text = args.get(FILES[name], '')
    elif name == 'WebFetch':
        text = args.get('url', '')
    elif name == 'WebSearch':
        text = args.get('query', '')
    elif name == 'ExitPlanMode':
        text = args.get('plan', '')
    else:
        text = json.dumps(args, ensure_ascii=False, indent=1) if args else ''
    text, cut = seen(text)
    return {'tool': seen(name, 120)[0], 'text': text, 'cut': cut, 'risks': risks(name, args, cwd, root), 'questions': []}


def noted(home, info):
    """What the mod noted in that session, if it is about this wait and not an earlier one."""
    since, last = (info.get('statusUpdatedAt') or 0) / 1000, None
    for path in glob.glob(os.path.join(home, 'plugins', 'data', 'agentes-*', 'pide', glob.escape(str(info.get('sessionId'))) + '.json')):
        try:
            with open(path) as fh:
                ask = json.load(fh)
            # The note and the status come within hundredths of a second of each other.
            if isinstance(ask['input'], dict) and ask['at'] >= since - 1 and (last is None or ask['at'] > last['at']):
                last = ask
        except (OSError, ValueError, KeyError, TypeError):
            continue
    return last


def asking(info, pending, root, note=None):
    """What to show of a session in `waiting`; None for any other."""
    if info.get('status') != 'waiting':
        return None
    if note:
        ask = {'items': [item(str(note.get('tool')), note['input'], info.get('cwd', ''), root)], 'sure': True, 'why': 'subagente' if note.get('isSubagent') else ''}
    else:
        ask = found(info, pending, root)
    return {**ask, 'brief': {'es': summary(ask), 'en': summary(ask, True)}}


def found(info, pending, root):
    """`items` empty means that it cannot be told, and `why` the reason if there is one."""
    why, since = info.get('waitingFor'), (info.get('statusUpdatedAt') or 0) / 1000
    questions = [p for p in pending if p[0] == 'AskUserQuestion']
    others = [p for p in pending if p[0] != 'AskUserQuestion']
    if why == 'input needed' or why is None and questions:
        # A plan to approve waits for the person too.
        chosen = questions or [p for p in others if p[0] == 'ExitPlanMode']
    elif why in ('permission prompt', None):
        chosen = [p for p in others if p[0] not in AGENTS]
        if not chosen and others:
            return {'items': [], 'sure': False, 'why': 'subagente'}
    else:
        chosen = []
    if not chosen:
        return {'items': [], 'sure': False, 'why': ''}
    alone = len(chosen) == 1 and len(pending) == 1
    return {'items': [item(name, args, info.get('cwd', ''), root) for name, args, _ in chosen[:4]],
            'sure': alone and since - chosen[0][2] < LATE, 'why': ''}


def short(text, size=400):
    text = re.sub(r'\s+', ' ', text).strip()
    return text if len(text) <= size else text[:size - 1] + '…'


def summary(ask, english=False):
    """In one line, for the notifications, the bubble and the panel; the marks first, whatever the rest says."""
    L = lambda es, en: en if english else es
    if not ask['items']:
        return (L('Parece que un subagente pide permiso: míralo en su sesión.', 'A subagent seems to ask for permission: see it in its session.') if ask['why'] == 'subagente'
                else L('No se puede saber qué pide: míralo en su sesión.', 'What it asks for cannot be told: see it in its session.'))
    one = ask['items'][0]
    if one['questions']:
        text = ' / '.join(q['text'] + (' (' + ' · '.join(o['label'] for o in q['options']) + ')' if q['options'] else '') for q in one['questions'])
    else:
        text = (L('un subagente, ', 'a subagent, ') if ask['why'] else '') + one['tool'] + (': ' + one['text'] if one['text'] else '')
    marks = {'borra': L('PUEDE BORRAR', 'MAY DELETE'), 'fuerza': 'PUSH --FORCE', 'fuera': L('ESCRIBE FUERA DEL PROYECTO', 'WRITES OUTSIDE THE PROJECT')}
    alert = ' · '.join(marks[k] for k in marks if any(k == r[0] for i in ask['items'] for r in i['risks']))
    more = L(f' (y {len(ask["items"]) - 1} más)', f' (and {len(ask["items"]) - 1} more)') if len(ask['items']) > 1 else ''
    return (f'⚠ {alert} — ' if alert else '') + ('' if ask['sure'] else L('Parece que pide: ', 'It seems to ask for: ')) + short(text) + more
