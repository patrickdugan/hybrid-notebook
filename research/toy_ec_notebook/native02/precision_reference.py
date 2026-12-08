"""Independent finite ideal-reference audit. Fixed group of seven labels only.
The evaluator labels are used solely in the mathematical reference calculation.
This file does not build a circuit, decode external data, or access hardware.
"""
import json
from pathlib import Path
import numpy as np

rows=[]
for m in (2,3,4,5):
    n=1<<m
    u,v=np.indices((n,n))
    label=(np.arange(n)*7+n//2)//n%7
    recovery=[]
    reset=[]
    uniform=[]
    for d in range(1,7):
        ref=sum(abs(np.fft.fft2((u+d*v)%7==k))**2/n**4 for k in range(7))
        assert abs(ref.sum()-1)<1e-12
        mask=(label[:,None]!=0)&((label[None,:]-d*label[:,None])%7==0)
        sham=np.outer(ref.sum(axis=1),ref.sum(axis=0))
        recovery.append(float(ref[mask].sum()))
        reset.append(float(sham[mask].sum()))
        uniform.append(float(mask.mean()))
    rows.append({'phase_bits':m,'recovery':recovery,'reset_sham':reset,'uniform':uniform,
                 'mean_recovery':float(np.mean(recovery)), 'min_recovery':min(recovery)})
out={'schema':'toy-ec-native02-independent-precision-v1','numpy':np.__version__,'rows':rows,'qpu_seconds':0}
path=Path(__file__).with_name('precision-reference.json')
path.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
print(json.dumps(out))
