"""Report reproducibility with a small absolute tolerance for likelihoods."""
from pathlib import Path
import sys,json
import numpy as np
base=Path(__file__).resolve().parent
fresh=Path(sys.argv[1])
for folder in ('QTP-05','QTP-06','QTP-07'):
    left=base/folder/'results';right=fresh/folder/'results'
    print(folder,'identical summary bytes', (left/'summary.json').read_bytes()==(right/'summary.json').read_bytes())
    l,r=[json.loads((p/'summary.json').read_text()) for p in (left,right)]
    assert l['decision']==r['decision']
    if folder=='QTP-05':
        assert l['contrasts_pp']['C-A']==r['contrasts_pp']['C-A']
        assert (left/'scores.npz').read_bytes()==(right/'scores.npz').read_bytes() or all(
            np.array_equal(np.load(left/'scores.npz')[k],np.load(right/'scores.npz')[k]) for k in np.load(left/'scores.npz').files)
    else:
        for book in set(l)-{'decision'}:
            for model in l[book]:
                for key in l[book][model]:
                    np.testing.assert_allclose(l[book][model][key],r[book][model][key],rtol=0,atol=1e-6)
        exact=0
        for src in left.glob('*.npz'):
            with np.load(src) as a,np.load(right/src.name) as b:
                exact+=int(all(np.array_equal(a[k],b[k]) for k in a.files))
        print('identical model or block arrays',exact,'of',len(list(left.glob('*.npz'))))
