"""Optional one-thread wall-time diagnostic. Timings excluded from replay."""
import os
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS",
            "BLIS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS"):
    os.environ[key] = "1"

import json
from statistics import median
from time import perf_counter_ns

import numpy as np
from threadpoolctl import threadpool_info, threadpool_limits

from quotient import difference_table


def timed(f, batches=11, calls=20):
    f()
    samples = []
    for _ in range(batches):
        start = perf_counter_ns()
        for _ in range(calls):
            f()
        samples.append((perf_counter_ns()-start)/calls)
    return dict(median_us=round(median(samples)/1000, 3),
                range_us=[round(x/1000, 3) for x in (min(samples), max(samples))])


def run():
    begin = perf_counter_ns()
    idx = np.asarray(difference_table("2I"), dtype=np.intp)
    build = perf_counter_ns() - begin
    n = len(idx)
    # Promised invariant inputs. No validation cost in either pipeline.
    x = np.arange(n, dtype=np.float64)
    A, B = (3*x % 11-5)[idx], (7*x % 13-6)[idx]
    a, b = A[0].copy(), B[0].copy()

    def reduced():
        return a @ b[idx]

    def convert():
        left, right = A[0].copy(), B[0].copy()
        return (left @ right[idx])[idx]

    def projected():
        # Explicit Reynolds average over simultaneous left orbits.
        rows = np.arange(n)[:, None]
        inverse = idx[:, 0]
        return (A @ B)[rows, idx[inverse]].mean(axis=0)[idx]

    ref = A @ B
    for value in (reduced()[idx], convert(), projected()):
        np.testing.assert_array_equal(ref, value)
    return dict(group="2I", n=n, dtype=str(A.dtype), numpy=np.__version__,
                pools=[[p["internal_api"], p["num_threads"]] for p in threadpool_info()],
                table_build_us=round(build/1000, 3), batches=11, calls_per_batch=20,
                dense=timed(lambda: A @ B), dense_project=timed(projected),
                reduced=timed(reduced), convert_in_and_out=timed(convert),
                max_abs_error=float(np.max(abs(convert()-ref))))


if __name__ == "__main__":
    with threadpool_limits(limits=1):
        print(json.dumps(run(), sort_keys=True, indent=2))
