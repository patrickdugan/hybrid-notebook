#!/usr/bin/env python3
import base64,gzip,hashlib,io,json,zipfile
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'phase_audit.py').read_bytes())=='08d611689333a70b4ab9b4e6be7341edba179b32b050f4e4cfce3fcea58b4d64'
b=gzip.decompress(base64.b64decode((p/'audit.json.b64').read_bytes()))
assert sha(b)=='15127ce49d73555177850d24b5691bc4561690e4101f78b4beea3710b1735198'
a=json.loads(b)
assert len(a['rows'])==30 and a['logical_probability_and_basis_checks']==19072 and a['unitary_entry_checks']==456 and a['leakage_bound_checks']==2592 and a['max_abs_error']==0 and not a['hardware_ready']
assert a['fused_swaps']==32 and a['removed_phase_controls']==104
assert all(r['max_block_tv']<=r['initial_leakage']+1e-12 for r in a['leakage'])
assert max(r['tv'] for r in a['leakage_counterexamples'])>.69
b=base64.b64decode((p/'parent-native.zip.b64').read_bytes())
assert sha(b)=='4e3ddd09c9de43a42fc69c7cbe18fedf537edb0678457347dc5731d20676c8ce'
r=zipfile.ZipFile(io.BytesIO(b)).read('app-native.json')
assert sha(r)=='f213869e629d1205ee9c25549bbcb05e530f64af22c0fdfda221813c80074ef5'
n=json.loads(r)
assert len(n['compiled'])==102 and not n['failures'] and n['probability_checks']==21024 and n['maximum_error']<1e-12
print('PASS: source and original hosted artifact hashes, logical and leakage audit, 102 archived native templates')
