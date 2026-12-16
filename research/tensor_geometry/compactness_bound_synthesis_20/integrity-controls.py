#!/usr/bin/env python3
"""Exercise receipt types and complete manifest coverage through their CLIs."""
from copy import deepcopy
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
passed, rejected = [], []


def run(command, should_pass, name):
    result = subprocess.run(command, capture_output=True, text=True, timeout=30)
    if (result.returncode == 0) != should_pass:
        raise AssertionError(f'{name}: unexpected exit {result.returncode}: {result.stdout} {result.stderr}')
    (passed if should_pass else rejected).append(name)


with tempfile.TemporaryDirectory(prefix='cbs20-integrity-') as temporary:
    root = Path(temporary)
    reference = HERE / 'qualification-cap3-serial.json'
    original = json.loads(reference.read_text())
    actual = root / 'actual.json'

    def compare(document, should_pass, name):
        actual.write_text(json.dumps(document) + '\n')
        run([sys.executable, str(HERE / 'compare-receipt.py'), str(reference), str(actual)], should_pass, name)

    compare(original, True, 'unchanged receipt')
    changed = deepcopy(original)
    changed['sizes']['combined']['packed']['gzip'] += 1
    compare(changed, True, 'gzip measurement changes alone')
    changed = deepcopy(original)
    assert changed['results'][0]['config']['packed'] is False
    changed['results'][0]['config']['packed'] = 0
    compare(changed, False, 'boolean replaced by integer')
    changed = deepcopy(original)
    actions = changed['results'][0]['arms']['coupled']['verification']['actions']
    changed['results'][0]['arms']['coupled']['verification']['actions'] = float(actions)
    compare(changed, False, 'integer work count replaced by float')
    changed = deepcopy(original)
    changed['results'][0]['arms']['coupled']['verification']['actions'] += 1
    compare(changed, False, 'forged Bellman work count')
    changed = deepcopy(original)
    changed['sizes']['combined']['packed']['gzip'] = True
    compare(changed, False, 'boolean gzip measurement')

    versions = (8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20)
    parent = root / 'fixture/research/tensor_geometry'
    for version in versions:
        directory = parent / f'compactness_bound_synthesis_{version:02d}'
        directory.mkdir(parents=True)
        (directory / 'input.js').write_text('module.exports = 1;\n')
    fixture = parent / 'compactness_bound_synthesis_20'
    shutil.copyfile(HERE / 'manifest.py', fixture / 'manifest.py')
    command = [sys.executable, str(fixture / 'manifest.py')]
    subprocess.run(command + ['build'], check=True, capture_output=True, timeout=30)
    manifest = fixture / 'manifest.json'
    saved = json.loads(manifest.read_text())
    run(command, True, 'complete manifest')

    def check_manifest(document, name):
        manifest.write_text(json.dumps(document) + '\n')
        run(command, False, name)
        manifest.write_text(json.dumps(saved) + '\n')

    changed = deepcopy(saved)
    changed['files'] = []
    check_manifest(changed, 'empty manifest inventory')
    changed = deepcopy(saved)
    changed['files'].pop()
    check_manifest(changed, 'omitted scoped file')
    changed = deepcopy(saved)
    changed['files'].append(deepcopy(changed['files'][0]))
    check_manifest(changed, 'duplicate manifest path')
    changed = deepcopy(saved)
    changed['version'] = True
    check_manifest(changed, 'boolean manifest version')
    changed = deepcopy(saved)
    changed['base_commit'] = '0' * 40
    check_manifest(changed, 'wrong manifest base')
    changed = deepcopy(saved)
    changed['files'][0]['bytes'] += 1
    check_manifest(changed, 'forged manifest byte count')
    changed = deepcopy(saved)
    changed['files'][0]['path'] = '../outside.js'
    check_manifest(changed, 'out-of-scope manifest path')
    input_file = fixture / 'input.js'
    input_file.write_text('module.exports = 2;\n')
    run(command, False, 'changed input content')
    input_file.write_text('module.exports = 1;\n')
    (fixture / 'additional.js').write_text('module.exports = 3;\n')
    run(command, False, 'new scoped file missing from manifest')

print(json.dumps({'status': 'CBS20_INTEGRITY_CONTROLS_PASS',
                  'passed': passed, 'rejected': rejected}, indent=2))
