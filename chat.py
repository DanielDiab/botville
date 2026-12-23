"""One session's conversation, read from its transcript by pages: newest first, then backwards."""
import json, os, re

SKIP = ('"type":"api-request', '"type":"data-flow', '"type":"file-history')
PAGE = 20  # messages; the tool calls between them come along
CUT = 4000
BLOCK = 2_000_000  # bytes read at a time, so a long conversation never sits whole in memory
REACH = 240_000_000  # bytes looked through for one page


def clip(text, size=CUT):
    text = str(text)
    return text if len(text) <= size else text[:size] + f'\n… ({len(text) - size} caracteres más)'


def plain(content):
    """The text of a message or of a tool's result; a picture is only named."""
    if isinstance(content, str):
        return content
    parts = []
    for b in content if isinstance(content, list) else []:
        if b.get('type') == 'text':
            parts.append(b.get('text', ''))
        elif b.get('type') == 'image':
            parts.append('[imagen]')
    return '\n'.join(parts)


def typed(text):
    text = re.sub(r'<system-reminder>.*?</system-reminder>', '', text, flags=re.S).strip()
    command = re.search(r'<command-name>(.*?)</command-name>', text)
    if command:
        args = re.search(r'<command-args>(.*?)</command-args>', text, re.S)
        return f"{command[1]} {args[1] if args else ''}".strip()
    return text


def peer(origin):
    body = str(origin.get('body', '')).split('<artifact-content-authored-by-others/>')[0].strip()
    return {'k': 'peer', 'who': origin.get('name') or 'Otra sesión', 'text': body}


def items(e, label):
    """What one transcript entry shows in the chat: none, one or several items."""
    kind, out = e.get('type'), []
    if e.get('isSidechain'):
        return out
    if kind == 'assistant':
        if e['message'].get('model') == '<synthetic>':
            return out
        for b in e['message'].get('content') or []:
            if b.get('type') == 'text' and b.get('text', '').strip():
                out.append({'k': 'agent', 'text': b['text']})
            elif b.get('type') == 'tool_use':
                args = b.get('input') or {}
                body = args.get('command') if b.get('name') == 'Bash' else json.dumps(args, ensure_ascii=False, indent=2)
                out.append({'k': 'tool', 'id': b.get('id'), 'name': label(b.get('name', ''), args), 'tool': b.get('name', ''), 'text': clip(body or '')})
    elif kind == 'user':
        content, origin = e['message'].get('content'), e.get('origin') or {}
        results = [b for b in content if b.get('type') == 'tool_result'] if isinstance(content, list) else []
        for b in results:
            out.append({'k': 'result', 'id': b.get('tool_use_id'), 'bad': bool(b.get('is_error')), 'text': clip(plain(b.get('content')))})
        if results:
            return out
        if origin.get('kind') == 'peer':
            return [peer(origin)]
        text = plain(content)
        if e.get('isCompactSummary') or 'This session is being continued from a previous' in text[:400]:
            return [{'k': 'note', 'text': 'Contexto compactado: el agente sigue con un resumen', 'more': clip(text, 20000)}]
        if e.get('isMeta'):
            return out
        text = typed(text)
        if text.startswith('<task-notification') or text.startswith('[SYSTEM NOTIFICATION'):
            summary = re.search(r'<summary>(.*?)</summary>', text, re.S)
            return [{'k': 'note', 'text': summary[1].strip() if summary else 'Aviso de una tarea en segundo plano'}]
        if text and not text.startswith('<'):
            out.append({'k': 'human', 'text': text})
    elif kind == 'attachment':
        a = e.get('attachment') or {}
        if a.get('type') != 'queued_command' or a.get('isMeta'):
            return out
        origin, prompt = a.get('origin') or {}, plain(a.get('prompt'))
        if origin.get('kind') == 'peer':
            return [peer(origin)]
        sent = re.match(r'\s*<cross-session-message[^>]*from-name="([^"]*)"[^>]*>(.*)', prompt, re.S)
        if sent:
            return [peer({'name': sent[1], 'body': sent[2].split('</cross-session-message>')[0]})]
        text = typed(prompt)
        if text and not text.startswith('<'):
            out.append({'k': 'human', 'text': text})
    return out


def parse(data, base, label):
    """Items of whole lines, each with the byte its line starts at."""
    out, at = [], base
    for raw in data.split(b'\n'):
        here, at = at, at + len(raw) + 1
        head = raw[:90].decode('utf-8', 'ignore').replace('": "', '":"')
        if not raw or any(s in head for s in SKIP):
            continue
        try:
            entry = json.loads(raw)
            found = items(entry, label) if isinstance(entry, dict) else []
        except (ValueError, KeyError, TypeError, AttributeError):
            continue
        for item in found:
            out.append({**item, 't': entry.get('timestamp'), 'at': here})
    return out


def page(path, label, before=None, after=None):
    size = os.path.getsize(path)
    with open(path, 'rb') as fh:
        if after is not None:
            # Far behind (a page left in the background for hours), it starts over from the last page.
            if after > size or size - after > 20 * BLOCK:
                return {'items': [], 'start': 0, 'end': size, 'reset': True}
            fh.seek(after)
            data = fh.read()
            whole = data.rfind(b'\n') + 1
            return {'items': parse(data[:whole], after, label), 'end': after + whole}
        end = size if before is None else min(before, size)
        if before is None:
            # The last line may still be being written.
            low, cut = end, -1
            while low and cut < 0:
                low = max(0, low - BLOCK)
                fh.seek(low)
                cut = fh.read(min(BLOCK, end - low)).rfind(b'\n')
            end = low + cut + 1
        start, found, said, block = end, [], [], BLOCK
        while start and len(said) < PAGE and len(found) <= 1500 and end - start < REACH:
            low = max(0, start - block)
            fh.seek(low)
            data = fh.read(start - low)
            cut = data.find(b'\n') + 1 if low else 0
            if low and cut in (0, len(data)):
                block *= 2  # one line longer than the block
                continue
            start, block = low + cut, BLOCK
            found = parse(data[cut:], start, label) + found
            said = [i for i in found if i['k'] not in ('tool', 'result')]
        if len(said) > PAGE:
            # Whole entries only: the page starts where a line does.
            start = said[-PAGE]['at']
            found = [i for i in found if i['at'] >= start]
        return {'items': found, 'start': start, 'end': end}
