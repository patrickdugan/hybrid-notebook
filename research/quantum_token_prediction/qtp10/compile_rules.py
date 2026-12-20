import time

import numpy as np

from common import INV, Index, S, dump, lib

if __name__ == "__main__":
    index = Index()
    out = np.empty((index.n, 5), "d")
    t = time.process_time()
    lib.rules(index.p, INV, 0, index.n, out.ctypes.data)
    stats = dict(cpu=time.process_time() - t, rows=index.n, temporary=out.nbytes)
    assert np.isfinite(out).all()
    np.save(S / "rules.npy", out)
    dump("compile", stats)
    print(stats)
