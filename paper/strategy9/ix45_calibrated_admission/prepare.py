"""Extract unchanged exact kernels from the pinned IX-44 parent."""
from pathlib import Path
import hashlib
P=Path(__file__).resolve().parent
parent=P.parent/'ix44_bitmask_history'/'notebook.js'
b=parent.read_bytes()
assert hashlib.sha256(b).hexdigest()=='336a2b70b09be11097faeb5d13b3c7d09c379a806fbf5658a30d98a366c56515'
s=b.decode().split('// IX44:')[0]
(P/'kernel.js').write_text(s+'module.exports={S,ab,ok,basis,kbound,kscore,forward,full,term,coordinate,serve,rng,indices,nz};\n')
