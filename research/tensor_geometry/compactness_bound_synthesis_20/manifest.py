#!/usr/bin/env python3
"""Hash the CBS-20 deliverable and its archived research inputs."""
from pathlib import Path
import hashlib
import json
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MANIFEST = HERE / 'manifest.json'
VERSIONS = (8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20)
BASE_COMMIT = 'd13cae664e68430ae756f643b9c57aab575371a2'
SCOPE = 'CBS-20 deliverable plus CBS08 and CBS10-19 archived inputs; manifest excludes itself'


def inventory():
    paths = []
    for version in VERSIONS:
        directory = HERE.parent / f'compactness_bound_synthesis_{version:02d}'
        paths.extend(p for p in directory.iterdir() if p.is_file() and
                     p.suffix in {'.js', '.json', '.lean', '.md', '.py', '.sh', '.txt'} and
                     p != MANIFEST)
    workflow = ROOT / '.github/workflows/cbs20.yml'
    if workflow.exists():
        paths.append(workflow)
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
    bundle = {'version': 1, 'base_commit': BASE_COMMIT,
              'scope': SCOPE,
              'files': inventory()}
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
    for item in expected['files']:
        if (not isinstance(item, dict) or set(item) != {'path', 'bytes', 'sha256'} or
                not isinstance(item['path'], str) or type(item['bytes']) is not int or
                item['bytes'] <= 0 or not isinstance(item['sha256'], str) or
                len(item['sha256']) != 64 or
                any(c not in '0123456789abcdef' for c in item['sha256'])):
            raise ValueError('Invalid manifest entry')
    paths = [item['path'] for item in expected['files']]
    if len(paths) != len(set(paths)):
        raise ValueError('Duplicate manifest path')
    actual = inventory()
    if expected['files'] != actual:
        raise ValueError('Manifest differs from the complete scoped inventory')
    print(json.dumps({'status': 'CBS20_MANIFEST_PASS', 'files': len(expected['files']),
                      'bytes': sum(x['bytes'] for x in expected['files'])}))
