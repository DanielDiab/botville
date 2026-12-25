"""Search in every conversation, closed ones too: by text, by project and by date.

A transcript can weigh more than 1 GB, so none is ever read whole: each one is gone through in blocks, the text is looked
for in the bytes first (lowercase, so case does not count for plain letters), and only the lines where it shows are
read as JSON. A search stops after BUDGET seconds and gives a cursor: the next request goes on from there.
"""
import glob, json, os, re, time
from datetime import datetime

import chat

BLOCK = 8 << 20  # bytes read at a time
BUDGET = 3.0  # seconds a request searches before it answers
HITS = 60  # hits of one request
PER = 4  # hits shown of one conversation; the rest are counted
AROUND = 90  # characters shown on each side of a hit
UUID = re.compile(r'[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jsonl$')


def born(path):
    st = os.stat(path)
    return getattr(st, 'st_birthtime', st.st_ctime)


def transcripts(root):
    """The main transcripts (not the subagents'), the newest first: a conversation keeps its place while it grows."""
    found = []
    for path in glob.glob(os.path.join(root, '*', '*.jsonl')):
        try:
            if UUID.search(path):
                found.append((born(path), os.path.getmtime(path), path))
        except OSError:
            continue
    return [(b, m, p) for b, m, p in sorted(found, reverse=True)]


def stamp(text):
    try:
        return datetime.fromisoformat(str(text).replace('Z', '+00:00')).timestamp()
    except ValueError:
        return 0


def projects(root):
    """Each project folder of the transcripts, by the folder its conversations ran in, the most recent first."""
    out = {}
    for _, modified, path in transcripts(root):
        folder = os.path.dirname(path)
        if folder in out:
            continue
        cwd = ''
        try:
            with open(path, 'rb') as fh:
                for _ in range(40):
                    raw = fh.readline()
                    if not raw:
                        break
                    m = re.search(rb'"cwd":\s*"((?:[^"\\]|\\.)*)"', raw)
                    if m:
                        cwd = json.loads(b'"' + m[1] + b'"')
                        break
        except (OSError, ValueError):
            pass
        out[folder] = {'id': os.path.basename(folder), 'cwd': cwd or os.path.basename(folder), 'at': modified}
    return list(out.values())


def snippet(text, needle):
    """The part of a message around the first place where the text is, in one line."""
    flat = ' '.join(text.split())
    i = flat.casefold().find(needle)
    if i < 0:
        return None
    start, end = max(0, i - AROUND), min(len(flat), i + len(needle) + AROUND)
    return {'before': ('…' if start else '') + flat[start:i], 'hit': flat[i:i + len(needle)], 'after': flat[i + len(needle):end] + ('…' if end < len(flat) else '')}


def look(line, needle, since, until):
    """The hits of one transcript line: what a person, the agent or another session wrote, never a tool's output."""
    try:
        entry = json.loads(line)
    except ValueError:
        return [], None
    if not isinstance(entry, dict):
        return [], None
    at = stamp(entry.get('timestamp'))
    if (since and at < since) or (until and at > until):
        return [], entry
    try:
        items = chat.items(entry, lambda name, args: name)
    except (KeyError, TypeError, AttributeError):
        return [], entry
    out = []
    for item in items:
        if item['k'] in ('human', 'agent', 'peer'):
            found = snippet(item.get('text', ''), needle)
            if found:
                out.append({'at': at, 'who': item['k'], 'from': item.get('who'), **found})
    return out, entry


def search(root, text, project='', since=0, until=0, cursor=None, budget=BUDGET):
    """Hits of the text from where the cursor says, newest conversations first, for at most `budget` seconds."""
    needle = ' '.join(str(text).split()).casefold()
    # Bytes lowercase only plain letters: «JARDÍN» stays «jardÍn», so that form is looked for too.
    raws = {needle.encode(), ''.join(c.upper() if ord(c) > 127 else c for c in needle).encode()}
    if len(needle) < 2:
        return {'hits': [], 'done': True, 'cursor': None, 'read': 0, 'total': 0}
    files = [(b, m, p) for b, m, p in transcripts(root)
             if (not project or os.path.basename(os.path.dirname(p)) == project) and (not since or m >= since) and (not until or b <= until)]
    total = sum(os.path.getsize(p) for _, _, p in files if os.path.exists(p))
    paths = [p for _, _, p in files]
    # A cursor names a file of this same list and a byte of it: never a path that was not found here.
    start, at = 0, 0
    if cursor and cursor.get('f') in paths:
        start, at = paths.index(cursor['f']), int(cursor.get('at') or 0)
    read = sum(os.path.getsize(p) for p in paths[:start] if os.path.exists(p)) + at
    hits, ends, sessions, worked = [], time.time() + budget, {}, False
    for i in range(start, len(paths)):
        path, pos = paths[i], at if i == start else 0
        sid, info = os.path.basename(path)[:-6], sessions.setdefault(os.path.basename(path)[:-6], {'cwd': '', 'n': 0})
        try:
            size = os.path.getsize(path)
            with open(path, 'rb') as fh:
                fh.seek(pos)
                while pos < size:
                    # Each request reads at least one block: a search always moves on.
                    if worked and (time.time() > ends or len(hits) >= HITS):
                        return {'hits': hits, 'done': False, 'cursor': {'f': path, 'at': pos}, 'read': read, 'total': total}
                    block = fh.read(BLOCK)
                    if not block:
                        break
                    cut = block.rfind(b'\n') + 1
                    if not cut:  # one line longer than the block: read on until it ends
                        more = fh.readline()
                        block, cut = block + more, len(block + more)
                    block = block[:cut]
                    fh.seek(pos + cut)
                    low, starts = block.lower(), set()
                    for raw in raws:
                        j = low.find(raw)
                        while j >= 0:
                            a = block.rfind(b'\n', 0, j) + 1
                            starts.add(a)
                            j = low.find(raw, max(j + 1, block.find(b'\n', j)))
                    for a in sorted(starts):
                        b = block.find(b'\n', a)
                        found, entry = look(block[a:len(block) if b < 0 else b], needle, since, until)
                        if entry and not info['cwd']:
                            info['cwd'] = entry.get('cwd') or ''
                        for h in found:
                            info['n'] += 1
                            if info['n'] <= PER:
                                hits.append({'sid': sid, 'cwd': info['cwd'], **h})
                    pos += cut
                    read += cut
                    worked = True
        except OSError:
            continue
        for h in hits:
            if h['sid'] == sid:
                h['more'] = max(0, info['n'] - PER)
    return {'hits': hits, 'done': True, 'cursor': None, 'read': total, 'total': total}
