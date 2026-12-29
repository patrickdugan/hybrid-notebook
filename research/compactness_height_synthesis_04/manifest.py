#!/usr/bin/env python3
"""Hash and verify the CHS-04 reproducibility bundle."""
from pathlib import Path
import hashlib
import json
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MANIFEST = HERE / 'manifest.json'
BASE_COMMIT = 'd57e156c66930ce2b4d7101df4ca54e9ecbfc981'
SCOPE = 'CHS-04 deliverable under research/compactness_height_synthesis_04; manifest excludes itself'


def inventory():
    paths = [
        p for p in HERE.iterdir()
        if p.is_file() and p.suffix in {'.js', '.json', '.lean', '.md', '.py', '.txt'} and p != MANIFEST
    ]
    result = []
    for path in sorted(paths, key=lambda p: p.relative_to(ROOT).as_posix()):
        if not path.resolve().is_relative_to(ROOT):
            raise ValueError('Inventory path escapes repository')
        data = path.read_bytes()
        rel = path.relative_to(ROOT).as_posix()
        if not data:
            raise ValueError(f'Empty input: {rel}')
        result.append({'path': rel, 'bytes': len(data),
                       'sha256': hashlib.sha256(data).hexdigest()})
    return result


if sys.argv[1:] == ['build']:
    bundle = {'version': 1, 'base_commit': BASE_COMMIT, 'scope': SCOPE, 'files': inventory()}
    MANIFEST.write_text(json.dumps(bundle, indent=2) + '\n', encoding='utf-8', newline='\n')
elif sys.argv[1:]:
    raise SystemExit('usage: python3 manifest.py [build]')
else:
    expected = json.loads(MANIFEST.read_text(encoding='utf-8'))
    if (not isinstance(expected, dict) or
            set(expected) != {'version', 'base_commit', 'scope', 'files'} or
            type(expected['version']) is not int or expected['version'] != 1 or
            expected['base_commit'] != BASE_COMMIT or expected['scope'] != SCOPE or
            not isinstance(expected['files'], list) or not expected['files']):
        raise ValueError('Invalid manifest metadata or empty inventory')
    if expected['files'] != inventory():
        raise ValueError('Manifest differs from complete CHS-04 inventory')
    print(json.dumps({'status': 'CHS04_MANIFEST_PASS', 'files': len(expected['files']),
                      'bytes': sum(x['bytes'] for x in expected['files'])}))
