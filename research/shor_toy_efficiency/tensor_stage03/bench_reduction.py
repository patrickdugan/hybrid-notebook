"""Synthetic batched histogram likelihoods, CPU/TPU interface audit."""
import argparse
import json
import os
import platform
import statistics
import time
from pathlib import Path

os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")

def ck(ok,msg):
    if not ok: raise ValueError(msg)

def timed(fn,reps=7):
    times=[]
    result=None
    for _ in range(reps):
        t=time.perf_counter_ns()
        result=fn()
        times.append(time.perf_counter_ns()-t)
    return result,{"median_ns":int(statistics.median(times)),"samples_ns":times}

def run(platform_name,seed):
    import numpy as np
    import jax
    import jax.numpy as jnp
    import ml_dtypes
    device=jax.devices(platform_name)[0]
    rng=np.random.default_rng(seed)
    u=2.0**-24
    rows=[]
    for family,R,Q in (("periodic_toy",30,64),("generic_dense",256,256)):
        t=time.perf_counter_ns()
        if family=="periodic_toy":
            yy=np.arange(Q,dtype=np.float64)
            P=[]
            for r in range(2,R+2):
                d=np.arange(r,Q,r,dtype=np.float64)
                P.append((Q+2*((Q-d)[:,None]*np.cos(2*np.pi*d[:,None]*yy[None,:]/Q)).sum(axis=0))/(Q*Q))
            P=np.maximum(np.asarray(P),0)
        else:
            P=rng.gamma(shape=.7,scale=1.0,size=(R,Q))
        P/=P.sum(axis=1,keepdims=True)
        P=.8*P+.2/Q
        L=np.log(P)
        setup_ns=time.perf_counter_ns()-t
        for B in (1,128,2048):
            chosen=rng.integers(R,size=B)
            H=np.asarray([rng.multinomial(64,P[i]) for i in chosen],dtype=np.int32)
            ck(H.shape==(B,Q) and np.all(H.sum(axis=1)==64),"histogram shape")
            H64=H.astype(np.float64)
            H32=H.astype(np.float32)
            L32=L.astype(np.float32)
            ref=H64@L.T
            target=np.argmax(ref,axis=1)
            sorted_ref=np.sort(ref,axis=1)[:,-2:][:,::-1]
            _,np64=timed(lambda:np.argmax(H64@L.T,axis=1))
            gamma=(Q+1)*u/(1-(Q+1)*u)
            def bound_for(ld):
                q=ld.astype(np.float64)
                return float(64*(np.max(np.abs(q-L))+gamma*np.max(np.abs(q))))
            def guard(top,first,second,bound):
                top=np.asarray(top).copy()
                gap=first.astype(np.float64)-second.astype(np.float64)
                fallback=gap<=2*bound
                if np.any(fallback):
                    top[fallback]=np.argmax(H64[fallback]@L.T,axis=1)
                return top,fallback
            def guard_full(s,bound):
                top=np.argmax(s,axis=1)
                two=np.partition(s,-2,axis=1)[:,-2:]
                return guard(top,two[:,1],two[:,0],bound)
            b32=bound_for(L32)
            np32_result,np32=timed(lambda:guard_full(H32@L32.T,b32))
            ck(np.array_equal(np32_result[0],target),"NumPy32 guarded winner")
            ck(float(np.max(np.abs(H32@L32.T-ref)))<=b32+1e-10,"NumPy32 bound")
            for dtype in ("float32","bfloat16"):
                dt=np.float32 if dtype=="float32" else ml_dtypes.bfloat16
                t=time.perf_counter_ns()
                Hd=H.astype(dt);Ld=L.astype(dt)
                quant_ns=time.perf_counter_ns()-t
                ck(np.array_equal(Hd.astype(np.float64),H64),"exact histogram quantization")
                bound=bound_for(Ld)
                t=time.perf_counter_ns();dj=jax.device_put(Ld,device);dj.block_until_ready();dict_up=time.perf_counter_ns()-t
                t=time.perf_counter_ns();hj=jax.device_put(Hd,device);hj.block_until_ready();hist_up=time.perf_counter_ns()-t
                def score(h,l):
                    return jnp.matmul(h,l.T,precision=jax.lax.Precision.HIGHEST,preferred_element_type=jnp.float32)
                @jax.jit
                def full(h,l):
                    return score(h,l)
                @jax.jit
                def compact(h,l):
                    s=score(h,l)
                    winner=jnp.argmax(s,axis=1).astype(jnp.int32)
                    first=jnp.take_along_axis(s,winner[:,None],axis=1)[:,0]
                    second=jnp.max(jnp.where(jnp.arange(s.shape[1])[None,:]==winner[:,None],-jnp.inf,s),axis=1)
                    return jnp.stack((first,second),axis=1),winner
                t=time.perf_counter_ns();cf=full.lower(hj,dj).compile();compile_full=time.perf_counter_ns()-t
                t=time.perf_counter_ns();cc=compact.lower(hj,dj).compile();compile_compact=time.perf_counter_ns()-t
                t=time.perf_counter_ns();sf=cf(hj,dj).block_until_ready();first_full=time.perf_counter_ns()-t
                t=time.perf_counter_ns();vc,ic=cc(hj,dj);vc.block_until_ready();ic.block_until_ready();first_compact=time.perf_counter_ns()-t
                _,warm_full=timed(lambda:cf(hj,dj).block_until_ready())
                def compact_device():
                    v,i=cc(hj,dj)
                    v.block_until_ready();i.block_until_ready()
                    return v,i
                _,warm_compact=timed(compact_device)
                t=time.perf_counter_ns();s=np.asarray(jax.device_get(sf));down_full=time.perf_counter_ns()-t
                t=time.perf_counter_ns();v,i=jax.device_get((vc,ic));v=np.asarray(v);i=np.asarray(i);down_compact=time.perf_counter_ns()-t
                ck(s.dtype==np.float32 and v.dtype==np.float32,"FP32 output")
                ef=float(np.max(np.abs(s-ref)))
                ec=float(np.max(np.abs(v-sorted_ref)))
                ck(ef<=bound+1e-10 and ec<=bound+1e-10,"conditional numerical envelope")
                ck(float(np.max(np.abs(v[:,0]-ref[np.arange(B),i])))<=bound+1e-10,"compact winner score envelope")
                af,ff=guard_full(s,bound)
                ac,fc=guard(i,v[:,0],v[:,1],bound)
                ck(np.array_equal(af,target) and np.array_equal(ac,target),"guarded winners")
                # Explicit fallback control: make a tied compact score vector,
                # which must trigger the host reference for every record.
                forced,mask=guard(i,v[:,0],v[:,0],bound)
                ck(np.all(mask) and np.array_equal(forced,target),"tie fallback")
                def full_e2e():
                    inp=jax.device_put(Hd,device)
                    a=np.asarray(jax.device_get(cf(inp,dj).block_until_ready()))
                    return guard_full(a,bound)
                def compact_e2e():
                    inp=jax.device_put(Hd,device)
                    a,b=cc(inp,dj)
                    a.block_until_ready();b.block_until_ready()
                    a,b=jax.device_get((a,b))
                    return guard(b,a[:,0],a[:,1],bound)
                af2,e2ef=timed(full_e2e);ac2,e2ec=timed(compact_e2e)
                ck(np.array_equal(af2[0],target) and np.array_equal(ac2[0],target),"E2E winner")
                rows.append({"family":family,"candidates":R,"bins":Q,"batch":B,"dtype":dtype,
                    "dictionary_setup_ns":setup_ns,"quantization_ns":quant_ns,
                    "dictionary_upload_ns":dict_up,"histogram_upload_ns":hist_up,
                    "compile_full_ns":compile_full,"compile_compact_ns":compile_compact,
                    "first_full_ns":first_full,"first_compact_ns":first_compact,
                    "warm_full":warm_full,"warm_compact":warm_compact,
                    "download_full_ns":down_full,"download_compact_ns":down_compact,
                    "warm_full_end_to_end":e2ef,"warm_compact_end_to_end":e2ec,
                    "numpy64_argmax":np64,"numpy32_guarded":np32,
                    "conditional_error_bound":bound,"max_full_error":ef,"max_compact_top2_error":ec,
                    "unguarded_full_top1_errors":int(np.count_nonzero(np.argmax(s,axis=1)!=target)),
                    "unguarded_compact_top1_errors":int(np.count_nonzero(i!=target)),
                    "full_fallbacks":int(np.count_nonzero(ff)),"compact_fallbacks":int(np.count_nonzero(fc)),
                    "guarded_top1_errors":0,"forced_tie_control":True,
                    "full_output_bytes":int(s.nbytes),"compact_output_bytes":int(v.nbytes+i.nbytes)})
    return {"scope":"synthetic dense likelihood scoring; CPU/TPU timings separate, no quantum execution",
        "platform":platform.platform(),"python":platform.python_version(),"jax":jax.__version__,"numpy":np.__version__,
        "device":str(device),"device_kind":device.device_kind,"backend":device.platform,
        "affinity":sorted(os.sched_getaffinity(0)) if hasattr(os,"sched_getaffinity") else None,
        "seed":seed,"compact_mode":"argmax_masked_max","shots_per_histogram":64,"repeats":7,"rows":rows,"qpu_seconds":0}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--platform",choices=("cpu","tpu"),required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--seed",type=int,default=431233)
    a=p.parse_args()
    r=run(a.platform,a.seed)
    with a.out.open("x") as f:json.dump(r,f,indent=2,allow_nan=False);f.write("\n")
    print("TG03_RECEIPT "+json.dumps(r,sort_keys=True,separators=(",",":")),flush=True)
