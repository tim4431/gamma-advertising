r"""Move narration lines in the script without touching anything else in it: only the t_in and t_<lang> fields of the
rows named change; every other byte of the file (the lines' words, the notes, quoting, line endings) stays as written.

    python tools/set-times.py beats/story-92s.csv times.json
    times.json: {"<the row's vo_en, as written>": {"t_in": 4.0, "t_zh": 5.0}, ...}   (a field set to "" empties it)
"""
import json, sys


def spans(line):
    """(start, end) of each CSV field in one line (RFC 4180 quoting; no newlines inside fields)."""
    out, i, n = [], 0, len(line)
    while True:
        start = i
        if i < n and line[i] == '"':
            i += 1
            while i < n:
                if line[i] == '"' and i + 1 < n and line[i + 1] == '"': i += 2
                elif line[i] == '"': i += 1; break
                else: i += 1
        while i < n and line[i] != ',': i += 1
        out.append((start, i))
        if i >= n: return out
        i += 1


def unquote(s):
    return s[1:-1].replace('""', '"') if len(s) >= 2 and s[0] == s[-1] == '"' else s


def main():
    path, times = sys.argv[1], json.load(open(sys.argv[2], encoding='utf-8'))
    raw = open(path, 'rb').read().decode('utf-8')
    lines = raw.splitlines(keepends=True)
    body = lambda l: l.rstrip('\r\n')
    head = [unquote(body(lines[0])[a:b]) for a, b in spans(body(lines[0]))]
    col = {name: k for k, name in enumerate(head)}
    seen = set()
    for j in range(1, len(lines)):
        text, end = body(lines[j]), lines[j][len(body(lines[j])):]
        if not text: continue
        sp = spans(text)
        key = unquote(text[slice(*sp[col['vo_en']])])
        if key not in times: continue
        seen.add(key)
        for field, value in sorted(times[key].items(), key=lambda kv: -col[kv[0]]):  # right to left: spans stay valid
            a, b = sp[col[field]]
            text = text[:a] + (f'{value:g}' if isinstance(value, (int, float)) else str(value)) + text[b:]
        lines[j] = text + end
    missing = set(times) - seen
    if missing: raise SystemExit(f'no row for: {sorted(missing)}')
    open(path, 'wb').write(''.join(lines).encode('utf-8'))
    print(f'{len(seen)} rows retimed in {path}')


if __name__ == '__main__':
    main()
