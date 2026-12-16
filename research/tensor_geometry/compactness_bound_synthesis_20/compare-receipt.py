#!/usr/bin/env python3
"""Compare every replay field except explicitly measured gzip byte counts.

Gzip output size depends on the runtime's zlib version. These fields describe
wire-size measurements; they do not participate in any proof acceptance.
"""
import json
from pathlib import Path
import sys


def normalize(value, path=(), ignored=None):
    if ignored is None:
        ignored = []
    if isinstance(value, list):
        return [normalize(v, path + (str(i),), ignored) for i, v in enumerate(value)]
    if not isinstance(value, dict):
        return value
    result = {}
    for key, item in value.items():
        here = path + (key,)
        qualification_size = path and path[0] == 'sizes' and key == 'gzip'
        composition_size = (not path and key == 'artifactGzipBytes') or (
            len(path) == 3 and path[0] == 'arms' and path[2] == 'bytes' and key in {
                'stagesPackedGzip', 'tablePackedGzip', 'contextPlusTableGzip'})
        if qualification_size or composition_size:
            if type(item) is not int or item <= 0:
                raise ValueError(f'Invalid gzip measurement: {".".join(here)}')
            ignored.append('.'.join(here))
        else:
            result[key] = normalize(item, here, ignored)
    return result


if len(sys.argv) != 3:
    raise SystemExit('usage: python3 compare-receipt.py EXPECTED ACTUAL')
expected = json.loads(Path(sys.argv[1]).read_text())
actual = json.loads(Path(sys.argv[2]).read_text())
e_ignored, a_ignored = [], []
e = normalize(expected, ignored=e_ignored)
a = normalize(actual, ignored=a_ignored)
e_json = json.dumps(e, sort_keys=True, separators=(',', ':'))
a_json = json.dumps(a, sort_keys=True, separators=(',', ':'))
if e_json != a_json or e_ignored != a_ignored:
    raise SystemExit('CBS20 receipt mismatch: a proof, raw byte count, work counter or schema changed')
print(json.dumps({'status': 'CBS20_RECEIPT_COMPARE_PASS',
                  'expected': Path(sys.argv[1]).name,
                  'gzip_measurements_excluded': len(e_ignored),
                  'byte_identical': Path(sys.argv[1]).read_bytes() == Path(sys.argv[2]).read_bytes()}))
