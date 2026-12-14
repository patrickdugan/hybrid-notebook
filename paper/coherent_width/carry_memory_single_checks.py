#!/usr/bin/env python3
"""Verify two non-product primitive duals with one entangled middle block.

Only integer products; the shared reset checker is imported, not rerun.
"""
from pathlib import Path
from itertools import product, combinations
import json
import numpy as np
from carry_reset_checks import B, I, S, PARENT, physical

V=np.array([[1,0],[0,1],[1,1],[1,-1]],dtype=np.int64)
ELL=V[[1,0,3,2]]
Z=np.array([[0,1,0,0],[0,0,0,1]],dtype=np.int64)


def sparse(rows,shape):
    ans=np.zeros(np.prod(shape),dtype=np.int64);seen=set()
    for i,x in rows:
        assert 0<=i<len(ans) and i not in seen and isinstance(x,int)
        ans[i]=x;seen.add(i)
    return ans.reshape(shape)


def value(word,d,alphabet):
    a=1
    for j,v in enumerate(word):a*=int(alphabet[int(v),(d>>j)&1])
    return a


def product_matrix(word,c):
    a=I.copy()
    for j,v in enumerate(word):a=(V[int(v),0]*B[(c>>j)&1,0]+V[int(v),1]*B[(c>>j)&1,1])@a
    return a


def paired(mask,word):
    a=1
    for m,w in zip(mask,word):a*=int(ELL[int(m)]@V[int(w)])
    return a


def run():
    data=json.loads(Path(__file__).with_name('carry_memory_witnesses.json').read_text())
    F=S.T;R=S;l=np.array(data['l']);r=np.array(data['r']);assert l.tolist()==[1,0] and r.tolist()==[1,-1]
    endpoints=[];entries=0
    expected=[('11100',True,[1,-1]),('11000',False,[1,0]),('1100',True,'S'),('1100',False,'S')]
    assert len(data['endpoint'])==4
    for e,(w,f,target) in zip(data['endpoint'],expected):
        assert (e['mask'],e['forward'],e['target'])==(w,f,target) and e['scale']>0
        n=len(w);D=1<<n
        shape=(D,4) if target!='S' else ((D,4,2) if f else (D,2,4))
        X=sparse(e['coeff'],shape)
        for d in range(D):
            a=sum((physical(n,c,d)@X[c] if f else X[c]@physical(n,c,d)) for c in range(D))
            if target!='S':a=R@a if f else a@F
            t=np.array(target) if target!='S' else F if f else R
            assert np.array_equal(a,e['scale']*value(w,d,ELL)*t)
            entries+=t.size
        endpoints.append(dict(mask=w,forward=f,target=target,scale=e['scale'],coefficients=len(e['coeff'])))
    ws=data['words'];assert ws==['330331','331331']
    null_checks=0
    for w,source,mode in [('02021',I,'in_Z'),*( (w,Z,'in_Z') for w in ws),('33121',Z,'zero')]:
        for c in range(1<<len(w)):
            a=product_matrix(w,c)@source.T
            if mode=='in_Z':assert not np.any(a[[0,2]])
            else:assert not np.any(a)
            null_checks+=1
    assert paired('11100','02021')==paired('11000','33121')==1
    loops=[];pairs=[];assert len(data['loops'])==2
    for e in data['loops']:
        D=64;n=6;shape=(D,2,2);L=sparse(e['L'],shape);X=sparse(e['X'],shape);Y=sparse(e['Y'],shape)
        assert e['scale']>0
        for d in range(D):
            assert np.array_equal(sum(physical(n,c,d)@F@X[c] for c in range(D)),e['scale']*F@L[d])
            assert np.array_equal(sum(Y[c]@R@physical(n,c,d) for c in range(D)),e['scale']*L[d]@R)
            entries+=16
        v=l@L@r;pair=[sum(value(w,d,V)*int(v[d]) for d in range(D))for w in ws]
        assert pair==e['pair'];pairs.append(pair)
        M=v.reshape(16,4).T;minor=None
        for a,b in combinations(range(4),2):
            for c,d in combinations(range(16),2):
                det=int(M[a,c]*M[b,d]-M[a,d]*M[b,c])
                if det:minor=[a,b,c,d,det];break
            if minor:break
        assert minor is not None
        loops.append(dict(scale=e['scale'],coefficients=[len(e[k])for k in ('L','X','Y')],nonproduct_minor=minor,
                          scalar_support=[[i,int(a)]for i,a in enumerate(v)if a]))
    det=pairs[0][0]*pairs[1][1]-pairs[0][1]*pairs[1][0];assert pairs==[[0,1],[2,-3]] and det==-2
    return dict(status='PASS_EXACT_NONPRODUCT_PRIMITIVE_PAIR',parent=PARENT,degree=16,
                primitive_dimension_lower=2,pairing=pairs,determinant=det,endpoints=endpoints,loops=loops,
                null_product_containment_checks=null_checks,integer_scalar_equations=entries,
                qpu_seconds=0,native_compilations=0)

if __name__=='__main__':print(json.dumps(run(),sort_keys=True,indent=2))
