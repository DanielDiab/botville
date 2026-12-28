"""The work of an agent to review: what its checkout changed against the branch it came from, file by file.

It covers the commits of its branch and what is not committed yet, new files included. It only reads: git is asked
without optional locks and without refreshing the index, for the agent may be using git there at the same time.
"""
import os, re

EMPTY = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'  # git's empty tree: the base of a repository with no commits
FILES = 300  # files shown; the rest are counted
LINES = 4000  # lines of one file's diff
TOTAL = 30000  # lines of the whole answer
NEW = 200_000  # bytes of a new file that are shown
HUNK = re.compile(r'^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)')


def base(git, top):
    """The commit the work started from: where HEAD left the default branch. On it, the last commit pushed."""
    default = git(top, 'symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD').strip()
    for name in dict.fromkeys(n for n in (default, 'origin/main', 'origin/master', 'main', 'master') if n):
        if git(top, 'rev-parse', '--verify', '--quiet', name + '^{commit}').strip():
            found = git(top, 'merge-base', 'HEAD', name).strip()
            if found:
                return name, found
    head = git(top, 'rev-parse', '--verify', '--quiet', 'HEAD').strip()
    return '', head or EMPTY


def parse(text):
    """git's unified diff as files, each with its hunks and their lines: [kind, old number, new number, text]."""
    files, one, hunk, old, new = [], None, None, 0, 0
    for raw in text.split('\n'):
        if raw.startswith('diff --git '):
            # The paths come again below; this is only for a file with no text lines (binary, a mode change).
            path = raw[len('diff --git a/'):].split(' b/', 1)[-1]
            one = {'path': path, 'old': path, 'status': 'M', 'add': 0, 'del': 0, 'binary': False, 'hunks': [], 'cut': 0}
            files.append(one)
            hunk = None
        elif one is None:
            continue
        elif hunk is None and raw.startswith('new file mode'):
            one['status'] = 'A'
        elif hunk is None and raw.startswith('deleted file mode'):
            one['status'] = 'D'
        elif hunk is None and raw.startswith('rename from '):
            one['old'], one['status'] = raw[len('rename from '):], 'R'
        elif hunk is None and raw.startswith('rename to '):
            one['path'] = raw[len('rename to '):]
        elif hunk is None and raw.startswith('Binary files '):
            one['binary'] = True
        elif hunk is None and raw.startswith('--- '):
            if raw != '--- /dev/null':
                one['old'] = raw[len('--- a/'):].removesuffix('\t')  # git ends a name with spaces with a tab
        elif hunk is None and raw.startswith('+++ '):
            if raw != '+++ /dev/null':
                one['path'] = raw[len('+++ b/'):].removesuffix('\t')
        elif raw.startswith('@@'):
            m = HUNK.match(raw)
            if m:
                old, new = int(m[1]), int(m[2])
                hunk = {'head': m[3], 'lines': []}
                one['hunks'].append(hunk)
        elif hunk is not None and raw[:1] in ('+', '-', ' '):
            kind = raw[0]
            one['add'] += kind == '+'
            one['del'] += kind == '-'
            hunk['lines'].append([kind, 0 if kind == '+' else old, 0 if kind == '-' else new, raw[1:]])
            old += kind != '+'
            new += kind != '-'
    return files


def fresh(top, path):
    """A file git does not follow yet, as a diff that adds it whole; a binary one or one that leads outside, by its name."""
    one = {'path': path, 'old': path, 'status': 'A', 'add': 0, 'del': 0, 'binary': False, 'hunks': [], 'cut': 0}
    full = os.path.join(top, path)
    real = os.path.realpath(full)
    if os.path.islink(full) or not real.startswith(os.path.realpath(top) + os.sep):
        one['binary'] = True
        return one
    try:
        with open(real, 'rb') as fh:
            body = fh.read(NEW + 1)
    except OSError:
        one['binary'] = True
        return one
    if b'\0' in body[:8000]:
        one['binary'] = True
        return one
    cut = len(body) > NEW
    lines = body[:NEW].decode('utf-8', 'replace').split('\n')
    if lines and lines[-1] == '':
        lines.pop()
    one['hunks'] = [{'head': '', 'lines': [['+', 0, i + 1, t] for i, t in enumerate(lines)]}] if lines else []
    one['add'] = len(lines)
    if cut:
        one['cut'] = 1
    return one


def trim(files):
    """Keeps the answer small enough for a page: long files and long lists are cut, and the cut is told."""
    left = TOTAL
    for f in files:
        shown = 0
        for h in f['hunks']:
            room = max(0, min(LINES - shown, left))
            if len(h['lines']) > room:
                f['cut'] += len(h['lines']) - room
                h['lines'] = h['lines'][:room]
            shown += len(h['lines'])
            left -= len(h['lines'])
        f['hunks'] = [h for h in f['hunks'] if h['lines']]
    return files


def review(git, cwd):
    """What an agent's checkout changed since it left its base branch, committed or not. None outside git."""
    top = git(cwd, 'rev-parse', '--show-toplevel').strip()
    if not top:
        return None
    against, start = base(git, top)
    quiet = ('-c', 'diff.autoRefreshIndex=false', '-c', 'core.quotePath=false')
    # Against the working tree: the commits of the branch and what is not committed, in one diff.
    # The prefixes are said here: the person's diff.noprefix would cut the start off every path.
    text = git(top, *quiet, 'diff', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', '-M', '-U3', start, '--')
    files = parse(text)
    known = {f['path'] for f in files}
    news = [p for p in git(top, *quiet, 'ls-files', '--others', '--exclude-standard', '-z').split('\0') if p and p not in known]
    files += [fresh(top, p) for p in news[:FILES]]
    files.sort(key=lambda f: f['path'])
    more = max(0, len(files) - FILES)
    files = trim(files[:FILES])
    log = git(top, 'log', '--format=%h%x1f%s', '-n', '30', f'{start}..HEAD' if start != EMPTY else 'HEAD')
    commits = [l.split('\x1f', 1) for l in log.splitlines() if '\x1f' in l]
    return {'top': top, 'branch': git(top, 'branch', '--show-current').strip(), 'against': against, 'base': start[:9],
            'commits': commits, 'files': files, 'more': more}


def message(comments, english=False):
    """The comments of a review as one message for the agent: one line, since a line break would send it half-written."""
    said = []
    for c in comments:
        where = f"{c['path']}:{c['line']}" if c.get('line') else c['path']
        if c.get('gone'):
            where += ' (borrada)' if not english else ' (removed)'
        code = ' '.join(str(c.get('code') or '').split())[:120]
        said.append(f"[{where}{' «' + code + '»' if code else ''}] {' '.join(str(c['text']).split())}")
    head = 'Review of your changes, please address these comments:' if english else 'Revisé tus cambios, atiende estos comentarios:'
    return head + ' ' + ' · '.join(said)
