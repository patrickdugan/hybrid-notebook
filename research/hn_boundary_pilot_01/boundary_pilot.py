"""Exact finite graph-state boundary audit; no cryptographic groups or devices."""
import itertools, json, numpy as np
from pathlib import Path

def gf2_rank(a):
    a = np.array(a, dtype=np.uint8, copy=True)
    r = 0
    for j in range(a.shape[1]):
        hits = np.flatnonzero(a[r:, j])
        if not len(hits): continue
        k = r + hits[0]
        a[[r,k]] = a[[k,r]]
        for i in range(r+1,len(a)):
            if a[i,j]: a[i] ^= a[r]
        r += 1
        if r == len(a): break
    return r

def edges(n, family):
    if family == 'path': return [(i,i+1) for i in range(n-1)]
    if family == 'complete': return list(itertools.combinations(range(n),2))
    if family == 'crossing_matching': return [(i,i+n//2) for i in range(n//2)]
    if family == 'ladder': return [(i,i+2) for i in range(n-2)]+[(i,i+1) for i in range(0,n,2)]
    if family == 'random':
        rng = np.random.default_rng(1729+n)
        return [(i,j) for i,j in itertools.combinations(range(n),2) if rng.random()<.5]
    raise ValueError(family)

def graph_state(n, es):
    x=np.arange(2**n,dtype=np.uint32)
    p=np.zeros(len(x),np.uint8)
    for i,j in es: p ^= (((x>>(n-1-i))&(x>>(n-1-j)))&1).astype(np.uint8)
    return (1.-2.*p)/np.sqrt(2**n)

def mps(psi,n,cap=None):
    ts=[]; ranks=[]; tail=psi.reshape(1,-1)
    for k in range(n-1):
        u,s,v=np.linalg.svd(tail.reshape(-1,2**(n-k-1)),full_matrices=False)
        rank=int(np.count_nonzero(s>1e-12))
        d=rank if cap is None else min(rank,cap)
        ts.append(u[:,:d].reshape(tail.shape[0],2,d)); ranks.append(d)
        tail=s[:d,None]*v[:d]
    ts.append(tail.reshape(tail.shape[0],2,1))
    out=ts[0]
    for t in ts[1:]: out=np.tensordot(out,t,axes=(-1,0))
    flat=out.reshape(-1); flat/=np.linalg.norm(flat)
    return flat,ranks

def probs(psi, bases):
    h=np.array([[1,1],[1,-1]])/np.sqrt(2)
    y=np.array([[1,-1j],[1,1j]])/np.sqrt(2)
    a=psi.reshape((2,)*len(bases)).astype(complex)
    for i,b in enumerate(bases):
        if b!='Z': a=np.moveaxis(np.tensordot(h if b=='X' else y,a,axes=(1,i)),0,i)
    return np.abs(a.reshape(-1))**2

def run():
    rows=[]; count=0; cuts=0; worst=0.
    for n in (8,12,16):
        for family in ('path','complete','ladder','crossing_matching','random'):
            es=edges(n,family); a=np.zeros((n,n),np.uint8)
            for i,j in es: a[i,j]=a[j,i]=1
            cr=[gf2_rank(a[:k,k:]) for k in range(1,n)]; q=max(cr)
            psi=graph_state(n,es); exact,rs=mps(psi,n)
            assert rs==[2**r for r in cr], (n,family,rs,cr)
            cuts+=n-1
            err=float(np.max(np.abs(psi-exact)))
            assert err<1e-10
            worst=max(worst,err)
            patterns=['X'*n,'Z'*n,('XYZ'*n)[:n],('YXXZ'*n)[:n]]
            base=[probs(psi,b) for b in patterns]
            for p,b in zip(base,patterns):
                r=probs(exact,b); assert np.max(np.abs(p-r))<1e-10; count+=len(p)
            arms={}
            for bits in sorted({0,1,2,max(0,q-1)}):
                approx,_=mps(psi,n,2**bits)
                fid=float(abs(np.vdot(psi,approx))**2)
                tv=max(float(.5*np.sum(np.abs(p-probs(approx,b)))) for p,b in zip(base,patterns))
                arms[str(bits)]={'fidelity':round(fid,12),'max_test_basis_tv':round(tv,12)}
                assert fid<=min(1,2**(bits-q))+1e-9
            rows.append({'n':n,'family':family,'edges':len(es),'max_cut_rank':q,'max_exact_bond':2**q,'rank_profile':cr,'amplitude_max_abs_error':err,'truncation':arms})
    return {'scope':'finite synthetic graph states only; no cryptographic operations or hardware estimates','cases':len(rows),'verified_cuts':cuts,'exact_probability_checks':count,'max_amplitude_error':worst,'rows':rows}

if __name__=='__main__':
    result=run()
    out=Path(__file__).with_name('receipt.json')
    out.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k!='rows'},indent=2))
    for r in result['rows']:
        print(r['n'],r['family'],r['max_cut_rank'],r['truncation'].get('2'))
