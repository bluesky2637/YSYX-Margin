"""Build deterministic UTF-8 English word shards from ECDICT's ecdict.csv (Python 3)."""
import csv
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys

SOURCE = 'https://raw.githubusercontent.com/skywind3000/ECDICT/master/ecdict.csv'
OUT = Path(__file__).resolve().parents[1] / 'src/modules/vocabulary/dictionary'
WORD = re.compile(r"[a-z]+(?:[-'][a-z]+)*")
HAN = re.compile(r'[\u3400-\u9fff]')
PARTS = 128


def key(raw):
    word = raw.strip().lower().replace('’', "'")
    return word if len(word) <= 48 and WORD.fullmatch(word) else ''


def shard(word):
    value = 0
    for c in word:
        value = (value * 31 + ord(c)) % PARTS
    return value


def read(path):
    entries = {}
    variants = {}
    with path.open(encoding='utf-8-sig', newline='') as file:
        for row in csv.DictReader(file):
            word = key(row['word'])
            if not word:
                continue
            translation = '\n'.join(
                s.strip() for s in row['translation'].replace('\\n', '\n').splitlines() if s.strip()
            )
            if not HAN.search(translation):
                continue
            if word in entries and row['word'] != word:
                continue
            lemma = ''
            for exchange in row['exchange'].split('/'):
                code, _, raw = exchange.partition(':')
                form = key(raw)
                if not form or form == word:
                    continue
                if code == '0':
                    lemma = form
                elif code in {'p', 'd', 'i', '3', 's', 'r', 't'}:
                    variants.setdefault(form, word)
            entries[word] = [row['phonetic'].strip(), translation, lemma]
    # Preserve attested forms. Use the base definition, never its IPA, for missing forms.
    for form, lemma in variants.items():
        if form not in entries and not entries[lemma][2]:
            entries[form] = ['', entries[lemma][1], lemma]
    return entries


def build(path):
    entries = read(path)
    buckets = [{} for _ in range(PARTS)]
    for word, row in entries.items():
        buckets[shard(word)][word] = row
    OUT.mkdir(parents=True, exist_ok=True)
    checksums = {}
    for number, bucket in enumerate(buckets):
        data = json.dumps(bucket, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()
        packed = gzip.compress(data, compresslevel=7, mtime=0)
        name = f'{number:02x}.bin'
        (OUT / name).write_bytes(packed)
        checksums[name] = hashlib.sha256(packed).hexdigest()
    stats = dict(source=SOURCE, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                 entries=len(entries), parts=PARTS, files=checksums)
    (OUT / 'index.json').write_text(json.dumps(stats, indent=2) + '\n', encoding='utf-8')
    print(stats['entries'], 'lookup keys including inflections, SHA256', stats['sha256'])
    for word in ['significant', 'written', 'went', 'go', 'register', 'mmio', 'instructions', 'peripherals']:
        print(word, str(entries.get(word))[:115])


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('Usage: python3 tools/build-ecdict.py /path/to/ecdict.csv')
    build(Path(sys.argv[1]))
