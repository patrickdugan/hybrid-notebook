import os
os.environ['CACHE64']='1'
from base import *
if __name__=='__main__':
    books=('moby','brown')
    meta={b:prepare(b) for b in books}
    with ProcessPoolExecutor(3) as pool:
        meta['models']=list(pool.map(train,[(b,s) for b in books for s in seeds]))
    Path('results/base.json').write_text(json.dumps(meta,indent=2))
